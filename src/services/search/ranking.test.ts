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

    expect(filterByCategory(TOOLS, 'images').length).toBeGreaterThanOrEqual(4);
    expect(filterByCategory(TOOLS, 'video').map(t => t.id)).toEqual(['video-converter']);
    expect(filterByCategory(TOOLS, 'mac').map(t => t.id)).toEqual(['mac-files']);
  });

  it('finds all newly added Mac, Video, and Image Studio features by task & format', () => {
    expect(searchTools('heic').topHit?.id).toBe('mac-files');
    expect(searchTools('pages to pdf').topHit?.id).toBe('mac-files');
    expect(searchTools('icns').topHit?.id).toBe('mac-files');
    expect(searchTools('mp4').topHit?.id).toBe('video-converter');
    expect(searchTools('mov to mp4').topHit?.id).toBe('video-converter');
    expect(searchTools('extract audio').topHit?.id).toBe('video-converter');
    expect(searchTools('gif').topHit?.id).toBe('video-converter');
    expect(searchTools('resize').topHit?.id).toBe('resize-image');
    expect(searchTools('png to jpg').topHit?.id).toBe('convert-image');
    expect(searchTools('favicon').topHit?.id).toBe('convert-image');
    expect(searchTools('strip exif').topHit?.id).toBe('compress-image');
    expect(searchTools('crop image').topHit?.id).toBe('edit-image');
  });

  it('tolerates typos in format synonyms', () => {
    expect(searchTools('heci').allMatchingTools.some(t => t.id === 'mac-files')).toBe(true);
    expect(searchTools('vidio').allMatchingTools.some(t => t.id === 'video-converter')).toBe(true);
  });

  it('includes all tools including new features when search query is empty', () => {
    const emptyRes = searchTools('');
    expect(emptyRes.allMatchingTools.length).toBe(TOOLS.length);
    const ids = emptyRes.allMatchingTools.map(t => t.id);
    expect(ids).toContain('video-converter');
    expect(ids).toContain('mac-files');
    expect(ids).toContain('convert-image');
    expect(ids).toContain('resize-image');
    expect(ids).toContain('compress-image');
    expect(ids).toContain('edit-image');
  });
});
