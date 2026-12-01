/* v1943 (Harley: Kingshot-style zoom "to help lighten the map"): how heavy the zoomed-out map is with lots of bases. Headless (phone 430x932 @3x), not a phone.
   Puts N bases (default 150) round your base, then at each zoom: elements on the map, ms per renderVisibleTiles while panning, and frame times of a
   60-frame pan. node dev/tests/zoom_lod_perf.js [OUT.json]   env N, ZOOMS (default "0.45,0.33,0.25,0.2,0.15"), GAME (another index.html, e.g. the
   previous version from git show, for a before/after), TRACE=1 (paint / raster / style / layout ms of the pan from a Chrome trace), PROFILE=1, SEA=1 (bases on the sea, with base water) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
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
  await P.fill("#ksE", "zp" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000);
  const nb = await P.evaluate(([N, SEA]) => {
    terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId);
    const sea = SEA; /* SEA=1: leave the bases on the sea (each gets its animated base water, like real coastal / sea bases); default all on land */
    for (let y = h.y - 60; y <= h.y + 60; y++) for (let x = h.x - 60; x <= h.x + 60; x++) if (y >= 0 && x >= 0 && x < n && y < n && Math.hypot(x - h.x, y - h.y) <= 55) terrainArr[y * n + x] = sea ? 0 : 1;
    terrainReindexAll(); terrainRev++; terrainClearAll();
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spots = [[0, 0]], skins = CITY_SKIN_ORDER.slice(); ALLY.my = { aid: "A1", tag: "KS" }; ALLY.index[PLAYER_ID] = ALLY.my; allyIndexLoaded = true;
    let tries = 0, k = 0;
    while (spots.length < N + 1 && tries++ < 20000) {
      const dx = Math.round((rnd() - 0.5) * 70), dy = Math.round((rnd() - 0.5) * 70);
      if (spots.some(([a, c]) => Math.abs(a - dx) < 4 && Math.abs(c - dy) < 4)) continue;
      spots.push([dx, dy]); const own = "bot_perf_" + k; ALLY.index[own] = rnd() < 0.5 ? { aid: "A1", tag: "KS" } : { aid: "B2", tag: "RVN" };
      applyCityRecord((h.x + dx) + "," + (h.y + dy), { owner: own, sk: skins[k % skins.length], bn: "B" + k }); k++;
    }
    renderVisibleTiles(); return spots.length - 1;
  }, [+(process.env.N || 150), !!process.env.SEA]);
  const res = { bases: nb, build: await P.evaluate(() => KS_BUILD), zooms: [] };
  for (const z of (process.env.ZOOMS || "0.45,0.33,0.25,0.2,0.15").split(",").map(Number)) {
    await P.evaluate((z) => { setMapZoom(z); const h = mapTileById(game.state.map, game.state.homeTileId), p = tileCenterPx({ x: h.x, y: h.y }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, z);
    await P.waitForTimeout(3000);
    if (process.env.TRACE) await b.startTracing(P, { categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "cc", "gpu"] });
    const r = await P.evaluate(async () => {
      const vp = document.getElementById("mapviewport"), w = document.getElementById("mapworld"), sx = vp.scrollLeft, sy = vp.scrollTop;
      const els = w.getElementsByTagName("*").length, imgs = w.getElementsByTagName("img").length, baseEls = w.querySelectorAll(".tile.mycity, .tile.othercity, .tile.lod-city, .tile.lod-mine").length;
      const rt = []; for (let i = 0; i < 24; i++) { vp.scrollLeft = sx + (i % 2 ? 60 : -60) * (1 + (i % 3)); const t0 = performance.now(); renderVisibleTiles(); rt.push(performance.now() - t0); }
      vp.scrollLeft = sx; renderVisibleTiles(); await new Promise((r) => setTimeout(r, 500));
      const ft = []; await new Promise((done) => { let i = 0, last = performance.now(); const step = (t) => { if (i > 0) ft.push(t - last); last = t; if (i++ >= 60) return done(); vp.scrollLeft = sx + Math.sin(i / 10) * 140; vp.scrollTop = sy + Math.cos(i / 10) * 90; requestAnimationFrame(step); }; requestAnimationFrame(step); });
      vp.scrollLeft = sx; vp.scrollTop = sy;
      const avg = (a) => +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1), max = (a) => +Math.max.apply(null, a).toFixed(1);
      return { px: +tilePxZ().toFixed(1), lod: mapLod(), elements: els, imgs: imgs, baseEls: baseEls, renderMsAvg: avg(rt.slice(2)), renderMsMax: max(rt.slice(2)), frameMsAvg: avg(ft), frameMsMax: max(ft) };
    });
    if (process.env.TRACE) { /* the whole measured stretch (renders + pan): time in paint, raster, image decode, style + layout */
      const tr = JSON.parse((await b.stopTracing()).toString()), sum = {}, want = { Paint: "paint", RasterTask: "raster", "ImageDecodeTask": "decode", "Decode Image": "decode", UpdateLayoutTree: "style", Layout: "layout", PrePaint: "prepaint", Layerize: "layerize" };
      (tr.traceEvents || tr).forEach((e) => { const k = want[e.name]; if (k && e.ph === "X" && e.dur) sum[k] = (sum[k] || 0) + e.dur / 1000; });
      Object.keys(sum).forEach((k) => { sum[k] = +sum[k].toFixed(0); }); r.traceMs = sum;
    }
    r.zoom = z; res.zooms.push(r); console.log(JSON.stringify(r));
    if (process.env.PROFILE) { /* PROFILE=1: where renderVisibleTiles spends its time (self time by function, top 12) */
      const cdp = await ctx.newCDPSession(P); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 100 }); await cdp.send("Profiler.start");
      await P.evaluate(() => { const vp = document.getElementById("mapviewport"), sx = vp.scrollLeft; for (let i = 0; i < 40; i++) { vp.scrollLeft = sx + (i % 2 ? 60 : -60) * (1 + (i % 3)); renderVisibleTiles(); } vp.scrollLeft = sx; });
      const { profile } = await cdp.send("Profiler.stop"), self = {}, dt = {}; const ids = profile.samples, td = profile.timeDeltas; ids.forEach((id, i) => { dt[id] = (dt[id] || 0) + (td[i] || 0); });
      profile.nodes.forEach((nd) => { const k = (nd.callFrame.functionName || "(anon)") + ":" + nd.callFrame.lineNumber; self[k] = (self[k] || 0) + (dt[nd.id] || 0) / 1000; });
      console.log("  profile", Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + " " + v.toFixed(0) + "ms").join(" | "));
    }
  }
  res.errors = errs.slice(0, 5); if (OUT) fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
