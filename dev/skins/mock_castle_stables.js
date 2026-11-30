/* 1 Dec 2026 (Harley: "show all 3 next to the stables in a screen mockup"): the Royal Castle II skin as it is in the game, and the two Codex re-renders
   with the Royal Stables settings (v2 / v4), each as your base on the real world map right next to the Royal Stables landmark (the game's own picture
   and cast shadows). Same view for each, phone 430x932 @3x. Headless, not a phone.
   node dev/skins/mock_castle_stables.js OUT_DIR game v2=castle_v2.webp v4=castle_v4.webp ... */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const VARIANTS = process.argv.slice(3).length ? process.argv.slice(3).map((a) => a === "game" ? ["game", null] : a.split("=")) : [["game", null]]; /* args: game  name=file.webp ... */
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "cm" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Castle"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000);
  await P.evaluate(() => { terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId); for (let y = h.y - 14; y <= h.y + 14; y++) for (let x = h.x - 14; x <= h.x + 14; x++) { const d = Math.hypot(x - h.x, y - h.y) + (tnoise(x / 4, y / 4, 5) - 0.5) * 4; if (d <= 12) terrainArr[y * n + x] = 1; } terrainReindexAll(); terrainRev++; terrainClearAll();
    for (let y = h.y - 8; y <= h.y + 8; y++) for (let x = h.x - 8; x <= h.x + 8; x++) { const t = mapTileAt(game.state.map, x, y); if (t && t.type === "resource") { t.type = "empty"; delete t.resourceType; } }
    window.__royal2Src = CITY_SKINS.royal2.src; skinAlignPreview = "royal2";
    mapDecor.rsMock = { s: "lm_royal_stables", x: h.x + 5, y: h.y - 1, fixed: true }; renderVisibleTiles(); });
  await P.waitForTimeout(3000);
  for (const [name, file] of VARIANTS) {
    const src = file ? "data:image/webp;base64," + fs.readFileSync(file).toString("base64") : null;
    await P.evaluate(({ src, extra }) => { CITY_SKINS.royal2.src = src || __royal2Src; skinAlignPreview = "royal2";
      if (extra) { const [sk, dx, dy] = extra.split(":"), h = mapTileById(game.state.map, game.state.homeTileId), id = (h.x + +dx) + "," + (h.y + +dy); applyCityRecord(id, { owner: "bot_mock_" + sk, sk: sk, bn: "Neighbour" }); } /* EXTRA_CITY=skin:dx:dy - another base in the frame (e.g. a sentinel) */
      try { renderVisibleTiles(); } catch (e) {} }, { src, extra: process.env.EXTRA_CITY || "" });
    for (const z of [+(process.env.Z || 1.3)]) {
      await P.evaluate(({ z, cx, cy }) => { setMapZoom(z); const h = mapTileById(game.state.map, game.state.homeTileId), p = tileCenterPx({ x: h.x + cx, y: h.y + cy }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2 + 10; renderVisibleTiles(); }, { z, cx: +(process.env.CX || 2.5), cy: +(process.env.CY || -0.5) });
      await P.waitForTimeout(3500); await P.evaluate((extra) => { if (extra) { const [sk, dx, dy] = extra.split(":"), h = mapTileById(game.state.map, game.state.homeTileId); applyCityRecord((h.x + +dx) + "," + (h.y + +dy), { owner: "bot_mock_" + sk, sk: sk, bn: "Neighbour" }); } renderVisibleTiles(); }, process.env.EXTRA_CITY || ""); await P.waitForTimeout(2500);
      await P.screenshot({ path: path.join(OUT, "castle_" + name + "_z" + z + ".png"), clip: { x: 0, y: 170, width: 430, height: 560 } });
    }
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
