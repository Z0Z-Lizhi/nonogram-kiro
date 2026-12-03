// BP + decimation prototype. node dev/bp.mjs puzzle.txt
import { readFileSync } from 'node:fs';
const text = readFileSync(process.argv[2], 'utf8');
const ITER = +(process.env.ITER ?? 30), DAMP = +(process.env.DAMP ?? 0.5), BATCH = +(process.env.BATCH ?? 0.02);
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
// forward-backward marginals. pf[i]: prior prob filled (0..1). out mf[i]: posterior prob filled. returns false if Z=0
const A = new Float64Array(82 * 82), B = new Float64Array(82 * 82), sA = new Float64Array(82), sB = new Float64Array(82);
const PF = new Float64Array(82), PE = new Float64Array(82), df = new Float64Array(83);
function marg(c, pf, mf, n) {
  const m = c.length, R = n + 1;
  for (let i = 0; i < n; i++) { PF[i] = pf[i]; PE[i] = 1 - pf[i]; }
  // A[j*R+i]: weight of cells 0..i-1 with first j blocks done; cell i-1 either empty or end of block j
  A[0] = 1;
  for (let i = 1; i <= n; i++) A[i] = A[i - 1] * PE[i - 1];
  for (let j = 1; j <= m; j++) {
    const l = c[j - 1], o = j * R, q = (j - 1) * R;
    A[o] = 0;
    for (let i = 1; i <= n; i++) {
      let v = A[o + i - 1] * PE[i - 1];
      const s = i - l;
      if (s >= 0 && (j === 1 || s >= 1)) {
        let p = j === 1 ? A[q + s] : A[q + s - 1] * PE[s - 1];
        for (let t = s; t < i && p; t++) p *= PF[t];
        v += p;
      }
      A[o + i] = v;
    }
    // rescale row to avoid underflow: not needed per row since products bounded; keep simple
  }
  const Z = A[m * R + n];
  if (!(Z > 0)) return false;
  // B[j*R+i]: weight of cells i..n-1 containing blocks j..m-1, cell i either empty or start of block j
  for (let j = m; j >= 0; j--) {
    const o = j * R;
    B[o + n] = j === m ? 1 : 0;
    for (let i = n - 1; i >= 0; i--) {
      let v = B[o + i + 1] * PE[i];
      if (j < m) {
        const l = c[j], e = i + l;
        if (e <= n && (j === m - 1 || e < n)) {
          let p = j === m - 1 ? B[(j + 1) * R + e] : B[(j + 1) * R + e + 1] * PE[e];
          for (let t = i; t < e && p; t++) p *= PF[t];
          v += p;
        }
      }
      B[o + i] = v;
    }
  }
  // filled marginal: block j at [s, s+l): left weight * prod PF * right weight
  df.fill(0, 0, n + 1);
  for (let j = 0; j < m; j++) {
    const l = c[j];
    for (let s = 0; s + l <= n; s++) {
      const e = s + l;
      let left = j === 0 ? A[s] : s >= 1 ? A[j * R + s - 1] * PE[s - 1] : 0;
      if (!left) continue;
      let right = j === m - 1 ? B[(j + 1) * R + e] : e < n ? PE[e] * B[(j + 1) * R + e + 1] : 0;
      if (!right) continue;
      let p = left * right;
      for (let t = s; t < e && p; t++) p *= PF[t];
      df[s] += p; df[e] -= p;
    }
  }
  let run = 0;
  for (let i = 0; i < n; i++) { run += df[i]; let v = run / Z; mf[i] = v < 0 ? 0 : v > 1 ? 1 : v; }
  return true;
}
// messages: msg[k][i] = prob filled sent from line k to its cell i (extrinsic)
const msgR = new Float64Array(S).fill(0.5), msgC = new Float64Array(S).fill(0.5); // from row / from col
if (process.env.BSEED) { let z = +process.env.BSEED; const rr = () => (z = (Math.imul(z, 1103515245) + 12345) >>> 0) / 2 ** 32; const A = +(process.env.BAMP ?? 0.8); for (let i = 0; i < S; i++) { msgR[i] = 0.5 + A * (rr() - 0.5); msgC[i] = 0.5 + A * (rr() - 0.5); } }
const fx = new Uint8Array(S);
const hf = new Float64Array(S); const RE = +(process.env.RE ?? 0);
const lg = (p) => Math.log(p / (1 - p)), sg = (x) => 1 / (1 + Math.exp(-x));
const pf = new Float64Array(81), mf = new Float64Array(81);
const clamp = (v) => (v < 1e-9 ? 1e-9 : v > 1 - 1e-9 ? 1 - 1e-9 : v);
function bpIter() {
  let delta = 0;
  for (let k = 0; k < N; k++) {
    const ix = idx[k], n = ix.length, inn = k < H ? msgC : msgR, out = k < H ? msgR : msgC;
    for (let i = 0; i < n; i++) { const c = ix[i]; pf[i] = fx[c] ? (fx[c] === 1 ? 1 : 0) : (RE ? clamp(sg(lg(clamp(inn[c])) + hf[c])) : inn[c]); }
    if (!marg(clues[k], pf, mf, n)) return -1;
    for (let i = 0; i < n; i++) {
      const c = ix[i];
      if (fx[c]) continue;
      const p = clamp(pf[i]), q = clamp(mf[i]);
      // extrinsic: posterior / prior in odds
      const o = (q / (1 - q)) / (p / (1 - p));
      let e = o / (1 + o);
      e = clamp(e);
      const nv = DAMP * out[c] + (1 - DAMP) * e;
      delta = Math.max(delta, Math.abs(nv - out[c]));
      out[c] = nv;
    }
  }
  return delta;
}
// simple check
function check(g) {
  for (let k = 0; k < N; k++) {
    const ix = idx[k]; const r = []; let run = 0;
    for (const c of ix) { if (g[c] === 1) run++; else if (run) { r.push(run); run = 0; } }
    if (run) r.push(run);
    const cl = clues[k];
    if (r.length !== cl.length || r.some((v, i) => v !== cl[i])) return false;
  }
  return true;
}
// ---- exact line solver: cells 0 unknown 1 filled 2 empty ----
const F = new Uint8Array(82 * 40), G = new Uint8Array(82 * 40), a = new Uint8Array(83), dF = new Int32Array(83), emp = new Uint8Array(83), E = new Int32Array(83);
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
  dF.fill(0, 0, n + 3); emp.fill(0, 0, n + 2);
  for (let i = 1; i <= n; i++) { if (a[i] === 1) continue; for (let j = 0; j <= m; j++) if (F[i * R + j] && G[i * R + j]) { emp[i] = 1; break; } }
  for (let j = 0; j < m; j++) { const l = c[j]; for (let st = 1; st + l - 1 <= n; st++) { const e = st + l - 1; if (a[st - 1] !== 1 && a[e + 1] !== 1 && F[(st - 1) * R + j] && G[(e + 1) * R + j + 1] && noEmp(st, e)) { dF[st]++; dF[e + 1]--; } } }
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

