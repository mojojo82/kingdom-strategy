/* v1977 Arena Sentinels (Harley, 2 Dec 2026: "Insert 1 of each into the ladder. Name them Sentinel1 and Sentinel2"): the bots' ladder gets Sentinel1
   (about even, 0.85-1.15x my strength) and Sentinel2 (stronger, 1.15-1.7x). Checks: on the ladder, roll fixed for the day, tiers over 300 days, win rates
   (the referee's own fight) for a fresh account and a strong one, a real fight against Sentinel2 counted by the server. Headless, NOT a phone.
   (Setup copied from arena_rematch_e2e.) Old header: v1976 Arena: pressing Attack again straight after a quick win (Harley, 2 Dec 2026: "Tomhector account, fight start is delayed, upon attack bot instantly
   dies"). A strong account (level 40 heroes, level 40 weapons) beats an Easy server bot in one tick, then presses Attack again 0.6 s after the result.
   Phone-like delays: every server call CALL_LAT ms (default 700), every cloud save SAVE_LAT ms (default 600). Measures Attack -> fight start for the first
   fight and each rematch, and whether every win reached the server's leaderboard. Local stand-ins (fakefb + functions via fnrunner). Headless, NOT a phone.
   GAME=path runs an older copy. node dev/tests/arena_rematch_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const ADMIN = JSON.parse(fs.readFileSync(path.join(ROOT, "functions/admins.json"), "utf8"))[0];
const CALL_LAT = +(process.env.CALL_LAT || 0), SAVE_LAT = +(process.env.SAVE_LAT || 0), ROUNDS = +(process.env.ROUNDS || 5), GAP = +(process.env.GAP || 600);
const openVs = require("./arena_open.js");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const calls = [];
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = { CALL_LAT, SAVE_LAT, GAP };
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", async (op, k, v) => { if (op === "set" && /\/save\/main$/.test(k) && !/bot_/.test(k)) await sleep(SAVE_LAT); if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (name, data, auth) => { const t0 = Date.now(); if (!/^admin/.test(name)) await sleep(CALL_LAT);
    let out, err = null; try { out = await call(name, data, /^admin/.test(name) ? JSON.stringify({ uid: ADMIN, token: { firebase: { sign_in_provider: "google.com" } } }) : auth); } catch (e) { err = e; }
    if (/fightTicket|arenaScore/.test(name)) calls.push({ name, t0, ms: Date.now() - t0, res: err ? "ERR " + (err.message || err) : String(out).slice(0, 90) }); if (err) throw err; return out; });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); if (m.type() === "warning" && /fightTicket|arenaScore/.test(m.text())) errs.push("warn: " + m.text().slice(0, 160)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "sentinel" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Tom"); await P.click("#ksGo"); await P.waitForTimeout(7000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); KS_BACKEND.isAdmin = true; });
  await P.waitForTimeout(4000); info.build = await P.evaluate(() => KS_BUILD); const uid = await P.evaluate(() => PLAYER_ID);
  /* server bots (Dev Tools > Server bots > Reset & start) */
  info.reset = await P.evaluate(() => { var st = {}; return botsResetHere(st).then(() => st.textContent); });
  for (let i = 0; i < 40; i++) { await P.evaluate(() => { try { window.__fbNotify && window.__fbNotify(); } catch (e) {} }); if (await P.evaluate(() => BOTS.list.length > 0)) break; await sleep(500); }
  const ladder = async (name) => { await P.evaluate(() => { setScreen("more", "arena"); arenaView = "leaderboard"; arenaLeaderboardCache = null; renderArena(); }); await sleep(1500); await P.screenshot({ path: path.join(OUT, name) });
    return P.evaluate(() => ensureArenaLeaderboard().map(function (e) { return (e.isPlayer ? "ME " : "") + e.rank + ". " + (e.tag ? "[" + e.tag + "] " : "") + e.name + " pts " + e.points + " pow " + e.power; })); };
  const study = () => P.evaluate(() => { var me = arenaPlayerRosterAndHeroes(), myPow = arenaGovernorPower(game.state.buildings.townhall.level, me.roster, me.heroes, myArenaFortMap()), d0 = Math.floor(Date.now() / 86400000), out = { myPow: myPow, myHeroes: me.roster.length };
    var a = JSON.stringify(sentinelOpp(2)), b = JSON.stringify(sentinelOpp(2)), c = JSON.stringify(sentinelOpp(2, d0 + 1)); out.sameAllDay = a === b; out.newTomorrow = a !== c;
    [1, 2].forEach(function (n) { var tiers = [], pows = [], wins = 0, N = 40;
      for (var d = 0; d < 300; d++) tiers.push(sentinelOpp(n, d0 + d).tier);
      for (var i = 0; i < N; i++) { var o = sentinelOpp(n, d0 + i); pows.push(arenaGovernorPower(o.townhallLevel, o.roster, o.heroes, o.fortressTech) / Math.max(1, myPow));
        var r = arenaFightCheck(stateForOwnSave(), myGovGear(), o, "arena|s" + i, 430, 237, null); if (r.winner === "player") wins++; }
      pows.sort(function (x, y) { return x - y; });
      out["S" + n] = { tierMin: Math.min.apply(null, tiers), tierMax: Math.max.apply(null, tiers), heroes: sentinelOpp(n).roster.length, powerVsMe: [pows[0], pows[N >> 1], pows[N - 1]].map(function (x) { return Math.round(x * 100) / 100; }), winRate: Math.round(wins / N * 100) + "%" }; });
    return out; });
  info.ladderFresh = await ladder("ladder_fresh.png"); info.fresh = await study();
  /* a strong account, like Tomhector's: level 40 heroes, level 40 weapons */
  await P.evaluate(() => { var st = game.state; ["gareth", "roran", "kessa"].forEach(function (k) { var h = st.heroes[k] = st.heroes[k] || {}; h.owned = true; h.level = 40; h.stars = 6; });
    st.conquestRoster = ["gareth", "roran", "kessa"]; st.weaponLevels = Object.assign({}, st.weaponLevels, { scatter_rounds: 40, flak_burst: 40, pulse_beam: 39, salvo_loader: 39, projection_wall: 38 }); persist(); try { cloudSyncNow(true); } catch (e) {} });
  await sleep(2000);
  info.ladderStrong = await ladder("ladder_strong.png"); info.strong = await study();
  /* fight Sentinel2 from the ladder */
  const rank = await P.evaluate(() => (ensureArenaLeaderboard().filter(function (e) { return e.sentinel === 2; })[0] || {}).rank);
  await openVs(P); /* v2100: alone in the kingdom = five Sentinels */ await sleep(3000); await P.screenshot({ path: path.join(OUT, "sentinel2_battle.png") });
  info.opp = await P.evaluate(() => arenaOpponent && { name: arenaOpponent.name, sentinel: arenaOpponent.sentinel, roster: arenaOpponent.roster, lv: arenaOpponent.roster.map(function (k) { return arenaOpponent.heroes[k].level; }), th: arenaOpponent.townhallLevel, pts: arenaOpponent.points, ticket: !!arenaTicketReady() });
  const t0 = Date.now(); info.attackMs = await P.evaluate(() => new Promise((res) => { var t0 = performance.now(); document.getElementById("arenaAttackBtn").click(); (function w() { if (arenaBattleRunning) return res(Math.round(performance.now() - t0)); if (performance.now() - t0 > 15000) return res(-1); setTimeout(w, 15); })(); }));
  for (let i = 0; i < 400; i++) { if (await P.evaluate(() => !arenaBattleRunning && !!document.getElementById("arenaResult").textContent)) break; await sleep(250); }
  await sleep(4000); await P.screenshot({ path: path.join(OUT, "sentinel2_result.png") });
  const lb = store["envs/test/arenalb/s" + require("../../functions/core.js").arenaKeys(Date.now()).w + "/p/" + uid] || null, fdoc = store["envs/test/players/" + uid + "/wallet/fight"] || {};
  info.fight = { secs: Math.round((Date.now() - t0) / 1000), result: await P.evaluate(() => document.getElementById("arenaResult").textContent), log: await P.evaluate(() => document.getElementById("arenaLog").textContent), counted: lb ? lb.pts : 0, season: (store["envs/test/arenalb/s" + require("../../functions/core.js").arenaKeys(Date.now()).w + "/p/" + uid] || {}).pts,
    ticketOpps: [fdoc.opp && fdoc.opp.name].concat((fdoc.ps || []).map((x) => x.opp && x.opp.name)) };
  /* three more fights from the list: the ticket must be ready by the tap */
  info.rematch = [];
  for (let r = 0; r < 3; r++) { await openVs(P); await sleep(1500);
    const pre = await P.evaluate(() => ({ ready: arenaTicketReady(), keySame: !!(arenaTicket && arenaTicket.key === arenaOppKey()), have: !!arenaTicket }));
    const ms = await P.evaluate(() => new Promise((res) => { var t0 = performance.now(); document.getElementById("arenaAttackBtn").click(); (function w() { if (arenaBattleRunning) return res(Math.round(performance.now() - t0)); if (performance.now() - t0 > 15000) return res(-1); setTimeout(w, 15); })(); }));
    for (let i = 0; i < 400; i++) { if (await P.evaluate(() => !arenaBattleRunning && !document.getElementById("arenaAttackBtn").disabled && !!document.getElementById("arenaResult").textContent)) break; await sleep(250); }
    info.rematch.push(Object.assign(pre, { attackMs: ms })); await sleep(+(process.env.GAP || 600));
  }
  info.calls = calls.map((c) => c.name + " " + c.res.slice(0, 70));
  console.log(JSON.stringify(info, null, 1)); console.log("ERRORS", errs.length, errs.slice(0, 8));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
