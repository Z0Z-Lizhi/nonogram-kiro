// node dev/planted.ts <freshK> <index0>  -> prints planted grid (#/.) of that instance
import { createHash } from 'node:crypto';
import { streamFor } from '../kit-lite/program/generator/rng.ts';
const { TIERS, ATTEMPTS } = await import('../kit-lite/program/generator/subject/generate.mjs');
const { cluesOf, EMPTY, FILLED, lineSolve, makePuzzle } = await import('../kit-lite/program/generator/subject/nonogram.mjs');
const [k, index] = process.argv.slice(2).map(Number);
const seed = createHash('sha256').update('fresh-' + k).digest('hex');
const rng = streamFor(seed, 'instance', index);
const tier = TIERS[index];
for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
  const width = rng.int(tier.side[0], tier.side[1]);
  const height = rng.int(tier.side[0], tier.side[1]);
  const density = tier.density[0] + (tier.density[1] - tier.density[0]) * rng.float();
  const cells = new Int8Array(width * height);
  for (let i = 0; i < cells.length; i++) cells[i] = rng.chance(density) ? FILLED : EMPTY;
  const { rows, cols } = cluesOf(cells, width, height);
  const puzzle = makePuzzle(width, height, rows, cols);
  if (lineSolve(puzzle, new Int8Array(width * height)).status === 'solved') continue;
  let out = '';
  for (let y = 0; y < height; y++) { for (let x = 0; x < width; x++) out += cells[y * width + x] === FILLED ? '#' : '.'; out += '\n'; }
  process.stdout.write(out);
  break;
}
