/**
 * Triggers a browser download or native OS share sheet for files and ZIP archives.
 * Cleanly releases Object URLs and memory immediately.
 */

export function isShareSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export function canShareFiles(files: File[]): boolean {
  if (!isShareSupported()) return false;
  if (typeof navigator.canShare === 'function') {
    try {
      return navigator.canShare({ files });
    } catch {
      return false;
    }
  }
  return true;
}

export function downloadFile(
  data: Blob | Uint8Array | ArrayBuffer,
  filename: string,
  mimeType: string = 'application/pdf'
): void {
  const blob = data instanceof Blob 
    ? data 
    : new Blob([data as any], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();

  // Clean up
  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Attempts to share the file via Web Share API (native mobile sheet in Android Chrome / iOS Safari).
 * Falls back to normal browser download if Web Share is rejected or unsupported.
 */
export async function shareOrDownloadFile(
  data: Blob | Uint8Array | ArrayBuffer,
  filename: string,
  mimeType: string = 'application/pdf'
): Promise<{ method: 'share' | 'download'; success: boolean }> {
  const blob = data instanceof Blob 
    ? data 
    : new Blob([data as any], { type: mimeType });
  
  const file = new File([blob], filename, { type: mimeType });

  if (canShareFiles([file])) {
    try {
      await navigator.share({
        files: [file],
        title: filename,
      });
      return { method: 'share', success: true };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        // User cancelled the native share sheet
        return { method: 'share', success: false };
      }
      // Fall through to download on other errors
    }
  }

  // Fallback to standard download
  downloadFile(blob, filename, mimeType);
  return { method: 'download', success: true };
}
