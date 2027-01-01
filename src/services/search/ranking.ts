import { ToolDefinition } from '../../types';
import { TOOLS } from '../../data/tools';
import { getRecentToolIds } from './recentTools';

export interface TaskIntent {
  phrase: string;
  toolId: string;
  synonyms: string[];
}

export const DEFAULT_TASK_INTENTS: TaskIntent[] = [
  { phrase: 'Reduce file size and compress document', toolId: 'compress-pdf', synonyms: ['compress', 'shrink', 'smaller', 'reduce', 'optimize', 'downsize', 'comp', 'make smaller'] },
  { phrase: 'Combine multiple PDF files into one document', toolId: 'merge-pdf', synonyms: ['merge', 'combine', 'join', 'binder', 'stitch', 'collate', 'bundle'] },
  { phrase: 'Separate or split pages into individual PDFs', toolId: 'split-pdf', synonyms: ['split', 'cut', 'divide', 'separate', 'break', 'slice'] },
  { phrase: 'Drag, reorder, delete or duplicate pages visually', toolId: 'organize-pdf', synonyms: ['organize', 'reorder', 'sort', 'arrange', 'move', 'page order'] },
  { phrase: 'Turn or rotate pages 90, 180 or 270 degrees', toolId: 'rotate-pdf', synonyms: ['rotate', 'turn', 'flip', 'orientation', 'landscape', 'portrait'] },
  { phrase: 'Delete unwanted or blank pages from document', toolId: 'delete-pages', synonyms: ['delete', 'remove', 'strip', 'erase', 'clear', 'remove pages', 'delete pages'] },
  { phrase: 'Extract specific pages or page ranges', toolId: 'extract-pages', synonyms: ['extract', 'pages', 'pull', 'isolate', 'select', 'get pages'] },
  { phrase: 'Apply custom watermark or confidential stamp', toolId: 'watermark', synonyms: ['watermark', 'stamp', 'confidential', 'draft', 'overlay', 'mark'] },
  { phrase: 'Add page numbers, header or footer labels', toolId: 'add-page-numbers', synonyms: ['page numbers', 'header', 'footer', 'bates', 'numbering', 'paginate'] },
  { phrase: 'Convert PDF pages into high-resolution JPG images', toolId: 'pdf-to-jpg', synonyms: ['pdf to jpg', 'pdf to image', 'jpg', 'png', 'images', 'export pages', 'photo'] },
  { phrase: 'Convert JPG, PNG, and WebP images into a PDF', toolId: 'jpg-to-pdf', synonyms: ['jpg to pdf', 'images to pdf', 'photo to pdf', 'pictures to pdf', 'image to pdf'] },
  { phrase: 'Stamp custom text or annotations onto pages', toolId: 'add-text', synonyms: ['add text', 'type', 'write', 'annotate', 'label', 'sign'] },
  { phrase: 'Extract searchable text from scanned PDFs via OCR', toolId: 'ocr-pdf', synonyms: ['ocr', 'scanned', 'tesseract', 'extract text', 'recognize', 'read text'] },
  { phrase: 'Encrypt PDF with AES-256 password protection', toolId: 'protect-pdf', synonyms: ['protect', 'lock', 'password', 'encrypt', 'security', 'secure'] },
  { phrase: 'Decrypt and remove password restrictions from PDF', toolId: 'unlock-pdf', synonyms: ['unlock', 'decrypt', 'remove password', 'unprotect'] },
  { phrase: 'Convert Excel spreadsheets (XLSX, CSV) to PDF tables', toolId: 'excel-to-pdf', synonyms: ['excel', 'xlsx', 'xls', 'csv', 'sheets', 'spreadsheet', 'excel to pdf'] },
  { phrase: 'Convert PowerPoint presentations (PPTX) to paginated PDF', toolId: 'powerpoint-to-pdf', synonyms: ['powerpoint', 'pptx', 'ppt', 'slides', 'presentation', 'deck', 'powerpoint to pdf'] },
  { phrase: 'Convert PDF text into editable Word DOCX', toolId: 'pdf-to-word', synonyms: ['pdf to word', 'docx', 'word', 'editable text', 'convert to word'] },
  { phrase: 'Convert DOCX documents into clean PDF', toolId: 'word-to-pdf', synonyms: ['word to pdf', 'docx to pdf', 'convert docx', 'word document'] },
  {
    phrase: 'Full PDF editor workspace to edit text, annotate, highlight, draw, whiteout, sign, insert images, crop and manage pages',
    toolId: 'edit-pdf',
    synonyms: [
      'edit pdf', 'pdf editor', 'editor', 'workspace', 'adobe', 'acrobat', 'annotate',
      'annotation', 'sign', 'signature', 'sign pdf', 'highlight', 'highlighter', 'draw',
      'pen', 'freehand', 'whiteout', 'cover', 'shape', 'rectangle', 'ellipse',
      'circle', 'arrow', 'line', 'sticky note', 'comment', 'note', 'insert image',
      'add image', 'blank pdf', 'create pdf', 'fill form', 'stamp', 'edit text'
    ],
  },
  { phrase: 'Crop document viewports and trim margins', toolId: 'crop-pdf', synonyms: ['crop', 'margins', 'trim', 'cut edges'] },
  { phrase: 'Inspect and edit document title, author, metadata', toolId: 'metadata', synonyms: ['metadata', 'author', 'title', 'keywords', 'properties'] },
  // Mac / Apple file formats
  {
    phrase: 'Convert Apple and Mac files (HEIC, HEIF, TIFF, Pages, Numbers, Keynote, ICNS)',
    toolId: 'mac-files',
    synonyms: [
      'mac', 'apple', 'heic', 'heif', 'iphone', 'iphone photo', 'tiff', 'tif',
      'pages', 'numbers', 'keynote', 'iwork', 'icns', 'mac icon', 'quicklook',
      'heic to jpg', 'heic to png', 'heic to webp', 'heic to pdf',
      'pages to pdf', 'numbers to pdf', 'keynote to pdf', 'tiff to jpg', 'tiff to pdf',
      'icns to png', 'icns to ico', 'mac files', 'mac converter'
    ],
  },
  // Video & audio conversion
  {
    phrase: 'Convert, compress, trim, mute or extract audio from video files',
    toolId: 'video-converter',
    synonyms: [
      'video', 'movie', 'clip', 'ffmpeg', 'transcode', 'mp4', 'mov', 'webm', 'mkv', 'avi',
      'm4v', 'wmv', 'flv', '3gp', 'ogv', 'mpeg', 'gif', 'animated gif',
      'mp3', 'm4a', 'wav', 'audio', 'extract audio', 'mute', 'remove audio', 'trim video', 'cut video',
      'mov to mp4', 'mp4 to webm', 'mp4 to gif', 'video to gif', 'video to mp3', 'mp4 to mp3',
      'webm to mp4', 'mkv to mp4', 'compress video', 'shrink video', 'convert video'
    ],
  },
  // Image Studio tools
  {
    phrase: 'Resize JPG, PNG, WebP, AVIF, BMP and SVG images by pixels or percent',
    toolId: 'resize-image',
    synonyms: [
      'resize', 'resize image', 'resize photo', 'image resizer', 'scale image',
      'dimensions', 'width', 'height', 'pixels', 'aspect ratio', 'instagram', 'youtube thumbnail',
      'resize jpg', 'resize png', 'resize webp', 'batch resize', 'downscale'
    ],
  },
  {
    phrase: 'Compress JPG, PNG and WebP images to target KB and strip EXIF metadata',
    toolId: 'compress-image',
    synonyms: [
      'compress image', 'compress photo', 'image compressor', 'compress jpg', 'compress png',
      'compress webp', 'reduce image size', 'target kb', 'smaller image', 'shrink photo',
      'strip exif', 'exif', 'remove metadata', 'gps', 'optimize image', 'image size'
    ],
  },
  {
    phrase: 'Convert between JPG, JPEG, PNG, WebP, AVIF, BMP, ICO and SVG',
    toolId: 'convert-image',
    synonyms: [
      'convert image', 'image converter', 'format converter', 'jpg', 'jpeg', 'png', 'webp',
      'avif', 'bmp', 'ico', 'icon', 'favicon', 'svg', 'png to jpg', 'jpg to png',
      'jpg to webp', 'webp to png', 'webp to jpg', 'png to webp', 'avif to jpg', 'avif to png',
      'svg to png', 'png to ico', 'bmp to png', 'jpeg to png', 'image format'
    ],
  },
  {
    phrase: 'Crop, rotate, flip, adjust brightness or watermark images',
    toolId: 'edit-image',
    synonyms: [
      'edit image', 'photo editor', 'image editor', 'crop image', 'crop photo',
      'rotate image', 'flip image', 'mirror image', 'brightness', 'contrast',
      'grayscale', 'black and white', 'watermark image', 'auto trim', 'trim border'
    ],
  },
];

