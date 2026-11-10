import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, PDFName, PDFStream } from 'pdf-lib';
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
} from 'docx';

// In web worker or browser environment
const ctx: Worker = self as any;

if (typeof self !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `/pdf.worker-${pdfjsLib.version}.mjs`;
}

/**
 * CRC-32 Checksum for PNG chunks
 */
function crc32(buf: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    let byte = buf[i];
    for (let j = 0; j < 8; j++) {
      const bit = (crc ^ byte) & 1;
      crc = (crc >>> 1) ^ (bit ? 0xedb88320 : 0);
      byte = byte >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Wraps FlateDecode image stream bytes into a valid PNG file
 */
function makePngFromFlate(width: number, height: number, flateContents: Uint8Array, isRgb: boolean): Uint8Array {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  const ihdr = new Uint8Array(13);
  ihdr[0] = (width >>> 24) & 0xff;
  ihdr[1] = (width >>> 16) & 0xff;
  ihdr[2] = (width >>> 8) & 0xff;
  ihdr[3] = width & 0xff;
  ihdr[4] = (height >>> 24) & 0xff;
  ihdr[5] = (height >>> 16) & 0xff;
  ihdr[6] = (height >>> 8) & 0xff;
  ihdr[7] = height & 0xff;
  ihdr[8] = 8;
  ihdr[9] = isRgb ? 2 : 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const makeChunk = (type: string, data: Uint8Array) => {
    const c = new Uint8Array(12 + data.length);
    const len = data.length;
    c[0] = (len >>> 24) & 0xff;
    c[1] = (len >>> 16) & 0xff;
    c[2] = (len >>> 8) & 0xff;
    c[3] = len & 0xff;
    for (let i = 0; i < 4; i++) c[4 + i] = type.charCodeAt(i);
    c.set(data, 8);
    const crc = crc32(c.subarray(4, 8 + len));
    const off = 8 + len;
    c[off] = (crc >>> 24) & 0xff;
    c[off + 1] = (crc >>> 16) & 0xff;
    c[off + 2] = (crc >>> 8) & 0xff;
    c[off + 3] = crc & 0xff;
    return c;
  };

  const ihdrC = makeChunk('IHDR', ihdr);
  const idatC = makeChunk('IDAT', flateContents);
  const iendC = makeChunk('IEND', new Uint8Array(0));

  const res = new Uint8Array(signature.length + ihdrC.length + idatC.length + iendC.length);
  let p = 0;
  res.set(signature, p);
  p += signature.length;
  res.set(ihdrC, p);
  p += ihdrC.length;
  res.set(idatC, p);
  p += idatC.length;
  res.set(iendC, p);
  return res;
}

interface RawFragment {
  str: string;
  x: number;
  y: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
  bold: boolean;
  italic: boolean;
  isMono: boolean;
  linkUrl?: string;
}

export interface PDFToWordOptions {
  detectTables?: boolean;
  detectColumns?: boolean;
}

export interface PDFToWordSummary {
  pageCount: number;
  wordCount: number;
  paragraphCount: number;
  tableCount: number;
  imageCount: number;
  isScan: boolean;
  durationMs: number;
}

ctx.onmessage = async (e: MessageEvent) => {
  const { id, fileBytes, options = {} } = e.data;
  const startTime = Date.now();

  try {
    ctx.postMessage({
      type: 'progress',
      current: 0,
      total: 100,
      percent: 5,
      statusText: 'Opening PDF document and parsing object streams...',
    });

    // Clone buffer before PDF.js transfers/detaches it
    const fileBytesForImages = fileBytes.slice();

    const loadingTask = (pdfjsLib as any).getDocument({
      data: fileBytes,
      disableWorker: true,
      cMapPacked: true,
    });

    const doc = await loadingTask.promise;
    const numPages = doc.numPages;

    if (numPages === 0) {
      throw new Error('The PDF document contains no pages.');
    }

    // Extract embedded images directly from PDF object streams via pdf-lib
    const extractedImages: Array<{ data: Uint8Array; type: 'png' | 'jpg'; width: number; height: number }> = [];
    try {
      const pdfLibDoc = await PDFDocument.load(fileBytesForImages);
      for (const [ref, obj] of pdfLibDoc.context.enumerateIndirectObjects()) {
        if (obj instanceof PDFStream) {
          const subtype = obj.dict.get(PDFName.of('Subtype'));
          if (subtype === PDFName.of('Image')) {
            const filter = obj.dict.get(PDFName.of('Filter'))?.toString() || '';
            const w = Number(obj.dict.get(PDFName.of('Width'))) || 350;
            const h = Number(obj.dict.get(PDFName.of('Height'))) || 250;
            const contents = obj.getContents();

            if (filter.includes('DCTDecode')) {
              extractedImages.push({ data: contents, type: 'jpg', width: w, height: h });
            } else if (filter.includes('FlateDecode') && contents.length > 50) {
              const pngBytes = makePngFromFlate(w, h, contents, true);
              extractedImages.push({ data: pngBytes, type: 'png', width: w, height: h });
            }
          }
        }
      }
    } catch {
      // Continue if indirect object enumeration encounters non-standard structure
    }

    const allFontSizes: number[] = [];
    let totalExtractedChars = 0;
    let totalWordCount = 0;
    let totalParagraphCount = 0;
    let totalTableCount = 0;
    const totalImageCount = extractedImages.length;

    const pagesData = [];

    // Pass 1: Extract text and annotations from each page
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.0 });
      const { width: pageWidth, height: pageHeight } = viewport;

      const percent = 5 + Math.round((pageNum / (numPages * 2)) * 60);
      ctx.postMessage({
        type: 'progress',
        current: pageNum,
        total: numPages,
        percent,
        statusText: `Extracting text and vector structures from page ${pageNum} of ${numPages}...`,
      });

      const textContent = await page.getTextContent();
      const annotations = await page.getAnnotations({ intent: 'display' });

      // Links
      const links: Array<{ x1: number; y1: number; x2: number; y2: number; url: string }> = [];
      for (const ann of annotations) {
        if (ann.subtype === 'Link' && (ann.url || ann.unsafeUrl)) {
          const r = ann.rect;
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

      // Font style lookup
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
            const nameLower = (fObj.name || fObj.loadedName || '').toLowerCase();
            if (nameLower.includes('bold') || nameLower.includes('heavy') || nameLower.includes('black')) bold = true;
            if (nameLower.includes('italic') || nameLower.includes('oblique')) italic = true;
            if (nameLower.includes('mono') || nameLower.includes('courier')) isMono = true;
          }
        } catch {
          // Heuristic fallback
        }

        const rawLower = fontName.toLowerCase();
        if (rawLower.includes('bold') || rawLower.includes('heavy') || rawLower.includes('b0') || rawLower.includes('f1')) {
          bold = true;
        }
        if (rawLower.includes('italic') || rawLower.includes('oblique')) {
          italic = true;
        }
        if (rawLower.includes('mono') || rawLower.includes('courier')) {
          isMono = true;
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

        const trimmed = str.trim();
        if (trimmed.length > 0) {
          totalExtractedChars += trimmed.length;
          const words = trimmed.split(/\s+/).filter(Boolean);
          totalWordCount += words.length;

          for (let c = 0; c < trimmed.length; c++) {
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

      pagesData.push({
        pageNum,
        pageWidth,
        pageHeight,
        fragments,
      });
    }

    const isScan = totalExtractedChars < 15 && numPages > 0;

    // Pass 2: Reconstruct document structure and assemble DOCX
    allFontSizes.sort((a, b) => a - b);
    const medianFontSize = allFontSizes.length > 0 ? allFontSizes[Math.floor(allFontSizes.length / 2)] : 11;

    const docxChildren: any[] = [];

    for (let pIdx = 0; pIdx < pagesData.length; pIdx++) {
      const pData = pagesData[pIdx];
      const { pageWidth, pageHeight, fragments } = pData;

      const percent = 65 + Math.round((pIdx / pagesData.length) * 30);
      ctx.postMessage({
        type: 'progress',
        current: pIdx + 1,
        total: numPages,
        percent,
        statusText: `Reconstructing document styles and formatting for page ${pIdx + 1}...`,
      });

      if (pIdx > 0) {
        docxChildren.push(
          new Paragraph({
            children: [new PageBreak()],
          })
        );
      }

      if (fragments.length === 0) {
        // Scanned page or empty
        if (pIdx === 0 && extractedImages.length > 0) {
          for (const img of extractedImages) {
            const displayWidth = Math.min(460, img.width * 0.75);
            const displayHeight = Math.min(600, (displayWidth / img.width) * img.height);
            docxChildren.push(
              new Paragraph({
                children: [
                  new ImageRun({
                    type: img.type,
                    data: img.data,
                    transformation: { width: Math.round(displayWidth), height: Math.round(displayHeight) },
                  }),
                ],
                spacing: { before: 120, after: 120 },
              })
            );
          }
        }
        continue;
      }

      // Group fragments into physical lines
      fragments.sort((a, b) => a.top - b.top || a.x - b.x);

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

      // Separate running headers and running footers
      const contentLines: typeof lines = [];
      for (const l of lines) {
        const isHeader = l.top < 45 && (l.text.toLowerCase().includes('page') || l.text.includes('—') || l.text.toUpperCase() === l.text);
        const isFooter = l.top > pageHeight - 45 && (l.text.toLowerCase().includes('page') || l.text.toLowerCase().includes('confidential') || /^\d+$/.test(l.text));

        if (!isHeader && !isFooter) {
          contentLines.push(l);
        }
      }

      // Detect tables vs paragraphs
      const lineBlocks: Array<{ type: 'table'; rows: Array<RawFragment[]> } | { type: 'lines'; lines: typeof contentLines }> = [];
      let i = 0;

      while (i < contentLines.length) {
        const line = contentLines[i];
        const nonBlankFrags = line.fragments.filter((f) => f.str.trim().length > 0);

        if (nonBlankFrags.length >= 2) {
          // Lookahead for table rows
          const tableCandidateRows: Array<RawFragment[]> = [nonBlankFrags];
          let j = i + 1;
          while (j < contentLines.length) {
            const nextLine = contentLines[j];
            const nextFrags = nextLine.fragments.filter((f) => f.str.trim().length > 0);
            if (nextFrags.length >= 2 && Math.abs(nextLine.top - contentLines[j - 1].bottom) < 35) {
              tableCandidateRows.push(nextFrags);
              j++;
            } else {
              break;
            }
          }

          if (tableCandidateRows.length >= 2) {
            lineBlocks.push({ type: 'table', rows: tableCandidateRows });
            totalTableCount++;
            i = j;
            continue;
          }
        }

        if (lineBlocks.length > 0 && lineBlocks[lineBlocks.length - 1].type === 'lines') {
          (lineBlocks[lineBlocks.length - 1] as any).lines.push(line);
        } else {
          lineBlocks.push({ type: 'lines', lines: [line] });
        }
        i++;
      }

      // Render line blocks
      for (const block of lineBlocks) {
        if (block.type === 'table') {
          const rows = block.rows;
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
                          size: 19,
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
          docxChildren.push(new Paragraph({ spacing: { after: 140 } }));
        } else {
          // Normal lines - check for two-column reading order
          const curLines = block.lines;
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
            const topHeaders = fullSpanLines.filter((l) => l.top < Math.min(leftColLines[0].top, rightColLines[0].top));
            const bottomFooters = fullSpanLines.filter((l) => l.top > Math.max(leftColLines[leftColLines.length - 1].top, rightColLines[rightColLines.length - 1].top));

            leftColLines.sort((a, b) => a.top - b.top);
            rightColLines.sort((a, b) => a.top - b.top);

            orderedLines = [...topHeaders, ...leftColLines, ...rightColLines, ...bottomFooters];
          } else {
            orderedLines = curLines;
          }

          // Typeset paragraphs
          let curParaRuns: any[] = [];
          let curHeading: (typeof HeadingLevel)[keyof typeof HeadingLevel] | undefined = undefined;
          let isBullet = false;
          let lastLineBottom: number | null = null;

          const flushPara = () => {
            if (curParaRuns.length > 0) {
              totalParagraphCount++;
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

            let remainingFrags = [...l.fragments];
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
                  })
                );
              } else {
                curParaRuns.push(
                  new TextRun({
                    text: textWithSpace,
                    bold: frag.bold,
                    italics: frag.italic,
                    font: frag.isMono ? 'Courier New' : 'Calibri',
                    size: Math.round(frag.fontSize * 2),
                  })
                );
              }
            }

            if (!curHeading && !isBullet && !/[.:!?]$/.test(lineText)) {
              curParaRuns.push(new TextRun(' '));
            }

            lastLineBottom = l.bottom;
          }

          flushPara();
        }
      }

      // Render embedded images on this page if present
      if (pIdx === 0 && extractedImages.length > 0 && !isScan) {
        for (const img of extractedImages) {
          const displayWidth = Math.min(460, img.width * 0.75);
          const displayHeight = Math.min(600, (displayWidth / img.width) * img.height);
          docxChildren.push(
            new Paragraph({
              children: [
                new ImageRun({
                  type: img.type,
                  data: img.data,
                  transformation: { width: Math.round(displayWidth), height: Math.round(displayHeight) },
                }),
              ],
              spacing: { before: 120, after: 120 },
            })
          );
        }
      }
    }

    ctx.postMessage({
      type: 'progress',
      current: numPages,
      total: numPages,
      percent: 96,
      statusText: 'Assembling OpenXML Word package (.docx)...',
    });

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

    const blob = await Packer.toBlob(docx);
    const docxArrayBuffer = await blob.arrayBuffer();
    const docxBytes = new Uint8Array(docxArrayBuffer);

    const durationMs = Date.now() - startTime;

    const summary: PDFToWordSummary = {
      pageCount: numPages,
      wordCount: totalWordCount,
      paragraphCount: totalParagraphCount,
      tableCount: totalTableCount,
      imageCount: totalImageCount,
      isScan,
      durationMs,
    };

    ctx.postMessage(
      {
        type: 'success',
        id,
        docxBytes,
        summary,
      },
      [docxBytes.buffer]
    );
  } catch (err: any) {
    ctx.postMessage({
      type: 'error',
      id,
      error: err.message || 'Failed to convert PDF to Word document.',
    });
  }
};
