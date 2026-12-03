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

/** Exact line solving on cells ca[1..n] (0 unknown, 1 filled, 2 empty; ca[0], ca[n+1] = 2). Writes forced cells into
 *  ca; returns -1 on contradiction, else the number of cells it fixed. */
function lineSolve(c: number[], n: number): number {
  const m = c.length, R = m + 1;
  ca[0] = 2; ca[n + 1] = 2;
  E[0] = 0;
  for (let i = 1; i <= n + 1; i++) E[i] = E[i - 1] + (ca[i] === 2 ? 1 : 0);
  F8.fill(0, 0, (n + 2) * R); F8[0] = 1;
  for (let i = 1; i <= n + 1; i++) for (let j = 0; j <= m; j++) {
    if (ca[i] === 1) continue;
    if (F8[(i - 1) * R + j]) { F8[i * R + j] = 1; continue; }
    if (j > 0) {
      const st = i - c[j - 1];
      if (st >= 1 && ca[st - 1] !== 1 && E[i - 1] === E[st - 1] && F8[(st - 1) * R + j - 1]) F8[i * R + j] = 1;
    }
  }
  if (!F8[(n + 1) * R + m]) return -1;
  G8.fill(0, 0, (n + 2) * R); G8[(n + 1) * R + m] = 1;
  for (let i = n; i >= 0; i--) for (let j = m; j >= 0; j--) {
    if (ca[i] === 1) continue;
    if (G8[(i + 1) * R + j]) { G8[i * R + j] = 1; continue; }
    if (j < m) {
      const e = i + c[j];
      if (e <= n && ca[e + 1] !== 1 && E[e] === E[i] && G8[(e + 1) * R + j + 1]) G8[i * R + j] = 1;
    }
  }
  cd.fill(0, 0, n + 3); ce.fill(0, 0, n + 2);
  for (let i = 1; i <= n; i++) {
    if (ca[i] === 1) continue;
    for (let j = 0; j <= m; j++) if (F8[i * R + j] && G8[i * R + j]) { ce[i] = 1; break; }
  }
  for (let j = 0; j < m; j++) {
    const l = c[j];
    for (let st = 1; st + l - 1 <= n; st++) {
      const e = st + l - 1;
      if (ca[st - 1] !== 1 && ca[e + 1] !== 1 && F8[(st - 1) * R + j] && G8[(e + 1) * R + j + 1] && E[e] === E[st - 1]) { cd[st]++; cd[e + 1]--; }
    }
  }
  let ch = 0, run = 0;
  for (let i = 1; i <= n; i++) {
    run += cd[i];
    const canF = run > 0, canE = ce[i] === 1;
    if (ca[i] === 0) {
      if (canF && !canE) { ca[i] = 1; ch++; } else if (!canF && canE) { ca[i] = 2; ch++; } else if (!canF && !canE) return -1;
    } else if (ca[i] === 1 && !canF) return -1;
  }
  return ch;
}

