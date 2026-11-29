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
  // pick spots once: empty land tiles around home, a small grove + scattered singles
  const spots = await P.evaluate(() => {
    const h = mapTileById(game.state.map, game.state.homeTileId), out = [];
    const want = [[-1,-10],[0,-10],[1,-10],[-2,-9],[-1,-9],[0,-9],[1,-9],[2,-9],[-3,-8],[-2,-8],[-1,-8],[0,-8],[1,-8],[2,-8],[3,-8],[-3,-7],[-2,-7],[-1,-7],[0,-7],[1,-7],[2,-7],[3,-7],[-3,-6],[-2,-6],[-1,-6],[0,-6],[1,-6],[2,-6],[3,-6],[-1,-5],[0,-5],[1,-5],[2,-5],[-1,-4],[0,-4],[1,-4]]; const items = ["bushes-ferns-b", "bushes-ferns-a", "rocks-moss-a", "rocks-moss-a", "grove-pair-b", "grove-clump", "grove-clump", "rocks-moss-a", "rocks-moss-a", "grove-three-a", "grove-clump", "grove-pair-a", "grove-three-a", "grove-three-a", "bushes-ferns-b", "single", "grove-pair-b", "grove-three-a", "grove-three-a", "grove-clump", "grove-pair-b", "rocks-moss-b", "single", "stumps", "grove-pair-a", "grove-three-a", "grove-three-a", "grove-three-b", "single", "log-stumps", "bushes-ferns-a", "grove-pair-a", "log-stumps", "stumps", "rocks-moss-b", "rocks-moss-a"];
    for (const [dx, dy] of want) { const t = mapTileAt(game.state.map, h.x + dx, h.y + dy); if (t && (t.type === "empty" || t.type === "resource") && !occupiedTileIds[t.id] && terrainAt(t.x, t.y) > 0) out.push([t.id, items[want.findIndex((w) => w[0] === dx && w[1] === dy)]]); }
    document.head.insertAdjacentHTML("beforeend", "<style>#mapworld .tile.resource[class*=fz_] .res-lv{display:none!important}</style>");
    if (!out.length) { const d=[]; for (const [dx,dy] of want.slice(0,6)) { const t = mapTileAt(game.state.map, h.x+dx, h.y+dy); d.push(t?[t.type,!!occupiedTileIds[t.id],terrainAt(t.x,t.y)]:null);} return {dbg:d,h:[h.x,h.y]}; }
    return out; });
  console.log("spots", JSON.stringify(spots));
  const set = {};
  for (const A of ARTS) set[A.name] = "data:image/png;base64," + fs.readFileSync(A.file).toString("base64");
  await P.evaluate(({ set, spots, M }) => {
    for (const k in set) { RES_NODE_ART["fz_" + k] = { src: set[k], fx: M.fx, fy: M.fy, fw: M.fw, aspect: M.aspect, scale: 1 }; delete resArtUrlCache["fz_" + k]; }
    for (const [id, it] of spots) { const t = mapTileById(game.state.map, id); t.type = "resource"; t.resourceType = "fz_" + it; }
    renderVisibleTiles(); }, { set, spots, M: JSON.parse(process.env.M) });
  for (const z of (process.env.ZOOMS || "2,1.2").split(",").map(Number)) {
    await P.evaluate((z) => { setMapZoom(z); centerMapOnHome(); const h = mapTileById(game.state.map, game.state.homeTileId), c = tileCenterPx({ x: h.x + 0, y: h.y - 5 }), vp = document.getElementById("mapviewport"); vp.scrollLeft = c.x - vp.clientWidth / 2; vp.scrollTop = c.y - vp.clientHeight / 2; renderVisibleTiles(); }, z); await P.waitForTimeout(2500);
    await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(1500);
    await P.screenshot({ path: path.join(OUT, (process.env.NAME || "forest") + "_z" + z + ".png"), clip: { x: 0, y: 170, width: 430, height: 600 } });
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
