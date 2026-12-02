/* v1996: batch 3's "shown on the tap" when the server says no or its answer is lost. Headless 430x932, NOT a phone.
   1. Overlord Gear: 3 quick upgrades, the server only has Arcsteel for the first -> the 2nd and 3rd are taken back, "not upgraded (2 steps)".
   2. Overlord Gear: the answer is lost after the server upgraded -> resent with the same step -> charged ONCE.
   3. Put out the fire: the server says the base isn't burning -> the fire and the gems come back.
   4. Set Sail: the server has no ship ready -> the ship leaves its slot again, "Not sent".
   node dev/tests/actions_fail_e2e.js */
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
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(300); const r = await call(fn, d, a); if (process.env.DBG && /gear/.test(fn)) console.log("CALL", fn, String(d).slice(0, 120), String(r).slice(0, 160)); if (loseNext === fn && !(d && d.warm)) { loseNext = null; return JSON.stringify({ error: { code: "unavailable", message: "network error (answer lost)" } }); } return r; });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "afail" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  const uid = await P.evaluate(() => PLAYER_ID), wk = R + "players/" + uid + "/wallet/main", W = () => store[wk] || {}, notify = async () => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); };
  await P.evaluate(() => { game.state.buildings.townhall.level = 22; persist(); return cloudSyncWait(6000); });
  store[wk] = Object.assign({}, W(), { gems: 5000, arcsteel: 200000 }); await notify();
  /* 1. the screen shows 200,000 Arcsteel, the server has 3,000 */
  await P.evaluate(() => openGovGear("troop")); await sleep(500); store[wk].arcsteel = 3000;
  const s1 = await P.evaluate(async () => { for (let i = 0; i < 3; i++) { document.getElementById("ggUp").click(); await new Promise((r) => setTimeout(r, 60)); } const mid = govGearStepOf("troop");
    await new Promise((r) => setTimeout(r, 2500)); return { mid, after: govGearStepOf("troop"), msg: GG.msg, q: GG.q.length }; });
  await notify();
  ok(s1.mid === 2, "3 upgrades shown at once (step " + s1.mid + ")");
  ok(s1.after === 0 && (W().govGear || {}).troop === 0 && W().arcsteel === 1500 && /not upgraded \(2 steps\)/.test(s1.msg) && s1.q === 0, "server had Arcsteel for one: back to step " + s1.after + ", \"" + s1.msg + "\", Arcsteel left " + W().arcsteel);
  /* 2. lost answer */
  store[wk].arcsteel = 100000; await notify(); loseNext = "gearUpgrade";
  const s2 = await P.evaluate(async () => { document.getElementById("ggUp").click(); await new Promise((r) => setTimeout(r, 3500)); return { step: govGearStepOf("troop"), q: GG.q.length }; });
  await notify(); const led = Object.keys(store).filter((k) => k.indexOf("players/" + uid + "/ledger/") >= 0 && store[k].item === "arcsteel" && store[k].reason === "gear_troop").length;
  ok(s2.step === 1 && (W().govGear || {}).troop === 1 && W().arcsteel === 100000 - 2500 && led === 2, "answer lost, resent with the same step: charged once (step 1, " + W().arcsteel + " Arcsteel, " + led + " gear charges in all)");
  await P.evaluate(() => closeGovGear());
  /* 3. fire: shown out, the server says it isn't burning */
  const home = await P.evaluate(() => game.state.homeTileId); const g3 = W().gems;
  const s3 = await P.evaluate(async (h) => { cityHp[h] = { hp: 6000, hpT: Date.now(), burnLeft: 600000 }; const g0 = gemsShown(); extinguishMyBase(); const mid = { burning: baseHpNow(h).burning, g: gemsShown() - g0 };
    await new Promise((r) => setTimeout(r, 1500)); return { mid, burning: baseHpNow(h).burning, g: gemsShown() - g0 }; }, home);
  ok(!s3.mid.burning && s3.mid.g === -100, "fire out and -100 gems on the tap");
  ok(s3.burning && s3.g === 0 && W().gems === g3, "server refused (not burning there): the fire and the gems come back");
  /* 4. Set Sail: the screen has a ship ready, the server doesn't */
  await P.evaluate(() => { tradeOpen(); TRD.tab = "mine"; }); await sleep(800);
  await P.evaluate(() => { KSW.trade = Object.assign({}, tradeSt(), { roll: { r: "c", c: [{ i: "essence", n: 10 }] } }); tradeRender(); });
  if (store[wk].trade) store[wk].trade.roll = null;
  const s4 = await P.evaluate(async () => { const n0 = tradeLive(Date.now()).filter((x) => x.o === PLAYER_ID).length; const btn = document.createElement("button"); btn.setAttribute("data-tr", "send"); document.getElementById("trWin").appendChild(btn); btn.click();
    const mid = tradeLive(Date.now()).filter((x) => x.o === PLAYER_ID).length - n0; await new Promise((r) => setTimeout(r, 1500)); return { mid, after: tradeLive(Date.now()).filter((x) => x.o === PLAYER_ID).length - n0, note: TRD.note, roll: !!tradeSt().roll }; });
  ok(s4.mid === 1 && s4.after === 0 && /Not sent/.test(s4.note), "Set Sail refused: the ship sailed on the tap, then left its slot - \"" + s4.note + "\"");
  ok(!errs.length, "no page errors " + JSON.stringify(errs.slice(0, 3)));
  console.log(fails ? fails + " FAILED" : "all batch-3 failure-path checks passed"); await b.close(); process.exit(fails ? 1 : 0);
})();
