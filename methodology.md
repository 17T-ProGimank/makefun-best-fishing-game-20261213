# Methodology — Tideledger III (round 3)

Round 2 (TIDELEDGER II) ranked #868/10,817. Round 3 is a measured iteration
on the same game, not a pivot: same lantern boat, three zones, depth bands,
bait, weather/moon/tide, fight behaviours, contracts, almanac, dock shop and
the 2,500c lantern goal. What changed, aimed at round 2's visible weaknesses:

- **Six named spots** (First-Light Reef, Cinder Flats, Prop-Root Maze, Heron
  Bend, Lantern Fall, Crescent Trench), selectable, each with real modifiers
  to species mix, trophy chance and bite pace, shown as a spot-map strip.
- **The Lantern Cup**: three rival anglers bank points daily; standings live
  in the ledger; trophies ×2.1 and perfect-hook combos weigh most; decided
  day 12.
- **24 species** (8 per zone), each with a distinct silhouette recipe
  (koi patches, pike jaw, ray wings, squid tentacles, lanternfish glow…).
- **Feel**: curved line (sag when slack, taut arc + shiver under load), rod
  bend, splash particles, fish shadow/reflection, angler with face and scarf.
- **Clean-HUD photo mode (H)** for the cover: one leaping trophy, one compact
  banner, one tension gauge; the other frames carry the full game in large
  type (labelled depth bands, ledger, shop).

## Screenshot reconciliation (one staged day-7 world, `shot-staging.js`)

All four frames share the same state, computed by the game's own functions:
Day 7/12 · coins 1,184c of the 2,500c goal · creel 9 fish worth **273c**
(sell total 1,184 + 273 = **1,457c**, as the shop shows) · Lantern Cup
**1,142 pts**, 2nd behind Mira the Heron (1,258), ahead of Old Tam (1,021)
and Pip Quickcast (896) · almanac **17/24** · best combo ×4 · contract Reef
Drum 78c · carbon rod owned. The cover trophy (Ember Koi 4.8kg, combo ×3)
banks **+61 cup pts** by `cupPointsForCatch` and is worth 90c in the creel;
it heads the ledger's catch log. Cup pace (~160 pts/day) and coin pace match
the season simulation below, so the staged day is one the game can produce.

## Measured checks (`node tools/selftest.mjs`, all pass)

- 24 species, 6 spots, 8 species per zone.
- Spot favour bends the mix (4,000 seeded picks): Ember Koi share **33.5%**
  at First-Light Reef vs **5.3%** at Cinder Flats; Crescent Shark **53.6%**
  at Crescent Trench vs **26.1%** at Lantern Fall.
- Bite pace: avg wait **1.96s** Cinder Flats vs **4.87s** Crescent Trench;
  trophy chance **23%** trench vs **5%** flats.
- Cup maths: plain catch 11 pts; trophy koi at combo ×3 = 61 pts. Rivals
  bank ~1,375–1,843 pts over 12 days.
- Fight reading vs mashing: reader lands Channel Tarpon 5kg in 21.6s,
  Abyssal Ling 12.2s, Ember Koi 7.7s, Crescent Shark 9kg 36.3s; the masher
  snaps the line in 0.4–0.7s on every one. Calm Cinder Perch lands in 4.9s.
- Economy, three seeded 12-day seasons (10 casts/day, reader policy, spot
  rotation): final coins **3,271c / 3,217c / 3,003c** against the 2,500c
  goal — reachable with good play, not automatic; your cup points
  2,187 / 2,254 / 2,210 against Mira's ~1,843 pace; almanac 15–19/24.

## Structure

One job per file under `game/src/`: `rng`, `species-data`, `spot-map`,
`lantern-cup`, `weather-and-tides`, `world-state`, `fish-fight`,
`line-and-rod`, `render-fish`, `render-scene`, `hud-panels`,
`input-controls`, `audio-synth`, `shot-staging`, `main`. Pure modules are
imported directly by `tools/selftest.mjs`. Screenshots are real headless
renders of `?shot=cover|bite|ledger|shop&seed=3` at 1280×720.