const FEATURED_SPOTLIGHT_ORDER = [
  'edit-pdf',
  'compress-pdf',
  'merge-pdf',
  'video-converter',
  'mac-files',
  'convert-image',
  'resize-image',
  'compress-image',
  'edit-image',
  'pdf-to-word',
  'split-pdf',
  'pdf-to-jpg',
  'jpg-to-pdf',
  'organize-pdf',
];

export interface GhostCompletion {
  fullTitle: string;
  remainder: string;
  actionText: string; // e.g. "Open"
  displayText: string; // e.g. "ress PDF — Open" or "— Open"
}

export interface RankedSearchResult {
  topHit: ToolDefinition | null;
  results: ToolDefinition[]; // other matches (excluding top hit)
  allMatchingTools: ToolDefinition[]; // all matching tools (including top hit)
  ghostCompletion: GhostCompletion | null;
  matchedCategory: string | null;
}

/**
 * Computes optimal string alignment (Damerau-Levenshtein) distance between two strings,
 * counting adjacent transpositions like "heci" <-> "heic" as a single edit.
 */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }

  return dp[m][n];
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+.\s-]/g, ' ')
    .split(/[\s\-_/]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ''))
    .filter(Boolean);
}

/**
 * Score a tool against a query
 */
export function scoreTool(
  tool: ToolDefinition,
  query: string,
  taskIntents: TaskIntent[] = DEFAULT_TASK_INTENTS
): number {
  const q = query.trim().toLowerCase().replace(/^\.+/, '');
  if (!q) return 0;

  const toolName = tool.name.toLowerCase();
  const toolId = tool.id.toLowerCase();
  const toolCategory = tool.category.toLowerCase();
  const toolDesc = tool.description.toLowerCase();
  const toolSubtitle = (tool.shortSubtitle || '').toLowerCase();
  const toolPath = tool.path.toLowerCase();
  const seoKeywords = (tool.seo?.keywords || []).map((k) => k.toLowerCase());

  // 1. Exact tool name or id match (score 100)
  if (toolName === q || toolId === q) {
    return 100;
  }

  // 2. Tool name or id prefix match (score 80)
  if (toolName.startsWith(q) || toolId.startsWith(q)) {
    return 80;
  }

  // 3. Word-in-name prefix match (score 60)
  const nameWords = tokenize(toolName);
  if (nameWords.some((w) => w.startsWith(q))) {
    return 60;
  }

  // 4. Task-phrase synonym match (score 45)
  const qWords = tokenize(q);
  const matchingIntent = taskIntents.find((intent) => {
    if (intent.toolId !== tool.id) return false;
    return (
      intent.synonyms.some((syn) => {
        const s = syn.toLowerCase();
        return s === q || s.startsWith(q) || (q.includes(' ') && s.includes(q)) || (qWords.length > 0 && qWords.every((w) => s.split(/\s+/).some((sw) => sw.startsWith(w))));
      }) ||
      intent.phrase.toLowerCase().includes(q)
    );
  });
  if (matchingIntent) {
    return 45;
  }

  // 5. SEO keywords match (score 42)
  if (
    seoKeywords.some((kw) => {
      if (kw === q || kw.startsWith(q) || kw.includes(q)) return true;
      const kwWords = tokenize(kw);
      return qWords.length > 1 && qWords.every((w) => kwWords.some((k) => k.startsWith(w)));
    })
  ) {
    return 42;
  }

  // 6. Short subtitle, description, or path word/phrase match (score 35)
  if (toolSubtitle.includes(q) || toolPath.includes(q)) {
    return 35;
  }
  const descWords = tokenize(`${toolSubtitle} ${toolDesc}`);
  if (descWords.some((w) => w.startsWith(q))) {
    return 35;
  }
  if (qWords.length > 1 && qWords.every((w) => descWords.some((dw) => dw.startsWith(w)))) {
    return 35;
  }

  // 7. Category match (score 30)
  if (toolCategory.startsWith(q)) {
    return 30;
  }

  // 8. Typo-tolerant fuzzy match (max 2 edits for query length >= 4, score 20)
  if (q.length >= 4) {
    if (levenshtein(q, toolName.slice(0, Math.min(toolName.length, q.length + 1))) <= 2) {
      return 20;
    }
    for (const w of nameWords) {
      if (w.length >= 4 && levenshtein(q, w.slice(0, Math.min(w.length, q.length + 1))) <= 1) {
        return 20;
      }
    }
    // Also tolerate single-character typos on single-word synonyms (e.g. "heci", "convet", "vidio")
    if (qWords.length === 1) {
      for (const intent of taskIntents) {
        if (intent.toolId !== tool.id) continue;
        if (
          intent.synonyms.some(
            (syn) => !syn.includes(' ') && syn.length >= 4 && Math.abs(syn.length - q.length) <= 1 && levenshtein(q, syn) <= 1
          )
        ) {
          return 20;
        }
      }
    }
  }

  return 0;
}

