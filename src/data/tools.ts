import type { ToolDefinition, ToolCategory, ToolSEOInfo } from '../types';

export interface ToolCategoryInfo {
  id: ToolCategory;
  label: string;
  description: string;
}

export const CATEGORIES: ToolCategoryInfo[] = [
  { id: 'organize', label: 'Organize', description: 'Merge, split, rotate, and arrange pages' },
  { id: 'convert', label: 'Convert', description: 'Convert PDF to and from office formats and images' },
  { id: 'edit', label: 'Edit & annotate', description: 'Watermark, add text, crop, and edit metadata' },
  { id: 'optimize-secure', label: 'Optimize & protect', description: 'Compress, OCR, password protect, and unlock documents' },
  { id: 'images', label: 'Images', description: 'Resize, compress, convert, crop, and edit JPG, PNG & WebP' },
];

export function getToolsByCategory(category: ToolCategory): ToolDefinition[] {
  return TOOLS.filter(t => t.category === category);
}

export function getToolByPath(path: string): ToolDefinition | undefined {
  return TOOLS.find(t => t.path === path);
}

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find(t => t.id === id);
}

export function getPopularTools(): ToolDefinition[] {
  return TOOLS.filter(t => t.isPopular);
}

export function getToolSEO(path: string): ToolSEOInfo | undefined {
  const tool = getToolByPath(path);
  return tool?.seo;
}

