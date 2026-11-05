import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';

const FIXTURES_DIR = 'tests/fixtures/excel-to-pdf';

async function generateFixtures() {
  fs.mkdirSync(FIXTURES_DIR, { recursive: true });

  // 1. 01_formatted_report.xlsx
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Financial Report');
    ws.views = [{ showGridLines: true }];

    // Title Row
    ws.mergeCells('A1:F1');
    const titleCell = ws.getCell('A1');
    titleCell.value = 'Quarterly Financial Performance Report';
    titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16365C' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 34;

    // Subtitle
    ws.mergeCells('A2:F2');
    const subCell = ws.getCell('A2');
    subCell.value = 'Fiscal Year 2026 - Q3 Performance Summary';
    subCell.font = { name: 'Calibri', size: 11, italic: true, color: { argb: 'FF555555' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 20;

    // Headers
    const headers = ['Department', 'Q3 Budget', 'Q3 Actual', 'Variance', 'Growth', 'Status'];
    const headerRow = ws.getRow(4);
    headerRow.values = headers;
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B1B3A' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = {
        bottom: { style: 'medium', color: { argb: 'FF0E0F14' } },
        top: { style: 'thin', color: { argb: 'FFCCCCCC' } },
      };
    });

    // Data rows
    const data = [
      ['Engineering', 450000, 432500, -17500, 0.125, 'On Track'],
      ['Marketing', 220000, 245000, 25000, 0.182, 'Review'],
      ['Sales', 380000, 410000, 30000, 0.245, 'Exceeded'],
      ['Operations', 190000, 185000, -5000, 0.054, 'On Track'],
      ['Product Design', 160000, 158000, -2000, 0.089, 'On Track'],
    ];

    data.forEach((r, idx) => {
      const row = ws.getRow(5 + idx);
      row.values = r;
      row.height = 20;

      // Currency
      row.getCell(2).numFmt = '$#,##0.00';
      row.getCell(3).numFmt = '$#,##0.00';
      row.getCell(4).numFmt = '$#,##0.00';
      // Percent
      row.getCell(5).numFmt = '0.0%';

      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Calibri', size: 10 };
        cell.border = {
          bottom: { style: 'thin', color: { argb: 'FFE0E0E0' } },
        };
        if (colNumber >= 2 && colNumber <= 5) {
          cell.alignment = { horizontal: 'right' };
        } else if (colNumber === 6) {
          cell.alignment = { horizontal: 'center' };
          cell.font = { name: 'Calibri', size: 10, bold: true };
        }
      });
    });

    // Total row
    const totalRow = ws.getRow(10);
    totalRow.values = ['Total Consolidated', 1400000, 1430500, 30500, 0.148, 'Healthy'];
    totalRow.height = 22;
    totalRow.getCell(2).numFmt = '$#,##0.00';
    totalRow.getCell(3).numFmt = '$#,##0.00';
    totalRow.getCell(4).numFmt = '$#,##0.00';
    totalRow.getCell(5).numFmt = '0.0%';
    totalRow.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10.5, bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4F8' } };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF888888' } },
        bottom: { style: 'double', color: { argb: 'FF16365C' } },
      };
      if (colNumber >= 2 && colNumber <= 5) {
        cell.alignment = { horizontal: 'right' };
      }
    });

    ws.columns = [
      { width: 22 },
      { width: 16 },
      { width: 16 },
      { width: 14 },
      { width: 12 },
      { width: 14 },
    ];

    await wb.xlsx.writeFile(path.join(FIXTURES_DIR, '01_formatted_report.xlsx'));
  }

  // 2. 02_wide_table.xlsx (15 columns)
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Orders');
    ws.pageSetup = { orientation: 'landscape', fitToWidth: 1 };

    const headers = [
      'Order ID', 'Customer', 'Region', 'Segment', 'Category', 
      'SKU', 'Quantity', 'Unit Price', 'Discount', 'Tax', 
      'Shipping', 'Net Total', 'Payment', 'Status', 'Delivery Date'
    ];
    ws.getRow(1).values = headers;
    ws.getRow(1).font = { name: 'Arial', bold: true, size: 9 };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };

    for (let i = 1; i <= 15; i++) {
      const row = ws.getRow(i + 1);
      row.values = [
        `ORD-${1000 + i}`,
        `Acme Corp ${i}`,
        i % 2 === 0 ? 'North America' : 'EMEA',
        'Enterprise',
        'Hardware',
        `SKU-${8800 + i}`,
        i * 4,
        149.99,
        0.05,
        12.50,
        25.00,
        (i * 4 * 149.99 * 0.95 + 12.5 + 25),
        'Wire Transfer',
        'Shipped',
        '2026-11-04'
      ];
      row.getCell(8).numFmt = '$#,##0.00';
      row.getCell(9).numFmt = '0.0%';
      row.getCell(10).numFmt = '$#,##0.00';
      row.getCell(11).numFmt = '$#,##0.00';
      row.getCell(12).numFmt = '$#,##0.00';
      row.font = { name: 'Arial', size: 8.5 };
    }

    ws.columns = headers.map(() => ({ width: 13 }));
    await wb.xlsx.writeFile(path.join(FIXTURES_DIR, '02_wide_table.xlsx'));
  }

  // 3. 03_merged_cells.xlsx
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Balance Sheet');

    ws.mergeCells('A1:D1');
    ws.getCell('A1').value = 'CONSOLIDATED BALANCE SHEET';
    ws.getCell('A1').font = { name: 'Times New Roman', size: 14, bold: true };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } };

    ws.mergeCells('A2:D2');
    ws.getCell('A2').value = 'As of September 30, 2026';
    ws.getCell('A2').alignment = { horizontal: 'center' };
    ws.getCell('A2').font = { italic: true };

    ws.mergeCells('A4:D4');
    ws.getCell('A4').value = 'ASSETS';
    ws.getCell('A4').font = { bold: true };
    ws.getCell('A4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };

    ws.mergeCells('A5:B5');
    ws.getCell('A5').value = 'Cash and Cash Equivalents';
    ws.getCell('C5').value = 542000;
    ws.getCell('D5').value = 498000;
    ws.getCell('C5').numFmt = '$#,##0';
    ws.getCell('D5').numFmt = '$#,##0';

    ws.mergeCells('A6:B6');
    ws.getCell('A6').value = 'Short-term Marketable Securities';
    ws.getCell('C6').value = 320000;
    ws.getCell('D6').value = 310000;
    ws.getCell('C6').numFmt = '$#,##0';
    ws.getCell('D6').numFmt = '$#,##0';

    ws.columns = [{ width: 20 }, { width: 20 }, { width: 16 }, { width: 16 }];
    await wb.xlsx.writeFile(path.join(FIXTURES_DIR, '03_merged_cells.xlsx'));
  }

  // 4. 04_multi_sheet.xlsx
  {
    const wb = new ExcelJS.Workbook();

    const s1 = wb.addWorksheet('Summary');
    s1.addRow(['Quarter', 'Revenue', 'Operating Income', 'Margin']);
    s1.addRow(['Q1 2026', 1250000, 312500, 0.25]);
    s1.addRow(['Q2 2026', 1420000, 383400, 0.27]);
    s1.addRow(['Q3 2026', 1580000, 442400, 0.28]);
    s1.getRow(1).font = { bold: true };

    const s2 = wb.addWorksheet('Expenses');
    s2.addRow(['Cost Center', 'Budget', 'Actual', 'Manager']);
    s2.addRow(['R&D Cloud Hosting', 120000, 115000, 'Alex Chen']);
    s2.addRow(['Office Leases', 85000, 85000, 'Sarah Connor']);
    s2.addRow(['Legal & Compliance', 40000, 38000, 'Marcus Vance']);
    s2.getRow(1).font = { bold: true };

    const s3 = wb.addWorksheet('Headcount');
    s3.addRow(['Location', 'Engineering', 'Operations', 'G&A', 'Total']);
    s3.addRow(['San Francisco', 45, 12, 10, 67]);
    s3.addRow(['London', 28, 8, 6, 42]);
    s3.addRow(['Tokyo', 15, 5, 4, 24]);
    s3.getRow(1).font = { bold: true };

    await wb.xlsx.writeFile(path.join(FIXTURES_DIR, '04_multi_sheet.xlsx'));
  }

  // 5. 05_many_formats.xlsx
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Formats');
    ws.addRow(['Format Category', 'Raw Value', 'Formatted Representation', 'Description']);
    ws.getRow(1).font = { bold: true };

    const formats = [
      ['US Currency', 1250.75, '$#,##0.00', 'Standard US Dollar format'],
      ['Euro Currency', 4500.0, '€#,##0.00', 'European Union Euro format'],
      ['Percentage', 0.125, '0.0%', 'One decimal percentage'],
      ['Negative Red', -540.25, '$#,##0.00;[Red]($#,##0.00)', 'Negative currency in parenthesis'],
      ['Standard Date', new Date(2026, 10, 4), 'yyyy-mm-dd', 'ISO standard date'],
      ['Scientific', 1250000, '0.00E+00', 'Scientific notation'],
      ['Integer with Comma', 8492040, '#,##0', 'Thousands separator integer'],
      ['Wrapped Note', 'Critical item requiring priority warehouse inspection and customs clearance.', '@', 'Multiline text wrapped in single cell'],
    ];

    formats.forEach((f, idx) => {
      const row = ws.addRow([f[0], f[1], f[1], f[3]]);
      row.getCell(3).numFmt = f[2];
      if (f[0] === 'Wrapped Note') {
        row.getCell(3).alignment = { wrapText: true };
        row.height = 36;
      }
    });

    ws.columns = [{ width: 18 }, { width: 16 }, { width: 28 }, { width: 34 }];
    await wb.xlsx.writeFile(path.join(FIXTURES_DIR, '05_many_formats.xlsx'));
  }

  // 6. 06_unicode_csv.csv
  {
    const csvContent = 
      '\uFEFFID,City,Country,Phrase,Currency,Notes\n' +
      '1,Tokyo,Japan,こんにちは世界,¥15000,Tokyo Metropolitan area\n' +
      '2,Beijing,China,你好世界,¥8800,Capital city\n' +
      '3,München,Germany,Grüße aus Bayern,€450,Bavarian capital with umlauts\n' +
      '4,Paris,France,Château & Crème Brûlée,€320,French delicacy accented text\n' +
      '5,Cairo,Egypt,مرحبا بالعالم,EGP 1200,Ancient pyramids and Nile river\n' +
      '6,Mumbai,India,नमस्ते भारत,₹25000,Financial hub and gateway of India\n';
    fs.writeFileSync(path.join(FIXTURES_DIR, '06_unicode_csv.csv'), csvContent, 'utf-8');
  }

  // 7. 07_empty_sheet.xlsx
  {
    const wb = new ExcelJS.Workbook();
    const s1 = wb.addWorksheet('Active Data');
    s1.addRow(['ID', 'Status', 'Updated']);
    s1.addRow([1, 'Active', 'Yes']);
    s1.addRow([2, 'Active', 'Yes']);

    // Completely empty sheet
    wb.addWorksheet('Blank Sheet');
    // Another empty sheet
    wb.addWorksheet('Empty Archive');

    await wb.xlsx.writeFile(path.join(FIXTURES_DIR, '07_empty_sheet.xlsx'));
  }

  // 8. 08_hidden_columns_rows.xlsx
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Employees');

    ws.addRow(['ID', 'Secret SSN (Hidden)', 'Employee Name', 'Confidential Salary (Hidden)', 'Department']);
    ws.addRow([101, '999-00-1111', 'Alice Johnson', 135000, 'Security']);
    ws.addRow([102, '999-00-2222', 'Bob Smith (Terminated)', 85000, 'Sales']);
    ws.addRow([103, '999-00-3333', 'Charlie Brown', 115000, 'Design']);
    ws.addRow([104, '999-00-4444', 'Diana Prince (Inactive)', 95000, 'Marketing']);
    ws.addRow([105, '999-00-5555', 'Evan Wright', 145000, 'Engineering']);

    ws.getRow(1).font = { bold: true };

    // Hide Column B and Column D
    ws.getColumn(2).hidden = true;
    ws.getColumn(4).hidden = true;

    // Hide Row 3 (Bob) and Row 5 (Diana)
    ws.getRow(3).hidden = true;
    ws.getRow(5).hidden = true;

    ws.columns = [
      { width: 10 },
      { width: 22, hidden: true },
      { width: 24 },
      { width: 24, hidden: true },
      { width: 18 }
    ];

    await wb.xlsx.writeFile(path.join(FIXTURES_DIR, '08_hidden_columns_rows.xlsx'));
  }

  // 9. 09_10k_rows.xlsx
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('BigData');
    ws.addRow(['Index', 'Transaction ID', 'Timestamp', 'Amount', 'Status']);
    ws.getRow(1).font = { bold: true };

    for (let i = 1; i <= 10000; i++) {
      ws.addRow([i, `TXN-${100000 + i}`, '2026-11-04 12:00:00', (i * 1.5).toFixed(2), i % 10 === 0 ? 'FLAGGED' : 'CLEARED']);
    }

    ws.columns = [{ width: 10 }, { width: 20 }, { width: 24 }, { width: 14 }, { width: 14 }];
    await wb.xlsx.writeFile(path.join(FIXTURES_DIR, '09_10k_rows.xlsx'));
  }

  // 10. 10_embedded_images.xlsx
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Report with Logo');

    // 1x1 transparent PNG or sample PNG from tests/fixtures
    let imageBuffer;
    if (fs.existsSync('tests/fixtures/sample_image.png')) {
      imageBuffer = fs.readFileSync('tests/fixtures/sample_image.png');
    } else {
      // 1x1 red PNG
      imageBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    }

    const imageId = wb.addImage({
      buffer: imageBuffer,
      extension: 'png',
    });

    ws.addImage(imageId, {
      tl: { col: 0.2, row: 0.2 },
      ext: { width: 120, height: 60 }
    });

    ws.getRow(5).values = ['Product', 'Stock', 'Unit Cost', 'Reorder Level'];
    ws.getRow(5).font = { bold: true };
    ws.addRow(['Widget Alpha', 450, 12.99, 100]);
    ws.addRow(['Widget Beta', 820, 24.50, 200]);
    ws.addRow(['Widget Gamma', 140, 48.00, 50]);

    ws.columns = [{ width: 18 }, { width: 14 }, { width: 14 }, { width: 16 }];
    await wb.xlsx.writeFile(path.join(FIXTURES_DIR, '10_embedded_images.xlsx'));
  }

  console.log('All 10 fixtures generated successfully in tests/fixtures/excel-to-pdf!');
}

generateFixtures().catch(console.error);

