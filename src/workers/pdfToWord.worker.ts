import * as pdfjsLib from 'pdfjs-dist';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFStream } from 'pdf-lib';
import { LOCAL_LIMITS } from '../config/limits';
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
  PageOrientation,
  Packer,
} from 'docx';
import {
  type RawFragment,
  type PDFToWordSummary,
  type HeadingLevelKey,
  sanitizeXmlText,
  isValidHyperlinkUrl,
  detectFontStyle,
  clampHalfPoints,
  groupFragmentsIntoLines,
  filterRunningHeadersAndFooters,
  segmentLinesIntoBlocks,
  groupLinesIntoParagraphs,
  buildPngFromZlibScanlines,
  isValidJpeg,
  computeImageDisplaySize,
  formatPDFToWordError,
  shouldInsertSpaceBetween,
} from '../services/pdf/pdfToWord';

const ctx: Worker = self as unknown as Worker;

// Resolve versioned PDF.js worker URL safely inside module Web Workers
if (typeof self !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  const rel = `/pdf.worker-${pdfjsLib.version}.mjs`;
  const origin = self.location?.origin;
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    origin && origin !== 'null' ? new URL(rel, origin).href : rel;
}

const HEADING_MAP: Record<HeadingLevelKey, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
  H1: HeadingLevel.HEADING_1,
  H2: HeadingLevel.HEADING_2,
  H3: HeadingLevel.HEADING_3,
};

const MAX_EXTRACTED_IMAGES = LOCAL_LIMITS.pdfToWordMaxExtractedImages;
const MAX_SINGLE_IMAGE_BYTES = LOCAL_LIMITS.pdfToWordMaxSingleImageBytes;

interface ExtractedImage {
  data: Uint8Array;
  type: 'png' | 'jpg';
  width: number;
  height: number;
}

function getFilterNames(dict: PDFDict): string[] {
  const filterObj = dict.get(PDFName.of('Filter'));
  if (!filterObj) return [];
  if (filterObj instanceof PDFName) {
    return [filterObj.decodeText()];
  }
  if (filterObj instanceof PDFArray) {
    const names: string[] = [];
    for (let i = 0; i < filterObj.size(); i++) {
      const item = filterObj.get(i);
      if (item instanceof PDFName) names.push(item.decodeText());
    }
    return names;
  }
  return [];
}

function getColorSpaceName(dict: PDFDict, pdfLibDoc: PDFDocument): string {
  const cs = pdfLibDoc.context.lookup(dict.get(PDFName.of('ColorSpace')));
  if (cs instanceof PDFName) return cs.decodeText();
  if (cs instanceof PDFArray && cs.size() > 0) {
    const first = cs.get(0);
    if (first instanceof PDFName) return first.decodeText();
  }
  return '';
}

async function runStreamTransform(
  input: Uint8Array,
  stream: DecompressionStream | CompressionStream
): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  const ab = new ArrayBuffer(input.byteLength);
  new Uint8Array(ab).set(input);
  writer.write(ab);
  writer.close();

  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  const maxOutput = LOCAL_LIMITS.pdfToWordMaxDecompressBytes; // safety cap against zip bombs

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxOutput) {
      await reader.cancel();
      throw new Error('Image exceeds safe decompression limit.');
    }
    chunks.push(value);
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

/**
 * Decodes a single PDF FlateDecode image stream into a spec-compliant PNG file.
 * Returns null for unsupported color spaces, predictors, or bit depths so we never
 * embed a corrupt PNG that would cause Word to reject the .docx file.
 */
