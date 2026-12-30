/**
 * Pure, dependency-free detection and binary parsing helpers for macOS / Apple file formats:
 * - HEIC / HEIF (ISO BMFF `ftyp` brands: heic, heix, hevc, hevx, mif1, msf1, heif)
 * - TIFF / TIF (little-endian `II*\0` and big-endian `MM\0*`)
 * - iWork bundles (.pages, .numbers, .key)
 * - macOS icon containers (.icns)
 */

export type MacFileKind = 'heic' | 'tiff' | 'pages' | 'numbers' | 'key' | 'icns' | 'unknown';

export interface IcnsIconFrame {
  type: string;
  size: number;
  mime: 'image/png' | 'image/jpeg';
  bytes: Uint8Array;
}

const HEIC_BRANDS = new Set([
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'hevm',
  'hevs',
  'heif',
  'mif1',
  'msf1',
]);

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let out = '';
  const end = Math.min(bytes.length, start + len);
  for (let i = start; i < end; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

/**
 * Checks whether a byte header belongs to an ISO BMFF HEIC/HEIF image container.
 */
export function isHeicMagic(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  if (readAscii(bytes, 4, 4) !== 'ftyp') return false;
  const majorBrand = readAscii(bytes, 8, 4).toLowerCase();
  if (HEIC_BRANDS.has(majorBrand)) return true;

  // Check compatible brands inside the ftyp box
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const boxSize = Math.min(bytes.length, view.getUint32(0, false));
  for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
    const brand = readAscii(bytes, offset, 4).toLowerCase();
    if (HEIC_BRANDS.has(brand)) return true;
  }
  return false;
}

/**
 * Checks TIFF magic header (II 42 00 or MM 00 42).
 */
export function isTiffMagic(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  const isLE = bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00;
  const isBE = bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a;
  return isLE || isBE;
}

/**
 * Checks Apple ICNS container signature (`icns`).
 */
export function isIcnsMagic(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  return readAscii(bytes, 0, 4) === 'icns';
}

/**
 * Detects Mac file kind from extension and optional leading header bytes.
 */
export function detectMacFileKind(fileName: string, header?: Uint8Array): MacFileKind {
  const lower = (fileName || '').toLowerCase();

  if (header && header.length >= 4) {
    if (isIcnsMagic(header)) return 'icns';
    if (isTiffMagic(header)) return 'tiff';
    if (isHeicMagic(header)) return 'heic';
  }

  if (lower.endsWith('.heic') || lower.endsWith('.heif')) return 'heic';
  if (lower.endsWith('.tiff') || lower.endsWith('.tif')) return 'tiff';
  if (lower.endsWith('.pages')) return 'pages';
  if (lower.endsWith('.numbers')) return 'numbers';
  if (lower.endsWith('.key')) return 'key';
  if (lower.endsWith('.icns')) return 'icns';
  return 'unknown';
}

export function getMacKindLabel(kind: MacFileKind): string {
  switch (kind) {
    case 'heic':
      return 'HEIC / HEIF';
    case 'tiff':
      return 'TIFF';
    case 'pages':
      return 'Apple Pages';
    case 'numbers':
      return 'Apple Numbers';
    case 'key':
      return 'Apple Keynote';
    case 'icns':
      return 'macOS ICNS';
    default:
      return 'Unknown';
  }
}

export function isIWorkKind(kind: MacFileKind): boolean {
  return kind === 'pages' || kind === 'numbers' || kind === 'key';
}

export function isMacFileExtension(fileName: string): boolean {
  return /\.(heic|heif|tiff|tif|pages|numbers|key|icns)$/i.test(fileName || '');
}

const ICNS_SIZE_MAP: Record<string, number> = {
  icp4: 16,
  icp5: 32,
  icp6: 64,
  ic07: 128,
  ic08: 256,
  ic09: 512,
  ic10: 1024,
  ic11: 32,   // 16x16@2x
  ic12: 64,   // 32x32@2x
  ic13: 256,  // 128x128@2x
  ic14: 512,  // 256x256@2x
};

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function hasPngSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== PNG_SIG[i]) return false;
  }
  return true;
}

function hasJpegSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

/**
 * Extracts embedded PNG / JPEG icon frames from a macOS `.icns` container.
 * Returns frames sorted largest-first.
 */
export function parseIcnsFrames(bytes: Uint8Array): IcnsIconFrame[] {
  if (!isIcnsMagic(bytes)) {
    throw new Error('This file is not a valid macOS .icns icon container.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const declaredLen = Math.min(bytes.length, view.getUint32(4, false));
  const frames: IcnsIconFrame[] = [];

  let offset = 8;
  while (offset + 8 <= declaredLen) {
    const type = readAscii(bytes, offset, 4);
    const chunkLen = view.getUint32(offset + 4, false);
    if (chunkLen < 8 || offset + chunkLen > declaredLen) break;

    const payload = bytes.slice(offset + 8, offset + chunkLen);
    const mappedSize = ICNS_SIZE_MAP[type];

    if (mappedSize && hasPngSignature(payload)) {
      frames.push({ type, size: mappedSize, mime: 'image/png', bytes: payload });
    } else if (mappedSize && hasJpegSignature(payload)) {
      frames.push({ type, size: mappedSize, mime: 'image/jpeg', bytes: payload });
    }

    offset += chunkLen;
  }

  return frames.sort((a, b) => b.size - a.size);
}

/**
 * Finds the best embedded preview entry inside an Apple iWork (.pages/.numbers/.key) ZIP archive.
 */
export function selectIWorkPreviewPath(entryNames: string[]): { path: string; kind: 'pdf' | 'image' } | null {
  const normalized = entryNames.map((name) => ({ raw: name, lower: name.toLowerCase() }));

  // Prefer vector/full-document QuickLook/Preview.pdf
  const pdfCandidates = normalized.filter(
    (e) => e.lower.endsWith('quicklook/preview.pdf') || e.lower.endsWith('/preview.pdf') || e.lower === 'preview.pdf'
  );
  if (pdfCandidates.length > 0) {
    return { path: pdfCandidates[0].raw, kind: 'pdf' };
  }

  // Fallback to largest/best preview image
  const imgPriority = [
    'quicklook/preview.jpg',
    'quicklook/preview.png',
    'preview.jpg',
    'preview.png',
    'preview-web.jpg',
  ];
  for (const suffix of imgPriority) {
    const match = normalized.find((e) => e.lower.endsWith(suffix));
    if (match) return { path: match.raw, kind: 'image' };
  }

  return null;
}

export function replaceFileExtension(fileName: string, newExt: string): string {
  const base = (fileName || 'converted').replace(/\.[^.]+$/, '') || 'converted';
  const cleanExt = newExt.replace(/^\./, '').toLowerCase();
  return `${base}.${cleanExt}`;
}
