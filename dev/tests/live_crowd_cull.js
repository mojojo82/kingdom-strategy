/* v1949 (Harley: 900-ship live crowd, "It barely looks 50. Ive done up to 120 ships with 60fps" with the stress tool): a crowd built like
   dev/load/live_crowd.js (244 bot bases within 100 tiles of yours, 900 march records spread over their 2-20 min trips, 4 ship skins) put straight
   into worldMarches, at the castle zoom. Counts ships drawn vs on screen, march code ms, frame ms. Headless swiftshader (3D is on the CPU here, so
   frame times are inflated - compare before/after only). node dev/tests/live_crowd_cull.js   env GAME (older index.html), Z (zoom, default 0.3) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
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
  await P.fill("#ksE", "lc" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await P.evaluate((Z) => {
    document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world");
    const h = mapTileById(game.state.map, game.state.homeTileId); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const homes = []; let tries = 0; while (homes.length < 244 && tries++ < 20000) { const x = h.x + Math.round((rnd() * 2 - 1) * 100), y = h.y + Math.round((rnd() * 2 - 1) * 100); if (homes.some((o) => Math.abs(o.x - x) < 5 && Math.abs(o.y - y) < 5)) continue; const t = mapTileAt(game.state.map, x, y); if (!t) continue; homes.push({ x, y, id: x + "," + y, owner: "bot_load_" + homes.length }); applyCityRecord(x + "," + y, { owner: "bot_load_" + homes.length, sk: "castle" }); }
    const S = ["voidspire", "voidspire_crimson", "voidspire_gilded", "ghost_galleon"], now = vnow();
    for (let i = 0; i < 900; i++) { const w0 = homes[Math.floor(rnd() * homes.length)], tx = Math.max(1, w0.x + Math.round((rnd() * 2 - 1) * 60)), ty = Math.max(1, w0.y + Math.round((rnd() * 2 - 1) * 60)), tr = 60 + Math.floor(rnd() * 540), st = now - Math.floor(rnd() * 2 * tr * 1000), ar = st + tr * 1000;
      worldMarches["bot_load_x_lm" + i] = { skin: S[i % 4], ownerId: w0.owner, ownerName: "Load Bot", mid: "lm" + i, tileId: tx + "," + ty, homeTileId: w0.id, targetOwner: null, action: rnd() < 0.5 ? "gather" : "attack", travelSec: tr, arriveAt: ar, actionEnd: ar + 5000, returnAt: ar + 5000 + tr * 1000, resolved: true, loadBot: true }; }
    setMapZoom(Z); centerMapOnHome(); renderVisibleTiles();
  }, +(process.env.Z || 0.3));
  await P.waitForTimeout(5000);
  if (process.env.NO3D) await P.evaluate(() => { window.devNoShips3d = true; }); /* NO3D=1: 3D ships off, so frame times show the route arrows (v1950 test) */
  if (process.env.PROBE) console.log("probe", JSON.stringify(await P.evaluate(async () => { /* PROBE=1: how often each map part redraws while the map sits still (3 s) */
    const C = {}, names = ["renderVisibleTiles", "baseIconsDraw", "updateMarchMarkers", "decorRender", "marchGLDraw", "forestRender", "terrainRenderRange", "paintMyPin", "renderTileInfo", "render"];
    names.forEach((n) => { const f = window[n]; if (typeof f !== "function") return; window[n] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { const c = C[n] || (C[n] = { n: 0, ms: 0 }); c.n++; c.ms += performance.now() - a; } }; window[n].__o = f; });
    await new Promise((r) => setTimeout(r, 3000)); names.forEach((n) => { if (window[n] && window[n].__o) window[n] = window[n].__o; });
    const out = {}; Object.keys(C).forEach((k) => out[k] = (C[k].n / 3).toFixed(1) + "/s " + (C[k].ms / 3).toFixed(1) + "ms/s"); out.filtersInMap = Array.from(document.querySelectorAll("#mapworld *")).filter((e) => { const c = getComputedStyle(e); return c.filter !== "none" || (c.boxShadow && c.boxShadow !== "none"); }).length; out.farClass = document.getElementById("mapworld").classList.contains("far"); out.iconCanvas = baseIcons.cv ? baseIcons.cv.width + "x" + baseIcons.cv.height + " (" + baseIcons.list.length + " icons)" : null; return out; })));
  if (process.env.PANEL) { /* PANEL=out.png (v1952): the Map perf panel - numbers, then the switches open with 3 of them on */
    await P.evaluate(() => mapPerfPanel(true)); await P.waitForTimeout(3500); console.log("coords visible", await P.evaluate(() => { const a = document.getElementById("mapCoords").getBoundingClientRect(), b = document.getElementById("mapPerfPanel").getBoundingClientRect(); return b.bottom <= a.top + 1; }));
    console.log("panel", JSON.stringify(await P.evaluate(() => document.querySelector("#mapPerfPanel .mp-lines").innerText)));
    await P.screenshot({ path: process.env.PANEL });
    await P.click("#mapPerfPanel [data-mpa=sw]"); await P.waitForTimeout(300);
    for (const k of ["ships3d", "arrows", "live"]) await P.click('#mapPerfPanel input[data-mpk="' + k + '"]');
    await P.waitForTimeout(2500); console.log("panel switched", JSON.stringify(await P.evaluate(() => ({ off: mapPerfOff, lines: document.querySelector("#mapPerfPanel .mp-lines").innerText, devRowSynced: !!document.querySelector('#devMapPerfRow input[data-mpk="arrows"]:checked'), listeners: Object.keys(marchSrcSubs).length }))));
    await P.screenshot({ path: process.env.PANEL.replace(".png", "_sw.png") });
  }
  if (process.env.SHOT) { await P.waitForTimeout(800); await P.screenshot({ path: process.env.SHOT }); }
  const r = await P.evaluate(async () => {
    const vp = document.getElementById("mapviewport"), orig = marchGLDraw; let cap = []; window.marchGLDraw = function (s) { cap = s; return orig.apply(this, arguments); };
    const t0 = performance.now(); for (let i = 0; i < 3; i++) updateMarchMarkers(false); const jsMs = (performance.now() - t0) / 3; window.marchGLDraw = orig;
    const ships = cap.filter((s) => !s.gun), L = vp.scrollLeft, T = vp.scrollTop, W = vp.clientWidth, H = vp.clientHeight, on = ships.filter((s) => s.ox > L && s.ox < L + W && s.oy > T && s.oy < T + H).length;
    const ft = []; await new Promise((done) => { let i = 0, last = performance.now(); const st = (n) => { if (i) ft.push(n - last); last = n; if (i++ > (window.devNoShips3d ? 40 : 6)) return done(); requestAnimationFrame(st); }; requestAnimationFrame(st); });
    return { build: KS_BUILD, px: +tilePxZ().toFixed(1), shipsDrawn: ships.length, shipsOnScreen: on, markerDivs: document.querySelectorAll("#mapworld .march-marker").length, arrowStrips: document.querySelectorAll("#mapworld .march-path").length, marchJsMsPerFrame: +jsMs.toFixed(1), frameMs: +(ft.reduce((a, b) => a + b, 0) / ft.length).toFixed(0) };
  });
  console.log(JSON.stringify(r));
  if (process.env.PROFILE) { /* PROFILE=1: where the march code's time goes (self time by function over 6 updates, 3D drawing switched off so the CPU-drawn 3D doesn't swamp it) */
    await P.evaluate(() => { window.devNoShips3d = true; });
    const cdp = await ctx.newCDPSession(P); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 100 }); await cdp.send("Profiler.start");
    const ms = await P.evaluate(() => { const t0 = performance.now(); for (let i = 0; i < 6; i++) updateMarchMarkers(false); return (performance.now() - t0) / 6; });
    const { profile } = await cdp.send("Profiler.stop"), self = {}, dt = {}; profile.samples.forEach((id, i) => { dt[id] = (dt[id] || 0) + (profile.timeDeltas[i] || 0); });
    profile.nodes.forEach((nd) => { const k = (nd.callFrame.functionName || "(anon)") + ":" + nd.callFrame.lineNumber; self[k] = (self[k] || 0) + (dt[nd.id] || 0) / 1000; });
    console.log("march ms/update without 3D:", ms.toFixed(1));
    console.log("  timed:", JSON.stringify(await P.evaluate(() => { const tm = (f, n) => { const t0 = performance.now(); for (let i = 0; i < n; i++) f(); return +((performance.now() - t0) / n).toFixed(2); }; const u = tilePxZ() + gapPxZ();
      return { fortGunsList: tm(() => fortGunsList(u), 20), monster3dList: typeof monster3dList === "function" ? tm(() => monster3dList(u), 20) : null, foreignMarchList: tm(() => foreignMarchList(vnow()), 20), updateMarchMarkers: tm(() => updateMarchMarkers(false), 10), fortSeas: FORT_SEAS.length }; }))); console.log("  top:", Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + " " + (v / 6).toFixed(2) + "ms").join(" | "));
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
