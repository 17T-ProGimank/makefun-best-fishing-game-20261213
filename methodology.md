# Methodology — TIDELEDGER II

Round 2 is a measured iteration on round 1's TIDELEDGER (same lantern boat,
three zones, ledger/contracts/shop, 2,500c lantern goal), rebuilt fresh.
Round 1 ranked #2,428/9,613: its screenshots were HUD-heavy, fish were
small flat shapes, and text died at contact-sheet size. Round 2 keeps the
game and fixes the reading of it.

## What changed and why

- **Cover first.** The cover is now one hero moment — a trophy Ember Koi
  leaping toward the boat on a taut line, splash droplets, dawn sun disc,
  layered hills — with a single banner (`TROPHY Ember Koi 4.62kg`,
  `+180c in the creel · combo ×3 · contract done!`) and one large tension
  bar. Contracts moved off the cover into the ledger shot.
- **Fish are species, not shapes.** 18 species (3 new: Reef Bass, Spotted
  Puffer, Comet Trout) drawn by family silhouette: koi whiskers + fan tail
  + ember patches, pike duck-bill jaw with teeth, catfish double whiskers,
  eel ribbon, ray diamond with moon spots, puffer spikes, lanternfish lit
  lure and needle teeth, sturgeon scutes. Gradient bodies, scale arcs,
  eye highlights.
- **The water shows the decisions.** Depth bands (surface/mid/deep) are
  labelled underwater with species-coloured fish cruising their band and
  name labels; the lure hangs at the chosen depth on a dashed leader.
- **New depth, all mechanical:** daily weather (calm 50% / rain 28% /
  wind 22% — bite rate ×1.35 in rain, cast drift in wind, rarity up in
  both), an 8-phase moon (full moon multiplies the Deep's rare weights
  ×1.9), tides turning every 3 casts (feeding band ×2.0 weight),
  "reading the water" hot spots (expanding rings + bubbles + circling
  bird, drifting), fight behaviours with on-screen tells (runner / diver /
  thrasher / calm, 0.45s surge warning), perfect-hook combo (+10%/streak,
  cap +50%), trophy photo card per landing.
- **HUD legibility:** one status row, one chip row, one prompt line;
  panels only when opened. Minimum HUD type 15px at 1280×720, most 19–30px.

## Numbers, reconciled to code (`node tools/selftest.mjs`, 23/23 pass)

- Bite weights multiply: right depth ×2.5 (wrong ×0.42), right bait ×1.9
  (wrong ×0.6), tide band ×2.0, rare tail (base weight ≤9) further scaled
  by weather rarity, moon and hot spot (1 + 1.6·hotness). Measured: Ember
  Koi is 11.4% of bites fished right in dead water, 18.2% on a hot spot,
  0.2% fished wrong — choices matter by >50×.
- Value: `kg × coinsPerKg`, trophy (≥ trophyKg) ×1.5. The cover fish:
  4.62kg × 26c/kg × 1.5 = 180c, exactly the banner and creel entry.
  Creel in shots: 5 fish, 304c; contracts +75c done, lantern fund
  1240/2500 — all consistent across the four screenshots.
- Fight sim (same `stepFight` in game and test): a reader policy (reel
  only at rest, ease above 72% tension) lands 40/40 against Ember Koi,
  Mangrove Pike, Moon Ray and Lantern Leviathan at mid weight; a masher
  (always reel) lands 0/40; never reeling escapes on slack. Deterministic
  per seed.
- Economy sim (competent angler: right zone/depth/bait rotation, hot-spot
  casts, reader fights, nightly sell, greedy upgrades): relights the
  lantern on day 5 having caught 66 fish and earned 3,521c. That is an
  optimal-play bound — missed strikes, snapped lines and imperfect casts
  push a human run to roughly day 8–12. 12 casts/day base, +2 per boat
  level; upgrades 90–640c across 3 levels each.
- Weather mix over 4,000 rolls: calm 1,997 / rain 1,195 / wind 808.

## Screenshots

Real renders of the game, staged deterministically via
`?shot=cover|bite|ledger|shop&seed=20261214` (`game/src/shot-staging.js`),
1280×720 JPEG quality 82, 107–135 KiB each: (1) hero koi leap + tension,
(2) rainy mangrove bite moment with labelled fish in every band,
(3) ledger almanac/contracts/day's worth, (4) dock shop under a full moon
(day 12) with sell total. No mock-ups; the live render path draws them.

## Structure

One job per file, named for it: `rng`, `species-data`, `weather-and-tides`,
`world-state` (campaign/economy), `fish-fight` (pure sim), `render-scene`,
`render-fish`, `hud-panels`, `input-controls`, `audio-synth`,
`shot-staging`, `main`. Pure modules are imported by `tools/selftest.mjs`.
