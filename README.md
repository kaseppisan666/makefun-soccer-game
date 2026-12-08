# Garuda Strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/kaseppisan666/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/kaseppisan666/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5v5 side-view 2D arcade soccer game set in a sunset stadium, built with HTML5 Canvas and WebAudio with zero external assets or network requests.

## Teams

- **Garuda FC** (Red shirts, white shorts) — player-controlled team
- **Komodo United** (Green shirts, black shorts) — AI team

## How to Play

- **Move:** `WASD` or `Arrow Keys`
- **Shoot:** `Space`, `X`, or **Left Click** (aims with movement direction or toward mouse cursor)
- **Pass:** `Z` or `C` (passes to the best open / nearest teammate)
- **Switch Player:** `Tab` (also switches automatically near the ball)
- **Pause / Resume:** `P`
- **Restart (Full Time):** `R` or click **Play Again**
- **Mute Audio:** `M` or click the sound toggle

Win the 2:00 match by outscoring Komodo United!

## Run it

```sh
node serve.ts
```

Then open [http://localhost:8080](http://localhost:8080) in desktop Chrome.

## Screenshot Modes

Append `?shot=<mode>&seed=1` to render a deterministic still frame:

- `?shot=kickoff&seed=1` — Kickoff formation, 0–0, 02:00
- `?shot=play&seed=1` — Mid-match goalmouth action, 1–0, 00:47
- `?shot=goal&seed=1` — GOAL! celebration with confetti & crowd cheer
- `?shot=fulltime&seed=1` — Full Time result screen, 2–1

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
