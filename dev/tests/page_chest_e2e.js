// v2081: daily page chests (Event Shop + Boss Rush) in the real TEST game - headless, fake Firebase + local functions. NOT a phone.
// node dev/tests/page_chest_e2e.js   (SHOTS=dir -> screenshots at 2x)
const fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const C = require(path.join(ROOT, "functions/core.js")), R = C.envRoot("test");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), GAME = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store), SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(__dirname, "siteroute.js"))(GAME));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/"); await P.waitForSelector("#ksAuth .box");
  await P.fill("#ksE", "pchest@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 15000 }); await P.fill("#ksN", "pchest"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  const uid = await P.evaluate(() => KS_BACKEND.uid), wallet = () => (store[R + "players/" + uid + "/wallet/main"] || {}).gems || 0, out = {};
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (n) => { if (SHOTS) await P.screenshot({ path: path.join(SHOTS, n), clip: { x: 0, y: 0, width: 430, height: 420 } }); };
  // Event Shop: chest ready, tab + dock dots
  await P.evaluate(() => evWinOpen("shop")); await P.waitForTimeout(1200);
  out.shopReady = await P.evaluate(() => { var c = document.querySelector('#evWin [data-pchest="shopchest"]'), tab = document.querySelector('#evWin [data-evt="shop"] .dot'); return { cls: c && c.className, txt: c && c.textContent, tabDot: !!tab, img: c && c.querySelector("img").getAttribute("src") }; });
  assert.ok(/ready/.test(out.shopReady.cls) && /100/.test(out.shopReady.txt) && out.shopReady.tabDot && /chest_act_2/.test(out.shopReady.img), JSON.stringify(out.shopReady));
  await shot("shop_ready.png");
  const w0 = wallet();
  await P.evaluate(() => document.querySelector('#evWin [data-pchest="shopchest"]').click()); await P.waitForTimeout(150);
  out.shopTapped = await P.evaluate(() => { var c = document.querySelector('#evWin [data-pchest="shopchest"]'); return { cls: c.className, txt: c.textContent, toast: (document.getElementById("miniToast") || {}).textContent }; });
  assert.ok(/got/.test(out.shopTapped.cls), "opens on the tap " + JSON.stringify(out.shopTapped));
  await P.waitForTimeout(2500);
  out.shopGems = wallet() - w0; assert.strictEqual(out.shopGems, 100, "server paid 100");
  out.shopAfter = await P.evaluate(() => { var c = document.querySelector('#evWin [data-pchest="shopchest"]'), tab = document.querySelector('#evWin [data-evt="shop"] .dot'); return { cls: c.className, txt: c.textContent, img: c.querySelector("img").getAttribute("src"), tabDot: !!tab, gems: game.state.gems }; });
  assert.ok(/got/.test(out.shopAfter.cls) && /chest_open_2/.test(out.shopAfter.img) && !out.shopAfter.tabDot && /\d+h \d+m|\d+m \d+s/.test(out.shopAfter.txt), JSON.stringify(out.shopAfter));
  assert.strictEqual(out.shopAfter.gems, wallet(), "game shows the wallet");
  await shot("shop_claimed.png");
  // second tap the same day: nothing
  await P.evaluate(() => document.querySelector('#evWin [data-pchest="shopchest"]').click()); await P.waitForTimeout(2500);
  out.secondTap = wallet() - w0; assert.strictEqual(out.secondTap, 100, "once a day");
  out.secondToast = await P.evaluate(() => (document.getElementById("miniToast") || {}).textContent);
  // even a forged call pays nothing more
  out.forged = await P.evaluate(() => KS_BACKEND.call("claimGemAct", { act: "shopchest" }).then((r) => r.added, (e) => "err " + e.message)); assert.strictEqual(out.forged, 0);
  // Boss Rush (open Tue-Thu UTC): its own chest
  out.brOpen = await P.evaluate(() => game.evBRKey() != null);
  if (out.brOpen) {
    await P.evaluate(() => { EVW.tab = "br"; evWinRender(true); }); await P.waitForTimeout(800);
    out.brReady = await P.evaluate(() => { var c = document.querySelector('#evWin [data-pchest="bosschest"]'), tab = document.querySelector('#evWin [data-evt="br"] .dot'); return { cls: c && c.className, tabDot: !!tab }; });
    assert.ok(/ready/.test(out.brReady.cls) && out.brReady.tabDot, JSON.stringify(out.brReady));
    await shot("boss_ready.png");
    const w1 = wallet(); await P.evaluate(() => document.querySelector('#evWin [data-pchest="bosschest"]').click()); await P.waitForTimeout(2500);
    out.brGems = wallet() - w1; assert.strictEqual(out.brGems, 100);
    await shot("boss_claimed.png");
  }
  out.ledger = Object.keys(store).filter((k) => k.indexOf("players/" + uid + "/ledger/") >= 0).map((k) => store[k].delta + " " + store[k].reason).filter((x) => /chest/.test(x));
  out.errors = errs; console.log(JSON.stringify(out, null, 1));
  assert.deepStrictEqual(errs, []); console.log("page chest test passed"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