async function decodeFlateImageToPng(
  width: number,
  height: number,
  contents: Uint8Array,
  colorSpace: string,
  bitsPerComponent: number,
  decodeParms: PDFDict | null
): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined' || typeof CompressionStream === 'undefined') {
    return null;
  }
  if (bitsPerComponent !== 8 || width <= 0 || height <= 0 || width > 8000 || height > 8000) {
    return null;
  }

  let channels: number;
  let pngColorType: 0 | 2;
  if (colorSpace === 'DeviceRGB') {
    channels = 3;
    pngColorType = 2;
  } else if (colorSpace === 'DeviceGray') {
    channels = 1;
    pngColorType = 0;
  } else {
    return null;
  }

  // Only handle raw unpredicted streams (1) or PNG-predicted streams (10–15)
  let predictor = 1;
  if (decodeParms) {
    const predObj = decodeParms.get(PDFName.of('Predictor'));
    if (predObj instanceof PDFNumber) {
      predictor = predObj.asNumber();
    }
  }
  if (predictor !== 1 && (predictor < 10 || predictor > 15)) {
    return null;
  }

  const rowBytes = width * channels;
  const expectedRaw = rowBytes * height;
  const expectedPngFiltered = (rowBytes + 1) * height;

  const inflated = await runStreamTransform(contents, new DecompressionStream('deflate'));

  if (predictor >= 10 && inflated.length === expectedPngFiltered) {
    // Already PNG scanline-filtered — original Flate stream is directly valid as IDAT!
    return buildPngFromZlibScanlines(width, height, contents, pngColorType);
  }

  if (inflated.length !== expectedRaw) {
    return null;
  }

  // Prepend PNG filter byte 0x00 (None) to every scanline
  const withFilters = new Uint8Array(expectedPngFiltered);
  for (let y = 0; y < height; y++) {
    const dstOffset = y * (rowBytes + 1);
    withFilters[dstOffset] = 0;
    withFilters.set(inflated.subarray(y * rowBytes, (y + 1) * rowBytes), dstOffset + 1);
  }

  const recompressed = await runStreamTransform(withFilters, new CompressionStream('deflate'));
  return buildPngFromZlibScanlines(width, height, recompressed, pngColorType);
}

/**
 * Extracts valid embedded images mapped to their respective 0-based page indices.
 * Deduplicates repeated XObject references (e.g. watermarks/logos) across the document.
 */
async function extractImagesByPage(fileBytes: Uint8Array): Promise<Map<number, ExtractedImage[]>> {
  const pageImages = new Map<number, ExtractedImage[]>();
  const seenRefs = new Set<string>();
  let totalImages = 0;

  let pdfLibDoc: PDFDocument;
  try {
    pdfLibDoc = await PDFDocument.load(fileBytes, { ignoreEncryption: true });
  } catch {
    return pageImages;
  }

  const pages = pdfLibDoc.getPages();

  const visitResources = async (
    resourcesObj: unknown,
    pageIdx: number,
    visitedForms: Set<string>,
    depth: number
  ) => {
    if (depth > 3 || totalImages >= MAX_EXTRACTED_IMAGES || !resourcesObj) return;
    const resources = pdfLibDoc.context.lookup(resourcesObj as Parameters<typeof pdfLibDoc.context.lookup>[0]);
    if (!(resources instanceof PDFDict)) return;

    const xObjects = pdfLibDoc.context.lookup(resources.get(PDFName.of('XObject')));
    if (!(xObjects instanceof PDFDict)) return;

    for (const [, rawRef] of xObjects.entries()) {
      if (totalImages >= MAX_EXTRACTED_IMAGES) break;
      const refKey = rawRef?.toString?.() || '';
      if (refKey && seenRefs.has(refKey)) continue;

      const obj = pdfLibDoc.context.lookup(rawRef);
      if (!(obj instanceof PDFStream)) continue;

      const subtype = obj.dict.get(PDFName.of('Subtype'));
      if (subtype === PDFName.of('Form')) {
        if (refKey && visitedForms.has(refKey)) continue;
        if (refKey) visitedForms.add(refKey);
        await visitResources(obj.dict.get(PDFName.of('Resources')), pageIdx, visitedForms, depth + 1);
        continue;
      }

      if (subtype !== PDFName.of('Image')) continue;

      const filters = getFilterNames(obj.dict);
      if (filters.length !== 1) continue; // Skip multi-stage or unencoded complex filters

      const wObj = obj.dict.get(PDFName.of('Width'));
      const hObj = obj.dict.get(PDFName.of('Height'));
      const width = wObj instanceof PDFNumber ? wObj.asNumber() : 0;
      const height = hObj instanceof PDFNumber ? hObj.asNumber() : 0;
      if (width < 8 || height < 8) continue;

      const colorSpace = getColorSpaceName(obj.dict, pdfLibDoc);
      const bpcObj = obj.dict.get(PDFName.of('BitsPerComponent'));
      const bitsPerComponent = bpcObj instanceof PDFNumber ? bpcObj.asNumber() : 8;
      const contents = obj.getContents();
      if (!contents || contents.length < 24 || contents.length > MAX_SINGLE_IMAGE_BYTES) continue;

      let extracted: ExtractedImage | null = null;
      try {
        if (filters[0] === 'DCTDecode') {
          // Skip CMYK JPEGs (color inversion / unsupported in many DOCX viewers)
          if (colorSpace !== 'DeviceCMYK' && isValidJpeg(contents)) {
            extracted = { data: contents, type: 'jpg', width, height };
          }
        } else if (filters[0] === 'FlateDecode') {
          const dpLookup = pdfLibDoc.context.lookup(obj.dict.get(PDFName.of('DecodeParms')));
          const decodeParms = dpLookup instanceof PDFDict ? dpLookup : null;
          const pngBytes = await decodeFlateImageToPng(
            width,
            height,
            contents,
            colorSpace,
            bitsPerComponent,
            decodeParms
          );
          if (pngBytes) {
            extracted = { data: pngBytes, type: 'png', width, height };
          }
        }
      } catch {
        extracted = null;
      }

      if (extracted) {
        if (refKey) seenRefs.add(refKey);
        const list = pageImages.get(pageIdx) || [];
        list.push(extracted);
        pageImages.set(pageIdx, list);
        totalImages++;
      }
    }
  };

  for (let i = 0; i < pages.length; i++) {
    if (totalImages >= MAX_EXTRACTED_IMAGES) break;
    const res = pages[i].node.get(PDFName.of('Resources'));
    await visitResources(res, i, new Set<string>(), 0);
  }

  return pageImages;
}

