/* Map perf ideas item 4 (dev/perf/MAP_PERF_IDEAS.md): what the whitecaps' forced re-measure costs. Headless (NOT a phone).
   Still World map, 2 x 8 s with the game's wcPlace as it is, then wcPlace rebuilt from its own source with the restart line swapped
   ("animation none + read offsetWidth" -> switch between two identical keyframes wcapRun / wcapRun2), 2 x 8 s again.
   Prints layouts / style recalcs per second, their ms per second, and the time per whitecap restart.  node dev/perf/whitecap_restart_cost.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/wcap";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const WC = G.match(/function wcPlace\(el, first\) \{[\s\S]*?\n\}/)[0];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "wcap" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "WcapTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(0.75); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(5000);
  const cdp = await ctx.newCDPSession(P); await cdp.send("Performance.enable");
  await P.evaluate(() => { window.__wp = { n: 0, ms: 0 }; const f = wcPlace; window.wcPlace = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { __wp.n++; __wp.ms += performance.now() - t; } }; });
  const met = async () => { const m = (await cdp.send("Performance.getMetrics")).metrics, o = {}; m.forEach((x) => o[x.name] = x.value); return o; };
  const win = async (label) => {
    await P.evaluate(() => { __wp.n = 0; __wp.ms = 0; }); const a = await met(); await P.waitForTimeout(8000); const z = await met(), w = await P.evaluate(() => __wp), s = 8, d = (k) => +(((z[k] - a[k]) / s) * 1000).toFixed(1);
    return { label, layoutsPerSec: +((z.LayoutCount - a.LayoutCount) / s).toFixed(1), stylesPerSec: +((z.RecalcStyleCount - a.RecalcStyleCount) / s).toFixed(1), layoutMsPerSec: d("LayoutDuration"), styleMsPerSec: d("RecalcStyleDuration"), scriptMsPerSec: d("ScriptDuration"), restartsPerSec: +(w.n / s).toFixed(1), msPerRestart: +(w.ms / Math.max(1, w.n)).toFixed(3) };
  };
  const rows = [];
  for (let i = 0; i < 3; i++) rows.push(await win("now"));
  await P.screenshot({ path: path.join(OUT, "whitecaps_now.png") });
  await P.evaluate((src) => {
    const st = document.createElement("style"); st.textContent = "@keyframes wcapRun2 { from { transform:translateX(0); } to { transform:translateX(-100%); } }"; document.head.appendChild(st);
    const fixed = src.replace('im.style.animation = "none"; void im.offsetWidth; im.style.animation = "wcapRun "', 'im._alt = !im._alt; im.style.animation = (im._alt ? "wcapRun2 " : "wcapRun ")');
    if (fixed === src) throw new Error("patch did not apply");
    const f = (0, eval)("(" + fixed + ")"); window.wcPlace = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { __wp.n++; __wp.ms += performance.now() - t; } };
  }, WC);
  await P.waitForTimeout(2000);
  for (let i = 0; i < 3; i++) rows.push(await win("fixed"));
  await P.screenshot({ path: path.join(OUT, "whitecaps_fixed.png") });
  rows.forEach((r) => console.log(JSON.stringify(r))); console.log("errors", errs.length ? errs.slice(0, 3) : "none"); await b.close();
})();
