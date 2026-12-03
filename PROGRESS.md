# PROGRESS

## Current best version

`main.ts`, v0 (readable, not compressed): divide-and-concur (RRR, β = 0.7) on row and column replicas. The budget is 3.2e8 cell-iterations for the whole set: puzzles run smallest first, each gets an equal share of what is left, and unused budget carries over.

| Metric | Target | Measured (v0) |
|---|---|---|
| 1. Practice set | 10/10 | **10/10** |
| 2. Fresh sets (fresh-1..fresh-50) | ≥ 49/50 | **23/50** (not met) |
| 3. Determinism | byte-identical | fixed-seed LCG, no clock, budget counts work (two-run diff not checked yet) |
| 4. Time per set | ≤ 30 s | practice 12.9 s; worst fresh sets run the full budget, ~40 s with 8 runs in parallel |
| 5. Size | ≤ 850 B (target 650) | 3728 B (not compressed yet) |

## Findings so far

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

1. Exact solver (line DP plus probing/DFS) for small puzzles, so DnC failures there go away.
2. A stronger method for the hard 60–70 puzzles (DnC plus BP hybrid, decimation with backtracking, restarts).
3. Then minify and Brotli-compress into a self-extracting loader.
