/* v2096: 5 Arena attacks a day. Headless 430x932 (NOT a phone), the real functions/index.js. Checks: looking at opponents uses nothing; each Attack uses one, in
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
  await setup(); await sleep(2500); await P.screenshot({ path: "/tmp/tries_ladder.png" });
  const opp = async () => { await P.evaluate(() => { arenaToList(); }); for (let i = 0; i < 60 && !await P.evaluate(() => !!document.querySelector(".mka-gl [data-ag]") && !ASN.listBusy); i++) await sleep(150);
    await P.evaluate(() => { const L = (ASN.list || []).slice().sort((a, b) => a.pw - b.pw); [...document.querySelectorAll("[data-ag]")].find((b) => b.dataset.ag === L[0].o).click(); }); for (let i = 0; i < 60 && !await P.evaluate(() => arenaView === "battle"); i++) await sleep(150); }; /* v2100: the weakest of my five */
  const left = () => P.evaluate(() => game.evArenaTriesLeft());
  for (let i = 0; i < 4; i++) { await opp(); await sleep(1500); } out.lookingLeft = await left(); out.lookingServer = fight().tn || 0;
  await P.screenshot({ path: "/tmp/tries_battle.png" });
  const attack = async () => { const w0 = await P.evaluate(() => { var r = game.state.arena.record, n = r.wins + r.losses + r.draws; document.getElementById("arenaAttackBtn").click(); return n; });
    for (let i = 0; i < 1500; i++) { await sleep(50); const s = await P.evaluate(() => { var r = game.state.arena.record; return { n: r.wins + r.losses + r.draws, run: arenaBattleRunning }; }); if (s.n > w0 && !s.run) return true; if (i > 200 && !s.run && s.n === w0) return false; } return "timeout"; };
  out.fights = []; for (let i = 0; i < 5; i++) { if (i && i !== 3) { await opp(); await sleep(1500); } const ok = await attack(); await sleep(1800); out.fights.push([ok, "left " + await left(), "server used " + (fight().tn || 0)]); if (i === 2) { await sleep(2500); await P.reload(); await P.waitForTimeout(9000); await setup(); await sleep(2000); await opp(); await sleep(1500); out.afterReload = await left(); } }
  await sleep(2500); const day = C.arenaKeys(Date.now()), lb = store[Object.keys(store).find((k) => k.includes("arenalb/s" + day.w + "/p/" + uid))]; out.score = lb && { pts: lb.pts, n: lb.n, sk: lb.sk }; out.record = await P.evaluate(() => game.state.arena.record);
  out.gemsActs = ((store[R + "players/" + uid + "/wallet/main"] || {}).ga || {}).c || Object.entries(store).filter(([k, v]) => k.includes(uid) && v && v.ga).map(([k, v]) => v.ga.c)[0];
  const n5 = await P.evaluate(() => { var r = game.state.arena.record; return r.wins + r.losses + r.draws; }); await opp(); await sleep(300); await P.evaluate(() => document.getElementById("arenaAttackBtn").click()); await sleep(1500);
  out.sixth = await P.evaluate((n) => { var r = game.state.arena.record; return { ran: arenaBattleRunning || r.wins + r.losses + r.draws > n, text: document.getElementById("arenaLog").textContent, btn: document.getElementById("arenaAttackBtn").textContent }; }, n5); await P.screenshot({ path: "/tmp/tries_none.png" });
  await P.evaluate(() => { game.state.ev.ad.tr = 0; }); reps.length = 0; await opp(); await sleep(1800); out.cheatLeftShown = await left(); await P.evaluate(() => { game.state.ev.ad.tr = 0; }); await attack(); await sleep(3500); const lb2 = store[Object.keys(store).find((k) => k.includes("arenalb/s" + day.w + "/p/" + uid))]; out.cheat = { reports: reps.slice(), ptsAfter: lb2.pts, serverUsed: fight().tn };
  store[R + "players/" + uid + "/wallet/fight"].ax = 1; await P.evaluate(() => { game.state.ev.ad.tr = 0; }); await opp(); await sleep(1800); out.extraLeft = await left(); await attack(); await sleep(2500); out.extraAfter = [await left(), fight().ax];
  store[R + "players/" + uid + "/wallet/fight"].td -= 1; out.newDay = C.arenaTries(fight(), 5, Date.now()).left;
  await P.evaluate(() => { evWinOpen("arena"); }); await sleep(1200); await P.screenshot({ path: "/tmp/tries_event.png" });
  out.errors = errs.slice(0, 5); console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
