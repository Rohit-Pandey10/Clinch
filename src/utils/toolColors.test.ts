import { describe, it, expect } from 'vitest';
import { TOOLS } from '../data/tools';
import { getCategoryTokens, CATEGORY_TOKENS } from './toolColors';
import { ToolCategory } from '../types';

describe('Tool Colors & Category Consistency', () => {
  it('matches category token specification', () => {
    const categories: ToolCategory[] = ['organize', 'convert', 'edit', 'optimize-secure', 'images'];
    for (const cat of categories) {
      const tokens = CATEGORY_TOKENS[cat];
      expect(tokens.fg).toBe(`var(--cat-${cat === 'optimize-secure' ? 'optimize' : cat})`);
      expect(tokens.bg).toBe(`var(--cat-${cat === 'optimize-secure' ? 'optimize' : cat}-bg)`);
    }
  });

  it('verifies all tools have canonical categories and matching tokens', () => {
    const VALID_CATEGORIES = new Set<string>(['organize', 'convert', 'edit', 'optimize-secure', 'images']);

    for (const tool of TOOLS) {
      expect(VALID_CATEGORIES.has(tool.category)).toBe(true);
      const tokens = getCategoryTokens(tool.category);
      expect(tokens).toBeDefined();
      expect(typeof tool.shortSubtitle).toBe('string');
      expect(tool.shortSubtitle.length).toBeGreaterThan(0);
      expect(tool.shortSubtitle.length).toBeLessThanOrEqual(48);
    }
  });
});
