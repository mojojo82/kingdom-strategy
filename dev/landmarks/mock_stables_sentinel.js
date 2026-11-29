const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy";
const { chromium } = require("/opt/npm-tools/node_modules/playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = __dirname;
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const ARTS = JSON.parse(process.env.ARTS); // [{name, file, fx, fy, aspect}]
const SIZE = +(process.env.SIZE || 0.9), GROVE = !!process.env.GROVE; // canopy width as a fraction of one tile diamond
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "pn" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Rec"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setUiSkin("classic"); setScreen("world"); });
  await P.waitForTimeout(3000);
  console.log("prep", await P.evaluate(() => { terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId); for (let y = h.y - 14; y <= h.y + 14; y++) for (let x = h.x - 14; x <= h.x + 14; x++) { const d = Math.hypot(x - h.x, y - h.y) + (tnoise(x / 4, y / 4, 5) - 0.5) * 4; if (d <= 12) terrainArr[y * n + x] = 1; } terrainReindexAll(); terrainRev++; terrainClearAll(); try { renderVisibleTiles(); } catch (e) {} return [h.x, h.y]; })); await P.waitForTimeout(3000);
  const src = "data:image/webp;base64," + fs.readFileSync(path.join(__dirname, "rs_half.webp")).toString("base64");
  console.log("setup", JSON.stringify(await P.evaluate(({ src, skin }) => { setTerrPaint(true); skinAlignPreview = skin;
    const h = mapTileById(game.state.map, game.state.homeTileId);
    for (let y = h.y - 8; y <= h.y + 8; y++) for (let x = h.x - 8; x <= h.x + 8; x++) { const t = mapTileAt(game.state.map, x, y); if (t && t.type === "resource") { t.type = "empty"; delete t.resourceType; } }
    DECOR_SPRITES.rs = { name: "Royal Stables", size: "4x4", foot: 4, scale: 1, fx: 0.5, fy: 0.585, fw: 0.92, aspect: 1, src, flat: 1 };
    mapDecor.rsA = { s: "rs", x: h.x + 4, y: h.y - 1, fixed: true };
    renderVisibleTiles(); return [h.x, h.y, terrPaintOn, myCitySkinId()]; }, { src, skin: process.env.SKIN || "fieldsent" })));
  for (const z of [2.5, 1.6, 1.2]) {
    await P.evaluate((z) => { setMapZoom(z); const h = mapTileById(game.state.map, game.state.homeTileId), p = tileCenterPx({ x: h.x + 2, y: h.y - 0.5 }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2 + 25 * z / 1.6; vp.scrollTop = p.y - vp.clientHeight / 2 + 50 * z / 1.6; renderVisibleTiles(); }, z);
    await P.waitForTimeout(3500); await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(2000);
    await P.screenshot({ path: path.join(OUT, "rs_" + (process.env.SKIN || "fieldsent") + "_z" + z + ".png"), clip: { x: 0, y: 170, width: 430, height: 600 } });
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
