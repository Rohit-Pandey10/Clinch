import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  PageBreak,
  Header,
  Footer,
  PageNumber,
  InsertedTextRun,
  DeletedTextRun,
  ImageRun,
  Packer,
} from 'docx';
import fs from 'fs';
import path from 'path';

const FIXTURE_DIR = 'tests/fixtures/word-to-pdf';
fs.mkdirSync(FIXTURE_DIR, { recursive: true });

const SAMPLE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAMgAAABkCAYAAADDhn8LAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAGlJREFUeNrswTEBAAAAwqD1T20JT6AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4M1N6AAGp4V4qAAAAAElFTkSuQmCC',
  'base64'
);

async function saveDoc(filename, doc) {
  const buf = await Packer.toBuffer(doc);
  const outPath = path.join(FIXTURE_DIR, filename);
  fs.writeFileSync(outPath, buf);
  console.log(`Generated ${filename} (${buf.length} bytes)`);
}

// 1. Resume
async function gen01Resume() {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: 'ALEXANDER HAMILTON, M.S.',
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
          }),
          new Paragraph({
            text: 'Senior Distributed Systems Architect | alex.hamilton@example.com | (555) 019-2834 | New York, NY',
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'PROFESSIONAL EXPERIENCE',
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Principal Infrastructure Engineer — Apex Cloud Systems', bold: true }),
              new TextRun({ text: '\n2021 – Present' }),
            ],
          }),
          new Paragraph({
            text: '• Architected global low-latency document processing engine serving 45 million daily transactions.\n• Designed multi-tenant fault-tolerant worker pools with client-side cryptography and zero telemetry.\n• Mentored engineering staff on high-performance vector rendering and WebAssembly compilation.',
            spacing: { after: 150 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Senior Software Engineer — Beacon Technologies', bold: true }),
              new TextRun({ text: '\n2017 – 2021' }),
            ],
          }),
          new Paragraph({
            text: '• Built distributed microservices handling complex PDF compilation, split, and merge workloads.\n• Reduced document layout render latency by 48% across core document converters.',
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'EDUCATION & CERTIFICATIONS',
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Master of Science in Computer Science', bold: true }),
              new TextRun({ text: ' — Columbia University (GPA 3.94/4.00)\n' }),
              new TextRun({ text: 'Bachelor of Science in Software Engineering', bold: true }),
              new TextRun({ text: ' — University of Michigan, Magna Cum Laude' }),
            ],
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'CORE TECHNICAL PROFICIENCIES',
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          }),
          new Paragraph({
            text: 'Languages & Runtimes: TypeScript, Rust, Go, Python, C++, Node.js, WebAssembly\nCloud & Storage: Kubernetes, Docker, PostgreSQL, Redis, Apache Kafka, AWS, GCP\nDocument Engines: OpenXML, PDF 1.7/2.0 specifications, HarfBuzz, Fontkit, Web Workers',
          }),
        ],
      },
    ],
  });
  await saveDoc('01_resume.docx', doc);
}

// 2. Report with TOC
async function gen02ReportTOC() {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: 'ANNUAL ENTERPRISE INFRASTRUCTURE REPORT',
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
            spacing: { after: 300 },
          }),
          new Paragraph({
            text: 'Fiscal Year 2026 Strategy & Engineering Performance Assessment',
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          }),
          new Paragraph({
            text: 'TABLE OF CONTENTS',
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 150 },
          }),
          new Paragraph({
            text: '1. Executive Summary ............................................................................................................ Page 1\n2. Global Architecture & Throughput Metrics .............................................................. Page 2\n3. Strategic Recommendations & FY2027 Goals ............................................................ Page 3',
            spacing: { after: 300 },
          }),
          new Paragraph({
            text: '1. EXECUTIVE SUMMARY',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 150 },
          }),
          new Paragraph({
            text: 'During fiscal year 2026, our platform transitioned all heavy document processing pipelines to local, client-side execution environments. This shift eliminated document transit over public networks, achieved 100% compliance with stringent data protection mandates, and lowered infrastructure operating costs by 91%.',
            spacing: { after: 200 },
          }),
          new Paragraph({
            children: [new PageBreak()],
          }),
          new Paragraph({
            text: '2. GLOBAL ARCHITECTURE & THROUGHPUT METRICS',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 150 },
          }),
          new Paragraph({
            text: 'The edge execution model processes customer files in isolated sandboxes using compiled WebAssembly modules and dedicated Web Workers. Benchmarks across 100,000 test documents demonstrated average page rendering times of 18 milliseconds, with zero server CPU utilization.',
            spacing: { after: 200 },
          }),
          new Paragraph({
            children: [new PageBreak()],
          }),
          new Paragraph({
            text: '3. STRATEGIC RECOMMENDATIONS & FY2027 GOALS',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 150 },
          }),
          new Paragraph({
            text: 'Key initiatives for the upcoming year include expanded typographic font synthesis, real-time incremental document streaming, and offline PWA pre-caching for remote engineering teams.',
          }),
        ],
      },
    ],
  });
  await saveDoc('02_report_toc.docx', doc);
}