interface Puzzle { id: string; W: number; H: number; clues: number[][] }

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
  /** RRR until replicas agree or the work cap is hit; true when solved (pr is then a solution). */
  const dnc = (cap: number): boolean => {
    PD();
    for (;;) {
      let bad = 0;
      for (let i = 0; i < S; i++) if (pr[i] !== pc[i]) bad++;
      if (!bad) return true;
      if (used >= cap) return false;
      for (let i = 0; i < S; i++) {
        const m = pr[i] - (xr[i] + xc[i]) / 2 + pc[i];
        xr[i] += BETA * (m - pr[i]);
        xc[i] += BETA * (m - pc[i]);
      }
      PD();
    }
  };

  // ---- BP state ----
  const mR = new Float64Array(S), mC = new Float64Array(S), fx = new Uint8Array(S);
  const EPS = 1e-9, cl = (v: number) => (v < EPS ? EPS : v > 1 - EPS ? 1 - EPS : v);
  const bpIter = (): number => {
    let delta = 0;
    for (let k = 0; k < N; k++) {
      const ix = idx[k], n = ix.length, inn = k < H ? mC : mR, out = k < H ? mR : mC;
      let unk = 0;
      for (let i = 0; i < n; i++) { const c = ix[i]; const q = fx[c] ? (fx[c] === 1 ? 1 : 0) : (unk++, inn[c]); PF[i] = q; PE[i] = 1 - q; }
      if (!unk) continue;
      used += 3 * n;
      if (!marg(clues[k], n)) return -1;
      for (let i = 0; i < n; i++) {
        const c = ix[i];
        if (fx[c]) continue;
        const a = cl(PF[i]), q = cl(mf[i]);
        const o = (q * (1 - a)) / ((1 - q) * a);
        const nv = 0.5 * out[c] + 0.5 * cl(o / (1 + o));
        const d = Math.abs(nv - out[c]);
        if (d > delta) delta = d;
        out[c] = nv;
      }
    }
    return delta;
  };
  const runBP = (T: number): number => {
    let d = 0;
    for (let t = 0; t < T; t++) { d = bpIter(); if (d < 1e-3) break; }
    return d;
  };
  const lodds = (i: number) => { const a = cl(mR[i]), b = cl(mC[i]); return Math.log((a * b) / ((1 - a) * (1 - b))); };

  // ---- exact propagation over fx ----
  const inQ = new Uint8Array(N), queue = new Int32Array(N + 1);
  /** exact line propagation over fx; seeds: cells whose lines to start from (all lines when omitted) */
  const propagate = (seeds?: number[]): boolean => {
    let h = 0, t = 0;
    inQ.fill(0);
    const push = (k: number) => { if (!inQ[k]) { inQ[k] = 1; queue[t] = k; t = t === N ? 0 : t + 1; } };
    if (seeds) for (const c of seeds) { push((c / W) | 0); push(H + (c % W)); }
    else for (let k = 0; k < N; k++) push(k);
    while (h !== t) {
      const k = queue[h]; h = h === N ? 0 : h + 1; inQ[k] = 0;
      const ix = idx[k], n = ix.length;
      for (let i = 0; i < n; i++) ca[i + 1] = fx[ix[i]];
      used += 4 * n;
      const r = lineSolve(clues[k], n);
      if (r < 0) return false;
      if (r) for (let i = 0; i < n; i++) if (ca[i + 1] !== fx[ix[i]]) {
        const c = ix[i];
        fx[c] = ca[i + 1];
        push(k < H ? H + (c % W) : (c / W) | 0);
      }
    }
    return true;
  };

  // ---- exact DFS over unknown cells of g, most confident first (BP log-odds lo), node-limited ----
  let nodes = 0;
  const dfsFill = (g: Uint8Array, lo: Float64Array, limit: number): Uint8Array | null => {
    if (++nodes > limit) return null;
    let bi = -1, bv = -1;
    for (let i = 0; i < S; i++) if (!g[i] && Math.abs(lo[i]) > bv) { bv = Math.abs(lo[i]); bi = i; }
    if (bi < 0) return g;
    const first = lo[bi] > 0 ? 1 : 2;
    for (const v of [first, 3 - first]) {
      fx.set(g); fx[bi] = v;
      if (propagate([bi])) { const r = dfsFill(fx.slice(), lo, limit); if (r) return r; }
      if (nodes > limit) return null;
    }
    return null;
  };
  const clearBox = (g: Uint8Array, c: number, r: number) => {
    const cy = (c / W) | 0, cx = c % W;
    for (let y = Math.max(0, cy - r); y <= Math.min(H - 1, cy + r); y++)
      for (let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++) g[y * W + x] = 0;
  };
  const fromFx = (g: Uint8Array) => { for (let i = 0; i < S; i++) pr[i] = g[i] === 1 ? 1 : 0; };

  // phase 1: RRR from a fixed-seed random start
  let seed = 12345;
  const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
  for (let i = 0; i < S; i++) { xr[i] = rnd(); xc[i] = rnd(); }
  if (dnc(NODEC ? budget * P1F : Math.min(budget * 0.4, 2500 * S))) { log(p.id, 'p1', used, budget); return { grid: pr, used }; }

  // phase 2: BP fixed point (exact propagation first), RRR from its beliefs
  mR.fill(0.5); mC.fill(0.5);
  if (!propagate()) return { grid: pr, used };
  runBP(300);
  for (let i = 0; i < S; i++) xr[i] = xc[i] = fx[i] ? 2 - fx[i] : 1 / (1 + Math.exp(-lodds(i)));
  log(p.id, 'p1 fail', used);
  if (dnc(NODEC ? budget : Math.min(budget * 0.6, used + 1500 * S))) { log(p.id, 'p2', used, budget); return { grid: pr, used }; }
  log(p.id, 'p2 fail', used);

  // phase 3: BP decimation with exact propagation; at a dead end try an exact local repair (LNS) around the failing
  // cell, else clear a growing box around it and continue
  const lo = new Float64Array(S);
  let unfixes = 0;
  while (used < budget) {
    const cand: number[] = [];
    for (let i = 0; i < S; i++) if (!fx[i]) { lo[i] = lodds(i); cand.push(i); }
    if (!cand.length) { fromFx(fx); log(p.id, 'p3 dec', used, budget, unfixes); return { grid: pr, used }; }
    cand.sort((a, b) => Math.abs(lo[b]) - Math.abs(lo[a]) || a - b);
    const sR = mR.slice(), sC = mC.slice(), sF = fx.slice();
    let k = Math.ceil(cand.length / 100), ok = false;
    for (;;) {
      for (let u = 0; u < k; u++) fx[cand[u]] = lo[cand[u]] > 0 ? 1 : 2;
      if (propagate(cand.slice(0, k)) && runBP(BPR) >= 0) { ok = true; break; }
      mR.set(sR); mC.set(sC); fx.set(sF);
      if (k === 1) {
        fx[cand[0]] = lo[cand[0]] > 0 ? 2 : 1;
        if (propagate([cand[0]]) && runBP(BPR) >= 0) ok = true;
        else { mR.set(sR); mC.set(sC); fx.set(sF); }
        break;
      }
      k >>= 1;
    }
    if (ok) continue;
    const c = cand[0];
    for (let i = 0; i < S; i++) if (fx[i]) lo[i] = lodds(i);
    for (const r of [4, 7, 11]) {
      const g = sF.slice();
      clearBox(g, c, r);
      fx.set(g);
      if (!propagate()) continue;
      nodes = 0;
      const res = dfsFill(fx.slice(), lo, 300);
      if (res) { fromFx(res); log(p.id, 'p3 lns', r, used, budget, unfixes); return { grid: pr, used }; }
    }
    unfixes++;
    log(p.id, 'unfix', unfixes, used);
    for (let r = 3 + 2 * unfixes; ; r += 2) {
      fx.set(sF);
      clearBox(fx, c, r);
      if (propagate()) break;
    }
    mR.set(sR); mC.set(sC);
    runBP(BPR);
  }
  log(p.id, 'FAIL', used, budget);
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
