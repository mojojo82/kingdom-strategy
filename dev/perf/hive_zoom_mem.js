/* Harley 5 Dec 2026: "Web version on phone is crashing when zooming out while the screen is over the bot hive". Headless phone 430x932 @3x with touch
   (NOT a phone): the 25-Watchtower STWD-style sea hive from bwgl_mock.js, camera on it, then a two-finger pinch out step by step (fingers down),
   lift, and zoom further out with setMapZoom. MODE=book|old|off picks the base water. At each step: memory of ALL the browser's processes (RSS; headless draws in software, so the drawn
   layers count), the page's JS heap, the composited layers (count + pixels, from the layer tree) and the base-water pictures on the map.
   A sampler records the PEAK memory between steps.   GAME=path (an older copy of the page) node dev/perf/hive_zoom_mem.js OUT.json */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/hive_zoom_mem.json";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--js-flags=--expose-gc"] }), errs = [];
  const DSF = +(process.env.DSF || 3);
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: DSF, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("crash", () => errs.push("PAGE CRASHED"));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "hz" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(2500);
  const hive = await P.evaluate(async (SKIN) => { /* SKIN=id: the hive's skin (default the Watchtower) */ /* 5 x 5 Watchtowers on open sea, 3 tiles apart (as bwgl_mock.js) */
    const h = mapTileById(game.state.map, game.state.homeTileId), n = mapSizeTiles(), sea = (x, y) => { for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) if (terrainAt(x + dx, y + dy) > 0) return false; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const t = mapTileAt(game.state.map, x + i * 3, y + j * 3); if (!t || t.type !== "empty") return false; } return true; };
    let c = null; for (let r = 12; r < 500 && !c; r += 3) for (let a = 0; a < 48 && !c; a++) { const x = Math.round(h.x + r * Math.cos(a / 48 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 48 * 6.283)); if (x > 12 && y > 12 && x < n - 12 && y < n - 12 && sea(x, y)) c = { x, y }; }
    if (!c) return null; const ids = [], MIX = SKIN === "mix" ? CITY_SKIN_ORDER.filter((q) => CITY_SKINS[q]) : null, skOf = (k) => MIX ? MIX[k % MIX.length] : SKIN; let k = 0; /* v2056: SKIN=mix - every base a different skin, like a real bot hive (bots pick random skins) */
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const id = (c.x + i * 3) + "," + (c.y + j * 3); ids.push(id);
      await cloudDb.doc(serverPrefix() + "cities/" + tileIdToDocId(id)).set({ owner: "bot_hive_" + k, claimedAt: Date.now() - 864e5, sk: skOf(k), bn: "[STWD] bot" + k });
      const xy = tileXY(id), pid = Math.floor(xy[0] / PATCH_TILES) + "_" + Math.floor(xy[1] / PATCH_TILES), ref = cloudDb.doc(serverPrefix() + "patches/" + pid), snap = await ref.get(), d = (snap && snap.exists && snap.data()) || { b: {} };
      d.b = d.b || {}; d.b[tileIdToDocId(id)] = { o: "bot_hive_" + k, sk: skOf(k), bn: "[STWD] bot" + k }; await ref.set(d); k++; }
    ids.forEach((id, i) => { try { applyCityRecord(id, { owner: "bot_hive_" + i, sk: skOf(i), bn: "[STWD] bot" + i }); } catch (e) {} });
    return { c, ids };
  }, process.env.SKIN || "tower");
  if (!hive) { console.log("no sea spot"); await b.close(); return; }
  if (+process.env.NOANIM) await P.evaluate(() => { for (const k in CITY_FLAGS) delete CITY_FLAGS[k]; CITY_PORTAL_MIN_ZOOM = 99; renderVisibleTiles(); }); /* NOANIM=1: no waving flags, no turning portal */
  const MODE = process.env.MODE || "book"; /* book = v2025 flip-book water, old = glow + 3 rings, off = no base water (Dev Tools switches) */
  if (process.env.PATCH) await P.addScriptTag({ content: fs.readFileSync(process.env.PATCH, "utf8") }); /* PATCH=file.js: a candidate fix run in the page */
  await P.evaluate((mode) => { baseWaterOn = mode !== "off"; if (typeof BW_BOOK === "object") BW_BOOK.on = mode === "book"; if (typeof baseWaterSheets === "object") baseWaterSheets = {}; renderVisibleTiles(); }, MODE);
  /* memory of all the browser's processes; a sampler keeps the peak */
  const procsOf = () => { const all = {}; for (const d of fs.readdirSync("/proc")) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync("/proc/" + d + "/stat", "utf8"), r = st.slice(st.lastIndexOf(")") + 2).split(" "); all[d] = r[1]; } catch (e) {} }
    const out = new Set([String(process.pid)]); let grew = true; while (grew) { grew = false; for (const k in all) if (!out.has(k) && out.has(all[k])) { out.add(k); grew = true; } } return out; };
  const rss = () => { let kb = 0; procsOf().forEach((k) => { try { const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync("/proc/" + k + "/status", "utf8")); if (m) kb += +m[1]; } catch (e) {} }); return Math.round(kb / 1024); };
  let peak = 0; const tick = setInterval(() => { peak = Math.max(peak, rss()); }, 100);
  const cdp = await ctx.newCDPSession(P); await cdp.send("Performance.enable"); let layers = []; cdp.on("LayerTree.layerTreeDidChange", (e) => { if (e.layers) layers = e.layers; }); await cdp.send("LayerTree.enable");
  const heap = async () => { const m = (await cdp.send("Performance.getMetrics")).metrics; const o = {}; m.forEach((x) => (o[x.name] = x.value)); return Math.round(o.JSHeapUsedSize / 1048576); };
  const frame = () => P.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const rows = [];
  const measure = async (label) => { await frame(); await P.waitForTimeout(700);
    const L = layers.filter((l) => l.drawsContent), big = L.filter((l) => l.width * l.height * DSF * DSF > 20e6), px = L.filter((l) => !big.includes(l)).reduce((s, l) => s + l.width * l.height, 0); /* the map-sized layers are only drawn where they show - left out of the sum */
    const pg = await P.evaluate(() => { const w = document.getElementById("mapworld"); return { zoom: +mapZoom.toFixed(3), tilePx: +tilePxZ().toFixed(1), lod: mapLod(), bases: w.querySelectorAll(".tile.mycity, .tile.othercity").length,
      water: w.querySelectorAll(".city-water2").length, waterBooks: w.querySelectorAll(".bw-book").length, imgs: w.querySelectorAll("img").length,
      sheets: Object.keys(typeof baseWaterSheets === "object" && baseWaterSheets ? baseWaterSheets : {}).length,
      animMPx: (() => { const seen = new Set(); let a = 0; document.getAnimations().forEach((an) => { const t = an.effect && an.effect.target; if (!t || seen.has(t) || !t.closest || !t.closest("#mapworld")) return; seen.add(t); const r = t.getBoundingClientRect(); a += r.width * r.height; }); return +(a * devicePixelRatio * devicePixelRatio / 1e6).toFixed(2); })() }; }); /* animMPx: the moving pictures' own size (each is its own layer) */
    const cpuT = () => { let t = 0; procsOf().forEach((k) => { try { const st = fs.readFileSync("/proc/" + k + "/stat", "utf8"), r = st.slice(st.lastIndexOf(")") + 2).split(" "); t += +r[11] + +r[12]; } catch (e) {} }); return t; };
    const c0 = cpuT(), w0 = Date.now(), WIN = +(process.env.WIN || 1500);
    const fps = await P.evaluate((WIN) => new Promise((res) => { const t = []; const f = (now) => { t.push(now); if (now - t[0] < WIN) requestAnimationFrame(f); else res(+((t.length - 1) / ((t[t.length - 1] - t[0]) / 1000)).toFixed(1)); }; requestAnimationFrame(f); }), WIN);
    const cpu = +((cpuT() - c0) / ((Date.now() - w0) / 1000)).toFixed(1); /* CPU of all the browser's processes, 100 = one core (headless draws in software) */
    let byKind = null; if (process.env.LIST) { byKind = {}; await cdp.send("DOM.enable").catch(() => {}); for (const l of L) { let nm = "(none)"; if (l.backendNodeId) { try { const d = await cdp.send("DOM.describeNode", { backendNodeId: l.backendNodeId }), at = d.node.attributes || [], g = (k) => { const i = at.indexOf(k); return i >= 0 ? at[i + 1] : ""; }; nm = d.node.nodeName.toLowerCase() + (g("id") ? "#" + g("id") : g("class") ? "." + g("class").split(" ").slice(0, 2).join(".") : (d.node.parentId ? "" : "")); } catch (e) { nm = "gone"; } }
        const o = byKind[nm] || (byKind[nm] = { n: 0, mpx: 0 }); o.n++; o.mpx += l.width * l.height * DSF * DSF / 1e6; }
      byKind = Object.entries(byKind).sort((a, b) => b[1].mpx - a[1].mpx).slice(0, 14).map(([k, v]) => k + " x" + v.n + " " + v.mpx.toFixed(1) + "M");
      if (process.env.LIST === "2") { const top = L.slice().sort((a, b) => b.width * b.height - a.width * a.height).slice(0, 10); for (const l of top) { let why = [], who = "";
          try { why = (await cdp.send("LayerTree.compositingReasons", { layerId: l.layerId })).compositingReasonIds || []; } catch (e) {}
          if (l.backendNodeId) { try { const r = await cdp.send("DOM.resolveNode", { backendNodeId: l.backendNodeId }); const o = await cdp.send("Runtime.callFunctionOn", { objectId: r.object.objectId, returnByValue: true,
              functionDeclaration: "function(){ var e=this, s=[]; for (var i=0;i<4&&e&&e.tagName;i++,e=e.parentElement) s.push(e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ').slice(0,2).join('.'):'')); return s.join(' < ')+' | style:'+(this.getAttribute&&(this.getAttribute('style')||'').slice(0,90)); }" }); who = o.result.value; } catch (e) { who = "?"; } }
          byKind.push("  LAYER " + Math.round(l.width) + "x" + Math.round(l.height) + " " + (l.width * l.height * DSF * DSF / 1e6).toFixed(1) + "M [" + why.join(",") + "] " + who); } } } /* v2056: LIST=1 - which elements the layers belong to */
    const row = Object.assign({ label, fps, cpu, rssMB: rss(), peakMB: peak, heapMB: await heap(), layers: L.length, bigLayers: big.length, layerMPx: +(px * DSF * DSF / 1e6).toFixed(1) }, pg, byKind ? { byKind } : {}); rows.push(row); console.log(JSON.stringify(row)); peak = 0; };
  const go = async () => { await P.evaluate((c) => centerMapOnTile(c.x + "," + c.y), hive.c); await P.waitForTimeout(3500); };
  const touch = (type, d) => P.evaluate(([type, d]) => { const vp = document.getElementById("mapviewport"), r = vp.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const t = (id, x) => new Touch({ identifier: id, target: vp, clientX: x, clientY: cy }), list = type === "touchend" ? [] : [t(1, cx - d / 2), t(2, cx + d / 2)];
    vp.dispatchEvent(new TouchEvent(type, { touches: list, targetTouches: list, changedTouches: list.length ? list : [t(1, cx - d / 2), t(2, cx + d / 2)], bubbles: true, cancelable: true })); }, [type, d]);
  await go(); await P.waitForTimeout(3000); await measure("over hive, normal zoom");
  if (process.env.SHOT) { for (const T of [0.3, 0.9]) { /* SHOT=prefix: animations paused at the same moment, for comparing two versions' look */
      await P.evaluate((T) => { document.getAnimations().forEach((a) => { try { a.pause(); a.currentTime = T * 1000; } catch (e) {} }); }, T); await frame(); await P.waitForTimeout(400);
      await P.screenshot({ path: process.env.SHOT + "_" + T + ".png", clip: { x: 65, y: 250, width: 300, height: 400 } }); }
    await P.evaluate(() => { document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }); });
    if (process.env.PATCH2) { await P.addScriptTag({ content: fs.readFileSync(process.env.PATCH2, "utf8") }); await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(2500); /* the same view again with a candidate fix */
      for (const T of (process.env.SHOTT || "0.3,0.9").split(",").map(Number)) { await P.evaluate((T) => { document.getAnimations().forEach((a) => { try { a.pause(); a.currentTime = T * 1000; } catch (e) {} }); }, T); await frame(); await P.waitForTimeout(400);
        await P.screenshot({ path: process.env.SHOT + "_" + T + "_b.png", clip: { x: 65, y: 250, width: 300, height: 400 } }); }
      await P.evaluate(() => { document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }); }); } }
  if (process.env.JANK) { /* v2056: JANK=1 - frame times while a pinch starts and goes out (fingers down), then the lift; worst and average frame */
    const res = []; for (let rep = 0; rep < 3; rep++) { await P.evaluate(() => { window.__fr = []; let last = performance.now(); const f = (t) => { window.__fr.push(t - last); last = t; if (window.__fr.length < 400) window.__frRaf = requestAnimationFrame(f); }; window.__frRaf = requestAnimationFrame(f); });
      await P.waitForTimeout(300); await touch("touchstart", 300); for (const f of [0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5]) { await touch("touchmove", 300 * f); await P.waitForTimeout(60); }
      await P.waitForTimeout(300); const mid = await P.evaluate(() => window.__fr.length); await touch("touchend", 0); await P.waitForTimeout(1200);
      const fr = await P.evaluate(() => { cancelAnimationFrame(window.__frRaf); return window.__fr; }); const pin = fr.slice(4, mid), lift = fr.slice(mid);
      res.push({ pinchMax: Math.round(Math.max(...pin)), pinchAvg: +(pin.reduce((a, b) => a + b, 0) / pin.length).toFixed(1), liftMax: Math.round(Math.max(...lift)) });
      await go(); await P.evaluate(() => { setMapZoom(1); }); await go(); await P.waitForTimeout(1500); }
    console.log(JSON.stringify({ jank: res })); fs.writeFileSync(OUT, JSON.stringify({ jank: res, errors: errs }, null, 1)); clearInterval(tick); await b.close(); return; }
  if (process.env.PATCH2 && !process.env.SHOT) { await P.addScriptTag({ content: fs.readFileSync(process.env.PATCH2, "utf8") }); await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(3000); await measure("same view, candidate fix"); }
  if (process.env.FIRST) { for (let i = 2; i <= +(process.env.FIRST || 1); i++) await measure("over hive, normal zoom #" + i); clearInterval(tick); fs.writeFileSync(OUT, JSON.stringify({ mode: MODE, patch: process.env.PATCH || null, rows, errors: errs }, null, 1)); await b.close(); return; } /* FIRST=n: only the hive at normal zoom, n times */
  /* pinch out with the fingers down, then lift; twice (two pinches, like zooming out by hand) */
  for (let pinch = 1; pinch <= 2; pinch++) { const D0 = 300; await touch("touchstart", D0); await frame();
    for (const f of [0.92, 0.84, 0.76, 0.68, 0.6, 0.52, 0.45]) { await touch("touchmove", D0 * f); await frame(); await P.waitForTimeout(120); if (f === 0.76 || f === 0.45) await measure("pinch " + pinch + " fingers down x" + f); }
    await touch("touchend", 0); await P.waitForTimeout(1500); await measure("pinch " + pinch + " lifted"); }
  for (const z of [0.3, 0.2, 0.12, 0.07]) { await P.evaluate((z) => { setMapZoom(z); }, z); await go(); await measure("zoom " + z); }
  clearInterval(tick);
  fs.writeFileSync(OUT, JSON.stringify({ game: process.env.GAME || "test/index.html", mode: MODE, rows, errors: errs }, null, 1)); console.log("page errors", errs.length ? errs.slice(0, 4) : "none"); await b.close();
})();
