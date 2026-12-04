# PROGRESS

## Size work (FEAT-001, 2026-12-03): 1184 B -> 1110 B

`main.ts` is now `dev/golf5.js` packed with `RENAME=8000 SEED=4 node dev/pack.mjs dev/golf5.js main.ts`. Same algorithm and byte-identical output to v4 (practice and fresh-1..50 identical: 10/10, 45/50, same failures s7 s8 s21 s23 s42; single-run s7 27.3 s on today's slower machine, v4 27.3 s too). Savings: loader reads the fs module into the global `f` that the payload reuses and no longer slices off the trailing `*/` (Brotli ignores trailing bytes), fixed `/input` and `/output` paths (no env fallbacks), cell indices carry the column offset so F and the BP sweep lose the `o` offset, two passes as a loop, `filter(Number)`, and `dev/rename.mjs` (hill-climb over bijective single-letter renamings, scored by Brotli size, about 20 B).
Because main.ts has fixed paths, test it with `RUN=run2.sh dev/fresh.sh main.ts A B` or `dev/run2.sh` (they load `dev/shim.js`, which maps /input and /output to SHIM_IN and SHIM_OUT). `mkdirSync` needs `{recursive:!0}`: pass 2 re-enters solved-failed puzzles and plain mkdir throws EEXIST (37/50 when dropped).
The golf is saturated: further micro changes (NaN guard `||`, helper dedupe) move the Brotli size by less than the rename noise (+-3 B). The 660 B target is not reachable with this algorithm: 1110 B = 101 B loader + about 1000 B payload for about 1900 characters of minified code, and the remaining unique code (F, H/M, BP sweep, DnC loop, I/O) would need to halve.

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

On hard puzzles BP does not converge (message change per sweep stays around 5e-3 instead of dropping to 1e-5), and its rounded beliefs agree with the planted grid in only 79-96% of cells, against 97-99% on puzzles DnC solves. DnC success follows that accuracy. A DnC start of 0.4*planted + 0.6*random solves in 10-30 iterations, so the basin is reachable when the start carries enough information. Re-running BP with weak evidence gives each restart a different BP fixed point. Random evidence (0.5 + 0.2*(random-0.5)) works almost as well (24 vs 27-31 of 64 on the hard pool), so most of the gain is that diversity.

### Earlier versions

v1 (`dev/solver.js`) packed the same way is 1455 B. v2's BP is about 3x slower per line than v1's, which costs about 2 s per set.

### Packed format

`main.ts` is `eval(''+require('zlib').brotliDecompressSync(require('fs').readFileSync(__filename).slice(101,-2)))/*<raw Brotli bytes>*/`. It reads only its own file. Node 22.23.4 strips types from it and runs it as CommonJS (`require` and `__filename` exist); bytes that are not UTF-8 sit inside the block comment, so the parser never sees them. The raw bytes cost 1 B each, against 4/3 B for a base64 string: at this payload the base64 loader gives 1381-1457 B where the raw one gives 1085-1142 B. `dev/pack.mjs` skips payloads that contain `*/`, and also tries `inflateRawSync` (always 20-50 B larger here). The file is binary, so view it with `head -c 101 main.ts`.

### Size versus score (all packed with `dev/pack.mjs`)

| Variant | Size | Score |
|---|---|---|
| v1 `dev/solver.js` packed as is | 1455 B | 38/50 fresh |
| v2 `dev/golf.js` (exact BP + DnC) | 1088 B | 37/50 fresh, 8/10 holdout |
| v3 `dev/golf2.js` (v2 + BP re-run with DnC evidence) | 1149 B | 43/50 fresh, 8/10 holdout |
| v4 `dev/golf3.js` (v3 + two-pass budget, BP counted at real cost, T 2.7e8) | 1184 B | 45/50 fresh, 88/100 on fresh-1..100 |
| `dev/golf_sbp.js`: BP replaced by sampled line patterns (F in log-sum-exp mode + stochastic backtrack) | 916 B | 0/24 fresh-1..24, practice 9/10 |
| `dev/golf_dnc.js`: pure DnC from uniform random starts | 809 B | 2/50 fresh (4/24 with longer or no restart caps) |

BP costs about 280 B packed, and dropping it costs more than 30 sets of 50, so 850 B is out of reach with this algorithm. The packed DnC skeleton alone (input, output, budget, F, RRR) is about 700 B. A log-domain BP that reuses F's block DP for the forward pass (tried, not kept) came out at 1104 B and 2.5x slower, so the HMM version stayed.

v2 failures in fresh-1..60, all 40-70 tier puzzles: s1 i007, s4 i007, s5 i009, s6 i009, s7 i009, s8 i009, s16 i010, s18 i007, s21 i008, s23 i009, s31 i007, s42 i010, s44 i007 i009, s53 i007, s60 i009 (v1 failed s4 i006, s5 i009, s7 i009 i010, s8 i009, s16 i010, s18 i007, s21 i008, s23 i009, s31 i007, s33 i010, s42 i010, s44 i009, s52 i010, s53 i007, s60 i009).

## Findings so far

FEAT-004 (2026-12-03), measured with `dev/exp.js` (single-puzzle driver with knobs) on planted puzzles drawn by `dev/genp.mjs` (same generator code, planted grid kept), sets: L200 = 200 puzzles 60-70 at density 0.49-0.53, hardL = its 39 hardest, H2 = 64 hard ones at 0.49-0.495:
- DnC success follows BP accuracy. BP rounded beliefs agree with the planted grid in 97-99% of cells on puzzles DnC solves, 77-96% on the hard ones, where BP also does not converge. On restarts, P(success) is 24% when the rounded beliefs violate 0-3 lines, 15-17% at 4-16, 4% at 17-32, 1% above.
- BP with weak correct evidence (0.45/0.55 from the planted grid, even with 20% of it flipped at random) reaches 99.6% accuracy. Evidence from the DnC iterate is only about 67% correct with structured errors, so it does not do that, but it moves BP to new fixed points: that is the v3/v4 gain (L200 failures at 1.2e8 units: 18/200 without, 4-9/200 with). Random evidence gives most of the same gain. Evidence strength 0.15-0.2 was a little better than 0.1 on hardL (22-23 vs 30 failures over 4 seeds), but full fresh-1..100 runs could not tell them apart (86-89 sets for every variant and seed).
- No gain (fresh or hardL, within noise): evidence from the lowest-mismatch iterate (worse), time-averaged iterates, binary projections, accumulated evidence, anti-evidence on alternate restarts (worse), BP restarted from flat messages, tempered BP (lower accuracy), stronger or weaker damping, fewer initial BP sweeps (100-150: worse), restart caps 200-4000, beta 0.3-1.0, Gauss-Seidel line order, swapped RRR order, direct two-set RRR (fails), binary concur, init amplitude, BP-confidence concur weights, persistent BP prior in the projection (kills DnC when coupled), early abort of restarts whose mismatch at iteration 100 is above S/100, skipping DnC when the rounded beliefs violate many lines, repeating DnC from good beliefs, hill-climbing evidence to lower violations, clamping stable cells or BP-confident cells (also with oracle values), BP decimation with or without DFS backtracking, exact repair (line propagation + DFS) around low-mismatch DnC states or low-violation BP states (contradiction at once: these are false near-solutions), budget continuation between the two passes.
- CaDiCaL (python-sat, block-start encoding) needs 117 s on a 60-70 puzzle that DnC solves in 50 iterations; 6 s on a 50x47 one. Exact search is not an option at this size.
- Budget: the remaining failures need 1e8-6e8 units each (2 of 7 not solved at 7e8), so doubling the budget fixes about 2 of 9. The readable `dev/solver3.js` (v1 BP, about 2x faster per sweep than the golfed HMM) at 2.5e8 scored 90/100 against 88/100 for v4.

Earlier findings (FEAT-002/003):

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
- `dev/exp.js puzzle.txt`: single-puzzle BP + DnC driver for experiments (env knobs EM, SWD, CNT, CP, BT, MX, PL=planted grid, BPQ/MAP for BP accuracy); `dev/genp.mjs OUT N DLO DHI SEED`: draws 60-70 puzzles with the generator's code and keeps the planted grid
- `dev/dnc.mjs`, `dev/hy.mjs`, `dev/hy2.mjs`, `dev/bp.mjs`: algorithm experiments; `dev/planted.ts`: dumps the planted grid of a fresh instance

## Next steps

1. The tail (about 3% of 60-70 puzzles, 12 of 100 sets) needs a new idea; every restart, BP and repair variant tried in FEAT-004 is within noise of v4.
2. Size: 1184 B. 850 B needs roughly 330 B less, which BP's share alone (about 280 B) does not allow.

## FEAT-001 rewrite attempt (2026-12-04, solver branch): 660 B gate not reachable, rewrite discarded

main.ts stays at 3a1938b (1110 B). Size floor check: the BP-free pure DnC skeleton (`dev/golf_dnc.js` with fixed /input and /output paths, packed with RENAME) is about 740 B (737 B in a rough run) and solves 2/50 of fresh-1..50. That floor already exceeds 660 B by about 80 B before any BP or restart logic is added, and BP alone costs about 280 B and is worth about 40 of 50 sets. Merging BP and DnC into one forward-backward routine can save at most part of the BP's 280 B (the F DP is max-plus, the BP pass is sum-product over a different state layout), so the best realistic size for a solver at the 45/50 level is about 950-1000 B. Gate "main.ts <= 660 B with fresh >= 45/50" is therefore not met by any variant known; no new variant was built or committed.

## FEAT-002 (2026-12-04, solver branch): no gain, main.ts unchanged

Knob sweep on fresh-1..100 with `dev/x1.js` (golf5 plus env knobs EV = evidence half-range, default .05, and DM = message damping divisor, default 2), run by `RUN=run3.sh dev/fresh.sh $PWD/dev/x1.js 1 100` (`dev/run3.sh` and `dev/runsrc.js` run an unpacked source under the shim; use absolute paths). Failed puzzles out of 1000 (sets fully solved): baseline EV .05 DM 2: 13 (88); EV .1 DM 2: 11 (89); EV .15 DM 2: 18 (84); EV .08 DM 3: 21 (83); EV .05 DM 1.5: 11 (90); EV .1 DM 1.5: 13 (88); EV .07 DM 1.5: 13 (88); EV .05 DM 1.25: 17 (85); EV .1 DM 1.25: 15 (86). Differences of 2 puzzles are inside run-to-run noise of earlier findings, and the larger changes are worse, so nothing was packed. No faster-sweep change was made: a real speedup would only help if the unit costs were lowered, which was not done.
Steering note: the target of main.ts <= 450 B was not attempted; the BP-free DnC skeleton alone is about 740 B (see FEAT-001 section).

## FEAT-003 (2026-12-04, solver branch): 450 B target, built and measured; not reached, main.ts unchanged

Target: main.ts <= 450 B (total <= 530 B), practice 10/10, fresh-1..50 >= 45/50, two byte-identical runs. All sizes below are packed with `dev/mk.sh SRC OUT` (strips the `+(e.KNOB||default)` experiment knobs, then `dev/pack.mjs` with RENAME=3000 SEED=4). Fresh scores come from `dev/sw.sh SRC A B` (runs an unpacked source under the shim, prints solved puzzles and fully solved sets). Times are single runs of fresh-7, the slowest set, on this machine; the current main.ts takes 26.3 s there.

| Variant | Size | Result |
|---|---|---|
| `dev/skel.js`: input parse, line index lists, output only, no solving | 344 B | size floor probe (103 B of it is the Brotli loader) |
| `dev/m1.js`: pure DnC (F from golf_dnc), sin() init, fixed paths | 701 B | 0/8 sets of fresh-1..8, 60/80 puzzles; fresh-1..16 123/160 puzzles, 0 sets |
| `dev/g6.js`/`dev/r1.js`: one product-form line DP `D` used for BP (sum) and DnC (max-marginals) | 859 B | fresh-1..16 11/16 sets, but 360 s per set (max-marginal DnC is about 30x slower than F) |
| `dev/g8.js`: `D` limited to the slack window, typed arrays, DnC projection by backtracking `D` in max mode, BP 300 sweeps, no evidence | 938 B | fresh-1..24 12/24 sets (228/240); same with odds clamp 1e2 or 1e4, BP 600 sweeps 13/24, T 4e8 14/24 |
| `dev/g9.js`: g8 plus v4 evidence feedback (30 BP sweeps per failed restart) | 997 B | fresh-1..24 18/24, fresh-1..50 41/50 (491/500) at T 2e8 |
| `dev/g10.js`: g9 plus v4 two-pass budget | ~1000 B | fresh-1..50 43/50 at T 2e8, 35.6 s |
| `dev/g11.js`: g10 with the DP op chosen by a flag instead of a function argument (BP 1.5x faster) | 1030 B | T 2.2e8: practice 10/10 (3.6 s, two runs identical), fresh-1..50 44/50 (494/500), fresh-51..100 44/50 (493/500), fresh-7 29.2 s |

Conclusions:
- The 450 B gate is out of reach for any solver built from a line DP. The skeleton with no solving at all is 344 B packed, which leaves about 106 B of Brotli output (about 200 minified characters) for the DP, BP and DnC. The DnC line DP F alone is about 330 minified characters, and pure DnC (701 B) is already far below the score gate.
- The merged BP/DnC routine (one forward DP over blocks placed and prefix length, product form, sum or max) works: g11 matches v4 quality within noise (88/100 vs 88/100 on fresh-1..100) at the same wall time and is 80 B smaller (1030 B vs 1110 B), but it is still below the 45/50 gate on fresh-1..50 (44/50), so main.ts was not replaced.
- The leaderboard sizes (532 B at rank 50) cannot be explained by this algorithm family; a 532 B full-score entry would need a solver in about 190 B on top of the I/O skeleton.
- Robustness note for g9..g11 (and v4): if a puzzle's budget share runs out during the initial BP, no DnC iteration runs and the output array is undefined; it does not happen on the tested sets because the small puzzles leave surplus budget.
