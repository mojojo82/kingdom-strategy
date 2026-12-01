/* 1 Dec 2026 (Harley: "use kingshot/lord rush zoom system to help lighten the map ... where the nodes on ours disappear change the base skins to plain
   2d images. And as we get higher then bases just become a balloon indicator"). Headless mockup (phone 430x932 @3x, not a phone):
   a cluster of ~30 bases round yours (my alliance + others), shown NOW at three zooms, then the proposed looks:
     flat  - zoomed out past the resource cut-off: every base a flat one-colour icon (own skin shape, or one shared castle) - yours gold, alliance blue, others grey
     pins  - further out: map pins in the same colours (yours = the gold crown pin)
   node dev/tests/zoom_lod_mock.js OUT_DIR      env ZOOMS_NOW (default "0.45,0.32,0.2"), ZFLAT (0.32), ZPIN (0.2) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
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
  await P.fill("#ksE", "zl" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000);
  /* the cluster: land round your base, ~30 bases (60% my alliance), skins mixed */
  const placed = await P.evaluate(() => {
    terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId);
    for (let y = h.y - 45; y <= h.y + 45; y++) for (let x = h.x - 45; x <= h.x + 45; x++) { const d = Math.hypot(x - h.x, y - h.y) + (tnoise(x / 6, y / 6, 5) - 0.5) * 6; if (d <= 40 && y >= 0 && x >= 0 && x < n && y < n) terrainArr[y * n + x] = 1; }
    terrainReindexAll(); terrainRev++; terrainClearAll();
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spots = [[0, 0]], skins = CITY_SKIN_ORDER.slice(), names = ["Ravenhold", "Seawatch", "Frostmere", "Stormkeep", "Ironvale", "Duskport", "Ashford", "Brightwater", "Coldharbor", "Thornwick"];
    ALLY.my = { aid: "A1", tag: "KS" }; ALLY.index[PLAYER_ID] = { aid: "A1", tag: "KS" }; allyIndexLoaded = true;
    let tries = 0, k = 0;
    while (spots.length < 32 && tries++ < 4000) {
      const ang = rnd() * Math.PI * 2, r = 4 + Math.pow(rnd(), 0.7) * 16, dx = Math.round(Math.cos(ang) * r), dy = Math.round(Math.sin(ang) * r);
      if (spots.some(([a, c]) => Math.abs(a - dx) < 4 && Math.abs(c - dy) < 4)) continue;
      spots.push([dx, dy]); const own = "bot_mock_" + k, ally = rnd() < 0.6;
      ALLY.index[own] = ally ? { aid: "A1", tag: "KS" } : { aid: "B2", tag: "RVN" };
      applyCityRecord((h.x + dx) + "," + (h.y + dy), { owner: own, sk: skins[k % skins.length], bn: names[k % names.length] }); k++;
    }
    for (let y = h.y - 30; y <= h.y + 30; y++) for (let x = h.x - 30; x <= h.x + 30; x++) { const t = mapTileAt(game.state.map, x, y); if (t && t.type === "resource" && spots.some(([a, c]) => Math.abs(x - h.x - a) <= 1 && Math.abs(y - h.y - c) <= 1)) { t.type = "empty"; delete t.resourceType; } }
    renderVisibleTiles(); return spots.length;
  });
  console.log("bases", placed);
  const goZoom = async (z) => { await P.evaluate((z) => { setMapZoom(z); const h = mapTileById(game.state.map, game.state.homeTileId), p = tileCenterPx({ x: h.x, y: h.y }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2 + 60; renderVisibleTiles(); }, z); await P.waitForTimeout(3500); };
  const label = async (txt) => P.evaluate((txt) => { let d = document.getElementById("mockLab"); if (!d) { d = document.createElement("div"); d.id = "mockLab"; document.body.appendChild(d); }
    d.textContent = txt; d.style.cssText = "position:fixed;left:50%;top:150px;transform:translateX(-50%);z-index:999999;background:rgba(10,14,30,.9);color:#f0c95f;font:800 15px system-ui,sans-serif;padding:6px 12px;border-radius:10px;border:2px dashed #c9a24a;white-space:nowrap;pointer-events:none"; }, txt);
  for (const z of (process.env.ZOOMS_NOW || "0.45,0.32,0.2").split(",").map(Number)) {
    await goZoom(z); const info = await P.evaluate(() => ({ px: tilePxZ().toFixed(1), lod: mapLod(), resHidden: mapResHidden() }));
    await label((process.env.ONLY_NOW ? "v1944" : "NOW") + " - zoom " + z + (info.resHidden ? " (nodes gone)" : " (nodes showing)")); await P.waitForTimeout(400);
    await P.screenshot({ path: path.join(OUT, "now_z" + z + ".png") }); console.log("now", z, JSON.stringify(info));
  }
  if (process.env.PINCH) { /* PINCH="0.6,1.4" (v1944): from zoom ZFLAT, stretch the map the way a two-finger pinch does (round the screen centre) and
       shoot each step - the flat castles must keep their size and stay on their bases (your crown pin is stretched with the map, as before) */
    await goZoom(+(process.env.ZFLAT || 0.3));
    for (const f of process.env.PINCH.split(",").map(Number)) {
      await P.evaluate((f) => { const vp = document.getElementById("mapviewport"), w = document.getElementById("mapworld"), m = { x: vp.clientWidth / 2, y: vp.clientHeight / 2 };
        const ox = vp.scrollLeft + m.x, oy = vp.scrollTop + m.y; w.style.transformOrigin = ox + "px " + oy + "px"; w.style.transform = "translate3d(0px,0px,0) scale(" + f + ")";
        baseIcons.pin = { ox: ox, oy: oy, tx: 0, ty: 0, f: f }; baseIconsDraw(); renderVisibleTiles(); /* also the map's own redraw mid-pinch */ }, f);
      await label("v1944 pinch x" + f + " from zoom " + (process.env.ZFLAT || 0.3)); await P.waitForTimeout(600);
      await P.screenshot({ path: path.join(OUT, "pinch_" + f + ".png") });
    }
    await P.evaluate(() => { const w = document.getElementById("mapworld"); w.style.transform = ""; w.style.transformOrigin = ""; baseIcons.pin = null; baseIconsDraw(); });
  }
  if (process.env.ONLY_NOW) { console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close(); return; } /* ONLY_NOW=1: just the game's own look at ZOOMS_NOW (v1943+: the real flat icons / pins) */
  /* proposed looks, painted over the live map: one-colour icons made from the art in a canvas (no new picture files) */
  const COL = { mine: [255, 200, 70], ally: [80, 150, 255], other: [175, 182, 192] };
  await P.evaluate((COL) => {
    window.__tintCache = {};
    window.__tint = (src, rgb) => new Promise((res) => { const key = src + rgb; if (__tintCache[key]) return res(__tintCache[key]); const im = new Image(); im.onload = () => {
      const W = 120, H = Math.round(120 * im.naturalHeight / im.naturalWidth), c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); x.drawImage(im, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { const L = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255, k = 0.42 + 0.95 * Math.pow(L, 0.8); p[i] = Math.min(255, rgb[0] * k); p[i + 1] = Math.min(255, rgb[1] * k); p[i + 2] = Math.min(255, rgb[2] * k); }
      x.putImageData(d, 0, 0); __tintCache[key] = c.toDataURL(); res(__tintCache[key]); }; im.src = src; });
    window.__side = (id) => id === game.state.homeTileId ? "mine" : isAlly(occupiedTileIds[id]) ? "ally" : "other";
    window.__COL = COL;
  }, COL);
  const ZF = +(process.env.ZFLAT || 0.32), ZP = +(process.env.ZPIN || 0.2);
  for (const mode of ["own", "shared"]) {
    await goZoom(ZF);
    await P.evaluate(async (mode) => {
      const h = mapTileById(game.state.map, game.state.homeTileId), w = document.getElementById("mapworld"); document.querySelectorAll(".mock-flat").forEach((e) => e.remove());
      const ids = Object.keys(occupiedTileIds).concat([game.state.homeTileId]).filter((id, i, a) => a.indexOf(id) === i);
      for (const id of ids) {
        const [tx, ty] = id.split(",").map(Number); if (Math.abs(tx - h.x) > 40 || Math.abs(ty - h.y) > 40) continue;
        const side = __side(id), sk = id === game.state.homeTileId ? myCitySkinId() : citySkinIdAt(id), src = (CITY_SKINS[mode === "own" ? sk : "castle"] || CITY_SKINS.tower).src;
        const url = await __tint(src, __COL[side]), p = tileCenterPx({ x: tx, y: ty }), el = document.createElement("img"); el.className = "mock-flat"; el.src = url;
        const wpx = side === "mine" ? 38 : 30; el.style.cssText = "position:absolute;left:" + (p.x - wpx / 2) + "px;top:" + (p.y - wpx * 0.78) + "px;width:" + wpx + "px;z-index:" + (20000 + tx + ty) + ";filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.65));pointer-events:none";
        w.appendChild(el);
      }
      const st = document.getElementById("mockHide") || document.head.appendChild(Object.assign(document.createElement("style"), { id: "mockHide" }));
      st.textContent = "#mapworld .tile.mycity, #mapworld .tile.othercity, #mapworld .bw2, #mapworld [class*=water] { visibility:hidden !important; }";
    }, mode);
    await label("NEW 1 - zoom " + ZF + ": flat icons (" + (mode === "own" ? "each base's own shape" : "one shared castle") + ")"); await P.waitForTimeout(800);
    await P.screenshot({ path: path.join(OUT, "new_flat_" + mode + ".png") });
    await P.evaluate(() => { document.querySelectorAll(".mock-flat").forEach((e) => e.remove()); const st = document.getElementById("mockHide"); if (st) st.textContent = ""; });
  }
  await goZoom(ZP);
  await P.evaluate(() => {
    const h = mapTileById(game.state.map, game.state.homeTileId), w = document.getElementById("mapworld"); document.querySelectorAll(".mock-pin").forEach((e) => e.remove());
    const pin = (fill, stroke) => '<svg width="14" height="19" viewBox="0 0 34 44"><path d="M17 43C17 43 3 26 3 16a14 14 0 0 1 28 0c0 10-14 27-14 27z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3"/><circle cx="17" cy="16" r="5.5" fill="rgba(255,255,255,.85)"/></svg>';
    Object.keys(occupiedTileIds).forEach((id) => { if (id === game.state.homeTileId) return; const [tx, ty] = id.split(",").map(Number); if (Math.abs(tx - h.x) > 60 || Math.abs(ty - h.y) > 60) return;
      const side = __side(id), p = tileCenterPx({ x: tx, y: ty }), d = document.createElement("div"); d.className = "mock-pin";
      d.innerHTML = side === "ally" ? pin("#4f96ff", "#123064") : pin("#b8c0cb", "#3a4250");
      d.style.cssText = "position:absolute;left:" + (p.x - 7) + "px;top:" + (p.y - 19) + "px;z-index:" + (30000 + tx + ty) + ";filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.6));pointer-events:none"; w.appendChild(d); });
    const st = document.getElementById("mockHide"); st.textContent = "#mapworld .tile.lod-city { visibility:hidden !important; }";
  });
  await label("NEW 2 - zoom " + ZP + ": map pins (yours = gold crown pin)"); await P.waitForTimeout(800);
  await P.screenshot({ path: path.join(OUT, "new_pins.png") });
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
