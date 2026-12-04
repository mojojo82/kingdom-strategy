/* Sea ripples (whitecaps) mockup + cost (Harley 4 Dec 2026: "analyse the high seas hero ones. if we can inch closer to that look and simultaneously
   save memory or performance thats a win"). Headless, NOT a phone. Empty open sea, map still. Modes: now (WHITECAPS as in the game), hsh (smaller,
   thinner, bluer, shorter-lived, more of them, smaller pictures), off. CPU of all browser processes (8 s, interleaved), picture memory, and
   screenshots at real speed for a clip.  node dev/perf/whitecap_mock.js [OUT_DIR] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/wc_mock";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--enable-gpu-rasterization", "--ignore-gpu-blocklist", "--js-flags=--expose-gc"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: +(process.env.VW || 430), height: +(process.env.VH || 932) }, deviceScaleFactor: +(process.env.DSF || 1) });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); const videoT0 = Date.now(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "hf" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(2500);
  /* a 5 x 5 hive of Watchtowers on open sea, 3 tiles apart (touching footprints), like the STWD bots */
  await P.evaluate(() => { const ob = baseWaterBuild; window.__bwT = []; baseWaterBuild = function (m, im) { const t = performance.now(); ob(m, im); window.__bwT.push({ src: (im.src || "").slice(-40), ms: +(performance.now() - t).toFixed(1), book: !!m.bookC || !!m.bookUrl }); }; });
  const hive = await P.evaluate(async (single) => { const SK = ["tower", "skybastion", "fortress6", "castle", "pirate", "titan"];
    const h = mapTileById(game.state.map, game.state.homeTileId), n = mapSizeTiles(), sea = (x, y) => { for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) if (terrainAt(x + dx, y + dy) > 0) return false; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const t = mapTileAt(game.state.map, x + i * 3, y + j * 3); if (!t || t.type !== "empty") return false; } return true; }; /* open sea round it; the 25 base tiles themselves empty */
    let c = null; for (let r = 12; r < 200 && !c; r += 3) for (let a = 0; a < 24 && !c; a++) { const x = Math.round(h.x + r * Math.cos(a / 24 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 24 * 6.283)); if (x > 12 && y > 12 && x < n - 12 && y < n - 12 && sea(x, y)) c = { x, y }; }
    if (!c) return null; const names = ["momof3", "THTomas", "JustWolf", "Crazy_Panda", "Olivia", "lena_94", "Olga", "Sam", "Fatima92", "Yuki07", "silentwolf42", "MX_Zoe", "NightShark", "IcePanda4", "angryninja51", "wildslayer39", "Chill_Fox", "SavageSniper", "Josh", "nightowl", "anaxo", "firecaptain", "Mia", "Rex", "Kai"], ids = [];
    let k = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (true) continue; /* no bases: empty sea */ const id = (c.x + i * 3) + "," + (c.y + j * 3); ids.push(id);
      await cloudDb.doc(serverPrefix() + "cities/" + tileIdToDocId(id)).set({ owner: "bot_hive_" + k, claimedAt: Date.now() - 864e5, sk: SK[k % SK.length], bn: "[STWD] " + names[k] });
      /* and in its map patch (the map loads bases by 50 x 50 patch and drops any base its patch doesn't list) */
      const xy = tileXY(id), pid = Math.floor(xy[0] / PATCH_TILES) + "_" + Math.floor(xy[1] / PATCH_TILES), ref = cloudDb.doc(serverPrefix() + "patches/" + pid), snap = await ref.get(), d = (snap && snap.exists && snap.data()) || { b: {} };
      d.b = d.b || {}; d.b[tileIdToDocId(id)] = { o: "bot_hive_" + k, sk: SK[k % SK.length], bn: "[STWD] " + names[k] }; await ref.set(d); k++; }
    ids.forEach((id, i) => { try { applyCityRecord(id, { owner: "bot_hive_" + i, sk: SK[i % SK.length], bn: "[STWD] " + names[i] }); } catch (e) {} });
    return { c, ids };
  }, !!process.env.SINGLE);
  console.log("open sea at", JSON.stringify(hive && hive.c));
  fs.mkdirSync(OUT, { recursive: true });
  const NOW = await P.evaluate(() => JSON.stringify(Object.assign({ px: 160 }, WHITECAPS))), FOAM0 = await P.evaluate(() => SEA_FOAM_N.max); /* the game's own settings = "now" */ /* px: the game's default frame width */
  const HSH = JSON.parse(process.env.HSH || '{"size":1.0,"thin":7,"px":100,"frames":24,"life":1.5,"gap":0.5,"count":14,"drift":0.15,"opacity":0.62,"col":"#c4ecf8","breakup":0.9,"soft":0.16,"crumble":0.8}');
  const EXTRA = JSON.parse(process.env.EXTRA || "{}"), MODES = (process.env.MODES || "now,hsh,off").split(",");
  const mode = async (m) => { await P.evaluate((a) => { Object.assign(WHITECAPS, JSON.parse(a.now)); if (a.m === "hsh") Object.assign(WHITECAPS, a.hsh); if (a.extra[a.m]) Object.assign(WHITECAPS, a.hsh, a.extra[a.m]);
      whitecapsOn = a.m !== "off" && !(a.extra[a.m] || {}).nocaps; wcap.els.forEach((e) => e.remove()); wcap.els = []; wcap.strips = []; wcap.building = false; whitecapSync();
      const fo = (a.extra[a.m] || {}).foam; SEA_FOAM_N.max = a.m === "off" ? 0 : fo != null ? fo : a.foam0; seaFoam.els.forEach((e) => e.remove()); seaFoam.els = []; seaFoamTick(); }, { m, now: NOW, hsh: HSH, extra: EXTRA, foam0: FOAM0 });
    await P.waitForTimeout(5000); await P.evaluate(() => { whitecapSync(); if (window.gc) { gc(); gc(); } }); await P.waitForTimeout(2500); };
  const procs = () => { const all = {}; for (const d of fs.readdirSync("/proc")) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync("/proc/" + d + "/stat", "utf8"), r = st.slice(st.lastIndexOf(")") + 2).split(" "); all[d] = { pp: r[1], t: +r[11] + +r[12] }; } catch (e) {} }
    const root = String(process.pid), out = new Set([root]); let grew = true; while (grew) { grew = false; for (const k in all) if (!out.has(k) && out.has(all[k].pp)) { out.add(k); grew = true; } }
    let t = 0; out.forEach((k) => { if (all[k]) t += all[k].t; }); return t; };
  const info = () => P.evaluate(() => { const C = WHITECAPS, W = C.px || 160, H = Math.max(6, Math.round(W / C.thin)); const px = wcap.strips.reduce((s, st) => s + st.N * W * H, 0);
    const els = wcap.els.filter((e) => +e.style.opacity > 0), area = els.reduce((s, e) => s + e.offsetWidth * e.offsetHeight, 0);
    return { foam_streaks: seaFoam.els.filter((e) => e.style.display !== "none").length, animations: document.getAnimations().length, ripples_alive: wcap.els.length, picturesKB: Math.round(px * 4 / 1024), frame_px: [W, H], frames: C.frames, variants: wcap.strips.length, onScreenBox_cssPx: els.length ? [els[0].offsetWidth, els[0].offsetHeight] : null, totalBoxArea_cssPx2: area }; });
  const R = [];
  await P.evaluate((c) => { setMapZoom(1); centerMapOnTile(c.x + "," + c.y); }, hive.c);
  await P.waitForTimeout(4000);
  if (!process.env.CLIP_ONLY && !process.env.REC) for (let rep = 0; rep < 3; rep++) for (const m of MODES) { await mode(m); const t0 = procs(), w0 = Date.now(); await P.waitForTimeout(8000);
    const row = Object.assign({ mode: m, cpu: +((procs() - t0) / ((Date.now() - w0) / 1000)).toFixed(1) }, await info()); R.push(row); console.log(JSON.stringify(row)); }
  /* clip: screenshots as fast as possible, with their times, for a real-speed video */
  if (process.env.REC) { /* real-speed frames from the browser's own screencast (device pixels), with their times */
    const cdp = await ctx.newCDPSession(P); let cur = null, n = 0; const times = {};
    cdp.on("Page.screencastFrame", async (f) => { try { await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }); } catch (e) {}
      if (!cur) return; const k = cur + "_" + String(n++).padStart(4, "0"); fs.writeFileSync(path.join(OUT, "sc_" + k + ".jpg"), Buffer.from(f.data, "base64")); (times[cur] = times[cur] || []).push([k, f.metadata.timestamp]); });
    for (const [z, tag] of [[1, "z1"], [2.2, "z22"]]) { await P.evaluate((a) => { setMapZoom(a.z); centerMapOnTile(a.c.x + "," + a.c.y); }, { z, c: hive.c }); await P.waitForTimeout(3000);
      for (const m of (process.env.CLIPMODES || "now,hsh").split(",")) { await mode(m); cur = tag + "_" + m; n = 0;
        await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, everyNthFrame: 2, maxWidth: 430 * +(process.env.DSF || 1), maxHeight: 932 * +(process.env.DSF || 1) }); await P.waitForTimeout(+(process.env.CLIPMS || 7000)); await cdp.send("Page.stopScreencast"); cur = null; } }
    fs.writeFileSync(path.join(OUT, "sc_times.json"), JSON.stringify(times)); Object.keys(times).forEach((k) => console.log("frames", k, times[k].length)); await b.close(); return; }
  for (const [z, tag] of [[1, "z1"], [2.2, "z22"]]) { await P.evaluate((a) => { setMapZoom(a.z); centerMapOnTile(a.c.x + "," + a.c.y); }, { z, c: hive.c }); await P.waitForTimeout(3000);
    for (const m of ["now", "hsh"]) { await mode(m); const T = []; const t0 = Date.now();
      for (let i = 0; Date.now() - t0 < +(process.env.CLIPMS || 6000); i++) { await P.screenshot({ path: path.join(OUT, `clip_${tag}_${m}_${String(i).padStart(3, "0")}.jpg`), type: "jpeg", quality: 85, clip: { x: 0, y: 170, width: 430, height: 560 } }); T.push(Date.now() - t0); }
      fs.writeFileSync(path.join(OUT, `clip_${tag}_${m}_times.json`), JSON.stringify(T)); console.log("clip", tag, m, T.length, "frames"); } }
  fs.writeFileSync(path.join(OUT, "whitecap_mock.json"), JSON.stringify(R, null, 1));
  console.log("page errors", errs.length ? errs.slice(0, 4) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
