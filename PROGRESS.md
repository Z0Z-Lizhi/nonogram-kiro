# PROGRESS

## Current best version

`main.ts`, v4: `dev/golf3.js` packed by `dev/pack.mjs` into a 1184 B self-extracting file. Algorithm: 300 BP sweeps give cell beliefs, then DnC/RRR restarts from 0.3*belief + 0.7*random, 800 iterations each. After every failed restart, the DnC iterate q = (row replica + column replica)/2, clipped to [0,1], becomes weak evidence 0.45 + q/10 on each cell, and 30 more BP sweeps run with that evidence from the current messages, so the next restart starts from a different BP fixed point. Budget: 2.7e8 work units per set, with a BP sweep counted at 9 units per cell (its real cost relative to a DnC iteration; v2/v3 counted 3). Two passes: every puzzle, in id order, first gets 0.4 of an equal share of what is left; then the unsolved ones split the rest, so one hard puzzle gets about 1.5e8 instead of about 5e7. Rebuild with `node dev/pack.mjs dev/golf3.js main.ts` (byte-identical).

| Metric | Target | Measured (v4 packed `main.ts`, 2026-12-03) |
|---|---|---|
| 1. Practice set | 10/10 | **10/10** (4.9 s) |
| 2. Fresh sets | >= 49/50 | **45/50** on fresh-1..50, 8/10 on holdout fresh-51..60, 35/40 on fresh-61..100, 88/100 in total (not met; v2 had 37/50) |
| 3. Determinism | byte-identical | two runs of practice, and fresh-1..100 packed vs unpacked source: `diff -r` empty |
| 4. Time per set | <= 30 s | worst single runs 25.6 s (fresh-73), 25.5 s (fresh-7), 25.4 s (fresh-42), all sets that spend the whole budget |
| 5. Size | <= 850 B (target 650) | **1184 B** (not met) |

v4 failures in fresh-1..100: s7 i009, s8 i009, s21 i008, s23 i009, s42 i010, s53 i007, s60 i009, s61 i008, s67 i007, s72 i009, s73 i007 i010, s92 i010 (all 60-70 tier).

Step by step on fresh-1..100 (sets fully solved): readable v1 + BP re-run (`dev/solver2.js`) 86/100; plus two-pass budget (`dev/solver3.js`) 89/100; golfed v4 88/100.

### Why the BP re-run helps (FEAT-004 diagnosis)

Why the BP re-run helps: on hard puzzles BP does not converge (message change per sweep stays around 5e-3 instead of dropping to 1e-5), and its rounded beliefs agree with the planted grid in only 79-96% of cells, against 97-99% on puzzles DnC solves. DnC success follows that accuracy. A DnC start of 0.4*planted + 0.6*random solves in 10-30 iterations, so the basin is reachable when the start carries enough information. Re-running BP with weak evidence gives each restart a different BP fixed point. Random evidence (0.5 + 0.2*(random-0.5)) works almost as well (24 vs 27-31 of 64 on the hard pool), so most of the gain is that diversity.

v2 details follow.

v1 (`dev/solver.js`) packed the same way is 1455 B. v2's BP is about 3x slower per line than v1's, which costs about 2 s per set.

### Packed format

`main.ts` is `eval(''+require('zlib').brotliDecompressSync(require('fs').readFileSync(__filename).slice(101,-2)))/*<raw Brotli bytes>*/`. It reads only its own file. Node 22.23.4 strips types from it and runs it as CommonJS (`require` and `__filename` exist); bytes that are not UTF-8 sit inside the block comment, so the parser never sees them. The raw bytes cost 1 B each, against 4/3 B for a base64 string: at this payload the base64 loader gives 1381-1457 B where the raw one gives 1085-1142 B. `dev/pack.mjs` skips payloads that contain `*/`, and also tries `inflateRawSync` (always 20-50 B larger here). The file is binary, so view it with `head -c 101 main.ts`.

### Size versus score (all packed with `dev/pack.mjs`)

| Variant | Size | Score |
|---|---|---|
| v1 `dev/solver.js` packed as is | 1455 B | 38/50 fresh |
| v2 `dev/golf.js` (exact BP + DnC) | 1088 B | 37/50 fresh, 8/10 holdout |
| `dev/golf_sbp.js`: BP replaced by sampled line patterns (F in log-sum-exp mode + stochastic backtrack) | 916 B | 0/24 fresh-1..24, practice 9/10 |
| `dev/golf_dnc.js`: pure DnC from uniform random starts | 809 B | 2/50 fresh (4/24 with longer or no restart caps) |

BP costs about 280 B packed, and dropping it costs more than 30 sets of 50, so 850 B is out of reach with this algorithm. The packed DnC skeleton alone (input, output, budget, F, RRR) is about 700 B. A log-domain BP that reuses F's block DP for the forward pass (tried, not kept) came out at 1104 B and 2.5x slower, so the HMM version stayed.