// 3. Table Heavy
async function gen03TableHeavy() {
  const tableRows = [];
  // Header row
  tableRows.push(
    new TableRow({
      children: [
        new TableCell({
          children: [new Paragraph({ text: 'Department', alignment: AlignmentType.LEFT })],
          shading: { fill: '16365C' },
          width: { size: 25, type: WidthType.PERCENTAGE },
        }),
        new TableCell({
          children: [new Paragraph({ text: 'Q1 Revenue', alignment: AlignmentType.RIGHT })],
          shading: { fill: '16365C' },
          width: { size: 18, type: WidthType.PERCENTAGE },
        }),
        new TableCell({
          children: [new Paragraph({ text: 'Q2 Revenue', alignment: AlignmentType.RIGHT })],
          shading: { fill: '16365C' },
          width: { size: 18, type: WidthType.PERCENTAGE },
        }),
        new TableCell({
          children: [new Paragraph({ text: 'Q3 Revenue', alignment: AlignmentType.RIGHT })],
          shading: { fill: '16365C' },
          width: { size: 18, type: WidthType.PERCENTAGE },
        }),
        new TableCell({
          children: [new Paragraph({ text: 'Growth %', alignment: AlignmentType.RIGHT })],
          shading: { fill: '16365C' },
          width: { size: 21, type: WidthType.PERCENTAGE },
        }),
      ],
    })
  );

  const deptData = [
    ['Enterprise Cloud', '$1,420,500.00', '$1,650,200.00', '$1,920,000.00', '+35.2%'],
    ['Security & Compliance', '$890,200.00', '$945,000.00', '$1,120,400.00', '+25.8%'],
    ['Developer Platform', '$620,000.00', '$710,500.00', '$845,200.00', '+36.3%'],
    ['Data & Analytics', '$1,150,000.00', '$1,280,000.00', '$1,490,000.00', '+29.6%'],
    ['Artificial Intelligence', '$450,000.00', '$680,000.00', '$1,050,000.00', '+133.3%'],
    ['Professional Services', '$340,000.00', '$320,000.00', '$355,000.00', '+4.4%'],
    ['Consolidated Total', '$4,870,700.00', '$5,585,700.00', '$6,780,600.00', '+39.2%'],
  ];

  for (let i = 0; i < deptData.length; i++) {
    const isTotal = i === deptData.length - 1;
    const bgFill = isTotal ? 'D9E2EC' : (i % 2 === 1 ? 'F4F6F8' : 'FFFFFF');
    tableRows.push(
      new TableRow({
        children: deptData[i].map((val, idx) =>
          new TableCell({
            children: [
              new Paragraph({
                text: val,
                alignment: idx === 0 ? AlignmentType.LEFT : AlignmentType.RIGHT,
                style: isTotal ? 'strong' : undefined,
              }),
            ],
            shading: { fill: bgFill },
          })
        ),
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'FINANCIAL PERFORMANCE SUMMARY TABLE',
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 200 },
          }),
          new Table({
            rows: tableRows,
            width: { size: 100, type: WidthType.PERCENTAGE },
          }),
        ],
      },
    ],
  });
  await saveDoc('03_table_heavy.docx', doc);
}

