/* v2101: server bots on the REAL functions with a moved clock: reset = the 30/30/25/15 mix at day 1, every bot grows once a day in batches, keeps its name,
   level, base and raided resources, stops at day 65; old (pre-v2101) bots are taken over. node dev/tests/bots_grow_server.js */
process.env.FUNCTIONS_EMULATOR = "true"; /* a made-up database on this machine: the admin call works as in the emulator */
const path = require("path"), ROOT = path.join(__dirname, "../.."), store = {}, call = require("./fnrunner.js")(store), C = require(path.join(ROOT, "functions/core.js")), Ref = require(path.join(ROOT, "functions/referee.js"));
const R = "envs/test/", DAY = 864e5, real = Date.now; let off = 0; Date.now = () => real() + off; const out = {}, ok = (n, c, x) => { out[n] = c ? "ok" : "FAIL " + JSON.stringify(x); if (!c) process.exitCode = 1; };
const go = async (fn, uid, d, tk) => { const r = JSON.parse(await call(fn, JSON.stringify(Object.assign({ env: "test", srv: "server0" }, d)), JSON.stringify({ uid, token: tk || {} }))); if (r.error) throw new Error(fn + ": " + r.error.message); return r.data; };
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1], L = () => store[R + "bots/index"].list, P = (t) => med(L().filter((b) => b.tier === t).map((b) => b.p));
(async () => {
  const tiles = (x0, n) => Array.from({ length: n }, (_, i) => ({ t: (x0 + 3 * (i % 6)) + "," + (100 + 3 * Math.floor(i / 6)), f: 0 })), ADM = require(path.join(ROOT, "functions/admins.json"))[0];
  const list = Array.from({ length: 80 }, (_, i) => ({ o: "bot_old_" + i, n: "Old" + i, t: "", aid: null, tile: 300 + 3 * i + ",300", tier: i % 2, p: 1, a: 1000 })); store[R + "bots/config"] = { on: true, startAt: Date.now() - 25.5 * DAY, days: [0, 20, 40, 60], applied: 1 }; store[R + "bots/index"] = { list, clear: [] };
  list.forEach((b) => { store[R + "players/" + b.o + "/save/main"] = { isBot: true, botName: b.n, heroes: { kessa: { owned: true, level: 50 } }, equippedEsper: "aries" }; });
  const n = []; for (let i = 0; i < 5; i++) { n.push((await go("botsTick", "u", {})).raised); off += 6 * 60e3; } ok("old bots taken over in batches", n.join() === "25,25,25,5,0" && L().every((b) => b.v === 2 && b.gd === 26), n);
  ok("no Legendaries left on them", L().every((b) => { const s = store[R + "players/" + b.o + "/save/main"]; return !s.heroes.kessa && !s.equippedEsper && s.botName === b.n; }));
  let rs; try { rs = await go("adminBotsReset", ADM, { plan: { alliances: [{ name: "Tide", tag: "TIDE", sea: true, tiles: tiles(20, 30) }, { name: "Ember", tag: "EMBR", sea: true, tiles: tiles(60, 30) }], lone: tiles(200, 20), clear: [] } }); } catch (e) { out.reset = e.message; }
  if (rs) { ok("reset: 80 bots in the exact mix", rs.placed === 80 && [0, 1, 2, 3].map((t) => L().filter((b) => b.tier === t).length).join() === "24,24,20,12", rs);
    out.day1 = [0, 1, 2, 3].map(P); const b0 = L()[0], sv = () => store[R + "players/" + b0.o + "/save/main"], nm = sv().botName; const seen = [];
    for (const d of [2, 7, 14, 30, 60, 64, 90]) { off = store[R + "bots/config"].startAt + (d - 1) * DAY + 3600e3 - real(); if (d === 2) { sv().stash = Object.fromEntries(Object.keys(sv().stash).map((k) => [k, 0])); sv().stashT = Date.now(); } let r = 0; const t0 = real(); for (let i = 0; i < 5; i++) { const k = await go("botsTick", "u", {}); r += k.raised || 0; off += 6 * 60e3; } seen.push("day " + d + ": " + r + " grew, " + [0, 1, 2, 3].map((t) => (P(t) / 1e6).toFixed(1)).join(" / ") + "M, " + (real() - t0) + " ms");
      if (d === 2) ok("raided resources stay raided", sv().stash.wood < sv().stashCap.wood * 0.1, sv().stash); }
    out.grow = seen; ok("same name and level", sv().botName === nm && sv().botTier === b0.tier); ok("max 20M", L().every((b) => b.p <= 20e6)); off += 5 * DAY; ok("growth stops", (await go("botsTick", "u", {})).raised === 0); }
  const e = await go("fightTicket", "solo", { list: 1, srv: "server9", name: "S", tag: "" }); ok("Sentinels: the same fixed five", e.list.length === 5 && e.list.map((x) => x.pw).sort((a, b) => a - b).every((p, i, L) => p > 0 && (!i || p > L[i - 1] * 1.5)) /* v2127 / v2225: battle power, not the whole account */, e.list.map((x) => x.pw));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.log(out); console.error(e); process.exit(1); });
