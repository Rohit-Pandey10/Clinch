import { describe, it, expect } from 'vitest';
import { scoreTool, computeGhostCompletion, searchTools, filterByCategory } from './ranking';
import { TOOLS } from '../../data/tools';

describe('Ranking Module', () => {
  const compressTool = TOOLS.find(t => t.id === 'compress-pdf')!;
  const wordToPdfTool = TOOLS.find(t => t.id === 'word-to-pdf')!;
  const deletePagesTool = TOOLS.find(t => t.id === 'delete-pages')!;

  it('scores exact matches at 100', () => {
    expect(scoreTool(compressTool, 'Compress PDF')).toBe(100);
  });

  it('scores prefix matches at 80', () => {
    expect(scoreTool(compressTool, 'comp')).toBe(80);
  });

  it('scores keyword matches', () => {
    const wordScore = scoreTool(wordToPdfTool, 'doc');
    expect(wordScore).toBeGreaterThanOrEqual(35);
  });

  it('scores task phrase synonyms at 45', () => {
    expect(scoreTool(compressTool, 'make smaller')).toBe(45);
    expect(scoreTool(deletePagesTool, 'remove pages')).toBe(45);
  });

  it('scores typos at 20', () => {
    expect(scoreTool(compressTool, 'comprss')).toBe(20);
  });

  it('computes ghost completion remainder and display text', () => {
    const compCompletion = computeGhostCompletion('comp', compressTool);
    expect(compCompletion).not.toBeNull();
    expect(compCompletion!.remainder).toBe('ress PDF');
    expect(compCompletion!.displayText).toBe('ress PDF — Open');

    const fullCompletion = computeGhostCompletion('Compress PDF', compressTool);
    expect(fullCompletion).not.toBeNull();
    expect(fullCompletion!.remainder).toBe('');
    expect(fullCompletion!.displayText).toBe('— Open');
  });

  it('returns sorted search results', () => {
    const searchRes = searchTools('compress');
    expect(searchRes.allMatchingTools.length).toBeGreaterThan(0);
    expect(searchRes.topHit?.id).toBe('compress-pdf');
  });

  it('filters tools by category correctly', () => {
    const organizeTools = filterByCategory(TOOLS, 'organize');
    expect(organizeTools.length).toBeGreaterThan(0);
    expect(organizeTools.every(t => t.category === 'organize')).toBe(true);
  });
});
