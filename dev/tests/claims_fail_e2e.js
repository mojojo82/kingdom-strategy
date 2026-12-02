/* v1995: claims shown on the tap when the server says no. Headless 430x932, NOT a phone.
   1. top-up ladder: the server has fewer points -> Claimed and +200 at once, then back to Claim, gems back, "Not claimed".
   2. Arena rank reward: no score on the server -> Claimed at once, then back, "Not claimed".
   3. siege milestone: not reached on the server -> back.
   4. activity gems: the server's daily cap is already full -> +20 at once, then quietly back; wallet unchanged.
   node dev/tests/claims_fail_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const C = require(path.join(ROOT, "functions/core.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(400); return call(fn, d, a); });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  const shop = C.normalizeShop({ topups: [{ name: "Top", period: "lifetime", tiers: [{ points: 100, items: { gems: 200 } }] }] }, []); store[R + "config/shop"] = shop;
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "cfail" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  const uid = await P.evaluate(() => PLAYER_ID), wk = R + "players/" + uid + "/wallet/main", W = () => store[wk] || {}, notify = async () => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); };
  store[wk] = Object.assign({}, W(), { gems: 5000, topup: { life: 500, l: { top: { k: "life", n: 500, c: [] } } } }); await notify();
  await P.evaluate((s) => { KSS.shop = Object.assign({}, KSS.shop || {}, { topups: s.topups }); evWinOpen("daily"); }, shop); await sleep(800);
  /* 1. top-up: the screen thinks 500 points, the server has 50 */
  store[wk].topup = { life: 50, l: { top: { k: "life", n: 50, c: [] } } };
  const g0 = W().gems;
  const s1 = await P.evaluate(async () => { const g0 = gemsShown(); ksTopClaim("top", 0); const mid = { g: gemsShown() - g0, got: ((((KSW.topup || {}).l || {}).top || {}).c || []).indexOf(0) >= 0 };
    await new Promise((r) => setTimeout(r, 1500)); return { mid, g: gemsShown() - g0, got: ((((KSW.topup || {}).l || {}).top || {}).c || []).indexOf(0) >= 0, note: (document.getElementById("ksShopNote") || {}).textContent || "" }; });
  ok(s1.mid.g === 200 && s1.mid.got, "top-up: Claimed and +200 on the tap");
  ok(s1.g === 0 && !s1.got && W().gems === g0, "top-up refused: back to Claim, gems back (" + s1.g + "), wallet unchanged");
  /* 2. Arena rank: no score on the server */
  const akey = C.arenaKeys(Date.now()).d - 1;
  const s2 = await P.evaluate(async (k) => { const was = EVA.prev.d; const btn = document.createElement("button"); btn.setAttribute("data-earank", "d"); btn.setAttribute("data-eakey", String(k)); document.getElementById("evWin").appendChild(btn); btn.click();
    const mid = { claimed: !!(EVA.prev.d || {}).claimed, note: EVW.note }; await new Promise((r) => setTimeout(r, 1500)); return { mid, claimed: !!(EVA.prev.d || {}).claimed, same: EVA.prev.d === was, note: EVW.note }; }, akey);
  ok(s2.mid.claimed && /Claimed/.test(s2.mid.note), "Arena rank: Claimed on the tap");
  ok(!s2.claimed && /Not claimed/.test(s2.note), "Arena rank refused: back - \"" + s2.note.replace(/<[^>]+>/g, "") + "\"");
  /* 3. siege milestone: not reached on the server (the screen was told it was) */
  const s3 = await P.evaluate(async () => { KSW.sgLife = 1e12; const btn = document.createElement("button"); btn.setAttribute("data-sgms", "0"); document.getElementById("evWin").appendChild(btn); btn.click();
    const mid = (KSW.sgMs || []).length; await new Promise((r) => setTimeout(r, 1500)); return { mid, after: (KSW.sgMs || []).length, note: EVW.note }; });
  ok(s3.mid === 1 && s3.after === 0 && /Not claimed/.test(s3.note), "siege milestone refused: claimed on the tap, then back - \"" + s3.note.replace(/<[^>]+>/g, "") + "\"");
  /* 4. activity gems: the server's monster cap is already full today */
  const d = Math.floor(Date.now() / 86400000); store[wk].ga = { d, c: { monster: 20 } }; const g4 = W().gems;
  const s4 = await P.evaluate(async () => { game.state.gaC = { d: Math.floor(Date.now() / 86400000), c: {} }; const g0 = gemsShown(); gemAct("monster"); const mid = gemsShown() - g0;
    await new Promise((r) => setTimeout(r, 1500)); return { mid, after: gemsShown() - g0 }; });
  ok(s4.mid === 20 && s4.after === 0 && W().gems === g4, "activity gems over the server's cap: +20 at once, then quietly back (" + s4.after + "), wallet unchanged");
  ok(!errs.length, "no page errors " + JSON.stringify(errs.slice(0, 3)));
  console.log(fails ? fails + " FAILED" : "all claim failure-path checks passed"); await b.close(); process.exit(fails ? 1 : 0);
})();
