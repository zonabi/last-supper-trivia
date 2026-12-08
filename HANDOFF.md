# Handoff

Status as of December 7, 2026 (question bank added the same day). Update this file at the end of each work session so the next person, or the next AI session, can pick up without the chat history.

## Where things are

| Thing | Location |
| --- | --- |
| Live site | https://last-supper-trivia.zonabi.workers.dev (solo) and [/party.html](https://last-supper-trivia.zonabi.workers.dev/party.html) (Pass the Cup) |
| Code | https://github.com/zonabi/last-supper-trivia |
| Hosting | Cloudflare Workers, free plan, on zonabi's Cloudflare account (`zonabi.workers.dev` subdomain). Worker name: `last-supper-trivia` |
| Local checkout | `~/Documents/projects/zemog-gamez/lastsuppertrivia` on zonabi's Mac |
| Multiplayer analysis | [Claude doc](https://claude.ai/artifact/7FxAjsmszfHitS5SM2f6B3) (private to zonabi): hosting comparison, protocol, costs, decisions |
| Old address | https://zonabi.github.io/last-supper-trivia/ now redirects to the live site through the root `index.html` |

## What exists

- **Solo daily table** (`public/index.html`). Seven prompts a day picked by date, 25 seconds each, six rarity tiers, share text. One self-contained file; its answers are in the page.
- **Pass the Cup** (`public/party.html`, `src/`). Private rooms for 2 to 12 players with four-letter codes. Points mode (default) and elimination mode. The server checks answers and owns the hidden fuse. Dropped players keep their seat mid-game.

- **Question bank** (`bank/`). Ten prompts in Easy (5), Medium (3) and Hard (2) files, each with a verified World English Bible passage quote. `npm run audit` checks the bank; `npm run build:bank` generates the server's prompt file. Party mode shows the passage when a prompt ends. All ten answer lists are still `draft`: see `bank/AUDIT-LOG.md`.
- **Art direction** ([design canvas](https://claude.ai/artifact/5fmKVYWtbYF7M1PGbUqBzU), private to zonabi). Three directions to choose between: Stained Glass, Paper Cut, Linocut Print. The game still uses placeholder art.

## What has been verified

- Simulated games (`test/sim.mjs`) pass against a local server: 3 and 12 players in points mode, 5 in elimination, plus answer rejection, a refused 13th player, seat hold on reconnect, and room cleanup.
- A three-device game played through the real pages in a headless browser (laptop, tablet and phone sizes) with no page errors.
- The same simulated games pass against the live site. See "Live test results" below.

Not verified:

- Real phones on mobile networks, and Safari on iOS in particular.
- A room that survives a deploy mid-game. State is written to storage every turn, so it should, but nobody has tried it.
- Behaviour beyond a handful of rooms at once.

## Live test results

Run on December 7, 2026 with `npm run test:live` against https://last-supper-trivia.zonabi.workers.dev, using the real 10 to 30 second fuses. Every check passed.

| Game | Result |
| --- | --- |
| Answer checks, 2 players | Wrong answer rejected, valid answer accepted, repeat rejected, unused answers not sent to clients, names cleaned |
| Points, 3 players | Finished after 4 prompts |
| Elimination, 5 players | Finished with one player standing |
| Points, 12 players | Finished; a 13th player was refused |

Each game also confirmed host-only start, no seat stealing, a dropped player returning to the same seat, play-again, and deletion of the empty room.

## How to work on it

```
nvm use              # Node 22.12 or newer; Wrangler refuses older versions
npm install
npm run dev          # http://localhost:8787
npm run dev:test     # dev server with short timers, for the simulated games
npm test             # run in a second terminal while dev:test is running
npm run audit        # check the question bank
npm run build:bank   # regenerate src/prompts.js after editing bank/*.json
npm run test:live    # same games against production, about eight minutes
npm run deploy       # publishes to Cloudflare; run `npx wrangler login` once per machine
```

Deploys are manual. Merging to `main` publishes nothing. Cloudflare can deploy on every push if the repo is connected in the Workers dashboard; that has not been set up.

## Decisions already made

- Party mode ships both points and elimination; points is the default.
- One responsive page for phone, tablet and laptop. No separate projector view yet.
- Public matchmaking (Quick Play) is parked until there are daily players.
- Hosting is Cloudflare. GitHub Pages is retired apart from the redirect.
- Accounts are planned for streaks and leaderboards, and will never be required to play.
- Plain Durable Objects, not the PartyServer library: same mechanism, one less dependency.
- 66-book Protestant canon and common English names, for now.

## Next steps, in suggested order

1. **Playtest with real people.** Four to twelve players on real phones. Note every answer the game wrongly rejects, and whether 10 to 30 seconds feels right.
2. **Grow and audit the bank.** Run the research pass in `bank/README.md` on the ten draft prompts, then add prompts toward about 20 per bank. Only three prompts have 25 or more answers, so most clear in under two laps of a full table. A person with strong Bible knowledge marks each prompt `reviewed`.
   - Then: a difficulty setting for the host, and a difficulty mix for the solo daily table.
   - Passage quotes appear in party mode only. The solo page needs them too.
   - Pick an art direction from the design canvas and replace the placeholder art.
3. **Phase 2 hardening.** Word filter for display names; time limit on held seats for players who never return; skip or shorten the fuse for a disconnected player's turn; a load test with many rooms.
4. **Room experience.** QR code for joining, sound, table animations beyond the cup and the pop shake, a watch-only big-screen view if groups ask for it.
5. **One source for prompts.** The solo page carries its own copy of the prompt lists and matching code; the party server has another in `src/`. Changing a prompt means editing both until they are unified.
6. **Real rarity.** Tiers are hand-assigned guesses. Log accepted answers and score from how often players actually give each one.
7. **Accounts.** Optional sign-in, guest-to-account upgrade, privacy policy. If children under 13 can create accounts, get a legal check on parental consent first.

## Open design questions

- Whether Jesus is depicted at the centre of the table. The art currently leaves that seat as light, bread and cup.
- Whether Judas stays as a seat and a prompt-asker.
- The name. "Last Supper Trivia" and "Pass the Cup" are working titles.
- Catholic and Orthodox canons, and other translations' names.

## Things that will trip you up

- **Node version.** Wrangler 4 needs Node 22.12 or newer. `.nvmrc` pins 22.
- **Public repo.** Do not commit account IDs, tokens or email addresses. Wrangler keeps its login outside the repo.
- **Answers and the page.** Party answers must stay in `src/`. Anything under `public/` is downloadable by players.
- **Timers in tests.** `npm test` assumes a dev server started with the short `--var` timers from the README. Against default timers it will time out unless `TIMEOUT_MS` is raised, which is what `test:live` does.
- **Root `index.html` is not the game.** It only redirects the old GitHub Pages address. The game pages are in `public/`.
- **Format inspiration.** The mechanic follows Krillion's rare-answer format. The name, art, tier names and every prompt here are original and should stay that way.
