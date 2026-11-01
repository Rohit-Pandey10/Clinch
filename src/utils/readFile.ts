/**
 * Safely reads fresh bytes from a File or Blob each time.
 * If passed a Uint8Array or ArrayBuffer, returns a cloned copy so the
 * underlying buffer can never be detached by PDF.js worker transfers.
 */
export async function readFileBytes(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array
): Promise<Uint8Array> {
  if (fileOrData instanceof File || fileOrData instanceof Blob) {
    const buffer = await fileOrData.arrayBuffer();
    return new Uint8Array(buffer);
  }
  if (fileOrData instanceof Uint8Array) {
    return new Uint8Array(fileOrData.buffer.slice(fileOrData.byteOffset, fileOrData.byteOffset + fileOrData.byteLength));
  }
  if (fileOrData instanceof ArrayBuffer) {
    return new Uint8Array(fileOrData.slice(0));
  }
  throw new Error('Unsupported file or data type provided to readFileBytes');
}

/**
 * Creates an isolated, transferable copy of bytes specifically for PDF.js getDocument,
 * preventing any possibility of detaching stored buffers or interfering with retries.
 */
export async function getIsolatedPdfBytes(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array
): Promise<Uint8Array> {
  const bytes = await readFileBytes(fileOrData);
  // Ensure we allocate a completely separate copy for worker consumption
  const clone = new Uint8Array(bytes.length);
  clone.set(bytes);
  return clone;
}

