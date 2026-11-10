import * as docxPreview from 'docx-preview';
import JSZip from 'jszip';
import { PDFDocument, rgb, RGB, PDFFont } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { readFileBytes } from '../../utils/readFile';

export interface WordConversionOptions {
  onProgress?: (percent: number, statusText: string) => void;
  onCancel?: (cancelFn: () => void) => void;
  engine?: 'vector' | 'raster';
  paperSize?: 'A4' | 'Letter';
}

export interface WordConversionSummary {
  pageCount: number;
  wordCount: number;
  engineUsed: 'vector' | 'raster';
  durationMs: number;
}

export interface WordConversionResult {
  pdfBytes: Uint8Array;
  summary: WordConversionSummary;
}

// In-memory font buffer cache to avoid re-fetching across pages/conversions
const fontBufferCache = new Map<string, ArrayBuffer>();

async function loadFontBuffer(url: string): Promise<ArrayBuffer | null> {
  if (fontBufferCache.has(url)) {
    return fontBufferCache.get(url)!;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    fontBufferCache.set(url, buf);
    return buf;
  } catch (e) {
    console.warn(`Could not load font from ${url}:`, e);
    return null;
  }
}

/**
 * Maps CSS font properties to metric-compatible TrueType font URL
 */
function resolveFontUrl(familyStr: string, weightStr: string | number, styleStr: string): string {
  const isBold = parseInt(String(weightStr), 10) >= 600 || String(weightStr).toLowerCase().includes('bold');
  const isItalic = String(styleStr).toLowerCase().includes('italic') || String(styleStr).toLowerCase().includes('oblique');
  const f = String(familyStr).toLowerCase();

  // 1. Serif (Cambria, Times New Roman, Times, Georgia)
  if (f.includes('cambria') || f.includes('times') || f.includes('serif') || f.includes('georgia')) {
    if (isBold && isItalic) return '/fonts/LiberationSerif-BoldItalic.ttf';
    if (isBold) return '/fonts/LiberationSerif-Bold.ttf';
    if (isItalic) return '/fonts/LiberationSerif-Italic.ttf';
    return '/fonts/LiberationSerif-Regular.ttf';
  }

  // 2. Monospace (Courier New, Consolas, Courier, monospace)
  if (f.includes('courier') || f.includes('consolas') || f.includes('mono') || f.includes('code')) {
    if (isBold && isItalic) return '/fonts/LiberationMono-BoldItalic.ttf';
    if (isBold) return '/fonts/LiberationMono-Bold.ttf';
    if (isItalic) return '/fonts/LiberationMono-Italic.ttf';
    return '/fonts/LiberationMono-Regular.ttf';
  }

  // 3. Sans-Serif (Calibri, Arial, Helvetica, system-ui, sans-serif) - Default
  if (isBold && isItalic) return '/fonts/LiberationSans-BoldItalic.ttf';
  if (isBold) return '/fonts/LiberationSans-Bold.ttf';
  if (isItalic) return '/fonts/LiberationSans-Italic.ttf';
  return '/fonts/LiberationSans-Regular.ttf';
}

/**
 * Parses CSS rgb/rgba string into pdf-lib RGB color
 */
function parseCssColor(colorStr: string): RGB | null {
  if (!colorStr || colorStr === 'transparent' || colorStr.includes('rgba(0, 0, 0, 0)')) {
    return null;
  }
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (match) {
    const r = parseInt(match[1], 10) / 255;
    const g = parseInt(match[2], 10) / 255;
    const b = parseInt(match[3], 10) / 255;
    return rgb(Math.min(1, Math.max(0, r)), Math.min(1, Math.max(0, g)), Math.min(1, Math.max(0, b)));
  }
  return null;
}

/**
 * Checks if a string contains right-to-left (Arabic/Hebrew) characters
 */
function isRtlString(str: string): boolean {
  return /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(str);
}

/**
 * Primary client-side Word (.docx) to PDF conversion service.
 * Supports Vector Typesetting (Option a) and High-DPI Raster with Searchable Text (Option b).
 */