function makeParagraphFromData(
  data: {
    runs: Array<{ text: string; bold: boolean; italic: boolean; isMono: boolean; fontSize: number; linkUrl?: string }>;
    heading?: HeadingLevelKey;
    listType?: 'bullet' | 'numbered';
    listMarker?: string;
  },
  medianFontSize: number
): Paragraph {
  const children: Array<TextRun | ExternalHyperlink> = [];

  // Preserve original numbering cleanly without attaching a conflicting Word bullet
  if (data.listType === 'numbered' && data.listMarker) {
    children.push(
      new TextRun({
        text: `${data.listMarker}\t`,
        font: 'Calibri',
        size: clampHalfPoints(data.runs[0]?.fontSize || medianFontSize, medianFontSize),
      })
    );
  }

  for (const run of data.runs) {
    const cleanText = sanitizeXmlText(run.text);
    if (!cleanText) continue;

    if (run.linkUrl) {
      children.push(
        new ExternalHyperlink({
          children: [
            new TextRun({
              text: cleanText,
              bold: run.bold,
              italics: run.italic,
              font: run.isMono ? 'Courier New' : 'Calibri',
              color: '0066CC',
              underline: {},
              size: clampHalfPoints(run.fontSize, medianFontSize),
            }),
          ],
          link: run.linkUrl,
        })
      );
    } else {
      children.push(
        new TextRun({
          text: cleanText,
          bold: run.bold,
          italics: run.italic,
          font: run.isMono ? 'Courier New' : 'Calibri',
          size: clampHalfPoints(run.fontSize, medianFontSize),
        })
      );
    }
  }

  return new Paragraph({
    children,
    heading: data.heading ? HEADING_MAP[data.heading] : undefined,
    bullet: data.listType === 'bullet' ? { level: 0 } : undefined,
    indent: data.listType === 'numbered' ? { left: 360, hanging: 240 } : undefined,
    spacing: {
      before: data.heading ? 200 : data.listType ? 50 : 90,
      after: data.heading ? 90 : data.listType ? 50 : 120,
    },
  });
}

