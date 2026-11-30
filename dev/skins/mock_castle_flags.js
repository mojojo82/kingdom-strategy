/* 1 Dec 2026 (Harley: "animate the flags in code and show me a preview here"): Royal Castle II (touch-up A) as your base on the real world map,
   next to the Royal Stables, with the game's own waving flags (CITY_FLAGS). The flag animations are paused and stepped frame by frame, so the
   frames are exact. Phone 430x932 @3x, headless (not a phone).
   node dev/skins/mock_castle_flags.js OUT_DIR [seconds]   env ZOOMS="1.3,2.6", MEASURE=1 prints the skin's foundation point (for CITY_ART_BAKED). */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2], SECS = +(process.argv[3] || 3.2);
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "cf" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Castle"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  if (process.env.MEASURE) {
    console.log("baked", JSON.stringify(await P.evaluate(async () => { const src = CITY_SKINS.royal2.src; delete CITY_ART_BAKED.royal2; delete cityArtMetrics[src]; cityArtGet(src);
      for (let i = 0; i < 50 && cityArtMetrics[src].fx === 0.5 && cityArtMetrics[src].fy === 0.85; i++) await new Promise((r) => setTimeout(r, 200)); return cityArtMetrics[src]; })));
  }
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000);
  await P.evaluate(() => { terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId); for (let y = h.y - 14; y <= h.y + 14; y++) for (let x = h.x - 14; x <= h.x + 14; x++) { const d = Math.hypot(x - h.x, y - h.y) + (tnoise(x / 4, y / 4, 5) - 0.5) * 4; if (d <= 12) terrainArr[y * n + x] = 1; } terrainReindexAll(); terrainRev++; terrainClearAll();
    for (let y = h.y - 8; y <= h.y + 8; y++) for (let x = h.x - 8; x <= h.x + 8; x++) { const t = mapTileAt(game.state.map, x, y); if (t && t.type === "resource") { t.type = "empty"; delete t.resourceType; } }
    skinAlignPreview = "royal2"; mapDecor.rsMock = { s: "lm_royal_stables", x: h.x + 5, y: h.y - 1, fixed: true }; renderVisibleTiles(); });
  await P.waitForTimeout(3000);
  const zooms = (process.env.ZOOMS || "1.3,2.6").split(",").map(Number);
  fs.mkdirSync(OUT, { recursive: true });
  for (const z of zooms) {
    await P.evaluate(({ z, cx, cy }) => { setMapZoom(z); const h = mapTileById(game.state.map, game.state.homeTileId), p = tileCenterPx({ x: h.x + cx, y: h.y + cy }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2 + 10; renderVisibleTiles(); },
      { z, cx: z > 2 ? -1.5 : 2.5, cy: z > 2 ? -1.5 : -0.5 });
    await P.waitForTimeout(4000); await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(1500);
    const n = await P.evaluate(() => { const an = document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(".city-flags"));
      window.__fa = an.map((a) => ({ a, t0: a.currentTime })); an.forEach((a) => a.pause()); return an.length; });
    console.log("zoom", z, "flag animations", n);
    for (let j = 0; j < Math.round(SECS * 30); j++) {
      await P.evaluate((ms) => { __fa.forEach((o) => { o.a.currentTime = o.t0 + ms; }); }, j * 1000 / 30);
      await P.screenshot({ path: path.join(OUT, "z" + z + "_" + String(j).padStart(4, "0") + ".png"), clip: { x: 0, y: 170, width: 430, height: 560 } });
    }
    await P.evaluate(() => __fa.forEach((o) => o.a.play()));
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
