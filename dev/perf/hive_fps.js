/* Harley 4 Dec 2026: "the fps drops when over this bot hive. is it the base waves? if i move the screen away from them the fps is 60 (web version
   used via pc)". Headless (NOT his PC): 25 Watchtower bases packed on the sea like the STWD bot hive, camera on them, frame rate measured with each
   map layer switched off in turn, plus a far-away view with no bases.  node dev/perf/hive_fps.js [OUT_DIR] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/hive_fps";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "hf" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(2500);
  /* a 5 x 5 hive of Watchtowers on open sea, 3 tiles apart (touching footprints), like the STWD bots */
  const hive = await P.evaluate(async () => {
    const h = mapTileById(game.state.map, game.state.homeTileId), n = mapSizeTiles(), sea = (x, y) => { for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) if (terrainAt(x + dx, y + dy) > 0) return false; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const t = mapTileAt(game.state.map, x + i * 3, y + j * 3); if (!t || t.type !== "empty") return false; } return true; }; /* open sea round it; the 25 base tiles themselves empty */
    let c = null; for (let r = 12; r < 200 && !c; r += 3) for (let a = 0; a < 24 && !c; a++) { const x = Math.round(h.x + r * Math.cos(a / 24 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 24 * 6.283)); if (x > 12 && y > 12 && x < n - 12 && y < n - 12 && sea(x, y)) c = { x, y }; }
    if (!c) return null; const names = ["momof3", "THTomas", "JustWolf", "Crazy_Panda", "Olivia", "lena_94", "Olga", "Sam", "Fatima92", "Yuki07", "silentwolf42", "MX_Zoe", "NightShark", "IcePanda4", "angryninja51", "wildslayer39", "Chill_Fox", "SavageSniper", "Josh", "nightowl", "anaxo", "firecaptain", "Mia", "Rex", "Kai"], ids = [];
    let k = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const id = (c.x + i * 3) + "," + (c.y + j * 3); ids.push(id);
      await cloudDb.doc(serverPrefix() + "cities/" + tileIdToDocId(id)).set({ owner: "bot_hive_" + k, claimedAt: Date.now() - 864e5, sk: "tower", bn: "[STWD] " + names[k] });
      /* and in its map patch (the map loads bases by 50 x 50 patch and drops any base its patch doesn't list) */
      const xy = tileXY(id), pid = Math.floor(xy[0] / PATCH_TILES) + "_" + Math.floor(xy[1] / PATCH_TILES), ref = cloudDb.doc(serverPrefix() + "patches/" + pid), snap = await ref.get(), d = (snap && snap.exists && snap.data()) || { b: {} };
      d.b = d.b || {}; d.b[tileIdToDocId(id)] = { o: "bot_hive_" + k, sk: "tower", bn: "[STWD] " + names[k] }; await ref.set(d); k++; }
    ids.forEach((id, i) => { try { applyCityRecord(id, { owner: "bot_hive_" + i, sk: "tower", bn: "[STWD] " + names[i] }); } catch (e) {} });
    return { c, ids };
  });
  console.log("hive at", JSON.stringify(hive && hive.c));
  const go = async (dx, dy) => { await P.evaluate((a) => { const c = a.c; centerMapOnTile((c.x + a.dx) + "," + (c.y + a.dy)); }, { c: hive.c, dx, dy }); await P.waitForTimeout(3500); };
  const fps = async (ms) => P.evaluate((ms) => new Promise((res) => { const t = []; const f = (now) => { t.push(now); if (now - t[0] < ms) requestAnimationFrame(f); else { const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b); res({ fps: +((t.length - 1) / ((t[t.length - 1] - t[0]) / 1000)).toFixed(1), p50: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1) }); } }; requestAnimationFrame(f); }), ms);
  const cdp = await ctx.newCDPSession(P); await cdp.send("Performance.enable");
  const metrics = async () => { const m = (await cdp.send("Performance.getMetrics")).metrics; const o = {}; m.forEach((x) => (o[x.name] = x.value)); return o; };
  const measure = async (label) => { const a = await metrics(); const r = await fps(5000); const z = await metrics(); const per = (k) => +(((z[k] - a[k]) / (z.Timestamp - a.Timestamp)) * 100).toFixed(1);
    const dom = await P.evaluate(() => ({ rings: document.querySelectorAll("#mapworld .bw-ring").length, water: document.querySelectorAll("#mapworld .city-water2").length, tags: document.querySelectorAll("#mapworld .city-tag").length, walkers: (mapWalk.list || []).length, anims: document.getAnimations().length }));
    const row = Object.assign({ label }, r, { script: per("ScriptDuration"), style: per("RecalcStyleDuration"), layout: per("LayoutDuration"), task: per("TaskDuration") }, dom);
    console.log(JSON.stringify(row)); return row; };
  const css = async (txt) => P.evaluate((txt) => { let s = document.getElementById("__perfcss"); if (!s) { s = document.createElement("style"); s.id = "__perfcss"; document.head.appendChild(s); } s.textContent = txt; }, txt);
  fs.mkdirSync(OUT, { recursive: true }); const rows = [];
  await go(30, 0); rows.push(await measure("away (empty sea, no bases)")); await P.screenshot({ path: path.join(OUT, "away.png") });
  await go(0, 0); await P.waitForTimeout(3000); await P.screenshot({ path: path.join(OUT, "hive.png") });
  rows.push(await measure("hive, everything on"));
  await css("#mapworld .bw-ring{display:none!important}"); rows.push(await measure("hive, no wave rings (glow kept)"));
  await css("#mapworld .city-water2{display:none!important}"); rows.push(await measure("hive, no base water at all"));
  await css("#mapworld .city-water2 .bw-ring ~ .bw-ring{display:none!important}"); rows.push(await measure("hive, 1 wave ring per base"));
  await css(""); rows.push(await measure("hive, everything on (repeat)"));
  await css("#mapworld .bw-ring{display:none!important}"); rows.push(await measure("hive, no wave rings (repeat)"));
  await css(""); await P.evaluate(() => { window.__walk = mapWalkOn; mapWalkOn = false; }); rows.push(await measure("hive, no walking soldiers"));
  await P.evaluate(() => { mapWalkOn = window.__walk; }); await css("#mapworld .city-tag{display:none!important}"); rows.push(await measure("hive, no name tags"));
  await css("#mapworld .city-flags{display:none!important}"); rows.push(await measure("hive, no flags/portals"));
  await css(""); rows.push(await measure("hive, everything on (again)"));
  /* trace: is every frame repainting? (Paint / raster per second) + why animations can't run on the graphics card (Animation compositeFailed) */
  const trace = async (label) => { const ev = [], onData = (d) => { for (const e of d.value) ev.push(e); };
    cdp.on("Tracing.dataCollected", onData);
    await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "blink.animations"] } });
    await P.waitForTimeout(3000); const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r)); await cdp.send("Tracing.end"); await done; cdp.off("Tracing.dataCollected", onData);
    const sum = {}, cnt = {}, fails = {}, painters = {};
    ev.forEach((e) => { const d = e.args && e.args.data; if (e.name === "Paint" && d) { const k = (d.nodeName || d.nodeId || "?") + ""; painters[k] = (painters[k] || 0) + 1; } });
    if (process.env.PAINTERS) console.log(label, "painted nodes (3 s):", JSON.stringify(Object.entries(painters).sort((a, b) => b[1] - a[1]).slice(0, 12)));
    ev.forEach((e) => { if (e.ph === "X" && ["Paint", "RasterTask", "UpdateLayerTree", "Layerize", "PrePaint", "Layout", "Commit"].includes(e.name)) { sum[e.name] = (sum[e.name] || 0) + e.dur / 1000; cnt[e.name] = (cnt[e.name] || 0) + 1; }
      const d = e.args && e.args.data; if (e.name === "Animation" && d && d.compositeFailed) { const k = d.compositeFailed + ":" + (d.unsupportedProperties || []).join("/"); fails[k] = (fails[k] || 0) + 1; } });
    const per3 = (o) => { const r = {}; Object.keys(o).forEach((k) => (r[k] = +(o[k] / 3).toFixed(1))); return r; };
    const out = { label, msPerSec: per3(sum), countPerSec: per3(cnt), compositeFailed: fails }; console.log(JSON.stringify(out)); return out; };
  if (process.env.RAFNAMES) { /* which per-frame callbacks run, and which elements get their style changed every frame */
    console.log("rAF callbacks (2 s):", await P.evaluate(() => new Promise((res) => { const cnt = {}, orig = window.requestAnimationFrame; window.requestAnimationFrame = function (f) { const k = (f && f.name) || ("anon:" + String(f).slice(0, 60).replace(/\s+/g, " ")); cnt[k] = (cnt[k] || 0) + 1; return orig.call(window, f); };
      const mo = new MutationObserver((ms) => ms.forEach((m) => { const t = m.target, k = "mut:" + (t.id ? "#" + t.id : (t.className && t.className.baseVal === undefined ? "." + String(t.className).split(" ")[0] : t.nodeName)) + ":" + (m.attributeName || m.type); cnt[k] = (cnt[k] || 0) + 1; }));
      mo.observe(document.body, { attributes: true, childList: true, subtree: true, characterData: true });
      setTimeout(() => { window.requestAnimationFrame = orig; mo.disconnect(); res(JSON.stringify(Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 14))); }, 2000); })));
  }
  await css(""); rows.push(await trace("hive_on")); await css("#mapworld .bw-ring{display:none!important}"); rows.push(await trace("hive_norings")); await css("");
  await go(30, 0); rows.push(await trace("away"));
  fs.writeFileSync(path.join(OUT, "hive_fps.json"), JSON.stringify(rows, null, 1));
  console.log("errors", errs.length ? errs.slice(0, 4) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