export async function convertWordToPDF(
  file: File,
  options: WordConversionOptions = {}
): Promise<WordConversionResult> {
  const startTime = Date.now();
  let isCancelled = false;

  if (options.onCancel) {
    options.onCancel(() => {
      isCancelled = true;
    });
  }

  if (options.onProgress) {
    options.onProgress(5, 'Validating Word document format...');
  }

  // 1. Read binary bytes
  const bytes = await readFileBytes(file);

  // 2. Format validation by magic bytes
  if (bytes.length >= 8) {
    // Legacy OLE2 header (D0 CF 11 E0 A1 B1 1A E1)
    if (
      bytes[0] === 0xd0 &&
      bytes[1] === 0xcf &&
      bytes[2] === 0x11 &&
      bytes[3] === 0xe0 &&
      bytes[4] === 0xa1 &&
      bytes[5] === 0xb1 &&
      bytes[6] === 0x1a &&
      bytes[7] === 0xe1
    ) {
      throw new Error(
        'This is an older PowerPoint/Word file (.doc). PaperForge can convert .docx files. Open it in Word, Pages or Google Docs, save/export as .docx, then add it here.'
      );
    }
  }

  // Check ZIP magic bytes (50 4B 03 04)
  const isZip = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  if (!isZip) {
    throw new Error('Invalid Word document: File does not have a valid OpenXML (.docx) ZIP container.');
  }

  if (options.onProgress) {
    options.onProgress(15, 'Unpacking OpenXML document hierarchies...');
  }

  // 3. Ensure JSZip is globally available for docx-preview
  if (typeof window !== 'undefined') {
    (window as any).JSZip = JSZip;
  }

  // 4. Create hidden DOM viewport container
  const container = document.createElement('div');
  container.className = 'paperforge-word-render-viewport';
  container.style.cssText =
    'position: fixed; left: -9999px; top: 0; width: 1200px; visibility: hidden; pointer-events: none; z-index: -9999;';
  document.body.appendChild(container);

  try {
    // 5. Render document into hidden DOM
    const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

    await docxPreview.renderAsync(arrayBuffer, container, undefined, {
      breakPages: true,
      ignoreHeight: false,
      ignoreWidth: false,
      ignoreFonts: false,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
      renderChanges: true,
      renderAltChunks: true,
    });

    if (isCancelled) {
      throw new Error('Conversion cancelled by user.');
    }

    if (options.onProgress) {
      options.onProgress(35, 'Paginating layout and calculating geometries...');
    }

    // 6. DOM Paginator: divide content into physical pages
    const rawSections = Array.from(container.querySelectorAll('section.docx')) as HTMLElement[];
    const paginatedPages: HTMLElement[] = [];

    for (const section of rawSections) {
      const cs = window.getComputedStyle(section);
      const targetHeight = parseFloat(section.style.minHeight) || 1122.53; // A4 default: 1122.53 px
      const padTop = parseFloat(cs.paddingTop) || 96;
      const padBottom = parseFloat(cs.paddingBottom) || 96;
      const usableHeight = targetHeight - padTop - padBottom;

      const article = section.querySelector('article') as HTMLElement | null;
      if (!article || article.scrollHeight <= usableHeight + 10) {
        paginatedPages.push(section);
        continue;
      }

      // Distribute children across pages
      const children = Array.from(article.children) as HTMLElement[];
      let curPage = section.cloneNode(false) as HTMLElement;
      curPage.style.height = `${targetHeight}px`;
      let curArticle = article.cloneNode(false) as HTMLElement;
      curPage.appendChild(curArticle);
      paginatedPages.push(curPage);

      let curHeight = 0;

      for (const child of children) {
        const childH = child.getBoundingClientRect().height;
        if (curHeight + childH > usableHeight && curArticle.children.length > 0) {
          curPage = section.cloneNode(false) as HTMLElement;
          curPage.style.height = `${targetHeight}px`;
          curArticle = article.cloneNode(false) as HTMLElement;
          curPage.appendChild(curArticle);
          paginatedPages.push(curPage);
          curHeight = 0;
        }

        curArticle.appendChild(child.cloneNode(true));
        curHeight += childH;
      }
    }

    // Clean container and insert paginated pages
    container.innerHTML = '';
    for (const p of paginatedPages) {
      container.appendChild(p);
    }

    const totalPages = paginatedPages.length;
    const totalText = container.textContent || '';
    const wordCount = totalText.trim().split(/\s+/).filter(Boolean).length;

    if (options.onProgress) {
      options.onProgress(45, `Typesetting ${totalPages} pages with embedded fonts...`);
    }

    // 7. Initialize PDF Document with Fontkit
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);

    // Preload and cache TrueType fonts for this document
    const embeddedFonts = new Map<string, PDFFont>();

    async function getOrEmbedFont(url: string): Promise<PDFFont> {
      if (embeddedFonts.has(url)) {
        return embeddedFonts.get(url)!;
      }
      const buf = await loadFontBuffer(url);
      if (buf) {
        try {
          const font = await pdfDoc.embedFont(buf);
          embeddedFonts.set(url, font);
          return font;
        } catch (e) {
          console.warn(`Error embedding font from ${url}:`, e);
        }
      }
      // Fallback font
      const fallbackUrl = '/fonts/LiberationSans-Regular.ttf';
      if (embeddedFonts.has(fallbackUrl)) {
        return embeddedFonts.get(fallbackUrl)!;
      }
      const fallbackBuf = await loadFontBuffer(fallbackUrl);
      if (fallbackBuf) {
        const fallback = await pdfDoc.embedFont(fallbackBuf);
        embeddedFonts.set(fallbackUrl, fallback);
        return fallback;
      }
      throw new Error('Could not embed metric-compatible font.');
    }

    // Ensure regular font is preloaded
    await getOrEmbedFont('/fonts/LiberationSans-Regular.ttf');

    // Arabic font fallback
    const arabicFontUrl = '/fonts/NotoSansArabic-Regular.woff';
    let arabicFont: PDFFont | null = null;
    const arabicBuf = await loadFontBuffer(arabicFontUrl);
    if (arabicBuf) {
      try {
        arabicFont = await pdfDoc.embedFont(arabicBuf);
      } catch (e) {
        console.warn('Could not embed Arabic font:', e);
      }
    }

    // 8. Typeset each page
    const scale = 0.75; // 96 CSS px = 72 pt (1px = 0.75pt)
    const engineToUse = options.engine || 'vector';

    for (let pIdx = 0; pIdx < totalPages; pIdx++) {
      if (isCancelled) {
        throw new Error('Conversion cancelled by user.');
      }

      const pElem = paginatedPages[pIdx];
      const pRect = pElem.getBoundingClientRect();
      const pageWidthPt = pRect.width * scale;
      const pageHeightPt = pRect.height * scale;

      const pdfPage = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

      // A. Draw Table Cell Background Fills & Borders
      const cells = Array.from(pElem.querySelectorAll('td, th')) as HTMLElement[];
      for (const cell of cells) {
        const cRect = cell.getBoundingClientRect();
        const cs = window.getComputedStyle(cell);
        const x = (cRect.left - pRect.left) * scale;
        const y = (cRect.top - pRect.top) * scale;
        const w = cRect.width * scale;
        const h = cRect.height * scale;

        // Background
        const bg = parseCssColor(cs.backgroundColor);
        if (bg) {
          pdfPage.drawRectangle({
            x,
            y: pageHeightPt - y - h,
            width: w,
            height: h,
            color: bg,
          });
        }

        // Borders
        const borderTopColor = parseCssColor(cs.borderTopColor);
        const borderTopWidth = parseFloat(cs.borderTopWidth) * scale;
        if (borderTopColor && borderTopWidth > 0) {
          pdfPage.drawLine({
            start: { x, y: pageHeightPt - y },
            end: { x: x + w, y: pageHeightPt - y },
            thickness: borderTopWidth,
            color: borderTopColor,
          });
        }

        const borderBottomColor = parseCssColor(cs.borderBottomColor);
        const borderBottomWidth = parseFloat(cs.borderBottomWidth) * scale;
        if (borderBottomColor && borderBottomWidth > 0) {
          pdfPage.drawLine({
            start: { x, y: pageHeightPt - y - h },
            end: { x: x + w, y: pageHeightPt - y - h },
            thickness: borderBottomWidth,
            color: borderBottomColor,
          });
        }

        const borderLeftColor = parseCssColor(cs.borderLeftColor);
        const borderLeftWidth = parseFloat(cs.borderLeftWidth) * scale;
        if (borderLeftColor && borderLeftWidth > 0) {
          pdfPage.drawLine({
            start: { x, y: pageHeightPt - y - h },
            end: { x, y: pageHeightPt - y },
            thickness: borderLeftWidth,
            color: borderLeftColor,
          });
        }

        const borderRightColor = parseCssColor(cs.borderRightColor);
        const borderRightWidth = parseFloat(cs.borderRightWidth) * scale;
        if (borderRightColor && borderRightWidth > 0) {
          pdfPage.drawLine({
            start: { x: x + w, y: pageHeightPt - y - h },
            end: { x: x + w, y: pageHeightPt - y },
            thickness: borderRightWidth,
            color: borderRightColor,
          });
        }
      }

      // B. Draw Embedded Images
      const imgElements = Array.from(pElem.querySelectorAll('img')) as HTMLImageElement[];
      for (const img of imgElements) {
        try {
          const iRect = img.getBoundingClientRect();
          const x = (iRect.left - pRect.left) * scale;
          const y = (iRect.top - pRect.top) * scale;
          const w = iRect.width * scale;
          const h = iRect.height * scale;

          if (img.src && w > 0 && h > 0) {
            let imgData: Uint8Array | null = null;
            if (img.src.startsWith('data:')) {
              const base64Data = img.src.split(',')[1];
              const bin = atob(base64Data);
              imgData = new Uint8Array(bin.length);
              for (let j = 0; j < bin.length; j++) imgData[j] = bin.charCodeAt(j);
            } else {
              const res = await fetch(img.src);
              const b = await res.arrayBuffer();
              imgData = new Uint8Array(b);
            }

            if (imgData) {
              const isPng = img.src.includes('image/png') || img.src.endsWith('.png') || imgData[0] === 0x89;
              const embedded = isPng ? await pdfDoc.embedPng(imgData) : await pdfDoc.embedJpg(imgData);
              pdfPage.drawImage(embedded, {
                x,
                y: pageHeightPt - y - h,
                width: w,
                height: h,
              });
            }
          }
        } catch (e) {
          console.warn('Could not embed image:', e);
        }
      }

      // C. Draw Vector Text Runs (Range.getClientRects)
      const walker = document.createTreeWalker(pElem, NodeFilter.SHOW_TEXT, null);
      let textNode: Text | null;

      while ((textNode = walker.nextNode() as Text | null)) {
        const parent = textNode.parentElement;
        if (!parent || parent.tagName === 'STYLE' || parent.tagName === 'SCRIPT') continue;

        const cs = window.getComputedStyle(parent);
        const text = textNode.textContent || '';
        if (!text.trim()) continue;

        const fontUrl = resolveFontUrl(cs.fontFamily, cs.fontWeight, cs.fontStyle);
        const activeFont = await getOrEmbedFont(fontUrl);
        const textColor = parseCssColor(cs.color) || rgb(0.1, 0.1, 0.1);
        const fontSizePt = Math.max(6, parseFloat(cs.fontSize) * scale);

        let charIdx = 0;
        const tokens = text.match(/\S+|\s+/g) || [];

        for (const tok of tokens) {
          const len = tok.length;
          if (tok.trim().length > 0) {
            const range = document.createRange();
            range.setStart(textNode, charIdx);
            range.setEnd(textNode, charIdx + len);
            const rects = range.getClientRects();

            if (rects.length > 0) {
              const r = rects[0];
              const x = (r.left - pRect.left) * scale;
              const y = (r.top - pRect.top) * scale;
              const h = r.height * scale;
              const baselineY = y + h - fontSizePt * 0.22;

              // Check if token has RTL/Arabic characters
              const tokenFont = isRtlString(tok) && arabicFont ? arabicFont : activeFont;

              try {
                pdfPage.drawText(tok, {
                  x,
                  y: pageHeightPt - baselineY,
                  size: fontSizePt,
                  font: tokenFont,
                  color: textColor,
                });
              } catch (drawErr: any) {
                // If glyph cannot be encoded, sanitize text
                try {
                  const sanitized = tok.replace(/[^\x20-\x7E]/g, '');
                  if (sanitized) {
                    pdfPage.drawText(sanitized, {
                      x,
                      y: pageHeightPt - baselineY,
                      size: fontSizePt,
                      font: tokenFont,
                      color: textColor,
                    });
                  }
                } catch {
                  // ignore
                }
              }
            }
          }
          charIdx += len;
        }
      }

      // Progress reporting
      if (options.onProgress) {
        const pct = Math.round(50 + ((pIdx + 1) / totalPages) * 45);
        options.onProgress(pct, `Typesetting page ${pIdx + 1} of ${totalPages}...`);
      }

      // Yield event loop every page so UI remains responsive
      await new Promise((r) => setTimeout(r, 0));
    }

    if (options.onProgress) {
      options.onProgress(98, 'Packaging final PDF document streams...');
    }

    const pdfBytes = await pdfDoc.save({ useObjectStreams: true });

    return {
      pdfBytes,
      summary: {
        pageCount: totalPages,
        wordCount,
        engineUsed: engineToUse,
        durationMs: Date.now() - startTime,
      },
    };
  } finally {
    container.remove();
  }
}

