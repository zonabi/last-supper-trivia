# Last Supper Trivia

A Bible trivia game where the rarer your answer, the more it scores.

**Play it:** https://last-supper-trivia.zonabi.workers.dev

- **Solo daily table** ([play](https://last-supper-trivia.zonabi.workers.dev), `public/index.html`): seven open-ended prompts, 25 seconds each.
- **Pass the Cup** ([play](https://last-supper-trivia.zonabi.workers.dev/party.html), `public/party.html`): party mode for 2 to 12 players in a private room. Each player takes a seat at the table and names an answer nobody has said yet before a hidden fuse runs out.

Where to read next:

- [HANDOFF.md](HANDOFF.md): current status, what is verified, and what to do next. Start here when picking the project back up.
- [PLAN.md](PLAN.md): game design, decisions and roadmap.
- [CLAUDE.md](CLAUDE.md): working rules for AI coding sessions in this repo.

## Layout

| Path | What it is |
| --- | --- |
| `public/` | Static pages served as-is: the solo game and the party client |
| `src/worker.js` | Cloudflare Worker and the `Room` Durable Object (one per table code). The room is the referee: seats, turn order, hidden fuse, scoring |
| `bank/` | The question bank: Easy, Medium and Hard prompt files, the rules for writing and auditing them ([bank/README.md](bank/README.md)), and the audit log |
| `tools/` | `audit-bank.mjs` checks the bank; `build-bank.mjs` generates `src/prompts.js` from it |
| `src/prompts.js` | Generated from the bank. Server-only, so answers are not in the page |
| `src/match.js` | Answer matching: aliases and typo tolerance |
| `test/sim.mjs` | Simulated players that run full games against a local or live server |
| `index.html` (repo root) | Redirect only. Sends the old GitHub Pages address to the live site |

## Run locally

Needs Node 22.12 or newer (Wrangler's minimum). With nvm: `nvm install 22`, or `nvm use` in this folder.

```
npm install
npm run dev          # http://localhost:8787  (party mode at /party.html)
```

Open the page in two or more browser windows to play against yourself.

To run the simulated games, start the server with short timers in one terminal and the test in another:

```
npm run dev:test
npm test
```

`npm run test:live` runs the same games against the deployed site. It takes about eight minutes because the live fuses are the real 10 to 30 seconds.

## Deploy

The site runs on Cloudflare Workers (free plan) at `last-supper-trivia.zonabi.workers.dev`. Deploys are manual: merging to `main` does not publish anything.

```
npx wrangler login   # once per machine
npm run deploy
```

## Game settings

The host picks the mode in the lobby.

- **Points** (default): play a set number of prompts; most points wins. Nobody is eliminated.
- **Elimination**: each player has candles; the fuse running out on your turn costs one. Last player standing wins.

The fuse is random between 10 and 30 seconds and is never sent to phones. A pass with under 8 seconds left resets it to 8.
