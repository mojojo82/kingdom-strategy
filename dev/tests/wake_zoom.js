/* v1947 (Harley: "The level where bases become icons turn the water wake off"): ships (the stress tool's 60 boats) with their wake at zoom 0.45,
   none at the castle-icon zoom 0.33 (past RES_HIDE_PX). Shots + 3D-layer frame cost. Headless (430x932 @3x), not a phone.  node dev/tests/wake_zoom.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "wz" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); stressSend(60); });
  for (const z of [0.45, 0.33]) {
    await P.evaluate((z) => { setMapZoom(z); centerMapOnHome(); renderVisibleTiles(); }, z); await P.waitForTimeout(4000);
    const r = await P.evaluate(async () => { const t = []; await new Promise((done) => { let i = 0, last = performance.now(); const st = (n) => { if (i) t.push(n - last); last = n; if (i++ > 60) return done(); requestAnimationFrame(st); }; requestAnimationFrame(st); });
      return { px: +tilePxZ().toFixed(1), icons: mapResHidden(), wakeQuads: (typeof marchWater !== "undefined" && marchWater.n) || 0, frameMs: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1) }; });
    console.log("zoom", z, JSON.stringify(r)); await P.screenshot({ path: path.join(OUT, "wake_z" + z + ".png") });
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
