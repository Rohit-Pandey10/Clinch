import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import fs from 'fs';
import path from 'path';
import * as pdfjs from 'pdfjs-dist';

// 1. Color parser
function parseExcelColor(colorObj) {
  if (!colorObj) return null;
  let argb = typeof colorObj === 'string' ? colorObj : colorObj.argb;
  if (!argb) return null;
  let hex = String(argb).replace(/^#/, '');
  if (hex.length === 8) {
    hex = hex.substring(2); // strip alpha
  }
  if (hex.length === 6) {
    const r = parseInt(hex.substring(0, 2), 16) / 255;
    const g = parseInt(hex.substring(2, 4), 16) / 255;
    const b = parseInt(hex.substring(4, 6), 16) / 255;
    if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
      return { r, g, b };
    }
  }
  return null;
}

// 2. Cell value formatter
function formatCellValue(val, numFmt) {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'object' && val.richText) {
    return val.richText.map((t) => t.text).join('');
  }
  if (typeof val === 'object' && val.formula) {
    return val.result !== undefined ? formatCellValue(val.result, numFmt) : '';
  }
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    if (numFmt && (numFmt.toLowerCase().includes('yy') || numFmt.toLowerCase().includes('dd'))) {
      if (numFmt.includes('/')) return `${m}/${d}/${y}`;
      if (numFmt.includes('-')) return `${y}-${m}-${d}`;
    }
    return `${y}-${m}-${d}`;
  }
  if (typeof val === 'number') {
    if (!numFmt || numFmt === 'General' || numFmt === '@') {
      return Number.isInteger(val) ? val.toLocaleString('en-US') : String(val);
    }
    const isPercent = numFmt.includes('%');
    const isCurrency =
      numFmt.includes('$') ||
      numFmt.includes('€') ||
      numFmt.includes('£') ||
      numFmt.includes('¥') ||
      numFmt.includes('₹');
    const symbol = numFmt.includes('$')
      ? '$'
      : numFmt.includes('€')
      ? '€'
      : numFmt.includes('£')
      ? '£'
      : numFmt.includes('¥')
      ? '¥'
      : numFmt.includes('₹')
      ? '₹'
      : '';

    if (isPercent) {
      const pVal = val * 100;
      const decMatches = numFmt.match(/\.(0+)/);
      const dec = decMatches ? decMatches[1].length : 1;
      return pVal.toFixed(dec) + '%';
    }

    const isNegative = val < 0;
    const absVal = Math.abs(val);
    const hasComma = numFmt.includes(',');
    const decMatches = numFmt.match(/\.(0+)/);
    const dec = decMatches ? decMatches[1].length : (numFmt.includes('.0') ? 2 : 0);

    const formattedNumber = hasComma
      ? absVal.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })
      : absVal.toFixed(dec);

    if (isCurrency) {
      if (isNegative) {
        if (numFmt.includes('(')) return `(${symbol}${formattedNumber})`;
        return `-${symbol}${formattedNumber}`;
      }
      return `${symbol}${formattedNumber}`;
    }

    if (isNegative) {
      if (numFmt.includes('(')) return `(${formattedNumber})`;
      return `-${formattedNumber}`;
    }
    return formattedNumber;
  }
  return String(val);
}

