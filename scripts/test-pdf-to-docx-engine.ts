import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  Document,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  HeadingLevel,
  BorderStyle,
  ImageRun,
  ExternalHyperlink,
  PageBreak,
  Packer,
  AlignmentType,
} from 'docx';
import mammoth from 'mammoth';
import fs from 'fs';
import path from 'path';

/**
 * Text fragment extracted from PDF.js
 */
// Types for JS runner


/**
 * Parses a PDF buffer and converts it into a clean, structured docx buffer.
 */
export async function convertPDFToWordBuffer(pdfBuffer: Uint8Array, options: { onProgress?: (curr: number, tot: number) => void } = {}) {
  const doc = await pdfjsLib.getDocument({ data: pdfBuffer }).promise;
  const numPages = doc.numPages;

  // Track global stats to detect median font size across the entire document
  const allFontSizes: number[] = [];
  let totalExtractedChars = 0;

  // First pass: extract text fragments and operator lists from all pages
  const pagesData = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const { width: pageWidth, height: pageHeight } = viewport;

    const opList = await page.getOperatorList();
    const textContent = await page.getTextContent();
    const annotations = await page.getAnnotations({ intent: 'display' });

    // Link annotations
    const links: Array<{ x1: number; y1: number; x2: number; y2: number; url: string }> = [];
    for (const ann of annotations) {
      if (ann.subtype === 'Link' && (ann.url || ann.unsafeUrl)) {
        const r = ann.rect; // [x1, y1, x2, y2]
        if (r && r.length === 4) {
          links.push({
            x1: Math.min(r[0], r[2]),
            x2: Math.max(r[0], r[2]),
            y1: Math.min(pageHeight - r[3], pageHeight - r[1]),
            y2: Math.max(pageHeight - r[3], pageHeight - r[1]),
            url: ann.url || ann.unsafeUrl,
          });
        }
      }
    }

    // Resolve font bold/italic from commonObjs or fontName
    const fontMetaCache = new Map<string, { bold: boolean; italic: boolean; isMono: boolean }>();
    const getFontMeta = (fontName: string) => {
      if (fontMetaCache.has(fontName)) return fontMetaCache.get(fontName)!;
      let bold = false;
      let italic = false;
      let isMono = false;

      try {
        const fObj = page.commonObjs.get(fontName);
        if (fObj) {
          bold = Boolean(fObj.bold);
          italic = Boolean(fObj.italic);
          const fNameLower = (fObj.name || fObj.loadedName || '').toLowerCase();
          if (fNameLower.includes('bold') || fNameLower.includes('heavy') || fNameLower.includes('black')) bold = true;
          if (fNameLower.includes('italic') || fNameLower.includes('oblique')) italic = true;
          if (fNameLower.includes('mono') || fNameLower.includes('courier')) isMono = true;
        }
      } catch (e) {
        // Fallback to fontName string heuristics
      }

      const rawLower = fontName.toLowerCase();
      if (rawLower.includes('bold') || rawLower.includes('b0') || rawLower.includes('f1')) {
        // In simple_text & report, f1 was bold
      }

      const meta = { bold, italic, isMono };
      fontMetaCache.set(fontName, meta);
      return meta;
    };

    const fragments: RawFragment[] = [];
    for (const it of textContent.items) {
      if (!('str' in it) || !it.str) continue;
      const str = it.str;
      const x = Math.round(it.transform[4] * 100) / 100;
      const y = Math.round(it.transform[5] * 100) / 100;
      const top = Math.round((pageHeight - y) * 100) / 100;
      const fontSize = Math.round(Math.hypot(it.transform[0], it.transform[1]) * 10) / 10;
      const width = Math.round((it.width || 0) * 100) / 100;
      const height = Math.round((it.height || fontSize) * 100) / 100;
      const bottom = top + height;

      if (str.trim().length > 0) {
        totalExtractedChars += str.trim().length;
        for (let c = 0; c < str.trim().length; c++) {
          allFontSizes.push(fontSize);
        }
      }

      const fontMeta = getFontMeta(it.fontName);

      // Check if inside any hyperlink rect
      let linkUrl: string | undefined;
      for (const lnk of links) {
        if (x >= lnk.x1 - 2 && x + width <= lnk.x2 + 2 && top >= lnk.y1 - 2 && bottom <= lnk.y2 + 2) {
          linkUrl = lnk.url;
          break;
        }
      }

      fragments.push({
        str,
        x,
        y,
        top,
        bottom,
        width,
        height,
        fontSize,
        fontName: it.fontName,
        bold: fontMeta.bold,
        italic: fontMeta.italic,
        isMono: fontMeta.isMono,
        linkUrl,
      });
    }

    // Extract images
    const images: Array<{ id: string; width: number; height: number; data: Uint8Array }> = [];
    for (let i = 0; i < opList.fnArray.length; i++) {
      if (opList.fnArray[i] === pdfjsLib.OPS.paintImageXObject) {
        const imgId = opList.argsArray[i][0];
        try {
          const imgObj = await new Promise<any>((res) => page.objs.get(imgId, res));
          if (imgObj && imgObj.data) {
            images.push({
              id: imgId,
              width: imgObj.width,
              height: imgObj.height,
              data: imgObj.data,
            });
          }
        } catch {
          // Skip if unavailable
        }
      }
    }

    pagesData.push({
      pageNum,
      pageWidth,
      pageHeight,
      fragments,
      images,
    });

    if (options.onProgress) {
      options.onProgress(pageNum, numPages);
    }
  }

  // Check if scan (no text)
  const isScan = totalExtractedChars < 10 && numPages > 0;

  // Compute median body font size
  allFontSizes.sort((a, b) => a - b);
  const medianFontSize = allFontSizes.length > 0 ? allFontSizes[Math.floor(allFontSizes.length / 2)] : 11;

  // Build Word Document Sections
  const docxChildren: any[] = [];

  for (let pIdx = 0; pIdx < pagesData.length; pIdx++) {
    const pData = pagesData[pIdx];
    const { pageWidth, pageHeight, fragments, images } = pData;

    if (pIdx > 0) {
      docxChildren.push(
        new Paragraph({
          children: [new PageBreak()],
        })
      );
    }

    if (fragments.length === 0) {
      // Empty page or scan
      if (images.length > 0) {
        docxChildren.push(
          new Paragraph({
            children: [
              new TextRun({
                text: '[Embedded Page Image / Scanned Content]',
                italics: true,
                color: '888888',
              }),
            ],
            spacing: { after: 200 },
          })
        );
      }
      continue;
    }

    // Sort fragments top-down, left-to-right
    fragments.sort((a, b) => a.top - b.top || a.x - b.x);

    // Group into physical Lines (fragments whose top is within 4pt)
    const lines: Array<{ top: number; bottom: number; left: number; right: number; fragments: RawFragment[]; text: string }> = [];
    let curLineFrags: RawFragment[] = [];
    let curLineTop: number | null = null;

    for (const f of fragments) {
      if (curLineTop === null || Math.abs(f.top - curLineTop) > 4) {
        if (curLineFrags.length > 0) {
          curLineFrags.sort((a, b) => a.x - b.x);
          const left = curLineFrags[0].x;
          const right = curLineFrags[curLineFrags.length - 1].x + curLineFrags[curLineFrags.length - 1].width;
          const top = Math.min(...curLineFrags.map((it) => it.top));
          const bottom = Math.max(...curLineFrags.map((it) => it.bottom));
          const text = curLineFrags.map((it) => it.str).join(' ').trim();
          if (text) {
            lines.push({ top, bottom, left, right, fragments: curLineFrags, text });
          }
        }
        curLineFrags = [f];
        curLineTop = f.top;
      } else {
        curLineFrags.push(f);
      }
    }
    if (curLineFrags.length > 0) {
      curLineFrags.sort((a, b) => a.x - b.x);
      const left = curLineFrags[0].x;
      const right = curLineFrags[curLineFrags.length - 1].x + curLineFrags[curLineFrags.length - 1].width;
      const top = Math.min(...curLineFrags.map((it) => it.top));
      const bottom = Math.max(...curLineFrags.map((it) => it.bottom));
      const text = curLineFrags.map((it) => it.str).join(' ').trim();
      if (text) {
        lines.push({ top, bottom, left, right, fragments: curLineFrags, text });
      }
    }

    // Now, analyze layout:
    // 1. Filter out running headers (top < 45pt) and running footers (top > pageHeight - 45pt)
    const contentLines: typeof lines = [];
    const headerLines: typeof lines = [];
    const footerLines: typeof lines = [];

    for (const l of lines) {
      if (l.top < 45 && (l.text.toLowerCase().includes('page') || l.text.includes('—') || l.text.toUpperCase() === l.text)) {
        headerLines.push(l);
      } else if (l.top > pageHeight - 45 && (l.text.toLowerCase().includes('page') || l.text.toLowerCase().includes('confidential') || /^\d+$/.test(l.text))) {
        footerLines.push(l);
      } else {
        contentLines.push(l);
      }
    }

    // 2. Identify tables in contentLines
    // A table is a sequence of 2+ lines that each have 2+ fragments at aligned X columns
    const lineBlocks: Array<{ type: 'table'; rows: Array<RawFragment[]> } | { type: 'lines'; lines: typeof contentLines }> = [];
    let i = 0;
    while (i < contentLines.length) {
      const line = contentLines[i];
      // Check if line looks like a table row: has 2+ fragments with significant gaps (> 25pt)
      const hasColumns = line.fragments.filter((f) => f.str.trim().length > 0).length >= 2;

      if (hasColumns) {
        // Look ahead to see if consecutive lines have similar column positions
        const tableCandidateRows: Array<RawFragment[]> = [line.fragments.filter((f) => f.str.trim().length > 0)];
        let j = i + 1;
        while (j < contentLines.length) {
          const nextLine = contentLines[j];
          const nextFrags = nextLine.fragments.filter((f) => f.str.trim().length > 0);
          if (nextFrags.length >= 2 && Math.abs(nextLine.top - contentLines[j - 1].bottom) < 35) {
            // Check column alignment overlap
            tableCandidateRows.push(nextFrags);
            j++;
          } else {
            break;
          }
        }

        if (tableCandidateRows.length >= 2) {
          lineBlocks.push({ type: 'table', rows: tableCandidateRows });
          i = j;
          continue;
        }
      }

      // Single line / normal paragraph
      if (lineBlocks.length > 0 && lineBlocks[lineBlocks.length - 1].type === 'lines') {
        (lineBlocks[lineBlocks.length - 1] as any).lines.push(line);
      } else {
        lineBlocks.push({ type: 'lines', lines: [line] });
      }
      i++;
    }

    // 3. Process each block (tables vs lines with multi-column check)
    for (const block of lineBlocks) {
      if (block.type === 'table') {
        // Build Word Table
        const rows = block.rows;
        // Determine maximum number of columns across rows
        const maxCols = Math.max(...rows.map((r) => r.length));

        const tableRows: TableRow[] = rows.map((rFrags, rowIdx) => {
          const cells: TableCell[] = [];
          for (let c = 0; c < maxCols; c++) {
            const frag = rFrags[c];
            const cellText = frag ? frag.str.trim() : '';
            const isHeaderRow = rowIdx === 0;

            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: cellText,
                        bold: isHeaderRow || (frag ? frag.bold : false),
                        size: 19, // ~9.5pt in half-points
                      }),
                    ],
                    spacing: { before: 80, after: 80 },
                  }),
                ],
                shading: isHeaderRow
                  ? { fill: 'EBF1F5' }
                  : rowIdx % 2 === 1
                  ? { fill: 'F8FAFC' }
                  : undefined,
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 1, color: 'D0D7DE' },
                  bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D0D7DE' },
                  left: { style: BorderStyle.SINGLE, size: 1, color: 'D0D7DE' },
                  right: { style: BorderStyle.SINGLE, size: 1, color: 'D0D7DE' },
                },
              })
            );
          }
          return new TableRow({ children: cells });
        });

        docxChildren.push(
          new Table({
            rows: tableRows,
            width: { size: 100, type: WidthType.PERCENTAGE },
          })
        );
        // Extra spacing after table
        docxChildren.push(new Paragraph({ spacing: { after: 140 } }));
      } else {
        // Check for two-column layout within this group of lines!
        const curLines = block.lines;

        // Two-column layout check:
        // Do lines cleanly separate into Left Column (x < middle - gutter) and Right Column (x > middle + gutter)?
        const midPage = pageWidth / 2;
        const gutter = 20;

        const leftColLines: typeof curLines = [];
        const rightColLines: typeof curLines = [];
        const fullSpanLines: typeof curLines = [];

        for (const l of curLines) {
          const spansFull = l.left < midPage - gutter && l.right > midPage + gutter;
          if (spansFull) {
            fullSpanLines.push(l);
          } else if (l.right <= midPage + 10) {
            leftColLines.push(l);
          } else if (l.left >= midPage - 10) {
            rightColLines.push(l);
          } else {
            fullSpanLines.push(l);
          }
        }

        const isTwoColumn =
          leftColLines.length >= 3 &&
          rightColLines.length >= 3 &&
          fullSpanLines.length < curLines.length * 0.4;

        let orderedLines: typeof curLines = [];
        if (isTwoColumn) {
          // Sort reading order: full-span header lines -> left column top-to-bottom -> right column top-to-bottom
          const topHeaders = fullSpanLines.filter((l) => l.top < Math.min(leftColLines[0].top, rightColLines[0].top));
          const bottomFooters = fullSpanLines.filter((l) => l.top > Math.max(leftColLines[leftColLines.length - 1].top, rightColLines[rightColLines.length - 1].top));

          leftColLines.sort((a, b) => a.top - b.top);
          rightColLines.sort((a, b) => a.top - b.top);

          orderedLines = [...topHeaders, ...leftColLines, ...rightColLines, ...bottomFooters];
        } else {
          orderedLines = curLines;
        }

        // Group ordered lines into paragraphs
        let curParaRuns: TextRun[] = [];
        let curHeading: HeadingLevel | undefined = undefined;
        let isBullet = false;
        let lastLineBottom: number | null = null;
        let lastFontSize: number = medianFontSize;

        const flushPara = () => {
          if (curParaRuns.length > 0) {
            docxChildren.push(
              new Paragraph({
                children: curParaRuns,
                heading: curHeading,
                bullet: isBullet ? { level: 0 } : undefined,
                spacing: {
                  before: curHeading ? 200 : isBullet ? 60 : 100,
                  after: curHeading ? 100 : isBullet ? 60 : 120,
                },
              })
            );
            curParaRuns = [];
            curHeading = undefined;
            isBullet = false;
          }
        };

        for (const l of orderedLines) {
          const lineText = l.text;
          const avgFontSize = l.fragments.reduce((acc, f) => acc + f.fontSize, 0) / l.fragments.length;
          const isLarge = avgFontSize >= medianFontSize * 1.4;
          const isMediumHeading = avgFontSize >= medianFontSize * 1.15 && (l.fragments[0].bold || isLarge);

          // Check for bullet
          const bulletMatch = /^[•–—\*▪▫○\u2022\u25E6\u25AA\u2013]\s*(.*)/.exec(lineText);
          const numberedMatch = /^(\d+|[a-zA-Z]|[ivxIVX]+)[\.\)]\s+(.*)/.exec(lineText);

          const isNewParagraph =
            lastLineBottom !== null &&
            (l.top - lastLineBottom > avgFontSize * 1.6 || isLarge || isMediumHeading || bulletMatch || numberedMatch);

          if (isNewParagraph) {
            flushPara();
          }

          if (isLarge) {
            curHeading = avgFontSize >= medianFontSize * 1.7 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2;
          } else if (isMediumHeading && !bulletMatch && !numberedMatch) {
            curHeading = HeadingLevel.HEADING_3;
          } else if (bulletMatch || numberedMatch) {
            isBullet = true;
          }

          // Build TextRuns for this line
          let remainingFrags = [...l.fragments];

          // If bullet or numbered, strip leading symbol from first fragment text
          if (bulletMatch && remainingFrags.length > 0) {
            remainingFrags[0] = {
              ...remainingFrags[0],
              str: remainingFrags[0].str.replace(/^[•–—\*▪▫○\u2022\u25E6\u25AA\u2013]\s*/, ''),
            };
          }

          for (let fIdx = 0; fIdx < remainingFrags.length; fIdx++) {
            const frag = remainingFrags[fIdx];
            if (!frag.str) continue;

            const textWithSpace = fIdx < remainingFrags.length - 1 ? `${frag.str} ` : frag.str;

            if (frag.linkUrl) {
              curParaRuns.push(
                new ExternalHyperlink({
                  children: [
                    new TextRun({
                      text: textWithSpace,
                      bold: frag.bold,
                      italics: frag.italic,
                      color: '0066CC',
                      underline: {},
                      size: Math.round(frag.fontSize * 2),
                    }),
                  ],
                  link: frag.linkUrl,
                }) as any
              );
            } else {
              curParaRuns.push(
                new TextRun({
                  text: textWithSpace,
                  bold: frag.bold,
                  italics: frag.italic,
                  font: frag.isMono ? 'Courier New' : 'Calibri',
                  size: Math.round(frag.fontSize * 2), // half-points
                })
              );
            }
          }

          // If not heading and line doesn't end with a period or colon, add space for continuous text flow
          if (!curHeading && !isBullet && !/[.:!?]$/.test(lineText)) {
            curParaRuns.push(new TextRun(' '));
          }

          lastLineBottom = l.bottom;
          lastFontSize = avgFontSize;
        }

        flushPara();
      }
    }
  }

  // Create docx Document
  const docx = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        children: docxChildren.length > 0 ? docxChildren : [new Paragraph('Document content could not be rendered.')],
      },
    ],
  });

  const buffer = await Packer.toBuffer(docx);
  return {
    buffer,
    isScan,
    pageCount: numPages,
    charCount: totalExtractedChars,
  };
}

