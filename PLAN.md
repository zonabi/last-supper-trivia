# Last Supper Trivia — plan and POC notes

A daily Christian Bible trivia game in the "rare answer" format that Krillion made popular: open-ended prompts with many right answers, where the obvious answer scores almost nothing.

The solo game is `public/index.html`, one self-contained file. The party mode (`public/party.html` plus the server in `src/`) is described at the end of this document and in the README.

## The format we are borrowing

How Krillion plays (from krillion.io, its FAQ, and press coverage):

- Seven prompts a day, the same seven for every player.
- Each prompt is open-ended ("Name a ...") with a typed answer and about 25 seconds on the clock. No multiple choice.
- Wrong guesses are free; only running out of time scores zero.
- Points scale with rarity. Common answers barely count; each prompt hides one top "gem" answer.
- Typos within a letter or two are accepted, and answers have aliases.
- A shareable result at the end, plus paid extras (unlimited play, archive, themed packs) and a pass-the-bomb party mode.

We borrow the mechanic only. Name, art, theme, tier names, and every prompt are our own.

## How it maps to the upper room

| Krillion | Last Supper Trivia |
|---|---|
| Diving deeper underwater | Lighting seven candles along the supper table |
| Krill mascot | Twelve disciples seated at the table; one of them asks each prompt |
| Rarity tiers | Milk 10 → Bread 25 → Fish 45 → Honey 65 → Solid Food 85 → Hidden Manna 100 |
| The "krillion" gem answer | Hidden Manna (Revelation 2:17), one per prompt |
| Depth score | Score out of 700, with a title (Crumbs from the Table … Berean … Scribe of the Kingdom) |
| Share grid | Seven food emoji, one per candle |

The Milk-to-Solid-Food ladder comes from Hebrews 5:12–14, so the scoring itself teaches the idea that there is more to find past the Sunday-school answer.

## What the POC does

- Daily table: seven of nine prompts, picked by a date seed so everyone gets the same set. The result is saved in the browser.
- Practice mode: a random seven, replayable.
- 25-second timer, free retries, typo tolerance, aliases ("Levi" for Matthew, "First Corinthians", "lice" for gnats).
- Stage: the asking disciple rises and is named; each answer lights a candle in the tier's color; a missed prompt leaves a smoking candle; Hidden Manna makes the whole table jump.
- Results: score, title, copyable share text, the hidden manna for each prompt, and every accepted answer by tier.

Prompt bank (9): the twelve disciples, New Testament books, plagues of Egypt, sons of Jacob, fruit of the Spirit, judges, the seven churches, kings of Israel and Judah, minor prophets.

## What is faked or deferred

1. **Rarity is hand-assigned.** I guessed each tier from general familiarity. The real game should score from how often players actually give each answer, seeded with a familiarity estimate until there is enough data.
2. **No backend.** No accounts, global stats, streaks, or leaderboards. The daily lock is local and replay is allowed for demo purposes.
3. **Nine prompts.** A launch needs a few hundred, each with a reviewed answer list.
4. **Art is placeholder SVG.** The figures are simple shapes with no individual likenesses.

## Decisions for you

- **The center seat.** The demo leaves the center of the table as light, bread, and cup, with no figure of Jesus. Some audiences will want him depicted and some will object to it. Your call before real art is made.
- **Canon and translation.** The demo uses the 66-book Protestant canon and common English names. A Catholic or Orthodox audience needs the deuterocanonical books and some alternate names.
- **Judas at the table.** He is seated and can ask a prompt. Keep, restyle, or remove.
- **Tone.** Currently reverent with light warmth. It could go more playful or more devotional (for example, showing the verse after each answer).
- **Name.** "Last Supper Trivia" is a working title; check it reads well to the intended audience.

## Suggested next steps

1. Playtest the demo with 5–10 people from the target audience; watch for answers the lists reject.
2. Decide the open questions above.
3. Write the prompt bank (target 100 for a soft launch) with a review pass by someone with seminary-level knowledge.
4. Add a small backend: daily prompt delivery, answer logging, real rarity percentages ("3% of players said Nahum").
5. Commission the stage art and per-disciple reactions.
6. Add streaks, an archive, and themed packs (Advent, Holy Week, Women of the Bible, Parables).
7. Party mode: "pass the cup" around the table for church small groups and youth nights.

## Party mode: Pass the Cup (phase 1 built and deployed)

Private rooms for 2 to 12 players, running on a Cloudflare Worker with one Durable Object per table. Live at https://last-supper-trivia.zonabi.workers.dev/party.html since December 7, 2026.

Built:

- Four-letter table codes, join by code or invite link, pick any open seat.
- Host controls: game mode, number of prompts or candles, remove a player, start, play again. Host moves to the next player if the host leaves.
- Shared prompt, turn order by seat, answers usable once, hidden fuse of 10 to 30 seconds with the 8-second floor on late passes.
- Points mode (default) and elimination mode.
- Answers checked on the server; unused answers never reach a phone until a round ends.
- A dropped player keeps their seat mid-game and reclaims it on return. Empty rooms are deleted.
- One responsive page for phone, tablet and laptop.

Decided: public rooms are parked; hosting moves to Cloudflare; accounts are planned but never required to play.

Not built yet:

- Party prompt bank: only three prompts have 25 or more answers. Small prompts work but clear quickly at a full table.
- Phase 2 hardening: name word filter, seat hold timeout for players who never return, load test on real phones.
- Table animations beyond the cup and the pop shake, sound, QR code for joining.
- Optional accounts, streaks and leaderboards.

## Question bank and passage quotes

- Prompts live in `bank/easy.json`, `bank/medium.json` and `bank/hard.json`. Difficulty is how hard it is to give any correct answer; rarity tiers within a prompt are unchanged.
- Every prompt carries one short scripture quote, shown when the prompt ends, so play includes a moment of reading.
- Quotes use the World English Bible because it is in the public domain. Copyrighted translations are not used.
- A prompt moves from `draft` to `researched` to `reviewed`. Only a person sets `reviewed`.
- The rules and the repeatable audit routine are in `bank/README.md`; each audit is recorded in `bank/AUDIT-LOG.md`.
