export interface PackageLicense {
  name: string;
  version: string;
  license: string;
  repository: string;
  publisher?: string;
  description: string;
}

export const OPEN_SOURCE_LICENSES: PackageLicense[] = [
  {
    name: 'pdf-lib',
    version: '1.17.1',
    license: 'MIT',
    repository: 'https://github.com/Hopding/pdf-lib',
    publisher: 'Andrew Dillon',
    description: 'Create and modify PDF documents in any JavaScript environment.',
  },
  {
    name: 'pdfjs-dist',
    version: '4.10.38',
    license: 'Apache-2.0',
    repository: 'https://github.com/mozilla/pdf.js',
    publisher: 'Mozilla Corporation',
    description: 'Mozilla’s PDF reader and rendering engine for WebAssembly and HTML5 Canvas.',
  },
  {
    name: '@pdf-lib/fontkit',
    version: '1.1.1',
    license: 'MIT',
    repository: 'https://github.com/Hopding/fontkit',
    publisher: 'Andrew Dillon',
    description: 'Advanced font engine for TrueType, OpenType, WOFF, and font subsetting.',
  },
  {
    name: 'pdfstudio (qpdf WASM)',
    version: '0.4.0',
    license: 'Apache-2.0',
    repository: 'https://github.com/pdfstudio/pdfstudio',
    description: 'WebAssembly port of QPDF for robust PDF encryption, linearization, and optimization.',
  },
  {
    name: '@pdfsmaller/pdf-encrypt',
    version: '1.2.0',
    license: 'MIT',
    repository: 'https://github.com/smither777/pdf-encrypt',
    publisher: 'PDFSmaller',
    description: 'Standard 128-bit and 256-bit AES PDF encryption and permission controls.',
  },
  {
    name: 'tesseract.js',
    version: '5.1.1',
    license: 'Apache-2.0',
    repository: 'https://github.com/naptha/tesseract.js',
    publisher: 'Jerome Wu',
    description: 'Pure JavaScript & WebAssembly OCR engine for in-browser character recognition.',
  },
  {
    name: 'xlsx (SheetJS)',
    version: '0.20.3',
    license: 'Apache-2.0',
    repository: 'https://git.sheetjs.com/SheetJS/sheetjs',
    publisher: 'SheetJS LLC',
    description: 'Spreadsheet data parsing, cell manipulation, and workbook rendering.',
  },
  {
    name: 'exceljs',
    version: '4.4.0',
    license: 'MIT',
    repository: 'https://github.com/exceljs/exceljs',
    publisher: 'Guyon Roche',
    description: 'Excel workbook reader, writer, and styling transformer.',
  },
  {
    name: 'docx',
    version: '9.1.1',
    license: 'MIT',
    repository: 'https://github.com/dolanmiu/docx',
    publisher: 'Dolan Miu',
    description: 'Declarative DOCX document generator with styles, tables, and typography.',
  },
  {
    name: 'docx-preview',
    version: '0.4.1',
    license: 'MIT',
    repository: 'https://github.com/VolodymyrBaydalka/docxjs',
    publisher: 'Volodymyr Baydalka',
    description: 'Client-side DOCX rendering into HTML canvas and SVG DOM.',
  },
  {
    name: 'jszip',
    version: '3.10.1',
    license: 'MIT',
    repository: 'https://github.com/Stuk/jszip',
    publisher: 'Stuart Knightley',
    description: 'Create, read, and edit .zip archives in JavaScript.',
  },
  {
    name: 'react',
    version: '18.3.1',
    license: 'MIT',
    repository: 'https://github.com/facebook/react',
    publisher: 'Meta Platforms, Inc.',
    description: 'The library for web and native user interfaces.',
  },
  {
    name: 'react-dom',
    version: '18.3.1',
    license: 'MIT',
    repository: 'https://github.com/facebook/react',
    publisher: 'Meta Platforms, Inc.',
    description: 'React package for working with the DOM.',
  },
  {
    name: 'react-router-dom',
    version: '6.28.1',
    license: 'MIT',
    repository: 'https://github.com/remix-run/react-router',
    publisher: 'Remix Software',
    description: 'Declarative routing for React applications.',
  },
  {
    name: 'lucide-react',
    version: '1.16.0',
    license: 'ISC',
    repository: 'https://github.com/lucide-icons/lucide',
    description: 'Beautiful & consistent icon toolkit made by the community.',
  },
];

