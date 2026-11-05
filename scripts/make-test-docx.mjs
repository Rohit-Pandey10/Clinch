import { Document, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, BorderStyle, Packer } from 'docx';
import fs from 'fs';

async function makeTestDoc() {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: 'Quarterly Project Summary',
            heading: HeadingLevel.HEADING_1,
          }),
          new Paragraph({
            children: [
              new TextRun('This is a test paragraph with '),
              new TextRun({ text: 'bold text', bold: true }),
              new TextRun(' and '),
              new TextRun({ text: 'italic text', italics: true }),
              new TextRun('. It verifies client-side docx rendering.'),
            ],
          }),
          new Table({
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    children: [new Paragraph('Header 1')],
                    shading: { fill: '16365C' },
                  }),
                  new TableCell({
                    children: [new Paragraph('Header 2')],
                    shading: { fill: '16365C' },
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph('Cell 1,1')] }),
                  new TableCell({ children: [new Paragraph('Cell 1,2')] }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync('scripts/test_sample.docx', buffer);
  console.log('Saved scripts/test_sample.docx, size:', buffer.length);
}

makeTestDoc();

