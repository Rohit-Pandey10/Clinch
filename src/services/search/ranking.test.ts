import { scoreTool, computeGhostCompletion, searchTools, filterByCategory } from './ranking';
import { TOOLS } from '../../data/tools';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exit(1);
  }
  console.log(`PASS: ${message}`);
}

console.log('--- Running Ranking Module Unit Tests ---');

// 1. Exact match
const compressTool = TOOLS.find(t => t.id === 'compress-pdf')!;
const exactScore = scoreTool(compressTool, 'Compress PDF');
assert(exactScore === 100, `Exact match score should be 100, got ${exactScore}`);

// 2. Prefix match
const prefixScore = scoreTool(compressTool, 'comp');
assert(prefixScore === 80, `Prefix match score should be 80, got ${prefixScore}`);

// 3. Word-in-name prefix match
const wordToPdfTool = TOOLS.find(t => t.id === 'word-to-pdf')!;
const wordScore = scoreTool(wordToPdfTool, 'doc');
assert(wordScore === 80 || wordScore >= 35, `Keyword match score should be >0, got ${wordScore}`);

// 4. Task phrase synonym match
const taskScore = scoreTool(compressTool, 'make smaller');
assert(taskScore === 45, `Task synonym score should be 45, got ${taskScore}`);

const deletePagesTool = TOOLS.find(t => t.id === 'delete-pages')!;
const removePagesScore = scoreTool(deletePagesTool, 'remove pages');
assert(removePagesScore === 45, `Task synonym for remove pages should be 45, got ${removePagesScore}`);

// 5. Typo tolerance
const typoScore = scoreTool(compressTool, 'comprss');
assert(typoScore === 20, `Typo score should be 20, got ${typoScore}`);

// 6. Autocomplete remainder computation
const compCompletion = computeGhostCompletion('comp', compressTool);
assert(compCompletion !== null, 'Completion should not be null for "comp"');
assert(compCompletion!.remainder === 'ress PDF', `Expected remainder "ress PDF", got "${compCompletion?.remainder}"`);
assert(compCompletion!.displayText === 'ress PDF — Open', `Expected display "ress PDF — Open", got "${compCompletion?.displayText}"`);

const fullCompletion = computeGhostCompletion('Compress PDF', compressTool);
assert(fullCompletion !== null, 'Full match completion should not be null');
assert(fullCompletion!.remainder === '', `Expected empty remainder, got "${fullCompletion?.remainder}"`);
assert(fullCompletion!.displayText === 'Open', `Expected display "Open", got "${fullCompletion?.displayText}"`);

// 7. Full searchTools evaluation for 'comp'
const searchResComp = searchTools('comp');
assert(searchResComp.topHit !== null, 'Top hit for "comp" must exist');
assert(searchResComp.topHit!.id === 'compress-pdf', `Top hit for "comp" should be compress-pdf, got ${searchResComp.topHit?.id}`);
assert(searchResComp.ghostCompletion?.displayText === 'ress PDF — Open', `Ghost completion should be "ress PDF — Open"`);

// 8. Full searchTools evaluation for 'rotate'
const searchResRotate = searchTools('rotate');
assert(searchResRotate.topHit !== null, 'Top hit for "rotate" must exist');
assert(searchResRotate.topHit!.id === 'rotate-pdf', `Top hit for "rotate" should be rotate-pdf, got ${searchResRotate.topHit?.id}`);

// 9. Full searchTools evaluation for empty query (idle state)
const idleSearch = searchTools('', 'all', TOOLS, ['merge-pdf', 'split-pdf']);
assert(idleSearch.topHit?.id === 'merge-pdf', `Idle with recents should have merge-pdf as top hit, got ${idleSearch.topHit?.id}`);

// 10. Category filtering
const categoryFiltered = filterByCategory(TOOLS, 'organize');
assert(categoryFiltered.every(t => t.category === 'organize' || t.id === 'merge-pdf' || t.id === 'split-pdf'), 'Category filter organized failed');

console.log('All 10 ranking unit tests passed successfully!');
