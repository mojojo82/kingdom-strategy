/* v1996 Arena / Boss Rush: from Attack to the fight (the audit: "instant intro; ticket in the background; no blocked Rematch; Boss Rush: warm up, but
   don't use a try before the tap"). Every server call CALL_LAT ms (default 700, a slow phone) - COLD=1 makes the first fightTicket answer take 2.1 s
   (a function waking up). Measures, from the tap: response = the screen answers (the action bar goes, the fight timer shows), fight = the fight runs.
   1. Arena: Attack 100 ms after the opponent appears (its ticket still on its way).  2. Boss Rush: Attack 1.5 s after opening the fight (a ticket
   there uses a try, so it's only asked for on the tap).  3. Boss Rush tries: one try used per fight on the server and in the game.
   GAME=path runs an older copy; SHOT=dir saves the screen 250 ms after each tap. Headless 430x932, NOT a phone.  node dev/tests/arena_start_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const C = require(path.join(ROOT, "functions/core.js")), R = "envs/test/";
const CALL_LAT = +(process.env.CALL_LAT || 700);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], out = { CALL_LAT, cold: !!process.env.COLD }, calls = [];
  let firstTicket = true;
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { const t0 = Date.now(); let lat = CALL_LAT; if (fn === "fightTicket" && process.env.COLD && firstTicket) { firstTicket = false; lat = 2100; }
    await sleep(lat); const r = await call(fn, d, a); if (/fightTicket|arenaScore|bossScore/.test(fn)) calls.push(fn + (d && d.warm ? "(warm)" : d && d.kind ? "(" + d.kind + ")" : "") + " " + (Date.now() - t0) + "ms"); return r; });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  store[R + "config/liveops"] = C.normalizeLiveops({ br: Object.assign({}, C.LIVE_BR_DEFAULT, { days: [0, 1, 2, 3, 4, 5, 6] }) });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "astart" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); LIVEOPS.br = Object.assign({}, LIVEOPS.br, { days: [0, 1, 2, 3, 4, 5, 6], on: true }); }); await P.waitForTimeout(1500);
  out.build = await P.evaluate(() => KS_BUILD); const uid = await P.evaluate(() => PLAYER_ID);
  await P.evaluate(() => { var st = game.state; ["gareth", "roran", "kessa"].forEach(function (k) { var h = st.heroes[k] = st.heroes[k] || {}; h.owned = true; h.level = 20; h.stars = 3; }); st.conquestRoster = ["gareth", "roran", "kessa"]; persist(); try { cloudSyncNow(true); } catch (e) {} });
  await sleep(2500);
  /* tap -> response (the action bar hidden or the fight timer running) and -> fight (arenaBattleRunning) */
  const attack = () => P.evaluate(() => new Promise((res) => { var t0 = performance.now(), a = null, act = document.getElementById("arenaActions"), log0 = (document.getElementById("arenaLog") || {}).textContent;
    document.getElementById("arenaAttackBtn").click();
    (function w() { var now = performance.now() - t0, act2 = document.getElementById("arenaActions");
      if (a == null && ((act2 && act2.classList.contains("hide")) || arenaBattleRunning)) a = Math.round(now);
      if (arenaBattleRunning) return res({ response: a, fight: Math.round(now), log: (document.getElementById("arenaLog") || {}).textContent });
      if (now > 15000) return res({ response: a, fight: -1, log: (document.getElementById("arenaLog") || {}).textContent }); setTimeout(w, 10); })(); }));
  const done = async () => { for (let i = 0; i < 1600; i++) { if (await P.evaluate(() => !arenaBattleRunning && !!document.getElementById("arenaResult").textContent)) return; await sleep(50); } };
  /* 1. Arena, Attack 100 ms after the opponent is on screen */
  await P.evaluate(() => { setScreen("more", "arena"); arenaView = "leaderboard"; renderArena(); }); await sleep(400);
  calls.length = 0; await P.evaluate(() => { arenaOpponent = generateArenaOpponent(); arenaView = "battle"; renderArena(); }); await sleep(100);
  const shot = (n) => process.env.SHOT ? sleep(250).then(() => P.screenshot({ path: path.join(process.env.SHOT, n + ".png") })) : null; /* SHOT=dir: the screen 250 ms after the tap */
  let sh = shot("arena_tap"); out.arenaQuick = await attack(); await sh; await done(); out.arenaQuick.result = await P.evaluate(() => document.getElementById("arenaResult").textContent); out.arenaQuick.calls = calls.slice();
  /* 2. Boss Rush: open the fight, Attack 1.5 s later */
  await sleep(1500); calls.length = 0; const brKey = await P.evaluate(() => game.evBRKey());
  const t0 = await P.evaluate(() => { kaijuFightOpen(); return game.evBRTriesLeft(); }); await sleep(1500);
  out.bossOpenCalls = calls.slice(); calls.length = 0;
  sh = shot("boss_tap"); out.boss = await attack(); await sh; out.boss.triesBefore = t0; out.boss.triesAfterTap = await P.evaluate(() => game.evBRTriesLeft());
  for (let i = 0; i < 1600 && await P.evaluate(() => arenaBattleRunning); i++) await sleep(50);
  await sleep(CALL_LAT * 3 + 2000); out.boss.calls = calls.slice();
  const f = store[R + "players/" + uid + "/wallet/fight"] || {}; out.boss.serverTriesUsed = f.bd === C.arenaKeys(Date.now()).d ? f.bn : 0; out.boss.brKey = brKey;
  out.errors = errs.slice(0, 6); console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
