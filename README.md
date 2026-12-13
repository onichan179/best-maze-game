# best-maze-game

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/onichan179/best-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/onichan179/best-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**LANTERN DEEP — The Sunken Maze.** A complete original maze game that plays offline in a desktop browser from static files. You are the last lantern-keeper of a drowned temple: cross **three depths** of procedurally generated maze (21×15, 25×17, 29×19), gather every **☀ sun shard** to unseal the **golden EXIT gate**, dodge the **shadow wisps** that drift toward your lantern glow, and climb out. Every run is **timed** and every **step is counted** against par; the **map on the right fills in as you explore**, explored corridors stay lit while the unseen maze sleeps in shade, and faint glimmers hint where shards hide. Click any corridor to walk there (pathfinding included), or walk with WASD/arrows, Shift to hurry, H for a hint path (+15s), P pause, R restart, M sound. Oil flasks restore hearts; score rewards speed, few steps, exploration and hearts kept; best score persists. Synthesized WebAudio sound, particles, screen shake — no library, no network request, no install.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and press **Light the lantern**. Or just open `game/index.html` in a desktop browser.

## Test it

```sh
node tests/logic.test.mjs        # maze connectivity, walls, pathfinding, self-containment
node scripts/take-shots.mjs      # retakes the 4 screenshots in screenshots/
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # builds out/dossier.json
```

## Files

- `game/index.html` — the whole game (canvas rendering, maze generation, wisps, minimap, HUD, sound).
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — 4 real renders: title over the maze, Depth I in play, Depth II with a hint path, and the victory sheet.
- `tests/logic.test.mjs` — logic tests lifted from the shipped page.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6d7rxyjh&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
