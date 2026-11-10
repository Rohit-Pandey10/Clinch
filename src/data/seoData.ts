export interface SEOHowToStep {
  name: string;
  text: string;
}

export interface SEOFAQ {
  question: string;
  answer: string;
}

export interface RouteSEOInfo {
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  category: 'Organize' | 'Convert' | 'Edit' | 'Optimize' | 'Advanced' | 'General';
  howToTitle?: string;
  howToSteps?: SEOHowToStep[];
  faqs?: SEOFAQ[];
}

export const SITE_URL = 'https://paper-toolkit.vercel.app';
export const SITE_NAME = 'PaperForge';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export const SEO_DATA: Record<string, RouteSEOInfo> = {
  '/': {
    title: 'PaperForge — 100% Client-Side PDF Toolkit',
    description: 'Merge, split, compress, organize, convert, and protect PDF files directly in your web browser. Zero server uploads, private and local processing.',
    keywords: [
      'pdf tools',
      'free pdf editor',
      'compress pdf',
      'merge pdf',
      'split pdf',
      'convert pdf to word',
      'client-side pdf',
      'private pdf tools',
      'offline pdf',
      'pdf to jpg',
      'jpg to pdf',
      'protect pdf',
      'ocr pdf online',
      'excel to pdf',
      'powerpoint to pdf',
      'zero server uploads',
      'zero server upload pdf'
    ],
    canonical: `${SITE_URL}/`,
    category: 'General',
    howToTitle: 'How to Use PaperForge Private PDF Tools',
    howToSteps: [
      { name: 'Choose a PDF Tool', text: 'Select any tool from Organize, Convert, Edit, Optimize, or Advanced categories.' },
      { name: 'Drop Your Document', text: 'Select or drop your PDF or document file directly into the tool window.' },
      { name: 'Process Locally & Download', text: 'Your file is modified in browser memory with zero cloud uploads. Download your finished document instantly.' }
    ],
    faqs: [
      {
        question: 'Are my files uploaded to any cloud server?',
        answer: 'Never. PaperForge is built with client-side WebAssembly, PDF.js, and browser APIs. All file processing happens entirely inside your local device RAM.'
      },
      {
        question: 'Is PaperForge completely free to use?',
        answer: 'Yes, 100% free with no subscriptions, no account creation, no watermarks, and no artificial daily limits.'
      },
      {
        question: 'Can PaperForge work without internet?',
        answer: 'Yes! PaperForge registers a Service Worker and functions as a Progressive Web App (PWA). Once loaded, core PDF manipulation tools work completely offline.'
      }
    ]
  },

  '/merge-pdf': {
    title: 'Merge PDF — PaperForge',
    description: 'Combine multiple PDF files into a single unified document in any order directly in your browser. 100% private, zero server uploads.',
    keywords: [
      'merge pdf',
      'combine pdf files',
      'join pdf',
      'merge pdf online free',
      'combine pdf offline',
      'private pdf merger',
      'merge pdf without uploading'
    ],
    canonical: `${SITE_URL}/merge-pdf`,
    category: 'Organize',
    howToTitle: 'How to Merge PDF Files Together',
    howToSteps: [
      { name: 'Add PDF Files', text: 'Select or drag two or more PDF files into the tool dropzone.' },
      { name: 'Arrange Order', text: 'Drag and reorder document cards into your preferred sequence.' },
      { name: 'Combine & Save', text: 'Click Merge PDF Files to combine streams into a single clean PDF file and download.' }
    ],
    faqs: [
      {
        question: 'How many PDF files can I merge at once?',
        answer: 'You can merge dozens of PDF files simultaneously. Processing is limited only by your device memory.'
      },
      {
        question: 'Does merging preserve original page quality and vector text?',
        answer: 'Yes. PaperForge uses lossless PDF stream concatenation without rasterization, keeping all text, vectors, and font layers intact.'
      },
      {
        question: 'Are my confidential documents secure?',
        answer: 'Yes. Zero data leaves your computer. Your PDFs are read and merged strictly in browser memory.'
      }
    ]
  },

  '/split-pdf': {
    title: 'Split PDF — PaperForge',
    description: 'Separate individual pages or extract custom page ranges into new PDFs locally. Fast, private, and secure in-browser splitting.',
    keywords: [
      'split pdf',
      'separate pdf pages',
      'extract pdf pages',
      'divide pdf',
      'split pdf online free',
      'cut pdf pages',
      'offline pdf splitter'
    ],
    canonical: `${SITE_URL}/split-pdf`,
    category: 'Organize',
    howToTitle: 'How to Split a PDF into Separate Files',
    howToSteps: [
      { name: 'Select PDF', text: 'Drop the PDF document you wish to divide into the workspace.' },
      { name: 'Specify Page Ranges', text: 'Enter specific page ranges (e.g. 1-3, 5, 8-10) or choose to extract every page as an individual file.' },
      { name: 'Extract & Download', text: 'Click Split PDF to generate your separate files instantly.' }
    ],
    faqs: [
      {
        question: 'Can I extract non-consecutive pages?',
        answer: 'Yes. You can specify custom commas and hyphens like "1-4, 7, 10-12" to extract exactly what you need.'
      },
      {
        question: 'Are split pages re-encoded?',
        answer: 'No. Splitting uses lossless page tree referencing, preserving native quality and metadata.'
      }
    ]
  },

  '/compress-pdf': {
    title: 'Compress PDF — PaperForge',
    description: 'Reduce PDF file size while maintaining readability using client-side image re-encoding or stream optimization. 100% on your device.',
    keywords: [
      'compress pdf',
      'reduce pdf size',
      'shrink pdf',
      'compress pdf online free',
      'pdf compressor without losing quality',
      'client side pdf compress',
      'offline pdf compressor',
      'compress scanned pdf',
      'safe pdf compression'
    ],
    canonical: `${SITE_URL}/compress-pdf`,
    category: 'Optimize',
    howToTitle: 'How to Compress a PDF Online Free without Uploading',
    howToSteps: [
      { name: 'Select PDF Document', text: 'Drop your PDF file into PaperForge. The file is loaded securely in your browser\'s private memory.' },
      { name: 'Choose Quality Preset', text: 'Select your preferred compression level from Recommended, Strong, Light, or Maximum, or switch to "Keep text selectable" mode.' },
      { name: 'Compress & Download', text: 'Click Compress PDF to process on-device. Preview before/after quality and download your compressed file.' }
    ],
    faqs: [
      {
        question: 'Does PaperForge upload my PDF to any server?',
        answer: 'No. PaperForge is 100% client-side. All processing, recompression, and font handling occur in your browser\'s WebAssembly and canvas environment. Your files never leave your device.'
      },
      {
        question: 'Will compressing a PDF make text blurry?',
        answer: 'PaperForge\'s default "Recommended" preset (150 DPI) ensures body text and scans remain sharp and fully readable. For documents with searchable text layers, "Keep text selectable" mode preserves vector typography.'
      },
      {
        question: 'What is the difference between Scan-aware and Keep text selectable mode?',
        answer: '"Keep text selectable" mode compresses embedded images while leaving all text and vector typography untouched. "Scan-aware" mode optimizes noisy scans with auto-levels and intelligent downsampling.'
      }
    ]
  },

  '/pdf-to-jpg': {
    title: 'PDF to JPG / PNG — PaperForge',
    description: 'Convert every PDF page into high-resolution JPG or PNG images and download individually or as a ZIP archive.',
    keywords: [
      'pdf to jpg',
      'pdf to png',
      'convert pdf to image',
      'export pdf pages as jpg',
      'pdf to image online free',
      'high resolution pdf to jpg'
    ],
    canonical: `${SITE_URL}/pdf-to-jpg`,
    category: 'Convert',
    howToTitle: 'How to Convert PDF Pages to JPG or PNG Images',
    howToSteps: [
      { name: 'Upload PDF', text: 'Drop your document into the converter workspace.' },
      { name: 'Select Image Format & DPI', text: 'Choose between JPG or PNG format and select resolution (150 or 300 DPI).' },
      { name: 'Export Images', text: 'Download converted pages individually or as a convenient ZIP archive.' }
    ],
    faqs: [
      {
        question: 'Can I convert multi-page PDFs to images?',
        answer: 'Yes. Every page is rendered to high-DPI canvas and exported, available as a single ZIP file.'
      },
      {
        question: 'What format should I choose: JPG or PNG?',
        answer: 'Choose JPG for scans and photo-heavy documents for smaller sizes. Choose PNG for diagrams, clean text, and transparent elements.'
      }
    ]
  },

  '/jpg-to-pdf': {
    title: 'JPG to PDF — PaperForge',
    description: 'Convert JPG, PNG, and WebP images into a clean PDF with custom margins and page sizing. Fast, private, in-browser conversion.',
    keywords: [
      'jpg to pdf',
      'png to pdf',
      'convert image to pdf',
      'images to pdf online',
      'photo to pdf converter free',
      'combine photos into pdf'
    ],
    canonical: `${SITE_URL}/jpg-to-pdf`,
    category: 'Convert',
    howToTitle: 'How to Convert Images to a PDF Document',
    howToSteps: [
      { name: 'Add Images', text: 'Select one or more JPG, PNG, or WebP images.' },
      { name: 'Adjust Orientation & Margins', text: 'Choose portrait or landscape orientation, fit-to-page or original dimensions, and margin sizes.' },
      { name: 'Generate PDF', text: 'Click Convert to PDF to package your images into a standard PDF document.' }
    ],
    faqs: [
      {
        question: 'Can I combine multiple pictures into one PDF?',
        answer: 'Yes! Add as many images as you like and reorder them by dragging before generating the PDF.'
      }
    ]
  },

  '/rotate-pdf': {
    title: 'Rotate PDF Pages — PaperForge',
    description: 'Rotate individual pages or all pages 90°, 180°, or 270° clockwise in your browser. Fast and permanent page orientation fix.',
    keywords: [
      'rotate pdf',
      'turn pdf pages',
      'rotate pdf 90 degrees',
      'flip pdf upside down',
      'fix upside down pdf',
      'rotate pdf online free'
    ],
    canonical: `${SITE_URL}/rotate-pdf`,
    category: 'Organize',
    howToTitle: 'How to Rotate PDF Pages Permanently',
    howToSteps: [
      { name: 'Load PDF', text: 'Drop your document into the rotation workspace.' },
      { name: 'Select & Rotate', text: 'Click the rotate button on individual pages or rotate all pages at once.' },
      { name: 'Save PDF', text: 'Download your permanently rotated PDF document.' }
    ],
    faqs: [
      {
        question: 'Is the rotation saved permanently?',
        answer: 'Yes. PaperForge updates the PDF Page dictionary Rotate attribute so all PDF readers display the orientation correctly.'
      }
    ]
  },

  '/organize-pdf': {
    title: 'Organize PDF Pages — PaperForge',
    description: 'Drag and drop to reorder, delete, rotate, or duplicate pages visually. Complete in-browser PDF page manager.',
    keywords: [
      'organize pdf',
      'reorder pdf pages',
      'rearrange pdf pages',
      'delete pdf pages',
      'duplicate pdf pages',
      'visual pdf page manager'
    ],
    canonical: `${SITE_URL}/organize-pdf`,
    category: 'Organize',
    howToTitle: 'How to Reorder and Organize PDF Pages',
    howToSteps: [
      { name: 'Load Document', text: 'Drop your PDF to view visual thumbnail cards of all pages.' },
      { name: 'Drag & Rearrange', text: 'Drag pages into new positions, duplicate key pages, or delete unneeded pages.' },
      { name: 'Save Layout', text: 'Click Save Organized PDF to download the restructured document.' }
    ],
    faqs: [
      {
        question: 'Does reorganizing pages modify the original file on my disk?',
        answer: 'No. PaperForge creates a new PDF document in memory and leaves your original file untouched.'
      }
    ]
  },

  '/delete-pages': {
    title: 'Delete Pages from PDF — PaperForge',
    description: 'Select unwanted pages from your document and generate a trimmed PDF. 100% private and in-browser.',
    keywords: [
      'delete pages from pdf',
      'remove pdf pages',
      'trim pdf',
      'cut pages out of pdf',
      'delete pdf page online'
    ],
    canonical: `${SITE_URL}/delete-pages`,
    category: 'Organize',
    howToTitle: 'How to Delete Unwanted Pages from a PDF',
    howToSteps: [
      { name: 'Open Document', text: 'Select your PDF file to preview page thumbnails.' },
      { name: 'Select Pages to Remove', text: 'Click on the pages you wish to delete.' },
      { name: 'Generate Trimmed PDF', text: 'Click Remove Selected Pages and download the updated PDF.' }
    ],
    faqs: [
      {
        question: 'Can I remove multiple pages at once?',
        answer: 'Yes, select as many pages as needed or specify page ranges to remove.'
      }
    ]
  },

  '/extract-pages': {
    title: 'Extract Pages from PDF — PaperForge',
    description: 'Extract specific page numbers or ranges into separate PDF documents. Client-side, fast, and secure.',
    keywords: [
      'extract pages from pdf',
      'save specific pdf pages',
      'pull pages out of pdf',
      'export pdf page range',
      'extract pdf pages free'
    ],
    canonical: `${SITE_URL}/extract-pages`,
    category: 'Organize',
    howToTitle: 'How to Extract Specific Pages from a PDF',
    howToSteps: [
      { name: 'Load PDF', text: 'Select your source PDF document.' },
      { name: 'Choose Pages', text: 'Enter page ranges like 1, 3-5, 8 to extract.' },
      { name: 'Download Extraction', text: 'Save your extracted pages as a new standalone PDF.' }
    ],
    faqs: [
      {
        question: 'Can I extract pages in a different order?',
        answer: 'Yes, entering "5, 2, 8" will extract pages in the exact sequence you specify.'
      }
    ]
  },

  '/add-page-numbers': {
    title: 'Add Page Numbers to PDF — PaperForge',
    description: 'Insert customizable page numbers, header/footer positioning, and formats. Fully in-browser typography stamping.',
    keywords: [
      'add page numbers to pdf',
      'paginate pdf',
      'insert page numbers',
      'number pdf pages online',
      'bates numbering pdf',
      'pdf footer page numbers'
    ],
    canonical: `${SITE_URL}/add-page-numbers`,
    category: 'Organize',
    howToTitle: 'How to Add Page Numbers to a PDF Document',
    howToSteps: [
      { name: 'Upload PDF', text: 'Drop your document into the tool workspace.' },
      { name: 'Configure Numbering', text: 'Choose position (top/bottom, left/center/right), format (e.g. Page 1 of 10), and starting number.' },
      { name: 'Apply & Save', text: 'Stamp the page numbers and download your numbered PDF.' }
    ],
    faqs: [
      {
        question: 'Can I skip numbering the cover page?',
        answer: 'Yes, you can configure numbering to begin on page 2 or any custom start page.'
      }
    ]
  },

  '/watermark': {
    title: 'Add Watermark to PDF — PaperForge',
    description: 'Apply custom text watermarks with opacity, rotation, and color controls. Client-side stamping protects your IP.',
    keywords: [
      'watermark pdf',
      'add watermark to pdf',
      'stamp pdf',
      'confidential watermark pdf',
      'draft watermark pdf',
      'free pdf watermark online'
    ],
    canonical: `${SITE_URL}/watermark`,
    category: 'Edit',
    howToTitle: 'How to Watermark a PDF Document',
    howToSteps: [
      { name: 'Select PDF', text: 'Drop the document you want to watermark.' },
      { name: 'Customize Text & Appearance', text: 'Enter your watermark text (e.g. CONFIDENTIAL), adjust rotation angle, opacity, and font size.' },
      { name: 'Stamp Watermark', text: 'Apply across all pages and download the watermarked PDF.' }
    ],
    faqs: [
      {
        question: 'Can the watermark be easily removed by viewers?',
        answer: 'PaperForge permanently embeds the watermark into the page content stream using standard PDF graphics operations.'
      }
    ]
  },

  '/pdf-to-word': {
    title: 'PDF to Word (DOCX) — PaperForge',
    description: 'Client-side text and paragraph extraction into an editable DOCX Word document. 100% private, zero server uploads.',
    keywords: [
      'pdf to word',
      'pdf to docx',
      'convert pdf to word online free',
      'editable word from pdf',
      'private pdf to word',
      'offline pdf to docx converter'
    ],
    canonical: `${SITE_URL}/pdf-to-word`,
    category: 'Convert',
    howToTitle: 'How to Convert a PDF into an Editable Word Document',
    howToSteps: [
      { name: 'Choose PDF', text: 'Drop your PDF document into the converter.' },
      { name: 'Reconstruct Content', text: 'PaperForge parses text runs, font styling, and line layout in client-side WebAssembly.' },
      { name: 'Download DOCX', text: 'Download your editable Microsoft Word (.docx) file directly.' }
    ],
    faqs: [
      {
        question: 'Does this converter upload my document to third-party APIs?',
        answer: 'No! Unlike typical online converters that send your files to cloud APIs, PaperForge runs 100% locally in your browser.'
      },
      {
        question: 'Can I edit the generated DOCX in Microsoft Word and Google Docs?',
        answer: 'Yes. The output is a standard Office Open XML (.docx) file compatible with Word, Google Docs, Pages, and LibreOffice.'
      }
    ]
  },

  '/word-to-pdf': {
    title: 'Word to PDF — PaperForge',
    description: 'Client-side typesetting of DOCX files into paginated, readable PDFs. Safe, fast, and confidential.',
    keywords: [
      'word to pdf',
      'docx to pdf',
      'convert word to pdf online',
      'free docx to pdf converter',
      'client side word to pdf'
    ],
    canonical: `${SITE_URL}/word-to-pdf`,
    category: 'Convert',
    howToTitle: 'How to Convert Word DOCX Files to PDF',
    howToSteps: [
      { name: 'Select Word Document', text: 'Drop your .docx file into the workspace.' },
      { name: 'Render Layout', text: 'PaperForge formats paragraphs, tables, and styles into clean PDF pages.' },
      { name: 'Download PDF', text: 'Save your newly created PDF document.' }
    ],
    faqs: [
      {
        question: 'Does Word to PDF support tables and lists?',
        answer: 'Yes, standard DOCX paragraph headings, bulleted lists, and basic tabular layouts are typeset directly.'
      }
    ]
  },

  '/excel-to-pdf': {
    title: 'Excel to PDF — PaperForge',
    description: 'Convert Excel spreadsheets (.xlsx, .xls) and CSV files into paginated PDF tables in your browser.',
    keywords: [
      'excel to pdf',
      'xlsx to pdf',
      'csv to pdf',
      'convert spreadsheet to pdf',
      'excel to pdf online free',
      'client side excel to pdf'
    ],
    canonical: `${SITE_URL}/excel-to-pdf`,
    category: 'Convert',
    howToTitle: 'How to Convert Excel Spreadsheets to PDF',
    howToSteps: [
      { name: 'Upload Spreadsheet', text: 'Drop an .xlsx, .xls, or .csv workbook.' },
      { name: 'Select Worksheets', text: 'Choose which sheets to include and adjust page orientation.' },
      { name: 'Export PDF Table', text: 'Download your paginated financial or data PDF table.' }
    ],
    faqs: [
      {
        question: 'Are wide spreadsheets truncated?',
        answer: 'PaperForge dynamically scales columns to fit standard page dimensions cleanly.'
      }
    ]
  },

  '/powerpoint-to-pdf': {
    title: 'PowerPoint to PDF — PaperForge',
    description: 'Convert PowerPoint presentations (.pptx) into paginated PDF slide decks in your browser.',
    keywords: [
      'powerpoint to pdf',
      'pptx to pdf',
      'convert slides to pdf',
      'presentation to pdf online',
      'ppt to pdf converter free'
    ],
    canonical: `${SITE_URL}/powerpoint-to-pdf`,
    category: 'Convert',
    howToTitle: 'How to Convert PowerPoint Presentations to PDF',
    howToSteps: [
      { name: 'Upload Presentation', text: 'Select your Microsoft PowerPoint (.pptx) file.' },
      { name: 'Typeset Slides', text: 'Slide text, shapes, and media layouts are formatted into individual PDF pages.' },
      { name: 'Save Slide Deck', text: 'Download your presentation PDF ready for distribution.' }
    ],
    faqs: [
      {
        question: 'What versions of PowerPoint are supported?',
        answer: 'Standard modern .pptx format presentations are supported client-side.'
      }
    ]
  },

  '/add-text': {
    title: 'Add Text to PDF — PaperForge',
    description: 'Stamp custom text labels, notes, or coordinates onto any page. Instant in-browser PDF annotation.',
    keywords: [
      'add text to pdf',
      'type on pdf',
      'fill pdf form',
      'annotate pdf',
      'stamp text on pdf',
      'write on pdf online'
    ],
    canonical: `${SITE_URL}/add-text`,
    category: 'Edit',
    howToTitle: 'How to Add Text Labels and Annotations to a PDF',
    howToSteps: [
      { name: 'Choose PDF', text: 'Load the document you want to type on.' },
      { name: 'Click to Add Text', text: 'Position your cursor, type your message, and select font size and color.' },
      { name: 'Save PDF', text: 'Download the annotated document.' }
    ],
    faqs: [
      {
        question: 'Can I choose different font sizes?',
        answer: 'Yes, customize font size, color, and precise position on any page.'
      }
    ]
  },

  '/crop-pdf': {
    title: 'Crop PDF — PaperForge',
    description: 'Trim page margins and viewports to focus on essential document content. Fast, lossless PDF cropping.',
    keywords: [
      'crop pdf',
      'trim pdf margins',
      'cut pdf borders',
      'resize pdf page margins',
      'crop pdf online free'
    ],
    canonical: `${SITE_URL}/crop-pdf`,
    category: 'Edit',
    howToTitle: 'How to Crop PDF Margins and Viewports',
    howToSteps: [
      { name: 'Open PDF', text: 'Drop your document into the crop tool.' },
      { name: 'Adjust Margins', text: 'Drag crop handles or enter numeric margin values in millimeters or points.' },
      { name: 'Apply Crop', text: 'Download the trimmed PDF document.' }
    ],
    faqs: [
      {
        question: 'Does cropping delete the underlying vector content?',
        answer: 'Cropping adjusts the PDF CropBox and MediaBox viewport bounds losslessly.'
      }
    ]
  },

  '/metadata': {
    title: 'PDF Metadata Editor — PaperForge',
    description: 'Inspect and edit document properties: Title, Author, Subject, and Keywords. Protect privacy before sharing.',
    keywords: [
      'edit pdf metadata',
      'pdf properties editor',
      'change pdf author',
      'remove pdf metadata',
      'clean pdf properties',
      'inspect pdf metadata'
    ],
    canonical: `${SITE_URL}/metadata`,
    category: 'Edit',
    howToTitle: 'How to Inspect and Edit PDF Metadata',
    howToSteps: [
      { name: 'Load File', text: 'Select your PDF to view Title, Author, Subject, Keywords, and Producer fields.' },
      { name: 'Edit or Scrub Fields', text: 'Update values or clear identifying author information.' },
      { name: 'Save Changes', text: 'Download the PDF with sanitized metadata.' }
    ],
    faqs: [
      {
        question: 'Why should I edit or remove PDF metadata?',
        answer: 'PDFs often contain author names, software versions, and internal file paths. Sanitizing metadata prevents accidental data leaks.'
      }
    ]
  },

  '/ocr-pdf': {
    title: 'OCR Scanned PDF — PaperForge',
    description: 'Extract searchable text from scanned PDFs in-browser via Tesseract neural net. 100% private OCR.',
    keywords: [
      'ocr pdf',
      'extract text from scanned pdf',
      'searchable pdf',
      'optical character recognition pdf',
      'ocr pdf online free',
      'private ocr in browser'
    ],
    canonical: `${SITE_URL}/ocr-pdf`,
    category: 'Advanced',
    howToTitle: 'How to OCR a Scanned PDF Document in Browser',
    howToSteps: [
      { name: 'Upload Scanned PDF', text: 'Drop your scanned document or image-based PDF.' },
      { name: 'Run Local OCR', text: 'Tesseract neural net parses text characters directly on your machine.' },
      { name: 'Copy or Download', text: 'Copy the extracted text or download a searchable text layer.' }
    ],
    faqs: [
      {
        question: 'Does OCR require uploading documents to a third party?',
        answer: 'No. PaperForge executes Tesseract.js inside a local Web Worker on your CPU with zero external API calls.'
      }
    ]
  },

  '/unlock-pdf': {
    title: 'Unlock PDF — PaperForge',
    description: 'Decrypt and remove password restrictions while preserving original text and vectors. Fast, client-side decryption.',
    keywords: [
      'unlock pdf',
      'remove pdf password',
      'decrypt pdf',
      'remove pdf restrictions',
      'unlock protected pdf online',
      'private pdf decrypter'
    ],
    canonical: `${SITE_URL}/unlock-pdf`,
    category: 'Advanced',
    howToTitle: 'How to Remove Password Protection from a PDF',
    howToSteps: [
      { name: 'Select Locked PDF', text: 'Drop your password-protected PDF file.' },
      { name: 'Enter Password', text: 'Type the valid password to unlock encryption keys.' },
      { name: 'Download Decrypted File', text: 'Save your unlocked PDF that opens freely without prompting.' }
    ],
    faqs: [
      {
        question: 'Can PaperForge brute-force crack unknown passwords?',
        answer: 'No. PaperForge requires the authorized password to cleanly decrypt AES or RC4 encryption streams.'
      }
    ]
  },

  '/protect-pdf': {
    title: 'Protect PDF (AES-256) — PaperForge',
    description: 'Encrypt any PDF with industry-standard AES-256 password protection entirely in your browser.',
    keywords: [
      'protect pdf',
      'encrypt pdf',
      'password protect pdf',
      'aes 256 pdf encryption',
      'secure pdf file',
      'lock pdf online free',
      'client side pdf encrypt'
    ],
    canonical: `${SITE_URL}/protect-pdf`,
    category: 'Advanced',
    howToTitle: 'How to Password Protect and Encrypt a PDF',
    howToSteps: [
      { name: 'Select PDF', text: 'Drop the document you want to secure.' },
      { name: 'Set Strong Password', text: 'Enter and confirm a secure password; configure printing and copying permissions.' },
      { name: 'Encrypt & Download', text: 'Apply AES-256 encryption in-browser and download your protected file.' }
    ],
    faqs: [
      {
        question: 'What encryption standard does PaperForge use?',
        answer: 'PaperForge uses military-grade AES-256 encryption compliant with ISO 32000-2 (PDF 2.0).'
      },
      {
        question: 'Is my password sent over the network?',
        answer: 'No. Neither your password nor your document ever leaves your browser memory. Verification tests confirm 0 network requests.'
      }
    ]
  },

  '/privacy': {
    title: 'Privacy & Architecture — PaperForge',
    description: 'Learn how PaperForge protects confidential documents with 100% in-browser processing and zero cloud uploads.',
    keywords: [
      'paperforge privacy',
      'client side pdf security',
      'zero server upload architecture',
      'in browser webassembly pdf',
      'confidential document processing'
    ],
    canonical: `${SITE_URL}/privacy`,
    category: 'General',
    howToTitle: 'PaperForge Privacy Architecture',
    howToSteps: [
      { name: 'Zero Server Uploads', text: 'All files are read via HTML5 File API directly into browser RAM.' },
      { name: 'Origin-Isolated WebAssembly', text: 'Calculations run in sandbox Web Workers without external socket access.' },
      { name: 'Immediate Memory Scrubbing', text: 'File buffers and canvases are discarded when you navigate or finish tasks.' }
    ],
    faqs: [
      {
        question: 'Do you track usage or document contents?',
        answer: 'Zero telemetry, zero analytics tracking document contents, and zero external trackers.'
      }
    ]
  },

  '/terms': {
    title: 'Terms of Service — PaperForge',
    description: 'Plain-English terms of service for PaperForge. 100% in-browser processing, you retain exclusive document ownership, free and open-source under MIT.',
    keywords: [
      'paperforge terms',
      'terms of service',
      'pdf tool terms',
      'mit license pdf',
      'client side terms'
    ],
    canonical: `${SITE_URL}/terms`,
    category: 'General',
  },

  '/licenses': {
    title: 'Open Source Licences — PaperForge',
    description: 'Third-party open-source software libraries, packages, and licenses powering PaperForge Studio client-side PDF engine.',
    keywords: [
      'paperforge licenses',
      'open source licenses',
      'pdf-lib license',
      'pdf.js license',
      'tesseract license'
    ],
    canonical: `${SITE_URL}/licenses`,
    category: 'General',
  }
};