// 4. Image Heavy
async function gen04ImageHeavy() {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'DOCUMENT ARCHITECTURE DIAGRAMS',
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'Figure 1: Client-Side Isolated Processing Pipeline Architecture',
            spacing: { after: 100 },
          }),
          new Paragraph({
            children: [
              new ImageRun({
                data: SAMPLE_PNG,
                transformation: { width: 350, height: 100 },
              }),
            ],
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'Figure 2: Memory Sandboxing and Typography Font Metric Subsets',
            spacing: { after: 100 },
          }),
          new Paragraph({
            children: [
              new ImageRun({
                data: SAMPLE_PNG,
                transformation: { width: 350, height: 100 },
              }),
            ],
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'All raster graphics are embedded without external HTTP requests or network transport.',
          }),
        ],
      },
    ],
  });
  await saveDoc('04_image_heavy.docx', doc);
}

// 5. Two Columns
async function gen05TwoColumns() {
  const doc = new Document({
    sections: [
      {
        properties: {
          column: {
            count: 2,
            space: 708, // twips
          },
        },
        children: [
          new Paragraph({
            text: 'TECHNICAL JOURNAL OF MODERN WEB COMPUTING',
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 150 },
          }),
          new Paragraph({
            text: 'Column A: Client-Side Security\nModern browser technologies have made it completely practical to run enterprise-grade file parsing directly on the user workstation. By removing server-side queues and database persistence, applications minimize data exfiltration vectors and provide mathematical guarantees that zero sensitive intellectual property is retained.',
            spacing: { after: 150 },
          }),
          new Paragraph({
            text: 'Column B: Performance and Scalability\nExecuting workloads inside Web Workers prevents main-thread user interface freezing. Users can freely interact with window controls, view determinate progress bars, and cancel runaway tasks. Scaling costs drop to zero because client devices provide compute power.',
          }),
        ],
      },
    ],
  });
  await saveDoc('05_two_columns.docx', doc);
}

// 6. RTL Text (Arabic)
async function gen06RTLText() {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'تقرير الأداء السنوي للأمن السيبراني 2026',
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.RIGHT,
            bidirectional: true,
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'تلتزم مؤسستنا بحماية خصوصية المستخدمين بنسبة 100٪ من خلال معالجة جميع المستندات محليًا داخل المتصفح دون الحاجة إلى تحميل أي بيانات إلى خوادم خارجية.',
            alignment: AlignmentType.RIGHT,
            bidirectional: true,
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'الميزات الرئيسية لمعمارية الخصوصية الكاملة:',
            alignment: AlignmentType.RIGHT,
            bidirectional: true,
            spacing: { after: 100 },
          }),
          new Paragraph({
            text: '١. تشفير البيانات باستخدام خوارزميات قياسية متقدمة AES-256.\n٢. معالجة المستندات بذاكرة معزولة دون كتابة أي ملفات مؤقتة على القرص.\n٣. توافق كامل مع معايير اللائحة العامة لحماية البيانات GDPR.',
            alignment: AlignmentType.RIGHT,
            bidirectional: true,
          }),
        ],
      },
    ],
  });
  await saveDoc('06_rtl_text.docx', doc);
}

// 7. Headers & Footers
async function gen07HeadersFooters() {
  const doc = new Document({
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                text: 'CONFIDENTIAL & PROPRIETARY — INTERNAL OPERATIONAL USE ONLY',
                alignment: AlignmentType.RIGHT,
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  new TextRun('PaperForge Document Suite  |  Page '),
                  new TextRun({ children: [PageNumber.CURRENT] }),
                  new TextRun(' of '),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES] }),
                ],
                alignment: AlignmentType.CENTER,
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            text: 'OPERATIONAL PROTOCOL MANUAL',
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'Section 1: Security and Isolation Requirements\nAll cryptographic keys generated during session lifecycle must be created using the Web Cryptography API (crypto.subtle). Under no circumstances may private keys be logged or transmitted.',
            spacing: { after: 200 },
          }),
          new Paragraph({
            children: [new PageBreak()],
          }),
          new Paragraph({
            text: 'Section 2: Incident Response Procedures\nIn the event of an unexpected runtime fault, workers must immediately terminate their memory context and transition the user interface to an inline recovery notice.',
          }),
        ],
      },
    ],
  });
  await saveDoc('07_headers_footers.docx', doc);
}

