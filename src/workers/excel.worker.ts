import * as XLSX from 'xlsx';
import { PDFDocument, rgb, StandardFonts, PDFPage, PDFFont } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

export interface ExcelWorkerRequest {
  id: string;
  fileBytes: Uint8Array;
  options: {
    selectedSheets?: string[];
    orientation?: 'portrait' | 'landscape' | 'auto';
    layoutMode?: 'fit' | 'split';
    repeatHeader?: boolean;
  };
}

export type ExcelWorkerMessage =
  | { type: 'progress'; current: number; total: number; sheetName: string; percent: number }
  | { type: 'success'; id: string; pdfBytes: Uint8Array }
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

function truncateText(text: string, maxWidth: number, font: PDFFont, fontSize: number): string {
  try {
    if (font.widthOfTextAtSize(text, fontSize) <= maxWidth) {
      return text;
    }
  } catch {
    return text.slice(0, 15);
  }

  const ellipsis = '...';
  let len = text.length;
  while (len > 0) {
    const substr = text.slice(0, len) + ellipsis;
    try {
      if (font.widthOfTextAtSize(substr, fontSize) <= maxWidth) {
        return substr;
      }
    } catch {
      // If glyph encoding issue, reduce length
    }
    len--;
  }
  return ellipsis;
}

function wrapOrTruncateCell(
  text: string,
  maxWidth: number,
  font: PDFFont,
  fontSize: number,
  maxLines = 2
): string[] {
  if (!text) return [''];
  const cleaned = String(text).replace(/[\r\n]+/g, ' ').trim();
  if (!cleaned) return [''];

  try {
    if (font.widthOfTextAtSize(cleaned, fontSize) <= maxWidth) {
      return [cleaned];
    }
  } catch {
    return [truncateText(cleaned, maxWidth, font, fontSize)];
  }

  const words = cleaned.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    let candidateWidth = 0;
    try {
      candidateWidth = font.widthOfTextAtSize(candidate, fontSize);
    } catch {
      candidateWidth = candidate.length * 6;
    }

    if (candidateWidth <= maxWidth) {
      currentLine = candidate;
    } else {
      if (currentLine) {
        lines.push(currentLine);
        if (lines.length === maxLines) {
          lines[maxLines - 1] = truncateText(lines[maxLines - 1] + ' ' + word, maxWidth, font, fontSize);
          return lines;
        }
      }
      currentLine = word;
    }
  }

  if (currentLine) {
    if (lines.length < maxLines) {
      lines.push(truncateText(currentLine, maxWidth, font, fontSize));
    } else {
      lines[maxLines - 1] = truncateText(lines[maxLines - 1] + ' ' + currentLine, maxWidth, font, fontSize);
    }
  }

  return lines.length > 0 ? lines : [truncateText(cleaned, maxWidth, font, fontSize)];
}

function parseSpreadsheetWorkbook(bytes: Uint8Array): XLSX.WorkBook {
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // PK (xlsx)
  const isOle = bytes[0] === 0xd0 && bytes[1] === 0xcf; // OLE (xls)

  if (!isZip && !isOle) {
    try {
      // Decode CSV/text as UTF-8 string to preserve full international Unicode character set
      const text = new TextDecoder('utf-8').decode(bytes);
      return XLSX.read(text, { type: 'string', cellDates: true, cellNF: true, dense: true });
    } catch {
      // Fallback to array buffer
    }
  }

  return XLSX.read(bytes, { type: 'array', cellDates: true, cellNF: true, dense: true });
}

