/* v1995 daily gems repro + measurement (Harley 3 Dec: "make sure you get the daily gem claim too because thats the one i noticed alot. its more than
   just a delay, sometimes it seems bugged in the way it behaves"). Every server call is slowed by DELAY ms (default 1000). Headless 430x932, NOT a phone.
   A. three Daily Tasks claimed quickly (all done in the saved game): when do the gems show, does the wallet get all 3 x 40?
   B. a task claimed right after it was done (the progress isn't in the cloud save yet): do its gems arrive?
   C. the 500-gem activity chest claimed right after the tasks that reach 100 points: is it paid?
   D. the daily login gift (300): feedback time, and the button never flips back to Claim while the server works.
   GAME=path/to/old/index.html measures an older version (before).  node dev/tests/daily_gems_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), DELAY = +process.env.DELAY || 1000;
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const R = "envs/test/", CORE = require(path.join(ROOT, "functions/core.js"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [], calls = [], out = { delay: DELAY };
  let slow = false;
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { if (slow) { calls.push(fn + (d && d.list ? "x" + d.list.length : "")); await sleep(DELAY); } return call(fn, d, a); });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "daily" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  const uid = await P.evaluate(() => PLAYER_ID), wk = R + "players/" + uid + "/wallet/main", notify = async () => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); };
  out.build = await P.evaluate(() => KS_BUILD);
  store[wk] = Object.assign({}, store[wk] || {}, { gems: 1000 }); await notify();
  const wGems = () => (store[wk] || {}).gems || 0;
  /* tasks done in the saved game: login (5) + recon (5) + train/build/research/levelup/speedup (10 each) + monster/gather (10 each) = 80 points so far */
  await P.evaluate(async () => { const D = game.dailySync(); ["recon", "train", "build", "research", "levelup", "speedup"].forEach((id) => { D.p[id] = 1; }); D.p.monster = 3; D.p.gather = 200000; D.p.train = 300; persist(); await cloudSyncWait(6000); });
  await P.evaluate(() => { try { evWinOpen("daily"); } catch (e) {} }); await sleep(2500); calls.length = 0;
  /* poll in the page: on-screen gems over time while the trigger runs */
  const watch = async (name, trigger, want, ms) => { calls.length = 0; slow = true;
    const r = await P.evaluate(async ([t, want, ms]) => { const shown = () => typeof gemsShown === "function" ? gemsShown() : (game.state.gems || 0), g0 = shown(), t0 = performance.now(); new Function(t)(); let first = null, all = null, back = false;
      while (performance.now() - t0 < ms) { const g = shown(); if (first == null && g > g0) first = performance.now() - t0; if (all == null && g >= g0 + want) all = performance.now() - t0;
        if (document.querySelector('#evWin [data-galogin]') && window.__gaTapped && /Claim/.test(document.querySelector('#evWin [data-galogin]').textContent)) back = true;
        if (window.__fbNotify) window.__fbNotify(); await new Promise((res) => setTimeout(res, 15)); }
      return { g0, gemsShownAfter: first == null ? null : Math.round(first), allShownAfter: all == null ? null : Math.round(all), shownEnd: shown(), flippedBack: back }; }, [trigger, want, ms]);
    slow = false; await sleep(300); await notify(); r.calls = calls.slice(); out[name] = r; return r; };
  /* A. three quick claims */
  const w0 = wGems();
  const A = await watch("A_threeQuick", "['recon','train','build'].forEach(function (id, i) { setTimeout(function () { var b = document.querySelector('#evWin [data-evdt=\"' + id + '\"]'); if (b) b.click(); }, i * 250); });", 120, 9000);
  await sleep(1500); await notify(); A.walletAdded = wGems() - w0;
  ok(A.walletAdded === 120, "A: three quick task claims -> the server paid " + A.walletAdded + " of 120 gems (" + A.calls.join(",") + ")");
  ok(A.gemsShownAfter != null && A.gemsShownAfter < 300 && A.allShownAfter != null && A.allShownAfter < 800, "A: first 40 gems on screen after " + A.gemsShownAfter + " ms, all 120 after " + A.allShownAfter + " ms (taps at 0 / 250 / 500 ms)");
  /* B. a task claimed right after it was done (not in the cloud save yet) */
  const w1 = wGems();
  await P.evaluate(() => { const D = game.dailySync(); D.p.research = 1; D.p.levelup = 1; persist(); evWinRender(true); });
  const B = await watch("B_justDone", "var b = document.querySelector('#evWin [data-evdt=\"research\"]'); if (b) b.click();", 40, 9000);
  await sleep(1500); await notify(); B.walletAdded = wGems() - w1;
  ok(B.gemsShownAfter != null && B.gemsShownAfter < 300, "B: gems on screen after " + B.gemsShownAfter + " ms");
  ok(B.walletAdded === 40, "B: claimed right after doing it -> the server paid " + B.walletAdded + " of 40 (" + B.calls.join(",") + ")");
  /* C. the last tasks reach 100 points -> the 500 chest at once (Arena task: 3 server fight tickets today) */
  store[R + "players/" + uid + "/wallet/fight"] = Object.assign({}, store[R + "players/" + uid + "/wallet/fight"] || {}, { ad: CORE.arenaKeys(Date.now()).d, an: 3 });
  await P.evaluate(async () => { const D = game.dailySync(); D.p.arena = 3; D.p.chest = 3; D.p.tickets = 15; persist(); await cloudSyncWait(6000); evWinRender(true); });
  const w2 = wGems();
  const C = await watch("C_chest", "['levelup','speedup','monster','gather','login','arena','chest','tickets'].forEach(function (id) { var b = document.querySelector('#evWin [data-evdt=\"' + id + '\"]'); if (b) b.click(); }); setTimeout(function () { var c = document.querySelector('#evWin [data-evch=\"4\"]'); if (c) c.click(); }, 120);", 820, 12000);
  await sleep(2000); await notify(); C.walletAdded = wGems() - w2; C.points = await P.evaluate(() => game.dailyPoints());
  ok(C.walletAdded === 820, "C: 8 tasks + the 100-point chest -> the server paid " + C.walletAdded + " of 820 (points " + C.points + "; " + C.calls.join(",") + ")");
  ok(C.allShownAfter != null && C.allShownAfter < 400, "C: all 820 gems on screen after " + C.allShownAfter + " ms");
  /* D. the daily login gift */
  const w3 = wGems();
  const D = await watch("D_login", "window.__gaTapped = true; var b = document.querySelector('#evWin [data-galogin]'); if (b) b.click(); setTimeout(function () { evWinRender(true); }, 400);", 300, 5000);
  await sleep(800); await notify(); D.walletAdded = wGems() - w3;
  ok(D.walletAdded === 300, "D: login gift -> the server paid " + D.walletAdded + " of 300");
  ok(D.gemsShownAfter != null && D.gemsShownAfter < 300, "D: login gems on screen after " + D.gemsShownAfter + " ms");
  ok(!D.flippedBack, "D: the button never went back to Claim while the server worked");
  out.errors = errs.slice(0, 5); console.log(JSON.stringify(out, null, 1));
  console.log(fails ? fails + " FAILED" : "all daily gem checks passed"); await b.close(); process.exit(fails ? 1 : 0);
})();