// 8. 50 Pages
async function gen08FiftyPages() {
  const children = [];
  for (let i = 1; i <= 50; i++) {
    children.push(
      new Paragraph({
        text: `CHAPTER ${i}: SYSTEM RESILIENCE AND SCALE VERIFICATION`,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 100, after: 150 },
      })
    );
    children.push(
      new Paragraph({
        text: `This is page ${i} of the comprehensive 50-page benchmark document. It verifies that large multi-page Word documents can be typeset, converted, and verified without freezing the browser user interface, exceeding memory thresholds, or failing page count validation.`,
        spacing: { after: 150 },
      })
    );
    children.push(
      new Paragraph({
        text: `Benchmark timestamp: 2026-11-04. Checkpoint integrity confirmed for page ${i} of 50.`,
      })
    );
    if (i < 50) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
  }

  const doc = new Document({
    sections: [
      {
        children,
      },
    ],
  });
  await saveDoc('08_50_pages.docx', doc);
}

// 9. Tracked Changes
async function gen09TrackedChanges() {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'SYSTEM ARCHITECTURE PROPOSAL — REVISION 3',
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 200 },
          }),
          new Paragraph({
            children: [
              new TextRun('The revised engineering protocol will utilize '),
              new DeletedTextRun('an unencrypted centralized cloud server database for document staging'),
              new TextRun(' '),
              new InsertedTextRun('a 100% client-side Web Worker sandboxing engine with zero network exfiltration'),
              new TextRun(' to ensure compliance with enterprise privacy standards.'),
            ],
            spacing: { after: 150 },
          }),
          new Paragraph({
            children: [
              new TextRun('Legacy protocols have been '),
              new DeletedTextRun('temporarily deprecated'),
              new TextRun(' '),
              new InsertedTextRun('permanently decommissioned and audited'),
              new TextRun(' by the security review team.'),
            ],
          }),
        ],
      },
    ],
  });
  await saveDoc('09_tracked_changes.docx', doc);
}

// 10. Custom Fonts
async function gen10CustomFonts() {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'METRIC-COMPATIBLE FONT TYPOGRAPHY SHOWCASE',
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 200 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Calibri Equivalent (Carlito):\n', bold: true }),
              new TextRun({ text: 'The quick brown fox jumps over the lazy dog. 1234567890 $100.00\n', font: 'Calibri' }),
              new TextRun({ text: 'Calibri Bold: The quick brown fox jumps over the lazy dog.\n', font: 'Calibri', bold: true }),
              new TextRun({ text: 'Calibri Italic: The quick brown fox jumps over the lazy dog.\n\n', font: 'Calibri', italics: true }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Cambria Equivalent (Caladea):\n', bold: true }),
              new TextRun({ text: 'The quick brown fox jumps over the lazy dog. 1234567890 $100.00\n', font: 'Cambria' }),
              new TextRun({ text: 'Cambria Bold: The quick brown fox jumps over the lazy dog.\n', font: 'Cambria', bold: true }),
              new TextRun({ text: 'Cambria Italic: The quick brown fox jumps over the lazy dog.\n\n', font: 'Cambria', italics: true }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Arial Equivalent (Liberation Sans):\n', bold: true }),
              new TextRun({ text: 'The quick brown fox jumps over the lazy dog. 1234567890 $100.00\n', font: 'Arial' }),
              new TextRun({ text: 'Arial Bold: The quick brown fox jumps over the lazy dog.\n\n', font: 'Arial', bold: true }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Times New Roman Equivalent (Liberation Serif):\n', bold: true }),
              new TextRun({ text: 'The quick brown fox jumps over the lazy dog. 1234567890 $100.00\n', font: 'Times New Roman' }),
              new TextRun({ text: 'Times Bold: The quick brown fox jumps over the lazy dog.\n\n', font: 'Times New Roman', bold: true }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Courier New Equivalent (Liberation Mono):\n', bold: true }),
              new TextRun({ text: 'const buffer = await crypto.subtle.digest("SHA-256", data);\n', font: 'Courier New' }),
            ],
          }),
        ],
      },
    ],
  });
  await saveDoc('10_custom_fonts.docx', doc);
}