if (process.env.DEC) {
  // decimation: BP ITER iters, then fix top BATCH fraction of unknown cells by belief, propagate exactly
  const g = new Uint8Array(S);
  if (!propagate(g, allLines)) { console.log('LS contradiction'); process.exit(1); }
  fx.set(g);
  let tot = 0, flips = 0;
  for (let round = 0; round < 1000; round++) {
    let d = 0;
    for (let t = 0; t < (round ? +(process.env.ITER2 ?? 10) : ITER); t++) { d = bpIter(); tot++; if (d < 0) break; if (d < 1e-3) break; }
    const cand = []; const lo = new Float64Array(S);
    for (let i = 0; i < S; i++) if (!fx[i]) { const a = clamp(msgR[i]), b = clamp(msgC[i]); lo[i] = Math.log((a / (1 - a)) * (b / (1 - b))); cand.push(i); }
    if (!cand.length) break;
    cand.sort((p, q) => Math.abs(lo[q]) - Math.abs(lo[p]) || p - q);
    let k = Math.max(1, Math.ceil(cand.length * BATCH));
    let ok = false;
    for (; ; k = k >> 1) {
      const t = fx.slice();
      for (let u = 0; u < k; u++) t[cand[u]] = lo[cand[u]] > 0 ? 1 : 2;
      if (propagate(t, allLines)) { fx.set(t); ok = true; break; }
      if (k === 1) { const t2 = fx.slice(); t2[cand[0]] = lo[cand[0]] > 0 ? 2 : 1; flips++; if (propagate(t2, allLines)) { fx.set(t2); ok = true; } break; }
    }
    let nk = 0; for (let i = 0; i < S; i++) if (fx[i]) nk++;
    if (process.env.DBG) console.error('round', round, 'bp', tot, 'known', nk, 'k', k, 'flips', flips);
    if (!ok) {
      if (process.env.OUT) { const o = []; for (let i = 0; i < S; i++) { if (fx[i]) o.push(fx[i] === 1 ? 1 : 0); else { const a = clamp(msgR[i]), b = clamp(msgC[i]); const od = (a / (1 - a)) * (b / (1 - b)); o.push(od / (1 + od)); } } (await import('node:fs')).writeFileSync(process.env.OUT, JSON.stringify(o)); }
      console.log(W, H, 'DEC dead at round', round, 'known', nk, 'bp', tot); process.exit(0); }
  }
  console.log(W, H, check(fx) ? 'DEC SOLVED' : 'DEC wrong', 'bp', tot, 'flips', flips);
  process.exit(0);
}
let rounds = 0;
for (let it = 0; it < ITER; it++) {
  const d = bpIter();
  const g = new Uint8Array(S); let conf = 0;
  for (let i = 0; i < S; i++) {
    let o;
    if (fx[i]) g[i] = fx[i]; else { const a = clamp(msgR[i]), b = clamp(msgC[i]); const odds = (a / (1 - a)) * (b / (1 - b)) * Math.exp(hf[i]); g[i] = odds > 1 ? 1 : 2; if (odds > 1e4 || odds < 1e-4) conf++; }
  }
  if (RE) for (let i = 0; i < S; i++) hf[i] += RE * (lg(clamp(msgR[i])) + lg(clamp(msgC[i])) + hf[i]) * 0 + RE * Math.sign(lg(clamp(msgR[i])) + lg(clamp(msgC[i])) + hf[i]);
  if (it % 10 === 0 && process.env.DBG) console.error(it, 'delta', d.toFixed(4), 'conf', conf, 'valid', check(g));
  if (check(g)) { console.log(W, H, 'BP solved at', it); process.exit(0); }
}
if (process.env.OUT) { const o = []; for (let i = 0; i < S; i++) { const a = clamp(msgR[i]), b = clamp(msgC[i]); const od = (a / (1 - a)) * (b / (1 - b)); o.push(od / (1 + od)); } (await import('node:fs')).writeFileSync(process.env.OUT, JSON.stringify(o)); }
if (process.env.PL) {
  const pl = readFileSync(process.env.PL, 'utf8').trim().split('\n').join('');
  const bins = {};
  for (let i = 0; i < S; i++) { const a = clamp(msgR[i]), b = clamp(msgC[i]); const lo = Math.log10((a / (1 - a)) * (b / (1 - b))); const v = pl[i] === '#' ? 1 : 2; const pred = lo > 0 ? 1 : 2; const bk = Math.min(9, Math.floor(Math.abs(lo))); bins[bk] ??= [0, 0]; bins[bk][pred === v ? 0 : 1]++; }
  console.log('|log10 odds| bin: [agree, disagree] with planted', JSON.stringify(bins));
}
console.log(W, H, 'FAIL');
