// Checks bank/*.json for structural problems and lists what still needs research or review.
// Run: npm run audit            (exit code 1 if there are errors)
//      npm run audit -- --json  (machine-readable)
// This checks form, not truth. Whether an answer list is correct is the job of the
// research pass described in bank/README.md.
import fs from "node:fs";
import { norm, match } from "../src/match.js";

const DIFFICULTIES = ["easy", "medium", "hard"];
const TRANSLATIONS = ["WEB"];          // public-domain translations allowed for in-game quotes
const QUOTE_MAX = 140;                 // characters; short enough to read in the pause between prompts
const STATUSES = ["draft", "researched", "reviewed"];
const PARTY_MIN = 25;                  // answers needed for a prompt to last a full 12-seat table

const errors = [], warnings = [], rows = [], ids = new Map();
const err = (id, m) => errors.push(`${id}: ${m}`), warn = (id, m) => warnings.push(`${id}: ${m}`);

for (const d of DIFFICULTIES) {
  let list;
  try { list = JSON.parse(fs.readFileSync(new URL(`../bank/${d}.json`, import.meta.url))); }
  catch (e) { err(`bank/${d}.json`, `cannot be read as JSON (${e.message})`); continue; }
  if (!Array.isArray(list)) { err(`bank/${d}.json`, "must be a JSON array of prompts"); continue; }

  for (const p of list) {
    const id = p.id || "(no id)";
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id || "")) err(id, "id must be lowercase words joined by hyphens");
    if (ids.has(p.id)) err(id, `id is also used in the ${ids.get(p.id)} bank`); else ids.set(p.id, d);
    for (const k of ["q", "ref", "tradition"]) if (!p[k] || typeof p[k] !== "string") err(id, `missing "${k}"`);
    if (!Array.isArray(p.sources) || !p.sources.length) err(id, "needs at least one scripture source for the answer list");

    const answers = Array.isArray(p.answers) ? p.answers : [];
    if (answers.length < 4) err(id, `only ${answers.length} answers; an open-ended prompt needs at least 4`);
    const keyOwner = new Map();
    for (const a of answers) {
      if (!a.name || !Number.isInteger(a.tier) || a.tier < 0 || a.tier > 5) { err(id, `answer ${JSON.stringify(a.name)} needs a name and a tier from 0 to 5`); continue; }
      for (const k of [a.name, ...(a.aliases ?? [])].map(norm)) {
        if (!k) { err(id, `"${a.name}" has an empty name or alias`); continue; }
        if (keyOwner.has(k) && keyOwner.get(k) !== a.name) err(id, `"${k}" would match both "${keyOwner.get(k)}" and "${a.name}"`);
        keyOwner.set(k, a.name);
      }
    }
    const asPrompt = { a: answers.filter((a) => a.name).map((a) => [a.name, a.tier, a.aliases ?? []]) };
    for (const a of answers) {
      if (!a.name) continue;
      for (const typed of [a.name, ...(a.aliases ?? [])]) {
        const hit = match(asPrompt, typed);
        if (!hit || hit[0] !== a.name) err(id, `typing "${typed}" gives ${hit ? `"${hit[0]}"` : "no match"}, expected "${a.name}"`);
      }
    }
    const manna = answers.filter((a) => a.tier === 5).length;
    if (manna !== 1) err(id, `needs exactly one tier-5 Hidden Manna answer, has ${manna}`);
    if (!answers.some((a) => a.tier === 0)) warn(id, "no tier-0 (Milk) answer; is there really no obvious one?");

    const q = p.passage;
    if (!q || !q.text) warn(id, "no passage quote");
    else {
      if (!TRANSLATIONS.includes(q.translation)) err(id, `passage translation "${q.translation}" is not on the public-domain list (${TRANSLATIONS.join(", ")})`);
      if (q.text.length > QUOTE_MAX) err(id, `passage is ${q.text.length} characters; the limit is ${QUOTE_MAX}`);
      if (!q.ref) err(id, "passage needs a reference");
      if (!q.source || !/^\d{4}-\d{2}-\d{2}$/.test(q.verified || "")) warn(id, "passage text has not been verified against a source page");
    }

    const status = p.review?.status;
    if (!STATUSES.includes(status)) err(id, `review.status must be one of ${STATUSES.join(", ")}`);
    if (status === "reviewed" && (!p.review.by || !p.review.date)) err(id, 'status "reviewed" needs the reviewer\'s name and a date');
    if (status === "draft") warn(id, "answer list not yet checked against its sources (draft)");
    if (status === "researched") warn(id, "awaiting human review");

    rows.push({ id, difficulty: d, answers: answers.length, party: answers.length >= PARTY_MIN, status, quote: !!q?.text });
  }
}

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ errors, warnings, prompts: rows }, null, 2));
} else {
  console.log("Prompt".padEnd(28) + "Bank".padEnd(8) + "Answers".padEnd(9) + "12-seat".padEnd(9) + "Quote".padEnd(7) + "Status");
  for (const r of rows) console.log(r.id.padEnd(28) + r.difficulty.padEnd(8) + String(r.answers).padEnd(9) + (r.party ? "yes" : "no").padEnd(9) + (r.quote ? "yes" : "no").padEnd(7) + r.status);
  const count = (f) => rows.filter(f).length;
  console.log(`\n${rows.length} prompts: ${DIFFICULTIES.map((d) => `${count((r) => r.difficulty === d)} ${d}`).join(", ")}. ` +
    `${count((r) => r.status === "reviewed")} reviewed, ${count((r) => r.status === "researched")} researched, ${count((r) => r.status === "draft")} draft. ` +
    `${count((r) => r.party)} large enough for a 12-seat table.`);
  if (warnings.length) console.log(`\nTo do (${warnings.length}):\n` + warnings.map((w) => "  - " + w).join("\n"));
  if (errors.length) console.log(`\nErrors (${errors.length}):\n` + errors.map((e) => "  ✗ " + e).join("\n"));
  else console.log("\nNo structural errors.");
}
process.exit(errors.length ? 1 : 0);
