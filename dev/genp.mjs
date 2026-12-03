// genp.mjs outdir count dlo dhi seed : planted large puzzles with planted grid saved (planted.txt)
import { cluesOf, EMPTY, FILLED, lineSolve, makePuzzle } from '/projects/sandbox/nonogram-kiro/kit-lite/program/generator/subject/nonogram.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const [out, cnt, dlo, dhi, seed] = process.argv.slice(2);
let z = +seed || 7;
const rnd = () => (z = Math.imul(z ^ (z >>> 15), 2246822519) + 0x9e3779b9 >>> 0, ((z ^ (z >>> 13)) >>> 0) / 2 ** 32);
for (let k = 0; k < +cnt; k++) {
  for (;;) {
    const w = 60 + Math.floor(rnd() * 11), h = 60 + Math.floor(rnd() * 11), d = +dlo + (+dhi - +dlo) * rnd();
    const cells = new Int8Array(w * h);
    for (let i = 0; i < cells.length; i++) cells[i] = rnd() < d ? FILLED : EMPTY;
    const { rows, cols } = cluesOf(cells, w, h);
    const p = makePuzzle(w, h, rows, cols);
    if (lineSolve(p, new Int8Array(w * h)).status === 'solved') continue;
    const line = (c) => (c.length === 0 ? '0' : c.join(' '));
    const dir = `${out}/p${k}/i001`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(dir + '/puzzle.txt', [`${w} ${h}`, ...p.rows.map(line), ...p.cols.map(line)].join('\n') + '\n');
    let s = '';
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) s += cells[y * w + x] === FILLED ? '#' : '.'; s += '\n'; }
    writeFileSync(`${out}/p${k}/planted.txt`, s);
    break;
  }
}
