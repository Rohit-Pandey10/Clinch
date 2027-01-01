/**
 * Single Tool Registry & Icon Mapping for Clinch (Desktop & Mobile)
 * Icons use lucide-react with standard 1.75 stroke-width.
 */

import {
  Combine,
  Scissors,
  LayoutGrid,
  RotateCw,
  Trash2,
  FileSymlink,
  Hash,
  FileImage,
  Image,
  FileEdit,
  FileType2,
  FileSpreadsheet,
  Presentation,
  Minimize2,
  ScanText,
  Crop,
  Stamp,
  Type,
  Info,
  Lock,
  Unlock,
  FileText,
  Maximize2,
  ImageDown,
  ArrowLeftRight,
  SlidersHorizontal,
  Film,
  FilePenLine,
  LucideIcon,
} from 'lucide-react';

export type MobileCategory = 'organize' | 'convert' | 'optimize' | 'security' | 'images';

export interface ToolItem {
  id: string;
  name: string;
  path: string;
  description: string;
  mobileSubtitle: string;
  category: MobileCategory;
  keywords: string[];
  iconName: string;
  isPopular?: boolean;
  isExperimental?: boolean;
}

export const TOOL_CATEGORIES: { id: MobileCategory; label: string }[] = [
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'images', label: 'Images' },
  { id: 'optimize', label: 'Optimize & Secure' },
  { id: 'security', label: 'Security' },
];

export const TOOL_ICON_MAP: Record<string, LucideIcon> = {
  Combine,
  Scissors,
  LayoutGrid,
  RotateCw,
  Trash2,
  FileSymlink,
  Hash,
  FileImage,
  Image,
  FileEdit,
  FileType2,
  FileSpreadsheet,
  Presentation,
  Minimize2,
  ScanText,
  Crop,
  Stamp,
  Type,
  Info,
  Lock,
  Unlock,
  Maximize2,
  ImageDown,
  ArrowLeftRight,
  SlidersHorizontal,
  Film,
  FilePenLine,
};

export function getToolIcon(iconNameOrToolId: string): LucideIcon {
  if (TOOL_ICON_MAP[iconNameOrToolId]) {
    return TOOL_ICON_MAP[iconNameOrToolId];
  }
  const tool = TOOLS_REGISTRY.find(t => t.id === iconNameOrToolId || t.path === iconNameOrToolId);
  if (tool && TOOL_ICON_MAP[tool.iconName]) {
    return TOOL_ICON_MAP[tool.iconName];
  }
  return FileText;
}