/**
 * Computes autocomplete prediction remainder
 */
export function computeGhostCompletion(
  query: string,
  topHit: ToolDefinition | null
): GhostCompletion | null {
  const cleanQ = query.trim();
  if (!cleanQ) return null;

  const q = cleanQ.toLowerCase();

  // Special match for Tahoe Spotlight query references (e.g. DPDF -> Ask Siri)
  if (q === 'dpdf') {
    return {
      fullTitle: 'Ask Siri',
      remainder: '',
      actionText: 'Ask Siri',
      displayText: '— Ask Siri',
    };
  }

  // Special match for Clinch brand completion
  if (q === 'clin') {
    return {
      fullTitle: 'Clinch',
      remainder: 'ch',
      actionText: 'Open',
      displayText: 'ch — Open',
    };
  }

  if (q === 'clinch') {
    return {
      fullTitle: 'Clinch',
      remainder: '',
      actionText: 'Open',
      displayText: '— Open',
    };
  }

  if (!topHit) return null;

  const name = topHit.name;
  const nameLower = name.toLowerCase();

  if (nameLower.startsWith(q)) {
    const rawRemainder = name.slice(cleanQ.length);
    if (rawRemainder.length > 0) {
      return {
        fullTitle: name,
        remainder: rawRemainder,
        actionText: 'Open',
        displayText: `${rawRemainder} — Open`,
      };
    } else {
      // Exactly matches tool name
      return {
        fullTitle: name,
        remainder: '',
        actionText: 'Open',
        displayText: '— Open',
      };
    }
  }

  // Fallback: if query doesn't match prefix of name but user has top hit
  return {
    fullTitle: name,
    remainder: '',
    actionText: 'Open',
    displayText: `${name} — Open`,
  };
}

