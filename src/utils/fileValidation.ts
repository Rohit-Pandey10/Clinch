import JSZip from 'jszip';
import { LOCAL_LIMITS } from '../config/limits';

export interface SuggestedTool {
  name: string;
  path: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
  isEncrypted?: boolean;
  isLegacy?: boolean;
  legacyFormat?: 'ppt' | 'doc' | 'xls';
  suggestedTool?: SuggestedTool;
}

/**
 * Checks if the bytes match the Microsoft OLE2 Compound File Binary Format
 * magic header: D0 CF 11 E0 A1 B1 1A E1 (used in legacy .ppt, .doc, .xls)
 */
export function isOLE2Header(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  return (
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  );
}

/**
 * Checks if the bytes match the ZIP local file header: 50 4B 03 04
 * (used in modern OpenXML formats like .pptx, .docx, .xlsx)
 */
export function isZipHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

/**
 * Checks if the bytes contain the standard PDF header %PDF- within the first 1024 bytes.
 */
export function isPdfHeader(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length, 1024);
  const sub = bytes.subarray(0, limit);
  for (let i = 0; i <= sub.length - 5; i++) {
    if (
      sub[i] === 0x25 && // %
      sub[i + 1] === 0x50 && // P
      sub[i + 2] === 0x44 && // D
      sub[i + 3] === 0x46 && // F
      sub[i + 4] === 0x2d    // -
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Detects whether a PDF file is encrypted/password-protected.
 * Checks for /Encrypt in the trailer or PDF.js PasswordException.
 */
export async function detectEncryption(bytes: Uint8Array): Promise<boolean> {
  // 1. Trailer / dictionary check for /Encrypt
  try {
    const tailLimit = Math.min(bytes.length, 8192);
    const tailBytes = bytes.subarray(bytes.length - tailLimit);
    const latinText = new TextDecoder('latin1').decode(tailBytes);
    if (/\/Encrypt\s*(\d+\s+\d+\s+R|<<)/.test(latinText) || /\/Encrypt\b/.test(latinText)) {
      return true;
    }
  } catch {}

  // 2. Authoritative verification via PDF.js PasswordException
  try {
    const { pdfjsLib } = await import('../services/pdf/pdfjsConfig');
    const loadingTask = pdfjsLib.getDocument({
      data: bytes.slice(),
      stopAtErrors: false,
    });
    const doc = await loadingTask.promise;
    await doc.destroy();
    return false;
  } catch (err: any) {
    if (
      err?.name === 'PasswordException' ||
      err?.code === 1 || // NEED_PASSWORD
      err?.code === 2 || // INCORRECT_PASSWORD
      err?.message?.toLowerCase().includes('password')
    ) {
      return true;
    }
    return false;
  }
}

export async function validatePDFFile(file: File): Promise<ValidationResult> {
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
    return {
      valid: false,
      error: 'Selected file is not a valid PDF document.'
    };
  }

  // Large file warning - doesn't block, just informs
  const warning = file.size > LOCAL_LIMITS.pdfWarnBytes
    ? `Large file detected (>${LOCAL_LIMITS.pdfWarnMB} MB). Browser processing may take extra memory and time.`
    : undefined;

  let bytes: Uint8Array;
  try {
    const buffer = await file.arrayBuffer();
    bytes = new Uint8Array(buffer);
  } catch {
    return { valid: false, error: 'Could not read file data.' };
  }

  // Requirement 8: Accept %PDF- within the first 1024 bytes
  if (!isPdfHeader(bytes)) {
    return {
      valid: false,
      error: 'File does not contain a valid PDF signature header (%PDF-).'
    };
  }

  // Requirement 4: Detect password encryption
  const isEncrypted = await detectEncryption(bytes);
  if (isEncrypted) {
    return {
      valid: false,
      isEncrypted: true,
      error: 'This PDF is password-protected. Unlock it first',
      suggestedTool: {
        name: 'Unlock PDF',
        path: '/unlock-pdf',
        message: 'This PDF is password-protected. Unlock it first',
      },
    };
  }

  return { valid: true, warning };
}

export function validateImageFile(file: File): ValidationResult {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'image/tiff'];
  const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.tiff'];

  const matchesExt = validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
  const matchesType = validTypes.includes(file.type);

  if (!matchesExt && !matchesType) {
    return {
      valid: false,
      error: 'Please select an image file (JPG, PNG, WebP, BMP).'
    };
  }

  return { valid: true };
}

