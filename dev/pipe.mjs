// Hybrid pipeline prototype: DnC (random init) -> BP decimation -> DnC rescue from decimation state.
// node dev/pipe.mjs puzzle.txt   (env: T1, T2, BATCH, IT0, IT1, DBG)
import { readFileSync } from 'node:fs';
const text = readFileSync(process.argv[2], 'utf8');
const T1 = +(process.env.T1 ?? 2000), T2 = +(process.env.T2 ?? 3000), BATCH = +(process.env.BATCH ?? 0.01);
const IT0 = +(process.env.IT0 ?? 300), IT1 = +(process.env.IT1 ?? 30), DAMP = +(process.env.DAMP ?? 0.5), BETA = 0.7;
const DBG = !!process.env.DBG, FT = +(process.env.FT ?? 0), EX = +(process.env.EX ?? 1);
const LNS = +(process.env.LNS ?? 1);
const PLG = process.env.PL ? readFileSync(process.env.PL, 'utf8').trim().split('\n').join('') : null;
const BSEED = +(process.env.BSEED ?? 0), BAMP = +(process.env.BAMP ?? 0.5);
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
let work = 0; // line-DP evaluations
// ---------- DnC ----------
const D = new Float64Array(82 * 82), P = new Float64Array(82), LO = new Int32Array(82);
const wv = new Float64Array(81), bv = new Uint8Array(81);
function proj(c, n) {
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
let clampG = null;
const xr = new Float64Array(S), xc = new Float64Array(S), pr = new Float64Array(S), pc = new Float64Array(S);
function PD() {
  for (let k = 0; k < N; k++) {
    const ix = idx[k], n = ix.length, src = k < H ? xr : xc, dst = k < H ? pr : pc;
    for (let i = 0; i < n; i++) { const c = ix[i]; wv[i] = clampG && clampG[c] ? (clampG[c] === 1 ? 1e6 : -1e6) : 2 * src[c] - 1; }
    proj(clues[k], n);
    work++;
    for (let i = 0; i < n; i++) dst[ix[i]] = bv[i];
  }
}
function dnc(T) {
  PD();
  for (let t = 0; t < T; t++) {
    let bad = 0;
    for (let i = 0; i < S; i++) if (pr[i] !== pc[i]) bad++;
    if (!bad) return t;
    for (let i = 0; i < S; i++) {
      const m = (2 * pr[i] - xr[i] + 2 * pc[i] - xc[i]) / 2;
      xr[i] += BETA * (m - pr[i]);
      xc[i] += BETA * (m - pc[i]);
    }
    PD();
  }
  return -1;
}
// ---- exact line solver: cells 0 unknown 1 filled 2 empty ----
const F8 = new Uint8Array(82 * 40), G8 = new Uint8Array(82 * 40), a = new Uint8Array(83), dF = new Int32Array(83), emp = new Uint8Array(83), E = new Int32Array(83);
function line(g, k) {
  const c = clues[k], ix = idx[k], n = ix.length, m = c.length, R = m + 1;
  a[0] = 2; a[n + 1] = 2;
  for (let i = 0; i < n; i++) a[i + 1] = g[ix[i]];
  E[0] = 0; for (let i = 1; i <= n + 1; i++) E[i] = E[i - 1] + (a[i] === 2 ? 1 : 0); // empties prefix (cells 1..i)
  const noEmp = (st, e) => E[e] - E[st - 1] === 0;
  F8.fill(0, 0, (n + 2) * R); F8[0] = 1;
  for (let i = 1; i <= n + 1; i++) for (let j = 0; j <= m; j++) {
    if (a[i] === 1) continue;
    if (F8[(i - 1) * R + j]) { F8[i * R + j] = 1; continue; }
    if (j > 0) { const l = c[j - 1], st = i - l; if (st >= 1 && a[st - 1] !== 1 && noEmp(st, i - 1) && F8[(st - 1) * R + j - 1]) F8[i * R + j] = 1; }
  }
  if (!F8[(n + 1) * R + m]) return -1;
  G8.fill(0, 0, (n + 2) * R); G8[(n + 1) * R + m] = 1;
  for (let i = n; i >= 0; i--) for (let j = m; j >= 0; j--) {
    if (a[i] === 1) continue;
    if (G8[(i + 1) * R + j]) { G8[i * R + j] = 1; continue; }
    if (j < m) { const l = c[j], e = i + l; if (e <= n && a[e + 1] !== 1 && noEmp(i + 1, e) && G8[(e + 1) * R + j + 1]) G8[i * R + j] = 1; }
  }
  dF.fill(0, 0, n + 3); emp.fill(0, 0, n + 2);
  for (let i = 1; i <= n; i++) { if (a[i] === 1) continue; for (let j = 0; j <= m; j++) if (F8[i * R + j] && G8[i * R + j]) { emp[i] = 1; break; } }
  for (let j = 0; j < m; j++) { const l = c[j]; for (let st = 1; st + l - 1 <= n; st++) { const e = st + l - 1; if (a[st - 1] !== 1 && a[e + 1] !== 1 && F8[(st - 1) * R + j] && G8[(e + 1) * R + j + 1] && noEmp(st, e)) { dF[st]++; dF[e + 1]--; } } }
  let ch = 0, run = 0;
  for (let i = 1; i <= n; i++) {
    run += dF[i];
    const cf = run > 0, ce = emp[i] === 1;
    if (a[i] === 0) { if (cf && !ce) { g[ix[i - 1]] = 1; ch++; } else if (!cf && ce) { g[ix[i - 1]] = 2; ch++; } else if (!cf && !ce) return -1; }
    else if (a[i] === 1 && !cf) return -1;
  }
  return ch;
}
const inQ = new Uint8Array(N), q = [];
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

// ---------- BP ----------
const Fw = new Float64Array(83 * 83), Bk = new Float64Array(83 * 83), PF = new Float64Array(82), PE = new Float64Array(82), df = new Float64Array(83), mf = new Float64Array(82);
// priors PF/PE set; computes mf (posterior filled). returns false if impossible
function marg(c, n) {
  const m = c.length, R = n + 2;
  Fw[0] = 1;
  for (let i = 1; i <= n; i++) Fw[i] = Fw[i - 1] * PE[i - 1];
  Bk[m * R + n] = 1;
  for (let i = n - 1; i >= 0; i--) Bk[m * R + i] = Bk[m * R + i + 1] * PE[i];
  if (!m) { if (!(Fw[n] > 0)) return false; mf.fill(0, 0, n); return true; }
  let tot = -1;
  for (const l of c) tot += l + 1;
  const slack = n - tot;
  if (slack < 0) return false;
  // forward: j blocks done (1..m), block j-1 (0-based) ends (exclusive) in [lo, lo+slack]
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
  // backward: blocks j..m-1 in [i,n), block j starts in [st, st+slack]
  let st = n - tot + 1 + tot; // placeholder
  st = 0;
  const starts = [];
  for (let j = 0; j < m; j++) { starts.push(st); st += c[j] + 1; }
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
  df.fill(0, 0, n + 1);
  for (let j = 0; j < m; j++) {
    const l = c[j], s0 = starts[j];
    for (let s = s0; s <= s0 + slack; s++) {
      const e = s + l;
      let p = j === 0 ? Fw[s] : Fw[j * R + s - 1] * PE[s - 1];
      if (!p) continue;
      p *= j === m - 1 ? Bk[m * R + e] : e < n ? PE[e] * Bk[(j + 1) * R + e + 1] : 0;
      for (let t = s; t < e && p; t++) p *= PF[t];
      df[s] += p; df[e] -= p;
    }
  }
  let run = 0;
  for (let i = 0; i < n; i++) { run += df[i]; const v = run / Z; mf[i] = v < 0 ? 0 : v > 1 ? 1 : v; }
  return true;
}
const mR = new Float64Array(S), mC = new Float64Array(S), fx = new Uint8Array(S);
const EPS = 1e-9, cl = (v) => (v < EPS ? EPS : v > 1 - EPS ? 1 - EPS : v);
function bpIter() {
  let delta = 0;
  for (let k = 0; k < N; k++) {
    const ix = idx[k], n = ix.length, inn = k < H ? mC : mR, out = k < H ? mR : mC;
    for (let i = 0; i < n; i++) { const c = ix[i]; const p = fx[c] ? (fx[c] === 1 ? 1 : 0) : inn[c]; PF[i] = p; PE[i] = 1 - p; }
    work++;
    if (!marg(clues[k], n)) return -1;
    for (let i = 0; i < n; i++) {
      const c = ix[i];
      if (fx[c]) continue;
      if (FT && mf[i] < FT) { fx[c] = 2; continue; }
      if (FT && mf[i] > 1 - FT) { fx[c] = 1; continue; }
      const p = cl(PF[i]), q = cl(mf[i]);
      const o = (q * (1 - p)) / ((1 - q) * p);
      const nv = DAMP * out[c] + (1 - DAMP) * cl(o / (1 + o));
      const d = Math.abs(nv - out[c]);
      if (d > delta) delta = d;
      out[c] = nv;
    }
  }
  return delta;
}
const lodds = (i) => { const a = cl(mR[i]), b = cl(mC[i]); return Math.log((a * b) / ((1 - a) * (1 - b))); };
function runBP(T) { let d = 0; for (let t = 0; t < T; t++) { d = bpIter(); if (d < 0 || d < 1e-3) break; } return d; }
// decimation using BP itself to detect contradictions. returns 'solved' | 'dead'
let unfixes = 0;
const MAXU = +(process.env.MAXU ?? 0), R0 = +(process.env.R0 ?? 5), RSTEP = +(process.env.RSTEP ?? 2);
function decimate() {
  mR.fill(0.5); mC.fill(0.5); fx.fill(0);
  if (BSEED) { let z = BSEED; const rr = () => (z = (Math.imul(z, 1103515245) + 12345) >>> 0) / 2 ** 32; for (let i = 0; i < S; i++) { mR[i] = 0.5 + BAMP * (rr() - 0.5); mC[i] = 0.5 + BAMP * (rr() - 0.5); } }
  if (EX && !propagate(fx, allLines)) return 'dead';
  if (runBP(IT0) < 0) return 'dead';
  for (let round = 0; ; round++) {
    const cand = [], lo = new Float64Array(S);
    for (let i = 0; i < S; i++) if (!fx[i]) { lo[i] = lodds(i); cand.push(i); }
    if (!cand.length) return 'solved';
    cand.sort((p, q) => Math.abs(lo[q]) - Math.abs(lo[p]) || p - q);
    let k = Math.max(1, Math.ceil(cand.length * BATCH)), ok = false;
    const sR = mR.slice(), sC = mC.slice(), sF = fx.slice();
    for (;;) {
      for (let u = 0; u < k; u++) fx[cand[u]] = lo[cand[u]] > 0 ? 1 : 2;
      if ((!EX || propagate(fx, allLines)) && runBP(IT1) >= 0) { ok = true; break; }
      mR.set(sR); mC.set(sC); fx.set(sF);
      if (k === 1) {
        if (!EX) break;
        fx[cand[0]] = lo[cand[0]] > 0 ? 2 : 1;
        if (propagate(fx, allLines) && runBP(IT1) >= 0) { ok = true; break; }
        mR.set(sR); mC.set(sC); fx.set(sF);
        break;
      }
      k = k >> 1;
    }
    if (DBG) { let nk = 0; for (let i = 0; i < S; i++) if (fx[i]) nk++; console.error('round', round, 'k', k, 'known', nk, 'work', work); }
    if (PLG) { let nk = 0, wr = 0; for (let i = 0; i < S; i++) if (fx[i]) { nk++; if ((PLG[i] === '#') !== (fx[i] === 1)) wr++; } console.error('known', nk, 'wrong', wr); }
    if (!ok) {
      deadCell = cand[0];
      if (unfixes >= MAXU) return 'dead';
      unfixes++;
      const cy = (deadCell / W) | 0, cx = deadCell % W;
      let r = R0 + RSTEP * (unfixes - 1);
      for (;; r += RSTEP) {
        for (let y = Math.max(0, cy - r); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++) fx[y * W + x] = 0;
        if (propagate(fx, allLines)) break;
      }
      if (DBG) console.error('unfix', unfixes, 'r', r, 'at', cy, cx);
      runBP(IT1);
      continue;
    }
    { let nk = 0; for (let i = 0; i < S; i++) if (fx[i]) nk++; while (snapAt.length && nk >= snapAt[0] * S) { snapAt.shift(); snaps.push(snapState()); } }
  }
}
let deadCell = -1;
let dnodes = 0;
function dfsFill(g, lo, limit) {
  if (++dnodes > limit) return null;
  let bi = -1, bv = -1;
  for (let i = 0; i < S; i++) if (!g[i]) { const v = Math.abs(lo[i]); if (v > bv) { bv = v; bi = i; } }
  if (bi < 0) return g;
  const first = lo[bi] > 0 ? 1 : 2;
  for (const v of [first, 3 - first]) {
    const t = g.slice(); t[bi] = v;
    if (propagate(t, [(bi / W) | 0, H + (bi % W)])) { const r = dfsFill(t, lo, limit); if (r) return r; }
    if (dnodes > limit) return null;
  }
  return null;
}
function boxDnc() {
  const cy = (deadCell / W) | 0, cx = deadCell % W;
  for (const r of (process.env.BRADS ?? '5,8,12,16').split(',').map(Number)) {
    const g = fx.slice();
    for (let y = Math.max(0, cy - r); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++) g[y * W + x] = 0;
    if (!propagate(g, allLines)) { if (DBG) console.error('box r', r, 'propagate fail'); continue; }
    clampG = g;
    for (let i = 0; i < S; i++) xr[i] = xc[i] = g[i] ? (g[i] === 1 ? 1 : 0) : 1 / (1 + Math.exp(-lodds(i)));
    const t = dnc(+(process.env.BT ?? 500));
    clampG = null;
    if (DBG) console.error('box r', r, 'dnc', t, 'work', work);
    if (t >= 0) return true;
  }
  return false;
}
function lns() {
  const lo = new Float64Array(S);
  for (let i = 0; i < S; i++) lo[i] = lodds(i);
  const cy = (deadCell / W) | 0, cx = deadCell % W;
  for (const r of (process.env.RADS ?? '4,7,11,16,24').split(',').map(Number)) {
    const g = fx.slice();
    for (let y = Math.max(0, cy - r); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++) g[y * W + x] = 0;
    if (!propagate(g, allLines)) { if (DBG) console.error('lns r', r, 'propagate fail'); continue; }
    dnodes = 0;
    const res = dfsFill(g, lo, +(process.env.NODES ?? 2000));
    if (DBG) console.error('lns r', r, res ? 'OK' : 'fail', 'nodes', dnodes, 'work', work);
    if (res && check(res)) return res;
  }
  return null;
}
const snapAt = (process.env.SNAP ?? '').split(',').filter(Boolean).map(Number), snaps = [];
function snapState() { const v = new Float64Array(S); v.fxs = fx.slice(); for (let i = 0; i < S; i++) v[i] = fx[i] ? (fx[i] === 1 ? 1 : 0) : 1 / (1 + Math.exp(-lodds(i))); return v; }
function check(g) {
  for (let k = 0; k < N; k++) {
    const r = []; let run = 0;
    for (const c of idx[k]) { if (g[c] === 1) run++; else if (run) { r.push(run); run = 0; } }
    if (run) r.push(run);
    const c = clues[k];
    if (r.length !== c.length || r.some((v, i) => v !== c[i])) return false;
  }
  return true;
}
// ---------- pipeline ----------
let seed = 12345;
const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
for (let i = 0; i < S; i++) { xr[i] = rnd(); xc[i] = rnd(); }
let r = dnc(T1), how = 'dnc', gl = null;
if (r < 0) {
  const d = decimate();
  const g = new Uint8Array(S);
  for (let i = 0; i < S; i++) g[i] = fx[i] || (lodds(i) > 0 ? 1 : 2);
  if (d === 'solved' && check(g)) { how = 'dec'; r = 0; for (let i = 0; i < S; i++) pr[i] = g[i] === 1 ? 1 : 0; }
  else if (d === 'dead' && process.env.BOX && boxDnc()) { how = 'box'; r = 0; }
  else if (d === 'dead' && LNS && (gl = lns())) { how = 'lns'; r = 0; for (let i = 0; i < S; i++) pr[i] = gl[i] === 1 ? 1 : 0; }
  else {
    snaps.push(snapState());
    if (process.env.PL) { const pl = readFileSync(process.env.PL, 'utf8').trim().split('\n').join(''); let d = 0, u = 0; for (let i = 0; i < S; i++) { if (!fx[i]) u++; else if ((pl[i] === '#') !== (fx[i] === 1)) d++; } console.error('dead state: fixed-wrong vs planted', d, 'unknown', u); if (process.env.MAPD) for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const i = y * W + x; r += !fx[i] ? '?' : ((pl[i] === '#') !== (fx[i] === 1)) ? 'X' : (fx[i] === 1 ? '#' : '.'); } console.error(r); } }
    const res = [];
    for (const v of snaps) { xr.set(v); xc.set(v); if (process.env.CLAMP) clampG = v.fxs; const t = dnc(T2); clampG = null; res.push(t); if (t >= 0 && !process.env.ALL) { r = t; break; } }
    if (process.env.ALL) r = res.find((t) => t >= 0) ?? -1;
    how = 'rescue(' + d + ':' + res.join('/') + ')';
  }
}
const g = new Uint8Array(S);
for (let i = 0; i < S; i++) g[i] = pr[i] ? 1 : 2;
console.log(W, H, r >= 0 && check(g) ? 'SOLVED' : 'FAIL', how, 'work', work);