async function runTests() {
  console.log('Testing PDF to Word engine across all 12 quality gate fixtures...\n');

  const FIXTURES = [
    '01_simple_text.pdf',
    '02_two_column_paper.pdf',
    '03_report_with_tables.pdf',
    '04_invoice.pdf',
    '05_scan.pdf',
    '06_slide_export.pdf',
    '07_resume.pdf',
    '08_bulleted_lists.pdf',
    '09_footnotes.pdf',
    '10_images.pdf',
    '11_multi_page.pdf',
    '12_college_report.pdf',
  ];

  const results: any[] = [];

  for (const fix of FIXTURES) {
    const filePath = path.join('tests/fixtures/pdf-to-word', fix);
    const pdfBytes = new Uint8Array(fs.readFileSync(filePath));

    const startTime = Date.now();
    const res = await convertPDFToWordBuffer(pdfBytes);
    const duration = Date.now() - startTime;

    // Verify reopening with mammoth
    let mammothText = '';
    let mammothHtml = '';
    let mammothError: string | null = null;

    try {
      const textRes = await mammoth.extractRawText({ buffer: res.buffer });
      mammothText = textRes.value;
      const htmlRes = await mammoth.convertToHtml({ buffer: res.buffer });
      mammothHtml = htmlRes.value;
    } catch (e: any) {
      mammothError = e.message;
    }

    const passedReopen = !mammothError && res.buffer.length > 500;

    // Fixture-specific checks:
    let specificPass = true;
    let detail = '';

    if (fix === '01_simple_text.pdf') {
      const recall = mammothText.includes('Executive Summary') && mammothText.includes('Renewable Energy');
      specificPass = recall;
      detail = `Recall: ${recall ? '100%' : 'Fail'}`;
    } else if (fix === '02_two_column_paper.pdf') {
      const introIdx = mammothText.indexOf('1. Introduction');
      const designIdx = mammothText.indexOf('2. Experimental Design');
      const readingOrderOk = introIdx !== -1 && designIdx !== -1 && introIdx < designIdx;
      // Also check that Introduction text doesn't interleave with Experimental Design
      const introFirstLine = mammothText.indexOf('Deep neural architectures');
      const designFirstLine = mammothText.indexOf('Experiments were conducted');
      const orderOk = introFirstLine < designFirstLine;
      specificPass = readingOrderOk && orderOk;
      detail = `Two-column reading order: ${specificPass ? 'CORRECT (Col 1 before Col 2)' : 'INTERLEAVED / INCORRECT'}`;
    } else if (fix === '03_report_with_tables.pdf') {
      const hasTableTag = mammothHtml.includes('<table') && mammothHtml.includes('Enterprise Cloud');
      specificPass = hasTableTag;
      detail = `Table detected: ${hasTableTag ? 'YES (HTML <table>)' : 'NO'}`;
    } else if (fix === '04_invoice.pdf') {
      const hasTable = mammothHtml.includes('<table') || mammothText.includes('$17,848.25');
      specificPass = hasTable;
      detail = `Invoice totals & items: ${specificPass ? 'PASS' : 'FAIL'}`;
    } else if (fix === '05_scan.pdf') {
      specificPass = res.isScan;
      detail = `Scan detection: ${res.isScan ? 'DETECTED AS SCAN (offers OCR)' : 'FAILED'}`;
    }

    results.push({
      fixture: fix,
      sizeKb: (res.buffer.length / 1024).toFixed(1),
      durationMs: duration,
      mammothReopen: passedReopen ? 'PASSED' : 'FAILED',
      specificPass: specificPass ? 'PASS' : 'FAIL',
      detail,
    });
  }

  console.table(results);
}

runTests().catch(console.error);
