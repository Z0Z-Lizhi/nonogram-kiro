// Nonogram solver, readable version v1.
// Per puzzle: (1) divide-and-concur (RRR) from a fixed-seed random start; (2) belief-propagation decimation with exact
// line propagation, then RRR from the decimation state; (3) RRR from the BP fixed point. Everything is deterministic:
// the budget is counted in work units (cell visits), never by the clock.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const TOTAL_WORK = +(process.env.NG_WORK ?? 3.0e8); // work units for the whole set (~cell visits in DnC)
const BETA = 0.7, BPR = +(process.env.NG_BPR ?? 30);
const DBG = !!process.env.NG_DBG, NODEC = !!process.env.NG_NODEC, P1F = +(process.env.NG_P1F ?? 0.5);
const log = (...a: unknown[]) => { if (DBG) console.error(...a); };

// ---------- shared scratch ----------
const MX = 82;
const D = new Float64Array(MX * MX), P = new Float64Array(MX), LO = new Int32Array(MX);
const wv = new Float64Array(MX), bv = new Uint8Array(MX);
const Fw = new Float64Array(MX * MX), Bk = new Float64Array(MX * MX), PF = new Float64Array(MX), PE = new Float64Array(MX);
const dff = new Float64Array(MX + 1), mf = new Float64Array(MX);
const F8 = new Uint8Array(MX * MX), G8 = new Uint8Array(MX * MX), ca = new Uint8Array(MX + 2), cd = new Int32Array(MX + 2);
const ce = new Uint8Array(MX + 2), E = new Int32Array(MX + 2);

/** DnC projection: nearest valid pattern of clue c to weights wv[0..n) (maximize sum b*w) into bv. */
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

/** BP line marginals: priors PF/PE[0..n) -> mf (posterior filled). false when no pattern has weight. */
function marg(c: number[], n: number): boolean {
  const m = c.length, R = n + 2;
  Fw[0] = 1;
  for (let i = 1; i <= n; i++) Fw[i] = Fw[i - 1] * PE[i - 1];
  Bk[m * R + n] = 1;
  for (let i = n - 1; i >= 0; i--) Bk[m * R + i] = Bk[m * R + i + 1] * PE[i];
  if (!m) { mf.fill(0, 0, n); return Fw[n] > 0; }
  let tot = -1;
  for (const l of c) tot += l + 1;
  const slack = n - tot;
  let lo = -1;
  for (let j = 1; j <= m; j++) {
    const l = c[j - 1], o = j * R, q = o - R;
    lo += l + 1;
    Fw[o + lo - 1] = 0;
    for (let i = lo; i <= lo + slack; i++) {
      const s = i - l;
      let p = j === 1 ? Fw[s] : Fw[q + s - 1] * PE[s - 1];
      for (let t = s; t < i && p; t++) p *= PF[t];
      Fw[o + i] = Fw[o + i - 1] * PE[i - 1] + p;
    }
  }
  const starts: number[] = [];
  for (let j = 0, st = 0; j < m; j++) { starts.push(st); st += c[j] + 1; }
  for (let j = m - 1; j >= 0; j--) {
    const l = c[j], o = j * R, q = o + R, s0 = starts[j];
    Bk[o + s0 + slack + 1] = 0;
    for (let i = s0 + slack; i >= s0; i--) {
      const e = i + l;
      let p = j === m - 1 ? Bk[q + e] : e < n ? PE[e] * Bk[q + e + 1] : 0;
      for (let t = i; t < e && p; t++) p *= PF[t];
      Bk[o + i] = PE[i] * Bk[o + i + 1] + p;
    }
  }
  const Z = Bk[0];
  if (!(Z > 0)) return false;
  dff.fill(0, 0, n + 1);
  for (let j = 0; j < m; j++) {
    const l = c[j], s0 = starts[j];
    for (let s = s0; s <= s0 + slack; s++) {
      const e = s + l;
      let p = j === 0 ? Fw[s] : Fw[j * R + s - 1] * PE[s - 1];
      if (!p) continue;
      p *= j === m - 1 ? Bk[m * R + e] : e < n ? PE[e] * Bk[(j + 1) * R + e + 1] : 0;
      for (let t = s; t < e && p; t++) p *= PF[t];
      dff[s] += p;
      dff[e] -= p;
    }
  }
  let run = 0;
  for (let i = 0; i < n; i++) { run += dff[i]; const v = run / Z; mf[i] = v < 0 ? 0 : v > 1 ? 1 : v; }
  return true;
}

interface Puzzle { id: string; W: number; H: number; clues: number[][] }

