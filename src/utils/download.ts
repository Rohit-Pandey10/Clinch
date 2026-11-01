/**
 * Triggers a browser download for a Blob or Uint8Array and cleans up memory immediately.
 */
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
