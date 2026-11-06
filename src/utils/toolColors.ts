import { ToolCategory } from '../types';

export const CATEGORY_GRADIENTS: Record<ToolCategory, string> = {
  advanced: 'linear-gradient(180deg, #9B6BFF 0%, #6E45E0 100%)',
  optimize: 'linear-gradient(180deg, #5E6CFF 0%, #3F46D6 100%)',
  organize: 'linear-gradient(180deg, #4C9BFF 0%, #2D6BE0 100%)',
  convert: 'linear-gradient(180deg, #52D1C0 0%, #2AA698 100%)',
  edit: 'linear-gradient(180deg, #FFB044 0%, #E67E22 100%)',
};

export const CATEGORY_COLORS: Record<ToolCategory, string> = {
  organize: '#2D6BE0',
  convert: '#2AA698',
  edit: '#E67E22',
  optimize: '#3F46D6',
  advanced: '#6E45E0',
};

/**
 * Returns the canonical two-stop gradient for a tool based strictly on its registry category.
 * Organize = blue, Convert = teal, Edit = orange, Optimize = indigo, Advanced = purple.
 */
export function getToolGradient(category: string): string {
  const cat = (category || '').toLowerCase() as ToolCategory;
  return CATEGORY_GRADIENTS[cat] || CATEGORY_GRADIENTS.organize;
}

/**
 * Returns the canonical tint color for a category icon.
 */
export function getCategoryColor(category: string): string {
  const cat = (category || '').toLowerCase() as ToolCategory;
  return CATEGORY_COLORS[cat] || CATEGORY_COLORS.organize;
}
