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
    const want = [[3,-3],[4,-3],[3,-4],[4,-4],[5,-4],[4,-5],[5,-3],[-4,3],[-5,3],[-4,4],[-5,4],[-3,4],[-4,5],[3,3],[4,3],[3,4],[4,4],[-3,-3],[-4,-3],[-3,-4],[5,1],[0,5],[-5,0]];
    for (const [dx, dy] of want) { const t = mapTileAt(game.state.map, h.x + dx, h.y + dy); if (t && t.type === "empty" && !occupiedTileIds[t.id] && terrainAt(t.x, t.y) > 0) out.push(t.id); }
    document.head.insertAdjacentHTML("beforeend", "<style>#mapworld .tile.resource.pine .res-lv{display:none!important}</style>");
    if (!out.length) { const d=[]; for (const [dx,dy] of want.slice(0,6)) { const t = mapTileAt(game.state.map, h.x+dx, h.y+dy); d.push(t?[t.type,!!occupiedTileIds[t.id],terrainAt(t.x,t.y)]:null);} return {dbg:d,h:[h.x,h.y]}; }
    return out; });
  console.log("spots", JSON.stringify(spots));
  for (const A of ARTS) {
    const src = "data:image/png;base64," + fs.readFileSync(A.file).toString("base64");
    await P.evaluate(({ A, src, spots, SIZE, GROVE }) => { window.__GROVE = GROVE;
      RES_NODE_ART.pine = { src, fx: A.fx, fy: A.fy, fw: SIZE > 0 ? 1 / SIZE : 1, aspect: A.aspect, scale: 1 };
      delete resArtUrlCache.pine;
      if (window.__GROVE && !window.__wrapped) { window.__wrapped = 1; const orig = resNodeArtHtml, base = RES_NODE_ART;
        window.__groveN = 0;
        resNodeArtHtml = function (type, onLand) { if (type !== "pine") return orig(type, onLand);
          const k = window.__groveN++, n = [3, 2, 3, 1, 2][k % 5], P = [[-0.22, -0.12], [0.2, -0.08], [0.0, 0.16], [-0.05, 0.0], [0.18, 0.14]], h = [];
          const save = Object.assign({}, base.pine);
          for (let i = 0; i < n; i++) { const p = n === 1 ? [0, 0] : P[(i + k) % 5], sc = [0.85, 0.7, 1.0, 0.8, 0.92][(i + 2 * k) % 5];
            base.pine = Object.assign({}, save, { scale: sc, fx: save.fx - p[0] / sc, fy: save.fy });
            let html = orig(type, onLand); html = html.replace(/bottom:calc\(var\(--tile-px\) \* (-?[\d.]+)\)/g, (m, v) => "bottom:calc(var(--tile-px) * " + (+v - p[1] * 0.5).toFixed(3) + ")");
            h.push({ y: p[1], html }); }
          base.pine = save; h.sort((a, b) => a.y - b.y); return h.map((x) => x.html).join(""); }; }
      for (const id of spots) { const t = mapTileById(game.state.map, id); t.type = "resource"; t.resourceType = "pine"; }
      renderVisibleTiles(); }, { A, src, spots, SIZE, GROVE });
    for (const z of (process.env.ZOOMS || "2,1.2").split(",").map(Number)) {
      await P.evaluate((z) => { setMapZoom(z); centerMapOnHome(); renderVisibleTiles(); }, z); await P.waitForTimeout(2500);
      await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(1500);
      await P.screenshot({ path: path.join(OUT, A.name + "_z" + z + ".png"), clip: { x: 0, y: 170, width: 430, height: 600 } });
    }
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
