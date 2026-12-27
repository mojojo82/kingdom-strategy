/* v2097: buying Arena attacks with gems (100/200/400/600/800). Same setup as arena_tries_e2e.js. v2096: 5 Arena attacks a day. Headless 430x932 (NOT a phone), the real functions/index.js. Checks: looking at opponents uses nothing; each Attack uses one, in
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
  const attack = async () => { const w0 = await P.evaluate(() => { var r = game.state.arena.record, n = r.wins + r.losses + r.draws; document.getElementById("arenaAttackBtn").click(); return n; });
    for (let i = 0; i < 1500; i++) { await sleep(50); const s = await P.evaluate(() => { var r = game.state.arena.record; return { n: r.wins + r.losses + r.draws, run: arenaBattleRunning }; }); if (s.n > w0 && !s.run) return true; if (i > 200 && !s.run && s.n === w0) return false; } return "timeout"; };
  const W = () => store[R + "players/" + uid + "/wallet/main"] || {}, wk = R + "players/" + uid + "/wallet/main", gems = (n) => { store[wk] = Object.assign({}, W(), { gems: n }); return P.evaluate((n) => { KSW.gems = n; game.state.gems = n; }, n); };
  const box = () => P.evaluate(() => { const b = [...document.querySelectorAll("body *")].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === "fixed").filter((e) => /Buy 1 more|One more attack costs|bought every|Not bought/.test(e.textContent)).pop(); return b ? b.textContent : ""; });
  const press = (t) => P.evaluate((t) => { const b = [...document.querySelectorAll("button")].filter((e) => e.textContent.trim() === t && e.getBoundingClientRect().width > 0).pop(); if (b) b.click(); return !!b; }, t);
  const bal = () => [W().gems, "left " , fight().ax || 0, "bought", fight().xn || 0].join(" ");
  // spend the day's 5 on the server and in the game, then press Attack
  await opp(); await sleep(1500); await P.evaluate(() => { game.evSync().ad.tr = 5; }); Object.assign(store[R + "players/" + uid + "/wallet/fight"], { td: C.arenaKeys(Date.now()).d, tn: 5 }); await P.evaluate(() => { renderArena(); });
  await gems(50); await sleep(300); await P.evaluate(() => document.getElementById("arenaAttackBtn").click()); await sleep(500); out.poor = await box(); await press("OK"); await sleep(300);
  await gems(3000); await P.evaluate(() => document.getElementById("arenaAttackBtn").click()); await sleep(500); out.ask1 = await box(); await P.screenshot({ path: "/tmp/buy_ask.png" }); out.yes = await press("Buy"); await sleep(1500);
  out.bought1 = bal(); out.leftGame = await left(); out.btn = await P.evaluate(() => document.getElementById("arenaAttackBtn").textContent); out.top = await P.evaluate(() => game.state.gems);
  out.fought = await attack(); await sleep(3500); const day = C.arenaKeys(Date.now()), lb = store[Object.keys(store).find((k) => k.includes("arenalb/s" + day.w + "/p/" + uid))]; out.boughtWinCounts = lb && lb.pts; out.record = await P.evaluate(() => game.state.arena.record); out.afterFight = [await left(), bal()];
  await P.evaluate(() => { arenaView = "leaderboard"; renderArena(); }); await sleep(500); await P.screenshot({ path: "/tmp/buy_ladder.png" }); out.steps = [];
  for (let i = 0; i < 4; i++) { await P.evaluate(() => document.getElementById("arenaBuyBtn").click()); await sleep(400); const q = await box(); await press("Buy"); await sleep(1300); out.steps.push([(q.match(/💎 ([\d,]+)/) || [])[1], bal()]); }
  await P.evaluate(() => document.getElementById("arenaBuyBtn").click()); await sleep(400); out.sixthBuy = await box(); await press("OK"); out.leftEnd = await left();
  const g0 = W().gems, auth = JSON.stringify({ uid, token: {} }), raw = async (o) => JSON.parse(await call("fightTicket", JSON.stringify(Object.assign({ env: "test", buy: 1 }, o)), auth));
  out.serverSixth = (await raw({ price: 800 })).error.message; store[R + "players/" + uid + "/wallet/fight"].xd -= 1; out.wrongPrice = (await raw({ price: 1 })).error.message;
  const a1 = await raw({ price: 100, rq: "samekey12345" }), a2 = await raw({ price: 100, rq: "samekey12345" }); out.doubleSend = [g0, a1.data.gems, a2.data.gems, W().gems, !!a2.data.dup];
  // v2099: paid refreshes
  await gems(300); await P.evaluate(() => { ASN.list = null; }); Object.assign(store[R + "players/" + uid + "/wallet/fight"], { ld: Math.floor(Date.now() / 86400000), lf: 5 }); await P.evaluate(() => arenaToList()); await sleep(1500); const lbl = () => P.evaluate(() => document.getElementById("arenaRefreshBtn").textContent), grp = () => P.evaluate(() => JSON.stringify((ASN.list || []).map((x) => [x.o, x.pw]))), tap = () => P.evaluate(() => document.getElementById("arenaRefreshBtn").click());
  let g1 = await grp(); out.ref = [await lbl()]; await P.screenshot({ path: "/tmp/ref_price.png" }); await tap(); await sleep(400); out.refAsk = await P.evaluate(() => /free refreshes are used/.test(document.body.textContent)); await P.screenshot({ path: "/tmp/ref_ask.png" }); out.refNotYet = [W().gems, g1 === await grp()];
  await press("Refresh"); await sleep(1600); for (let i = 0; i < 11; i++) { const g2 = await grp(); out.ref.push([W().gems, g2 !== g1 ? "new" : "same", await lbl()]); g1 = g2; if (i < 10) { await tap(); await sleep(1300); } }
  out.refServer = [fight().rn, (await raw({ buy: "refresh" })).error.message]; Object.assign(store[R + "players/" + uid + "/wallet/fight"], { rd: 0 }); await gems(3); out.refPoor = (await raw({ buy: "refresh", price: 5 })).error.message;
  out.errors = errs.slice(0, 5); console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