export async function validateDocxFile(file: File): Promise<ValidationResult> {
  const name = file.name.toLowerCase();

  // 1. Check legacy extensions (.doc, .dot)
  const hasLegacyExt = name.endsWith('.doc') || name.endsWith('.dot');

  // 2. Read first 16 bytes for magic headers
  let headerBytes = new Uint8Array(0);
  try {
    const buffer = await file.slice(0, 16).arrayBuffer();
    headerBytes = new Uint8Array(buffer);
  } catch {
    // ignore
  }

  // 3. Detect legacy OLE2 binary header (D0 CF 11 E0 A1 B1 1A E1)
  const isOLE2 = isOLE2Header(headerBytes);

  if (hasLegacyExt || isOLE2) {
    return {
      valid: false,
      isLegacy: true,
      legacyFormat: 'doc',
      error:
        'This is an older Word file (.doc). Clinch can convert .docx files. Open it in Word, Pages or Google Docs, save/export as .docx, then add it here.',
    };
  }

  // 4. Other types dropped
  if (isPdfHeader(headerBytes) || name.endsWith('.pdf') || file.type === 'application/pdf') {
    return {
      valid: false,
      error: 'This is a PDF file. Use Clinch PDF tools to organize, merge, or edit it.',
      suggestedTool: {
        name: 'PDF Tools',
        path: '/organize-pdf',
        message: 'You dropped a PDF document. To merge, organize, split, or edit PDFs, use Clinch’s PDF tools.',
      },
    };
  }

  const imageExts = ['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.tiff'];
  if (imageExts.some((ext) => name.endsWith(ext)) || file.type.startsWith('image/')) {
    return {
      valid: false,
      error: 'This is an image file. Use JPG to PDF to convert images into a PDF document.',
      suggestedTool: {
        name: 'JPG to PDF',
        path: '/jpg-to-pdf',
        message: 'You dropped an image. To convert images to PDF, use JPG to PDF.',
      },
    };
  }

  if (name.endsWith('.ppt') || name.endsWith('.pps')) {
    return {
      valid: false,
      error: 'This is an older PowerPoint file (.ppt).',
      suggestedTool: {
        name: 'PowerPoint to PDF',
        path: '/powerpoint-to-pdf',
        message: 'You dropped a PowerPoint presentation. To convert slides to PDF, use PowerPoint to PDF.',
      },
    };
  }

  // File size limit (local browser memory guard)
  if (file.size > LOCAL_LIMITS.docxMaxBytes) {
    return {
      valid: false,
      error: `Word document exceeds ${LOCAL_LIMITS.docxMaxMB} MB browser limit. Please reduce image sizes or split the document.`,
    };
  }

  // 5. Must have ZIP header
  if (!isZipHeader(headerBytes)) {
    return {
      valid: false,
      error: 'Please select a valid Word document (.docx) file. The file is missing a valid archive header.',
    };
  }

  // 6. Inspect ZIP archive: check [Content_Types].xml and word/document.xml
  try {
    const zip = await JSZip.loadAsync(file);

    if (zip.file('ppt/presentation.xml')) {
      return {
        valid: false,
        error: 'This is a PowerPoint presentation (.pptx). To convert slides to PDF, use PowerPoint to PDF.',
        suggestedTool: {
          name: 'PowerPoint to PDF',
          path: '/powerpoint-to-pdf',
          message: 'You dropped a PowerPoint presentation (.pptx). To convert slides to PDF, use PowerPoint to PDF.',
        },
      };
    }

    if (zip.file('xl/workbook.xml')) {
      return {
        valid: false,
        error: 'This is an Excel spreadsheet (.xlsx). To convert spreadsheets to PDF, use Excel to PDF.',
        suggestedTool: {
          name: 'Excel to PDF',
          path: '/excel-to-pdf',
          message: 'You dropped an Excel spreadsheet (.xlsx). To convert spreadsheets to PDF, use Excel to PDF.',
        },
      };
    }

    const hasContentTypes = !!zip.file('[Content_Types].xml');
    const hasDocXml = !!zip.file('word/document.xml');

    if (!hasContentTypes || !hasDocXml) {
      return {
        valid: false,
        error: 'Invalid Word file: missing document structure ([Content_Types].xml or word/document.xml).',
      };
    }
  } catch {
    return {
      valid: false,
      error: 'The Word document appears to be corrupted or cannot be read.',
    };
  }

  const warning =
    file.size > LOCAL_LIMITS.docxWarnBytes
      ? `Large document detected (>${LOCAL_LIMITS.docxWarnMB} MB). Processing embedded images may take extra memory and time.`
      : undefined;

  return { valid: true, warning };
}

