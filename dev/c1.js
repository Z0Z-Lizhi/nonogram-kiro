// Compact solver candidate (pre-minification). BP + DnC restarts; one automaton forward-backward for both
// (sum mode = BP line marginals, max mode = DnC projection via max-marginals).
const fs = require('fs');
const I = (process.env.MAKEFUN_INPUT_DIR || '/input') + '/', O = (process.env.MAKEFUN_OUTPUT_DIR || '/output') + '/';
const T = +(process.env.NG_WORK || 3e8);
let used = 0, seed = 12345;
const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;

// line automaton forward-backward. c: clue, a/b: emission weight of filled/empty per cell, mx: max instead of sum.
// returns array r: r[i] = (filled mass) / (filled + empty mass); NaN/0 handled by caller
function fb(c, a, b, mx) {
  const n = a.length, t = [0]; // state types: 0 gap (self loop), 1 filled
  for (const l of c) { for (let i = 0; i < l; i++) t.push(1); t.push(0); }
  const S = t.length, F = [], G = [], r = [];
  // forward
  let p = [1];
  for (let i = 0; i < n; i++) {
    const q = [];
    let z = 0;
    for (let s = 0; s < S; s++) {
      const u = p[s - 1] || 0, v = t[s] ? 0 : p[s] || 0;
      q[s] = (mx ? Math.max(u, v) : u + v) * (t[s] ? a[i] : b[i]);
      z += q[s];
    }
    for (let s = 0; s < S; s++) q[s] /= z;
    F.push(p = q);
  }
  // backward
  p = [];
  for (let s = 0; s < S; s++) p[s] = s >= S - 2 ? 1 : 0;
  for (let i = n; i--; ) {
    G[i] = p;
    const q = [];
    let z = 0;
    for (let s = 0; s < S; s++) {
      const u = (p[s + 1] || 0) * (t[s + 1] ? a[i] : b[i]), v = t[s] ? 0 : p[s] * b[i];
      q[s] = mx ? Math.max(u, v) : u + v;
      z += q[s];
    }
    for (let s = 0; s < S; s++) q[s] /= z;
    p = q;
  }
  for (let i = 0; i < n; i++) {
    let f = 0, e = 0;
    for (let s = 0; s < S; s++) {
      const v = F[i][s] * G[i][s];
      if (t[s]) f = mx ? Math.max(f, v) : f + v; else e = mx ? Math.max(e, v) : e + v;
    }
    r[i] = f / (f + e);
  }
  return r;
}

const cl = (v) => Math.min(Math.max(v, 1e-9), 1 - 1e-9);
const P = fs.readdirSync(I).map((d) => {
  const L = fs.readFileSync(I + d + '/puzzle.txt', 'utf8').trim().split('\n');
  const [W, H] = L[0].split(' ').map(Number);
  return { d, W, H, C: L.slice(1, 1 + W + H).map((l) => l.split(' ').map(Number).filter((x) => x)) };
}).sort((x, y) => x.W * x.H - y.W * y.H);
const BPIT = +(process.env.NG_BPIT || 300), CAP = +(process.env.NG_CAP || 800), MIX = +(process.env.NG_MIX || 0.3), BETA = +(process.env.NG_BETA || 0.5);
P.forEach((p, q) => {
  const { W, H, C } = p, S = W * H, N = W + H, end = used + (T - used) / (P.length - q);
  const X = [...Array(N)].map((_, k) => [...Array(k < H ? W : H)].map((_, i) => (k < H ? k * W + i : i * W + k - H)));
  // BP
  const m = [Array(S).fill(0.5), Array(S).fill(0.5)];
  for (let it = 0; it < BPIT; it++) {
    for (let k = 0; k < N; k++) {
      const o = k < H ? 0 : 1, ix = X[k], pp = ix.map((c) => m[1 - o][c]);
      const r = fb(C[k], pp, pp.map((v) => 1 - v), 0);
      ix.forEach((c, i) => {
        if (r[i] == r[i]) { const a = cl(pp[i]), v = cl(r[i]); m[o][c] = (m[o][c] + (v * (1 - a)) / (v * (1 - a) + (1 - v) * a)) / 2; }
      });
    }
    used += S;
  }
  const bel = m[0].map((v, c) => { const a = cl(v), b = cl(m[1][c]); return (a * b) / (a * b + (1 - a) * (1 - b)); });
  const PD = (x, o) => {
    const g = [];
    for (let k = o ? H : 0; k < (o ? N : H); k++) {
      const ix = X[k], r = fb(C[k], ix.map((c) => Math.exp(2 * x[c] - 1)), ix.map(() => 1), 1);
      ix.forEach((c, i) => (g[c] = r[i] > 0.5 ? 1 : 0));
    }
    return g;
  };
  let pr = [];
  search: while (used < end) {
    const xr = bel.map((v) => MIX * v + (1 - MIX) * rnd()), xc = bel.map((v) => MIX * v + (1 - MIX) * rnd());
    for (let t = 0; t < CAP && used < end; t++) {
      pr = PD(xr, 0);
      const pc = PD(xc, 1);
      used += S;
      if (pr.every((v, i) => v == pc[i])) break search;
      for (let i = 0; i < S; i++) {
        const mm = pr[i] - (xr[i] + xc[i]) / 2 + pc[i];
        xr[i] += BETA * (mm - pr[i]);
        xc[i] += BETA * (mm - pc[i]);
      }
    }
  }
  fs.mkdirSync(O + p.d, { recursive: true });
  let out = '';
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) out += pr[y * W + x] ? '#' : '.'; out += '\n'; }
  fs.writeFileSync(O + p.d + '/solution.txt', out);
});
