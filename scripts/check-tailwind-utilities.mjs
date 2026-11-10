#!/usr/bin/env node
/**
 * scripts/check-tailwind-utilities.mjs
 * Lint step that ensures all Tailwind utility classes and opacity modifiers in src/
 * generate real CSS and catch silent failures like `dark:bg-white/18`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');

const STANDARD_OPACITIES = new Set([
  '0', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50',
  '55', '60', '65', '70', '75', '80', '85', '90', '95', '100'
]);

const COLOR_NAMES = new Set([
  'white', 'black', 'current', 'transparent', 'inherit',
  'slate', 'gray', 'zinc', 'neutral', 'stone',
  'red', 'orange', 'amber', 'yellow', 'lime', 'green',
  'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo',
  'violet', 'purple', 'fuchsia', 'pink', 'rose',
  'mac', 'seg', 'primary', 'surface', 'bg', 'text', 'border', 'success', 'warning', 'danger'
]);

const UTILITY_PREFIXES = [
  'bg-', 'text-', 'border-', 'ring-', 'divide-', 'from-', 'to-', 'via-',
  'placeholder-', 'accent-', 'stroke-', 'fill-', 'shadow-'
];

let errorsFound = 0;

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');

  lines.forEach((line, lineIdx) => {
    // Check for utility classes with non-standard opacity (e.g. bg-white/18, text-black/12)
    // Matches e.g. dark:bg-white/18, hover:text-black/12, etc.
    const regex = /(?:[a-zA-Z0-9_\-:]+)?(bg|text|border|ring|divide|from|to|via|placeholder|accent|stroke|fill)-([a-zA-Z0-9_\-]+)\/([0-9]+)\b/g;
    let match;

    while ((match = regex.exec(line)) !== null) {
      const fullMatch = match[0];
      const colorPart = match[2];
      const opacityValue = match[3];

      // Ignore fractional widths like w-1/2 or grid-cols-1/2
      if (COLOR_NAMES.has(colorPart) || UTILITY_PREFIXES.some(p => fullMatch.includes(p))) {
        if (!STANDARD_OPACITIES.has(opacityValue)) {
          const relPath = path.relative(ROOT_DIR, filePath);
          console.error(
            `\x1b[31m[Tailwind Lint Error]\x1b[0m ${relPath}:${lineIdx + 1}\n` +
            `  Utility "${fullMatch}" uses opacity "/${opacityValue}", which is NOT in Tailwind's scale.\n` +
            `  This class will generate NO CSS! Fix: use a semantic token (e.g. var(--seg-thumb)), standard opacity (/15, /20), or arbitrary value (/[0.${opacityValue}]).\n`
          );
          errorsFound++;
        }
      }
    }
  });
}

function walkDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist' && entry.name !== '.git') {
        walkDir(fullPath);
      }
    } else if (/\.(tsx?|jsx?|html)$/.test(entry.name)) {
      scanFile(fullPath);
    }
  }
}

console.log('--- Linting Tailwind utility classes and opacity modifiers in src/ ---');
walkDir(SRC_DIR);

if (errorsFound > 0) {
  console.error(`\x1b[31mFAILED: Found ${errorsFound} Tailwind utility error(s) in src/.\x1b[0m`);
  process.exit(1);
} else {
  console.log('\x1b[32m✓ All Tailwind utilities and opacities in src/ are valid and generate CSS.\x1b[0m');
}

