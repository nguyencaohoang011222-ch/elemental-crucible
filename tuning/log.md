# Balance loop log

One line per `/tune` round (kept or reverted). Score = `node tools/tune/check.mjs` (lower is better, 0 = all on target).

| date | knob | old → new | target row | score before → after | result |
|---|---|---|---|---|---|
| 2026-11-28 | AXIOM Prism Wall `dmg` (kits.js) | 36 → 41 | AXIOM T2 Prism Wall 0.28 → 0.31 | 13.102 → 13.051 | kept (trial round) |
| 2026-11-28 | AXIOM Prism Wall `dmg` (kits.js) | 41 → 36 | — | — | undone: Axiom is left out of tuning (user) |
| 2026-11-28 | `BURN.mob` (game.js, was a literal 5) | 5 → 4.3 | KNIGHT Flame Cleave 9.8 → 9.27, MAGE Inferno Orb 4.63 → 4.5 | 48.051 → 45.708 | kept. Tried first: Flame Cleave dmg −15% and burn time −13%, no effect: fire value comes from the flat burn tick and grass fire, not the skill numbers |
| 2026-11-28 | KNIGHT Flame Cleave `cd` tier (kits.js; sets cost and cooldown) | 4 → 4.6 | Flame Cleave 9.27 → 8.56 | 45.708 → 44.924 | kept |
| 2026-11-28 | `BURN.mob` (game.js) | 4.3 → 3.7 | fire rows: Flame Cleave 8.56 → 8.04, Meteor Shower 5.18 → 4.96, Fire Rain 4.9 → 4.67 | 44.924 → 41.829 | kept |
| 2026-11-28 | `BURN.mob` (game.js) | 3.7 → 3.3 | Flame Cleave 8.04 → 7.69, Meteor Shower 4.96 → 4.82, Fire Rain 4.67 → 4.51 | 41.829 → 40.536 | kept |
| 2026-11-28 | KNIGHT Flame Cleave `cd` tier (kits.js) | 4.6 → 5.0 | Flame Cleave 7.69 → 7.14 | 40.536 → 40.067 | kept |
| 2026-11-28 | MAGE Meteor Shower `cd` (kits.js) | 8 → 7.2 | Meteor Shower 4.82 → 5.28 (worse) | 40.067 → 40.358 | reverted |
| 2026-11-28 | `ELITE.hp` (env.js) | 1.6 → 1.45 | elite time to kill 13.17 → 10.73 s (target 6–12) | 40.851 → 39.798 | kept |
| 2026-11-29 | `BOSSHP[10]` (game.js) | 1.2 → 1.02 | KNIGHT boss S10 257 → 185 s, RANGER 137 → 104, MAGE 100 → 80 | 48.388 → 45.87 | kept |
| 2026-11-29 | `BOSSHP[5]` (game.js) | 1.3 → 1.15 | Normal progress 5.8 → 6.1, but max-build boss S5 41.8 → 32.5 s (target 35–60) | 45.87 → 45.132 | reverted (breaks the approved strong-build floor) |
| 2026-11-29 | `BOSSHP` 10/15/25 (game.js), after boss immunity, longer cooldowns and ultimate roles | 1.02/1.2/0.85 → 0.88/1/0.78 | max-build S15 120 → 72 s, S25 104 → 94 s, boss S10 times -37 to -34% | 45.133 → 41.41 | kept |
| 2026-11-29 | 39 skill knobs (kits.js), automated loop of single-knob steps, each at most 15%, totals clamped (dmg x0.55-1.6, burn x0.5-1.4, cd x0.85-1.6) | see commit | skill rows off 39 of 57; worst Meteor Shower 5.9 -> 3.5 | 38.044 → 22.562 | kept (74 of 400 steps) |
| 2026-11-29 | `BOSSHP` 5/10/15/25 (game.js) | 1.3/0.88/1/0.78 → 1.15/0.76/0.87/0.7 | strong S15 119 → 88 s, boss S10 -20% | 28.814 → 25.772 | kept |
| 2026-11-29 | Colossus `dmg` (boss.js), `BOSSHP` 5/10/25 | 0.8 → 0.68; 1.15/0.76/0.7 → 1/0.65/0.68 | Normal progress 5.5 → 6.0, Brutal ratio 0.64 → 0.61 | 25.772 → 24.663 | kept |
| 2026-11-29 | Colossus `dmg`, `BOSSHP` 5/10/15/20/25 | 0.68 → 0.58; 1/0.65/0.87/1/0.68 → 0.9/0.57/0.87/0.87/0.65 | progress 6.0 → 6.2 but boss time spread 1.25 → 1.69 | 24.663 → 24.684 | reverted |
| 2026-11-29 | `BOSSHP` 10/15/20/25 | 0.65/0.87/1/0.68 → 0.57/0.87/0.87/0.65 | boss S10 times now all under 100 s | 24.663 → 23.486 | kept |
| 2026-11-29 | Colossus `dmg` (boss.js) | 0.68 → 0.58 | KNIGHT progress 6.35 → 6.48 | 23.486 → 23.397 | kept |
| 2026-11-29 | `BOSSHP[5]` | 1 → 0.88 | progress unchanged, max-build S5 41.6 → 32.4 s | 23.397 → 24.696 | reverted |
| 2026-12-01 | 40 skill knobs (kits.js) + 2 forged ult dmg (forgeups.js), automated single-knob loop, each step ≤15%, totals clamped (dmg ×0.75–1.35, burn ×0.7–1.2, cd ×0.87–1.3); Cataclysm kept at 78 (pinned by terrain test) | see commit | skill rows off 38 of 57 | 26.69 → 21.672 | kept (43 of 400 steps) |
| 2026-12-01 | forge tricks by hand: Boiling Vortex burst ×2.5 → ×1.3, Phoenix Arrow pierce scorch 50%/r70 → 30%/r60 | forged/unforged ×3.18 → ×1.58, ×2.65 → ×1.93 | tests/forgeups.mjs | n/a | kept |
| 2026-12-01 | `BOSSHP[10]` (game.js) | 0.57 → 0.5 | KNIGHT boss S10 130 → 100 s, MAGE 124 → 121 s | 21.672 → 20.873 | kept |
| 2026-12-01 | MAGE `skillDmg` (sim.js) | 1.05 → 1.12 | MAGE boss S10 121 → 99 s, hero spread 1.6 → 1.35 | 20.873 → 20.304 | kept |
| 2026-12-01 | Brutal enemy HP `diff.hp` (game.js) | 1.4 → 1.6 | Brutal / Normal progress 0.78 → 0.72 | 20.304 → 20.003 | reverted (tests/runsave.mjs pins 1.4) |
| 2026-12-01 | `BRUTAL.aggro` (game.js) | 1.4 → 1.6 | Brutal / Normal progress 0.78 → 0.78 | 20.304 → 20.329 | reverted |
| 2026-12-01 | Normal enemy damage `diff.dmg` (game.js) | 1 → 0.9 | KNIGHT progress 6.17 → 6.97, Brutal/Normal 0.78 → 0.74 | 20.304 → 20.111 | kept |
