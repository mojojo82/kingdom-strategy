/* v2098: the Challenge List (5 opponents, 5 free refreshes a day, a new five after every fight), in a kingdom without and with bots. Screens /tmp/list_*.png.
   node dev/tests/arena_list_e2e.js. Setup from arena_tries_e2e.js. v2096: 5 Arena attacks a day. Headless 430x932 (NOT a phone), the real functions/index.js. Checks: looking at opponents uses nothing; each Attack uses one, in
   the game and on the server; the 6th is refused on the tap; a reload keeps the count; the server refuses a 6th fight's report from a changed game; extra
   attacks work after the 5; a new day gives 5; tied scores get different ranks. node dev/tests/arena_tries_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright"), G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store), C = require(path.join(ROOT, "functions/core.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], out = {}, reps = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(150); const r = await call(fn, d, a); if (fn === "arenaScore") reps.push(r && (r.error ? r.error : r.data || r)); return r; });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "tries" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp"); await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Tries"); await P.click("#ksGo"); await P.waitForTimeout(7000);
  out.build = await P.evaluate(() => KS_BUILD); const uid = await P.evaluate(() => PLAYER_ID), fight = () => store[R + "players/" + uid + "/wallet/fight"] || {};
  const setup = () => P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); var st = game.state; ["gareth", "roran", "kessa", "lyra", "sera"].forEach((k) => { var h = st.heroes[k] = st.heroes[k] || {}; h.owned = true; h.level = 80; h.stars = 5; }); st.conquestRoster = ["gareth", "roran", "kessa", "lyra", "sera"]; persist(); try { cloudSyncNow(true); } catch (e) {} setScreen("more", "arena"); arenaView = "leaderboard"; renderArena(); });
  const attack = async () => { const w0 = await P.evaluate(() => { var r = game.state.arena.record, n = r.wins + r.losses + r.draws; document.getElementById("arenaAttackBtn").click(); return n; });
    for (let i = 0; i < 1500; i++) { await sleep(50); const s = await P.evaluate(() => { var r = game.state.arena.record; return { n: r.wins + r.losses + r.draws, run: arenaBattleRunning }; }); if (s.n > w0 && !s.run) return true; if (i > 200 && !s.run && s.n === w0) return false; } return "timeout"; };
  await setup(); await sleep(2000); const day = Math.floor(Date.now() / 86400000);
  const shot = (n) => P.screenshot({ path: "/tmp/list_" + n + ".png" }), ids = () => P.evaluate(() => { const g = game.state.arena.group; return g && g.list.map((x) => x.k + (x.o || x.n || x.id)).join("|"); });
  const rows = () => P.evaluate(() => [...document.querySelectorAll(".mka-gl .mka-row")].map((r) => r.querySelector(".nm").textContent + " · " + r.querySelector(".pw").textContent.trim() + (r.querySelector(".pw.lo") ? " weaker" : " STRONGER") + " ·" + r.querySelector(".gp").textContent));
  const run = async (tag) => { const o = out[tag] = {};
    await P.evaluate(() => { game.evSync().ad.rf = 0; arenaView = "leaderboard"; arenaLeaderboardCache = null; renderArena(); }); await sleep(400);
    o.ladderTap = await P.evaluate(() => { document.querySelectorAll("[data-lb-rank]").forEach((e) => e.click()); return arenaView; }); await shot(tag + "_ladder");
    await P.evaluate(() => document.getElementById("arenaQuickMatchBtn").click()); await sleep(500); o.view = await P.evaluate(() => arenaView); o.rows = await rows(); await shot(tag);
    const a = await ids(); await P.evaluate(() => { arenaView = "leaderboard"; renderArena(); document.getElementById("arenaQuickMatchBtn").click(); }); await sleep(300); o.sameAfterLeaving = a === await ids();
    o.refresh = []; for (let i = 0; i < 6; i++) { const x = await ids(); await P.evaluate(() => document.getElementById("arenaRefreshBtn").click()); await sleep(200); const y = await ids(); o.refresh.push([x === y ? "same" : "new, " + y.split("|").filter((k) => !/^s\d/.test(k) && x.split("|").includes(k)).length + " repeated", await P.evaluate(() => document.getElementById("arenaRefreshBtn").textContent)]); }
    const g0 = await ids(); await P.evaluate(() => { const b = [...document.querySelectorAll(".mka-gl .mka-row")].filter((r) => r.querySelector(".pw.lo")).pop().querySelector("[data-ag]"); b.click(); }); await sleep(2500);
    o.battle = await P.evaluate(() => ({ view: arenaView, opp: arenaOpponent && arenaOpponent.name, bot: !!(arenaOpponent && arenaOpponent.botId), btns: [document.getElementById("arenaAttackBtn").textContent, document.getElementById("arenaNewOpponentBtn").textContent] }));
    await P.evaluate(() => document.getElementById("arenaNewOpponentBtn").click()); await sleep(300); o.backKeepsGroup = [await P.evaluate(() => arenaView), g0 === await ids()];
    await P.evaluate(() => { [...document.querySelectorAll(".mka-gl .mka-row")].filter((r) => r.querySelector(".pw.lo")).pop().querySelector("[data-ag]").click(); }); await sleep(3000); o.fought = await attack(); await sleep(1500);
    o.after = await P.evaluate(() => [document.getElementById("arenaAttackBtn").textContent, document.getElementById("arenaResult").textContent, "left " + game.evArenaTriesLeft()]); await shot(tag + "_after");
    await P.evaluate(() => document.getElementById("arenaAttackBtn").click()); await sleep(500); o.next = [await P.evaluate(() => arenaView), g0 === await ids() ? "SAME GROUP" : "new group", "refreshes " + await P.evaluate(() => game.evArenaRefreshLeft())]; };
  await run("noBots");
  const T = Array.from({ length: 60 }, (_, i) => i), list = await P.evaluate((T) => T.map((i) => { const now = Date.now(), s = botTierSave(i % 4, { name: "Bot" + i, aid: null, tag: "BOTS", now: now }); return { o: "bot_t_" + i, n: "Bot" + i, t: "BOTS", tier: i % 4, p: botPowerOf(s), a: s.arenaPts, tile: "1,1", save: s }; }), T).catch((e) => "ERR " + e.message);
  if (typeof list === "string") out.bots = list; else {
    list.forEach((b) => { store[R + "players/" + b.o + "/save/main"] = Object.assign({ isBot: true, botName: b.n }, b.save); delete b.save; }); store[R + "bots/config"] = { on: true, startAt: Date.now() }; store[R + "bots/index"] = { list };
    for (let i = 0; i < 40 && !await P.evaluate(() => { try { window.__fbNotify && window.__fbNotify(); } catch (e) {} return botsOn(); }); i++) await sleep(400);
    out.botPowers = [Math.min(...list.map((b) => b.p)), Math.max(...list.map((b) => b.p))]; out.myPower = await P.evaluate(() => arenaMyPower()); await run("bots");
    const keep = await ids(); await sleep(2500); await P.reload(); await P.waitForTimeout(9000); await setup(); for (let i = 0; i < 40 && !await P.evaluate(() => { try { window.__fbNotify && window.__fbNotify(); } catch (e) {} return botsOn() && arenaBotsKnown(); }); i++) await sleep(400);
    await P.evaluate(() => document.getElementById("arenaQuickMatchBtn").click()); await sleep(1500); out.afterReload = [await ids() === keep, await P.evaluate(() => game.evArenaRefreshLeft())];
  }
  out.errors = errs.slice(0, 5); console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
