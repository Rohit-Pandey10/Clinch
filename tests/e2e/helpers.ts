import fs from 'fs';
import { PDFDocument } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import JSZip from 'jszip';

export async function loadPdf(filePath: string): Promise<PDFDocument> {
  const bytes = fs.readFileSync(filePath);
  return await PDFDocument.load(bytes, { ignoreEncryption: true });
}

export async function getPdfTexts(filePath: string): Promise<string[]> {
  const bytes = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjs.getDocument({ data: bytes, disableFontFace: true }).promise;
  const pageTexts: string[] = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map((item: any) => ('str' in item ? item.str : '')).join(' ');
      pageTexts.push(text);
    }
  } finally {
    await doc.destroy();
  }
  return pageTexts;
}

export async function readZipFileNames(filePath: string): Promise<string[]> {
  const buffer = fs.readFileSync(filePath);
  const zip = await JSZip.loadAsync(buffer);
  return Object.keys(zip.files).filter(name => !zip.files[name].dir);
}

export async function isPasswordProtected(filePath: string): Promise<boolean> {
  const bytes = new Uint8Array(fs.readFileSync(filePath));
  try {
    const doc = await pdfjs.getDocument({ data: bytes }).promise;
    await doc.destroy();
    return false;
  } catch (err: any) {
    if (err.name === 'PasswordException' || err.message?.includes('Password') || err.message?.includes('password')) {
      return true;
    }
    throw err;
  }
}

export async function openWithPassword(filePath: string, password: string): Promise<number> {
  const bytes = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjs.getDocument({ data: bytes, password }).promise;
  const count = doc.numPages;
  await doc.destroy();
  return count;
}
