// Simulated players for the party server. Start the server with short timers first:
//   npx wrangler dev --port 8787 --var FUSE_MIN_MS:400 --var FUSE_MAX_MS:700 --var FUSE_FLOOR_MS:300 --var BREAK_MS:150 --var READ_MS:0
// then: node test/sim.mjs
import { PROMPTS } from "../src/prompts.js";

const BASE = process.env.BASE || "http://127.0.0.1:8787";
const WS = BASE.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tok = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
let failures = 0;
const check = (ok, label) => { if (!ok) { failures++; console.log("  FAIL:", label); } };

function player(code, name, opts = {}) {
  const p = { name, token: opts.token || tok(), state: null, rejected: [], errors: [], closed: false, stall: opts.stall ?? 0, acted: "" };
  p.connect = () => new Promise((resolve) => {
    p.ws = new WebSocket(`${WS}/api/rooms/${code}/ws`);
    p.ws.onopen = () => p.ws.send(JSON.stringify({ t: "join", token: p.token, name }));
    p.ws.onclose = () => { p.closed = true; resolve(); };
    p.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === "rejected") p.rejected.push(m);
      if (m.t === "error") p.errors.push(m.code);
      if (m.t !== "state") return;
      p.state = m; resolve();
      if (opts.auto === false) return;
      const key = `${m.round}|${m.turnSeat}|${m.used.length}|${m.step}`;
      if (m.phase === "playing" && m.step === "turn" && m.turnSeat === m.me && p.acted !== key) {
        p.acted = key;
        if (Math.random() < p.stall) return; // let the fuse run out
        const P = PROMPTS.find((x) => x.q === m.prompt.q);
        const used = new Set(m.used.map((u) => u.name));
        const open = P.a.filter((a) => !used.has(a[0]));
        setTimeout(() => p.send({ t: "answer", text: open[Math.floor(Math.random() * open.length)][0] }), 20 + Math.random() * 60);
      }
    };
  });
  p.send = (m) => { try { p.ws.send(JSON.stringify(m)); } catch {} };
  return p;
}

async function game(mode, n, stall) {
  console.log(`\n${mode}, ${n} players, stall ${stall}`);
  const { code } = await (await fetch(`${BASE}/api/rooms`, { method: "POST" })).json();
  check(/^[BCDFGHJKLMNPQRSTVWXZ]{4}$/.test(code), "code format " + code);
  const ps = Array.from({ length: n }, (_, i) => player(code, "P" + (i + 1), { stall }));
  for (const p of ps) await p.connect();
  await sleep(100);
  const host = ps[0];
  check(host.state.host === host.state.me, "first joiner is host");
  check(host.state.players.length === n, "all seated: " + host.state.players.length);
  check(new Set(host.state.players.map((x) => x.seat)).size === n, "seats unique");

  if (n === 12) { // a 13th player is turned away
    const extra = player(code, "Extra", { auto: false }); await extra.connect(); await sleep(100);
    check(extra.errors.includes("full"), "13th player refused");
  }
  ps[1].send({ t: "start" }); await sleep(80);
  check(host.state.phase === "lobby", "non-host cannot start");
  ps[1].send({ t: "sit", seat: host.state.me }); await sleep(80);
  check(new Set(ps[1].state.players.map((x) => x.seat)).size === n, "cannot take an occupied seat");

  host.send({ t: "settings", mode, candles: 2, rounds: 4 });
  await sleep(80);
  host.send({ t: "start" });
  await sleep(120);
  check(host.state.phase === "playing", "game started");

  // Off-turn and bad answers during the first turn
  while (host.state.step !== "turn") await sleep(20);
  const st = host.state, off = ps.find((p) => p.state.me !== st.turnSeat);
  off.send({ t: "answer", text: "Genesis" });

  // Drop one player mid-game and bring them back on the same token
  const dropper = ps[n - 1], seatBefore = dropper.state.me;
  dropper.ws.close(); await sleep(150);
  check(host.state.players.find((x) => x.seat === seatBefore)?.on === false, "dropped player's seat is held");
  const back = player(code, dropper.name, { token: dropper.token, stall });
  await back.connect(); ps[n - 1] = back; await sleep(100);
  check(back.state.me === seatBefore, "returning player gets the same seat");

  let seenPassage = false;
  const watch = setInterval(() => { const ev = host.state?.ev; if (ev?.passage?.text && ev.passage.ref && ev.passage.text.length <= 140) seenPassage = true; }, 15);
  const t0 = Date.now();
  while (host.state.phase !== "over" && Date.now() - t0 < (Number(process.env.TIMEOUT_MS) || 90000)) await sleep(50);
  clearInterval(watch);
  const end = host.state;
  check(end.phase === "over", "game finished");
  if (mode === "elimination") check(end.players.filter((x) => !x.out).length === 1, "one player left standing");
  else check(end.round === 5, "points game ran 4 rounds, round counter " + end.round);
  check(end.players.some((x) => x.score > 0), "someone scored");
  check(seenPassage, "a passage quote arrived when a prompt ended");
  console.log("  scores:", end.players.map((x) => `${x.name}:${x.score}${x.out ? "(out)" : ""}`).join(" "));

  host.send({ t: "again" }); await sleep(100);
  check(host.state.phase === "lobby", "play again returns to lobby");
  for (const p of ps) p.ws.close();
  await sleep(150);
  // Room is destroyed once empty: the code no longer accepts joins
  const ghost = player(code, "Ghost", { auto: false }); await ghost.connect(); await sleep(100);
  check(ghost.errors.includes("no-room"), "empty room is destroyed");
}

async function rejections() {
  console.log("\nanswer checks");
  const { code } = await (await fetch(`${BASE}/api/rooms`, { method: "POST" })).json();
  const a = player(code, "A", { auto: false }), b = player(code, "<b>B</b>   with a very long name indeed", { auto: false });
  await a.connect(); await b.connect(); await sleep(80);
  check(!/[<>]/.test(a.state.players[1].name) && a.state.players[1].name.length <= 16, "name cleaned: " + a.state.players[1].name);
  a.send({ t: "start" });
  while (a.state?.step !== "turn") await sleep(20);
  const turn = () => (a.state.turnSeat === a.state.me ? a : b);
  const P = PROMPTS.find((x) => x.q === a.state.prompt.q);
  let who = turn();
  who.send({ t: "answer", text: "definitely not an answer" }); await sleep(250);
  check(who.rejected.at(-1)?.why === "no", "wrong answer rejected");
  who.send({ t: "answer", text: P.a[0][0] }); await sleep(250);
  check(a.state.used.length === 1 && a.state.ev.type === "accepted", "valid answer accepted");
  check(a.state.turnSeat !== who.state.me, "cup passed");
  const who2 = turn();
  who2.send({ t: "answer", text: P.a[0][0] }); await sleep(250);
  check(who2.rejected.at(-1)?.why === "used", "repeat answer rejected");
  check(!JSON.stringify(a.state).includes(P.a.at(-1)[0]) || a.state.ev.type === "pop", "unused answers are not sent to phones");
  a.ws.close(); b.ws.close();
}

await rejections();
await game("points", 3, 0.25);
await game("elimination", 5, 0.4);
await game("points", 12, 0.15);
console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
