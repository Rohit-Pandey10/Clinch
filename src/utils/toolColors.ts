import { ToolCategory } from '../types';

export interface CategoryTokenSet {
  fg: string;
  bg: string;
  fgClass: string;
  bgClass: string;
}

export const CATEGORY_TOKENS: Record<ToolCategory, CategoryTokenSet> = {
  organize: {
    fg: 'var(--cat-organize)',
    bg: 'var(--cat-organize-bg)',
    fgClass: 'text-[var(--cat-organize)]',
    bgClass: 'bg-[var(--cat-organize-bg)]',
  },
  convert: {
    fg: 'var(--cat-convert)',
    bg: 'var(--cat-convert-bg)',
    fgClass: 'text-[var(--cat-convert)]',
    bgClass: 'bg-[var(--cat-convert-bg)]',
  },
  edit: {
    fg: 'var(--cat-edit)',
    bg: 'var(--cat-edit-bg)',
    fgClass: 'text-[var(--cat-edit)]',
    bgClass: 'bg-[var(--cat-edit-bg)]',
  },
  'optimize-secure': {
    fg: 'var(--cat-optimize)',
    bg: 'var(--cat-optimize-bg)',
    fgClass: 'text-[var(--cat-optimize)]',
    bgClass: 'bg-[var(--cat-optimize-bg)]',
  },
  images: {
    fg: 'var(--cat-images)',
    bg: 'var(--cat-images-bg)',
    fgClass: 'text-[var(--cat-images)]',
    bgClass: 'bg-[var(--cat-images-bg)]',
  },
};

/**
 * Legacy compatibility gradient map pointing to flat tinted tokens
 */
export const CATEGORY_GRADIENTS: Record<ToolCategory, string> = {
  organize: 'var(--cat-organize-bg)',
  convert: 'var(--cat-convert-bg)',
  edit: 'var(--cat-edit-bg)',
  'optimize-secure': 'var(--cat-optimize-bg)',
  images: 'var(--cat-images-bg)',
};

export const CATEGORY_COLORS: Record<ToolCategory, string> = {
  organize: 'var(--cat-organize)',
  convert: 'var(--cat-convert)',
  edit: 'var(--cat-edit)',
  'optimize-secure': 'var(--cat-optimize)',
  images: 'var(--cat-images)',
};

/**
 * Returns the canonical flat token classes for a category tile.
 */
export function getCategoryTokens(category: string): CategoryTokenSet {
  const cat = (category || '').toLowerCase() as ToolCategory;
  return CATEGORY_TOKENS[cat] || CATEGORY_TOKENS.organize;
}

/**
 * Backward-compatible helper for category color token
 */
export function getCategoryColor(category: string): string {
  const cat = (category || '').toLowerCase() as ToolCategory;
  return (CATEGORY_TOKENS[cat] || CATEGORY_TOKENS.organize).fg;
}

export function getToolGradient(category: string): string {
  const cat = (category || '').toLowerCase() as ToolCategory;
  return (CATEGORY_TOKENS[cat] || CATEGORY_TOKENS.organize).bg;
}
