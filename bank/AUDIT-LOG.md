# Audit log

Newest entry first. Each entry: date, who or what ran it, scope, findings, changes, and points for human review.

## 2026-12-07 · Bank created (AI session)

**Scope.** Moved the ten existing party prompts into `easy.json` (5), `medium.json` (3) and `hard.json` (2). Added a passage quote to each.

**Verified.**
- All ten passage quotes were read from the World English Bible Updated edition at ebible.org on this date and match the page text. Six are excerpts of a longer verse and are marked as such.
- `npm run audit` reports no structural errors.
- The regenerated `src/prompts.js` has the same prompts and answers as before the move.

**Not verified.** The answer lists and rarity tiers were written from general knowledge and have not been checked line by line against the text. All ten prompts are therefore `draft`.

**Findings.**
- Galatians 5:22 in the WEB reads "faith", with a footnote "or, faithfulness". The prompt displays Faithfulness and accepts both.
- 2 Timothy 3:16 is 127 characters, which set the quote limit at 140 instead of 125.

**For human review.**
- **Judges:** Barak, Abimelech, Eli and Samuel are excluded. Confirm that is the right call.
- **Kings:** shared names (Jeroboam, Ahaziah, Jehoram, Jehoash, Jehoahaz) count once; Athaliah and Tibni are excluded; Ish-bosheth is included. This list most needs an expert's eye.
- **Disciples:** Thaddaeus and Judas son of James are treated as one person.
- **Genesis 49:28 excerpt** ("He blessed everyone according to his own blessing.") is accurate but thin as a reading. A stronger verse for the sons of Jacob would be welcome.
- **Difficulty placement** of all ten prompts is a first guess.
