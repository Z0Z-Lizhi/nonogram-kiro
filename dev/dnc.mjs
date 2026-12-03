// DnC prototype: node dev/dnc.mjs puzzle.txt [beta] [maxIter]
import { readFileSync } from 'node:fs';
const text = readFileSync(process.argv[2], 'utf8');
const beta = +(process.argv[3] ?? 0.5), MAXIT = +(process.argv[4] ?? 20000);
const L = text.trim().split('\n');
const [W, H] = L[0].split(' ').map(Number);
const clues = L.slice(1, 1 + H + W).map((l) => (l === '0' ? [] : l.split(' ').map(Number)));
const N = H + W;
const idx = []; // idx[k] = array of cell indices
for (let k = 0; k < N; k++) {
  const a = [];
  if (k < H) for (let i = 0; i < W; i++) a.push(k * W + i);
  else for (let i = 0; i < H; i++) a.push(i * W + k - H);
  idx.push(a);
}
// project line: weights w (n), out b (n) binary maximizing sum b*w
const D = new Float64Array(81 * 81), P = new Float64Array(82);
function proj(c, w, b, n) {
  const m = c.length;
  b.fill(0, 0, n);
  if (!m) return;
  P[0] = 0;
  for (let i = 0; i < n; i++) P[i + 1] = P[i] + w[i];
  const R = n + 1;
  let tot = -1; for (const l of c) tot += l + 1;
  let lo = -1, slack = n - tot;
  for (let j = 1; j <= m; j++) {
    const l = c[j - 1];
    lo += l + 1; // lo = min end (exclusive prefix length) for block j
    const hi = lo + slack;
    const o = j * R, q = (j - 1) * R;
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
const LO = new Int32Array(82);
const S = W * H;
const xr = new Float64Array(S), xc = new Float64Array(S);
const pr = new Float64Array(S), pc = new Float64Array(S);
// deterministic init
let seed = +(process.argv[5] ?? 12345);
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);
const AMP = +(process.env.AMP ?? 1);
for (let i = 0; i < S; i++) { xr[i] = 0.5 + AMP * (rnd() - 0.5); xc[i] = 0.5 + AMP * (rnd() - 0.5); }
if (process.env.INITPL) { const pl = readFileSync(process.env.INITPL, 'utf8').trim().split('\n').join(''); const K = +(process.env.FLIPS ?? 0); for (let i = 0; i < S; i++) xr[i] = xc[i] = pl[i] === '#' ? 1 : 0; for (let t = 0; t < K; t++) { const i = Math.floor(rnd() * S); xr[i] = xc[i] = 1 - xr[i]; } }
if (process.env.INIT) { const v = JSON.parse(readFileSync(process.env.INIT, 'utf8')); const MIX = +(process.env.MIX ?? 1); for (let i = 0; i < S; i++) { xr[i] = MIX * v[i] + (1 - MIX) * xr[i]; xc[i] = MIX * v[i] + (1 - MIX) * xc[i]; } }
const w = new Float64Array(81), b = new Uint8Array(81);
const BIASV = process.env.BIAS ? JSON.parse(readFileSync(process.env.BIAS, 'utf8')) : null, LAM = +(process.env.LAM ?? 0.5);
function PD(ar, ac, outr, outc) {
  for (let k = 0; k < N; k++) {
    const ix = idx[k], n = ix.length, src = k < H ? ar : ac, dst = k < H ? outr : outc;
    for (let i = 0; i < n; i++) w[i] = 2 * src[ix[i]] - 1 + (BIASV ? LAM * (2 * BIASV[ix[i]] - 1) : 0);
    proj(clues[k], w, b, n);
    for (let i = 0; i < n; i++) dst[ix[i]] = b[i];
  }
}
const tr = new Float64Array(S), tc = new Float64Array(S);
function projSet(k0, k1, src, dst) {
  for (let k = k0; k < k1; k++) {
    const ix = idx[k], n = ix.length;
    for (let i = 0; i < n; i++) w[i] = 2 * src[ix[i]] - 1;
    proj(clues[k], w, b, n);
    for (let i = 0; i < n; i++) dst[ix[i]] = b[i];
  }
}
const CL = +(process.env.CL ?? 99), ROUND = +(process.env.ROUND ?? 0);
const MODE = process.env.MODE ?? 'J';
let it;
PD(xr, xc, pr, pc);
for (it = 0; it < MAXIT; it++) {
  let bad = 0;
  for (let i = 0; i < S; i++) if (pr[i] !== pc[i]) bad++;
  if (it % (+(process.env.EV ?? 500)) === 0) console.error(it, bad);
  if (bad === 0) break;
  if (MODE === 'J') {
    for (let i = 0; i < S; i++) {
      const ar = 2 * pr[i] - xr[i], ac = 2 * pc[i] - xc[i];
      let m = (ar + ac) / 2;
      if (ROUND) m = m > 0.5 ? 1 : 0;
      xr[i] += beta * (m - pr[i]);
      xc[i] += beta * (m - pc[i]);
      if (CL < 9) { if (xr[i] < -CL) xr[i] = -CL; else if (xr[i] > 1 + CL) xr[i] = 1 + CL; if (xc[i] < -CL) xc[i] = -CL; else if (xc[i] > 1 + CL) xc[i] = 1 + CL; }
    }
    PD(xr, xc, pr, pc);
  } else if (MODE === 'T') {
    // two-set RRR on single grid xr: A=rows, B=cols
    projSet(0, H, xr, pr);
    for (let i = 0; i < S; i++) tr[i] = 2 * pr[i] - xr[i];
    projSet(H, N, tr, pc);
    let bad2 = 0;
    for (let i = 0; i < S; i++) { if (pr[i] !== pc[i]) bad2++; xr[i] += beta * (pc[i] - pr[i]); }
    if (bad2 === 0) { it = -it - 1; break; }
  } else if (MODE === 'S') {
    for (let i = 0; i < S; i++) { const m = (xr[i] + xc[i]) / 2; tr[i] = 2 * m - xr[i]; tc[i] = 2 * m - xc[i]; }
    PD(tr, tc, pr, pc);
    for (let i = 0; i < S; i++) { const m = (xr[i] + xc[i]) / 2; xr[i] += beta * (pr[i] - m); xc[i] += beta * (pc[i] - m); }
  } else {
    // GS: per line, update that line's replica using latest partner projection, then reproject that line
    for (let k = 0; k < N; k++) {
      const ix = idx[k], n = ix.length, X = k < H ? xr : xc, Pm = k < H ? pr : pc, Y = k < H ? xc : xr, Q = k < H ? pc : pr;
      for (let i = 0; i < n; i++) {
        const c = ix[i];
        const m = (2 * Pm[c] - X[c] + 2 * Q[c] - Y[c]) / 2;
        X[c] += beta * (m - Pm[c]);
      }
      for (let i = 0; i < n; i++) w[i] = 2 * X[ix[i]] - 1;
      proj(clues[k], w, b, n);
      for (let i = 0; i < n; i++) Pm[ix[i]] = b[i];
    }
  }
}
if (it < 0) it = -it - 1;
if (process.env.MAP) { const acc = new Float64Array(S); for (let t = 0; t < 2000; t++) { for (let i = 0; i < S; i++) { const m = (2 * pr[i] - xr[i] + 2 * pc[i] - xc[i]) / 2; xr[i] += beta * (m - pr[i]); xc[i] += beta * (m - pc[i]); } PD(xr, xc, pr, pc); for (let i = 0; i < S; i++) if (pr[i] !== pc[i]) acc[i]++; }
  for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const v = acc[y * W + x] / 2000; r += v < 0.02 ? '.' : v < 0.1 ? ':' : v < 0.3 ? 'o' : '@'; } console.log(r, clues[y].join(' ')); } }
if (process.env.PL && it < MAXIT) { const pl = readFileSync(process.env.PL, 'utf8').trim().split('\n').join(''); let d = 0; for (let i = 0; i < S; i++) if ((pl[i] === '#') !== (pr[i] === 1)) d++; console.error('hamming to planted', d); }
console.log(W, H, 'iters', it, it < MAXIT ? 'SOLVED' : 'FAIL');
