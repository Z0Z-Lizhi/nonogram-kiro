// Hybrid prototype: RRR DnC + periodic exact repair. node dev/hy.mjs puzzle.txt [beta] [maxIter] [radius] [period] [dfsNodes]
import { readFileSync } from 'node:fs';
const text = readFileSync(process.argv[2], 'utf8');
const beta = +(process.argv[3] ?? 0.7), MAXIT = +(process.argv[4] ?? 4000), RAD = +(process.argv[5] ?? 2), PER = +(process.argv[6] ?? 25), NODES = +(process.argv[7] ?? 300);
const L = text.trim().split('\n');
const [W, H] = L[0].split(' ').map(Number);
const clues = L.slice(1, 1 + H + W).map((l) => (l === '0' ? [] : l.split(' ').map(Number)));
const N = H + W, S = W * H;
const idx = [];
for (let k = 0; k < N; k++) {
  const a = [];
  if (k < H) for (let i = 0; i < W; i++) a.push(k * W + i);
  else for (let i = 0; i < H; i++) a.push(i * W + k - H);
  idx.push(a);
}
const D = new Float64Array(81 * 81), P = new Float64Array(82), LO = new Int32Array(82);
function proj(c, w, b, n) {
  const m = c.length;
  b.fill(0, 0, n);
  if (!m) return;
  P[0] = 0;
  for (let i = 0; i < n; i++) P[i + 1] = P[i] + w[i];
  const R = n + 1;
  let tot = -1; for (const l of c) tot += l + 1;
  let lo = -1; const slack = n - tot;
  for (let j = 1; j <= m; j++) {
    const l = c[j - 1];
    lo += l + 1;
    const hi = lo + slack, o = j * R, q = (j - 1) * R;
    let v = -1e18;
    for (let i = lo; i <= hi; i++) {
      const u = (j === 1 ? 0 : D[q + i - l - 1]) + P[i] - P[i - l];
      if (u > v) v = u;
      D[o + i] = v;
    }
    LO[j] = lo;
  }
  let i = n;
  for (let j = m; j >= 1; j--) {
    const l = c[j - 1], o = j * R;
    while (i > LO[j] && D[o + i] === D[o + i - 1]) i--;
    for (let t = i - l; t < i; t++) b[t] = 1;
    i -= l + 1;
  }
}
// ---- exact line solver: cells 0 unknown 1 filled 2 empty ----
const F = new Uint8Array(82 * 40), G = new Uint8Array(82 * 40), a = new Uint8Array(83), df = new Int32Array(83), emp = new Uint8Array(83), E = new Int32Array(83);
function line(g, k) {
  const c = clues[k], ix = idx[k], n = ix.length, m = c.length, R = m + 1;
  a[0] = 2; a[n + 1] = 2;
  for (let i = 0; i < n; i++) a[i + 1] = g[ix[i]];
  E[0] = 0; for (let i = 1; i <= n + 1; i++) E[i] = E[i - 1] + (a[i] === 2 ? 1 : 0); // empties prefix (cells 1..i)
  const noEmp = (st, e) => E[e] - E[st - 1] === 0;
  F.fill(0, 0, (n + 2) * R); F[0] = 1;
  for (let i = 1; i <= n + 1; i++) for (let j = 0; j <= m; j++) {
    if (a[i] === 1) continue;
    if (F[(i - 1) * R + j]) { F[i * R + j] = 1; continue; }
    if (j > 0) { const l = c[j - 1], st = i - l; if (st >= 1 && a[st - 1] !== 1 && noEmp(st, i - 1) && F[(st - 1) * R + j - 1]) F[i * R + j] = 1; }
  }
  if (!F[(n + 1) * R + m]) return -1;
  G.fill(0, 0, (n + 2) * R); G[(n + 1) * R + m] = 1;
  for (let i = n; i >= 0; i--) for (let j = m; j >= 0; j--) {
    if (a[i] === 1) continue;
    if (G[(i + 1) * R + j]) { G[i * R + j] = 1; continue; }
    if (j < m) { const l = c[j], e = i + l; if (e <= n && a[e + 1] !== 1 && noEmp(i + 1, e) && G[(e + 1) * R + j + 1]) G[i * R + j] = 1; }
  }
  df.fill(0, 0, n + 3); emp.fill(0, 0, n + 2);
  for (let i = 1; i <= n; i++) { if (a[i] === 1) continue; for (let j = 0; j <= m; j++) if (F[i * R + j] && G[i * R + j]) { emp[i] = 1; break; } }
  for (let j = 0; j < m; j++) { const l = c[j]; for (let st = 1; st + l - 1 <= n; st++) { const e = st + l - 1; if (a[st - 1] !== 1 && a[e + 1] !== 1 && F[(st - 1) * R + j] && G[(e + 1) * R + j + 1] && noEmp(st, e)) { df[st]++; df[e + 1]--; } } }
  let ch = 0, run = 0;
  for (let i = 1; i <= n; i++) {
    run += df[i];
    const cf = run > 0, ce = emp[i] === 1;
    if (a[i] === 0) { if (cf && !ce) { g[ix[i - 1]] = 1; ch++; } else if (!cf && ce) { g[ix[i - 1]] = 2; ch++; } else if (!cf && !ce) return -1; }
    else if (a[i] === 1 && !cf) return -1;
  }
  return ch;
}
const inQ = new Uint8Array(N), q = [];
let work = 0;
function propagate(g, init) {
  inQ.fill(0); q.length = 0;
  for (const k of init) if (!inQ[k]) { inQ[k] = 1; q.push(k); }
  let h = 0;
  const bef = new Uint8Array(81);
  while (h < q.length) {
    const k = q[h++]; inQ[k] = 0; work++;
    const ix = idx[k];
    for (let i = 0; i < ix.length; i++) bef[i] = g[ix[i]];
    const r = line(g, k);
    if (r < 0) return false;
    if (r) for (let i = 0; i < ix.length; i++) if (bef[i] !== g[ix[i]]) { const c = ix[i], o = k < H ? H + (c % W) : (c / W) | 0; if (!inQ[o]) { inQ[o] = 1; q.push(o); } }
  }
  return true;
}
const allLines = Array.from({ length: N }, (_, i) => i);
let nodes;
function dfs(g, z) {
  if (++nodes > NODES) return null;
  let bi = -1, bv = -1;
  for (let i = 0; i < S; i++) if (!g[i]) { const v = Math.abs(z[i] - 0.5); if (v > bv) { bv = v; bi = i; } }
  if (bi < 0) return g;
  const first = z[bi] > 0.5 ? 1 : 2;
  for (const v of [first, 3 - first]) {
    const t = g.slice(); t[bi] = v;
    if (propagate(t, [(bi / W) | 0, H + (bi % W)])) { const r = dfs(t, z); if (r) return r; }
    if (nodes > NODES) return null;
  }
  return null;
}
function repair(pr, pc, z) {
  const free = new Uint8Array(S);
  for (let i = 0; i < S; i++) if (pr[i] !== pc[i]) {
    const y = (i / W) | 0, x = i % W;
    for (let d = -RAD; d <= RAD; d++) { if (x + d >= 0 && x + d < W) free[y * W + x + d] = 1; if (y + d >= 0 && y + d < H) free[(y + d) * W + x] = 1; }
  }
  const g = new Uint8Array(S);
  let nf = 0;
  for (let i = 0; i < S; i++) if (free[i]) nf++; else g[i] = pr[i] ? 1 : 2;
  if (!propagate(g, allLines)) return [null, nf];
  nodes = 0;
  return [dfs(g, z), nf];
}
const xr = new Float64Array(S), xc = new Float64Array(S), pr = new Float64Array(S), pc = new Float64Array(S), avg = new Float64Array(S).fill(0.5);
const fx = new Uint8Array(S); // fixed: 0 / 1 filled / 2 empty
const T = +(process.env.T ?? 300), K = +(process.env.K ?? 100), RATE = +(process.env.RATE ?? 0.02);
let seed = +(process.argv[8] ?? 12345);
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);
for (let i = 0; i < S; i++) { xr[i] = rnd(); xc[i] = rnd(); }
const w = new Float64Array(81), b = new Uint8Array(81);
function PD() {
  for (let k = 0; k < N; k++) {
    const ix = idx[k], n = ix.length, src = k < H ? xr : xc, dst = k < H ? pr : pc;
    for (let i = 0; i < n; i++) { const c = ix[i]; w[i] = fx[c] ? (fx[c] === 1 ? 1e6 : -1e6) : 2 * src[c] - 1; }
    proj(clues[k], w, b, n);
    for (let i = 0; i < n; i++) dst[ix[i]] = b[i];
  }
}
let it, sol = null, nfix = 0, undo = 0;
PD();
for (it = 0; it < MAXIT; it++) {
  let bad = 0;
  for (let i = 0; i < S; i++) if (pr[i] !== pc[i]) bad++;
  if (bad === 0) { sol = 'dnc'; break; }
  for (let i = 0; i < S; i++) avg[i] += RATE * ((pr[i] + pc[i]) / 2 - avg[i]);
  if (it % T === T - 1) {
    const cand = [];
    for (let i = 0; i < S; i++) if (!fx[i]) cand.push(i);
    cand.sort((p, q) => Math.abs(avg[q] - 0.5) - Math.abs(avg[p] - 0.5) || p - q);
    for (let k = K; k >= 1; k = k >> 2) {
      const g = fx.slice();
      for (let t = 0; t < k && t < cand.length; t++) g[cand[t]] = avg[cand[t]] > 0.5 ? 1 : 2;
      if (propagate(g, allLines)) { let c = 0; for (let i = 0; i < S; i++) if (g[i]) c++; if (process.env.DBG) console.error(it, 'bad', bad, 'fix', k, '->', c); fx.set(g); nfix = c; break; }
      undo++;
    }
    if (nfix === S) { sol = 'fixed'; break; }
  }
  for (let i = 0; i < S; i++) {
    const m = (2 * pr[i] - xr[i] + 2 * pc[i] - xc[i]) / 2;
    xr[i] += beta * (m - pr[i]);
    xc[i] += beta * (m - pc[i]);
  }
  PD();
}
console.log(W, H, 'iters', it, sol ?? 'FAIL', 'fixed', nfix, 'undo', undo, 'work', work);
