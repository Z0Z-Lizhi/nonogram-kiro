// 2N-square DnC prototype (Elser): red squares slide in rows, blue in columns; concur = min-cost matching.
// node dev/sq.mjs puzzle.txt [beta] [maxIter] [seed]
import { readFileSync } from 'node:fs';
const text = readFileSync(process.argv[2], 'utf8');
const BETA = +(process.argv[3] ?? 0.5), MAXIT = +(process.argv[4] ?? 3000);
let seed = +(process.argv[5] ?? 1);
const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
const L = text.trim().split('\n');
const [W, H] = L[0].split(' ').map(Number);
const clues = L.slice(1, 1 + H + W).map((l) => (l === '0' ? [] : l.split(' ').map(Number)));
const RAD = +(process.env.RAD ?? 2), EPS = +(process.env.EPS ?? 0.01);
// red squares per row
const rRow = [], r0 = [0];
for (let r = 0; r < H; r++) { const n = clues[r].reduce((a, b) => a + b, 0); for (let t = 0; t < n; t++) rRow.push(r); r0.push(rRow.length); }
const bCol = [], b0 = [0];
for (let c = 0; c < W; c++) { const n = clues[H + c].reduce((a, b) => a + b, 0); for (let t = 0; t < n; t++) bCol.push(c); b0.push(bCol.length); }
const N = rRow.length;
if (bCol.length !== N) throw new Error('count mismatch');
// state
const zr = new Float64Array(N), zb = new Float64Array(N); // red x, blue y
for (let k = 0; k < N; k++) { zr[k] = rnd() * (W - 1); zb[k] = rnd() * (H - 1); }
// projection of a line's squares (positions pos[a..b)) onto valid arrangement for clue c of length n -> out[a..b)
const ord = new Int32Array(200), A = new Float64Array(200), DP = new Float64Array(82 * 82), ARG = new Int32Array(82 * 82);
function projLine(c, n, pos, a, b, out) {
  const m = b - a;
  if (!m) return;
  for (let i = 0; i < m; i++) ord[i] = a + i;
  const o = Array.from(ord.subarray(0, m)).sort((p, q) => pos[p] - pos[q] || p - q);
  let tot = -1; for (const l of c) tot += l + 1;
  const slack = n - tot; // starts: block j start in [lo_j, lo_j+slack], lo_j = sum_{t<j}(l_t+1)
  let lo = 0, idx = 0;
  const R = slack + 1;
  for (let j = 0; j < c.length; j++) {
    const l = c[j];
    let sA = 0, sA2 = 0;
    for (let t = 0; t < l; t++) { const v = pos[o[idx + t]] - t; sA += v; sA2 += v * v; }
    let best = 1e18, barg = -1;
    for (let d = 0; d <= slack; d++) {
      const s = lo + d;
      const cost = sA2 - 2 * s * sA + l * s * s;
      if (j > 0) { const v = DP[(j - 1) * R + d]; if (v < best) { best = v; barg = d; } } // prefix min over d' <= d (start offsets monotone)
      DP[j * R + d] = cost + (j > 0 ? best : 0);
      ARG[j * R + d] = barg;
    }
    lo += l + 1; idx += l;
  }
  // backtrack
  const J = c.length - 1;
  let bd = 0, bv = 1e18;
  for (let d = 0; d <= slack; d++) if (DP[J * R + d] < bv) { bv = DP[J * R + d]; bd = d; }
  const starts = [];
  for (let j = J; j >= 0; j--) { starts[j] = bd; bd = ARG[j * R + bd]; }
  lo = 0; idx = 0;
  for (let j = 0; j < c.length; j++) { const s = lo + starts[j]; for (let t = 0; t < c[j]; t++) out[o[idx + t]] = s + t; lo += c[j] + 1; idx += c[j]; }
}
const par = new Float64Array(N), pab = new Float64Array(N);
function PA(xr, xb) {
  for (let r = 0; r < H; r++) projLine(clues[r], W, xr, r0[r], r0[r + 1], par);
  for (let c = 0; c < W; c++) projLine(clues[H + c], H, xb, b0[c], b0[c + 1], pab);
}
// matching via auction on sparse candidates. red k at (rRow[k], yr[k]); blue j at (yb[j], bCol[j]).
const price = new Float64Array(N), owner = new Int32Array(N).fill(-1), assign = new Int32Array(N).fill(-1);
let auctionWork = 0;
function match(yr, yb) {
  // buckets of blue by (col, rounded row)
  const bucket = new Map();
  for (let j = 0; j < N; j++) { const key = bCol[j] * 1000 + Math.max(-50, Math.min(H + 50, Math.round(yb[j]))) + 100; let a = bucket.get(key); if (!a) bucket.set(key, (a = [])); a.push(j); }
  { let mn = Infinity; for (let j = 0; j < N; j++) if (price[j] < mn) mn = price[j]; for (let j = 0; j < N; j++) price[j] -= mn; }
  owner.fill(-1); assign.fill(-1);
  const queue = [];
  for (let k = 0; k < N; k++) queue.push(k);
  let qh = 0;
  while (qh < queue.length) {
    const k = queue[qh++];
    const r = rRow[k], x = yr[k];
    let b1 = -1e18, b2 = -1e18, j1 = -1;
    for (let rad = RAD; ; rad += 2) {
      b1 = -1e18; b2 = -1e18; j1 = -1;
      const cx = Math.round(x);
      for (let c = Math.max(0, cx - rad); c <= Math.min(W - 1, cx + rad); c++) for (let y = r - rad; y <= r + rad; y++) {
        const a = bucket.get(c * 1000 + y + 100);
        if (!a) continue;
        for (const j of a) { auctionWork++; const v = -((x - c) ** 2 + (yb[j] - r) ** 2) - price[j]; if (v > b1) { b2 = b1; b1 = v; j1 = j; } else if (v > b2) b2 = v; }
      }
      if (rad > W + H + 100) break;
      const bound = -((rad - 0.5) ** 2);
      if (j1 >= 0 && b2 >= bound) break;
    }
    if (b2 === -1e18) b2 = b1 - 1;
    price[j1] += b1 - b2 + EPS;
    const prev = owner[j1];
    owner[j1] = k; assign[k] = j1;
    if (prev >= 0) { assign[prev] = -1; queue.push(prev); }
  }
}
const ycr = new Float64Array(N), ycb = new Float64Array(N);
let it;
const cnt = new Int32Array(W * H);
PA(zr, zb);
for (it = 0; it < MAXIT; it++) {
  // solved?
  cnt.fill(0);
  for (let k = 0; k < N; k++) cnt[rRow[k] * W + par[k]]++;
  let bad = 0;
  for (let j = 0; j < N; j++) cnt[pab[j] * W + bCol[j]]--;
  for (let i = 0; i < W * H; i++) if (cnt[i]) bad += Math.abs(cnt[i]);
  if (it % +(process.env.EV ?? 200) === 0) console.error(it, 'bad', bad, 'auction', auctionWork);
  if (!bad) break;
  for (let k = 0; k < N; k++) ycr[k] = 2 * par[k] - zr[k];
  for (let j = 0; j < N; j++) ycb[j] = 2 * pab[j] - zb[j];
  match(ycr, ycb);
  for (let k = 0; k < N; k++) { const j = assign[k]; zr[k] += BETA * (bCol[j] - par[k]); zb[j] += BETA * (rRow[k] - pab[j]); }
  PA(zr, zb);
}
console.log(W, H, 'iters', it, it < MAXIT ? 'SOLVED' : 'FAIL', 'auction', auctionWork);
