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
  },
];
