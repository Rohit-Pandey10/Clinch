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
    const relPath = path.relative(ROOT_DIR, filePath);

    // Guard 1: Forbid text-[Npx] in components
    const pxFontRegex = /\btext-\[([0-9]+(\.[0-9]+)?)px\]/g;
    let pxMatch;
    while ((pxMatch = pxFontRegex.exec(line)) !== null) {
      console.error(
        `\x1b[31m[Typography Lint Error]\x1b[0m ${relPath}:${lineIdx + 1}\n` +
        `  Arbitrary pixel font size "${pxMatch[0]}" is forbidden!\n` +
        `  Use rem-based typography scale (e.g. text-xs, text-sm, text-[0.9375rem], text-[1.25rem], etc.).\n`
      );
      errorsFound++;
    }

    // Guard 2: Forbid font-size below 0.75rem (12px) in src/
    const remFontRegex = /\btext-\[([0-9]+(\.[0-9]+)?)rem\]/g;
    let remMatch;
    while ((remMatch = remFontRegex.exec(line)) !== null) {
      const remVal = parseFloat(remMatch[1]);
      if (remVal < 0.75) {
        console.error(
          `\x1b[31m[Typography Lint Error]\x1b[0m ${relPath}:${lineIdx + 1}\n` +
          `  Font size "${remMatch[0]}" is below the minimum allowed scale 0.75rem (12px)!\n`
        );
        errorsFound++;
      }
    }

    // Guard 3: Forbid raw colours outside tokens.css and components
    const isComponentOrPage = (relPath.includes('src/components') || relPath.includes('src/pages') || relPath.includes('src/layouts'))
      && !relPath.includes('SpotlightIcons.tsx')
      && !relPath.includes('.test.')
      && !relPath.includes('.spec.');

    if (isComponentOrPage) {
      const rawColorRegex = /(?:bg|text|border|ring)-\[#[0-9a-fA-F]{3,8}\]|(?:bg|text|border|ring)-(?:white|black)\/[0-9]+/g;
      let rawColorMatch;
      while ((rawColorMatch = rawColorRegex.exec(line)) !== null) {
        console.error(
          `\x1b[31m[Color Token Lint Error]\x1b[0m ${relPath}:${lineIdx + 1}\n` +
          `  Raw colour utility "${rawColorMatch[0]}" is forbidden outside tokens.css!\n` +
          `  Use semantic CSS variables or tokens from src/styles/tokens.css.\n`
        );
        errorsFound++;
      }
    }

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

