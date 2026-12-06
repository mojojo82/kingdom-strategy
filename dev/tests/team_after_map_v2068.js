/* v2068 (Harley: "dont start loading a player's team until the world map ... including gareth"): headless check of WHEN hero sheets download.
   Marks: splash gone + sign-in gone (= the world map is up). Every HERO_ANIMS sheet request is timed against them.
   1) new player (sign-up)  2) returning player (reload; team Gareth + Lyra)  3) team without Gareth (reload)  4) Conquest still animates.
   node dev/tests/team_after_map_v2068.js OUTDIR [TAG]   (env PAGEFILE = another copy of the page, e.g. the previous build) */
const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy", OUT = process.argv[2] || "/tmp", TAG = process.argv[3] || "new";
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.PAGEFILE || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  /* every hero-sheet request notes whether the game had already seen the world map (window.__ksMapShown) at that moment */
  await ctx.addInitScript(() => { window.__st = []; const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
    Object.defineProperty(HTMLImageElement.prototype, "src", { set(v) { try { if (typeof v === "string" && /art\/heroes\/|hero-anims-/.test(v)) window.__st.push({ f: v.split("/").pop().replace(/-[0-9a-f]{8}\./, "."), t: Math.round(performance.now()), map: !!window.__ksMapShown }); } catch (e) {} return d.set.call(this, v); }, get() { return d.get.call(this); }, configurable: true }); });
  await ctx.addInitScript(() => { try { performance.setResourceTimingBufferSize(10000); } catch (e) {} window.__mk = {};
    const iv = setInterval(() => { const sp = !document.getElementById("ksSplash") || window.ksSplashGone; if (sp && window.__mk.splash == null) window.__mk.splash = Math.round(performance.now());
      if (window.__ksMapShown && window.__mk.map == null) { window.__mk.map = Math.round(performance.now()); clearInterval(iv); } }, 20); });
  const P = await ctx.newPage(), errs = [];
  P.on("pageerror", (e) => errs.push(e.message)); P.on("requestfailed", (rq) => { if (!/fonts\./.test(rq.url())) errs.push("FAILED " + rq.url().slice(-60)); });
  const report = () => P.evaluate(() => { const srcs = new Set(); Object.keys(HERO_ANIMS).forEach((k) => { const a = HERO_ANIMS[k]; if (a.src) srcs.add(new URL(a.src, document.baseURI).href); if (a.bolt) srcs.add(new URL(a.bolt, document.baseURI).href); });
    const hits = performance.getEntriesByType("resource").filter((r) => srcs.has(r.name)).map((r) => ({ f: r.name.split("/").pop().replace(/-[0-9a-f]{8}\./, "."), t: Math.round(r.startTime) }));
    return { marks: window.__mk, team: game.state.conquestRoster.slice(), sheets: hits, beforeMap: window.__st.filter((x) => !x.map).map((x) => x.f) }; });
  const clean = () => P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 }); await P.waitForTimeout(4000);
  await P.fill("#ksE", "tm" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.evaluate(() => { window.__mk.nameOk = Math.round(performance.now()); }); await P.click("#ksGo"); await P.waitForTimeout(12000); await clean();
  const r1 = await report();
  await P.reload(); await P.waitForTimeout(16000); await clean(); const r2 = await report();
  await P.evaluate(() => { game.state.conquestRoster = game.state.conquestRoster.filter((k) => k !== "gareth"); persist(); }); await P.waitForTimeout(3000);
  await P.reload(); await P.waitForTimeout(16000); await clean(); const r3 = await report();
  await P.evaluate(() => setScreen("conquest")); await P.waitForTimeout(6000); await P.screenshot({ path: path.join(OUT, "team_" + TAG + "_conquest.png"), clip: { x: 0, y: 240, width: 430, height: 330 } });
  const r4 = await report();
  console.log(JSON.stringify({ newPlayer: r1, returning: r2, noGareth: r3, afterConquest: r4.sheets.map((h) => h.f), errors: errs.slice(0, 8) }, null, 1));
  await b.close();
})();
