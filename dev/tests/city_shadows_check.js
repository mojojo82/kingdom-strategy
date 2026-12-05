/* Harley 6 Dec 2026 (phone screenshot, Sea Furnace "Load Bot 2261" + his Watchtower at X:817 Y:367): "Some bases missing their shadow".
   Headless (NOT a phone): a fresh account's base shown with every city skin in turn (skinAlignPreview), zoom 1.2 on land; for each skin:
   does the cast shadow get made (castShadowGet cache), is a .cast-shd picture drawn under the base, how big / dark it is. Screenshot per skin.
   node dev/tests/city_shadows_check.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/cityshd";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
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
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "shd" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "ShadowTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  const info = await P.evaluate(() => { const id = game.state.homeTileId, x = +id.split(",")[0], y = +id.split(",")[1]; return { home: id, landUnderHome: castShadowLand(x, y), skins: CITY_SKIN_ORDER.slice() }; });
  console.log(JSON.stringify(info));
  if (!info.landUnderHome) { /* the base must stand on land for a shadow: paint a land patch under it (this account only) */
    await P.evaluate(() => { const id = game.state.homeTileId, x = +id.split(",")[0], y = +id.split(",")[1]; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) terrainArr[(y + v) * terrainN + x + u] = 1; terrainRev++; try { terrainChanged && terrainChanged(); } catch (e) {} });
  }
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(1.2); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(3000);
  const rows = [];
  for (const sk of info.skins) {
    await P.evaluate((sk) => { skinAlignPreview = sk; renderVisibleTiles(); }, sk);
    await P.waitForTimeout(2500); await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(700);
    const r = await P.evaluate((sk) => {
      const src = CITY_SKINS[sk].src, am = cityArtGet(src), key = src + "|" + am.fy.toFixed(3), c = castShadowCache[key];
      const div = mapTileEls[game.state.homeTileId], shd = div && div.querySelector(".cast-shd"), img = div && div.querySelector(".city-icon-img");
      const rs = shd && shd.getBoundingClientRect(), ri = img && img.getBoundingClientRect();
      return { skin: sk, fy: +am.fy.toFixed(3), cacheEntry: c ? (c.u ? "made" : "pending/failed") : "none", shadowDrawn: !!shd, shadowBox: rs ? [Math.round(rs.left), Math.round(rs.top), Math.round(rs.width), Math.round(rs.height)] : null, baseBox: ri ? [Math.round(ri.left), Math.round(ri.top), Math.round(ri.width), Math.round(ri.height)] : null, tilePx: +tilePxZ().toFixed(1) };
    }, sk);
    rows.push(r); console.log(JSON.stringify(r));
    const bb = r.baseBox; if (bb) await P.screenshot({ path: path.join(OUT, sk + ".png"), clip: { x: Math.max(0, bb[0] - 140), y: Math.max(0, bb[1] - 60), width: Math.min(430 - Math.max(0, bb[0] - 140), bb[2] + 200), height: Math.min(932 - Math.max(0, bb[1] - 60), bb[3] + 100) } });
  }
  console.log("errors", errs.length ? errs.slice(0, 6) : "none"); await b.close();
})();
