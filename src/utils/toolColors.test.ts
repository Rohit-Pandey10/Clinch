import { TOOLS } from '../data/tools';
import { getToolGradient, CATEGORY_GRADIENTS } from './toolColors';
import { ToolCategory } from '../types';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exit(1);
  }
  console.log(`PASS: ${message}`);
}

console.log('--- Running Tool Colors & Category Consistency Unit Tests ---');

// 1. Verify exact 5 category gradient definitions match specification
const EXPECTED_GRADIENTS: Record<ToolCategory, string> = {
  advanced: 'linear-gradient(180deg, #9B6BFF 0%, #6E45E0 100%)',
  optimize: 'linear-gradient(180deg, #5E6CFF 0%, #3F46D6 100%)',
  organize: 'linear-gradient(180deg, #4C9BFF 0%, #2D6BE0 100%)',
  convert: 'linear-gradient(180deg, #52D1C0 0%, #2AA698 100%)',
  edit: 'linear-gradient(180deg, #FFB044 0%, #E67E22 100%)',
};

for (const [cat, grad] of Object.entries(EXPECTED_GRADIENTS)) {
  assert(
    CATEGORY_GRADIENTS[cat as ToolCategory] === grad,
    `Category ${cat} gradient matches specification`
  );
}

// 2. Every single tool in TOOLS has a valid category from the 5 canonical categories (NEVER 'popular')
const VALID_CATEGORIES = new Set<string>(['organize', 'convert', 'edit', 'optimize', 'advanced']);

for (const tool of TOOLS) {
  assert(
    VALID_CATEGORIES.has(tool.category),
    `Tool "${tool.id}" has valid category "${tool.category}" (never "popular")`
  );

  // Assert tool color matches canonical category gradient
  const expectedGradient = CATEGORY_GRADIENTS[tool.category];
  const actualGradient = getToolGradient(tool.category);
  assert(
    actualGradient === expectedGradient,
    `Tool "${tool.id}" gradient matches canonical category gradient`
  );

  // Assert shortSubtitle exists and is <= 48 chars
  assert(
    typeof tool.shortSubtitle === 'string' && tool.shortSubtitle.length > 0,
    `Tool "${tool.id}" must have non-empty shortSubtitle`
  );
  assert(
    tool.shortSubtitle.length <= 48,
    `Tool "${tool.id}" shortSubtitle "${tool.shortSubtitle}" length is ${tool.shortSubtitle.length} (max 48)`
  );
}

// 3. Confirm popular tools are identified by isPopular, and their category is their genuine category
const compress = TOOLS.find(t => t.id === 'compress-pdf')!;
assert(compress.category === 'optimize', 'Compress PDF must have category optimize');
assert(compress.isPopular === true, 'Compress PDF must have isPopular true');
assert(getToolGradient(compress.category) === CATEGORY_GRADIENTS.optimize, 'Compress PDF gets optimize gradient');

const merge = TOOLS.find(t => t.id === 'merge-pdf')!;
assert(merge.category === 'organize', 'Merge PDF must have category organize');
assert(merge.isPopular === true, 'Merge PDF must have isPopular true');
assert(getToolGradient(merge.category) === CATEGORY_GRADIENTS.organize, 'Merge PDF gets organize gradient');

const pdfToJpg = TOOLS.find(t => t.id === 'pdf-to-jpg')!;
assert(pdfToJpg.category === 'convert', 'PDF to JPG must have category convert');
assert(pdfToJpg.isPopular === true, 'PDF to JPG must have isPopular true');
assert(getToolGradient(pdfToJpg.category) === CATEGORY_GRADIENTS.convert, 'PDF to JPG gets convert gradient');

console.log('All Tool Colors & Category Consistency unit tests passed successfully!');