const MIXF = +(process.env.NG_MIX ?? 0.3), CAP = +(process.env.NG_CAP ?? 800), BETA2 = +(process.env.NG_BETA ?? 0.5);
function solve(p: Puzzle, budget: number): { grid: Uint8Array; used: number } {
  const { W, H, clues } = p, S = W * H, N = W + H;
  const idx: Int32Array[] = [];
  for (let k = 0; k < N; k++) {
    const a = new Int32Array(k < H ? W : H);
    for (let i = 0; i < a.length; i++) a[i] = k < H ? k * W + i : i * W + k - H;
    idx.push(a);
  }
  let used = 0;
  const xr = new Float64Array(S), xc = new Float64Array(S), pr = new Uint8Array(S), pc = new Uint8Array(S);
  const PD = () => {
    for (let k = 0; k < N; k++) {
      const ix = idx[k], n = ix.length, src = k < H ? xr : xc, dst = k < H ? pr : pc;
      for (let i = 0; i < n; i++) wv[i] = 2 * src[ix[i]] - 1;
      proj(clues[k], n);
      for (let i = 0; i < n; i++) dst[ix[i]] = bv[i];
    }
    used += S;
  };
  const dnc = (cap: number): boolean => {
    PD();
    for (;;) {
      let bad = 0;
      for (let i = 0; i < S; i++) if (pr[i] !== pc[i]) bad++;
      if (!bad) return true;
      if (used >= cap) return false;
      for (let i = 0; i < S; i++) {
        const m = pr[i] - (xr[i] + xc[i]) / 2 + pc[i];
        xr[i] += BETA2 * (m - pr[i]);
        xc[i] += BETA2 * (m - pc[i]);
      }
      PD();
    }
  };
  // BP fixed point
  const mR = new Float64Array(S).fill(0.5), mC = new Float64Array(S).fill(0.5);
  const EPS = 1e-9, cl = (v: number) => (v < EPS ? EPS : v > 1 - EPS ? 1 - EPS : v);
  for (let t = 0; t < 300; t++) {
    let delta = 0;
    for (let k = 0; k < N; k++) {
      const ix = idx[k], n = ix.length, inn = k < H ? mC : mR, out = k < H ? mR : mC;
      for (let i = 0; i < n; i++) { PF[i] = inn[ix[i]]; PE[i] = 1 - PF[i]; }
      if (!marg(clues[k], n)) continue;
      for (let i = 0; i < n; i++) {
        const c = ix[i], a = cl(PF[i]), q = cl(mf[i]);
        const o = (q * (1 - a)) / ((1 - q) * a);
        const nv = 0.5 * out[c] + 0.5 * cl(o / (1 + o));
        if (Math.abs(nv - out[c]) > delta) delta = Math.abs(nv - out[c]);
        out[c] = nv;
      }
    }
    used += 3 * S;
    if (delta < 1e-3) break;
  }
  const bel = new Float64Array(S);
  for (let i = 0; i < S; i++) { const a = cl(mR[i]), b = cl(mC[i]), o = (a * b) / ((1 - a) * (1 - b)); bel[i] = o / (1 + o); }
  let seed = 12345;
  const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
  while (used < budget) {
    for (let i = 0; i < S; i++) { xr[i] = MIXF * bel[i] + (1 - MIXF) * rnd(); xc[i] = MIXF * bel[i] + (1 - MIXF) * rnd(); }
    if (dnc(Math.min(budget, used + CAP * S))) { log(p.id, 'solved', used); return { grid: pr, used }; }
  }
  log(p.id, 'FAIL', used);
  return { grid: pr, used };
}

const puzzles: Puzzle[] = [];
for (const id of readdirSync(I).sort()) {
  let text: string;
  try { text = readFileSync(join(I, id, 'puzzle.txt'), 'utf8'); } catch { continue; }
  const L = text.trim().split('\n');
  const [W, H] = L[0].split(' ').map(Number);
  puzzles.push({ id, W, H, clues: L.slice(1, 1 + H + W).map((l) => (l.trim() === '0' ? [] : l.trim().split(/\s+/).map(Number))) });
}
// smallest first; each gets an equal share of what is left
puzzles.sort((a, b) => a.W * a.H - b.W * b.H || (a.id < b.id ? -1 : 1));
let left = TOTAL_WORK;
puzzles.forEach((p, k) => {
  const t0 = DBG ? performance.now() : 0;
  const { grid, used } = solve(p, left / (puzzles.length - k));
  log(p.id, 'time', Math.round(performance.now() - t0), 'ms used', used);
  left -= used;
  let out = '';
  for (let y = 0; y < p.H; y++) {
    for (let x = 0; x < p.W; x++) out += grid[y * p.W + x] ? '#' : '.';
    out += '\n';
  }
  mkdirSync(join(O, p.id), { recursive: true });
  writeFileSync(join(O, p.id, 'solution.txt'), out);
});