export const TOOLS: ToolDefinition[] = [
  // Organize
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    description: 'Combine multiple PDF files into a single unified document in any order.',
    shortSubtitle: 'Combine multiple files into one',
    path: '/merge-pdf',
    category: 'organize',
    iconName: 'Combine',
    isPopular: true,
    status: 'ready',
    guidanceParagraph: 'Combines multiple PDF files into a single unified document with custom page ordering. Supports standard PDF files up to 1 GB total using local browser memory. Form fields, bookmarks, and document outlines from input files may be unified or flattened, but selectable text and vector graphics are fully preserved.',
    seo: {
      title: 'Merge PDF Files Online Free & Private — Clinch',
      description: 'Merge PDF files offline into one document in your exact order without uploading to a server. Fast, free, and private client-side PDF binder tool.',
      keywords: [
        'merge pdf',
        'combine pdf files',
        'join pdf',
        'merge pdf online free',
        'combine pdf offline',
        'private pdf merger',
        'merge pdf without uploading',
        'free pdf binder'
      ],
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
          answer: 'Yes. Clinch uses lossless PDF stream concatenation without rasterization, keeping all text, vectors, and font layers intact.'
        },
        {
          question: 'Are my confidential documents secure?',
          answer: 'Yes. Zero data leaves your computer. Your PDFs are read and merged strictly in browser memory.'
        }
      ]
    }
  },
  {
    id: 'split-pdf',
    name: 'Split PDF',
    description: 'Separate individual pages or extract custom page ranges into new PDFs.',
    shortSubtitle: 'Extract pages into separate PDFs',
    path: '/split-pdf',
    category: 'organize',
    iconName: 'Scissors',
    isPopular: true,
    status: 'ready',
    guidanceParagraph: 'Extracts individual pages or custom page ranges into distinct standalone PDF documents. Supports standard PDF files up to 500 MB. Interactive JavaScript scripts or dynamic forms embedded in parent pages may not carry over to split child files, while text fonts and embedded images are fully preserved.',
    seo: {
      title: 'Split PDF Pages Online Free (No Upload) — Clinch',
      description: 'Split PDF pages into separate documents or extract page ranges offline in your browser. Free, private, and fast with zero file uploads to the cloud.',
      keywords: [
        'split pdf',
        'separate pdf pages',
        'extract pdf pages',
        'divide pdf',
        'split pdf online free',
        'cut pdf pages',
        'offline pdf splitter'
      ],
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
    }
  },
  {
    id: 'rotate-pdf',
    name: 'Rotate PDF',
    description: 'Rotate individual pages or all pages 90°, 180°, or 270° clockwise.',
    shortSubtitle: 'Rotate pages 90°, 180° or 270°',
    path: '/rotate-pdf',
    category: 'organize',
    iconName: 'RotateCw',
    status: 'ready',
    guidanceParagraph: 'Rotates select or all pages clockwise by 90°, 180°, or 270° and updates page viewing orientation. Supports PDF files up to 500 MB. Modifies viewport display geometry without re-encoding page content; original unrotated crop coordinates and non-standard print trim boxes may be normalized, while page text and vector graphics are fully preserved.',
    seo: {
      title: 'Rotate PDF Pages Permanently Online — Clinch',
      description: 'Rotate PDF pages 90, 180, or 270 degrees clockwise and save permanently offline. Free in-browser rotation with zero cloud uploads and full privacy.',
      keywords: [
        'rotate pdf',
        'turn pdf pages',
        'rotate pdf permanently',
        'fix sideways pdf',
        'rotate pdf offline free',
        'change pdf orientation'
      ],
      howToTitle: 'How to Rotate PDF Pages Permanently',
      howToSteps: [
        { name: 'Add Document', text: 'Drop your PDF into the rotation editor.' },
        { name: 'Choose Angles', text: 'Rotate individual pages or click Rotate All to adjust the entire file by 90°, 180°, or 270°.' },
        { name: 'Save Changes', text: 'Download your permanently oriented PDF file.' }
      ],
      faqs: [
        {
          question: 'Does rotating re-compress the images in my PDF?',
          answer: 'No. Rotating modifies only internal page view geometry (/Rotate dict flag), leaving original image streams completely untouched.'
        }
      ]
    }
  },
  {
    id: 'organize-pdf',
    name: 'Organize PDF',
    description: 'Drag and drop to reorder, delete, rotate, or duplicate pages visually.',
    shortSubtitle: 'Reorder, delete and arrange pages',
    path: '/organize-pdf',
    category: 'organize',
    iconName: 'LayoutGrid',
    isPopular: true,
    status: 'ready',
    guidanceParagraph: 'Reorders, duplicates, or rotates individual pages visually via drag-and-drop. Supports standard PDF files up to 500 MB and up to 1,000 pages in browser memory. Document outline trees and bookmarks might not automatically mirror custom page reordering, though all page visual elements and typography are preserved.',
    seo: {
      title: 'Organize & Rearrange PDF Pages Free — Clinch',
      description: 'Reorder, duplicate, rotate, and delete PDF pages visually with drag-and-drop. Free and private in-browser page organizer with zero file uploads.',
      keywords: [
        'organize pdf',
        'reorder pdf pages',
        'rearrange pdf pages',
        'delete and sort pdf',
        'manage pdf pages',
        'duplicate pdf page'
      ],
      howToTitle: 'How to Reorder and Organize PDF Pages',
      howToSteps: [
        { name: 'Load PDF', text: 'Select a PDF document to view visual page thumbnails in the grid.' },
        { name: 'Drag & Modify', text: 'Drag pages into new positions, duplicate key pages, or remove unwanted sheets.' },
        { name: 'Export New PDF', text: 'Download your newly arranged PDF document.' }
      ],
      faqs: [
        {
          question: 'Can I duplicate pages within the same PDF?',
          answer: 'Yes! Click the duplicate action on any thumbnail to clone that page inside the document.'
        }
      ]
    }
  },
  {
    id: 'delete-pages',
    name: 'Delete Pages',
    description: 'Select unwanted pages from your document and generate a trimmed PDF.',
    shortSubtitle: 'Remove unwanted pages easily',
    path: '/delete-pages',
    category: 'organize',
    iconName: 'Trash2',
    status: 'ready',
    guidanceParagraph: 'Permanently deletes unwanted pages from a PDF document to create a lean new file. Supports PDF files up to 500 MB. Discarded pages and their associated private metadata are permanently stripped and cannot be recovered, while retained page contents and fonts are preserved.',
    seo: {
      title: 'Delete Pages from PDF Online Free — Clinch',
      description: 'Delete unwanted pages from PDF files and save a clean document locally. Fast, free in-browser page remover with zero server uploads and full privacy.',
      keywords: [
        'delete pdf pages',
        'remove pages from pdf',
        'cut pages from pdf',
        'strip pages pdf',
        'delete pages online free',
        'trim pdf'
      ],
      howToTitle: 'How to Remove Unwanted Pages from a PDF',
      howToSteps: [
        { name: 'Select File', text: 'Drop your PDF to preview every page.' },
        { name: 'Mark for Deletion', text: 'Click thumbnails or enter specific page numbers to remove.' },
        { name: 'Download Trimmed PDF', text: 'Generate and download your clean PDF with unwanted pages stripped.' }
      ],
      faqs: [
        {
          question: 'Are deleted pages recoverable from the resulting file?',
          answer: 'No. Clinch builds a fresh document catalog containing only your retained pages, completely discarding deleted assets.'
        }
      ]
    }
  },
  {
    id: 'extract-pages',
    name: 'Extract Pages',
    description: 'Extract specific page numbers or ranges into separate PDF documents.',
    shortSubtitle: 'Extract page ranges to a new file',
    path: '/extract-pages',
    category: 'organize',
    iconName: 'FileSymlink',
    status: 'ready',
    guidanceParagraph: 'Pulls specific pages or page intervals from an existing PDF into a new targeted document. Supports PDF files up to 500 MB. Parent document level attachments and global outline bookmarks are not transferred, but extracted page text and embedded graphics are fully preserved.',
    seo: {
      title: 'Extract Pages from PDF Online Free — Clinch',
      description: 'Extract specific PDF pages or page ranges into a new document offline. 100% free and private in-browser tool with zero file uploads to any server.',
      keywords: [
        'extract pdf pages',
        'save pages from pdf',
        'pull pages out of pdf',
        'export specific pdf pages',
        'extract page range',
        'split selected pages'
      ],
      howToTitle: 'How to Extract Specific Pages from a PDF',
      howToSteps: [
        { name: 'Choose Document', text: 'Select the source PDF you want to extract from.' },
        { name: 'Enter Range', text: 'Type page numbers or comma-separated ranges (e.g. 2, 4-6).' },
        { name: 'Extract & Download', text: 'Save your extracted pages as a new focused PDF.' }
      ],
      faqs: [
        {
          question: 'Can I extract pages into multiple separate PDFs at once?',
          answer: 'Yes, you can choose to bundle extracted pages into one file or separate documents.'
        }
      ]
    }
  },
  {
    id: 'add-page-numbers',
    name: 'Add Page Numbers',
    description: 'Insert customizable page numbers, header/footer positioning, and formats.',
    shortSubtitle: 'Insert customized page numbering',
    path: '/add-page-numbers',
    category: 'organize',
    iconName: 'Hash',
    status: 'ready',
    guidanceParagraph: 'Stamps customizable page numbers (e.g. Page 1 of 10) across pages with configurable placement and format. Supports PDF files up to 500 MB. Page typography and layout geometry are fully preserved; stamps are positioned using the page visible media box, though existing content directly underneath the numbering stamp area may be obscured if page margins are small.',
    seo: {
      title: 'Add Page Numbers to PDF Online Free — Clinch',
      description: 'Add customizable page numbers, header stamps, or footer counters to PDF documents offline. Free, private in-browser tool with zero server uploads.',
      keywords: [
        'add page numbers to pdf',
        'number pdf pages',
        'pdf page counter',
        'stamp page numbers pdf',
        'bates numbering pdf',
        'header footer pdf'
      ],
      howToTitle: 'How to Number Pages in a PDF Document',
      howToSteps: [
        { name: 'Open Document', text: 'Load your PDF file into the page numbering tool.' },
        { name: 'Configure Numbering', text: 'Choose position (top/bottom, left/center/right), format (e.g. Page X of Y), font size, and starting number.' },
        { name: 'Apply & Save', text: 'Stamp your numbers and download the updated PDF document.' }
      ],
      faqs: [
        {
          question: 'Can I exclude the first page or cover page?',
          answer: 'Yes, you can configure the starting page offset and choose whether to display numbering on the title page.'
        }
      ]
    }
  },

  // Convert
  {
    id: 'pdf-to-word',
    name: 'PDF to Word',
    description: 'Client-side text and paragraph extraction into an editable DOCX Word document.',
    shortSubtitle: 'Convert PDF text into Word DOCX',
    path: '/pdf-to-word',
    category: 'convert',
    iconName: 'FileEdit',
    status: 'ready',
    guidanceParagraph: 'Converts searchable PDF documents into editable Microsoft Word (.docx) files. Supports documents up to 500 MB. Text content and paragraph flow are preserved, while complex magazine layouts or decorative vector masks may reflow into standard Word paragraphs.',
    seo: {
      title: 'Convert PDF to Word DOCX Free (Offline) — Clinch',
      description: 'Convert PDF documents to editable Microsoft Word DOCX files offline in your browser. Reconstruct headings, tables, and text with zero file uploads.',
      keywords: [
        'pdf to word',
        'convert pdf to docx',
        'pdf to editable doc',
        'pdf to word converter free',
        'export pdf to word offline',
        'turn pdf into word'
      ],
      howToTitle: 'How to Convert PDF to Editable Word DOCX',
      howToSteps: [
        { name: 'Select PDF', text: 'Drag your PDF file into the browser window.' },
        { name: 'Parse & Reconstruct', text: 'Our client-side engine reconstructs paragraphs, headings, and tables.' },
        { name: 'Download DOCX', text: 'Save your editable Word document directly to your device.' }
      ],
      faqs: [
        {
          question: 'Does this converter preserve formatting and tables?',
          answer: 'Standard paragraphs, headings, tabular data, and lists are cleanly mapped into native OpenXML Word structures.'
        },
        {
          question: 'Does Clinch upload my PDF during Word conversion?',
          answer: 'Never. Document parsing and DOCX synthesis execute entirely in your local browser JavaScript.'
        }
      ]
    }
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    description: 'Client-side typesetting of DOCX files into paginated, readable PDFs.',
    shortSubtitle: 'Convert Word DOCX documents to PDF',
    path: '/word-to-pdf',
    category: 'convert',
    iconName: 'FileType2',
    status: 'ready',
    guidanceParagraph: 'Converts modern Microsoft Word (.docx) documents into viewable and printable PDF files. Supports .docx files up to 250 MB. Document body text, tables, and standard headings are preserved; legacy binary .doc files (Word 97-2003) and dynamic Word macro scripts (.docm) are not supported; proprietary Word-specific drawing canvas smart art may render with simplified styling.',
    seo: {
      title: 'Convert Word DOCX to PDF Online Free — Clinch',
      description: 'Convert modern Word DOCX files to clean PDF documents directly on your device. Fast, private in-browser converter with zero server uploads or fees.',
      keywords: [
        'word to pdf',
        'docx to pdf',
        'convert docx to pdf',
        'save word as pdf',
        'word to pdf free offline',
        'print word to pdf'
      ],
      howToTitle: 'How to Convert Word Documents to PDF',
      howToSteps: [
        { name: 'Drop DOCX File', text: 'Select your modern .docx document.' },
        { name: 'Layout Preview', text: 'Review client-side rendered document pages and formatting.' },
        { name: 'Download PDF', text: 'Export a sharp, paginated PDF document with embedded fonts.' }
      ],
      faqs: [
        {
          question: 'Can I convert older .doc files?',
          answer: 'Clinch converts modern .docx files. For older .doc files, open them in Word or Google Docs and save as .docx first.'
        }
      ]
    }
  },
  {
    id: 'pdf-to-jpg',
    name: 'PDF to JPG',
    description: 'Convert every PDF page into high-resolution JPG or PNG images or download as ZIP.',
    shortSubtitle: 'Export PDF pages as JPG images',
    path: '/pdf-to-jpg',
    category: 'convert',
    iconName: 'FileImage',
    isPopular: true,
    status: 'ready',
    guidanceParagraph: 'Renders each PDF page into high-resolution JPG or PNG images with customizable scale and quality. Supports standard PDF files up to 500 MB and up to 500 pages. Output is pure raster imagery, so selectable vector typography, searchable text strings, hyperlinks, and interactive form fields are not preserved.',
    seo: {
      title: 'Convert PDF to JPG Images Online Free — Clinch',
      description: 'Convert PDF pages to high-resolution JPG images directly in your browser. Fast, free, and completely private with zero file uploads or server limits.',
      keywords: [
        'pdf to jpg',
        'convert pdf to image',
        'pdf to jpeg',
        'extract images from pdf',
        'pdf to picture',
        'save pdf as jpg',
        'high resolution pdf to jpg'
      ],
      howToTitle: 'How to Convert PDF Pages to JPG or PNG Images',
      howToSteps: [
        { name: 'Upload PDF', text: 'Drop your document into the converter workspace.' },
        { name: 'Select Image Format & DPI', text: 'Choose between JPG or PNG format and select resolution (150 or 300 DPI).' },
        { name: 'Export Images', text: 'Download converted pages individually or as a convenient ZIP archive.' }
      ],
      faqs: [
        {
          question: 'Can I convert multi-page PDFs to images?',
          answer: 'Yes. All pages are rendered at full fidelity and packaged into a ZIP archive for one-click download.'
        }
      ]
    }
  },
  {
    id: 'jpg-to-pdf',
    name: 'JPG to PDF',
    description: 'Convert JPG, PNG, and WebP images into a clean PDF with custom margins and sizing.',
    shortSubtitle: 'Convert images into a clean PDF',
    path: '/jpg-to-pdf',
    category: 'convert',
    iconName: 'Image',
    isPopular: true,
    status: 'ready',
    guidanceParagraph: 'Packages multiple images (JPG, PNG, WebP, GIF) into a multi-page PDF with configurable margins and orientations. Supports image collections up to 500 MB total. Original image resolution and aspect ratio are preserved; generates an image-backed PDF without an optical text layer, so text inside images is not searchable until processed with OCR.',
    seo: {
      title: 'Convert JPG Images to PDF Online Free — Clinch',
      description: 'Convert JPG and PNG images into a clean PDF document locally in your browser. Adjust orientation, margins, and order with zero server file uploads.',
      keywords: [
        'jpg to pdf',
        'images to pdf',
        'png to pdf',
        'convert photo to pdf',
        'picture to pdf',
        'make pdf from photos',
        'combine images to pdf'
      ],
      howToTitle: 'How to Convert JPG and PNG Images to PDF',
      howToSteps: [
        { name: 'Select Photos', text: 'Drag one or more JPG, PNG, or WebP images into the workspace.' },
        { name: 'Customize Layout', text: 'Set page size (A4, Letter, Auto), orientation, and margin spacing.' },
        { name: 'Compile PDF', text: 'Generate and download your combined PDF portfolio instantly.' }
      ],
      faqs: [
        {
          question: 'Will my original image quality be preserved?',
          answer: 'Yes! Clinch embeds images without lossy re-compression unless you choose to downsample them.'
        }
      ]
    }
  },
  {
    id: 'excel-to-pdf',
    name: 'Excel to PDF',
    description: 'Convert Excel spreadsheets (.xlsx, .xls) and CSV files into paginated PDF tables in your browser.',
    shortSubtitle: 'Convert spreadsheets to PDF tables',
    path: '/excel-to-pdf',
    category: 'convert',
    iconName: 'FileSpreadsheet',
    status: 'ready',
    guidanceParagraph: 'Renders Excel (.xlsx, .xls) and CSV spreadsheets into printable PDF tables. Supports files up to 250 MB. Cell values, formula results, and tabular grids are preserved; dynamic macros, live external links, and complex 3D charts render with simplified static styling.',
    seo: {
      title: 'Convert Excel Sheets to PDF Free — Clinch',
      description: 'Convert Excel XLSX spreadsheets to clean PDF tables directly in your browser. Format columns and layout offline with zero file uploads or data leaks.',
      keywords: [
        'excel to pdf',
        'xlsx to pdf',
        'convert spreadsheet to pdf',
        'save excel as pdf',
        'export sheet to pdf offline',
        'print excel to pdf'
      ],
      howToTitle: 'How to Convert Excel Spreadsheets to PDF',
      howToSteps: [
        { name: 'Drop Spreadsheet', text: 'Select your .xlsx or .csv workbook.' },
        { name: 'Select Sheets', text: 'Choose which worksheets to include and review table boundaries.' },
        { name: 'Export PDF Table', text: 'Download a clean, paginated PDF ready for printing and sharing.' }
      ],
      faqs: [
        {
          question: 'Are formulas calculated before exporting?',
          answer: 'Yes. Evaluated cell values are rendered cleanly into crisp vector table rows.'
        }
      ]
    }
  },
  {
    id: 'powerpoint-to-pdf',
    name: 'PowerPoint to PDF',
    description: 'Convert PowerPoint presentations (.pptx) into paginated PDF slide decks in your browser.',
    shortSubtitle: 'Convert PPTX slide decks to PDF',
    path: '/powerpoint-to-pdf',
    category: 'convert',
    iconName: 'Presentation',
    status: 'ready',
    guidanceParagraph: 'Converts PowerPoint presentations (.pptx) into clean PDF slideshow handouts. Supports .pptx files up to 500 MB. Legacy binary .ppt files and dynamic presentation animations, slide transitions, audio, and embedded video clips are not preserved in the static PDF output.',
    seo: {
      title: 'Convert PowerPoint PPTX to PDF Free — Clinch',
      description: 'Convert PowerPoint PPTX slide decks to PDF documents directly in your browser. Clean, private slide converter running locally with zero file uploads.',
      keywords: [
        'powerpoint to pdf',
        'pptx to pdf',
        'convert slides to pdf',
        'save pptx as pdf',
        'presentation to pdf offline',
        'export powerpoint to pdf'
      ],
      howToTitle: 'How to Convert PowerPoint Slides to PDF',
      howToSteps: [
        { name: 'Add Presentation', text: 'Drop your .pptx slide deck into the converter.' },
        { name: 'Preview Slides', text: 'Review slide order, typography, and visual assets.' },
        { name: 'Save as PDF', text: 'Export high-resolution slide deck handouts instantly.' }
      ],
      faqs: [
        {
          question: 'Are speaker notes included?',
          answer: 'The primary slide content is converted into full-bleed PDF presentation pages.'
        }
      ]
    }
  },

  {
    id: 'mac-files',
    name: 'Mac Files',
    description: 'Convert HEIC, HEIF, TIFF, Pages, Numbers, Keynote, and ICNS files into JPG, PNG, WebP, PDF, or ICO.',
    shortSubtitle: 'HEIC, Pages, Keynote, Numbers, TIFF, ICNS',
    path: '/mac-files',
    category: 'convert',
    iconName: 'FileSymlink',
    status: 'ready',
    guidanceParagraph: 'Converts Apple/Mac file formats locally in your browser. HEIC/HEIF and multi-page TIFF decode directly on-device, .icns extracts all embedded icon sizes, and Pages/Numbers/Keynote export their embedded QuickLook PDF preview when present.',
    seo: {
      title: 'Convert Mac Files (HEIC, Pages, Numbers, Keynote, TIFF, ICNS) — Clinch',
      description: 'Convert HEIC to JPG/PNG/PDF, TIFF to JPG/PDF, Apple Pages/Numbers/Keynote to PDF, and macOS ICNS to PNG/ICO locally in your browser.',
      keywords: ['heic to jpg', 'heic to png', 'heic to pdf', 'pages to pdf', 'keynote to pdf', 'numbers to pdf', 'tiff to jpg', 'icns to png', 'mac file converter'],
      howToTitle: 'How to Convert Mac Files to Standard Formats',
      howToSteps: [
        { name: 'Select Files', text: 'Drop HEIC, HEIF, TIFF, Pages, Numbers, Keynote, or ICNS files.' },
        { name: 'Pick Output Format', text: 'Choose JPG, PNG, WebP, PDF, or ICO.' },
        { name: 'Convert & Download', text: 'Download converted files individually or as a ZIP archive.' }
      ],
      faqs: [
        { question: 'Why did my Pages, Numbers, or Keynote file say no preview was found?', answer: 'Older or stripped iWork files may not include an embedded QuickLook preview. Open the file in Pages/Numbers/Keynote and choose File → Export To → PDF.' },
        { question: 'Does HEIC conversion work in Chrome and Firefox?', answer: 'Yes. Clinch uses native decoding on Safari and automatically falls back to a bundled local libheif decoder on other browsers.' }
      ]
    }
  },
  {
    id: 'video-converter',
    name: 'Video Converter',
    description: 'Convert, compress, trim, mute, or extract audio from MP4, MOV, WebM, MKV, AVI, and GIF in your browser.',
    shortSubtitle: 'MP4, MOV, WebM, MKV, GIF & MP3',
    path: '/video-converter',
    category: 'convert',
    iconName: 'Film',
    status: 'ready',
    guidanceParagraph: 'Transcodes video and extracts audio locally using single-threaded FFmpeg WASM. Supports MP4, MOV, WebM, MKV, AVI, M4V, WMV, FLV, and animated GIF exports, plus MP3/M4A/WAV audio extraction. Best for clips under 500 MB (32-bit WebAssembly memory limit).',
    seo: {
      title: 'Video Converter Online Free (MP4, MOV, WebM, GIF, MP3) — Clinch',
      description: 'Convert MOV to MP4, compress video, make animated GIFs, or extract MP3 audio locally in your browser with zero uploads.',
      keywords: ['video converter', 'mov to mp4', 'mp4 to gif', 'mp4 to mp3', 'compress video', 'webm converter', 'offline video converter'],
      howToTitle: 'How to Convert Videos Offline',
      howToSteps: [
        { name: 'Select Video', text: 'Drop an MP4, MOV, WebM, MKV, or AVI file.' },
        { name: 'Choose Format & Settings', text: 'Pick MP4, WebM, MOV, MKV, GIF, MP3, M4A, or WAV and adjust quality, resolution, or trim.' },
        { name: 'Convert & Download', text: 'FFmpeg runs locally in your browser and lets you preview and save immediately.' }
      ],
      faqs: [
        { question: 'Is my video uploaded to any server?', answer: 'No. FFmpeg runs locally inside your browser tab with zero server uploads.' },
        { question: 'Why does the first conversion take a moment to start?', answer: 'The first run downloads the local ~31 MB FFmpeg engine once and caches it in your browser.' }
      ]
    }
  },
  // Edit
  {
    id: 'edit-pdf',
    name: 'PDF Editor',
    description: 'Full in-browser PDF workspace: edit text, highlight, draw, shapes, whiteout, sign, insert images, sticky notes, stamps, crop, and manage pages.',
    shortSubtitle: 'Edit text, annotate, sign, crop & manage pages',
    path: '/edit-pdf',
    category: 'edit',
    iconName: 'FilePenLine',
    status: 'ready',
    guidanceParagraph: 'Full local-first PDF editing workspace built on pdf-lib and PDF.js. Edit existing text lines, add text, highlight, draw freehand, insert shapes/images/signatures/stamps/sticky notes, whiteout areas, crop visually, and reorder, rotate, duplicate, insert, or delete pages with Undo/Redo. Supports PDF files up to 500 MB.',
    seo: {
      title: 'Free In-Browser PDF Editor — Annotate, Sign, Crop & Edit PDF',
      description: 'Edit PDFs locally like a desktop app: edit text, highlight, draw, whiteout, sign, insert images, add sticky notes, crop, and reorder/delete pages with zero uploads.',
      keywords: [
        'pdf editor',
        'edit pdf online free',
        'in-browser pdf editor',
        'free adobe acrobat alternative',
        'annotate pdf',
        'sign pdf online free',
        'highlight pdf',
        'whiteout pdf',
                'draw on pdf',
        'insert image into pdf',
        'sticky notes pdf',
        'crop pdf visually',
        'private pdf editor'
      ],
      howToTitle: 'How to Edit a PDF in Clinch Workspace',
      howToSteps: [
        { name: 'Open or Create PDF', text: 'Drop any PDF up to 500 MB or click Start with a blank PDF.' },
        { name: 'Edit, Annotate & Organize', text: 'Use the toolbar to edit text, highlight, draw, whiteout, sign, insert images/shapes/notes, crop margins, or reorder/rotate/delete pages.' },
        { name: 'Export PDF', text: 'Click Export PDF to write your changes locally into a downloadable PDF with zero server uploads.' }
      ],
      faqs: [
        {
          question: 'Can I edit existing text inside a PDF?',
          answer: 'Select Edit PDF Text (E) and click a detected line to place editable text over it. The original text remains in the file. Whiteout also covers content visually and does not securely remove it.'
        },
        {
          question: 'Are edits saved privately?',
          answer: 'Yes. Every edit, signature, annotation, crop, and page change happens entirely in browser memory with zero cloud uploads.'
        }
      ]
    }
  },
  {
    id: 'watermark',
    name: 'Add Watermark',
    description: 'Apply custom text watermarks with opacity, rotation, and color controls.',
    shortSubtitle: 'Apply custom text stamps to pages',
    path: '/watermark',
    category: 'edit',
    iconName: 'Stamp',
    status: 'ready',
    guidanceParagraph: 'Overlays custom text watermarks across PDF pages with full control over angle, opacity, font size, and centering. Supports PDF files up to 500 MB and Latin, Devanagari, Arabic, and CJK text. Overlays are drawn onto existing pages; existing vector artwork is preserved beneath the watermark layer.',
    seo: {
      title: 'Add Watermark to PDF Online Free — Clinch',
      description: 'Add text or image watermarks across PDF pages with custom opacity and rotation. Fast, free in-browser watermark tool with zero cloud file uploads.',
      keywords: [
        'add watermark to pdf',
        'watermark pdf online',
        'stamp confidential pdf',
        'draft watermark pdf',
        'protect pdf watermark',
        'custom pdf stamp'
      ],
      howToTitle: 'How to Add a Watermark to PDF Pages',
      howToSteps: [
        { name: 'Load PDF', text: 'Drop your document into the watermark workspace.' },
        { name: 'Customize Stamp', text: 'Type your watermark (e.g. "CONFIDENTIAL" or "DRAFT"), set angle, font size, and opacity.' },
        { name: 'Stamp & Save', text: 'Apply the watermark across all pages and download.' }
      ],
      faqs: [
        {
          question: 'Can I adjust watermark transparency?',
          answer: 'Yes! Use the opacity slider to set subtle background watermarks or bold visible stamps.'
        }
      ]
    }
  },
  {
    id: 'add-text',
    name: 'Add Text',
    description: 'Stamp custom text labels, notes, or coordinates onto any page.',
    shortSubtitle: 'Stamp custom text onto documents',
    path: '/add-text',
    category: 'edit',
    iconName: 'Type',
    status: 'ready',
    guidanceParagraph: 'Inserts custom typography, annotations, or labels onto existing PDF pages. Supports PDF files up to 500 MB and multilingual Unicode text. Existing background vector artwork and text are fully preserved beneath your annotations; underlying font program files are subsetted, but existing text underneath your insertion is not replaced or reflowed.',
    seo: {
      title: 'Add Text and Annotations to PDF Free — Clinch',
      description: 'Add text, annotations, signatures, and dates anywhere on your PDF document offline. Free, private in-browser PDF writer with zero server file uploads.',
      keywords: [
        'add text to pdf',
        'write on pdf',
        'type on pdf online',
        'fill pdf form',
        'annotate pdf offline free',
        'insert text into pdf'
      ],
      howToTitle: 'How to Add Text Annotations to a PDF',
      howToSteps: [
        { name: 'Open PDF', text: 'Select the PDF file you wish to annotate.' },
        { name: 'Click to Place Text', text: 'Click anywhere on a page to insert custom text, change font size, and choose color.' },
        { name: 'Save Annotated PDF', text: 'Download your updated document with crisp embedded text.' }
      ],
      faqs: [
        {
          question: 'Can I type in multiple languages or Unicode?',
          answer: 'Yes. Clinch supports standard Latin, accented European, Cyrillic, Greek, and Unicode scripts.'
        }
      ]
    }
  },
  {
    id: 'crop-pdf',
    name: 'Crop PDF',
    description: 'Trim page margins and viewports to focus on essential document content.',
    shortSubtitle: 'Trim page viewports and margins',
    path: '/crop-pdf',
    category: 'edit',
    iconName: 'Crop',
    status: 'ready',
    guidanceParagraph: 'Trims page margins or adjusts visible viewing boundaries across PDF pages. Supports PDF files up to 500 MB. Modifies the PDF CropBox boundary without destroying underlying vector content outside the box; page typography and elements inside the crop box are preserved.',
    seo: {
      title: 'Crop PDF Margins & Pages Online Free — Clinch',
      description: 'Crop PDF margins and trim unwanted borders visually in your browser. Fast, private client-side document cropping tool with zero cloud file uploads.',
      keywords: [
        'crop pdf',
        'trim pdf margins',
        'remove white borders pdf',
        'cut pdf margins',
        'crop pdf pages online',
        'resize pdf page margins'
      ],
      howToTitle: 'How to Crop PDF Margins and Viewports',
      howToSteps: [
        { name: 'Upload Document', text: 'Open the PDF you want to trim.' },
        { name: 'Adjust Crop Box', text: 'Drag the visual crop handles on the preview to trim white margins or header/footer areas.' },
        { name: 'Apply & Export', text: 'Crop selected pages or all pages and download.' }
      ],
      faqs: [
        {
          question: 'Does cropping permanently remove underlying vector art?',
          answer: 'Cropping adjusts the official PDF /CropBox viewport, hiding unwanted margin space cleanly.'
        }
      ]
    }
  },
  {
    id: 'metadata',
    name: 'PDF Metadata',
    description: 'Inspect and edit document properties: Title, Author, Subject, and Keywords.',
    shortSubtitle: 'Inspect and update PDF properties',
    path: '/metadata',
    category: 'edit',
    iconName: 'Info',
    status: 'ready',
    guidanceParagraph: 'Views and edits PDF document metadata including Title, Author, Subject, Keywords, Creator, and Producer tags. Supports standard PDF files up to 500 MB. Updates standard document catalog metadata; all page text and graphics are preserved, though proprietary custom third-party XMP schemas may be stripped or normalized.',
    seo: {
      title: 'Edit PDF Metadata & Document Info — Clinch',
      description: 'View, edit, and strip PDF metadata including title, author, subject, and keywords offline. Clean PDF document properties with zero server uploads.',
      keywords: [
        'edit pdf metadata',
        'view pdf properties',
        'change pdf author',
        'strip pdf metadata',
        'edit pdf title and tags',
        'clean pdf metadata'
      ],
      howToTitle: 'How to View and Edit PDF Document Metadata',
      howToSteps: [
        { name: 'Load File', text: 'Open your PDF to inspect its current metadata properties.' },
        { name: 'Update Fields', text: 'Modify Title, Author, Subject, and Keywords, or click Clear All to remove private tracking tags.' },
        { name: 'Save Clean PDF', text: 'Download your updated PDF with sanitized properties.' }
      ],
      faqs: [
        {
          question: 'Can I remove author information to protect my privacy?',
          answer: 'Yes! You can clear all identifying metadata fields before sending documents to external parties.'
        }
      ]
    }
  },

  // Optimize & Secure
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    description: 'Reduce file size while maintaining readability using client-side image re-encoding.',
    shortSubtitle: 'Reduce file size up to 90%',
    path: '/compress-pdf',
    category: 'optimize-secure',
    iconName: 'Minimize2',
    isPopular: true,
    status: 'ready',
    guidanceParagraph: 'Reduces file size using scan-aware raster downsampling or lossless image stream recompression. Supports PDF files up to 500 MB. In raster mode, vector text and fonts are converted to optimized high-DPI images to achieve maximum compression; choose Keep text selectable mode so searchable typography is preserved.',
    seo: {
      title: 'Compress PDF Online Free (No Upload) — Clinch',
      description: 'Compress PDF under 200 KB or reduce document file size offline without uploading files. Fast, private in-browser compression with zero server storage.',
      keywords: [
        'compress pdf',
        'reduce pdf size',
        'compress pdf under 200 kb',
        'shrink pdf',
        'compress pdf online free',
        'pdf compressor without losing quality',
        'client side pdf compress',
        'offline pdf compressor',
        'compress scanned pdf'
      ],
      howToTitle: 'How to Compress a PDF Online Free without Uploading',
      howToSteps: [
        { name: 'Select PDF Document', text: 'Drop your PDF file into Clinch. The file is loaded securely in your browser\'s private memory.' },
        { name: 'Choose Quality Preset', text: 'Select your preferred compression level from Recommended, Strong, Light, or Maximum, or switch to "Keep text selectable" mode.' },
        { name: 'Compress & Download', text: 'Click Compress PDF to process on-device. Preview before/after quality and download your compressed file.' }
      ],
      faqs: [
        {
          question: 'Does Clinch upload my PDF to any server?',
          answer: 'No. Clinch is 100% client-side. All processing, recompression, and font handling occur in your browser\'s WebAssembly and canvas environment. Your files never leave your device.'
        },
        {
          question: 'Will compressing a PDF make text blurry?',
          answer: 'Clinch\'s default "Recommended" preset (150 DPI) ensures body text and scans remain sharp and fully readable. For documents with searchable text layers, "Keep text selectable" mode preserves vector typography.'
        },
        {
          question: 'What is the difference between Scan-aware and Keep text selectable mode?',
          answer: '"Keep text selectable" mode compresses embedded images while leaving all text and vector typography untouched. "Scan-aware" mode optimizes noisy scans with auto-levels and intelligent downsampling.'
        }
      ]
    }
  },
  {
    id: 'ocr-pdf',
    name: 'OCR Scanned PDF',
    description: 'Extract searchable text from scanned PDFs locally in your browser.',
    shortSubtitle: 'Extract text from scanned documents',
    path: '/ocr-pdf',
    category: 'optimize-secure',
    iconName: 'ScanText',
    status: 'ready',
    guidanceParagraph: 'Extracts searchable text from scanned PDFs and image documents locally in your browser. Supports PDF files up to 250 MB and up to 100 pages at a time. Generates plain text transcripts; original visual layout is not preserved in plain text output.',
    seo: {
      title: 'OCR PDF Extract Text Online Free — Clinch',
      description: 'Extract text from scanned PDFs locally using in-browser neural net OCR. Copy searchable text offline with zero server uploads and complete privacy.',
      keywords: [
        'ocr pdf',
        'scanned pdf to text',
        'extract text from scan',
        'optical character recognition pdf',
        'searchable pdf ocr',
        'copy text from scanned pdf'
      ],
      howToTitle: 'How to OCR Scanned PDFs and Extract Text',
      howToSteps: [
        { name: 'Load Scanned Document', text: 'Select a scanned paper PDF or image document.' },
        { name: 'Run Neural OCR', text: 'Tesseract OCR runs in a background Web Worker directly on your CPU.' },
        { name: 'Copy or Download Text', text: 'Copy recognized text directly or download as a text file.' }
      ],
      faqs: [
        {
          question: 'Is OCR processing done on remote servers?',
          answer: 'No! The Tesseract optical character recognition model runs locally in your web browser via WebAssembly.'
        }
      ]
    }
  },
  {
    id: 'protect-pdf',
    name: 'Protect PDF',
    description: 'Encrypt any PDF with industry-standard AES-256 password protection entirely in your browser.',
    shortSubtitle: 'Encrypt document with AES-256',
    path: '/protect-pdf',
    category: 'optimize-secure',
    iconName: 'Lock',
    status: 'ready',
    guidanceParagraph: 'Encrypts PDF documents with 128-bit or 256-bit AES encryption and user/owner passwords. Supports standard PDF files up to 500 MB. Document vector graphics and typography are preserved, though existing digital signatures may be invalidated when encryption envelopes are applied, and passwords cannot be recovered if forgotten.',
    seo: {
      title: 'Password Protect PDF with AES-256 — Clinch',
      description: 'Protect PDF documents with strong AES-256 password encryption in your browser. Set user and permissions passwords offline with zero server uploads.',
      keywords: [
        'protect pdf',
        'password protect pdf',
        'encrypt pdf aes 256',
        'secure pdf offline',
        'set pdf password free',
        'lock pdf file'
      ],
      howToTitle: 'How to Encrypt and Password Protect a PDF',
      howToSteps: [
        { name: 'Choose Document', text: 'Select the PDF you need to safeguard.' },
        { name: 'Set Passwords', text: 'Enter an open password and optional owner/permissions restrictions (AES-256 bit encryption).' },
        { name: 'Download Encrypted File', text: 'Save your cryptographically protected PDF document.' }
      ],
      faqs: [
        {
          question: 'What encryption standard does Clinch use?',
          answer: 'Clinch uses standard 256-bit AES encryption processed locally in your browser.'
        }
      ]
    }
  },
  {
    id: 'unlock-pdf',
    name: 'Unlock PDF',
    description: 'Decrypt and remove password restrictions while preserving original text and vectors.',
    shortSubtitle: 'Remove password and permissions',
    path: '/unlock-pdf',
    category: 'optimize-secure',
    iconName: 'Unlock',
    status: 'ready',
    guidanceParagraph: 'Removes password protection and usage restrictions from encrypted PDF documents when you provide the valid password. Supports standard PDF files up to 500 MB. Original page vectors and fonts are fully preserved; proprietary enterprise DRM protections (e.g. Adobe LiveCycle Policy Server) are not supported.',
    seo: {
      title: 'Unlock Password-Protected PDF Locally — Clinch',
      description: 'Unlock password-protected PDF locally in your browser memory. Remove owner passwords and restrictions offline with zero file uploads to any server.',
      keywords: [
        'unlock pdf',
        'remove pdf password',
        'decrypt pdf offline',
        'unlock protected pdf',
        'remove permissions password pdf',
        'decrypt pdf online free'
      ],
      howToTitle: 'How to Unlock Password-Protected PDFs Locally',
      howToSteps: [
        { name: 'Select Locked PDF', text: 'Open your password-protected document.' },
        { name: 'Enter Known Password', text: 'Type the valid user or owner password.' },
        { name: 'Decrypt & Save', text: 'Save an unrestricted PDF with passwords permanently removed.' }
      ],
      faqs: [
        {
          question: 'Can Clinch brute-force passwords without knowing them?',
          answer: 'No. You must supply the valid password. Clinch decrypts the file in local memory so you never send confidential passwords to external servers.'
        }
      ]
    }
  },

  // Images
  {
    id: 'resize-image',
    name: 'Resize Image',
    description: 'Resize JPG, JPEG, PNG, and WebP images by exact pixels, percentage, or social/print presets.',
    shortSubtitle: 'Change dimensions, scale or fit presets',
    path: '/resize-image',
    category: 'images',
    iconName: 'Maximize2',
    status: 'ready',
    guidanceParagraph: 'Resizes single or batched JPG, JPEG, PNG, WebP, BMP, and GIF images strictly inside browser Canvas memory. Supports locking aspect ratio, avoiding accidental enlargement, and one-click presets for HD, 4K, social posts, and web thumbnails. All EXIF and GPS metadata are stripped automatically on export.',
    seo: {
      title: 'Resize Image Online Free (JPG, PNG, WebP) — Clinch',
      description: 'Resize JPG, JPEG, PNG, and WebP images by exact pixels or percentage directly in your browser. Batch resize with ZIP download and zero uploads.',
      keywords: ['resize image', 'image resizer', 'resize jpg', 'resize png', 'resize webp', 'batch resize images', 'private image resizer'],
      howToTitle: 'How to Resize Images Offline',
      howToSteps: [
        { name: 'Drop Images', text: 'Select one or multiple JPG, PNG, or WebP files.' },
        { name: 'Set Target Size', text: 'Enter exact width and height, pick a percentage scale, or choose a preset.' },
        { name: 'Download', text: 'Export a single resized file or download the whole batch as a ZIP archive.' }
      ],
      faqs: [
        { question: 'Are my photos uploaded anywhere?', answer: 'No. All resizing and re-encoding run locally in your browser canvas memory with zero network uploads.' },
        { question: 'Can I resize multiple images at once?', answer: 'Yes. Drop a batch of images to apply identical dimensions or scale and download all results as a single ZIP.' }
      ]
    }
  },
  {
    id: 'compress-image',
    name: 'Compress Image',
    description: 'Reduce JPG, PNG, and WebP file sizes using quality control or a target KB budget.',
    shortSubtitle: 'Shrink photos to target KB or quality',
    path: '/compress-image',
    category: 'images',
    iconName: 'ImageDown',
    status: 'ready',
    guidanceParagraph: 'Compresses JPG, JPEG, PNG, and WebP photos using adjustable quality sliders or automatic target-size binary search (e.g. under 100 KB or 200 KB). Re-encoding via browser canvas automatically strips embedded EXIF, camera, and GPS location metadata for extra privacy.',
    seo: {
      title: 'Compress Image Online Free (Target KB, No Upload) — Clinch',
      description: 'Compress JPG, PNG, and WebP images under 100 KB or 200 KB in your browser. Strip EXIF metadata and batch export with zero server uploads.',
      keywords: ['compress image', 'compress jpg', 'compress png', 'reduce image size kb', 'image compressor offline', 'strip exif metadata'],
      howToTitle: 'How to Compress Images to a Target Size',
      howToSteps: [
        { name: 'Add Photos', text: 'Drop one or more JPG, PNG, or WebP images.' },
        { name: 'Pick Quality or Target KB', text: 'Drag the quality slider or enable target size (e.g. 200 KB).' },
        { name: 'Compare & Save', text: 'Inspect the live before/after file size and download immediately.' }
      ],
      faqs: [
        { question: 'Why doesn’t PNG shrink as much with the quality slider?', answer: 'PNG is lossless. To shrink PNG photos dramatically, switch the output format to WebP or JPG inside the studio.' },
        { question: 'Does compression remove GPS location metadata?', answer: 'Yes. Re-encoding through the HTML5 canvas strips EXIF, camera model, and GPS tags automatically.' }
      ]
    }
  },
  {
    id: 'convert-image',
    name: 'Convert Image',
    description: 'Convert between JPG, PNG, WebP, AVIF, BMP, ICO, SVG, and GIF formats with background fill and favicon size controls.',
    shortSubtitle: 'Convert JPG, PNG, WebP, AVIF, BMP & ICO',
    path: '/convert-image',
    category: 'images',
    iconName: 'ArrowLeftRight',
    status: 'ready',
    guidanceParagraph: 'Converts single or batched images between JPEG (.jpg), PNG (.png), and WebP (.webp) inside browser memory. When converting transparent PNG or WebP images to JPEG, choose a clean background fill color (white, black, archival paper, or custom hex).',
    seo: {
      title: 'Convert Image Format Free (JPG, PNG, WebP) — Clinch',
      description: 'Convert PNG to JPG, JPG to WebP, or WebP to PNG offline in your browser. Control transparency background fills and export batches as ZIP.',
      keywords: ['convert image', 'png to jpg', 'jpg to png', 'jpg to webp', 'webp to png', 'batch image converter'],
      howToTitle: 'How to Convert Image Formats Locally',
      howToSteps: [
        { name: 'Choose Images', text: 'Drop JPG, PNG, WebP, BMP, or GIF files into the studio.' },
        { name: 'Select Output Format', text: 'Pick JPG, PNG, or WebP and optionally set a background fill for JPG exports.' },
        { name: 'Export', text: 'Download converted files individually or together in a ZIP.' }
      ],
      faqs: [
        { question: 'What happens to transparent areas when converting PNG to JPG?', answer: 'JPEG does not support transparency, so Clinch fills transparent pixels with your chosen background color (white by default).' }
      ]
    }
  },
  {
    id: 'edit-image',
    name: 'Edit & Crop Image',
    description: 'Crop by ratio, auto-trim borders, rotate, flip, adjust tone, and stamp watermarks.',
    shortSubtitle: 'Crop, rotate, flip, filters & watermark',
    path: '/edit-image',
    category: 'images',
    iconName: 'SlidersHorizontal',
    status: 'ready',
    guidanceParagraph: 'Provides non-destructive client-side cropping (aspect ratio presets, edge trim, and auto-crop), 90° rotations, horizontal/vertical flips, brightness/contrast/saturation/blur/grayscale/sepia adjustments, and customizable text watermarks. Export cleanly in JPG, PNG, or WebP.',
    seo: {
      title: 'Edit, Crop & Watermark Images Free — Clinch',
      description: 'Crop, rotate, flip, adjust color, and add watermarks to JPG, PNG, and WebP images right in your browser. Zero uploads and instant export.',
      keywords: ['edit image', 'crop image', 'rotate image', 'flip image', 'watermark image', 'grayscale image', 'auto trim border'],
      howToTitle: 'How to Edit and Crop Images in Your Browser',
      howToSteps: [
        { name: 'Load Image', text: 'Drop one or more photos into the editor.' },
        { name: 'Transform & Style', text: 'Crop, rotate, flip, tune brightness/contrast, or stamp a text watermark.' },
        { name: 'Export', text: 'Toggle Before/After preview and download as JPG, PNG, or WebP.' }
      ],
      faqs: [
        { question: 'Are edits destructive to my original file?', answer: 'No. Your original file is never overwritten—Clinch renders a fresh output copy for download.' }
      ]
    }
  },
];
