# EMBERFALL — Penjaga Lentera

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/dimasamirul1899-afk/arcade-game-asta/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/dimasamirul1899-afk/arcade-game-asta/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

You are the lantern keeper of a night garden. Embers fall from the dark —
catch them in your lantern, dodge the burning cinders, and chase the rare
golden fireflies for a big bonus. Every 18 catches the night gets faster
and the next wave begins. Three lanterns: lose one for every cinder you
touch.

## Play

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No build step, no network requests, all sound synthesized live.

- **Move:** `←` `→` or `A` / `D` or the mouse
- **Start / restart:** `Space`, `Enter` or `R` (or click)
- **Pause:** `P` — **Mute:** `M`

**Scoring:** ember +10 × combo multiplier (up to ×5 for 4-catch streaks),
firefly +50, wave-clear bonus +25 per wave. The HUD shows the score at the
top, lantern lives at the top-left, and the wave number at the top-right;
game over shows the final score and your best combo.

## Layout

- `game/index.html` — the page; `game/css/style.css` — page chrome
- `game/js/config.js` — tuning constants · `input.js` — keyboard + mouse
- `game/js/world.js` — state, spawning, collisions, scoring
- `game/js/render.js` — canvas drawing (keeper, embers, HUD, screens)
- `game/js/audio.js` — synthesized WebAudio effects
- `game/js/shots.js` — `?shot=` presets for screenshots only
- `game/js/main.js` — the game loop
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts` (the kit's library, unchanged)
- `screenshots/` — 4 real renders of the game running in a browser

Screenshot presets (`?shot=play`, `?shot=wave`, `?shot=over`,
`?shot=title`) only arrange a fixed scene for a photo; plain play without
a parameter is the full game.

## License

MIT — see [LICENSE](LICENSE).
