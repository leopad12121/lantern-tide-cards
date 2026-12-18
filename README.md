# Lantern Tide

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/leopad12121/lantern-tide-cards/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/leopad12121/lantern-tide-cards/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A lantern-lit river duel in cards. You are the Lantern-Keeper; across the
black water poles the Ferryman, and only one lantern reaches the far bank.

## How to play

Serve the game folder and open it in a desktop browser — no build step, no
network requests, no external assets:

```sh
node serve.ts          # then open http://localhost:8080
```

Each turn you have **3 oil** and a hand of 5 cards. The Ferryman's next move
is always face-up, so every hand is a decision: wall his sweep, race him, or
set up a combo. Three suits, distinguished by colour **and** shape:

- **▲ Flame** (orange) — damage; burns through half of his reed shield.
- **◆ Tide** (blue) — block and card draw.
- **● Reed** (green) — healing, oil and snares. Reed cards exhaust when played.

**Order matters.** Suits feed each other when played back-to-back:

- Reed → Flame: **Fed Flame**, +3 damage
- Flame → Tide: **Steam Veil**, +4 block and draw 1
- Tide → Reed: **Rooted Current**, +3 healing
- Three of one suit in a turn: **Suit Resonance**

The Ferryman jabs (a third of it pierces your block), winds up a heavy sweep
a turn in advance, raises shields, douses your block and re-lights his own
lantern when hurt. From turn 5 the river rises and he hits harder every
turn — stalling loses.

**Controls:** click a card, or press `1`–`8`; `←`/`→` select and `Enter`
plays; `Space` ends the turn; `R` restarts.

## Layout

- `game/index.html` + `game/src/` — the static game (config, random, logic,
  render, input, audio, shots, main; one job per file). `logic.js` is pure
  and DOM-free, so the same rules run in the browser and in Node tests.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` (`MAKEFUN_OUTPUT_DIR` outside the grader) and writes
  `dossier.json` via the vendored `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game (`?shot=play|start|win|loss`).
- `serve.ts`, `shots.json` — local play and screenshot scenes.

Original theme, names and art; MIT licensed.
