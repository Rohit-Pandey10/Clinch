export interface UploadedFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  pageCount?: number;
  previewUrl?: string;
  arrayBuffer?: ArrayBuffer;
}

export interface PDFPageInfo {
  pageNumber: number; // 1-based
  rotation: number;   // 0, 90, 180, 270
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  originalIndex: number; // 0-based index in the source doc
}

export type ToolCategory = 'organize' | 'convert' | 'edit' | 'optimize-secure' | 'images';

export interface SEOHowToStep {
  name: string;
  text: string;
}

export interface SEOFAQ {
  question: string;
  answer: string;
}

export interface ToolSEOInfo {
  title: string;
  description: string;
  keywords?: string[];
  howToTitle?: string;
  howToSteps?: SEOHowToStep[];
  faqs?: SEOFAQ[];
}

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  shortSubtitle: string;
  path: string;
  category: ToolCategory;
  iconName: string;
  badge?: string;
  status: 'ready' | 'beta' | 'experimental' | 'unsupported';
  isPopular?: boolean;
  guidanceParagraph?: string;
  seo?: ToolSEOInfo;
}
