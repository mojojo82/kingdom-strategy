/* v1931: first-load memory - loads the TEST game headless (430x932 @3x), enters it, and prints Chromium memory-infra totals for the page (images decoded, image cache, strings...) plus the pictures loaded at startup. SRC=other.html to compare an older copy. Headless Chromium, not a phone. node dev/tests/load_memory.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), { execSync } = require("child_process");
const { chromium } = require("playwright");
let G = fs.readFileSync(process.env.SRC || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
function rendererMem() { try { const out = execSync("for p in $(pgrep -f 'type=renderer'); do grep -E 'VmHWM|VmRSS' /proc/$p/status | tr '\\n' ' '; echo; done").toString().trim().split("\n"); return out; } catch (e) { return ["?"]; } }
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--enable-precise-memory-info"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.addInitScript(() => { window.__imgs = []; const D = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src"); Object.defineProperty(HTMLImageElement.prototype, "src", { set(v) { try { window.__imgs.push({ el: this, len: String(v).length, t: performance.now(), data: String(v).slice(0, 5) === "data:" }); } catch (e) {} D.set.call(this, v); }, get() { return D.get.call(this); } }); });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); const errs = []; P.on("pageerror", (e) => errs.push(e.message));
  const t0 = Date.now(); await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  const tAuth = Date.now() - t0;
  const m1 = await P.evaluate(() => ({ heap: Math.round(performance.memory.usedJSHeapSize / 1e6), imgs: __imgs.length }));
  console.log("sign-in screen after", tAuth, "ms; js heap MB", m1.heap, "images so far", m1.imgs, rendererMem());
  await P.fill("#ksE", "lm" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Mem"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  const m2 = await P.evaluate(() => { let px = 0, dataPx = 0, n = 0, big = []; __imgs.forEach((o) => { const im = o.el; if (im.naturalWidth) { const p = im.naturalWidth * im.naturalHeight * 4; px += p; if (o.data) dataPx += p; n++; if (p > 1e6) big.push([p, (im.naturalWidth + "x" + im.naturalHeight), o.data ? String(im.src).slice(0, 140) : String(im.src).split("/").pop().slice(0, 60)]); } });
    return { heap: Math.round(performance.memory.usedJSHeapSize / 1e6), imgsSet: __imgs.length, decoded: n, decodedMB: Math.round(px / 1e6), embeddedDecodedMB: Math.round(dataPx / 1e6), big: big.sort((a, b) => b[0] - a[0]), canvases: [...document.querySelectorAll("canvas")].map((c) => c.width * c.height * 4).reduce((a, x) => a + x, 0) / 1e6 | 0, screen: document.body.getAttribute("data-screen") }; });
  
  const cdp = await ctx.newCDPSession(P); const chunks = [];
  cdp.on("Tracing.dataCollected", (e) => chunks.push(...e.value));
  await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["disabled-by-default-memory-infra"], memoryDumpConfig: { triggers: [] } } });
  await cdp.send("Tracing.requestMemoryDump", { deterministic: true, levelOfDetail: "detailed" });
  const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r)); await cdp.send("Tracing.end"); await done;
  const dumps = chunks.filter((e) => e.ph === "v" && e.args && e.args.dumps);
  dumps.forEach((d) => { const ad = d.args.dumps.allocators || {}; const top = {}; Object.keys(ad).forEach((k) => { if (k.split("/").length === 1) { const sz = ad[k].attrs && ad[k].attrs.size ? parseInt(ad[k].attrs.size.value, 16) : 0; top[k] = Math.round(sz / 1e6); } }); const tot = Object.values(top).reduce((a, x) => a + x, 0); if (tot > 50) console.log("pid", d.pid, "total", tot, "MB", JSON.stringify(Object.entries(top).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1])));
    const sub = {}; Object.keys(ad).forEach((k) => { const p = k.split("/"); if (p.length === 2 && /^(partition_alloc|malloc|v8|blink_gc|skia|cc|gpu|discardable|web_cache|font_caches|blink_objects)/.test(k)) { const sz = ad[k].attrs && ad[k].attrs.size ? parseInt(ad[k].attrs.size.value, 16) : 0; if (sz > 5e6) sub[k] = Math.round(sz / 1e6); } }); if (tot > 50) console.log("   detail", JSON.stringify(Object.entries(sub).sort((a, b) => b[1] - a[1]).slice(0, 25))); });
const Gs = G; m2.big.forEach((x) => { let name = x[2]; if (name.startsWith("data:")) { const k = Gs.indexOf(name.slice(name.indexOf(",") + 1, name.indexOf(",") + 80)); name = "EMBEDDED near: " + Gs.slice(Math.max(0, k - 160), k).replace(/\s+/g, " ").slice(-110); } console.log((x[0] / 1e6).toFixed(1) + " MB", x[1], name); }); delete m2.big; console.log(JSON.stringify(m2), rendererMem());
  const roster = await P.evaluate(() => ({ roster: game.state.conquestRoster, owned: Object.keys(game.state.heroes).filter((k) => game.state.heroes[k].owned), lvl: game.state.idle && game.state.idle.level })); console.log(JSON.stringify(roster));
  console.log("errors", errs.slice(0, 5)); await b.close();
})();
