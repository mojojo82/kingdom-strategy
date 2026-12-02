/* 1 Dec 2026 (Harley: "show as in game mockup with other elements"): a NEW city skin picture as your base on the real world map, among other bases
   (Royal Castle II with its waving flags, Sea Furnace, Frost Gate III), resource nodes and the Royal Stables. Phone 430x932 @3x, headless (not a phone).
   node dev/skins/mock_skin_map.js OUT_DIR skin.webp [name]
   env SELECT=1 (show the 3x3 footprint pad under your base), SCALE (skin scale, default 1), ZOOMS (default "1.3,0.95"), NEIGHBOURS ("skin:dx:dy,..."),
   CLEAR (resource nodes cleared this many tiles around each base, default 1 - 2 for big skins), CX / CY (where the camera centres, tiles from your base). */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2], FILE = process.argv[3], NAME = process.argv[4] || "skin";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const NB = (process.env.NEIGHBOURS || "royal2:1:5,frostgate3:-4:2,seafurnace:6:6").split(",").map((s) => s.split(":"));
/* a neighbour can also be a picture file (other candidates): NEIGHBOURS="titan:-4:2,cand2.webp:3:-4" */
const EXTRA = {}; NB.forEach((e, i) => { if (/\.(webp|png)$/i.test(e[0])) { const id = "mockn" + i; EXTRA[id] = "data:image/" + (/png$/i.test(e[0]) ? "png" : "webp") + ";base64," + fs.readFileSync(e[0]).toString("base64"); e[0] = id; } });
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
  await P.fill("#ksE", "sm" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000);
  const src = "data:image/webp;base64," + fs.readFileSync(FILE).toString("base64");
  await P.evaluate(({ src, scale, nb, extra, nodecor, clr }) => {
    Object.keys(extra).forEach((id) => { CITY_SKINS[id] = { id: id, label: id, scale: scale, src: extra[id] }; });
    terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId);
    for (let y = h.y - 22; y <= h.y + 22; y++) for (let x = h.x - 22; x <= h.x + 22; x++) { const d = Math.hypot(x - h.x, y - h.y) + (tnoise(x / 4, y / 4, 5) - 0.5) * 4; if (d <= 19) terrainArr[y * n + x] = 1; }
    terrainReindexAll(); terrainRev++; terrainClearAll();
    const near = (x, y) => Math.abs(x - h.x) <= clr && Math.abs(y - h.y) <= clr || nb.some(([s, dx, dy]) => Math.abs(x - h.x - +dx) <= clr && Math.abs(y - h.y - +dy) <= clr) || (!nodecor && x - h.x >= 4 && x - h.x <= 7 && y - h.y >= -3 && y - h.y <= 1);
    for (let y = h.y - 9; y <= h.y + 9; y++) for (let x = h.x - 9; x <= h.x + 9; x++) { const t = mapTileAt(game.state.map, x, y); if (t && t.type === "resource" && near(x, y)) { t.type = "empty"; delete t.resourceType; } }
    CITY_SKINS.mockskin = { id: "mockskin", label: "New skin", scale: scale, src: src }; skinAlignPreview = "mockskin";
    if (!nodecor) mapDecor.rsMock = { s: "lm_royal_stables", x: h.x + 5, y: h.y - 1, fixed: true }; /* NODECOR=1: no Royal Stables */
    nb.forEach(([sk, dx, dy], i) => applyCityRecord((h.x + +dx) + "," + (h.y + +dy), { owner: "bot_mock_" + i, sk: sk, bn: ["Ravenhold", "Seawatch", "Frostmere", "Stormkeep"][i % 4] }));
    renderVisibleTiles(); }, { src, scale: +(process.env.SCALE || 1), nb: NB, extra: EXTRA, nodecor: !!process.env.NODECOR, clr: +(process.env.CLEAR || 1) });
  await P.waitForTimeout(3000);
  for (const z of (process.env.ZOOMS || "1.3,0.95").split(",").map(Number)) {
    await P.evaluate(({ z, cx, cy }) => { setMapZoom(z); const h = mapTileById(game.state.map, game.state.homeTileId), p = tileCenterPx({ x: h.x + cx, y: h.y + cy }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, { z, cx: +(process.env.CX || 1.5), cy: +(process.env.CY || 2.5) });
    await P.waitForTimeout(4000);
    await P.evaluate((nb) => { const h = mapTileById(game.state.map, game.state.homeTileId); nb.forEach(([sk, dx, dy], i) => applyCityRecord((h.x + +dx) + "," + (h.y + +dy), { owner: "bot_mock_" + i, sk: sk, bn: ["Ravenhold", "Seawatch", "Frostmere", "Stormkeep"][i % 4] })); renderVisibleTiles(); }, NB);
    if (process.env.SELECT) await P.evaluate(() => { selectedTile = game.state.homeTileId; renderVisibleTiles(); const st = document.createElement("style"); st.textContent = "#tileinfo, #tileinfoArrow { display: none !important; }"; document.head.appendChild(st); }); /* the info card would cover the view */ /* SELECT=1: your base selected - its 3x3 footprint pad shows */
    if (process.env.LABELS) await P.evaluate(({ labels, nb }) => { /* LABELS="home label|neighbour 1|neighbour 2..." - a name tag under each base */
      const h = mapTileById(game.state.map, game.state.homeTileId), w = document.getElementById("mapworld"); document.querySelectorAll(".mock-lab").forEach((e) => e.remove());
      const spots = [[0, 0]].concat(nb.map((e) => [+e[1], +e[2]]));
      spots.forEach(([dx, dy], i) => { if (!labels[i]) return; const p = tileCenterPx({ x: h.x + dx, y: h.y + dy }), d = document.createElement("div"); d.className = "mock-lab"; d.textContent = labels[i];
        d.style.cssText = "position:absolute;left:" + p.x + "px;top:" + (p.y + 28) + "px;transform:translateX(-50%);z-index:99999;background:rgba(10,14,30,.85);color:#f0c95f;font:800 12px system-ui,sans-serif;padding:3px 8px;border-radius:8px;border:1.5px dashed #c9a24a;white-space:nowrap;pointer-events:none"; w.appendChild(d); });
    }, { labels: process.env.LABELS.split("|"), nb: NB });
    await P.waitForTimeout(3000);
    await P.screenshot({ path: path.join(OUT, NAME + "_z" + z + ".png") });
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
