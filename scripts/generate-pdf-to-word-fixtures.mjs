import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

const FIXTURES_DIR = path.resolve('tests/fixtures/pdf-to-word');

if (!fs.existsSync(FIXTURES_DIR)) {
  fs.mkdirSync(FIXTURES_DIR, { recursive: true });
}

// Read sample image for embedding in fixtures
const samplePngBytes = fs.readFileSync(path.resolve('tests/fixtures/sample_image.png'));
const sampleJpgBytes = fs.readFileSync(path.resolve('tests/fixtures/sample_image.jpg'));

async function buildAllFixtures() {
  console.log('Generating 12 quality gate fixtures for PDF to Word...');

  const manifest = {};

  // -------------------------------------------------------------
  // 1. 01_simple_text.pdf
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const helveticaItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const { height } = page.getSize();

    let y = height - 60;
    page.drawText('Executive Summary: Renewable Energy Roadmap', {
      x: 50,
      y,
      size: 22,
      font: helveticaBold,
      color: rgb(0.1, 0.2, 0.35),
    });

    y -= 30;
    page.drawText('Analysis and Strategic Infrastructure Goals for 2030', {
      x: 50,
      y,
      size: 13,
      font: helveticaItalic,
      color: rgb(0.3, 0.4, 0.5),
    });

    y -= 40;
    page.drawText(
      'Global energy transition initiatives require sustained investment in distributed power grids.',
      { x: 50, y, size: 11, font: helvetica, color: rgb(0.1, 0.1, 0.1) }
    );
    y -= 18;
    page.drawText(
      'By integrating solar photovoltaic arrays and offshore wind systems, organizations achieve resilience.',
      { x: 50, y, size: 11, font: helvetica, color: rgb(0.1, 0.1, 0.1) }
    );

    y -= 40;
    page.drawText('Market Projections & Grid Economics', {
      x: 50,
      y,
      size: 16,
      font: helveticaBold,
      color: rgb(0.15, 0.25, 0.4),
    });

    y -= 25;
    page.drawText(
      'Levelized cost of electricity has fallen dramatically over the past decade across all regions.',
      { x: 50, y, size: 11, font: helvetica, color: rgb(0.1, 0.1, 0.1) }
    );
    y -= 18;
    page.drawText(
      'Battery energy storage solutions now provide utility-grade frequency modulation at competitive rates.',
      { x: 50, y, size: 11, font: helvetica, color: rgb(0.1, 0.1, 0.1) }
    );

    y -= 40;
    page.drawText('Summary Recommendations', {
      x: 50,
      y,
      size: 16,
      font: helveticaBold,
      color: rgb(0.15, 0.25, 0.4),
    });

    y -= 25;
    page.drawText(
      'Stakeholders should accelerate regulatory modernization and upgrade interregional transmission corridors.',
      { x: 50, y, size: 11, font: helvetica, color: rgb(0.1, 0.1, 0.1) }
    );

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '01_simple_text.pdf'), pdfBytes);
    manifest['01_simple_text.pdf'] = {
      type: 'text',
      pages: 1,
      expectedKeywords: [
        'Executive Summary',
        'Renewable Energy Roadmap',
        'Market Projections',
        'Battery energy storage',
        'Summary Recommendations',
      ],
    };
    console.log('✓ 01_simple_text.pdf');
  }

  // -------------------------------------------------------------
  // 2. 02_two_column_paper.pdf
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const times = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
    const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

    const page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();

    // Full-width title banner
    let y = height - 60;
    page.drawText('Comparative Optimization in Vision Transformers', {
      x: 70,
      y,
      size: 20,
      font: timesBold,
      color: rgb(0.05, 0.05, 0.05),
    });

    y -= 25;
    page.drawText('Elena Vance and Marcus Vance — Institute for Advanced Intelligence', {
      x: 100,
      y,
      size: 11,
      font: timesItalic,
      color: rgb(0.3, 0.3, 0.3),
    });

    y -= 35;
    page.drawText(
      'Abstract—We investigate convergence rates of stochastic gradient descent versus adaptive optimizers in deep vision models.',
      { x: 50, y, size: 9.5, font: timesItalic, color: rgb(0.2, 0.2, 0.2) }
    );
    y -= 14;
    page.drawText(
      'Our findings show that learning rate warmups mitigate early instability without sacrificing long-term generalization accuracy.',
      { x: 50, y, size: 9.5, font: timesItalic, color: rgb(0.2, 0.2, 0.2) }
    );

    y -= 25;
    page.drawLine({
      start: { x: 50, y },
      end: { x: width - 50, y },
      thickness: 0.5,
      color: rgb(0.7, 0.7, 0.7),
    });

    // Two columns: Left col: x=50..270; Right col: x=310..530; Gutter: 270..310
    const colTop = y - 30;

    // LEFT COLUMN
    let yLeft = colTop;
    page.drawText('1. Introduction', {
      x: 50,
      y: yLeft,
      size: 13,
      font: timesBold,
      color: rgb(0, 0, 0),
    });
    yLeft -= 20;
    page.drawText('Deep neural architectures rely heavily upon first-order', {
      x: 50,
      y: yLeft,
      size: 10,
      font: times,
    });
    yLeft -= 14;
    page.drawText('optimization techniques during backpropagation routines.', {
      x: 50,
      y: yLeft,
      size: 10,
      font: times,
    });
    yLeft -= 14;
    page.drawText('The choice of momentum parameters profoundly shapes', {
      x: 50,
      y: yLeft,
      size: 10,
      font: times,
    });
    yLeft -= 14;
    page.drawText('the loss landscape traversal and escape from saddle points.', {
      x: 50,
      y: yLeft,
      size: 10,
      font: times,
    });

    yLeft -= 26;
    page.drawText('Prior benchmarks primarily examined convolutional nets,', {
      x: 50,
      y: yLeft,
      size: 10,
      font: times,
    });
    yLeft -= 14;
    page.drawText('leaving self-attention scaling dynamics partially explored.', {
      x: 50,
      y: yLeft,
      size: 10,
      font: times,
    });
    yLeft -= 14;
    page.drawText('In this work, we rigorously quantify sample efficiency.', {
      x: 50,
      y: yLeft,
      size: 10,
      font: times,
    });

    // RIGHT COLUMN
    let yRight = colTop;
    page.drawText('2. Experimental Design', {
      x: 310,
      y: yRight,
      size: 13,
      font: timesBold,
      color: rgb(0, 0, 0),
    });
    yRight -= 20;
    page.drawText('Experiments were conducted across standardized clusters', {
      x: 310,
      y: yRight,
      size: 10,
      font: times,
    });
    yRight -= 14;
    page.drawText('equipped with dedicated tensor acceleration hardware.', {
      x: 310,
      y: yRight,
      size: 10,
      font: times,
    });
    yRight -= 14;
    page.drawText('Batch sizes were held constant at 256 samples per step.', {
      x: 310,
      y: yRight,
      size: 10,
      font: times,
    });
    yRight -= 14;
    page.drawText('We repeated every configuration across five random seeds.', {
      x: 310,
      y: yRight,
      size: 10,
      font: times,
    });

    yRight -= 26;
    page.drawText('Evaluation metrics include top-1 accuracy on ImageNet', {
      x: 310,
      y: yRight,
      size: 10,
      font: times,
    });
    yRight -= 14;
    page.drawText('and gradient variance throughout the final hundred epochs.', {
      x: 310,
      y: yRight,
      size: 10,
      font: times,
    });
    yRight -= 14;
    page.drawText('Results demonstrate marked superiority in adaptive setups.', {
      x: 310,
      y: yRight,
      size: 10,
      font: times,
    });

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '02_two_column_paper.pdf'), pdfBytes);
    manifest['02_two_column_paper.pdf'] = {
      type: 'two-column',
      pages: 1,
      // Left column phrases MUST appear before Right column phrases!
      leftColumnKey: 'Introduction',
      rightColumnKey: 'Experimental Design',
    };
    console.log('✓ 02_two_column_paper.pdf');
  }

  // -------------------------------------------------------------
  // 3. 03_report_with_tables.pdf
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const page = pdfDoc.addPage([595.28, 841.89]);
    const { height } = page.getSize();

    let y = height - 50;
    page.drawText('Quarterly Business Performance Review', {
      x: 50,
      y,
      size: 20,
      font: fontBold,
      color: rgb(0.1, 0.2, 0.35),
    });

    y -= 30;
    page.drawText('This table outlines revenue performance across commercial product divisions.', {
      x: 50,
      y,
      size: 10.5,
      font,
      color: rgb(0.2, 0.2, 0.2),
    });

    y -= 35;
    // Draw Table with ruling lines and cells
    const tableX = 50;
    const colWidths = [150, 110, 110, 110];
    const rowHeight = 24;

    const headers = ['Business Division', 'Q1 Revenue', 'Q2 Revenue', 'Variance'];
    const rows = [
      ['Enterprise Cloud', '$45.2M', '$52.8M', '+16.8%'],
      ['Cybersecurity Suite', '$28.4M', '$31.1M', '+9.5%'],
      ['Hardware Platforms', '$14.6M', '$15.0M', '+2.7%'],
      ['Advisory Services', '$9.8M', '$11.2M', '+14.3%'],
    ];

    // Header background
    page.drawRectangle({
      x: tableX,
      y: y - rowHeight + 4,
      width: 480,
      height: rowHeight,
      color: rgb(0.9, 0.94, 0.98),
      borderColor: rgb(0.7, 0.75, 0.8),
      borderWidth: 1,
    });

    // Draw header text
    let curX = tableX;
    headers.forEach((h, i) => {
      page.drawText(h, { x: curX + 8, y: y - 13, size: 9.5, font: fontBold, color: rgb(0.1, 0.2, 0.3) });
      curX += colWidths[i];
    });

    y -= rowHeight;

    // Draw data rows
    rows.forEach((r, rowIdx) => {
      // Row border
      page.drawRectangle({
        x: tableX,
        y: y - rowHeight + 4,
        width: 480,
        height: rowHeight,
        color: rowIdx % 2 === 1 ? rgb(0.97, 0.98, 1.0) : rgb(1, 1, 1),
        borderColor: rgb(0.8, 0.85, 0.9),
        borderWidth: 0.5,
      });

      curX = tableX;
      r.forEach((val, i) => {
        page.drawText(val, {
          x: curX + 8,
          y: y - 13,
          size: 9,
          font,
          color: rgb(0.1, 0.1, 0.1),
        });
        curX += colWidths[i];
      });
      y -= rowHeight;
    });

    y -= 40;
    page.drawText('Operating expenses remained aligned with strategic forecasts during the fiscal period.', {
      x: 50,
      y,
      size: 10,
      font,
      color: rgb(0.2, 0.2, 0.2),
    });

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '03_report_with_tables.pdf'), pdfBytes);
    manifest['03_report_with_tables.pdf'] = {
      type: 'table',
      pages: 1,
      expectedCells: ['Enterprise Cloud', '$45.2M', 'Cybersecurity Suite', '+16.8%'],
    };
    console.log('✓ 03_report_with_tables.pdf');
  }

  // -------------------------------------------------------------
  // 4. 04_invoice.pdf
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();

    let y = height - 50;
    page.drawText('INVOICE', {
      x: width - 150,
      y,
      size: 26,
      font: fontBold,
      color: rgb(0.1, 0.3, 0.5),
    });

    page.drawText('Nova Logistics & Cloud Systems', {
      x: 50,
      y,
      size: 14,
      font: fontBold,
      color: rgb(0.1, 0.1, 0.1),
    });
    page.drawText('450 Innovation Parkway, Suite 300\nSan Francisco, CA 94107', {
      x: 50,
      y: y - 18,
      size: 9,
      font,
      color: rgb(0.4, 0.4, 0.4),
      lineHeight: 12,
    });

    y -= 70;
    page.drawText('Billed To: Apex Global Enterprises', {
      x: 50,
      y,
      size: 10.5,
      font: fontBold,
      color: rgb(0.1, 0.1, 0.1),
    });
    page.drawText('Invoice Number: INV-2026-9041\nDate: November 4, 2026\nPayment Terms: Net 30', {
      x: width - 200,
      y,
      size: 9.5,
      font,
      color: rgb(0.2, 0.2, 0.2),
      lineHeight: 14,
    });

    y -= 50;
    // Table
    const tableX = 50;
    const colWidths = [240, 60, 80, 100];
    const rowH = 22;

    page.drawRectangle({
      x: tableX,
      y: y - rowH + 4,
      width: 480,
      height: rowH,
      color: rgb(0.92, 0.94, 0.96),
    });

    const headers = ['Description of Services', 'Hours', 'Rate', 'Amount'];
    let curX = tableX;
    headers.forEach((h, i) => {
      page.drawText(h, { x: curX + 6, y: y - 12, size: 9, font: fontBold });
      curX += colWidths[i];
    });

    y -= rowH;
    const lineItems = [
      ['Cloud Migration & Architecture Review', '40', '$150.00', '$6,000.00'],
      ['Kubernetes Cluster Hardening', '25', '$160.00', '$4,000.00'],
      ['CI/CD Pipeline Security Automation', '30', '$140.00', '$4,200.00'],
      ['Database Index Tuning & Maintenance', '15', '$150.00', '$2,250.00'],
    ];

    lineItems.forEach((item) => {
      curX = tableX;
      item.forEach((txt, i) => {
        page.drawText(txt, { x: curX + 6, y: y - 12, size: 8.5, font });
        curX += colWidths[i];
      });
      y -= rowH;
    });

    y -= 30;
    page.drawText('Subtotal: $16,450.00', { x: width - 180, y, size: 10, font });
    y -= 16;
    page.drawText('Tax (8.5%): $1,398.25', { x: width - 180, y, size: 10, font });
    y -= 20;
    page.drawText('Total Due: $17,848.25', { x: width - 180, y, size: 11, font: fontBold });

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '04_invoice.pdf'), pdfBytes);
    manifest['04_invoice.pdf'] = {
      type: 'invoice',
      pages: 1,
      expectedTotal: '$17,848.25',
    };
    console.log('✓ 04_invoice.pdf');
  }

  // -------------------------------------------------------------
  // 5. 05_scan.pdf (Zero text layer - pure image document)
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const embeddedImage = await pdfDoc.embedPng(samplePngBytes);

    const page = pdfDoc.addPage([595.28, 841.89]);
    // Draw ONLY image, NO text operators!
    page.drawImage(embeddedImage, {
      x: 50,
      y: 200,
      width: 495,
      height: 440,
    });

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '05_scan.pdf'), pdfBytes);
    manifest['05_scan.pdf'] = {
      type: 'scan',
      pages: 1,
      isScan: true,
      characters: 0,
    };
    console.log('✓ 05_scan.pdf');
  }

  // -------------------------------------------------------------
  // 6. 06_slide_export.pdf (Landscape presentation slides)
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Slide 1 - 16:9 Landscape (841.89 x 473.56)
    const page1 = pdfDoc.addPage([841.89, 473.56]);
    page1.drawRectangle({
      x: 0,
      y: 0,
      width: 841.89,
      height: 473.56,
      color: rgb(0.96, 0.97, 0.99),
    });

    page1.drawText('Cloud Architecture 2027: Distributed Systems', {
      x: 60,
      y: 350,
      size: 26,
      font: fontBold,
      color: rgb(0.1, 0.2, 0.4),
    });

    page1.drawText('Engineering Team Technical Roadmap & Milestones', {
      x: 60,
      y: 310,
      size: 16,
      font,
      color: rgb(0.4, 0.45, 0.5),
    });

    page1.drawText('• Zero-trust edge authentication across all gateway boundaries', {
      x: 60,
      y: 240,
      size: 14,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
    page1.drawText('• Multi-region active replication for sub-10ms response times', {
      x: 60,
      y: 200,
      size: 14,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
    page1.drawText('• Automated telemetry tracing with anomaly detection models', {
      x: 60,
      y: 160,
      size: 14,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });

    // Slide 2
    const page2 = pdfDoc.addPage([841.89, 473.56]);
    page2.drawRectangle({
      x: 0,
      y: 0,
      width: 841.89,
      height: 473.56,
      color: rgb(0.96, 0.97, 0.99),
    });

    page2.drawText('Core Strategic Objectives', {
      x: 60,
      y: 380,
      size: 24,
      font: fontBold,
      color: rgb(0.1, 0.2, 0.4),
    });

    page2.drawText('Pillar 1: Reliability at Scale', {
      x: 60,
      y: 300,
      size: 15,
      font: fontBold,
      color: rgb(0.15, 0.3, 0.5),
    });
    page2.drawText('Targeting 99.995% uptime through automated failover and self-healing clusters.', {
      x: 60,
      y: 275,
      size: 12,
      font,
      color: rgb(0.2, 0.2, 0.2),
    });

    page2.drawText('Pillar 2: Developer Experience', {
      x: 60,
      y: 210,
      size: 15,
      font: fontBold,
      color: rgb(0.15, 0.3, 0.5),
    });
    page2.drawText('Streamlined deployment pipelines delivering code to production in under 5 minutes.', {
      x: 60,
      y: 185,
      size: 12,
      font,
      color: rgb(0.2, 0.2, 0.2),
    });

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '06_slide_export.pdf'), pdfBytes);
    manifest['06_slide_export.pdf'] = {
      type: 'slides',
      pages: 2,
      orientation: 'landscape',
    };
    console.log('✓ 06_slide_export.pdf');
  }

  // -------------------------------------------------------------
  // 7. 07_resume.pdf
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();

    let y = height - 50;
    page.drawText('SARAH CHEN, Ph.D.', {
      x: 50,
      y,
      size: 22,
      font: fontBold,
      color: rgb(0.1, 0.15, 0.25),
    });

    y -= 20;
    page.drawText('San Francisco, CA | sarah.chen@example.com | (555) 019-2834 | github.com/sarahchen', {
      x: 50,
      y,
      size: 9.5,
      font,
      color: rgb(0.4, 0.45, 0.5),
    });

    y -= 30;
    page.drawText('PROFESSIONAL SUMMARY', {
      x: 50,
      y,
      size: 12,
      font: fontBold,
      color: rgb(0.15, 0.25, 0.4),
    });
    page.drawLine({ start: { x: 50, y: y - 4 }, end: { x: width - 50, y: y - 4 }, thickness: 0.8, color: rgb(0.7, 0.7, 0.7) });

    y -= 22;
    page.drawText(
      'Senior Systems Architect with over a decade of leadership designing high-throughput distributed engines.',
      { x: 50, y, size: 9.5, font, color: rgb(0.15, 0.15, 0.15) }
    );
    y -= 14;
    page.drawText(
      'Proven track record scaling low-latency databases and managing cross-functional infrastructure teams.',
      { x: 50, y, size: 9.5, font, color: rgb(0.15, 0.15, 0.15) }
    );

    y -= 30;
    page.drawText('WORK EXPERIENCE', {
      x: 50,
      y,
      size: 12,
      font: fontBold,
      color: rgb(0.15, 0.25, 0.4),
    });
    page.drawLine({ start: { x: 50, y: y - 4 }, end: { x: width - 50, y: y - 4 }, thickness: 0.8, color: rgb(0.7, 0.7, 0.7) });

    y -= 22;
    page.drawText('Staff Systems Architect — Apex Cloud Networks', {
      x: 50,
      y,
      size: 10.5,
      font: fontBold,
      color: rgb(0.1, 0.1, 0.1),
    });
    page.drawText('2021 – Present', { x: width - 130, y, size: 9.5, font: fontItalic, color: rgb(0.4, 0.4, 0.4) });

    y -= 16;
    page.drawText('• Architected distributed streaming pipeline processing over 4 million events per second.', {
      x: 60,
      y,
      size: 9,
      font,
      color: rgb(0.15, 0.15, 0.15),
    });
    y -= 14;
    page.drawText('• Decreased p99 tail latency from 85ms to 12ms through lock-free memory indexing structures.', {
      x: 60,
      y,
      size: 9,
      font,
      color: rgb(0.15, 0.15, 0.15),
    });

    y -= 24;
    page.drawText('Lead Backend Engineer — DataStream Labs', {
      x: 50,
      y,
      size: 10.5,
      font: fontBold,
      color: rgb(0.1, 0.1, 0.1),
    });
    page.drawText('2017 – 2021', { x: width - 130, y, size: 9.5, font: fontItalic, color: rgb(0.4, 0.4, 0.4) });

    y -= 16;
    page.drawText('• Spearheaded Kubernetes cluster deployment spanning 1,200 microservice nodes.', {
      x: 60,
      y,
      size: 9,
      font,
      color: rgb(0.15, 0.15, 0.15),
    });
    y -= 14;
    page.drawText('• Engineered consensus replication protocol reducing network overhead by 34%.', {
      x: 60,
      y,
      size: 9,
      font,
      color: rgb(0.15, 0.15, 0.15),
    });

    y -= 30;
    page.drawText('EDUCATION', {
      x: 50,
      y,
      size: 12,
      font: fontBold,
      color: rgb(0.15, 0.25, 0.4),
    });
    page.drawLine({ start: { x: 50, y: y - 4 }, end: { x: width - 50, y: y - 4 }, thickness: 0.8, color: rgb(0.7, 0.7, 0.7) });

    y -= 22;
    page.drawText('Ph.D. in Computer Science — Stanford University', {
      x: 50,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0.1, 0.1, 0.1),
    });
    page.drawText('2013 – 2017', { x: width - 130, y, size: 9.5, font: fontItalic, color: rgb(0.4, 0.4, 0.4) });

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '07_resume.pdf'), pdfBytes);
    manifest['07_resume.pdf'] = {
      type: 'resume',
      pages: 1,
      expectedName: 'SARAH CHEN',
    };
    console.log('✓ 07_resume.pdf');
  }

  // -------------------------------------------------------------
  // 8. 08_bulleted_lists.pdf
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const page = pdfDoc.addPage([595.28, 841.89]);
    const { height } = page.getSize();

    let y = height - 50;
    page.drawText('Engineering Standard Operating Procedures', {
      x: 50,
      y,
      size: 18,
      font: fontBold,
      color: rgb(0.1, 0.2, 0.35),
    });

    y -= 35;
    page.drawText('1. Pre-Deployment Verifications', {
      x: 50,
      y,
      size: 14,
      font: fontBold,
      color: rgb(0.15, 0.25, 0.4),
    });

    y -= 22;
    page.drawText('• Ensure all automated regression tests achieve 100% pass rate.', { x: 60, y, size: 10.5, font });
    y -= 18;
    page.drawText('• Verify backwards compatibility of all relational database schemas.', { x: 60, y, size: 10.5, font });
    y -= 18;
    page.drawText('• Confirm cryptographic certificates remain valid for at least 90 days.', { x: 60, y, size: 10.5, font });

    y -= 35;
    page.drawText('2. Progressive Canary Rollout Steps', {
      x: 50,
      y,
      size: 14,
      font: fontBold,
      color: rgb(0.15, 0.25, 0.4),
    });

    y -= 22;
    page.drawText('1. Route exactly 5% of active ingress traffic to the canary instance.', { x: 60, y, size: 10.5, font });
    y -= 18;
    page.drawText('2. Inspect latency percentiles and error metrics for a full 15-minute window.', { x: 60, y, size: 10.5, font });
    y -= 18;
    page.drawText('3. Increase ingress allocation sequentially to 25%, 50%, and finally 100%.', { x: 60, y, size: 10.5, font });
    y -= 18;
    page.drawText('4. Flush regional edge caches to ensure consistency across endpoints.', { x: 60, y, size: 10.5, font });

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '08_bulleted_lists.pdf'), pdfBytes);
    manifest['08_bulleted_lists.pdf'] = {
      type: 'lists',
      pages: 1,
    };
    console.log('✓ 08_bulleted_lists.pdf');
  }

  // -------------------------------------------------------------
  // 9. 09_footnotes.pdf
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const times = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

    const page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();

    let y = height - 60;
    page.drawText('Causality in Classical Metaphysics', {
      x: 60,
      y,
      size: 20,
      font: timesBold,
      color: rgb(0.1, 0.1, 0.1),
    });

    y -= 35;
    page.drawText(
      'Aristotle articulated four explanatory causes to account for change in natural phenomena[1].',
      { x: 60, y, size: 11, font: times }
    );
    y -= 18;
    page.drawText(
      'The formal and final causes emphasize teleological structures rather than mechanical collisions.',
      { x: 60, y, size: 11, font: times }
    );
    y -= 18;
    page.drawText(
      'Subsequent scholastic commentaries debated whether intentionality requires active cognition[2].',
      { x: 60, y, size: 11, font: times }
    );

    // Footnote separator line near bottom
    page.drawLine({
      start: { x: 60, y: 120 },
      end: { x: 200, y: 120 },
      thickness: 0.5,
      color: rgb(0.5, 0.5, 0.5),
    });

    // Footnotes
    page.drawText(
      '[1] Aristotle. Physics II.3, 194b16-195b30; Metaphysics V.2, 1013a24-1014a25.',
      { x: 60, y: 95, size: 8.5, font: times, color: rgb(0.3, 0.3, 0.3) }
    );
    page.drawText(
      '[2] Thomas Aquinas. Summa Theologiae, Prima Pars, Question 44, Article 4.',
      { x: 60, y: 75, size: 8.5, font: times, color: rgb(0.3, 0.3, 0.3) }
    );

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '09_footnotes.pdf'), pdfBytes);
    manifest['09_footnotes.pdf'] = {
      type: 'footnotes',
      pages: 1,
    };
    console.log('✓ 09_footnotes.pdf');
  }

  // -------------------------------------------------------------
  // 10. 10_images.pdf
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const embeddedPng = await pdfDoc.embedPng(samplePngBytes);
    const embeddedJpg = await pdfDoc.embedJpg(sampleJpgBytes);

    const page = pdfDoc.addPage([595.28, 841.89]);
    const { height } = page.getSize();

    let y = height - 50;
    page.drawText('Material Analysis & Optical Characterization', {
      x: 50,
      y,
      size: 18,
      font: fontBold,
      color: rgb(0.1, 0.2, 0.35),
    });

    y -= 25;
    page.drawText(
      'Specimens were inspected under high-resolution optical microscopy following thermal exposure.',
      { x: 50, y, size: 10.5, font }
    );

    y -= 160;
    page.drawImage(embeddedPng, {
      x: 100,
      y,
      width: 260,
      height: 140,
    });

    y -= 20;
    page.drawText('Figure 1: Microstructural grain distribution after annealing cycle.', {
      x: 100,
      y,
      size: 9,
      font: fontItalic,
      color: rgb(0.3, 0.3, 0.3),
    });

    y -= 30;
    page.drawText(
      'Tensile elongation measurements confirmed uniform plastic deformation along the principal axis.',
      { x: 50, y, size: 10.5, font }
    );

    y -= 160;
    page.drawImage(embeddedJpg, {
      x: 100,
      y,
      width: 260,
      height: 140,
    });

    y -= 20;
    page.drawText('Figure 2: Surface topology under ambient pressure conditions.', {
      x: 100,
      y,
      size: 9,
      font: fontItalic,
      color: rgb(0.3, 0.3, 0.3),
    });

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '10_images.pdf'), pdfBytes);
    manifest['10_images.pdf'] = {
      type: 'images',
      pages: 1,
      imageCount: 2,
    };
    console.log('✓ 10_images.pdf');
  }

  // -------------------------------------------------------------
  // 11. 11_multi_page.pdf (5 pages with running header & footer)
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const sections = [
      { title: 'Section 1: Corporate Governance Overview', content: 'Good corporate governance provides the foundational structure through which company objectives are established and monitored. Executive leadership adheres to strict accountability matrices across financial disclosures.' },
      { title: 'Section 2: Board Committee Charters', content: 'The audit committee maintains independent oversight of corporate internal controls and risk management protocols. Regular reviews evaluate fraud prevention frameworks and external auditor independence.' },
      { title: 'Section 3: Compensation & Incentive Structures', content: 'Executive compensation is intrinsically aligned with sustainable shareholder value creation. Long-term incentive plans enforce multi-year vesting periods contingent upon return on invested capital.' },
      { title: 'Section 4: Stakeholder Relations & Ethics', content: 'Transparency towards employees, community stakeholders, and commercial partners fosters enduring mutual trust. Ethical conduct guidelines prohibit conflicts of interest and mandate confidential reporting channels.' },
      { title: 'Section 5: Enterprise Risk Assessment', content: 'Systemic risk assessments are updated on a quarterly basis, accounting for macroeconomic volatility, supply chain disruptions, and emerging cybersecurity threats across geographic jurisdictions.' },
    ];

    for (let p = 0; p < sections.length; p++) {
      const page = pdfDoc.addPage([595.28, 841.89]);
      const { width, height } = page.getSize();

      // Running Header
      page.drawText('CORPORATE GOVERNANCE FRAMEWORK — 2026 EDITION', {
        x: 50,
        y: height - 40,
        size: 8.5,
        font: fontBold,
        color: rgb(0.4, 0.45, 0.5),
      });
      page.drawLine({
        start: { x: 50, y: height - 45 },
        end: { x: width - 50, y: height - 45 },
        thickness: 0.5,
        color: rgb(0.8, 0.8, 0.8),
      });

      // Section Content
      page.drawText(sections[p].title, {
        x: 50,
        y: height - 90,
        size: 16,
        font: fontBold,
        color: rgb(0.1, 0.2, 0.35),
      });

      page.drawText(sections[p].content, {
        x: 50,
        y: height - 120,
        size: 11,
        font,
        color: rgb(0.15, 0.15, 0.15),
      });

      // Running Footer
      page.drawLine({
        start: { x: 50, y: 45 },
        end: { x: width - 50, y: 45 },
        thickness: 0.5,
        color: rgb(0.8, 0.8, 0.8),
      });
      page.drawText(`Page ${p + 1} of ${sections.length}`, {
        x: width - 110,
        y: 32,
        size: 8.5,
        font,
        color: rgb(0.4, 0.45, 0.5),
      });
      page.drawText('Confidential & Proprietary', {
        x: 50,
        y: 32,
        size: 8.5,
        font,
        color: rgb(0.4, 0.45, 0.5),
      });
    }

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '11_multi_page.pdf'), pdfBytes);
    manifest['11_multi_page.pdf'] = {
      type: 'multi-page',
      pages: 5,
    };
    console.log('✓ 11_multi_page.pdf');
  }

  // -------------------------------------------------------------
  // 12. 12_college_report.pdf (Comprehensive college report)
  // -------------------------------------------------------------
  {
    const pdfDoc = await PDFDocument.create();
    const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
    const times = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

    // Page 1: Title, intro, and data table
    const page1 = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page1.getSize();

    let y = height - 60;
    page1.drawText('Atmospheric Carbon Dioxide Trends: 1960–2025', {
      x: 60,
      y,
      size: 20,
      font: timesBold,
      color: rgb(0.05, 0.1, 0.2),
    });

    y -= 25;
    page1.drawText('Department of Earth & Planetary Sciences | Term Research Project', {
      x: 60,
      y,
      size: 11,
      font: timesItalic,
      color: rgb(0.3, 0.35, 0.4),
    });

    y -= 35;
    page1.drawText('1. Introduction & Observational History', {
      x: 60,
      y,
      size: 13,
      font: timesBold,
    });

    y -= 20;
    page1.drawText(
      'Continuous measurements at the Mauna Loa Observatory have documented uninterrupted increases in CO2.',
      { x: 60, y, size: 10, font: times }
    );
    y -= 14;
    page1.drawText(
      'The classic Keeling Curve depicts seasonal oscillations superimposed upon an upward industrial trend.',
      { x: 60, y, size: 10, font: times }
    );

    y -= 35;
    page1.drawText('2. Decadal Measurement Summary', {
      x: 60,
      y,
      size: 13,
      font: timesBold,
    });

    y -= 25;
    // Table
    const tableX = 60;
    const colW = [110, 110, 120, 120];
    const rowH = 20;

    page1.drawRectangle({
      x: tableX,
      y: y - rowH + 4,
      width: 460,
      height: rowH,
      color: rgb(0.92, 0.94, 0.97),
    });

    const headers = ['Decade', 'Mean CO2 (ppm)', 'Growth per Decade', 'Annual Growth'];
    let curX = tableX;
    headers.forEach((h, i) => {
      page1.drawText(h, { x: curX + 6, y: y - 10, size: 8.5, font: timesBold });
      curX += colW[i];
    });

    y -= rowH;
    const dataRows = [
      ['1960–1969', '320.1 ppm', '+8.5 ppm', '0.85 ppm/yr'],
      ['1980–1989', '345.8 ppm', '+15.2 ppm', '1.52 ppm/yr'],
      ['2000–2009', '378.4 ppm', '+19.6 ppm', '1.96 ppm/yr'],
      ['2020–2025', '421.2 ppm', '+24.1 ppm', '2.41 ppm/yr'],
    ];

    dataRows.forEach((r) => {
      curX = tableX;
      r.forEach((cell, i) => {
        page1.drawText(cell, { x: curX + 6, y: y - 10, size: 8.5, font: times });
        curX += colW[i];
      });
      y -= rowH;
    });

    // Page 2: Conclusion & References
    const page2 = pdfDoc.addPage([595.28, 841.89]);
    y = height - 60;

    page2.drawText('3. Conclusions & Policy Implications', {
      x: 60,
      y,
      size: 13,
      font: timesBold,
    });

    y -= 20;
    page2.drawText(
      'The acceleration of decadal growth rates emphasizes the imperative of rapid carbon decarbonization.',
      { x: 60, y, size: 10, font: times }
    );

    y -= 35;
    page2.drawText('4. References & Data Sources', {
      x: 60,
      y,
      size: 13,
      font: timesBold,
    });

    y -= 20;
    page2.drawText(
      '[1] Keeling, C. D. et al. (2001). Exchanges of atmospheric CO2 and 13CO2 with the terrestrial biosphere.',
      { x: 60, y, size: 9, font: times, color: rgb(0.3, 0.3, 0.3) }
    );
    y -= 16;
    page2.drawText(
      '[2] NOAA Global Monitoring Laboratory. Trends in Atmospheric Carbon Dioxide. Earth System Research Labs.',
      { x: 60, y, size: 9, font: times, color: rgb(0.3, 0.3, 0.3) }
    );

    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(path.join(FIXTURES_DIR, '12_college_report.pdf'), pdfBytes);
    manifest['12_college_report.pdf'] = {
      type: 'report',
      pages: 2,
    };
    console.log('✓ 12_college_report.pdf');
  }

  // Save manifest
  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf-8'
  );
  console.log('All 12 fixtures and manifest.json created successfully!');
}

buildAllFixtures().catch((err) => {
  console.error('Error creating fixtures:', err);
  process.exit(1);
});

