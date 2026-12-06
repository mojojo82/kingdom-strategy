/* v2071: the 16 outer trade forts use the new Sea Fort (600 px picture, lazy file), the inner Sky-Bastion keeps its guns. Headless, NOT a phone.
   PW_PATH=playwright CHROME_PATH=... node dev/tests/seafort_v2071.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), OUT = process.argv[2] || "/tmp";
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  const asked = []; await ctx.route(/mojojo82\.github\.io/, (r) => { if (/decor-(seafort|skybastion)/.test(r.request().url())) asked.push({ f: r.request().url().split("/").pop(), t: Date.now() }); return require(path.join(ROOT, "dev/tests/siteroute.js"))(G)(r); });
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); const errs = []; P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  const splashList = await P.evaluate(() => (window.KS_ASSETS || []).filter((a) => /seafort|skybastion/.test(a)));
  await P.fill("#ksE", "sv" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(12000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(4000);
  const forts = await P.evaluate(() => { fortSeaSpot(); return FORT_SEAS.map((f) => ({ k: f.k, s: f.s, x: f.x, y: f.y, guns: !!(DECOR_SPRITES[f.s] && DECOR_SPRITES[f.s].guns) })); });
  const trade = forts.filter((f) => /^tradefort/.test(f.k));
  const res = { build: await P.evaluate(() => KS_BUILD), splashList, trade: trade.length, sea: trade.filter((f) => f.s === "seafort").length, land: trade.filter((f) => f.s === "seafort_land").length, other: trade.filter((f) => !/^seafort/.test(f.s)).map((f) => f.k + ":" + f.s), inner: forts.filter((f) => !/^tradefort/.test(f.k)) };
  /* go to trade fort 0 and check its picture */
  const F = trade[0];
  await P.evaluate((F) => { setMapZoom(1); setTimeout(() => { const vp = document.getElementById("mapviewport"), c = tileCenterPx({ x: F.x + 0.5, y: F.y + 0.5 }); vp.scrollTo({ left: c.x - vp.clientWidth / 2, top: c.y - vp.clientHeight / 2 }); }, 500); }, F);
  await P.waitForTimeout(5000);
  res.onMap = await P.evaluate((k) => { const el = decorEls[k]; if (!el) return null; const r = el.getBoundingClientRect(); return { src: el.src.split("/").pop(), nat: [el.naturalWidth, el.naturalHeight], done: el.complete, w: Math.round(r.width), h: Math.round(r.height), water: !!el._water, onScreen: r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight }; }, F.k);
  await P.screenshot({ path: path.join(OUT, "seafort_v2071_z1.png") });
  res.asked = asked.map((a) => a.f); res.errors = errs;
  const ok = res.build === "v2071" && res.trade === 16 && res.sea + res.land === 16 && !res.other.length && res.splashList.length === 0 && res.onMap && res.onMap.done && res.onMap.nat[0] === 600 && res.onMap.onScreen
    && res.inner.some((f) => f.k === "fortsea2" && f.s === "skybastion" && f.guns) && !errs.length;
  console.log(JSON.stringify(res, null, 1)); console.log(ok ? "PASS" : "FAIL");
  await b.close(); process.exit(ok ? 0 : 1);
})();