export const TOOLS_REGISTRY: ToolItem[] = [
  // Organize
  {
    id: 'merge-pdf',
    name: 'Merge',
    path: '/merge-pdf',
    description: 'Combine multiple PDFs into a single document in any order.',
    mobileSubtitle: 'Combine multiple PDFs in order',
    category: 'organize',
    keywords: ['merge', 'combine', 'join', 'bind', 'collate', 'union'],
    iconName: 'Combine',
    isPopular: true,
  },
  {
    id: 'split-pdf',
    name: 'Split',
    path: '/split-pdf',
    description: 'Extract or separate selected pages into new PDF files.',
    mobileSubtitle: 'Separate one PDF into parts',
    category: 'organize',
    keywords: ['split', 'extract', 'separate', 'divide', 'cut', 'pages'],
    iconName: 'Scissors',
    isPopular: true,
  },
  {
    id: 'rotate-pdf',
    name: 'Rotate',
    path: '/rotate-pdf',
    description: 'Fix sideways or upside-down PDF pages with 90° increments.',
    mobileSubtitle: 'Fix sideways or upside-down pages',
    category: 'organize',
    keywords: ['rotate', 'turn', 'orientation', 'upside down', 'landscape', 'portrait'],
    iconName: 'RotateCw',
    isPopular: true,
  },
  {
    id: 'organize-pdf',
    name: 'Organize',
    path: '/organize-pdf',
    description: 'Reorder, rotate, duplicate, or delete individual pages in a PDF.',
    mobileSubtitle: 'Reorder pages by drag and drop',
    category: 'organize',
    keywords: ['organize', 'reorder', 'pages', 'arrange', 'move', 'sort'],
    iconName: 'LayoutGrid',
    isPopular: false,
  },
  {
    id: 'delete-pages',
    name: 'Delete Pages',
    path: '/delete-pages',
    description: 'Remove unwanted pages from your PDF file cleanly.',
    mobileSubtitle: 'Remove unwanted pages cleanly',
    category: 'organize',
    keywords: ['delete', 'remove', 'trash', 'cut pages', 'drop pages'],
    iconName: 'Trash2',
    isPopular: false,
  },
  {
    id: 'extract-pages',
    name: 'Extract Pages',
    path: '/extract-pages',
    description: 'Pull out chosen pages and save them as a new PDF.',
    mobileSubtitle: 'Pull out chosen pages to new file',
    category: 'organize',
    keywords: ['extract', 'pull', 'isolate', 'take pages', 'export pages'],
    iconName: 'FileSymlink',
    isPopular: false,
  },
  {
    id: 'add-page-numbers',
    name: 'Page Numbers',
    path: '/add-page-numbers',
    description: 'Add header or footer page numbers to every page of your PDF.',
    mobileSubtitle: 'Stamp page numbers in headers or footers',
    category: 'organize',
    keywords: ['page numbers', 'paginate', 'numbering', 'footer', 'header', 'stamp'],
    iconName: 'Hash',
    isPopular: false,
  },

  // Convert
  {
    id: 'pdf-to-jpg',
    name: 'PDF to JPG',
    path: '/pdf-to-jpg',
    description: 'Convert PDF pages into high-resolution JPG or PNG images.',
    mobileSubtitle: 'Save pages as high-res images',
    category: 'convert',
    keywords: ['pdf to jpg', 'pdf to image', 'png', 'jpeg', 'export images', 'photos'],
    iconName: 'FileImage',
    isPopular: true,
  },
  {
    id: 'jpg-to-pdf',
    name: 'JPG to PDF',
    path: '/jpg-to-pdf',
    description: 'Convert photos and images into a single clean PDF document.',
    mobileSubtitle: 'Combine photos into a single PDF',
    category: 'convert',
    keywords: ['jpg to pdf', 'image to pdf', 'photo to pdf', 'camera', 'scan', 'png to pdf'],
    iconName: 'Image',
    isPopular: false,
  },
  {
    id: 'mac-files',
    name: 'Mac Files',
    path: '/mac-files',
    description: 'Convert HEIC, HEIF, TIFF, Pages, Numbers, Keynote, and ICNS files to standard formats.',
    mobileSubtitle: 'HEIC, TIFF, Pages, Key, ICNS',
    category: 'convert',
    keywords: ['mac', 'apple', 'iphone', 'heic', 'heif', 'tiff', 'tif', 'pages', 'numbers', 'keynote', 'key', 'icns', 'iwork'],
    iconName: 'FileSymlink',
    isPopular: false,
  },
  {
    id: 'video-converter',
    name: 'Video Converter',
    path: '/video-converter',
    description: 'Convert, compress, trim, or extract audio from MP4, MOV, WebM, MKV, and GIF.',
    mobileSubtitle: 'MP4, MOV, WebM, GIF & MP3',
    category: 'convert',
    keywords: ['video', 'mp4', 'mov', 'webm', 'mkv', 'avi', 'gif', 'mp3', 'wav', 'm4a', 'compress video', 'trim', 'mute', 'extract audio'],
    iconName: 'Film',
    isPopular: false,
  },
  {
    id: 'pdf-to-word',
    name: 'PDF to Word',
    path: '/pdf-to-word',
    description: 'Convert PDF files into editable Microsoft Word (.docx) documents.',
    mobileSubtitle: 'Export to editable Word document',
    category: 'convert',
    keywords: ['pdf to word', 'docx', 'doc', 'word', 'editable text'],
    iconName: 'FileEdit',
    isPopular: false,
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    path: '/word-to-pdf',
    description: 'Convert Word .docx documents into formatted PDF files.',
    mobileSubtitle: 'Convert .docx files into formatted PDF',
    category: 'convert',
    keywords: ['word to pdf', 'docx to pdf', 'doc', 'convert word'],
    iconName: 'FileType2',
    isPopular: false,
  },
  {
    id: 'excel-to-pdf',
    name: 'Excel to PDF',
    path: '/excel-to-pdf',
    description: 'Convert Excel spreadsheets (.xlsx, .csv) into paginated PDF tables.',
    mobileSubtitle: 'Turn spreadsheets into formatted PDF tables',
    category: 'convert',
    keywords: ['excel to pdf', 'xlsx', 'csv', 'sheets', 'tables', 'spreadsheet'],
    iconName: 'FileSpreadsheet',
    isPopular: false,
  },
  {
    id: 'powerpoint-to-pdf',
    name: 'PowerPoint to PDF',
    path: '/powerpoint-to-pdf',
    description: 'Convert PowerPoint slide presentations (.pptx) into PDF slide decks.',
    mobileSubtitle: 'Convert slide presentations into PDF',
    category: 'convert',
    keywords: ['powerpoint to pdf', 'pptx', 'presentation', 'slides', 'ppt'],
    iconName: 'Presentation',
    isPopular: false,
  },

  // Optimize & Edit
  {
    id: 'compress-pdf',
    name: 'Compress',
    path: '/compress-pdf',
    description: 'Shrink PDF file size on-device without uploading to a server.',
    mobileSubtitle: 'Shrink file size on your phone',
    category: 'optimize',
    keywords: ['compress', 'shrink', 'reduce', 'small size', 'lightweight', 'squeeze', 'mb to kb'],
    iconName: 'Minimize2',
    isPopular: true,
  },
  {
    id: 'ocr-pdf',
    name: 'OCR PDF',
    path: '/ocr-pdf',
    description: 'Recognize text in scanned documents locally using optical character recognition.',
    mobileSubtitle: 'Make scanned documents selectable & searchable',
    category: 'optimize',
    keywords: ['ocr', 'text recognition', 'scanned', 'tesseract', 'searchable text'],
    iconName: 'ScanText',
    isPopular: false,
  },
  {
    id: 'crop-pdf',
    name: 'Crop PDF',
    path: '/crop-pdf',
    description: 'Trim page margins or custom crop areas across PDF pages.',
    mobileSubtitle: 'Trim unwanted outer page margins',
    category: 'optimize',
    keywords: ['crop', 'trim', 'margins', 'cut margins', 'cut borders'],
    iconName: 'Crop',
    isPopular: false,
  },
  {
    id: 'edit-pdf',
    name: 'PDF Editor',
    path: '/edit-pdf',
    description: 'Full editing workspace to edit text, highlight, draw, sign, whiteout, crop, insert images, and manage pages.',
    mobileSubtitle: 'Edit text, annotate, sign, crop & organize',
    category: 'optimize',
    keywords: ['edit pdf', 'pdf editor', 'adobe', 'annotate', 'sign', 'highlight', 'draw', 'whiteout', 'stamp', 'note'],
    iconName: 'FilePenLine',
    isPopular: true,
  },
  {
    id: 'watermark',
    name: 'Add Watermark',
    path: '/watermark',
    description: 'Stamp custom confidential or copyright text watermarks on your PDF.',
    mobileSubtitle: 'Stamp text or logo onto pages',
    category: 'optimize',
    keywords: ['watermark', 'stamp', 'confidential', 'draft', 'text stamp'],
    iconName: 'Stamp',
    isPopular: false,
  },
  {
    id: 'add-text',
    name: 'Add Text',
    path: '/add-text',
    description: 'Add text annotations, names, or remarks onto your PDF pages.',
    mobileSubtitle: 'Type labels directly onto PDF pages',
    category: 'optimize',
    keywords: ['add text', 'type', 'write', 'annotate', 'signature'],
    iconName: 'Type',
    isPopular: false,
  },
  {
    id: 'metadata',
    name: 'PDF Metadata',
    path: '/metadata',
    description: 'View and edit document properties: author, title, and keywords.',
    mobileSubtitle: 'Edit title, author, and metadata tags',
    category: 'optimize',
    keywords: ['metadata', 'author', 'title', 'subject', 'properties', 'details'],
    iconName: 'Info',
    isPopular: false,
  },

  // Security
  {
    id: 'protect-pdf',
    name: 'Protect',
    path: '/protect-pdf',
    description: 'Add AES-256 password encryption to your PDF document.',
    mobileSubtitle: 'Lock PDF with an AES-256 password',
    category: 'security',
    keywords: ['protect', 'password', 'encrypt', 'lock', 'secure', 'aes-256'],
    iconName: 'Lock',
    isPopular: true,
  },
  {
    id: 'unlock-pdf',
    name: 'Unlock',
    path: '/unlock-pdf',
    description: 'Remove passwords and permissions security from authorized PDFs.',
    mobileSubtitle: 'Remove password protection from PDF',
    category: 'security',
    keywords: ['unlock', 'decrypt', 'remove password', 'open protected'],
    iconName: 'Unlock',
    isPopular: false,
  },

  // Images
  {
    id: 'resize-image',
    name: 'Resize Image',
    path: '/resize-image',
    description: 'Resize JPG, PNG, and WebP images by exact pixels, percent, or presets.',
    mobileSubtitle: 'Change image dimensions or scale',
    category: 'images',
    keywords: ['resize', 'image', 'photo', 'jpg', 'jpeg', 'png', 'webp', 'dimensions', 'width', 'height', 'scale'],
    iconName: 'Maximize2',
    isPopular: false,
  },
  {
    id: 'compress-image',
    name: 'Compress Image',
    path: '/compress-image',
    description: 'Shrink JPG, PNG, and WebP file sizes by quality or target KB locally.',
    mobileSubtitle: 'Shrink photo size to target KB',
    category: 'images',
    keywords: ['compress image', 'reduce photo size', 'jpg', 'jpeg', 'png', 'webp', 'kb', 'strip exif', 'optimize image'],
    iconName: 'ImageDown',
    isPopular: false,
  },
  {
    id: 'convert-image',
    name: 'Convert Image',
    path: '/convert-image',
    description: 'Convert between JPG, PNG, WebP, BMP, and GIF formats in batch.',
    mobileSubtitle: 'Switch between JPG, PNG & WebP',
    category: 'images',
    keywords: ['convert image', 'png to jpg', 'jpg to png', 'webp to jpg', 'jpg to webp', 'png to webp', 'format'],
    iconName: 'ArrowLeftRight',
    isPopular: false,
  },
  {
    id: 'edit-image',
    name: 'Edit & Crop Image',
    path: '/edit-image',
    description: 'Crop, rotate, flip, adjust tone, watermark, and trim images locally.',
    mobileSubtitle: 'Crop, rotate, filter & watermark',
    category: 'images',
    keywords: ['edit image', 'crop image', 'rotate image', 'flip', 'grayscale', 'brightness', 'contrast', 'watermark', 'auto trim'],
    iconName: 'SlidersHorizontal',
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
