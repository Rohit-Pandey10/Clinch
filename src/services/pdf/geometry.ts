import { PDFPage } from 'pdf-lib';

export interface PageFrame {
  /** Underlying PDF user-space origin X (from CropBox, or MediaBox if no CropBox) */
  x: number;
  /** Underlying PDF user-space origin Y (from CropBox, or MediaBox if no CropBox) */
  y: number;
  /** Width in PDF user-space */
  width: number;
  /** Height in PDF user-space */
  height: number;
  /** Normalized page rotation in degrees: 0, 90, 180, or 270 */
  rotation: number;
  /** Visual width presented to the user (swapped if rotation is 90° or 270°) */
  viewWidth: number;
  /** Visual height presented to the user (swapped if rotation is 90° or 270°) */
  viewHeight: number;
  /** Center X in PDF user-space */
  centerX: number;
  /** Center Y in PDF user-space */
  centerY: number;
}

/**
 * Computes exact page geometry handling /Rotate (0, 90, 180, 270),
 * explicit CropBox boundaries, and non-zero MediaBox origin coordinates.
 */
export function getPageFrame(page: PDFPage): PageFrame {
  // Use CropBox if defined; fall back to MediaBox
  const cropBox = page.getCropBox();
  const mediaBox = page.getMediaBox();
  const box = cropBox ?? mediaBox;

  const rawRotation = page.getRotation().angle;
  const rotation = ((rawRotation % 360) + 360) % 360;

  const x = box.x;
  const y = box.y;
  const width = box.width;
  const height = box.height;

  const isPerpendicular = rotation === 90 || rotation === 270;
  const viewWidth = isPerpendicular ? height : width;
  const viewHeight = isPerpendicular ? width : height;

  const centerX = x + width / 2;
  const centerY = y + height / 2;

  return {
    x,
    y,
    width,
    height,
    rotation,
    viewWidth,
    viewHeight,
    centerX,
    centerY,
  };
}