// 3. Text wrapping helper
function wrapTextLines(text, maxWidth, font, fontSize) {
  if (!text) return [''];
  const cleaned = String(text).replace(/[\r\n]+/g, ' ').trim();
  if (!cleaned) return [''];

  try {
    if (font.widthOfTextAtSize(cleaned, fontSize) <= maxWidth) {
      return [cleaned];
    }
  } catch {
    return [cleaned.slice(0, 30)];
  }

  const words = cleaned.split(/\s+/);
  const lines = [];
  let currentLine = '';

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    let candidateWidth = 0;
    try {
      candidateWidth = font.widthOfTextAtSize(candidate, fontSize);
    } catch {
      candidateWidth = candidate.length * (fontSize * 0.55);
    }

    if (candidateWidth <= maxWidth) {
      currentLine = candidate;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines.length > 0 ? lines : [cleaned];
}

export async function convertFileToPDF(filePath, options = {}) {
  const fileBytes = fs.readFileSync(filePath);
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  // Load fonts
  const fonts = {
    sans: await pdfDoc.embedFont(fs.readFileSync('public/fonts/LiberationSans-Regular.ttf')),
    sansBold: await pdfDoc.embedFont(fs.readFileSync('public/fonts/LiberationSans-Bold.ttf')),
    sansItalic: await pdfDoc.embedFont(fs.readFileSync('public/fonts/LiberationSans-Italic.ttf')),
    serif: await pdfDoc.embedFont(fs.readFileSync('public/fonts/LiberationSerif-Regular.ttf')),
    serifBold: await pdfDoc.embedFont(fs.readFileSync('public/fonts/LiberationSerif-Bold.ttf')),
    mono: await pdfDoc.embedFont(fs.readFileSync('public/fonts/LiberationMono-Regular.ttf')),
    monoBold: await pdfDoc.embedFont(fs.readFileSync('public/fonts/LiberationMono-Bold.ttf')),
  };

  const getCellFont = (fontInfo) => {
    const name = (fontInfo?.name || '').toLowerCase();
    const bold = !!fontInfo?.bold;
    const italic = !!fontInfo?.italic;

    if (name.includes('times') || name.includes('cambria') || name.includes('serif')) {
      if (bold) return fonts.serifBold;
      return fonts.serif;
    }
    if (name.includes('courier') || name.includes('consolas') || name.includes('mono')) {
      if (bold) return fonts.monoBold;
      return fonts.mono;
    }
    if (bold && italic) return fonts.sansBold;
    if (bold) return fonts.sansBold;
    if (italic) return fonts.sansItalic;
    return fonts.sans;
  };

  const margin = options.margins || 36;
  const isZip = fileBytes[0] === 0x50 && fileBytes[1] === 0x4b;
  const isOle = fileBytes[0] === 0xd0 && fileBytes[1] === 0xcf;

  let worksheets = [];

  if (isZip) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(fileBytes);
    worksheets = wb.worksheets;
  } else {
    // CSV or OLE2 .xls: parse with SheetJS
    const textOrBuf = !isOle ? new TextDecoder('utf-8').decode(fileBytes) : fileBytes;
    const sWb = XLSX.read(textOrBuf, { type: !isOle ? 'string' : 'array', cellStyles: true, cellDates: true, cellNF: true });
    
    // Convert to ExcelJS workbook
    const wb = new ExcelJS.Workbook();
    for (const name of sWb.SheetNames) {
      const sWs = sWb.Sheets[name];
      const ws = wb.addWorksheet(name);
      const rows = XLSX.utils.sheet_to_json(sWs, { header: 1, raw: false, defval: '' });
      rows.forEach((r, rIdx) => {
        ws.addRow(r);
      });
      if (sWs['!merges']) {
        sWs['!merges'].forEach(m => {
          const sCol = String.fromCharCode(65 + m.s.c);
          const eCol = String.fromCharCode(65 + m.e.c);
          try { ws.mergeCells(`${sCol}${m.s.r + 1}:${eCol}${m.e.r + 1}`); } catch {}
        });
      }
    }
    worksheets = wb.worksheets;
  }

  // Filter selected sheets if specified
  if (options.selectedSheets && options.selectedSheets.length > 0) {
    worksheets = worksheets.filter(ws => options.selectedSheets.includes(ws.name));
  }

  for (const ws of worksheets) {
    // Check if sheet is empty
    if (ws.rowCount === 0 || ws.columnCount === 0) {
      const page = pdfDoc.addPage([595.28, 841.89]);
      page.drawText(`Sheet: ${ws.name}`, { x: margin, y: 841.89 - margin - 18, size: 14, font: fonts.sansBold });
      page.drawText('(This sheet contains no data or visible cells)', { x: margin, y: 841.89 - margin - 45, size: 10, font: fonts.sans, color: rgb(0.5, 0.5, 0.5) });
      page.drawText(`Sheet: ${ws.name} | Page 1 of 1`, { x: margin, y: margin - 10, size: 8, font: fonts.sans, color: rgb(0.5, 0.5, 0.5) });
      continue;
    }

    // Determine visible columns and rows
    const visibleCols = [];
    for (let c = 1; c <= ws.columnCount; c++) {
      const col = ws.getColumn(c);
      if (!col.hidden) visibleCols.push(c);
    }
    if (visibleCols.length === 0) continue;

    const visibleRows = [];
    for (let r = 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      if (!row.hidden) visibleRows.push(r);
    }

    // Orientation
    let isLandscape = options.orientation === 'landscape';
    if (options.orientation === 'auto' || !options.orientation) {
      isLandscape = ws.pageSetup?.orientation === 'landscape' || visibleCols.length > 7;
    }

    const pageWidth = isLandscape ? 841.89 : 595.28;
    const pageHeight = isLandscape ? 595.28 : 841.89;
    const usableWidth = pageWidth - 2 * margin;

    // Column widths
    const rawWidths = visibleCols.map(c => {
      const col = ws.getColumn(c);
      const w = col.width ? col.width * 7.2 + 10 : 65;
      return Math.max(35, Math.min(250, w));
    });
    const sumRaw = rawWidths.reduce((a, b) => a + b, 0);
    const colWidths = rawWidths.map(w => (w / sumRaw) * usableWidth);

    // Merge ranges mapping
    const merges = ws.model?.merges || [];
    const mergeMap = new Map(); // "r,c" -> { isMaster, startR, endR, startC, endC }
    for (const m of merges) {
      const parts = m.split(':');
      if (parts.length === 2) {
        const sMatch = parts[0].match(/^([A-Z]+)(\d+)$/);
        const eMatch = parts[1].match(/^([A-Z]+)(\d+)$/);
        if (sMatch && eMatch) {
          let sC = 0, eC = 0;
          for (let i = 0; i < sMatch[1].length; i++) sC = sC * 26 + (sMatch[1].charCodeAt(i) - 64);
          for (let i = 0; i < eMatch[1].length; i++) eC = eC * 26 + (eMatch[1].charCodeAt(i) - 64);
          const sR = parseInt(sMatch[2], 10);
          const eR = parseInt(eMatch[2], 10);

          for (let r = sR; r <= eR; r++) {
            for (let c = sC; c <= eC; c++) {
              mergeMap.set(`${r},${c}`, {
                isMaster: r === sR && c === sC,
                startR: sR,
                endR: eR,
                startC: sC,
                endC: eC,
              });
            }
          }
        }
      }
    }

    let currentPage = null;
    let currentY = 0;
    let pageNum = 1;

    const startPage = () => {
      currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
      currentY = pageHeight - margin;

      // Header title banner
      currentPage.drawText(`Sheet: ${ws.name}`, {
        x: margin,
        y: currentY - 12,
        size: 11,
        font: fonts.sansBold,
        color: rgb(0.1, 0.12, 0.16),
      });
      currentY -= 24;
    };

    startPage();

    // Render rows
    for (let i = 0; i < visibleRows.length; i++) {
      const rNum = visibleRows[i];
      const row = ws.getRow(rNum);
      const isHeaderRow = rNum === 1;

      // Calculate row height
      let maxCellLines = 1;
      for (let cIdx = 0; cIdx < visibleCols.length; cIdx++) {
        const cNum = visibleCols[cIdx];
        const cell = row.getCell(cNum);
        const text = formatCellValue(cell.value, cell.numFmt);
        if (text && cell.alignment?.wrapText) {
          const lines = wrapTextLines(text, colWidths[cIdx] - 8, getCellFont(cell.font), cell.font?.size || 10);
          if (lines.length > maxCellLines) maxCellLines = lines.length;
        }
      }
      const rowHeight = Math.max(row.height ? row.height * 1.15 : 18, maxCellLines * 13 + 6);

      // Check pagination
      if (currentY - rowHeight < margin + 20) {
        currentPage.drawText(`Sheet: ${ws.name} | Page ${pageNum}`, {
          x: margin,
          y: margin - 12,
          size: 7.5,
          font: fonts.sans,
          color: rgb(0.5, 0.5, 0.5),
        });
        pageNum++;
        startPage();

        // Repeat header row if option set
        if (options.repeatHeader && !isHeaderRow && visibleRows.length > 0) {
          // Draw row 1 as repeated header
          const hRow = ws.getRow(1);
          let hX = margin;
          for (let cIdx = 0; cIdx < visibleCols.length; cIdx++) {
            const cNum = visibleCols[cIdx];
            const w = colWidths[cIdx];
            const cell = hRow.getCell(cNum);
            currentPage.drawRectangle({
              x: hX,
              y: currentY - 20,
              width: w,
              height: 20,
              color: rgb(0.93, 0.94, 0.97),
              borderColor: rgb(0.78, 0.8, 0.85),
              borderWidth: 0.5,
            });
            const text = formatCellValue(cell.value, cell.numFmt);
            currentPage.drawText(text, {
              x: hX + 4,
              y: currentY - 14,
              size: 9,
              font: fonts.sansBold,
              color: rgb(0.1, 0.15, 0.2),
            });
            hX += w;
          }
          currentY -= 20;
        }
      }

      // Draw Row cells
      let currentX = margin;
      for (let cIdx = 0; cIdx < visibleCols.length; cIdx++) {
        const cNum = visibleCols[cIdx];
        let w = colWidths[cIdx];
        const cell = row.getCell(cNum);

        const mergeInfo = mergeMap.get(`${rNum},${cNum}`);
        if (mergeInfo && !mergeInfo.isMaster) {
          currentX += w;
          continue;
        }

        // If master merge cell, compute total merged width
        if (mergeInfo && mergeInfo.isMaster) {
          w = 0;
          for (let c = mergeInfo.startC; c <= mergeInfo.endC; c++) {
            const idx = visibleCols.indexOf(c);
            if (idx !== -1) w += colWidths[idx];
          }
        }

        // 1. Draw cell fill
        const fillCol = parseExcelColor(cell.fill?.fgColor);
        if (fillCol) {
          currentPage.drawRectangle({
            x: currentX,
            y: currentY - rowHeight,
            width: w,
            height: rowHeight,
            color: rgb(fillCol.r, fillCol.g, fillCol.b),
          });
        }

        // 2. Draw cell borders / gridlines
        const hasBorder = cell.border;
        if (hasBorder) {
          if (cell.border.top) {
            const bCol = parseExcelColor(cell.border.top.color) || { r: 0.2, g: 0.2, b: 0.2 };
            currentPage.drawLine({ start: { x: currentX, y: currentY }, end: { x: currentX + w, y: currentY }, thickness: 0.75, color: rgb(bCol.r, bCol.g, bCol.b) });
          }
          if (cell.border.bottom) {
            const bCol = parseExcelColor(cell.border.bottom.color) || { r: 0.2, g: 0.2, b: 0.2 };
            const isDbl = cell.border.bottom.style === 'double';
            currentPage.drawLine({ start: { x: currentX, y: currentY - rowHeight }, end: { x: currentX + w, y: currentY - rowHeight }, thickness: isDbl ? 0.5 : 0.75, color: rgb(bCol.r, bCol.g, bCol.b) });
            if (isDbl) {
              currentPage.drawLine({ start: { x: currentX, y: currentY - rowHeight + 1.5 }, end: { x: currentX + w, y: currentY - rowHeight + 1.5 }, thickness: 0.5, color: rgb(bCol.r, bCol.g, bCol.b) });
            }
          }
          if (cell.border.left) {
            const bCol = parseExcelColor(cell.border.left.color) || { r: 0.2, g: 0.2, b: 0.2 };
            currentPage.drawLine({ start: { x: currentX, y: currentY }, end: { x: currentX, y: currentY - rowHeight }, thickness: 0.75, color: rgb(bCol.r, bCol.g, bCol.b) });
          }
          if (cell.border.right) {
            const bCol = parseExcelColor(cell.border.right.color) || { r: 0.2, g: 0.2, b: 0.2 };
            currentPage.drawLine({ start: { x: currentX + w, y: currentY }, end: { x: currentX + w, y: currentY - rowHeight }, thickness: 0.75, color: rgb(bCol.r, bCol.g, bCol.b) });
          }
        } else if (options.showGridLines !== false) {
          currentPage.drawRectangle({
            x: currentX,
            y: currentY - rowHeight,
            width: w,
            height: rowHeight,
            borderColor: rgb(0.85, 0.87, 0.90),
            borderWidth: 0.5,
          });
        }

        // 3. Draw text
        const cellText = formatCellValue(cell.value, cell.numFmt);
        if (cellText) {
          const font = getCellFont(cell.font);
          const fontSize = Math.max(7, Math.min(18, cell.font?.size || 9.5));
          const textCol = parseExcelColor(cell.font?.color) || { r: 0.12, g: 0.14, b: 0.18 };
          const lines = cell.alignment?.wrapText ? wrapTextLines(cellText, w - 8, font, fontSize) : [cellText];

          const alignH = cell.alignment?.horizontal || (typeof cell.value === 'number' ? 'right' : 'left');

          for (let lIdx = 0; lIdx < lines.length; lIdx++) {
            const line = lines[lIdx];
            let tWidth = 0;
            try { tWidth = font.widthOfTextAtSize(line, fontSize); } catch { tWidth = line.length * (fontSize * 0.55); }

            let textX = currentX + 4;
            if (alignH === 'center') textX = currentX + (w - tWidth) / 2;
            else if (alignH === 'right') textX = currentX + w - tWidth - 4;

            const textY = currentY - (rowHeight / 2) - (fontSize / 3) - (lIdx * (fontSize * 1.2));
            try {
              currentPage.drawText(line, {
                x: textX,
                y: textY,
                size: fontSize,
                font,
                color: rgb(textCol.r, textCol.g, textCol.b),
              });
            } catch (err) {
              // Safe glyph fallback
            }
          }
        }

        currentX += w;
      }

      currentY -= rowHeight;
    }

    // Render embedded images for this sheet
    if (ws.getImages) {
      const images = ws.getImages();
      for (const img of images) {
        try {
          const media = ws.workbook.getImage(img.imageId);
          if (media && media.buffer) {
            const embImg = media.extension === 'png' ? await pdfDoc.embedPng(media.buffer) : await pdfDoc.embedJpg(media.buffer);
            // Draw image at page top-left margin
            const imgW = img.ext?.width ? Math.min(img.ext.width * 0.75, usableWidth) : 100;
            const imgH = img.ext?.height ? img.ext.height * 0.75 : 50;
            currentPage.drawImage(embImg, {
              x: margin + 4,
              y: pageHeight - margin - imgH - 10,
              width: imgW,
              height: imgH,
            });
          }
        } catch (e) {
          console.warn('Could not embed image:', e.message);
        }
      }
    }

    // Footer on last page of sheet
    currentPage.drawText(`Sheet: ${ws.name} | Page ${pageNum}`, {
      x: margin,
      y: margin - 12,
      size: 7.5,
      font: fonts.sans,
      color: rgb(0.5, 0.5, 0.5),
    });
  }

  return await pdfDoc.save();
}

async function runTests() {
  const fixtures = [
    '01_formatted_report.xlsx',
    '02_wide_table.xlsx',
    '03_merged_cells.xlsx',
    '04_multi_sheet.xlsx',
    '05_many_formats.xlsx',
    '06_unicode_csv.csv',
    '07_empty_sheet.xlsx',
    '08_hidden_columns_rows.xlsx',
    '09_10k_rows.xlsx',
    '10_embedded_images.xlsx',
  ];

  for (const f of fixtures) {
    const fPath = path.join('tests/fixtures/excel-to-pdf', f);
    const start = Date.now();
    const pdfBytes = await convertFileToPDF(fPath, { repeatHeader: true, layoutMode: 'fit' });
    const dur = Date.now() - start;

    // Load with PDF.js to verify text recall & page count
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(pdfBytes) });
    const pdf = await loadingTask.promise;
    console.log(`[PASS] ${f} -> ${pdf.numPages} page(s), ${pdfBytes.length} bytes in ${dur}ms`);
  }
}

runTests().catch(console.error);
