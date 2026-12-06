/* v2054 (Harley 6 Dec: "the top bar should not hide it" - the tile info card above a base near the top of the screen went under the top bar).
   Headless (NOT a phone), 430x932 @3x: your base scrolled to a few heights near the top of the map, tapped; per height: the card's box vs the
   top bar's bottom (and the tab bar's top), above / below, max height. Screenshots.  node dev/tests/tileinfo_topbar_v2054.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/tibar";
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
  await P.fill("#ksE", "tb" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "BarTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(0.75); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(2500);
  const rows = [];
  for (const yWant of [140, 200, 260, 330]) {
    const row = await P.evaluate(async (yWant) => {
      selectedTile = null; renderTileInfo();
      const vp = document.getElementById("mapviewport"), h = game.state.homeTileId, el0 = mapTileEls[h]; if (!el0) return { err: "no home el" };
      let r = el0.getBoundingClientRect(); vp.scrollTop += r.top + r.height / 2 - yWant; renderVisibleTiles(); await new Promise((ok) => setTimeout(ok, 300));
      const el = mapTileEls[h]; r = el.getBoundingClientRect(); selectedTile = h; renderVisibleTiles(); renderTileInfo(); await new Promise((ok) => setTimeout(ok, 300)); placeTileInfo();
      const ti = document.getElementById("tileinfo").getBoundingClientRect(), tb = document.getElementById("topbar").getBoundingClientRect(), v = vp.getBoundingClientRect();
      const nav = document.querySelector("#bottomNav, .bottom-nav, #navBar, nav"); const nb = nav ? nav.getBoundingClientRect() : null;
      return { baseY: Math.round(r.top + r.height / 2), card: [Math.round(ti.top), Math.round(ti.bottom), Math.round(ti.height)], topbarBottom: Math.round(tb.bottom), viewportTop: Math.round(v.top), navTop: nb ? Math.round(nb.top) : null,
        arrow: document.getElementById("tileinfoArrow").className, maxH: document.getElementById("tileinfo").style.maxHeight, underBar: ti.top < tb.bottom };
    }, yWant);
    await P.screenshot({ path: path.join(OUT, "base_y" + yWant + ".png") }); rows.push(row);
  }
  console.log(JSON.stringify({ build: await P.evaluate(() => KS_BUILD), rows }, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
