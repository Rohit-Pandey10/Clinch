import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');
const fontsDir = path.join(rootDir, 'public/fonts');

fs.mkdirSync(fontsDir, { recursive: true });

// 1. Liberation fonts from @formepdf/fonts-standard if installed
try {
  const { standardFonts } = await import('@formepdf/fonts-standard');
  for (const f of standardFonts()) {
    const cleanFamily = f.family.replace(/\s+/g, '');
    let suffix = '';
    if (f.fontWeight >= 700 && f.fontStyle === 'italic') suffix = '-BoldItalic';
    else if (f.fontWeight >= 700) suffix = '-Bold';
    else if (f.fontStyle === 'italic') suffix = '-Italic';
    else suffix = '-Regular';
    const filename = cleanFamily + suffix + '.ttf';
    fs.writeFileSync(path.join(fontsDir, filename), f.src);
  }
} catch (e) {
  console.warn('Warning loading @formepdf/fonts-standard:', e.message);
}

// 2. Carlito (Calibri equivalent) from @stll/folio-fonts
try {
  fs.copyFileSync(
    path.join(rootDir, 'node_modules/@stll/folio-fonts/fonts/carlito/files/carlito-latin-400-normal.woff'),
    path.join(fontsDir, 'Carlito-Regular.woff')
  );
  fs.copyFileSync(
    path.join(rootDir, 'node_modules/@stll/folio-fonts/fonts/carlito/files/carlito-latin-700-normal.woff'),
    path.join(fontsDir, 'Carlito-Bold.woff')
  );
  fs.copyFileSync(
    path.join(rootDir, 'node_modules/@stll/folio-fonts/fonts/carlito/files/carlito-latin-400-italic.woff'),
    path.join(fontsDir, 'Carlito-Italic.woff')
  );
} catch (e) {
  console.warn('Warning copying Carlito:', e.message);
}

// 3. Caladea (Cambria equivalent) from @stll/folio-fonts
try {
  fs.copyFileSync(
    path.join(rootDir, 'node_modules/@stll/folio-fonts/fonts/caladea/files/caladea-latin-400-normal.woff'),
    path.join(fontsDir, 'Caladea-Regular.woff')
  );
  fs.copyFileSync(
    path.join(rootDir, 'node_modules/@stll/folio-fonts/fonts/caladea/files/caladea-latin-700-normal.woff'),
    path.join(fontsDir, 'Caladea-Bold.woff')
  );
  fs.copyFileSync(
    path.join(rootDir, 'node_modules/@stll/folio-fonts/fonts/caladea/files/caladea-latin-400-italic.woff'),
    path.join(fontsDir, 'Caladea-Italic.woff')
  );
} catch (e) {
  console.warn('Warning copying Caladea:', e.message);
}

// 4. Noto Sans (fallback) from @fontsource/noto-sans
try {
  fs.copyFileSync(
    path.join(rootDir, 'node_modules/@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff'),
    path.join(fontsDir, 'NotoSans-Regular.woff')
  );
  if (fs.existsSync(path.join(rootDir, 'node_modules/@fontsource/noto-sans/files/noto-sans-devanagari-400-normal.woff'))) {
    fs.copyFileSync(
      path.join(rootDir, 'node_modules/@fontsource/noto-sans/files/noto-sans-devanagari-400-normal.woff'),
      path.join(fontsDir, 'NotoSansDevanagari-Regular.woff')
    );
  }
} catch (e) {
  console.warn('Warning copying Noto Sans:', e.message);
}

// 5. Arabic fallback from @stll/folio-fonts
try {
  const arabicDir = path.join(rootDir, 'node_modules/@stll/folio-fonts/fonts/noto-sans-arabic/files');
  if (fs.existsSync(arabicDir)) {
    const arabicFiles = fs.readdirSync(arabicDir);
    const arabicWoff = arabicFiles.find((f) => f.includes('400-normal.woff') || f.endsWith('.woff'));
    if (arabicWoff) {
      fs.copyFileSync(
        path.join(arabicDir, arabicWoff),
        path.join(fontsDir, 'NotoSansArabic-Regular.woff')
      );
    }
  }
} catch (e) {
  console.warn('Warning copying Noto Sans Arabic:', e.message);
}

// 6. CJK (Chinese) fallback from @fontsource/noto-sans-sc
try {
  const scWoffPath = path.join(rootDir, 'node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-118-400-normal.woff');
  if (fs.existsSync(scWoffPath)) {
    fs.copyFileSync(scWoffPath, path.join(fontsDir, 'NotoSansSC-Regular.woff'));
  }
} catch (e) {
  console.warn('Warning copying Noto Sans SC:', e.message);
}

// 7. Inter Variable (Latin subset, woff2, < 120 KB)
try {
  const interWoff2 = path.join(rootDir, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2');
  if (fs.existsSync(interWoff2)) {
    fs.copyFileSync(interWoff2, path.join(fontsDir, 'Inter-Variable.woff2'));
    console.log('Copied Inter-Variable.woff2.');
  }
} catch (e) {
  console.warn('Warning copying Inter Variable:', e.message);
}

// 8. Copy versioned and unversioned pdf.worker
try {
  const pdfjsPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'node_modules/pdfjs-dist/package.json'), 'utf8'));
  const version = pdfjsPkg.version;
  const workerSrc = path.join(rootDir, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs');
  fs.copyFileSync(workerSrc, path.join(rootDir, 'public/pdf.worker.min.mjs'));
  fs.copyFileSync(workerSrc, path.join(rootDir, `public/pdf.worker-${version}.mjs`));
  console.log(`Copied pdf.worker-${version}.mjs and pdf.worker.min.mjs.`);
} catch (e) {
  console.warn('Warning copying pdf.worker:', e.message);
}

// 8. Copy qpdf.wasm
try {
  const qpdfSrc = path.join(rootDir, 'node_modules/pdfstudio/dist/wasm/qpdf.wasm');
  if (fs.existsSync(qpdfSrc)) {
    fs.copyFileSync(qpdfSrc, path.join(rootDir, 'public/qpdf.wasm'));
  }
} catch (e) {
  console.warn('Warning copying qpdf.wasm:', e.message);
}

console.log('Fonts populated successfully.');
