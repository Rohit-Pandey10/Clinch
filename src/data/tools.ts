import { ToolDefinition, ToolCategory } from '../types';

export interface ToolCategoryInfo {
  id: ToolCategory;
  label: string;
  description: string;
}

export const CATEGORIES: ToolCategoryInfo[] = [
  { id: 'organize', label: 'Organize', description: 'Merge, split, rotate, and arrange pages' },
  { id: 'convert', label: 'Convert', description: 'Convert PDF to and from office formats and images' },
  { id: 'edit', label: 'Edit', description: 'Watermark, add text, crop, and edit metadata' },
  { id: 'optimize', label: 'Optimize', description: 'Compress and downsample file size' },
  { id: 'advanced', label: 'Advanced', description: 'OCR, password protect, and unlock documents' },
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
    guidanceParagraph: 'Combines multiple PDF files into a single unified document with custom page ordering. Supports standard PDF files up to 200MB (recommended 50MB per file for best mobile browser performance). Form fields, bookmarks, and document outlines from input files may be unified or flattened, but selectable text and vector graphics are fully preserved.',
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
    guidanceParagraph: 'Extracts individual pages or custom page ranges into distinct standalone PDF documents. Supports standard PDF files up to 150MB. Interactive JavaScript scripts or dynamic forms embedded in parent pages may not carry over to split child files, while text fonts and embedded images are fully preserved.',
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
    guidanceParagraph: 'Rotates select or all pages clockwise by 90°, 180°, or 270° and updates page viewing orientation. Supports PDF files up to 150MB. Modifies viewport display geometry without re-encoding page content; original unrotated crop coordinates and non-standard print trim boxes may be normalized, while page text and vector graphics are fully preserved.',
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
    guidanceParagraph: 'Reorders, duplicates, or rotates individual pages visually via drag-and-drop. Supports standard PDF files up to 100MB and up to 250 pages in browser memory. Document outline trees and bookmarks might not automatically mirror custom page reordering, though all page visual elements and typography are preserved.',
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
    guidanceParagraph: 'Permanently deletes unwanted pages from a PDF document to create a lean new file. Supports PDF files up to 150MB. Discarded pages and their associated private metadata are permanently stripped and cannot be recovered, while retained page contents and fonts are preserved.',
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
    guidanceParagraph: 'Pulls specific pages or page intervals from an existing PDF into a new targeted document. Supports PDF files up to 150MB. Parent document level attachments and global outline bookmarks are not transferred, but extracted page text and embedded graphics are fully preserved.',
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
    guidanceParagraph: 'Stamps customizable page numbers (e.g. Page 1 of 10) across pages with configurable placement and format. Supports PDF files up to 150MB. Page typography and layout geometry are fully preserved; stamps are positioned using the page visible media box, though existing content directly underneath the numbering stamp area may be obscured if page margins are small.',
  },

  // Optimize
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    description: 'Reduce file size while maintaining readability using client-side image re-encoding.',
    shortSubtitle: 'Reduce file size up to 90%',
    path: '/compress-pdf',
    category: 'optimize',
    iconName: 'Minimize2',
    isPopular: true,
    status: 'ready',
    guidanceParagraph: 'Reduces file size using scan-aware raster downsampling or lossless image stream recompression. Supports PDF files up to 100MB. In raster mode, vector text and fonts are converted to optimized high-DPI images to achieve maximum compression; choose Keep text selectable mode so searchable typography is preserved.',
  },

  // Convert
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
    guidanceParagraph: 'Renders each PDF page into high-resolution JPG or PNG images with customizable scale and quality. Supports standard PDF files up to 100MB and up to 100 pages. Output is pure raster imagery, so selectable vector typography, searchable text strings, hyperlinks, and interactive form fields are not preserved.',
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
    guidanceParagraph: 'Packages multiple images (JPG, PNG, WebP, GIF) into a multi-page PDF with configurable margins and orientations. Supports image collections up to 100MB total. Original image resolution and aspect ratio are preserved; generates an image-backed PDF without an optical text layer, so text inside images is not searchable until processed with OCR.',
  },
  {
    id: 'pdf-to-word',
    name: 'PDF to Word',
    description: 'Client-side text and paragraph extraction into an editable DOCX Word document.',
    shortSubtitle: 'Convert PDF text into Word DOCX',
    path: '/pdf-to-word',
    category: 'convert',
    iconName: 'FileText',
    badge: 'Beta',
    status: 'beta',
    guidanceParagraph: 'Converts searchable PDF documents into editable Microsoft Word (.docx) files. Supports documents under 50MB. Text content and paragraph flow are preserved, but complex multi-column magazine layouts, non-standard embedded font glyphs, and decorative vector masks may be simplified or reflowed into standard Word paragraphs.',
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    description: 'Client-side typesetting of DOCX files into paginated, readable PDFs.',
    shortSubtitle: 'Convert Word DOCX documents to PDF',
    path: '/word-to-pdf',
    category: 'convert',
    iconName: 'FileType2',
    badge: 'Beta',
    status: 'beta',
    guidanceParagraph: 'Converts modern Microsoft Word (.docx) documents into viewable and printable PDF files. Supports .docx files up to 50MB. Document body text, tables, and standard headings are preserved; legacy binary .doc files (Word 97-2003) and dynamic Word macro scripts (.docm) are not supported; proprietary Word-specific drawing canvas smart art may render with simplified styling.',
  },
  {
    id: 'excel-to-pdf',
    name: 'Excel to PDF',
    description: 'Convert Excel spreadsheets (.xlsx, .xls) and CSV files into paginated PDF tables in your browser.',
    shortSubtitle: 'Convert spreadsheets to PDF tables',
    path: '/excel-to-pdf',
    category: 'convert',
    iconName: 'FileSpreadsheet',
    badge: 'Beta',
    status: 'beta',
    guidanceParagraph: 'Renders modern Microsoft Excel (.xlsx) spreadsheets and worksheets into printable PDF documents. Supports .xlsx files up to 50MB. Cell values, formula results, and tabular grids are preserved; legacy binary .xls formats and dynamic visual basic macros are not supported; complex 3D charts, external live data links, and pivot tables may render with simplified static styling.',
  },
  {
    id: 'powerpoint-to-pdf',
    name: 'PowerPoint to PDF',
    description: 'Convert PowerPoint presentations (.pptx) into paginated PDF slide decks in your browser.',
    shortSubtitle: 'Convert PPTX slide decks to PDF',
    path: '/powerpoint-to-pdf',
    category: 'convert',
    iconName: 'Presentation',
    badge: 'Beta',
    status: 'beta',
    guidanceParagraph: 'Converts PowerPoint presentations (.pptx) into clean PDF slideshow handouts. Supports .pptx files up to 50MB. Legacy binary .ppt files and dynamic presentation animations, slide transitions, audio, and embedded video clips are not preserved in the static PDF output.',
  },

  // Edit
  {
    id: 'watermark',
    name: 'Add Watermark',
    description: 'Apply custom text watermarks with opacity, rotation, and color controls.',
    shortSubtitle: 'Apply custom text stamps to pages',
    path: '/watermark',
    category: 'edit',
    iconName: 'Stamp',
    status: 'ready',
    guidanceParagraph: 'Overlays custom text watermarks across PDF pages with full control over angle, opacity, font size, and centering. Supports PDF files up to 150MB and Latin, Devanagari, Arabic, and CJK text. Overlays are drawn onto existing pages; existing vector artwork is preserved beneath the watermark layer.',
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
    guidanceParagraph: 'Inserts custom typography, annotations, or labels onto existing PDF pages. Supports PDF files up to 150MB and multilingual Unicode text. Existing background vector artwork and text are fully preserved beneath your annotations; underlying font program files are subsetted, but existing text underneath your insertion is not replaced or reflowed.',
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
    guidanceParagraph: 'Trims page margins or adjusts visible viewing boundaries across PDF pages. Supports PDF files up to 150MB. Modifies the PDF CropBox boundary without destroying underlying vector content outside the box; page typography and elements inside the crop box are preserved.',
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
    guidanceParagraph: 'Views and edits PDF document metadata including Title, Author, Subject, Keywords, Creator, and Producer tags. Supports standard PDF files up to 150MB. Updates standard document catalog metadata; all page text and graphics are preserved, though proprietary custom third-party XMP schemas may be stripped or normalized.',
  },

  // Advanced
  {
    id: 'ocr-pdf',
    name: 'OCR Scanned PDF',
    description: 'Extract searchable text from scanned PDFs in-browser via Tesseract neural net.',
    shortSubtitle: 'Extract text from scanned documents',
    path: '/ocr-pdf',
    category: 'advanced',
    iconName: 'ScanText',
    badge: 'OCR',
    status: 'ready',
    guidanceParagraph: 'Extracts searchable machine-readable text from scanned PDFs and images using in-browser neural network OCR. Supports PDF files up to 50MB and up to 30 pages at a time. Generates plain text transcripts and recognized page text; original visual styling is not preserved in the plain text output.',
  },
  {
    id: 'unlock-pdf',
    name: 'Unlock PDF',
    description: 'Decrypt and remove password restrictions while preserving original text and vectors.',
    shortSubtitle: 'Remove password and permissions',
    path: '/unlock-pdf',
    category: 'advanced',
    iconName: 'Unlock',
    status: 'ready',
    guidanceParagraph: 'Removes password protection and usage restrictions from encrypted PDF documents when you provide the valid password. Supports standard PDF files up to 150MB. Original page vectors and fonts are fully preserved; proprietary enterprise DRM protections (e.g. Adobe LiveCycle Policy Server) are not supported.',
  },
  {
    id: 'protect-pdf',
    name: 'Protect PDF',
    description: 'Encrypt any PDF with industry-standard AES-256 password protection entirely in your browser.',
    shortSubtitle: 'Encrypt document with AES-256',
    path: '/protect-pdf',
    category: 'advanced',
    iconName: 'Lock',
    status: 'ready',
    guidanceParagraph: 'Encrypts PDF documents with 128-bit or 256-bit AES encryption and user/owner passwords. Supports standard PDF files up to 150MB. Document vector graphics and typography are preserved, though existing digital signatures may be invalidated when encryption envelopes are applied, and passwords cannot be recovered if forgotten.',
  },
];
