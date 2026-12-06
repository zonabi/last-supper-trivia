# Last Supper Trivia

A Bible trivia game where the rarer your answer, the more it scores.

- **Solo daily table** (`public/index.html`): seven open-ended prompts, 25 seconds each. Live demo of the solo game: https://zonabi.github.io/last-supper-trivia/
- **Pass the Cup** (`public/party.html`): party mode for 2 to 12 players in a private room. Each player takes a seat at the table and names an answer nobody has said yet before a hidden fuse runs out.

See [PLAN.md](PLAN.md) for the design and next steps.

## Layout

| Path | What it is |
| --- | --- |
| `public/` | Static pages served as-is: the solo game and the party client |
| `src/worker.js` | Cloudflare Worker and the `Room` Durable Object (one per table code). The room is the referee: seats, turn order, hidden fuse, scoring |
| `src/prompts.js` | Party prompt bank. Server-only, so answers are not in the page |
| `src/match.js` | Answer matching: aliases and typo tolerance |
| `test/sim.mjs` | Simulated players that run full games against a local server |

## Run locally

```
npm install
npm run dev          # http://localhost:8787  (party mode at /party.html)
```

Open the page in two or more browser windows to play against yourself.

To run the simulated games, start the server with short timers in one terminal and the test in another:

```
npx wrangler dev --port 8787 --var FUSE_MIN_MS:400 --var FUSE_MAX_MS:700 --var FUSE_FLOOR_MS:300 --var BREAK_MS:150
npm test
```

## Deploy

Needs a Cloudflare account (the free Workers plan is enough).

```
npx wrangler login
npm run deploy
```

## Game settings

The host picks the mode in the lobby.

- **Points** (default): play a set number of prompts; most points wins. Nobody is eliminated.
- **Elimination**: each player has candles; the fuse running out on your turn costs one. Last player standing wins.

The fuse is random between 10 and 30 seconds and is never sent to phones. A pass with under 8 seconds left resets it to 8.
