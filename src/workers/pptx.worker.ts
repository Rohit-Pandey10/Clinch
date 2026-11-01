import JSZip from 'jszip';
import { DOMParser } from '@xmldom/xmldom';
import { PDFDocument, rgb, StandardFonts, PDFPage, PDFFont } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

export interface SkippedElementsSummary {
  charts: number;
  smartArt: number;
  videos: number;
  animations: number;
  complexGradients: number;
}

export interface PptxWorkerRequest {
  id: string;
  fileBytes: Uint8Array;
}

export type PptxWorkerMessage =
  | { type: 'progress'; current: number; total: number; percent: number }
  | { type: 'success'; id: string; pdfBytes: Uint8Array; slideCount: number; skippedElements: SkippedElementsSummary }
  | { type: 'error'; id: string; error: string };

const ctx: Worker = self as any;

async function loadFontBytes(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

function parseHexColor(hex?: string | null): [number, number, number] | null {
  if (!hex || hex.length < 6) return null;
  const clean = hex.replace(/^#/, '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
  return [r, g, b];
}

function resolveColor(element: any): [number, number, number] | null {
  if (!element) return null;

  // 1. Direct srgbClr
  const srgb = element.getElementsByTagName('a:srgbClr')[0] || element.getElementsByTagName('srgbClr')[0];
  if (srgb) {
    const val = srgb.getAttribute('val');
    const parsed = parseHexColor(val);
    if (parsed) return parsed;
  }

  // 2. Scheme color mapping fallback
  const scheme = element.getElementsByTagName('a:schemeClr')[0] || element.getElementsByTagName('schemeClr')[0];
  if (scheme) {
    const val = scheme.getAttribute('val') || '';
    switch (val) {
      case 'accent1': return [0.15, 0.45, 0.85]; // blue
      case 'accent2': return [0.06, 0.72, 0.51]; // emerald
      case 'accent3': return [0.96, 0.62, 0.04]; // amber
      case 'accent4': return [0.93, 0.27, 0.27]; // red
      case 'accent5': return [0.55, 0.36, 0.96]; // purple
      case 'accent6': return [0.05, 0.65, 0.85]; // cyan
      case 'tx1': return [0.06, 0.09, 0.16];     // dark slate
      case 'tx2': return [0.4, 0.45, 0.55];      // secondary text
      case 'bg1': return [1.0, 1.0, 1.0];        // white
      case 'bg2': return [0.96, 0.97, 0.98];     // light gray
      default: return null;
    }
  }

  return null;
}

ctx.onmessage = async (event: MessageEvent<PptxWorkerRequest>) => {
  const { id, fileBytes } = event.data;

  const skipped: SkippedElementsSummary = {
    charts: 0,
    smartArt: 0,
    videos: 0,
    animations: 0,
    complexGradients: 0,
  };

  try {
    // 1. Load PPTX zip package
    const zip = await JSZip.loadAsync(fileBytes);

    // 2. Read ppt/presentation.xml for slide dimensions & ordering
    const presFile = zip.file('ppt/presentation.xml');
    if (!presFile) {
      throw new Error('Invalid PowerPoint file: presentation.xml is missing.');
    }
    const presXmlStr = await presFile.async('text');
    const domParser = new DOMParser();
    const presDoc = domParser.parseFromString(presXmlStr, 'application/xml');

    // Parse slide size in EMUs (12700 EMUs = 1 point)
    const sldSz = presDoc.getElementsByTagName('p:sldSz')[0] || presDoc.getElementsByTagName('sldSz')[0];
    const cx = parseInt(sldSz?.getAttribute('cx') || '9144000', 10);
    const cy = parseInt(sldSz?.getAttribute('cy') || '5143500', 10);
    const slideWidthPt = Math.max(100, Math.round(cx / 12700));
    const slideHeightPt = Math.max(100, Math.round(cy / 12700));

    // Read ppt/_rels/presentation.xml.rels to resolve slide relationship IDs
    const presRelsFile = zip.file('ppt/_rels/presentation.xml.rels');
    const relMap: Record<string, string> = {};
    if (presRelsFile) {
      const presRelsStr = await presRelsFile.async('text');
      const relsDoc = domParser.parseFromString(presRelsStr, 'application/xml');
      const relNodes = relsDoc.getElementsByTagName('Relationship');
      for (let i = 0; i < relNodes.length; i++) {
        const rId = relNodes[i].getAttribute('Id');
        const target = relNodes[i].getAttribute('Target');
        if (rId && target) {
          relMap[rId] = target;
        }
      }
    }

    // Determine ordered slide paths
    const sldIdNodes = presDoc.getElementsByTagName('p:sldId');
    const slidePaths: string[] = [];
    for (let i = 0; i < sldIdNodes.length; i++) {
      const rId = sldIdNodes[i].getAttribute('r:id') || sldIdNodes[i].getAttribute('id');
      if (rId && relMap[rId]) {
        const normalized = 'ppt/' + relMap[rId].replace(/^\/?(ppt\/)?/, '').replace(/^\.\.\//, '');
        slidePaths.push(normalized);
      }
    }

    // Fallback if sldId list is empty: scan zip for ppt/slides/slide*.xml
    if (slidePaths.length === 0) {
      const discovered = Object.keys(zip.files).filter((path) =>
        /^ppt\/slides\/slide\d+\.xml$/i.test(path)
      );
      discovered.sort((a, b) => {
        const numA = parseInt(a.replace(/\D/g, ''), 10) || 0;
        const numB = parseInt(b.replace(/\D/g, ''), 10) || 0;
        return numA - numB;
      });
      slidePaths.push(...discovered);
    }

    if (slidePaths.length === 0) {
      throw new Error('Presentation contains no slides to convert.');
    }

    // 3. Initialize PDF document & Unicode fonts
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);

    const [regBytes, boldBytes] = await Promise.all([
      loadFontBytes('/fonts/LiberationSans-Regular.ttf'),
      loadFontBytes('/fonts/LiberationSans-Bold.ttf'),
    ]);

    let regFont: PDFFont;
    let boldFont: PDFFont;

    if (regBytes && boldBytes) {
      regFont = await pdfDoc.embedFont(regBytes);
      boldFont = await pdfDoc.embedFont(boldBytes);
    } else {
      regFont = await pdfDoc.embedStandardFont(StandardFonts.Helvetica);
      boldFont = await pdfDoc.embedStandardFont(StandardFonts.HelveticaBold);
    }

    const totalSlides = slidePaths.length;

    // 4. Render each slide onto its own PDF page
    for (let sIdx = 0; sIdx < totalSlides; sIdx++) {
      const slidePath = slidePaths[sIdx];
      const slideFile = zip.file(slidePath);

      // Report progress
      ctx.postMessage({
        type: 'progress',
        current: sIdx + 1,
        total: totalSlides,
        percent: Math.round(((sIdx + 1) / totalSlides) * 100),
      });

      if (!slideFile) continue;

      const page = pdfDoc.addPage([slideWidthPt, slideHeightPt]);
      const slideXmlStr = await slideFile.async('text');
      const slideDoc = domParser.parseFromString(slideXmlStr, 'application/xml');

      // Check for slide-level animations (<p:timing>)
      const timingNodes = slideDoc.getElementsByTagName('p:timing');
      if (timingNodes.length > 0) {
        skipped.animations += timingNodes.length;
      }

      // Check for slide background fill (<p:bg>)
      const bgPr = slideDoc.getElementsByTagName('p:bgPr')[0] || slideDoc.getElementsByTagName('bgPr')[0];
      if (bgPr) {
        const bgColor = resolveColor(bgPr);
        if (bgColor) {
          page.drawRectangle({
            x: 0,
            y: 0,
            width: slideWidthPt,
            height: slideHeightPt,
            color: rgb(bgColor[0], bgColor[1], bgColor[2]),
          });
        }
      }

      // Parse slide relationships for embedded pictures (ppt/slides/_rels/slide{N}.xml.rels)
      const slideRelPath = slidePath.replace(/slides\/(slide\d+\.xml)$/, 'slides/_rels/$1.rels');
      const slideRelFile = zip.file(slideRelPath);
      const slideRelMap: Record<string, string> = {};

      if (slideRelFile) {
        const relStr = await slideRelFile.async('text');
        const sRelsDoc = domParser.parseFromString(relStr, 'application/xml');
        const sRelNodes = sRelsDoc.getElementsByTagName('Relationship');
        for (let r = 0; r < sRelNodes.length; r++) {
          const rId = sRelNodes[r].getAttribute('Id');
          const target = sRelNodes[r].getAttribute('Target');
          if (rId && target) {
            slideRelMap[rId] = target;
          }
        }
      }

      // Parse Shape Tree (<p:spTree>)
      const spTree = slideDoc.getElementsByTagName('p:spTree')[0] || slideDoc.getElementsByTagName('spTree')[0];
      if (!spTree) continue;

      const childNodes = spTree.childNodes;
      for (let c = 0; c < childNodes.length; c++) {
        const node = childNodes[c] as any;
        if (!node || node.nodeType !== 1) continue;

        const tagName = node.tagName || node.nodeName;

        // --- PICTURES (<p:pic>) ---
        if (tagName.includes('pic')) {
          try {
            // Transform & Coordinates
            const spPr = node.getElementsByTagName('p:spPr')[0] || node.getElementsByTagName('spPr')[0];
            const off = spPr?.getElementsByTagName('a:off')[0] || spPr?.getElementsByTagName('off')[0];
            const ext = spPr?.getElementsByTagName('a:ext')[0] || spPr?.getElementsByTagName('ext')[0];

            if (off && ext) {
              const xPt = parseInt(off.getAttribute('x') || '0', 10) / 12700;
              const yPt = parseInt(off.getAttribute('y') || '0', 10) / 12700;
              const wPt = parseInt(ext.getAttribute('cx') || '0', 10) / 12700;
              const hPt = parseInt(ext.getAttribute('cy') || '0', 10) / 12700;
              const pdfY = slideHeightPt - (yPt + hPt);

              // Blip relationship
              const blip = node.getElementsByTagName('a:blip')[0] || node.getElementsByTagName('blip')[0];
              const rId = blip?.getAttribute('r:embed') || blip?.getAttribute('embed');

              if (rId && slideRelMap[rId]) {
                const imgRelTarget = slideRelMap[rId];
                const resolvedImgPath = 'ppt/' + imgRelTarget.replace(/^\/?(ppt\/)?/, '').replace(/^\.\.\//, '');
                const imgZipFile = zip.file(resolvedImgPath);

                if (imgZipFile) {
                  const imgBytes = await imgZipFile.async('uint8array');
                  let embeddedImg: any = null;
                  try {
                    // Try PNG first, fallback to JPG
                    embeddedImg = await pdfDoc.embedPng(imgBytes);
                  } catch {
                    try {
                      embeddedImg = await pdfDoc.embedJpg(imgBytes);
                    } catch {
                      // Image format not supported by pdf-lib (e.g. WMF/EMF/TIFF)
                    }
                  }

                  if (embeddedImg) {
                    page.drawImage(embeddedImg, {
                      x: xPt,
                      y: pdfY,
                      width: wPt,
                      height: hPt,
                    });
                  }
                }
              }
            }
          } catch {
            // Silently continue on single image parse issue
          }
          continue;
        }

        // --- SHAPES & TEXT BOXES (<p:sp>) ---
        if (tagName.includes('sp') && !tagName.includes('nv') && !tagName.includes('grp')) {
          try {
            const spPr = node.getElementsByTagName('p:spPr')[0] || node.getElementsByTagName('spPr')[0];
            const off = spPr?.getElementsByTagName('a:off')[0] || spPr?.getElementsByTagName('off')[0];
            const ext = spPr?.getElementsByTagName('a:ext')[0] || spPr?.getElementsByTagName('ext')[0];

            let xPt = 0;
            let yPt = 0;
            let wPt = 0;
            let hPt = 0;
            let pdfY = 0;

            if (off && ext) {
              xPt = parseInt(off.getAttribute('x') || '0', 10) / 12700;
              yPt = parseInt(off.getAttribute('y') || '0', 10) / 12700;
              wPt = parseInt(ext.getAttribute('cx') || '0', 10) / 12700;
              hPt = parseInt(ext.getAttribute('cy') || '0', 10) / 12700;
              pdfY = slideHeightPt - (yPt + hPt);
            }

            // Check for complex gradients
            if (spPr?.getElementsByTagName('a:gradFill').length > 0) {
              skipped.complexGradients++;
            }

            // Draw shape fill if present
            if (spPr && wPt > 0 && hPt > 0) {
              const fillColor = resolveColor(spPr);
              const prstGeom = spPr.getElementsByTagName('a:prstGeom')[0] || spPr.getElementsByTagName('prstGeom')[0];
              const shapeType = prstGeom?.getAttribute('prst') || 'rect';

              if (fillColor) {
                if (shapeType === 'ellipse') {
                  page.drawEllipse({
                    x: xPt + wPt / 2,
                    y: pdfY + hPt / 2,
                    xScale: wPt / 2,
                    yScale: hPt / 2,
                    color: rgb(fillColor[0], fillColor[1], fillColor[2]),
                  });
                } else {
                  page.drawRectangle({
                    x: xPt,
                    y: pdfY,
                    width: wPt,
                    height: hPt,
                    color: rgb(fillColor[0], fillColor[1], fillColor[2]),
                  });
                }
              }
            }

            // Draw Text Body (<p:txBody>)
            const txBody = node.getElementsByTagName('p:txBody')[0] || node.getElementsByTagName('txBody')[0];
            if (txBody) {
              const paragraphs = txBody.getElementsByTagName('a:p');
              let currentLineY = slideHeightPt - yPt - 16;

              for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
                const para = paragraphs[pIdx];
                const pPr = para.getElementsByTagName('a:pPr')[0] || para.getElementsByTagName('pPr')[0];
                const lvl = parseInt(pPr?.getAttribute('lvl') || '0', 10);
                const algn = pPr?.getAttribute('algn') || 'l';

                const runs = para.getElementsByTagName('a:r');
                let paraFullText = '';
                const runItems: { text: string; fontSize: number; isBold: boolean; color: [number, number, number] }[] = [];

                for (let rIdx = 0; rIdx < runs.length; rIdx++) {
                  const rNode = runs[rIdx];
                  const tNode = rNode.getElementsByTagName('a:t')[0] || rNode.getElementsByTagName('t')[0];
                  const textContent = tNode?.textContent || '';
                  if (!textContent) continue;

                  const rPr = rNode.getElementsByTagName('a:rPr')[0] || rNode.getElementsByTagName('rPr')[0];
                  const rawSz = parseInt(rPr?.getAttribute('sz') || '1400', 10);
                  const fontSize = Math.max(7, Math.min(60, rawSz / 100));
                  const isBold = rPr?.getAttribute('b') === '1' || rPr?.getAttribute('b') === 'true';
                  const textColor = resolveColor(rPr) || [0.1, 0.12, 0.16];

                  runItems.push({ text: textContent, fontSize, isBold, color: textColor });
                  paraFullText += textContent;
                }

                if (runItems.length === 0) {
                  currentLineY -= 14;
                  continue;
                }

                // Bullet styling
                const bulletIndent = lvl * 18;
                const bulletPrefix = lvl > 0 ? '• ' : '';
                const baseFontSize = runItems[0].fontSize;

                // Estimate text width
                let totalTextWidth = 0;
                for (const item of runItems) {
                  const fontToUse = item.isBold ? boldFont : regFont;
                  try {
                    totalTextWidth += fontToUse.widthOfTextAtSize(item.text, item.fontSize);
                  } catch {
                    totalTextWidth += item.text.length * (item.fontSize * 0.55);
                  }
                }

                let startX = xPt + 4 + bulletIndent;
                if (algn === 'ctr') {
                  startX = xPt + Math.max(0, (wPt - totalTextWidth) / 2);
                } else if (algn === 'r') {
                  startX = xPt + Math.max(0, wPt - totalTextWidth - 8);
                }

                // Draw bullet if applicable
                if (bulletPrefix) {
                  try {
                    page.drawText(bulletPrefix, {
                      x: startX - 10,
                      y: currentLineY,
                      size: baseFontSize,
                      font: boldFont,
                      color: rgb(0.3, 0.35, 0.4),
                    });
                  } catch {
                    // Ignore bullet draw error
                  }
                }

                // Draw each text run
                let runX = startX;
                for (const item of runItems) {
                  const fontToUse = item.isBold ? boldFont : regFont;
                  try {
                    page.drawText(item.text, {
                      x: runX,
                      y: currentLineY,
                      size: item.fontSize,
                      font: fontToUse,
                      color: rgb(item.color[0], item.color[1], item.color[2]),
                    });
                    runX += fontToUse.widthOfTextAtSize(item.text, item.fontSize);
                  } catch {
                    // Fallback width estimation if glyph issue
                    runX += item.text.length * (item.fontSize * 0.55);
                  }
                }

                currentLineY -= baseFontSize * 1.3 + 4;
              }
            }
          } catch {
            // Silently continue on single shape parse issue
          }
          continue;
        }

        // --- UNSUPPORTED ELEMENTS TRACKING ---
        // Graphic frames: charts and SmartArt
        if (tagName.includes('graphicFrame')) {
          const innerXml = node.toString ? node.toString() : '';
          if (innerXml.includes('drawingml/2006/chart') || node.getElementsByTagName('c:chart').length > 0) {
            skipped.charts++;
          } else if (innerXml.includes('drawingml/2006/diagram')) {
            skipped.smartArt++;
          }
          continue;
        }

        // Media & Video
        if (tagName.includes('video') || node.getElementsByTagName('a:videoFile').length > 0) {
          skipped.videos++;
          continue;
        }
      }
    }

    // 5. Save generated PDF
    const pdfBytes = await pdfDoc.save();

    ctx.postMessage(
      {
        type: 'success',
        id,
        pdfBytes,
        slideCount: totalSlides,
        skippedElements: skipped,
      },
      [pdfBytes.buffer]
    );
  } catch (err: any) {
    ctx.postMessage({
      type: 'error',
      id,
      error: err?.message || 'Failed to convert PowerPoint presentation to PDF.',
    });
  }
};
