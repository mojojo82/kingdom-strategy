/* v1982 (Harley: "lord rush updates cities icons live without letting go of the pinch zoom"): pinch the world map with the fingers still down and check
   the bases change stage mid-pinch (full art -> flat castle -> pin, and back), with screenshots at each step. Then a pinch that starts at the flat
   castles and zooms in: the full art drawn on the icon canvas must sit where the map's own base pictures land after the fingers lift (measured).
   Pinches are synthetic touch events on the map (two fingers), headless phone 430x932 @3x - NOT a phone. 150 bases round yours (like zoom_lod_perf.js).
   node dev/tests/pinch_live_lod.js OUTDIR   (GAME=path runs an older copy for a before shot) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "pl" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000); info.build = await P.evaluate(() => KS_BUILD);
  info.bases = await P.evaluate(() => {
    terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId);
    for (let y = h.y - 60; y <= h.y + 60; y++) for (let x = h.x - 60; x <= h.x + 60; x++) if (y >= 0 && x >= 0 && x < n && y < n && Math.hypot(x - h.x, y - h.y) <= 55) terrainArr[y * n + x] = 1;
    terrainReindexAll(); terrainRev++; terrainClearAll();
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spots = [[0, 0]], skins = CITY_SKIN_ORDER.slice(); ALLY.my = { aid: "A1", tag: "KS" }; ALLY.index[PLAYER_ID] = ALLY.my; allyIndexLoaded = true;
    let tries = 0, k = 0;
    while (spots.length < 151 && tries++ < 20000) {
      const dx = Math.round((rnd() - 0.5) * 70), dy = Math.round((rnd() - 0.5) * 70);
      if (spots.some(([a, c]) => Math.abs(a - dx) < 4 && Math.abs(c - dy) < 4)) continue;
      spots.push([dx, dy]); const own = "bot_pl_" + k; ALLY.index[own] = rnd() < 0.5 ? { aid: "A1", tag: "KS" } : { aid: "B2", tag: "RVN" };
      applyCityRecord((h.x + dx) + "," + (h.y + dy), { owner: own, sk: skins[k % skins.length], bn: "B" + k }); k++;
    }
    renderVisibleTiles(); return spots.length - 1;
  });
  const goZoom = (z) => P.evaluate((z) => { setMapZoom(z); const h = mapTileById(game.state.map, game.state.homeTileId), p = tileCenterPx(h), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, z);
  /* two fingers round the middle of the map; d = their distance */
  const touch = (type, d) => P.evaluate(([type, d]) => { const vp = document.getElementById("mapviewport"), r = vp.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const t = (id, x) => new Touch({ identifier: id, target: vp, clientX: x, clientY: cy }), list = type === "touchend" ? [] : [t(1, cx - d / 2), t(2, cx + d / 2)];
    vp.dispatchEvent(new TouchEvent(type, { touches: list, targetTouches: list, changedTouches: list.length ? list : [t(1, cx - d / 2), t(2, cx + d / 2)], bubbles: true, cancelable: true })); }, [type, d]);
  const frame = () => P.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const state = () => P.evaluate(() => { const w = document.getElementById("mapworld"), cv = document.getElementById("baseIcons");
    return { zoomNow: +mapZoom.toFixed(3), pinchF: baseIcons.pin ? +baseIcons.pin.f.toFixed(3) : null, effTilePx: baseIcons.pin ? +(tilePxZ() * baseIcons.pin.f).toFixed(1) : +tilePxZ().toFixed(1),
      artHidden: w.classList.contains("pinchflat"), artEls: w.querySelectorAll(".tile.mycity, .tile.othercity").length, canvasShown: !!(cv && cv.style.display !== "none"),
      crownPin: (() => { const e = document.getElementById("myPin"); return !!(e && e.style.display !== "none"); })() }; });
  const shot = async (name, k) => { await frame(); await P.waitForTimeout(250); info[k || name] = await state(); await P.screenshot({ path: path.join(OUT, name + ".png") }); };
  /* drawn pictures on the icon canvas (to compare where the full art lands) */
  await P.evaluate(() => { window.__draws = []; const o = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (im) { if (this.canvas.id === "baseIcons" && arguments.length === 5) window.__draws.push({ w: im.width, x: arguments[1], y: arguments[2], dw: arguments[3], dh: arguments[4] }); return o.apply(this, arguments); }; });

  /* 1) start at full art (zoom 0.45 = 13.5 px tiles), pinch out step by step without lifting, then back in */
  await goZoom(0.45); await P.waitForTimeout(2500); await shot("1_art_start");
  const D0 = 240; await touch("touchstart", D0); await frame();
  for (const f of [0.95, 0.9, 0.85]) { await touch("touchmove", D0 * f); await frame(); }
  await shot("2_pinching_art_f085");
  for (const f of [0.8, 0.75]) { await touch("touchmove", D0 * f); await frame(); }
  await shot("3_pinching_flat_f075");
  for (const f of [0.6, 0.5, 0.4, 0.35]) { await touch("touchmove", D0 * f); await frame(); }
  await shot("4_pinching_pins_f035");
  for (const f of [0.5, 0.7, 0.9, 1.0]) { await touch("touchmove", D0 * f); await frame(); }
  await shot("5_pinching_back_f1");
  await touch("touchend", 0); await P.waitForTimeout(1500); await shot("6_lifted");

  /* 2) start at flat castles (zoom 0.3 = 9 px tiles), zoom in past the cut-off without lifting: full art on the canvas, then lift and compare */
  await goZoom(0.3); await P.waitForTimeout(2500); await shot("7_flat_start");
  await touch("touchstart", D0); await frame();
  for (const f of [1.1, 1.2, 1.3, 1.4, 1.5]) { await touch("touchmove", D0 * f); await frame(); }
  await P.evaluate(() => { window.__draws = []; baseIconsDraw(); });
  await shot("8_pinching_in_art_f15");
  const mine = await P.evaluate(() => { if (!baseIcons.pinList) return { note: "old build - no live stages" }; const h = game.state.homeTileId, it = baseIcons.pinList.find((q) => q.id === h), cv = document.getElementById("baseIcons").getBoundingClientRect();
    const dw = window.__draws.filter((d) => d.w >= 64 && d.dw > 20); /* the full-art pictures drawn this frame */
    const a = cityArtGet(it.src), f = baseIcons.pin.f, T0 = tilePxZ(), C = { x: baseIcons.cx, y: baseIcons.cy }, pin = baseIcons.pin;
    const F = { x: pin.ox + (it.x + it.ax * T0 - pin.ox) * f + pin.tx - C.x, y: pin.oy + (it.y + T0 * (isoCfg.y / 100 - it.ay) - pin.oy) * f + pin.ty - C.y - 2 };
    const m = dw.find((d) => Math.abs(d.x + a.fx * d.dw - F.x) < 0.5 && Math.abs(d.y + a.fy * d.dh - F.y) < 0.5);
    return { artDrawn: dw.length, rect: m ? { left: +(cv.left + m.x).toFixed(1), top: +(cv.top + m.y).toFixed(1), w: +m.dw.toFixed(1), h: +m.dh.toFixed(1) } : null }; });
  await touch("touchend", 0); await P.waitForTimeout(2000); await shot("9_lifted_art");
  mine.after = await P.evaluate(() => { const el = document.querySelector(".tile.mycity .city-icon-img"); if (!el) return null; const r = el.getBoundingClientRect(); return { left: +r.left.toFixed(1), top: +r.top.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; });
  if (mine.rect && mine.after) mine.offsetPx = { left: +(mine.rect.left - mine.after.left).toFixed(1), top: +(mine.rect.top - mine.after.top).toFixed(1), w: +(mine.rect.w - mine.after.w).toFixed(1), h: +(mine.rect.h - mine.after.h).toFixed(1) };
  info.myBaseCanvasVsMap = mine;

  /* 3) frame times of a full pinch out + in (60 steps), fingers down the whole time */
  await goZoom(0.45); await P.waitForTimeout(2000);
  info.pinchFrames = await P.evaluate(async () => { const vp = document.getElementById("mapviewport"), r = vp.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, D0 = 240;
    const ev = (type, d) => { const t = (id, x) => new Touch({ identifier: id, target: vp, clientX: x, clientY: cy }), l = [t(1, cx - d / 2), t(2, cx + d / 2)]; vp.dispatchEvent(new TouchEvent(type, { touches: type === "touchend" ? [] : l, targetTouches: l, changedTouches: l, bubbles: true, cancelable: true })); };
    ev("touchstart", D0); const ft = []; let last = performance.now();
    for (let i = 1; i <= 60; i++) { const f = i <= 30 ? 1 - 0.65 * i / 30 : 0.35 + 0.65 * (i - 30) / 30; ev("touchmove", D0 * f); await new Promise((res) => requestAnimationFrame(res)); const t = performance.now(); ft.push(t - last); last = t; }
    ev("touchend", 0); const avg = ft.reduce((s, x) => s + x, 0) / ft.length; return { frameMsAvg: +avg.toFixed(1), frameMsMax: +Math.max.apply(null, ft).toFixed(1) }; });
  console.log(JSON.stringify(info, null, 1)); console.log("ERRORS", errs.length, errs.slice(0, 5));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
