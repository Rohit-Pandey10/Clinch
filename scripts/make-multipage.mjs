import { Document, Paragraph, TextRun, PageBreak, Packer } from 'docx';
import fs from 'fs';

async function makeMultiPageDocs() {
  // Doc A: 3 pages with explicit PageBreak
  const docA = new Document({
    sections: [
      {
        children: [
          new Paragraph('Page 1 content'),
          new Paragraph({ children: [new PageBreak()] }),
          new Paragraph('Page 2 content'),
          new Paragraph({ children: [new PageBreak()] }),
          new Paragraph('Page 3 content'),
        ],
      },
    ],
  });
  fs.writeFileSync('scripts/doc_breaks.docx', await Packer.toBuffer(docA));

  // Doc B: 100 paragraphs without explicit PageBreak (continuous flow)
  const paragraphs = [];
  for (let i = 1; i <= 100; i++) {
    paragraphs.push(new Paragraph(`Paragraph ${i}: The quick brown fox jumps over the lazy dog. In Microsoft Word, continuous text flows across multiple pages according to page height, margins, line height, font metrics, and paragraph spacing rules.`));
  }
  const docB = new Document({
    sections: [
      {
        children: paragraphs,
      },
    ],
  });
  fs.writeFileSync('scripts/doc_continuous.docx', await Packer.toBuffer(docB));
  console.log('Created doc_breaks.docx and doc_continuous.docx');
}

makeMultiPageDocs();

