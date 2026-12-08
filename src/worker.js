// Last Supper Trivia: Pass the Cup (party mode) server.
//
// The Worker hands out table codes and forwards each WebSocket to the Room object
// for that code. The Room is the referee: it owns seats, turn order, the hidden fuse
// and the answer lists. Phones only send requests and draw what the Room reports.

import { DurableObject } from "cloudflare:workers";
import { PROMPTS, TIERS } from "./prompts.js";
import { match } from "./match.js";

const SEATS = 12;
const CODE_LETTERS = "BCDFGHJKLMNPQRSTVWXZ"; // consonants only, so codes never spell words

const rnd = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const makeCode = () => Array.from({ length: 4 }, () => CODE_LETTERS[rnd(CODE_LETTERS.length)]).join("");
const cleanName = (s) => String(s ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
const clamp = (v, lo, hi, dflt) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt; };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.pathname === "/api/rooms" && req.method === "POST") {
      for (let i = 0; i < 8; i++) {
        const code = makeCode();
        const res = await env.ROOM.get(env.ROOM.idFromName(code)).fetch("https://room/init?code=" + code, { method: "POST" });
        if (res.ok) return Response.json({ code });
      }
      return Response.json({ error: "busy" }, { status: 503 });
    }

    const m = url.pathname.match(/^\/api\/rooms\/([A-Za-z]{4})\/ws$/);
    if (m) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
      return env.ROOM.get(env.ROOM.idFromName(m[1].toUpperCase())).fetch(req);
    }

    return new Response("Not found", { status: 404 });
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.s = null;               // room state, mirrored to storage on every change
    this.lastAnswer = new Map(); // pid -> time of last guess, for rate limiting
    this.cfg = {
      fuseMin: Number(env.FUSE_MIN_MS) || 10000,   // hidden fuse range, per Krillion's defaults
      fuseMax: Number(env.FUSE_MAX_MS) || 30000,
      fuseFloor: Number(env.FUSE_FLOOR_MS) || 8000, // a pass with less than this left resets to it
      breakMs: Number(env.BREAK_MS) || 4000,        // pause between prompts
      readMs: env.READ_MS !== undefined ? Number(env.READ_MS) : 3500, // extra pause when a passage is shown
    };
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get("s")) ?? null; });
  }

  // ---------- plumbing ----------
  save() { return this.ctx.storage.put("s", this.s); }
  sockets(except) { return this.ctx.getWebSockets().filter((w) => w !== except); }
  pidOf(ws) { try { return ws.deserializeAttachment()?.pid ?? null; } catch { return null; } }
  send(ws, msg) { try { ws.send(JSON.stringify(msg)); } catch {} }
  event(e) { this.s.ev = { ...e, n: ++this.s.evn }; }
  seated() { return Object.values(this.s.players).sort((a, b) => a.seat - b.seat); }
  inPlay() { return this.seated().filter((p) => p.active && !p.out); }
  bySeat(seat) { return Object.values(this.s.players).find((p) => p.seat === seat) ?? null; }
  nextSeat(from) { const seats = this.inPlay().map((p) => p.seat); return seats.find((x) => x > from) ?? seats[0] ?? null; }
  prompt() { return PROMPTS[this.s.order[this.s.pi]]; }

  async destroy() {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    this.s = null;
  }

  view(pid) {
    const s = this.s, P = s.phase === "playing" ? this.prompt() : null;
    return {
      t: "state", code: s.code, phase: s.phase, step: s.step, settings: s.settings,
      me: s.players[pid]?.seat ?? null, host: s.players[s.host]?.seat ?? null,
      players: this.seated().map((p) => ({ seat: p.seat, name: p.name, score: p.score, candles: p.candles, out: p.out, active: p.active, on: p.on })),
      turnSeat: s.turnSeat, round: s.round,
      prompt: P ? { q: P.q, ref: P.ref, total: P.a.length } : null,
      used: s.used, ev: s.ev,
    };
  }
  broadcast() {
    for (const ws of this.ctx.getWebSockets()) { const pid = this.pidOf(ws); if (pid) this.send(ws, this.view(pid)); }
  }

  // ---------- HTTP entry: room creation and WebSocket upgrade ----------
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/init") {
      if (this.s) return new Response("taken", { status: 409 });
      this.s = {
        code: url.searchParams.get("code"), phase: "lobby", step: null, host: null,
        settings: { mode: "points", candles: 3, rounds: 5 },
        players: {}, tokens: {}, nextId: 0,
        turnSeat: null, order: [], pi: 0, round: 0, used: [], deadline: 0, ev: null, evn: 0,
      };
      await this.save();
      await this.ctx.storage.setAlarm(Date.now() + 60000); // sweep the room if nobody ever joins
      return new Response("ok");
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ pid: null });
    if (!this.s) { this.send(server, { t: "error", code: "no-room" }); server.close(4004, "no-room"); }
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---------- messages from phones ----------
  async webSocketMessage(ws, raw) {
    if (!this.s || typeof raw !== "string" || raw.length > 600) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    const s = this.s;

    if (m.t === "join") return this.join(ws, m);

    const pid = this.pidOf(ws), me = s.players[pid];
    if (!me) return;
    const isHost = s.host === pid;

    switch (m.t) {
      case "sit": {
        const seat = clamp(m.seat, 0, SEATS - 1, -1);
        if (s.phase !== "lobby" || seat < 0 || this.bySeat(seat)) return;
        me.seat = seat; break;
      }
      case "settings": {
        if (!isHost || s.phase !== "lobby") return;
        s.settings = {
          mode: m.mode === "elimination" ? "elimination" : "points",
          candles: clamp(m.candles, 1, 5, 3), rounds: clamp(m.rounds, 3, 10, 5),
        };
        break;
      }
      case "kick": {
        const target = this.bySeat(clamp(m.seat, 0, SEATS - 1, -1));
        if (!isHost || s.phase !== "lobby" || !target || target.id === pid) return;
        for (const w of this.sockets()) if (this.pidOf(w) === target.id) {
          this.send(w, { t: "error", code: "removed" }); w.serializeAttachment({ pid: null });
          try { w.close(4003, "removed"); } catch {}
        }
        this.removePlayer(target.id); break;
      }
      case "start": {
        if (!isHost || s.phase !== "lobby" || this.seated().filter((p) => p.on).length < 2) return;
        await this.startGame(); break;
      }
      case "again": {
        if (!isHost || s.phase !== "over") return;
        for (const p of Object.values(s.players)) if (!p.on) this.removePlayer(p.id);
        Object.assign(s, { phase: "lobby", step: null, turnSeat: null, used: [], ev: null, round: 0 });
        break;
      }
      case "answer": {
        if (s.phase !== "playing" || s.step !== "turn" || me.seat !== s.turnSeat) return;
        const now = Date.now();
        if (now - (this.lastAnswer.get(pid) || 0) < 200) return; // guess flooding
        this.lastAnswer.set(pid, now);
        const text = String(m.text ?? "").slice(0, 60);
        const hit = match(this.prompt(), text);
        if (!hit) return this.send(ws, { t: "rejected", why: "no", text });
        if (s.used.some((u) => u.name === hit[0])) return this.send(ws, { t: "rejected", why: "used", name: hit[0] });
        await this.accept(me, hit); break;
      }
      default: return;
    }
    await this.save();
    this.broadcast();
  }

  async join(ws, m) {
    const s = this.s, token = String(m.token ?? "");
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return this.send(ws, { t: "error", code: "bad-token" });
    let pid = s.tokens[token];
    if (pid && s.players[pid]) {
      s.players[pid].on = true; // returning player reclaims the seat
    } else {
      if (Object.keys(s.players).length >= SEATS) { this.send(ws, { t: "error", code: "full" }); return ws.close(4005, "full"); }
      const taken = new Set(Object.values(s.players).map((p) => p.seat));
      let seat = 0; while (taken.has(seat)) seat++;
      pid = "p" + ++s.nextId;
      s.tokens[token] = pid;
      // Someone who arrives mid-game takes a seat and joins in at the next game.
      s.players[pid] = { id: pid, name: cleanName(m.name) || "Guest", seat, score: 0, candles: s.settings.candles, out: false, active: s.phase !== "playing", on: true };
    }
    for (const w of this.sockets(ws)) if (this.pidOf(w) === pid) { // same player in a second tab
      w.serializeAttachment({ pid: null }); try { w.close(4001, "replaced"); } catch {}
    }
    ws.serializeAttachment({ pid });
    if (!s.players[s.host]?.on) s.host = pid;
    await this.save();
    this.broadcast();
  }

  removePlayer(pid) {
    const s = this.s;
    delete s.players[pid];
    for (const [tok, id] of Object.entries(s.tokens)) if (id === pid) delete s.tokens[tok];
    this.lastAnswer.delete(pid);
  }

  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch {}
    await this.drop(ws);
  }
  async webSocketError(ws) { await this.drop(ws); }

  async drop(ws) {
    const s = this.s, pid = this.pidOf(ws);
    if (!s) return;
    const others = this.sockets(ws);
    if (pid && s.players[pid] && !others.some((w) => this.pidOf(w) === pid)) {
      const p = s.players[pid];
      // Mid-game the seat is held so the player can come back; otherwise it is freed.
      if (s.phase === "playing" && p.active) p.on = false; else this.removePlayer(pid);
      if (s.host === pid) s.host = this.seated().find((x) => x.on)?.id ?? null;
    }
    const anyoneHere = Object.values(s.players).some((p) => p.on);
    if (!anyoneHere && s.phase !== "playing") return this.destroy();
    await this.save();
    this.broadcast();
  }

  // ---------- game flow ----------
  async startGame() {
    const s = this.s;
    for (const p of Object.values(s.players)) Object.assign(p, { active: p.on, out: false, score: 0, candles: s.settings.candles });
    const n = this.inPlay().length;
    // Prefer prompts with at least one answer per player, so a lap of the table is possible.
    let pool = PROMPTS.map((_, i) => i).filter((i) => PROMPTS[i].a.length >= n);
    if (pool.length < 3) pool = PROMPTS.map((_, i) => i);
    const seats = this.inPlay().map((p) => p.seat);
    Object.assign(s, { phase: "playing", step: "break", order: shuffle(pool), pi: 0, round: 1, used: [], turnSeat: seats[rnd(seats.length)] });
    this.event({ type: "start" });
    await this.ctx.storage.setAlarm(Date.now() + this.cfg.breakMs);
  }

  async beginTurn() {
    const s = this.s, c = this.cfg;
    s.step = "turn";
    s.deadline = Date.now() + c.fuseMin + rnd(Math.max(1, c.fuseMax - c.fuseMin + 1));
    await this.ctx.storage.setAlarm(s.deadline);
  }

  async accept(player, hit) {
    const s = this.s, [name, tier] = hit, pts = TIERS[tier].p;
    s.used.push({ name, tier, seat: player.seat });
    player.score += pts;
    const cleared = s.used.length >= this.prompt().a.length;
    this.event({ type: "accepted", seat: player.seat, name, tier, pts, cleared });
    if (cleared) return this.endPrompt(player.seat);
    s.turnSeat = this.nextSeat(player.seat);
    const now = Date.now();
    if (s.deadline - now < this.cfg.fuseFloor) { // late pass: the next player gets the floor
      s.deadline = now + this.cfg.fuseFloor;
      await this.ctx.storage.setAlarm(s.deadline);
    }
  }

  async pop() {
    const s = this.s, P = this.prompt(), p = this.bySeat(s.turnSeat);
    const usedNames = new Set(s.used.map((u) => u.name));
    const left = P.a.filter((a) => !usedNames.has(a[0]));
    const manna = left.find((a) => a[1] === 5);
    const reveal = [...left.filter((a) => a[1] < 5).slice(0, 2), ...(manna ? [manna] : [])].map((a) => ({ name: a[0], tier: a[1] }));
    if (p && s.settings.mode === "elimination") { p.candles--; if (p.candles <= 0) p.out = true; }
    this.event({ type: "pop", seat: s.turnSeat, reveal, out: !!p?.out });
    await this.endPrompt(s.turnSeat);
  }

  async endPrompt(fromSeat) {
    const s = this.s;
    // The prompt that just ended brings its passage along for players to read.
    const passage = this.prompt().passage ?? null;
    if (s.ev) s.ev.passage = passage;
    s.round++;
    const over = s.settings.mode === "elimination" ? this.inPlay().length <= 1 : s.round > s.settings.rounds;
    if (over) {
      Object.assign(s, { phase: "over", step: null, turnSeat: null });
      await this.ctx.storage.deleteAlarm();
      return;
    }
    s.pi++;
    if (s.pi >= s.order.length) { s.order = shuffle(s.order); s.pi = 0; }
    Object.assign(s, { used: [], step: "break", turnSeat: this.nextSeat(fromSeat) });
    await this.ctx.storage.setAlarm(Date.now() + this.cfg.breakMs + (passage ? this.cfg.readMs : 0));
  }

  async alarm() {
    const s = this.s;
    if (!s) return;
    if (!Object.values(s.players).some((p) => p.on)) return this.destroy(); // everyone has gone
    if (s.phase !== "playing") return;
    if (s.step === "break") await this.beginTurn();
    else if (Date.now() < s.deadline - 50) return this.ctx.storage.setAlarm(s.deadline); // stale alarm
    else await this.pop();
    await this.save();
    this.broadcast();
  }
}
