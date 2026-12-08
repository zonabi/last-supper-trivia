# Question bank

The single source for party-mode prompts. Three files, one per difficulty: `easy.json`, `medium.json`, `hard.json`. Scope for now is Christianity, 66-book Protestant canon.

```
npm run audit        # structural checks plus a to-do list; exit code 1 on errors
npm run build:bank   # audit, then regenerate src/prompts.js for the server
```

Edit the bank files, never `src/prompts.js`. A change reaches players only after `npm run build:bank` and a deploy. The solo page (`public/index.html`) still carries its own older copy of the prompts.

## What a prompt looks like

```json
{
  "id": "seven-churches",
  "q": "Name one of the seven churches of Revelation.",
  "ref": "Revelation 2–3",
  "tradition": "protestant-66",
  "sources": ["Revelation 1:11", "Revelation 2:1-3:22"],
  "passage": {
    "ref": "Revelation 3:20",
    "text": "Behold, I stand at the door and knock.",
    "translation": "WEB",
    "excerpt": true,
    "source": "https://ebible.org/engwebu/REV03.htm",
    "verified": "2026-12-07"
  },
  "review": { "status": "draft", "by": "", "date": "", "notes": "" },
  "answers": [
    {"name": "Ephesus", "tier": 0, "aliases": []},
    {"name": "Thyatira", "tier": 5, "aliases": []}
  ]
}
```

- `ref` is what players see. `sources` is where the complete answer list can be checked.
- `answers[].aliases` are other spellings and names a player might type (Levi for Matthew, lice for gnats). Matching already ignores case, punctuation and small typos.
- An answer may carry its own `ref` and `note` when it needs justifying.

## Difficulty: which bank a prompt goes in

Difficulty is about how hard it is to give any correct answer, not how hard the rarest answer is.

| Bank | Test | Examples |
| --- | --- | --- |
| Easy | A child in Sunday school could name two or three | Disciples, books of the Bible, plagues |
| Medium | A regular churchgoer could name a few; a newcomer might name one | Sons of Jacob, kings, minor prophets |
| Hard | Needs real study; many adults would struggle to name one | Judges, the seven churches |

## Rarity: the tier of each answer

How likely a typical player is to give this answer. These are estimates until real play data replaces them.

| Tier | Name | Points | Guide |
| --- | --- | --- | --- |
| 0 | Milk | 10 | The answers most people say first |
| 1 | Bread | 25 | Well known |
| 2 | Fish | 45 | Known to regular readers |
| 3 | Honey | 65 | Takes some recall |
| 4 | Solid Food | 85 | Few would think of it |
| 5 | Hidden Manna | 100 | Exactly one per prompt: the rarest correct answer |

## Passage quotes

Shown to players when a prompt ends, to turn a trivia moment into a short reading.

- **Translation:** World English Bible only (`"translation": "WEB"`), from the Updated edition at ebible.org, which prints "LORD" where the classic edition prints "Yahweh". The WEB is in the public domain, so it can be quoted freely. Modern translations such as the NIV, ESV and NLT are copyrighted and must not be used.
- **Length:** 140 characters at most. Set `"excerpt": true` when the text is part of a verse rather than the whole of it. An excerpt must be a complete sentence or clause and must not change the verse's meaning.
- **Verbatim and verified:** copy the text from the source page, never from memory. Record the page in `source` and the date in `verified`.
- **Fit:** the verse should connect to the prompt and be worth reading on its own.

## Review status

| Status | Meaning | Who sets it |
| --- | --- | --- |
| `draft` | Written, not yet checked against the text | Anyone |
| `researched` | Every answer checked against the listed sources; findings logged in AUDIT-LOG.md | The audit pass |
| `reviewed` | A person with strong Bible knowledge has approved it; `by` and `date` filled in | A human only |

An AI session never sets `reviewed`.

## The audit routine

Repeat this whenever prompts are added, and across the whole bank from time to time.

1. **Run `npm run audit`.** Fix every error. The to-do list shows what is still draft, unverified or unreviewed.
2. **Research each draft prompt against its sources.** Read the passages in `sources`. Confirm every answer is there, that nothing in the passage is missing from the list, and that the prompt's wording admits exactly the listed answers. Look for names that differ between parallel passages or translations and add them as aliases. Check that no other well-known list could be confused with this one.
3. **Check the passage quote** against its source page, character for character.
4. **Record what was found** in `review.notes` on the prompt and as a dated entry in AUDIT-LOG.md: what was checked, what changed, what is uncertain. Set the status to `researched`.
5. **Hand uncertain points to a person.** Disputed lists, inclusion calls and anything denominational go in the log under "For human review".
6. **Run `npm run build:bank`, then the simulated games** (see the main README), then ask the owner to deploy.

## Writing new prompts

- Open-ended with a closed, checkable answer set: "Name one of…", "Name a…".
- At least 4 answers. For a full 12-seat table, 25 or more.
- The list must be complete for the wording. If the text supports more answers than you want to maintain, narrow the wording.
- Avoid prompts whose answers depend on doctrine or on one tradition's reading.
- Original wording only. Do not copy prompts from other trivia games.
