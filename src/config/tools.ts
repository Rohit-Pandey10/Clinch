/**
 * Single Tool Registry for Clinch (Desktop & Mobile)
 */

export type MobileCategory = 'organize' | 'convert' | 'optimize' | 'security';

export interface ToolItem {
  id: string;
  name: string;
  path: string;
  description: string;
  mobileSubtitle: string;
  category: MobileCategory;
  keywords: string[];
  materialIcon: string;
  tileColor: 'red' | 'blue' | 'green' | 'orange';
  isPopular?: boolean;
  isExperimental?: boolean;
}

export const TOOL_CATEGORIES: { id: MobileCategory; label: string }[] = [
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'security', label: 'Security' },
];

export const TOOLS_REGISTRY: ToolItem[] = [
  // Organize
  {
    id: 'merge-pdf',
    name: 'Merge',
    path: '/merge-pdf',
    description: 'Combine multiple PDFs into a single document in any order.',
    mobileSubtitle: 'Combine multiple PDFs',
    category: 'organize',
    keywords: ['merge', 'combine', 'join', 'bind', 'collate', 'union'],
    materialIcon: 'call_merge',
    tileColor: 'red',
    isPopular: true,
  },
  {
    id: 'split-pdf',
    name: 'Split',
    path: '/split-pdf',
    description: 'Extract or separate selected pages into new PDF files.',
    mobileSubtitle: 'Extract or split pages',
    category: 'organize',
    keywords: ['split', 'extract', 'separate', 'divide', 'cut', 'pages'],
    materialIcon: 'call_split',
    tileColor: 'red',
    isPopular: true,
  },
  {
    id: 'organize-pdf',
    name: 'Organize Pages',
    path: '/organize-pdf',
    description: 'Reorder, rotate, duplicate, or delete individual pages in a PDF.',
    mobileSubtitle: 'Reorder or delete pages',
    category: 'organize',
    keywords: ['organize', 'reorder', 'pages', 'arrange', 'move', 'sort'],
    materialIcon: 'view_agenda',
    tileColor: 'red',
    isPopular: false,
  },
  {
    id: 'rotate-pdf',
    name: 'Rotate',
    path: '/rotate-pdf',
    description: 'Fix sideways or upside-down PDF pages with 90° increments.',
    mobileSubtitle: 'Fix sideways pages',
    category: 'organize',
    keywords: ['rotate', 'turn', 'orientation', 'upside down', 'landscape', 'portrait'],
    materialIcon: 'rotate_right',
    tileColor: 'red',
    isPopular: true,
  },
  {
    id: 'delete-pages',
    name: 'Delete Pages',
    path: '/delete-pages',
    description: 'Remove unwanted pages from your PDF file cleanly.',
    mobileSubtitle: 'Remove unwanted pages',
    category: 'organize',
    keywords: ['delete', 'remove', 'trash', 'cut pages', 'drop pages'],
    materialIcon: 'delete',
    tileColor: 'red',
    isPopular: false,
  },
  {
    id: 'extract-pages',
    name: 'Extract Pages',
    path: '/extract-pages',
    description: 'Pull out chosen pages and save them as a new PDF.',
    mobileSubtitle: 'Save pages as separate file',
    category: 'organize',
    keywords: ['extract', 'pull', 'isolate', 'take pages', 'export pages'],
    materialIcon: 'filter_none',
    tileColor: 'red',
    isPopular: false,
  },
  {
    id: 'add-page-numbers',
    name: 'Page Numbers',
    path: '/add-page-numbers',
    description: 'Add header or footer page numbers to every page of your PDF.',
    mobileSubtitle: 'Stamp page numbers cleanly',
    category: 'organize',
    keywords: ['page numbers', 'paginate', 'numbering', 'footer', 'header', 'stamp'],
    materialIcon: 'format_list_numbered',
    tileColor: 'red',
    isPopular: false,
  },

  // Convert
  {
    id: 'pdf-to-jpg',
    name: 'PDF to JPG',
    path: '/pdf-to-jpg',
    description: 'Convert PDF pages into high-resolution JPG or PNG images.',
    mobileSubtitle: 'Save pages as images',
    category: 'convert',
    keywords: ['pdf to jpg', 'pdf to image', 'png', 'jpeg', 'export images', 'photos'],
    materialIcon: 'image',
    tileColor: 'blue',
    isPopular: true,
  },
  {
    id: 'jpg-to-pdf',
    name: 'JPG to PDF',
    path: '/jpg-to-pdf',
    description: 'Convert photos and images into a single clean PDF document.',
    mobileSubtitle: 'Turn photos into PDF',
    category: 'convert',
    keywords: ['jpg to pdf', 'image to pdf', 'photo to pdf', 'camera', 'scan', 'png to pdf'],
    materialIcon: 'picture_as_pdf',
    tileColor: 'blue',
    isPopular: true,
  },
  {
    id: 'pdf-to-word',
    name: 'PDF to Word',
    path: '/pdf-to-word',
    description: 'Convert PDF files into editable Microsoft Word (.docx) documents.',
    mobileSubtitle: 'Export to editable Word doc',
    category: 'convert',
    keywords: ['pdf to word', 'docx', 'doc', 'word', 'editable text'],
    materialIcon: 'description',
    tileColor: 'blue',
    isPopular: false,
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    path: '/word-to-pdf',
    description: 'Convert Word .docx documents into formatted PDF files.',
    mobileSubtitle: 'Convert .docx files',
    category: 'convert',
    keywords: ['word to pdf', 'docx to pdf', 'doc', 'convert word'],
    materialIcon: 'article',
    tileColor: 'blue',
    isPopular: true,
    isExperimental: true,
  },
  {
    id: 'excel-to-pdf',
    name: 'Excel to PDF',
    path: '/excel-to-pdf',
    description: 'Convert Excel spreadsheets (.xlsx, .csv) into paginated PDF tables.',
    mobileSubtitle: 'Spreadsheets to PDF tables',
    category: 'convert',
    keywords: ['excel to pdf', 'xlsx', 'csv', 'sheets', 'tables', 'spreadsheet'],
    materialIcon: 'table_chart',
    tileColor: 'blue',
    isPopular: false,
    isExperimental: true,
  },
  {
    id: 'powerpoint-to-pdf',
    name: 'PowerPoint to PDF',
    path: '/powerpoint-to-pdf',
    description: 'Convert PowerPoint slide presentations (.pptx) into PDF slide decks.',
    mobileSubtitle: 'Slide deck to PDF',
    category: 'convert',
    keywords: ['powerpoint to pdf', 'pptx', 'presentation', 'slides', 'ppt'],
    materialIcon: 'slideshow',
    tileColor: 'blue',
    isPopular: false,
    isExperimental: true,
  },

  // Optimize & Edit
  {
    id: 'compress-pdf',
    name: 'Compress',
    path: '/compress-pdf',
    description: 'Shrink PDF file size on-device without uploading to a server.',
    mobileSubtitle: 'Shrink PDF file size',
    category: 'optimize',
    keywords: ['compress', 'shrink', 'reduce', 'small size', 'lightweight', 'squeeze', 'mb to kb'],
    materialIcon: 'compress',
    tileColor: 'green',
    isPopular: true,
  },
  {
    id: 'ocr-pdf',
    name: 'OCR PDF',
    path: '/ocr-pdf',
    description: 'Recognize text in scanned documents locally using optical character recognition.',
    mobileSubtitle: 'Make scanned text selectable',
    category: 'optimize',
    keywords: ['ocr', 'text recognition', 'scanned', 'tesseract', 'searchable text'],
    materialIcon: 'document_scanner',
    tileColor: 'green',
    isPopular: false,
  },
  {
    id: 'crop-pdf',
    name: 'Crop PDF',
    path: '/crop-pdf',
    description: 'Trim page margins or custom crop areas across PDF pages.',
    mobileSubtitle: 'Trim unwanted outer margins',
    category: 'optimize',
    keywords: ['crop', 'trim', 'margins', 'cut margins', 'cut borders'],
    materialIcon: 'crop',
    tileColor: 'orange',
    isPopular: false,
  },
  {
    id: 'watermark',
    name: 'Watermark',
    path: '/watermark',
    description: 'Stamp custom confidential or copyright text watermarks on your PDF.',
    mobileSubtitle: 'Stamp text watermark',
    category: 'optimize',
    keywords: ['watermark', 'stamp', 'confidential', 'draft', 'text stamp'],
    materialIcon: 'branding_watermark',
    tileColor: 'orange',
    isPopular: false,
  },
  {
    id: 'add-text',
    name: 'Add Text',
    path: '/add-text',
    description: 'Add text annotations, names, or remarks onto your PDF pages.',
    mobileSubtitle: 'Type text directly on page',
    category: 'optimize',
    keywords: ['add text', 'type', 'write', 'annotate', 'signature'],
    materialIcon: 'title',
    tileColor: 'orange',
    isPopular: false,
  },
  {
    id: 'metadata',
    name: 'PDF Metadata',
    path: '/metadata',
    description: 'View and edit document properties: author, title, and keywords.',
    mobileSubtitle: 'View and edit file details',
    category: 'optimize',
    keywords: ['metadata', 'author', 'title', 'subject', 'properties', 'details'],
    materialIcon: 'info',
    tileColor: 'orange',
    isPopular: false,
  },

  // Security
  {
    id: 'protect-pdf',
    name: 'Protect',
    path: '/protect-pdf',
    description: 'Add military-grade AES-256 password encryption to your PDF document.',
    mobileSubtitle: 'Add a password lock',
    category: 'security',
    keywords: ['protect', 'password', 'encrypt', 'lock', 'secure', 'aes-256'],
    materialIcon: 'lock',
    tileColor: 'orange',
    isPopular: true,
  },
  {
    id: 'unlock-pdf',
    name: 'Unlock',
    path: '/unlock-pdf',
    description: 'Remove passwords and permissions security from authorized PDFs.',
    mobileSubtitle: 'Remove password protection',
    category: 'security',
    keywords: ['unlock', 'decrypt', 'remove password', 'open protected'],
    materialIcon: 'lock_open',
    tileColor: 'orange',
    isPopular: false,
  },
];

export function getToolByPath(path: string): ToolItem | undefined {
  return TOOLS_REGISTRY.find(t => t.path === path);
}

export function getToolById(id: string): ToolItem | undefined {
  return TOOLS_REGISTRY.find(t => t.id === id);
}

export function getToolsByCategory(category: MobileCategory): ToolItem[] {
  return TOOLS_REGISTRY.filter(t => t.category === category);
}

export function getPopularTools(): ToolItem[] {
  return TOOLS_REGISTRY.filter(t => t.isPopular);
}

export function searchTools(query: string): ToolItem[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];

  return TOOLS_REGISTRY.filter(tool => {
    if (tool.name.toLowerCase().includes(clean)) return true;
    if (tool.description.toLowerCase().includes(clean)) return true;
    if (tool.mobileSubtitle.toLowerCase().includes(clean)) return true;
    return tool.keywords.some(k => k.toLowerCase().includes(clean));
  });
}
