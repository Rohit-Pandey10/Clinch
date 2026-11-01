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

  // Large file warning (e.g. > 150MB) - doesn't block, just informs
  const warning = file.size > 150 * 1024 * 1024
    ? 'Large file detected (>150MB). Browser processing may take extra memory.'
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