export async function validateSpreadsheetFile(file: File): Promise<ValidationResult> {
  const name = file.name.toLowerCase();

  let headerBytes = new Uint8Array(0);
  try {
    const buffer = await file.slice(0, 16).arrayBuffer();
    headerBytes = new Uint8Array(buffer);
  } catch {
    // ignore
  }

  // Check if PDF dropped
  if (isPdfHeader(headerBytes) || name.endsWith('.pdf') || file.type === 'application/pdf') {
    return {
      valid: false,
      error: 'This is a PDF file. Use Clinch PDF tools to organize, merge, or edit it.',
      suggestedTool: {
        name: 'PDF Tools',
        path: '/organize-pdf',
        message: 'You dropped a PDF document. To merge, organize, split, or edit PDFs, use Clinch’s PDF tools.',
      },
    };
  }

  // Check if PowerPoint dropped
  if (name.endsWith('.pptx') || name.endsWith('.ppt') || name.endsWith('.pps')) {
    return {
      valid: false,
      error: 'This is a PowerPoint presentation. To convert slides to PDF, use PowerPoint to PDF.',
      suggestedTool: {
        name: 'PowerPoint to PDF',
        path: '/powerpoint-to-pdf',
        message: 'You dropped a PowerPoint presentation. To convert slides to PDF, use PowerPoint to PDF.',
      },
    };
  }

  // Check if Word dropped
  if (name.endsWith('.docx') || name.endsWith('.doc')) {
    return {
      valid: false,
      error: 'This is a Word document. To convert Word documents to PDF, use Word to PDF.',
      suggestedTool: {
        name: 'Word to PDF',
        path: '/word-to-pdf',
        message: 'You dropped a Word document. To convert Word documents to PDF, use Word to PDF.',
      },
    };
  }

  // If ZIP header, check if it's PPTX or DOCX
  if (isZipHeader(headerBytes) && !name.endsWith('.xlsx')) {
    try {
      const zip = await JSZip.loadAsync(file);
      if (zip.file('ppt/presentation.xml')) {
        return {
          valid: false,
          error: 'This is a PowerPoint presentation (.pptx). To convert slides to PDF, use PowerPoint to PDF.',
          suggestedTool: {
            name: 'PowerPoint to PDF',
            path: '/powerpoint-to-pdf',
            message: 'You dropped a PowerPoint presentation (.pptx). To convert slides to PDF, use PowerPoint to PDF.',
          },
        };
      }
      if (zip.file('word/document.xml')) {
        return {
          valid: false,
          error: 'This is a Word document (.docx). To convert Word files to PDF, use Word to PDF.',
          suggestedTool: {
            name: 'Word to PDF',
            path: '/word-to-pdf',
            message: 'You dropped a Word document (.docx). To convert it to PDF, use Word to PDF.',
          },
        };
      }
    } catch {
      // ignore
    }
  }

  const validExtensions = ['.xlsx', '.xls', '.csv'];
  const matchesExt = validExtensions.some((ext) => name.endsWith(ext));

  const validTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/csv',
    'text/x-csv',
    'application/x-csv',
  ];
  const matchesType = validTypes.includes(file.type);

  // OLE2 header is the binary .xls format, fully supported by SheetJS!
  const isOle2Xls = isOLE2Header(headerBytes);

  if (!matchesExt && !matchesType && !isOle2Xls) {
    return {
      valid: false,
      error: 'Please select a spreadsheet file (.xlsx, .xls, or .csv).',
    };
  }

  // File size limit (local browser memory guard)
  if (file.size > LOCAL_LIMITS.sheetMaxBytes) {
    return {
      valid: false,
      error: `Spreadsheet exceeds ${LOCAL_LIMITS.sheetMaxMB} MB browser limit. Please split the file.`,
    };
  }

  const warning =
    file.size > LOCAL_LIMITS.sheetWarnBytes
      ? `Large spreadsheet detected (>${LOCAL_LIMITS.sheetWarnMB} MB). Processing may take a few moments.`
      : undefined;

  return { valid: true, warning };
}

