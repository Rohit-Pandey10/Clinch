import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function getLuminance(hexStr: string): number {
  const h = hexStr.replace('#', '').trim();
  const r = parseInt(h.substring(0, 2), 16) / 255;
  const g = parseInt(h.substring(2, 4), 16) / 255;
  const b = parseInt(h.substring(4, 6), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseTokensCss(cssContent: string) {
  const rootMatch = cssContent.match(/:root\s*\{([^}]+)\}/);
  const darkMatch = cssContent.match(/\.dark\s*\{([^}]+)\}/);

  const extractVars = (block: string): Record<string, string> => {
    const vars: Record<string, string> = {};
    const lines = block.split('\n');
    for (const line of lines) {
      const match = line.match(/--([a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{6})/);
      if (match) {
        vars[`--${match[1]}`] = match[2];
      }
    }
    return vars;
  };

  return {
    light: extractVars(rootMatch ? rootMatch[1] : ''),
    dark: extractVars(darkMatch ? darkMatch[1] : ''),
  };
}

describe('Guard 7(a): Tokens Contrast & Structure Suite', () => {
  const tokensPath = path.resolve(__dirname, 'tokens.css');
  const tokensContent = fs.readFileSync(tokensPath, 'utf8');
  const { light, dark } = parseTokensCss(tokensContent);

  it('declares color-scheme for both themes', () => {
    expect(tokensContent).toContain('color-scheme: light');
    expect(tokensContent).toContain('color-scheme: dark');
  });

  it('defines all required surfaces and brand tokens in light and dark', () => {
    const required = [
      '--bg-canvas',
      '--bg-window',
      '--bg-sidebar',
      '--bg-card',
      '--text-1',
      '--text-2',
      '--text-3',
      '--border',
      '--border-strong',
      '--primary',
      '--primary-fg',
      '--accent-text',
      '--cat-organize',
      '--cat-convert',
      '--cat-edit',
      '--cat-optimize',
      '--success-fg',
      '--warning-fg',
      '--warning-bg',
      '--danger-fg',
      '--focus-ring',
    ];

    for (const token of required) {
      expect(light[token], `Light token ${token} must be defined`).toBeDefined();
      expect(dark[token], `Dark token ${token} must be defined`).toBeDefined();
    }
  });

  it('asserts WCAG AA contrast >= 4.5 for text pairs in Light theme', () => {
    const surfaces = [light['--bg-window'], light['--bg-sidebar'], light['--bg-card'], light['--bg-canvas']];
    
    // text-1 and text-2 against all light surfaces
    for (const surface of surfaces) {
      expect(getContrastRatio(light['--text-1'], surface)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(light['--text-2'], surface)).toBeGreaterThanOrEqual(4.5);
    }

    // text-3 against window and sidebar
    expect(getContrastRatio(light['--text-3'], light['--bg-window'])).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(light['--text-3'], light['--bg-sidebar'])).toBeGreaterThanOrEqual(4.5);

    // primary button text on primary fill
    expect(getContrastRatio(light['--primary-fg'], light['--primary'])).toBeGreaterThanOrEqual(4.5);

    // accent text on card/window
    expect(getContrastRatio(light['--accent-text'], light['--bg-window'])).toBeGreaterThanOrEqual(4.5);

    // warning text on warning bg
    expect(getContrastRatio(light['--warning-fg'], light['--warning-bg'])).toBeGreaterThanOrEqual(4.5);

    // danger text on window/card
    expect(getContrastRatio(light['--danger-fg'], light['--bg-window'])).toBeGreaterThanOrEqual(4.5);

    // success text on window/card
    expect(getContrastRatio(light['--success-fg'], light['--bg-window'])).toBeGreaterThanOrEqual(4.5);
  });

  it('asserts WCAG AA contrast >= 4.5 for text pairs in Dark theme', () => {
    const surfaces = [dark['--bg-window'], dark['--bg-sidebar'], dark['--bg-card'], dark['--bg-canvas']];
    
    // text-1 and text-2 against all dark surfaces
    for (const surface of surfaces) {
      expect(getContrastRatio(dark['--text-1'], surface)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(dark['--text-2'], surface)).toBeGreaterThanOrEqual(4.5);
    }

    // text-3 against window and card
    expect(getContrastRatio(dark['--text-3'], dark['--bg-window'])).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(dark['--text-3'], dark['--bg-card'])).toBeGreaterThanOrEqual(4.5);

    // primary button text on primary fill
    expect(getContrastRatio(dark['--primary-fg'], dark['--primary'])).toBeGreaterThanOrEqual(4.5);

    // accent text on card/window
    expect(getContrastRatio(dark['--accent-text'], dark['--bg-card'])).toBeGreaterThanOrEqual(4.5);

    // warning text on warning bg
    expect(getContrastRatio(dark['--warning-fg'], dark['--warning-bg'])).toBeGreaterThanOrEqual(4.5);

    // danger text on window/card
    expect(getContrastRatio(dark['--danger-fg'], dark['--bg-card'])).toBeGreaterThanOrEqual(4.5);

    // success text on window/card
    expect(getContrastRatio(dark['--success-fg'], dark['--bg-card'])).toBeGreaterThanOrEqual(4.5);
  });

  it('asserts graphical contrast >= 3.0 for control borders and category icons in both themes', () => {
    // Light control borders
    expect(getContrastRatio(light['--border-strong'], light['--bg-window'])).toBeGreaterThanOrEqual(3.0);
    expect(getContrastRatio(light['--border-strong'], light['--bg-card'])).toBeGreaterThanOrEqual(3.0);

    // Dark control borders
    expect(getContrastRatio(dark['--border-strong'], dark['--bg-window'])).toBeGreaterThanOrEqual(3.0);
    expect(getContrastRatio(dark['--border-strong'], dark['--bg-card'])).toBeGreaterThanOrEqual(3.0);

    // Light Category Icons on card/window
    expect(getContrastRatio(light['--cat-organize'], light['--bg-card'])).toBeGreaterThanOrEqual(3.0);
    expect(getContrastRatio(light['--cat-convert'], light['--bg-card'])).toBeGreaterThanOrEqual(3.0);
    expect(getContrastRatio(light['--cat-edit'], light['--bg-card'])).toBeGreaterThanOrEqual(3.0);
    expect(getContrastRatio(light['--cat-optimize'], light['--bg-card'])).toBeGreaterThanOrEqual(3.0);

    // Dark Category Icons on card
    expect(getContrastRatio(dark['--cat-organize'], dark['--bg-card'])).toBeGreaterThanOrEqual(3.0);
    expect(getContrastRatio(dark['--cat-convert'], dark['--bg-card'])).toBeGreaterThanOrEqual(3.0);
    expect(getContrastRatio(dark['--cat-edit'], dark['--bg-card'])).toBeGreaterThanOrEqual(3.0);
    expect(getContrastRatio(dark['--cat-optimize'], dark['--bg-card'])).toBeGreaterThanOrEqual(3.0);
  });
});
