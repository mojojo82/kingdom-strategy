/* City skin mockup on the real world map (headless Chromium, fake Firebase, 430x932 @2x - not a phone). My city + 3 neighbours in a row, any
   skins (existing ids or new pictures), no other bases on screen.  node dev/tests/city_skin_mock.js OUT.png "tower,new:PATH.webp:Label[:scale],titan,..." */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "/opt/npm-tools/node_modules/playwright");
const OUT = process.argv[2], LIST = (process.argv[3] || "tower,titan").split(",");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "skin" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Mock"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const skins = LIST.map((s, i) => { if (s.indexOf("new:") !== 0) return { id: s }; const [, p, label, sc] = s.split(":"); return { id: "mock" + i, label: label || "Mock " + i, scale: +sc || 1.0, src: "data:image/webp;base64," + fs.readFileSync(p).toString("base64") }; });
  await P.evaluate((g) => { window.__guild = g[0]; window.__decor = g[1] ? g[1].split(",") : null; window.__spots = g[2] ? g[2].split(";").map((q) => q.split(",").map(Number)) : null; window.__select = !!g[4]; window.__at = g[3] === "sea" ? "sea" : g[3] ? g[3].split(",").map(Number) : null; }, [+(process.env.GUILD || 0), process.env.DECOR || "", process.env.SPOTS || "", process.env.AT || "", process.env.SELECT || ""]);
  if (process.env.RESMIX) await P.evaluate((sea) => { /* RESMIX=nodes.json: about half the resource nodes on screen use these (sea) pictures instead - mockup only */
    Object.keys(sea).forEach((t) => { RES_NODE_ART["sea_" + t] = sea[t]; }); const orig = resNodeArtHtml; let n = 0;
    window.resNodeArtHtml = resNodeArtHtml = function (type) { n++; return orig((n % 2) && RES_NODE_ART["sea_" + type] ? "sea_" + type : type); }; }, JSON.parse(fs.readFileSync(process.env.RESMIX, "utf8")));
  const res = await P.evaluate(async (skins) => {
    document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove());
    skins.forEach((s) => { if (s.src) CITY_SKINS[s.id] = { id: s.id, label: s.label, scale: s.scale || 1.0, src: s.src }; });
    setScreen("world"); await new Promise((r) => setTimeout(r, 2500));
    if (window.__at === "sea") { /* AT=sea: the nearest open-sea area (no land within a 12 x 12 block) to my city */
      const h0 = tileXY(game.state.homeTileId), ok = (x, y) => { for (let dy = -3; dy <= 9; dy++) for (let dx = -3; dx <= 9; dx++) if (terrainAt(x + dx, y + dy) > 0) return false; return true; };
      window.__at = null; for (let r = 0; r < 200 && !window.__at; r += 2) for (let a = -r; a <= r && !window.__at; a += 2) for (const [x, y] of [[h0[0] + a, h0[1] - r], [h0[0] + a, h0[1] + r], [h0[0] - r, h0[1] + a], [h0[0] + r, h0[1] + a]]) if (ok(x, y)) { window.__at = [x, y]; break; } }
    const AT = window.__at, home = AT ? AT.join(",") : game.state.homeTileId, h = AT || tileXY(home); /* AT="x,y": put the bases there instead of round my city (e.g. a grassy spot); AT=sea: the nearest open sea */
    if (AT) { centerMapOnTile((h[0] + 5) + "," + h[1]); renderVisibleTiles(); try { await loadPatchesAround(h[0] + 5, h[1], 1); } catch (e) {} await new Promise((r) => setTimeout(r, 2500)); } /* load that area's map data first, or it overwrites the mock bases when it arrives */
    Object.keys(occupiedTileIds).forEach((id) => { if (id !== home) { delete occupiedTileIds[id]; delete citySkinByTile[id]; } }); /* no other bases on screen */
    if (AT) { occupiedTileIds[home] = "mockbot_me"; ownerProfileCache["mockbot_me"] = { name: skins[0].label || skins[0].id, avatar: null, bot: true }; }
    mapCitySkin = skins[0].id; citySkinByTile[home] = skins[0].id; try { localStorage.setItem("kingdomMapCitySkin_v1", skins[0].id); } catch (e) {}
    if (!game.state.skins) game.state.skins = {}; game.state.skins.city_titan = 1;
    const placed = [], GN = window.__guild || 0;
    if (GN) { /* GUILD=n: an n x n alliance block, bases 3 tiles apart (3x3 blocks touching = as tight as the map allows), skins cycled; resources under it cleared (this page only) */
      let k = 0; for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) { const X = h[0] + gx * 3, Y = h[1] + gy * 3, id = X + "," + Y;
        for (let rx = -1; rx <= 1; rx++) for (let ry = -1; ry <= 1; ry++) { const t = mapTileAt(game.state.map, X + rx, Y + ry); if (t && t.type === "resource") { t.type = "empty"; delete t.resource; } }
        if (id === home) continue; const sk = skins[1 + (k % (skins.length - 1))]; occupiedTileIds[id] = "mockbot_" + k; citySkinByTile[id] = sk.id; ownerProfileCache["mockbot_" + k] = { name: sk.label || sk.id, avatar: null, bot: true }; placed.push(id); k++; }
      centerMapOnTile((h[0] + Math.floor((GN - 1) * 1.5)) + "," + (h[1] + Math.floor((GN - 1) * 1.5)));
    } else {
      const spots = window.__spots || [[5, -5], [5, 5], [10, 0], [-5, 5], [15, -15]]; /* SPOTS="5,-5;5,5;10,0;5,0": tile offsets from my city (5,0 = centre of the default view) */
    skins.slice(1).forEach((s, i) => { const id = (h[0] + spots[i][0]) + "," + (h[1] + spots[i][1]); occupiedTileIds[id] = "mockbot_" + i; citySkinByTile[id] = s.id; ownerProfileCache["mockbot_" + i] = { name: s.label || s.id, avatar: null, bot: true }; placed.push(id); });
      centerMapOnTile((h[0] + 5) + "," + h[1]); }
    if (window.__decor && window.__decor.length) { /* DECOR=a,b,c: map decorations in a row of blocks below-right of my city (this page only), view centred on them */
      let dx = 0; window.__decor.forEach((ds, i) => { const f = DECOR_SPRITES[ds].foot; const X = h[0] + 2 + dx + (f >> 1), Y = h[1] + 6 + (i % 2) * 4;
        for (let rx = -2; rx <= 2; rx++) for (let ry = -2; ry <= 2; ry++) { const t = mapTileAt(game.state.map, X + rx, Y + ry); if (t && t.type === "resource") { t.type = "empty"; delete t.resource; } }
        mapDecor["mock" + i] = { s: ds, x: X, y: Y }; dx += f + 1; });
      centerMapOnTile((h[0] + 2 + Math.round(dx / 2)) + "," + (h[1] + 8)); }
    if (window.__select) selectedTile = home; /* SELECT=1: my base selected, so its blue 3x3 footprint pad shows */
    renderVisibleTiles(); await new Promise((r) => setTimeout(r, 3000)); renderVisibleTiles();
    return { home, placed };
  }, skins);
  await P.waitForTimeout(2500);
  await P.screenshot({ path: OUT });
  if (process.env.SELECT) { /* the pad (union of the 3x3 .fp tiles) and my base picture, in screenshot px */
    const m = await P.evaluate(() => { const U = (rs) => rs.reduce((a, r) => ({ l: Math.min(a.l, r.left), t: Math.min(a.t, r.top), r: Math.max(a.r, r.right), b: Math.max(a.b, r.bottom) }), { l: 1e9, t: 1e9, r: -1e9, b: -1e9 });
      const fp = [...document.querySelectorAll(".tile.fp")].map((e) => e.getBoundingClientRect()), img = document.querySelector(".tile.mycity img.city-icon-img") || document.querySelector(".tile.mycity img");
      const ir = img ? img.getBoundingClientRect() : null; return { pad: U(fp), nfp: fp.length, art: ir ? { l: ir.left, t: ir.top, r: ir.right, b: ir.bottom } : null }; });
    console.log("MEASURE " + JSON.stringify(m)); }
  console.log(JSON.stringify(res), "errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