export async function validatePptxFile(file: File): Promise<ValidationResult> {
  const name = file.name.toLowerCase();

  // 1. Check legacy extensions (.ppt, .pps)
  const hasLegacyExt = name.endsWith('.ppt') || name.endsWith('.pps');

  // 2. Read first 16 bytes for magic headers
  let headerBytes = new Uint8Array(0);
  try {
    const buffer = await file.slice(0, 16).arrayBuffer();
    headerBytes = new Uint8Array(buffer);
  } catch {
    // If slice fails, proceed with extension check
  }

  // 3. Detect legacy OLE2 binary header (D0 CF 11 E0 A1 B1 1A E1)
  const isOLE2 = isOLE2Header(headerBytes);

  if (hasLegacyExt || isOLE2) {
    return {
      valid: false,
      isLegacy: true,
      legacyFormat: 'ppt',
      error:
        'This is an older PowerPoint file (.ppt). Clinch can convert .pptx files. Open it in PowerPoint, Keynote or Google Slides, save/export as .pptx, then add it here.',
    };
  }

  // 4. Detect if another common file type was dropped
  // A. PDF
  if (isPdfHeader(headerBytes) || name.endsWith('.pdf') || file.type === 'application/pdf') {
    return {
      valid: false,
      error: 'This is a PDF file. Use Clinch PDF tools to organize, merge, or edit it.',
      suggestedTool: {
        name: 'PDF Tools',
        path: '/organize-pdf',
        message: 'You dropped a PDF document. To merge, organize, split, or compress PDFs, use Clinch’s PDF tools.',
      },
    };
  }

  // B. Images
  const imageExts = ['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.tiff'];
  if (imageExts.some((ext) => name.endsWith(ext)) || file.type.startsWith('image/')) {
    return {
      valid: false,
      error: 'This is an image file. Use JPG to PDF to convert images into a PDF document.',
      suggestedTool: {
        name: 'JPG to PDF',
        path: '/jpg-to-pdf',
        message: 'You dropped an image. To convert images to PDF, use JPG to PDF.',
      },
    };
  }

  // C. Legacy Word (.doc)
  if (name.endsWith('.doc') || name.endsWith('.dot')) {
    return {
      valid: false,
      error: 'This is an older Word document (.doc).',
      suggestedTool: {
        name: 'Word to PDF',
        path: '/word-to-pdf',
        message: 'You dropped an older Word document (.doc). Clinch converts modern .docx files.',
      },
    };
  }

  // File size limit (local browser memory guard)
  if (file.size > LOCAL_LIMITS.pptxMaxBytes) {
    return {
      valid: false,
      error: `Presentation exceeds ${LOCAL_LIMITS.pptxMaxMB} MB browser limit. Please reduce image sizes or split the deck.`,
    };
  }

  // 5. Must have valid ZIP header (50 4B 03 04)
  if (!isZipHeader(headerBytes)) {
    return {
      valid: false,
      error: 'Please select a valid PowerPoint presentation (.pptx) file. The file is missing a valid archive header.',
    };
  }

  // 6. Inspect ZIP archive: check [Content_Types].xml and ppt/presentation.xml
  try {
    const zip = await JSZip.loadAsync(file);

    // Check if it's a Word document (.docx)
    if (zip.file('word/document.xml')) {
      return {
        valid: false,
        error: 'This is a Word document (.docx). To convert Word files to PDF, use Word to PDF.',
        suggestedTool: {
          name: 'Word to PDF',
          path: '/word-to-pdf',
          message: 'You dropped a Word document (.docx). To convert Word files to PDF, use Word to PDF.',
        },
      };
    }

    // Check if it's an Excel spreadsheet (.xlsx)
    if (zip.file('xl/workbook.xml')) {
      return {
        valid: false,
        error: 'This is an Excel spreadsheet (.xlsx). To convert spreadsheets to PDF, use Excel to PDF.',
        suggestedTool: {
          name: 'Excel to PDF',
          path: '/excel-to-pdf',
          message: 'You dropped an Excel spreadsheet (.xlsx). To convert spreadsheets to PDF, use Excel to PDF.',
        },
      };
    }

    const hasContentTypes = !!zip.file('[Content_Types].xml');
    const hasPresentationXml = !!zip.file('ppt/presentation.xml');

    if (!hasContentTypes || !hasPresentationXml) {
      return {
        valid: false,
        error: 'Invalid PowerPoint file: missing presentation structure ([Content_Types].xml or ppt/presentation.xml).',
      };
    }
  } catch {
    return {
      valid: false,
      error: 'The presentation file appears to be corrupted or cannot be read.',
    };
  }

  const warning =
    file.size > LOCAL_LIMITS.pptxWarnBytes
      ? `Large presentation detected (>${LOCAL_LIMITS.pptxWarnMB} MB). Processing embedded media may take extra memory.`
      : undefined;

  return { valid: true, warning };
}
