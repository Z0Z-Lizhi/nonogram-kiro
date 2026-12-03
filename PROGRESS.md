# PROGRESS

## Current best version

`main.ts`, v1 (readable, not compressed; source copy `dev/solver.js`): belief propagation (300 damped sum-product sweeps of line marginals) gives cell beliefs, then divide-and-concur (RRR, beta 0.5) restarts from 0.3*belief + 0.7*random, 800 iterations per restart. Line DPs use shared typed-array scratch (about 2x faster than `dev/g1.js`). Budget `NG_WORK` = 2e8 work units per set (one unit = one cell in one DnC iteration, a BP sweep costs 3 per cell); puzzles run smallest first, each gets an equal share of what is left. LCG seed 12345, no clock.

| Metric | Target | Measured (v1, 2026-12-03) |
|---|---|---|
| 1. Practice set | 10/10 | **10/10** (2.1 s) |
| 2. Fresh sets | >= 49/50 | **38/50** on fresh-1..50, 7/10 on holdout fresh-51..60 (not met) |
| 3. Determinism | byte-identical | two runs of practice and of fresh-7: `diff -r` empty |
| 4. Time per set | <= 30 s | worst single runs 23.5 s (fresh-7), 22.8 s (fresh-31), 22.2 s (fresh-21); about 8.4e6 work units/s locally |
| 5. Size | <= 850 B (target 650) | 4.6 kB readable; terser + Brotli about 1352 B raw (not packed yet) |

Failures in fresh-1..60 are all 40-70 tier puzzles: s4 i006, s5 i009, s7 i009 i010, s8 i009, s16 i010, s18 i007, s21 i008, s23 i009, s31 i007, s33 i010, s42 i010, s44 i009, s52 i010, s53 i007, s60 i009.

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
- `dev/dnc.mjs`, `dev/hy.mjs`, `dev/hy2.mjs`, `dev/bp.mjs`: algorithm experiments; `dev/planted.ts`: dumps the planted grid of a fresh instance

## Next steps

1. Pack (terser + Brotli self-extracting loader) to get under 850 B; v1 is about 1352 B compressed, so the code must shrink (drop typed-array scratch where it costs bytes, shorter BP).
2. Look for a method that solves the remaining 3-7% of 60-70 puzzles; restart-based DnC is at its limit.
