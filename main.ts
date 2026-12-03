// Nonogram solver (readable version): divide-and-concur (RRR) on row/column replicas.
// Deterministic: fixed-seed init, budget counted in cell-iterations, no clock.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const BETA = 0.7;
const TOTAL_WORK = 3.2e8; // cell-iterations for the whole set

const D = new Float64Array(82 * 82), P = new Float64Array(82), LO = new Int32Array(82);
const wv = new Float64Array(81), bv = new Uint8Array(81);

// nearest valid pattern of clue c to weights w (maximize sum b*w)
function proj(c: number[], n: number) {
  const m = c.length;
  bv.fill(0, 0, n);
  if (!m) return;
  for (let i = 0; i < n; i++) P[i + 1] = P[i] + wv[i];
  const R = n + 1;
  let tot = -1;
  for (const l of c) tot += l + 1;
  const slack = n - tot;
  let lo = -1;
  for (let j = 1; j <= m; j++) {
    const l = c[j - 1], o = j * R, q = o - R;
    lo += l + 1;
    let v = -1e18;
    for (let i = lo; i <= lo + slack; i++) {
      const u = (j > 1 ? D[q + i - l - 1] : 0) + P[i] - P[i - l];
      if (u > v) v = u;
      D[o + i] = v;
    }
    LO[j] = lo;
  }
  let i = n;
  for (let j = m; j; j--) {
    const l = c[j - 1], o = j * R;
    while (i > LO[j] && D[o + i] === D[o + i - 1]) i--;
    for (let t = i - l; t < i; t++) bv[t] = 1;
    i -= l + 1;
  }
}

interface Puzzle { id: string; W: number; H: number; clues: number[][] }

function solve(p: Puzzle, budget: number): { out: string; used: number } {
  const { W, H, clues } = p, S = W * H, N = W + H;
  const idx: number[][] = [];
  for (let k = 0; k < N; k++) {
    const a: number[] = [];
    if (k < H) for (let i = 0; i < W; i++) a.push(k * W + i);
    else for (let i = 0; i < H; i++) a.push(i * W + k - H);
    idx.push(a);
  }
  const xr = new Float64Array(S), xc = new Float64Array(S), pr = new Float64Array(S), pc = new Float64Array(S);
  let seed = 12345;
  const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
  for (let i = 0; i < S; i++) { xr[i] = rnd(); xc[i] = rnd(); }
  const PD = () => {
    for (let k = 0; k < N; k++) {
      const ix = idx[k], n = ix.length, src = k < H ? xr : xc, dst = k < H ? pr : pc;
      for (let i = 0; i < n; i++) wv[i] = 2 * src[ix[i]] - 1;
      proj(clues[k], n);
      for (let i = 0; i < n; i++) dst[ix[i]] = bv[i];
    }
  };
  PD();
  let used = 0;
  while (used < budget) {
    let bad = 0;
    for (let i = 0; i < S; i++) if (pr[i] !== pc[i]) bad++;
    if (!bad) break;
    for (let i = 0; i < S; i++) {
      const m = (2 * pr[i] - xr[i] + 2 * pc[i] - xc[i]) / 2;
      xr[i] += BETA * (m - pr[i]);
      xc[i] += BETA * (m - pc[i]);
    }
    PD();
    used += S;
  }
  let out = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) out += pr[y * W + x] ? '#' : '.';
    out += '\n';
  }
  return { out, used };
}

const puzzles: Puzzle[] = [];
for (const id of readdirSync(I).sort()) {
  let text: string;
  try { text = readFileSync(join(I, id, 'puzzle.txt'), 'utf8'); } catch { continue; }
  const L = text.trim().split('\n');
  const [W, H] = L[0].split(' ').map(Number);
  puzzles.push({ id, W, H, clues: L.slice(1, 1 + H + W).map((l) => (l.trim() === '0' ? [] : l.trim().split(/\s+/).map(Number))) });
}
// smallest first; each gets an equal share of what remains
puzzles.sort((a, b) => a.W * a.H - b.W * b.H || (a.id < b.id ? -1 : 1));
let left = TOTAL_WORK;
puzzles.forEach((p, k) => {
  const { out, used } = solve(p, left / (puzzles.length - k));
  left -= used;
  mkdirSync(join(O, p.id), { recursive: true });
  writeFileSync(join(O, p.id, 'solution.txt'), out);
});