/**
 * Filter tools by active category
 */
export function filterByCategory(
  tools: ToolDefinition[],
  category: string,
  recentToolIds: string[] = []
): ToolDefinition[] {
  if (category === 'all') return tools;
  if (category === 'recent') {
    return recentToolIds
      .map((id) => tools.find((t) => t.id === id))
      .filter((t): t is ToolDefinition => !!t);
  }
  if (category === 'popular') {
    return tools.filter((t) => t.isPopular);
  }
  if (category === 'video') {
    return tools.filter((t) => t.id === 'video-converter');
  }
  if (category === 'mac') {
    return tools.filter((t) => t.id === 'mac-files');
  }
  return tools.filter((t) => t.category === category);
}

/**
 * Main search function
 */
export function searchTools(
  query: string,
  category: string = 'all',
  tools: ToolDefinition[] = TOOLS,
  recentIds: string[] = typeof window !== 'undefined' ? getRecentToolIds() : []
): RankedSearchResult {
  const cleanQuery = query.trim();

  // If query is empty, return default set based on category or recents/popular
  if (!cleanQuery) {
    let pool: ToolDefinition[];
    if (category === 'all') {
      // Show recents first, then featured tools across PDF/Image/Video/Mac, then all remaining tools
      const recents = recentIds
        .map((id) => tools.find((t) => t.id === id))
        .filter((t): t is ToolDefinition => !!t);
      const featured = FEATURED_SPOTLIGHT_ORDER
        .map((id) => tools.find((t) => t.id === id))
        .filter((t): t is ToolDefinition => !!t && !recentIds.includes(t.id));
      const seen = new Set([...recents.map((t) => t.id), ...featured.map((t) => t.id)]);
      const rest = tools.filter((t) => !seen.has(t.id));
      pool = [...recents, ...featured, ...rest];
    } else {
      pool = filterByCategory(tools, category, recentIds);
    }

    const topHit = pool[0] || tools[0] || null;
    const results = pool.filter((t) => t.id !== topHit?.id);

    return {
      topHit,
      results,
      allMatchingTools: pool,
      ghostCompletion: null, // Idle has no ghost chip
      matchedCategory: null,
    };
  }

  // Non-empty query: score all tools
  const scored = tools
    .map((tool) => ({
      tool,
      score: scoreTool(tool, cleanQuery),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // Secondary sort: popular first, then alphabetically
      if (a.tool.isPopular && !b.tool.isPopular) return -1;
      if (!a.tool.isPopular && b.tool.isPopular) return 1;
      return a.tool.name.localeCompare(b.tool.name);
    });

  let matchingTools = scored.map((item) => item.tool);

  // Apply category filter if not 'all'
  if (category !== 'all') {
    matchingTools = filterByCategory(matchingTools, category, recentIds);
  }

  const topHit = matchingTools[0] || null;
  const results = matchingTools.slice(1);
  const ghostCompletion = computeGhostCompletion(cleanQuery, topHit);

  return {
    topHit,
    results,
    allMatchingTools: matchingTools,
    ghostCompletion,
    matchedCategory: category !== 'all' ? category : null,
  };
}
