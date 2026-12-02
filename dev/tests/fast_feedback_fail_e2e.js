/* v1994: the "shown at once" changes when the server says no, or its answer is lost. Headless 430x932, NOT a phone.
   1. Hero Shop: the server has fewer gems than the screen -> refused -> gems and stock back, "not bought".
   2. Hero Shop: the answer is lost after the server bought -> the game resends the same request id -> charged ONCE, shards once.
   3. Mail: the mail is gone on the server -> the row goes back to Claim.
   4. Alliance donation: no chances left on the server -> coins, bar and food back.
   node dev/tests/fast_feedback_fail_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const C = require(path.join(ROOT, "functions/core.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = []; let loseNext = null;
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(300); const r = await call(fn, d, a); if (loseNext === fn) { loseNext = null; return JSON.stringify({ error: { code: "unavailable", message: "network error (answer lost)" } }); } return r; });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "fail" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  const uid = await P.evaluate(() => PLAYER_ID), wk = R + "players/" + uid + "/wallet/main", notify = async () => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(400); };
  store[wk] = Object.assign({}, store[wk] || {}, { gems: 1000 }); await notify();
  /* 1. refused */
  await P.evaluate(() => evWinOpen("hs")); await sleep(500);
  store[wk].gems = 10; /* the screen still shows 1,000 */
  const s1 = await P.evaluate(async () => { hsBuy("uepic"); const shown = /Bought/.test(EVW.note), pend = hsPendGems(); await new Promise((r) => setTimeout(r, 1500)); return { shown, pend, after: EVW.note, left: hsBought("uepic"), pend2: hsPendGems() }; });
  ok(s1.shown && s1.pend === 40, "Bought shown at once, 40 gems reserved");
  ok(/not bought/.test(s1.after) && s1.left === 0 && s1.pend2 === 0, "refused: \"" + s1.after.replace(/<[^>]+>/g, "") + "\" - gems and stock back");
  /* 2. lost answer -> resend, charged once */
  store[wk].gems = 1000; await notify(); loseNext = "buyHeroShop";
  const before = (await P.evaluate(() => (game.state.items || {}).ufrag_epic || 0));
  await P.evaluate(() => hsBuy("uepic")); await sleep(3500); await notify();
  const led = Object.keys(store).filter((k) => k.indexOf("players/" + uid + "/ledger/") >= 0 && store[k].reason === "hero_shop" && store[k].item === "gems");
  const after = await P.evaluate(() => (game.state.items || {}).ufrag_epic || 0);
  ok(store[wk].gems === 960 && led.length === 1, "answer lost, resent with the same request id: charged once (" + store[wk].gems + " gems left, " + led.length + " charge)");
  ok(after - before === 1, "one Universal Epic Fragment arrived (" + (after - before) + ")");
  await P.evaluate(() => { try { evWinClose(); } catch (e) {} });
  /* 3. mail gone on the server */
  store[R + "players/" + uid + "/mail/mx"] = C.makeMail("Gift", "test", { gems: 5 }, "system", Date.now(), "system"); await notify();
  await P.evaluate(() => { document.getElementById("mapMailBtn").click(); }); await sleep(600); await P.evaluate(() => { KSM.tab = "system"; ksMailRender(); });
  delete store[R + "players/" + uid + "/mail/mx"];
  const s3 = await P.evaluate(async () => { ksMailClaim("mx"); const shown = KSM.list.some((m) => m.id === "mx" && m.claimedAt); await new Promise((r) => setTimeout(r, 1200)); return { shown, after: KSM.list.some((m) => m.id === "mx" && m.claimedAt) }; });
  ok(s3.shown && !s3.after, "mail: Claimed at once, back to Claim when the server says it's gone");
  await P.evaluate(() => { document.body.classList.remove("mail-open"); });
  /* 4. donation with no chances on the server */
  await P.evaluate(() => createAlliance("Fail", "FAL")); for (let i = 0; i < 20 && !(await P.evaluate(() => !!(ALLY.my && ALLY.my.aid))); i++) await notify();
  await P.evaluate(() => { game.state.resources.food = 10000; atOpen("g"); }); await sleep(600);
  store[wk].ad = { n: 0, t: Date.now() };
  const s4 = await P.evaluate(async () => { const f0 = game.state.resources.food, c0 = atCoins(); document.querySelector('#atWin [data-at="don"][data-t="tools1"]').click();
    const mid = { food: game.state.resources.food, coins: atCoins(), bar: (atDocNow().pr || {}).tools1 || 0 }; await new Promise((r) => setTimeout(r, 1500));
    return { f0, c0, mid, food: game.state.resources.food, coins: atCoins(), bar: (atDocNow().pr || {}).tools1 || 0, note: ATW.note }; });
  ok(s4.mid.food === s4.f0 - 500 && s4.mid.coins === s4.c0 + 30 && s4.mid.bar === 1, "donation shown at once (food -500, coins +30, bar 1)");
  ok(s4.food === s4.f0 && s4.coins === s4.c0 && s4.bar === 0 && /not donated/.test(s4.note), "refused (no chances): food, coins and bar back - \"" + s4.note.replace(/<[^>]+>/g, "") + "\"");
  ok(!errs.length, "no page errors " + JSON.stringify(errs.slice(0, 3)));
  console.log(fails ? fails + " FAILED" : "all failure-path checks passed"); await b.close(); process.exit(fails ? 1 : 0);
})();
