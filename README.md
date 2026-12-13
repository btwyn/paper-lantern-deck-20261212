# 🏮 LANTERNFALL — 15 floors · 78 cards · 32 relics · 28 foes · 4 keepers

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/btwyn/paper-lantern-deck-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/btwyn/paper-lantern-deck-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder entered in the make.fun competition
[best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600).

The festival lanterns are going out, one floor at a time, and something old is
eating the light above the rooftops. Pick a lantern-keeper, build a deck of
paper and fire, and climb all fifteen floors to relight the Night itself.

## How to play

- **Choose a keeper** — Mei the Kindler (balanced fire & block), Bo the
  Inkhand (draw & poison), Zhu the Bellkeeper (thorns & strength), or Lin
  the Dancer (combo tempo & gold) — each with a different 10-card starter
  deck, relic and potion. Three difficulties (Story, Normal, Nightmare)
  plus six optional **Lantern Oaths**: run modifiers that trade safety for
  gold, rarer drafts and score.
- **Climb the branching map** — 3 acts × 5 floors. Battles, elites, shops,
  rest sites, events and treasure caches, with a boss guarding each act:
  the Lantern King, the Festival Queen, and the Night Itself.
- **Fight turn-based card battles** — ⚡ 3 Energy and 5 cards per turn,
  draw/discard/exhaust piles, Block, Strength, Weak, Vulnerable, Poison,
  Burn, Thorns, Regen and Ritual. Enemies telegraph their exact **intent**
  above their heads, so every turn is a puzzle: block the big hit, or race it.
- **Build your deck** — draft 1 of 3 cards after every fight (or skip),
  upgrade cards at rest sites, remove weak cards at shops, and collect
  relics from elites, bosses and treasure.

**Controls:** mouse to click cards, enemies and map nodes; keys `1`–`9`
select/play cards, `E` or `Space` ends the turn, `Esc` closes panels.
Hover anything for a tooltip. Potions in the top strip are clicked to drink.

## What's inside

- **78 cards** across attack / skill / power and common / uncommon / rare,
  costs 0–3, every one with an upgraded `+` version — including combo,
  poison-burst, burn-burst and ward-counter archetypes
- **32 relics** with real, stacking effects (extra draw, shop discounts,
  a phoenix-feather revive, a 4th reward card, retained Block, a wider
  potion belt, guaranteed rare drafts…)
- **28 enemies** including 6 elites and 3 bosses with summon, charge,
  heal, buff and debuff intents
- **14 story events** with choices and consequences, **12 potions**, shops
  with card removal, rest sites with heal-or-forge, treasure caches
- A live **damage forecast** in combat (incoming vs Block vs HP loss), a
  **build tag + energy curve** panel on every reward screen, a full
  **compendium** of every card / relic / foe, and **12 achievements**
- Seeded runs (seed shown in the HUD), persistent keeper records, itemised
  score tally with S/A/B/C grade on both victory and death screens
- Bright paper-and-lantern art drawn entirely with CSS/SVG/emoji — no
  external assets, no network, no build step; WebAudio synth sound with mute

## Run it

```bash
node serve.ts        # then open http://localhost:8080
```

Requires Node 22+. The game itself is plain static files under `game/`
(`index.html` + `src/data.js` + `src/game.js` + `src/style.css`), so any
static file server works too.

Hand-in entry point (copies `game/` + `screenshots/` to the output directory
and writes `dossier.json` via the vendored make.fun library):

```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```