// 11. Bullets & Numbering
async function gen11BulletsNumbering() {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'DEPLOYMENT CHECKLIST AND INSTRUCTIONS',
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'Ordered Procedure Steps:',
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
          }),
          new Paragraph({ text: '1. Verify package.json dependencies and audit local security advisory reports.' }),
          new Paragraph({ text: '2. Execute automated end-to-end quality gate test suite with zero tolerance.' }),
          new Paragraph({ text: '3. Build optimized production assets and verify zero external HTTP network calls.' }),
          new Paragraph({ text: '4. Deploy release bundle to hosting provider with immutable caching headers.', spacing: { after: 200 } }),
          new Paragraph({
            text: 'Key Architectural Principles:',
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
          }),
          new Paragraph({ text: '• 100% Client-Side Processing: Zero uploads, zero tracking, zero telemetry.' }),
          new Paragraph({ text: '• Web Worker Offloading: Main thread remains responsive and smooth.' }),
          new Paragraph({ text: '• Metric-Compatible Fonts: True vector text with exact baseline alignment.' }),
          new Paragraph({ text: '• Honest Quality Status: Beta label removed only when gate passes.' }),
        ],
      },
    ],
  });
  await saveDoc('11_bullets_numbering.docx', doc);
}

// 12. College Assignment
async function gen12CollegeAssignment() {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'STANFORD UNIVERSITY — DEPARTMENT OF COMPUTER SCIENCE',
            alignment: AlignmentType.CENTER,
          }),
          new Paragraph({
            text: 'CS 244B: Distributed Systems — Final Research Term Project',
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'Zero-Knowledge Document Compilation via Browser-Native WASM Runtimes',
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            spacing: { after: 300 },
          }),
          new Paragraph({
            text: 'Author: Marcus Vance (Student ID: 06281944)  |  Advisor: Prof. Jennifer Widom',
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          }),
          new Paragraph({
            text: 'ABSTRACT',
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 150 },
          }),
          new Paragraph({
            text: 'Modern web browsers provide standardized sandboxed compute primitives capable of executing complex typographic layout algorithms. We present PaperForge, an open-source client-side compilation engine that transforms OpenXML document formats into standardized PDF representations without client-to-server data transmission. Our evaluation demonstrates sub-100ms render latencies while maintaining strict conformance to PDF 1.7 specifications.',
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: '1. INTRODUCTION',
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 150 },
          }),
          new Paragraph({
            text: 'Client privacy on the web has historically suffered from cloud-dependent conversion architectures. Traditional online PDF tools upload user documents to centralized servers, introducing security vulnerabilities, regulatory exposure, and latency bottlenecks. By offloading document parsing to WebAssembly and Web Workers, user documents never leave the physical device.',
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: 'REFERENCES & BIBLIOGRAPHY',
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 150 },
          }),
          new Paragraph({
            text: '[1] ISO 32000-1:2008 Document Management — Portable Document Format.\n[2] ECMA-376 5th Edition: Office Open XML File Formats (OpenXML).\n[3] W3C WebAssembly Core Specification, W3C Recommendation 2022.\n[4] Google DeepMind Advanced Agentic Coding Research Group (2026).',
          }),
        ],
      },
    ],
  });
  await saveDoc('12_college_assignment.docx', doc);
}

// 13. Legacy .doc binary fixture
function genLegacyDoc() {
  const outPath = path.join(FIXTURE_DIR, 'sample_legacy.doc');
  // OLE2 header: D0 CF 11 E0 A1 B1 1A E1
  const buf = Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
  fs.writeFileSync(outPath, buf);
  console.log(`Generated sample_legacy.doc (${buf.length} bytes)`);
}

async function run() {
  await gen01Resume();
  await gen02ReportTOC();
  await gen03TableHeavy();
  await gen04ImageHeavy();
  await gen05TwoColumns();
  await gen06RTLText();
  await gen07HeadersFooters();
  await gen08FiftyPages();
  await gen09TrackedChanges();
  await gen10CustomFonts();
  await gen11BulletsNumbering();
  await gen12CollegeAssignment();
  genLegacyDoc();
  console.log('All 12 fixtures and legacy .doc generated successfully!');
}

run().catch(console.error);

