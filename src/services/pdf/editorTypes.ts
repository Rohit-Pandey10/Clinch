export type EditorTool =
  | 'select'
  | 'hand'
  | 'edit-text'
  | 'text'
  | 'highlight'
  | 'draw'
  | 'rect'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'whiteout'
  | 'note'
  | 'stamp'
  | 'crop';

export type EditorFontFamily = 'Helvetica' | 'Times' | 'Courier';

export type StampLabel =
  | 'APPROVED'
  | 'DRAFT'
  | 'CONFIDENTIAL'
  | 'FINAL'
  | 'REVIEWED'
  | 'VOID';

export interface CropInsets {
  /** Normalized fractions [0..0.45] of visual page width/height from each edge */
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface EditorPageState {
  /** Unique stable ID for React keys & annotation binding */
  id: string;
  /** 'source' = page from primary PDF or appended PDF, 'blank' = newly inserted blank page */
  kind: 'source' | 'blank';
  /** Index into sourceDocs[] (0 = main opened PDF, 1+ = merged PDFs) */
  sourceDocIndex: number;
  /** 0-based page index inside sourceDocs[sourceDocIndex] */
  sourcePageIndex: number;
  /** Visual width in PDF points (at base rotation 0 delta) */
  baseWidth: number;
  /** Visual height in PDF points (at base rotation 0 delta) */
  baseHeight: number;
  /** Additional rotation applied in the editor (0, 90, 180, 270) */
  rotationDelta: number;
  /** Crop insets relative to current visual orientation */
  crop: CropInsets;
}

export interface BaseAnnotation {
  id: string;
  pageId: string;
  /** Normalized visual page coordinates [0..1] (0,0 = top-left of uncropped visual page) */
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  zIndex: number;
}

export interface TextAnnotation extends BaseAnnotation {
  type: 'text';
  text: string;
  fontSize: number; // in PDF points
  fontFamily: EditorFontFamily;
  bold: boolean;
  italic: boolean;
  color: string; // hex #RRGGBB
  /** Optional opaque background (used when replacing existing PDF text or whiteout+text) */
  backgroundColor?: string;
}

export interface ImageAnnotation extends BaseAnnotation {
  type: 'image' | 'signature';
  dataUrl: string;
  mimeType: 'image/png' | 'image/jpeg';
  naturalWidth: number;
  naturalHeight: number;
}

export interface ShapeAnnotation extends BaseAnnotation {
  type: 'rect' | 'ellipse' | 'highlight' | 'whiteout';
  strokeColor: string;
  fillColor: string; // 'transparent' or hex
  strokeWidth: number; // PDF points
}

export interface LineAnnotation extends BaseAnnotation {
  type: 'line' | 'arrow';
  /** Start & end points in normalized page coords [0..1] */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strokeColor: string;
  strokeWidth: number;
}

export interface DrawAnnotation extends BaseAnnotation {
  type: 'draw';
  /** Polyline points in normalized page coords [0..1] */
  points: Array<{ x: number; y: number }>;
  strokeColor: string;
  strokeWidth: number;
}

export interface NoteAnnotation extends BaseAnnotation {
  type: 'note';
  text: string;
  color: string;
}

export interface StampAnnotation extends BaseAnnotation {
  type: 'stamp';
  label: StampLabel;
  color: string;
}

export type EditorAnnotation =
  | TextAnnotation
  | ImageAnnotation
  | ShapeAnnotation
  | LineAnnotation
  | DrawAnnotation
  | NoteAnnotation
  | StampAnnotation;

export interface EditorSnapshot {
  pages: EditorPageState[];
  annotations: EditorAnnotation[];
}

export interface EditorSourceDoc {
  id: string;
  name: string;
  bytes: Uint8Array;
}

export const EDITOR_COLORS = [
  '#181715', // Ink black
  '#B8341A', // Vermilion
  '#2452B8', // Cobalt
  '#176E40', // Forest
  '#9A5408', // Ochre
  '#5F3DC4', // Violet
  '#FFFFFF', // White
] as const;

export const HIGHLIGHT_COLORS = [
  '#FDE047', // Yellow
  '#86EFAC', // Green
  '#93C5FD', // Blue
  '#F9A8D4', // Pink
  '#FDBA74', // Orange
] as const;

export const STAMP_OPTIONS: Array<{ label: StampLabel; color: string }> = [
  { label: 'APPROVED', color: '#176E40' },
  { label: 'REVIEWED', color: '#2452B8' },
  { label: 'DRAFT', color: '#9A5408' },
  { label: 'CONFIDENTIAL', color: '#B8341A' },
  { label: 'FINAL', color: '#181715' },
  { label: 'VOID', color: '#A62117' },
];

export const EMPTY_CROP: CropInsets = { top: 0, right: 0, bottom: 0, left: 0 };

export function createEditorId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}

export function getVisualPageSize(page: EditorPageState): { width: number; height: number } {
  const rot = ((page.rotationDelta % 360) + 360) % 360;
  return rot === 90 || rot === 270
    ? { width: page.baseHeight, height: page.baseWidth }
    : { width: page.baseWidth, height: page.baseHeight };
}

export function hasCrop(crop: CropInsets): boolean {
  return crop.top > 0.002 || crop.right > 0.002 || crop.bottom > 0.002 || crop.left > 0.002;
}
