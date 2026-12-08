# Working in this repo

Last Supper Trivia: a Bible trivia game where rarer answers score more. Read [HANDOFF.md](HANDOFF.md) first for current status and next steps, and [PLAN.md](PLAN.md) for the design.

## Commands

```
npm install          # Node 22.12+ (see .nvmrc)
npm run dev          # local server at http://localhost:8787, party mode at /party.html
npm run dev:test     # the same server with short timers, for the simulated games
npm test             # simulated games; needs `npm run dev:test` running in another terminal
npm run test:live    # the same games against production (about eight minutes)
npm run audit        # check the question bank; lists what still needs research or review
npm run build:bank   # audit, then regenerate src/prompts.js from bank/*.json
npm run deploy       # publishes to Cloudflare; uses the owner's wrangler login on their machine
```

## Layout

- `public/index.html`: solo daily game. One self-contained file with inline CSS and JS.
- `public/party.html`: Pass the Cup client. One self-contained file.
- `src/worker.js`: Worker routes plus the `Room` Durable Object, one per four-letter table code.
- `bank/easy.json`, `bank/medium.json`, `bank/hard.json`: the question bank, the source of truth for party prompts. `bank/README.md` has the format, the rubrics and the audit routine. `bank/AUDIT-LOG.md` records each audit.
- `tools/audit-bank.mjs`, `tools/build-bank.mjs`: check the bank, and generate `src/prompts.js` from it.
- `src/prompts.js`: GENERATED from the bank. Never edit by hand. `src/match.js`: answer matching.
- `test/sim.mjs`: simulated players.
- `index.html` at the root only redirects the retired GitHub Pages address.

## Rules

- **The server is the referee.** Seats, turn order, the fuse deadline, scoring and answer checking live in the `Room` object. Clients send requests and draw the state they are sent. Never trust a value from a client beyond a name, a seat choice and a guess.
- **Party answers never go under `public/`.** Unused answers reach a client only in a `pop` event's short reveal list.
- **The fuse deadline is never sent to clients.**
- **No frameworks and no build step.** Plain HTML, CSS and JavaScript. Wrangler is the only dependency; ask before adding another.
- **Escape every player-supplied string** before it goes into HTML. `party.html` has an `esc()` helper for this.
- **Run the simulated games before pushing any change to `src/`.** Add a check to `test/sim.mjs` for each new server behaviour.
- **This repository is public.** No tokens, account IDs, email addresses or other personal details in code, docs or commit messages.
- **Deploying is the owner's call.** Do not deploy or merge to `main` unless asked; say what is ready instead.
- **Prompts need care.** Follow `bank/README.md`: a scripture reference, sources for the full answer list, aliases for common spellings, and exactly one tier-5 "Hidden Manna" answer. Use the 66-book Protestant canon unless told otherwise. Log every audit in `bank/AUDIT-LOG.md` and flag anything uncertain for human review rather than guessing.
- **Scripture quotes are verbatim, verified and public domain.** World English Bible only, copied from the source page and never from memory, 140 characters at most. No NIV, ESV, NLT or other copyrighted translation.
- **Only a human marks a prompt `reviewed`.**
- **Original content only.** The format is inspired by Krillion; do not copy its name, art, wording or prompts.
- **Keep the docs current.** Update HANDOFF.md at the end of a session: what changed, what was verified and how, and what is next. Record decisions in PLAN.md.

## Conventions

- Tiers are indexes 0 to 5: Milk 10, Bread 25, Fish 45, Honey 65, Solid Food 85, Hidden Manna 100.
- An answer entry is `[display name, tier, [aliases]]`.
- Messages are small JSON objects with a `t` field. Client to server: `join`, `sit`, `settings`, `kick`, `start`, `answer`, `again`. Server to client: `state`, `rejected`, `error`.
- The solo page holds its own older copy of the prompt lists and the matching code; the party server uses the bank. Change both until they are unified.
