/* (7 Dec 2026, Harley: "What images does the web version try to load upon app start") node dev/perf/startup_images.js OUT.json [PAGE=index.html for LIVE]
   What images the web game asks for on start: every network request (with its type and size) from opening the page, through sign-in, until the
   world map has settled; plus how many pictures are embedded in the page itself (data: URLs) and get created at start. Headless phone 430x932 @3x. */
const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy";
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, process.env.PAGE || "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  /* count pictures created from data: URLs (embedded in the page) */
  await ctx.addInitScript(() => { window.__dataImgs = []; const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
    Object.defineProperty(HTMLImageElement.prototype, "src", { set(v) { try { if (typeof v === "string" && v.startsWith("data:image")) window.__dataImgs.push({ t: performance.now(), len: v.length, head: v.slice(0, 30), phase: window.__phase || "start" }); } catch (e) {} return d.set.call(this, v); }, get() { return d.get.call(this); }, configurable: true }); });
  const P = await ctx.newPage(), reqs = [], t0 = Date.now(); let phase = "1 page opening";
  P.on("requestfinished", async (rq) => { const u = rq.url(); if (u.startsWith("data:")) return; let size = 0; try { const r = await rq.response(); const body = await r.body(); size = body.length; } catch (e) {}
    reqs.push({ phase, type: rq.resourceType(), url: u.replace("https://mojojo82.github.io/kingdom-strategy/", ""), size, ms: Date.now() - t0 }); });
  P.on("requestfailed", (rq) => reqs.push({ phase, type: rq.resourceType(), url: rq.url().replace("https://mojojo82.github.io/kingdom-strategy/", ""), size: 0, failed: true, ms: Date.now() - t0 }));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/" + (process.env.PAGE === "index.html" ? "" : "test/"), { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 }); await P.waitForTimeout(3000);
  phase = "2 sign-up + first screen"; await P.evaluate(() => { window.__phase = "2 sign-up + first screen"; });
  await P.fill("#ksE", "si" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  phase = "3 world map opened"; await P.evaluate(() => { window.__phase = "3 world map opened"; document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(8000);
  const info = await P.evaluate(() => ({ build: KS_BUILD, screen: typeof appScreen !== "undefined" ? appScreen : "?", dataImgs: window.__dataImgs }));
  const out = { build: info.build, reqs, dataImgs: info.dataImgs };
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  await b.close();
})();
