// v2086 regression test (Harley 11 Dec, BlueStacks 1080x2400 = 720 px wide): the City rig stopped at 520 px, stuck to the left, black beside it.
// Checks the rig scene spans the screen and the tower is centred at 720 and 540 px wide, and phones (411) are unchanged. Headless only, NOT a phone.
// node dev/tests/city_rig_wide.js
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), assert = require("assert");
(async () => { const { chromium } = require(process.env.PW_PATH || "playwright");
  const GAME = fs.readFileSync(process.env.GAMEFILE || path.join(ROOT, "test/index.html"), "utf8"), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
  const b = await chromium.launch(Object.assign({ args: ["--no-sandbox"] }, process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}));
  const errs = [];
  async function run(W, H, dpr) {
    const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android" }; }); /* inside the phone app */
    await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
    await ctx.exposeFunction("__fbcall", call);
    await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(GAME));
    await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
    await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(W + ": " + e.message));
    await P.goto("https://mojojo82.github.io/kingdom-strategy/test/"); await P.waitForSelector("#ksAuth .box");
    await P.fill("#ksE", "rig" + W + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
    await P.waitForSelector("#ksN", { timeout: 15000 }); await P.fill("#ksN", "rig" + W); await P.click("#ksGo"); await P.waitForTimeout(6000);
    await P.evaluate(() => { var b = [].slice.call(document.querySelectorAll("#bottomNav .bn, #bottomNav [data-screen]")).find((x) => /city/i.test(x.textContent + (x.getAttribute("data-screen") || ""))); b.click(); });
    await P.waitForTimeout(2500);
    const r = await P.evaluate(() => { const box = (s) => { const q = document.querySelector(s).getBoundingClientRect(); return { l: q.left, w: q.width }; };
      return { iw: innerWidth, scene: box("#rigView .rig-scene"), wrap: box("#rigView .rig-wrap") }; });
    console.log(W + "x" + H, JSON.stringify(r)); await ctx.close(); return r;
  }
  for (const [W, H, d] of [[411, 914, 2.625], [540, 1200, 2], [720, 1600, 1.5]]) {
    const r = await run(W, H, d);
    assert.ok(Math.abs(r.scene.l) < 1 && Math.abs(r.scene.w - r.iw) < 1, W + ": rig scene spans the screen");
    assert.ok(Math.abs(r.wrap.l + r.wrap.w / 2 - r.iw / 2) < 1.5, W + ": tower centred");
    if (W === 411) assert.ok(Math.abs(r.wrap.w - 378) < 1.5, "phone: tower size unchanged (92% of 411)");
    if (W === 720) assert.ok(Math.abs(r.wrap.w - 640) < 1, "720: tower capped at 640");
  }
  assert.deepStrictEqual(errs, []); console.log("city rig wide test passed"); await b.close(); })().catch((e) => { console.error(e); process.exit(1); });
