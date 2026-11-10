import { describe, it, expect } from 'vitest';
import { TOOLS } from '../data/tools';
import { getToolGradient, CATEGORY_GRADIENTS } from './toolColors';
import { ToolCategory } from '../types';

describe('Tool Colors & Category Consistency', () => {
  const EXPECTED_GRADIENTS: Record<ToolCategory, string> = {
    advanced: 'linear-gradient(180deg, #9B6BFF 0%, #6E45E0 100%)',
    optimize: 'linear-gradient(180deg, #5E6CFF 0%, #3F46D6 100%)',
    organize: 'linear-gradient(180deg, #4C9BFF 0%, #2D6BE0 100%)',
    convert: 'linear-gradient(180deg, #52D1C0 0%, #2AA698 100%)',
    edit: 'linear-gradient(180deg, #FFB044 0%, #E67E22 100%)',
  };

  it('matches category gradient specification', () => {
    for (const [cat, grad] of Object.entries(EXPECTED_GRADIENTS)) {
      expect(CATEGORY_GRADIENTS[cat as ToolCategory]).toBe(grad);
    }
  });

  it('verifies all tools have canonical categories and matching gradients', () => {
    const VALID_CATEGORIES = new Set<string>(['organize', 'convert', 'edit', 'optimize', 'advanced']);

    for (const tool of TOOLS) {
      expect(VALID_CATEGORIES.has(tool.category)).toBe(true);
      expect(getToolGradient(tool.category)).toBe(CATEGORY_GRADIENTS[tool.category]);
      expect(typeof tool.shortSubtitle).toBe('string');
      expect(tool.shortSubtitle.length).toBeGreaterThan(0);
      expect(tool.shortSubtitle.length).toBeLessThanOrEqual(48);
    }
  });
});