ctx.onmessage = async (e: MessageEvent) => {
  const { id, fileBytes, options = {} } = e.data || {};
  const detectTables = options.detectTables !== false;
  const detectColumns = options.detectColumns !== false;
  const startTime = Date.now();

  let doc: pdfjsLib.PDFDocumentProxy | null = null;

  try {
    if (!(fileBytes instanceof Uint8Array) || fileBytes.length === 0) {
      throw new Error('The selected PDF file is empty.');
    }

    ctx.postMessage({
      type: 'progress',
      id,
      current: 0,
      total: 100,
      percent: 5,
      statusText: 'Opening PDF document and reading page structure...',
    });

    // Clone buffer before PDF.js consumes/transfers it
    const fileBytesForImages = fileBytes.slice();

    const loadingTask = pdfjsLib.getDocument({
      data: fileBytes,
      cMapPacked: true,
      isEvalSupported: false,
      stopAtErrors: false,
    });

    doc = await loadingTask.promise;
    const numPages = doc.numPages;

    if (numPages === 0) {
      throw new Error('The PDF document contains no pages.');
    }

    // Extract per-page embedded images safely
    const imagesByPage = await extractImagesByPage(fileBytesForImages);
    let totalImageCount = 0;
    for (const imgs of imagesByPage.values()) {
      totalImageCount += imgs.length;
    }

    const allFontSizes: number[] = [];
    let totalExtractedChars = 0;
    let totalWordCount = 0;

    const pagesRaw: Array<{
      pageNum: number;
      pageWidth: number;
      pageHeight: number;
      lines: ReturnType<typeof groupFragmentsIntoLines>;
    }> = [];

    // Pass 1: Extract text items, font styles, and link annotations per page
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      try {
        const viewport = page.getViewport({ scale: 1.0 });
        const { width: pageWidth, height: pageHeight } = viewport;

        const percent = 8 + Math.round((pageNum / numPages) * 52);
        ctx.postMessage({
          type: 'progress',
          id,
          current: pageNum,
          total: numPages,
          percent,
          statusText: `Reading text and links from page ${pageNum} of ${numPages}...`,
        });

        const textContent = await page.getTextContent();
        let annotations: Array<{ subtype?: string; url?: string; unsafeUrl?: string; rect?: number[] }> = [];
        try {
          annotations = (await page.getAnnotations({ intent: 'display' })) as Array<{
            subtype?: string;
            url?: string;
            unsafeUrl?: string;
            rect?: number[];
          }>;
        } catch {
          annotations = [];
        }

        // Convert link annotation rects into viewport space (handles rotation & CropBox!)
        const links: Array<{ x1: number; y1: number; x2: number; y2: number; url: string }> = [];
        for (const ann of annotations) {
          if (ann?.subtype !== 'Link') continue;
          const validUrl = isValidHyperlinkUrl(ann.url || ann.unsafeUrl);
          if (!validUrl || !Array.isArray(ann.rect) || ann.rect.length !== 4) continue;

          const rect = viewport.convertToViewportRectangle(ann.rect);
          links.push({
            x1: Math.min(rect[0], rect[2]),
            x2: Math.max(rect[0], rect[2]),
            y1: Math.min(rect[1], rect[3]),
            y2: Math.max(rect[1], rect[3]),
            url: validUrl,
          });
        }

        const fontMetaCache = new Map<string, { bold: boolean; italic: boolean; isMono: boolean }>();
        const getFontMeta = (fontName: string) => {
          const cached = fontMetaCache.get(fontName);
          if (cached) return cached;

          let fObj: { bold?: boolean; italic?: boolean; name?: string; loadedName?: string } | undefined;
          try {
            fObj = page.commonObjs.get(fontName) as
              | { bold?: boolean; italic?: boolean; name?: string; loadedName?: string }
              | undefined;
          } catch {
            fObj = undefined;
          }

          const meta = detectFontStyle(fontName, fObj);
          fontMetaCache.set(fontName, meta);
          return meta;
        };

        const fragments: RawFragment[] = [];
        for (const it of textContent.items) {
          if (!('str' in it) || !it.str) continue;
          const cleanStr = sanitizeXmlText(it.str);
          if (!cleanStr) continue;

          // Transform text matrix into viewport coordinates (fixes rotated/cropped PDFs)
          const tx = pdfjsLib.Util.transform(viewport.transform, it.transform);
          const fontSize = Math.round(Math.hypot(tx[0], tx[1]) * 10) / 10;
          const safeFontSize = Number.isFinite(fontSize) && fontSize > 0 ? fontSize : 11;
          const x = Math.round(tx[4] * 100) / 100;
          const baselineTop = Math.round(tx[5] * 100) / 100;
          const width = Math.round(Math.max(0, it.width || 0) * 100) / 100;
          const height = Math.round((it.height || safeFontSize) * 100) / 100;
          const top = Math.round((baselineTop - height) * 100) / 100;
          const bottom = top + height;

          const trimmed = cleanStr.trim();
          if (trimmed.length > 0) {
            totalExtractedChars += trimmed.length;
            totalWordCount += trimmed.split(/\s+/).filter(Boolean).length;
            // Sample font size weighted by char count (capped per fragment to avoid giant arrays)
            const weight = Math.min(20, trimmed.length);
            for (let c = 0; c < weight; c++) {
              allFontSizes.push(safeFontSize);
            }
          }

          const fontMeta = getFontMeta(it.fontName);

          let linkUrl: string | undefined;
          const centerX = x + width / 2;
          const centerY = top + height / 2;
          for (const lnk of links) {
            if (centerX >= lnk.x1 - 2 && centerX <= lnk.x2 + 2 && centerY >= lnk.y1 - 2 && centerY <= lnk.y2 + 2) {
              linkUrl = lnk.url;
              break;
            }
          }

          fragments.push({
            str: cleanStr,
            x,
            y: baselineTop,
            top,
            bottom,
            width,
            height,
            fontSize: safeFontSize,
            fontName: it.fontName,
            bold: fontMeta.bold,
            italic: fontMeta.italic,
            isMono: fontMeta.isMono,
            linkUrl,
          });
        }

        const lines = groupFragmentsIntoLines(fragments);
        pagesRaw.push({ pageNum, pageWidth, pageHeight, lines });
      } finally {
        page.cleanup();
      }
    }

    const isScan = totalExtractedChars < 15 && numPages > 0;

    allFontSizes.sort((a, b) => a - b);
    const medianFontSize =
      allFontSizes.length > 0 ? allFontSizes[Math.floor(allFontSizes.length / 2)] : 11;

    // Conservative multi-page running header/footer filtering
    const filteredPagesLines = filterRunningHeadersAndFooters(
      pagesRaw.map((p) => ({ pageHeight: p.pageHeight, lines: p.lines }))
    );

    const firstPage = pagesRaw[0];
    const isLandscape = firstPage.pageWidth > firstPage.pageHeight;
    const maxImageWidth = isLandscape ? 640 : 468;
    const maxImageHeight = isLandscape ? 420 : 580;

    let totalParagraphCount = 0;
    let totalTableCount = 0;
    const docxChildren: Array<Paragraph | Table> = [];

    // Pass 2: Reconstruct layout blocks and assemble OOXML elements
    for (let pIdx = 0; pIdx < pagesRaw.length; pIdx++) {
      const pData = pagesRaw[pIdx];
      const contentLines = filteredPagesLines[pIdx];
      const pageImgs = imagesByPage.get(pIdx) || [];

      const percent = 62 + Math.round(((pIdx + 1) / pagesRaw.length) * 30);
      ctx.postMessage({
        type: 'progress',
        id,
        current: pIdx + 1,
        total: numPages,
        percent,
        statusText: `Reconstructing layout for page ${pIdx + 1} of ${numPages}...`,
      });

      const hasContentOnPage = contentLines.length > 0 || pageImgs.length > 0;
      if (pIdx > 0 && hasContentOnPage && docxChildren.length > 0) {
        docxChildren.push(new Paragraph({ children: [new PageBreak()] }));
      }

      if (contentLines.length > 0) {
        const blocks = segmentLinesIntoBlocks(contentLines, {
          detectTables,
          detectColumns,
          pageWidth: pData.pageWidth,
        });

        for (const block of blocks) {
          if (block.type === 'table') {
            totalTableCount++;
            const tableRows: TableRow[] = block.alignedRows.map((rowCells, rowIdx) => {
              const isHeaderRow = rowIdx === 0;
              const cells = rowCells.map((cellFrags) => {
                const cellRuns: Array<TextRun | ExternalHyperlink> = [];
                let prevCellFrag: RawFragment | null = null;
                for (const frag of cellFrags) {
                  const clean = sanitizeXmlText(frag.str);
                  if (!clean) continue;

                  const needsSpace =
                    prevCellFrag !== null &&
                    shouldInsertSpaceBetween(prevCellFrag, { ...frag, str: clean });

                  if (needsSpace) {
                    cellRuns.push(
                      new TextRun({
                        text: ' ',
                        size: Math.min(22, clampHalfPoints(frag.fontSize, medianFontSize)),
                      })
                    );
                  }

                  const textRun = new TextRun({
                    text: clean,
                    bold: isHeaderRow || frag.bold,
                    italics: frag.italic,
                    font: frag.isMono ? 'Courier New' : 'Calibri',
                    color: frag.linkUrl ? '0066CC' : undefined,
                    underline: frag.linkUrl ? {} : undefined,
                    size: Math.min(22, clampHalfPoints(frag.fontSize, medianFontSize)),
                  });

                  if (frag.linkUrl) {
                    cellRuns.push(new ExternalHyperlink({ children: [textRun], link: frag.linkUrl }));
                  } else {
                    cellRuns.push(textRun);
                  }
                  prevCellFrag = { ...frag, str: clean };
                }

                return new TableCell({
                  children: [
                    new Paragraph({
                      children: cellRuns.length > 0 ? cellRuns : [new TextRun('')],
                      spacing: { before: 70, after: 70 },
                    }),
                  ],
                  shading: isHeaderRow
                    ? { fill: 'F0ECE2' }
                    : rowIdx % 2 === 1
                    ? { fill: 'FAF8F3' }
                    : undefined,
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 1, color: 'D6CFC2' },
                    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D6CFC2' },
                    left: { style: BorderStyle.SINGLE, size: 1, color: 'D6CFC2' },
                    right: { style: BorderStyle.SINGLE, size: 1, color: 'D6CFC2' },
                  },
                });
              });

              return new TableRow({
                children: cells,
                tableHeader: isHeaderRow,
                cantSplit: true,
              });
            });

            docxChildren.push(
              new Table({
                rows: tableRows,
                width: { size: 100, type: WidthType.PERCENTAGE },
              })
            );
            docxChildren.push(new Paragraph({ spacing: { after: 120 } }));
          } else {
            const paras = groupLinesIntoParagraphs(block.lines, medianFontSize);
            for (const p of paras) {
              totalParagraphCount++;
              docxChildren.push(makeParagraphFromData(p, medianFontSize));
            }
          }
        }
      }

      // Append validated embedded images belonging to this exact page
      for (const img of pageImgs) {
        const displaySize = computeImageDisplaySize(img.width, img.height, maxImageWidth, maxImageHeight);
        if (!displaySize) continue;
        docxChildren.push(
          new Paragraph({
            children: [
              new ImageRun({
                type: img.type,
                data: img.data,
                transformation: displaySize,
              }),
            ],
            spacing: { before: 120, after: 120 },
          })
        );
      }
    }

    ctx.postMessage({
      type: 'progress',
      id,
      current: numPages,
      total: numPages,
      percent: 96,
      statusText: 'Packaging Word (.docx) document...',
    });

    const pageWidthTwips = isLandscape ? 15840 : 12240;
    const pageHeightTwips = isLandscape ? 12240 : 15840;
    const marginTwips = isLandscape ? 1080 : 1440;

    const docx = new Document({
      sections: [
        {
          properties: {
            page: {
              size: {
                width: pageWidthTwips,
                height: pageHeightTwips,
                orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
              },
              margin: {
                top: marginTwips,
                right: marginTwips,
                bottom: marginTwips,
                left: marginTwips,
              },
            },
          },
          children:
            docxChildren.length > 0
              ? docxChildren
              : [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: isScan
                          ? 'No extractable text layer was found in this PDF. Run OCR on the document first to generate editable text.'
                          : 'This PDF document appears to be blank.',
                        italics: true,
                        color: '686259',
                      }),
                    ],
                  }),
                ],
        },
      ],
    });

    const blob = await Packer.toBlob(docx);
    const docxArrayBuffer = await blob.arrayBuffer();
    const docxBytes = new Uint8Array(docxArrayBuffer);

    const summary: PDFToWordSummary = {
      pageCount: numPages,
      wordCount: totalWordCount,
      paragraphCount: totalParagraphCount,
      tableCount: totalTableCount,
      imageCount: totalImageCount,
      isScan,
      durationMs: Date.now() - startTime,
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
  } catch (err: unknown) {
    ctx.postMessage({
      type: 'error',
      id,
      error: formatPDFToWordError(err),
    });
  } finally {
    if (doc) {
      try {
        await doc.destroy();
      } catch {
        // Ignore teardown errors
      }
    }
  }
};