ctx.onmessage = async (event: MessageEvent<ExcelWorkerRequest>) => {
  const { id, fileBytes, options } = event.data;

  try {
    // 1. Parse workbook with SheetJS (handling UTF-8 CSVs and binary XLSX/XLS)
    const workbook = parseSpreadsheetWorkbook(fileBytes);

    const allSheetNames = workbook.SheetNames || [];
    const sheetsToProcess = options.selectedSheets && options.selectedSheets.length > 0
      ? options.selectedSheets.filter(name => allSheetNames.includes(name))
      : allSheetNames;

    if (sheetsToProcess.length === 0) {
      throw new Error('No valid sheets found or selected for conversion.');
    }

    // 2. Initialize PDFDocument and fonts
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

    const margin = 36; // 0.5 inch margins
    const totalSheets = sheetsToProcess.length;

    // 3. Process each sheet
    for (let sIdx = 0; sIdx < totalSheets; sIdx++) {
      const sheetName = sheetsToProcess[sIdx];
      const sheet = workbook.Sheets[sheetName];

      // Notify progress per sheet
      const progressPercent = Math.round(((sIdx) / totalSheets) * 100);
      ctx.postMessage({
        type: 'progress',
        current: sIdx + 1,
        total: totalSheets,
        sheetName,
        percent: progressPercent,
      });

      // Extract rows with formatted values (cell.w / formatted strings)
      const rawRows = sheet
        ? (XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' }) as (string | number)[][])
        : [];

      // Filter out trailing completely empty rows
      let lastNonEmptyRow = rawRows.length - 1;
      while (
        lastNonEmptyRow >= 0 &&
        (!rawRows[lastNonEmptyRow] ||
          rawRows[lastNonEmptyRow].every((val) => val === '' || val === null || val === undefined))
      ) {
        lastNonEmptyRow--;
      }
      const rows = rawRows.slice(0, lastNonEmptyRow + 1);

      // Determine column count
      let colCount = 0;
      for (const r of rows) {
        if (r && r.length > colCount) {
          colCount = r.length;
        }
      }

      // Check orientation
      let isLandscape = false;
      if (options.orientation === 'landscape') {
        isLandscape = true;
      } else if (options.orientation === 'portrait') {
        isLandscape = false;
      } else {
        // Auto: use landscape if more than 6 columns or wide sheet
        isLandscape = colCount > 6;
      }

      const pageWidth = isLandscape ? 841.89 : 595.28;
      const pageHeight = isLandscape ? 595.28 : 841.89;
      const usableWidth = pageWidth - 2 * margin;

      // Handle Empty Sheet
      if (rows.length === 0 || colCount === 0) {
        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        // Title
        page.drawText(`Sheet: ${sheetName}`, {
          x: margin,
          y: pageHeight - margin - 18,
          size: 13,
          font: boldFont,
          color: rgb(0.1, 0.12, 0.16),
        });
        page.drawText('(This sheet contains no data or visible cells)', {
          x: margin,
          y: pageHeight - margin - 45,
          size: 10,
          font: regFont,
          color: rgb(0.5, 0.55, 0.6),
        });
        // Footer
        page.drawText(`Sheet: ${sheetName} | Page 1 of 1`, {
          x: margin,
          y: margin - 10,
          size: 8,
          font: regFont,
          color: rgb(0.5, 0.55, 0.6),
        });
        continue;
      }

      // Compute raw column widths from contents (sampling up to 150 rows)
      const rawColWidths: number[] = new Array(colCount).fill(0);
      const sampleLimit = Math.min(rows.length, 150);

      for (let c = 0; c < colCount; c++) {
        let maxLen = 0;
        for (let r = 0; r < sampleLimit; r++) {
          const val = rows[r] && rows[r][c] !== undefined ? String(rows[r][c]).trim() : '';
          if (val.length > maxLen) {
            maxLen = val.length;
          }
        }
        // Base width calculation
        rawColWidths[c] = Math.max(45, Math.min(220, maxLen * 5.2 + 16));
      }

      // Column Banding (Split wide sheets if requested or if very wide and mode is split)
      const shouldSplit = options.layoutMode === 'split' && colCount > 10;
      const columnBands: number[][] = [];

      if (!shouldSplit) {
        columnBands.push(Array.from({ length: colCount }, (_, i) => i));
      } else {
        // Group columns into chunks that fit usableWidth
        let currentBand: number[] = [];
        let currentBandWidth = 0;
        for (let c = 0; c < colCount; c++) {
          const w = rawColWidths[c];
          if (currentBand.length > 0 && currentBandWidth + w > usableWidth) {
            columnBands.push(currentBand);
            currentBand = [0, c]; // Retain Col 0 as primary key/anchor column if applicable
            currentBandWidth = rawColWidths[0] + w;
          } else {
            currentBand.push(c);
            currentBandWidth += w;
          }
        }
        if (currentBand.length > 0) {
          columnBands.push(currentBand);
        }
      }

      // Render Table per Column Band
      for (let bIdx = 0; bIdx < columnBands.length; bIdx++) {
        const bandCols = columnBands[bIdx];
        const bandRawSum = bandCols.reduce((sum, c) => sum + rawColWidths[c], 0);

        // Scale column widths to fill usableWidth exactly
        const colWidths = bandCols.map(c => (rawColWidths[c] / bandRawSum) * usableWidth);

        let currentPage!: PDFPage;
        let currentY = 0;
        let sheetPageNumber = 1;

        const headerRow = rows[0] || [];
        const headerHeight = 22;
        const baseRowHeight = 18;

        const startNewPage = () => {
          currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
          currentY = pageHeight - margin;

          // Sheet Title Banner
          const bandSuffix = columnBands.length > 1 ? ` (Cols ${bandCols[0] + 1}-${bandCols[bandCols.length - 1] + 1})` : '';
          currentPage.drawText(`Sheet: ${sheetName}${bandSuffix}`, {
            x: margin,
            y: currentY - 14,
            size: 11,
            font: boldFont,
            color: rgb(0.08, 0.1, 0.14),
          });
          currentY -= 26;

          // Draw Header Row (repeated on each page)
          drawRow(headerRow, currentY, headerHeight, true);
          currentY -= headerHeight;
        };

        const drawRow = (rowData: (string | number)[], y: number, height: number, isHeader: boolean) => {
          let currentX = margin;
          for (let i = 0; i < bandCols.length; i++) {
            const colIndex = bandCols[i];
            const colWidth = colWidths[i];
            const cellValue = rowData && rowData[colIndex] !== undefined ? String(rowData[colIndex]) : '';

            // Draw cell background
            if (isHeader) {
              currentPage.drawRectangle({
                x: currentX,
                y: y - height,
                width: colWidth,
                height: height,
                color: rgb(0.93, 0.94, 0.97),
                borderColor: rgb(0.78, 0.8, 0.85),
                borderWidth: 0.5,
              });
            } else {
              currentPage.drawRectangle({
                x: currentX,
                y: y - height,
                width: colWidth,
                height: height,
                color: rgb(1, 1, 1),
                borderColor: rgb(0.86, 0.88, 0.91),
                borderWidth: 0.5,
              });
            }

            // Draw cell text
            const textLines = wrapOrTruncateCell(
              cellValue,
              colWidth - 8,
              isHeader ? boldFont : regFont,
              isHeader ? 8.5 : 8,
              isHeader ? 1 : 2
            );

            const startTextY = isHeader
              ? y - (height / 2) - 3
              : y - 11;

            for (let lIdx = 0; lIdx < textLines.length; lIdx++) {
              const line = textLines[lIdx];
              if (!line) continue;
              try {
                currentPage.drawText(line, {
                  x: currentX + 4,
                  y: startTextY - lIdx * 9.5,
                  size: isHeader ? 8.5 : 8,
                  font: isHeader ? boldFont : regFont,
                  color: isHeader ? rgb(0.12, 0.15, 0.2) : rgb(0.18, 0.2, 0.25),
                });
              } catch {
                // Safe fallback for unmappable glyphs
              }
            }

            currentX += colWidth;
          }
        };

        // Initialize first page for this sheet/band
        startNewPage();

        // Render Data Rows (Rows 1 to N)
        for (let rIdx = 1; rIdx < rows.length; rIdx++) {
          const rowData = rows[rIdx];

          // Check if row fits on current page (leaving margin + footer space)
          if (currentY - baseRowHeight < margin + 20) {
            // Draw footer on current page before moving to next page
            currentPage.drawText(
              `Sheet: ${sheetName} | Page ${sheetPageNumber}`,
              {
                x: margin,
                y: margin - 10,
                size: 7.5,
                font: regFont,
                color: rgb(0.5, 0.55, 0.6),
              }
            );
            sheetPageNumber++;
            startNewPage();
          }

          drawRow(rowData, currentY, baseRowHeight, false);
          currentY -= baseRowHeight;
        }

        // Footer on the last page of this sheet/band
        currentPage.drawText(
          `Sheet: ${sheetName} | Page ${sheetPageNumber}`,
          {
            x: margin,
            y: margin - 10,
            size: 7.5,
            font: regFont,
            color: rgb(0.5, 0.55, 0.6),
          }
        );
      }
    }

    // 4. Save and return PDF bytes
    const pdfBytes = await pdfDoc.save();
    ctx.postMessage({ type: 'success', id, pdfBytes }, [pdfBytes.buffer]);
  } catch (err: any) {
    ctx.postMessage({
      type: 'error',
      id,
      error: err?.message || 'Failed to convert spreadsheet to PDF.',
    });
  }
};
