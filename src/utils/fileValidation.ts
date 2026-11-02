export interface ValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
}

export async function validatePDFFile(file: File): Promise<ValidationResult> {
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
    return {
      valid: false,
      error: 'Selected file is not a valid PDF document.'
    };
  }

  // Large file warning (e.g. > 100MB) - doesn't block, just informs
  const warning = file.size > 100 * 1024 * 1024
    ? 'Large file detected (>100MB). Browser processing may take extra memory and time.'
    : undefined;

  try {
    const buffer = await file.slice(0, 8).arrayBuffer();
    const header = new TextDecoder().decode(buffer);
    if (!header.startsWith('%PDF-')) {
      return {
        valid: false,
        error: 'File does not contain a valid PDF signature header (%PDF-).'
      };
    }
  } catch {
    // If slice fails, let downstream parser attempt load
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

export function validateDocxFile(file: File): ValidationResult {
  if (!file.name.toLowerCase().endsWith('.docx')) {
    return {
      valid: false,
      error: 'Please select a Microsoft Word (.docx) document.'
    };
  }
  return { valid: true };
}

export function validateSpreadsheetFile(file: File): ValidationResult {
  const name = file.name.toLowerCase();
  const validExtensions = ['.xlsx', '.xls', '.csv'];
  const matchesExt = validExtensions.some(ext => name.endsWith(ext));

  const validTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/csv',
    'text/x-csv',
    'application/x-csv',
  ];
  const matchesType = validTypes.includes(file.type);

  if (!matchesExt && !matchesType) {
    return {
      valid: false,
      error: 'Please select a spreadsheet file (.xlsx, .xls, or .csv).'
    };
  }

  // File size limit: 50MB
  if (file.size > 50 * 1024 * 1024) {
    return {
      valid: false,
      error: 'Spreadsheet exceeds 50MB browser limit. Please split the file.'
    };
  }

  const warning = file.size > 15 * 1024 * 1024
    ? 'Large spreadsheet detected (>15MB). Processing may take a few moments.'
    : undefined;

  return { valid: true, warning };
}

export function validatePptxFile(file: File): ValidationResult {
  const name = file.name.toLowerCase();

  // Explicitly check for legacy .ppt and give clear rejection message
  if (name.endsWith('.ppt')) {
    return {
      valid: false,
      error: 'Legacy PowerPoint 97-2003 (.ppt) binary format is not supported. Please save or export your presentation as Modern PowerPoint (.pptx).'
    };
  }

  const validExtensions = ['.pptx'];
  const matchesExt = validExtensions.some(ext => name.endsWith(ext));
  const validTypes = [
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/x-mspowerpoint',
  ];
  const matchesType = validTypes.includes(file.type);

  if (!matchesExt && !matchesType) {
    return {
      valid: false,
      error: 'Please select a PowerPoint presentation (.pptx) file.'
    };
  }

  // File size limit: 100MB
  if (file.size > 100 * 1024 * 1024) {
    return {
      valid: false,
      error: 'Presentation exceeds 100MB browser limit. Please reduce image sizes or split the deck.'
    };
  }

  const warning = file.size > 25 * 1024 * 1024
    ? 'Large presentation detected (>25MB). Processing embedded media may take extra memory.'
    : undefined;

  return { valid: true, warning };
}