v2 failures in fresh-1..60, all 40-70 tier puzzles: s1 i007, s4 i007, s5 i009, s6 i009, s7 i009, s8 i009, s16 i010, s18 i007, s21 i008, s23 i009, s31 i007, s42 i010, s44 i007 i009, s53 i007, s60 i009 (v1 failed s4 i006, s5 i009, s7 i009 i010, s8 i009, s16 i010, s18 i007, s21 i008, s23 i009, s31 i007, s33 i010, s42 i010, s44 i009, s52 i010, s53 i007, s60 i009).

## Findings so far

- Per-puzzle difficulty, 60-70 tier of fresh-1..30 (120 puzzles): at 4.5e7 units per puzzle (the in-set share) 109-112 of 120 solve; at 1e8, 112/120; giving the 8 failures 4e8 each solves only 2 more. A few percent of big puzzles need far more than 100 restarts, so faster code alone cannot reach 49/50.
- On 14 hard instances, none of these raised the success rate: DnC cap 3000 or 20000 instead of 800 (runs stagnate), belief mix 0, 0.5 or 0.7, beta 0.25, per-iteration noise, clipped/tanh/cubic projection weights, adaptive per-line concur weights, soft projections (BP line marginals at temperature 1/4, 1/10), reinforced BP.
- Re-running BP from random messages before each restart (`work/g7.js` idea) solved 5-6 of the 14 hard instances at 1.2e8 instead of 2-3, but on the 120-puzzle test at the in-set budget it was no better than reusing one BP result (110-112 vs 109 of 120), so v1 keeps the single BP.
- Exact repair around DnC near-solutions (cells where row and column projections agree are fixed, mismatched cells plus a radius-2/4 box or their whole lines are freed, then exact line propagation + DFS) fails on every stuck state: the near-solutions are 100-200 cells away from the planted grid, so they are false minima, not near misses.
- BP beliefs are overconfident: cells with belief above 0.9999 still disagree with the planted grid in 8-209 cells per hard puzzle. Line solving plus probing fixes 0-125 cells of 2350-4690 on these puzzles.
- On the 60–70 tier, line solving fixes almost nothing: 2 of 4026 cells on practice i007. Probing plus DFS goes nowhere at that size.
- RRR DnC on the 60–70 tier: about 75% of puzzles converge within 3k iterations. The rest are hard for the puzzle itself: 6 different seeds all fail, and some still fail at 150k iterations. β (0.15–1.0), Gauss–Seidel ordering, swapped projection order, two-set RRR (rows vs columns) and clamping did not help.
- BP (forward-backward line marginals) converges. Using its posteriors to start DnC solves some hard puzzles in under 1k iterations but loses others. BP decimation plus exact propagation without backtracking dead-ends.
- DnC also fails now and then on small puzzles (15–30), which an exact solver (line DP plus DFS) should handle.

## Rule interpretations (kit-lite/RULES.txt is authoritative)

- **Size counts the whole submitted repository snapshot**: every file's bytes plus its path bytes, and a file identical to the kit's starter at its path counts 0. The snapshot that gets submitted should hold only `main.ts` (no README, zip, dev/ or PROGRESS.md), or the size grows.
- A seeded PRNG is allowed: RULES only require byte-identical output across two runs and no clock or environment as a source of variation.
- Repo limit is 1 MiB. Unsolved puzzles must still be answered in a valid format (v0 always writes the row-projection grid).

## Dev tools (dev/)

- `dev/gen.sh A B`: draws fresh sets fresh-A..fresh-B with the official generator into `/projects/sandbox/work/fresh/sK`
- `dev/run.sh main.ts IN OUT`: runs one set, checks it with the official checker, reports time
- `dev/fresh.sh main.ts A B`: runs many sets in parallel and summarizes
- `dev/pack.mjs SRC OUT`: terser + Brotli, writes the self-extracting `main.ts` (terser lives in `/projects/sandbox/work/node_modules`, not in the repo); `dev/golf.js` is the source of the current `main.ts`
- `dev/dnc.mjs`, `dev/hy.mjs`, `dev/hy2.mjs`, `dev/bp.mjs`: algorithm experiments; `dev/planted.ts`: dumps the planted grid of a fresh instance

## Next steps

1. Look for a method that solves the remaining 3-7% of 60-70 puzzles; restart-based DnC is at its limit.
2. Size: 1088 B now. Getting to 850 B needs a BP that is about 240 B smaller packed, or a different algorithm. Golf candidates that are left: shared slack computation for F and M, no reversed copies in M, a cheaper NaN guard in the message update.
