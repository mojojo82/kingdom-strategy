/* v2060: the crash note's new "alloc" line (canvases made / alive / waiting to be freed, WebGL, pictures, blob pictures, pinches) after pinching out. Headless (NOT a phone). */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ps" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "PinchStill"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner").forEach((e) => e.remove()); setScreen("world"); setMapZoom(1); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(2500);
  const touch = (type, d) => P.evaluate(([type, d]) => { const vp = document.getElementById("mapviewport"), r = vp.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const t = (id, x) => new Touch({ identifier: id, target: vp, clientX: x, clientY: cy }), list = type === "touchend" ? [] : [t(1, cx - d / 2), t(2, cx + d / 2)];
    vp.dispatchEvent(new TouchEvent(type, { touches: list, targetTouches: list, changedTouches: list.length ? list : [t(1, cx - d / 2), t(2, cx + d / 2)], bubbles: true, cancelable: true })); }, [type, d]);
  const out = {};
  await P.evaluate(() => { setMapZoom(2.44); centerMapOnHome(); renderVisibleTiles(); }); await P.waitForTimeout(2000);
  for (let k = 0; k < 3; k++) { await touch("touchstart", 300); for (const f of [0.9, 0.8, 0.7, 0.6, 0.5]) { await touch("touchmove", 300 * f); await P.waitForTimeout(60); } await touch("touchend", 0); await P.waitForTimeout(1500); }
  out.note = await P.evaluate(() => { window.ksCrumb(""); const c = JSON.parse(localStorage.getItem("kingdom_prototype_crumb_v1") || "{}"); return { alloc: c.alloc, pageImgs: c.pageImgs, zoom: c.zoom, v: c.v }; });
  out.imgsOk = await P.evaluate(() => { const im = new Image(); return im instanceof Image && im instanceof HTMLImageElement; });
  out.build = await P.evaluate(() => KS_BUILD);
  const ok = /pinches 3/.test(out.note.alloc || "") && /canvases made [1-9]/.test(out.note.alloc || "") && out.imgsOk && out.note.zoom < 1;
  console.log(JSON.stringify(out, null, 1)); console.log(ok ? "PASS" : "FAIL", "errors", errs.length ? errs.slice(0, 4) : "none"); await b.close(); process.exit(ok && !errs.length ? 0 : 1);
})();
