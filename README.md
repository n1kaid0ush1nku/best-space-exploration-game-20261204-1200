# The Halcyon Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/n1kaid0ush1nku/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/n1kaid0ush1nku/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Entered in [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200) on [make.fun](https://make.fun/) — a complete 2D space exploration game, played in desktop Chrome from static files — no build step, no network requests, no libraries.

You are the survey ship **SS Peregrine** in the Halcyon Reach: six planets
orbit a single star, three anomalies drift between them, and an asteroid belt
guards the middle ground. Scan worlds to reveal what they hide, harvest ore
from the worlds you have surveyed, scoop hydrogen ice at Glaciermere to
refuel, and sell ore at Halcyon Gate. Reach **120 survey data** and dock at
the Gate to complete the mission. Mind your fuel and your hull — a stranded
surveyor surveys nothing.

## Controls

- **W / ↑** thrust · **A D / ← →** steer · **S** brake
- **E** scan (near a planet or anomaly) · **F** harvest (near a scanned world)
- **Click** the star map to plot a course (autopilot) · **P** pause · **M** sound

## Play

```sh
# serve game/ and open http://localhost:8080
python3 -m http.server 8080 --directory game
```

## Files

- `game/index.html` — the page and HUD shell
- `game/main.js` — boot, game loop, phases
- `game/world.js` — the star system: planets, anomalies, asteroids, station
- `game/ship.js` — thrust/drift physics, fuel, hull, autopilot
- `game/scan.js` — scanning, harvesting, ice refuelling, docking
- `game/render.js` — canvas drawing of the Reach
- `game/hud.js` — fuel/hull bars, resources, ship's log, minimap, overlays
- `game/log.js` — the timestamped ship's log
- `game/input.js` — keyboard and mouse
- `game/audio.js` — synthesized WebAudio blips (no audio files)
- `game/shots.js` — `?shot=` presets used for the screenshots

Screenshot presets: `?shot=title`, `?shot=flight`, `?shot=scan`,
`?shot=complete`.
