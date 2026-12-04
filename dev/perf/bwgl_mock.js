/* v2025 base water (Harley 4 Dec 2026: "definetly the base water. i turned it off and the fps jumped to 64" + his High Seas Hero video).
   Headless (NOT his PC / phone). Same 25-base STWD-style hive as hive_fps.js. Modes: old (glow + 3 rings per base), book (v2025 flip-book), off.
   CPU=1: total CPU + memory of ALL the browser's processes over the hive (headless draws in software, so the drawing counts too), modes interleaved
   (REPS, WIN ms, MODES, ZOOM, VW/VH/DSF screen). SINGLE=1: one base, old vs new pictures + exact-speed frames for a clip (NF frames, CLIPFPS).
   (A one-WebGL-layer version was measured here first: slower headless, dropped.)  node dev/perf/bwgl_mock.js [OUT_DIR] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/bwgl_mock";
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
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "hf" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(2500);
  /* a 5 x 5 hive of Watchtowers on open sea, 3 tiles apart (touching footprints), like the STWD bots */
  const hive = await P.evaluate(async (single) => {
    const h = mapTileById(game.state.map, game.state.homeTileId), n = mapSizeTiles(), sea = (x, y) => { for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) if (terrainAt(x + dx, y + dy) > 0) return false; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const t = mapTileAt(game.state.map, x + i * 3, y + j * 3); if (!t || t.type !== "empty") return false; } return true; }; /* open sea round it; the 25 base tiles themselves empty */
    let c = null; for (let r = 12; r < 200 && !c; r += 3) for (let a = 0; a < 24 && !c; a++) { const x = Math.round(h.x + r * Math.cos(a / 24 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 24 * 6.283)); if (x > 12 && y > 12 && x < n - 12 && y < n - 12 && sea(x, y)) c = { x, y }; }
    if (!c) return null; const names = ["momof3", "THTomas", "JustWolf", "Crazy_Panda", "Olivia", "lena_94", "Olga", "Sam", "Fatima92", "Yuki07", "silentwolf42", "MX_Zoe", "NightShark", "IcePanda4", "angryninja51", "wildslayer39", "Chill_Fox", "SavageSniper", "Josh", "nightowl", "anaxo", "firecaptain", "Mia", "Rex", "Kai"], ids = [];
    let k = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (single && (i || j)) continue; const id = (c.x + i * 3) + "," + (c.y + j * 3); ids.push(id);
      await cloudDb.doc(serverPrefix() + "cities/" + tileIdToDocId(id)).set({ owner: "bot_hive_" + k, claimedAt: Date.now() - 864e5, sk: "tower", bn: "[STWD] " + names[k] });
      /* and in its map patch (the map loads bases by 50 x 50 patch and drops any base its patch doesn't list) */
      const xy = tileXY(id), pid = Math.floor(xy[0] / PATCH_TILES) + "_" + Math.floor(xy[1] / PATCH_TILES), ref = cloudDb.doc(serverPrefix() + "patches/" + pid), snap = await ref.get(), d = (snap && snap.exists && snap.data()) || { b: {} };
      d.b = d.b || {}; d.b[tileIdToDocId(id)] = { o: "bot_hive_" + k, sk: "tower", bn: "[STWD] " + names[k] }; await ref.set(d); k++; }
    ids.forEach((id, i) => { try { applyCityRecord(id, { owner: "bot_hive_" + i, sk: "tower", bn: "[STWD] " + names[i] }); } catch (e) {} });
    return { c, ids };
  }, !!process.env.SINGLE);
  console.log("hive at", JSON.stringify(hive && hive.c));
  const go = async (dx, dy) => { await P.evaluate((a) => { const c = a.c; centerMapOnTile((c.x + a.dx) + "," + (c.y + a.dy)); }, { c: hive.c, dx, dy }); await P.waitForTimeout(3500); };
  const fps = async (ms) => P.evaluate((ms) => new Promise((res) => { const t = []; const f = (now) => { t.push(now); if (now - t[0] < ms) requestAnimationFrame(f); else { const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b); res({ fps: +((t.length - 1) / ((t[t.length - 1] - t[0]) / 1000)).toFixed(1), p95ms: +d[Math.floor(d.length * 0.95)].toFixed(1) }); } }; requestAnimationFrame(f); }), ms);
  const cdp = await ctx.newCDPSession(P); await cdp.send("Performance.enable");
  const metrics = async () => { const m = (await cdp.send("Performance.getMetrics")).metrics; const o = {}; m.forEach((x) => (o[x.name] = x.value)); return o; };
  const look = async (mode) => { /* old = glow + 3 rings (BW_BOOK off), book = v2025 flip-book, off = no base water; the water pictures are made again each time */
    await P.evaluate((mode) => { baseWaterOn = mode !== "off"; if (mode !== "off") { BW_BOOK.on = mode !== "old"; BW_BOOK.css = mode === "css"; baseWaterSheets = {}; } renderVisibleTiles(); }, mode); await P.waitForTimeout(4000); await P.evaluate(() => { if (window.gc) { gc(); gc(); } }); await P.waitForTimeout(1500); }; /* gc: the pictures made for the last mode don't count as memory */
  /* total CPU of ALL the browser's processes (page, compositor, graphics) - headless draws in software, so this counts the drawing too */
  const procs = () => { const all = {}; for (const d of fs.readdirSync("/proc")) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync("/proc/" + d + "/stat", "utf8"), r = st.slice(st.lastIndexOf(")") + 2).split(" "); all[d] = { pp: r[1], t: +r[11] + +r[12] }; } catch (e) {} }
    const root = String(process.pid), out = new Set([root]); let grew = true; while (grew) { grew = false; for (const k in all) if (!out.has(k) && out.has(all[k].pp)) { out.add(k); grew = true; } }
    let t = 0; out.forEach((k) => { if (all[k]) t += all[k].t; }); procs.last = out; return t; };
  const rssMB = () => { let kb = 0; (procs.last || new Set()).forEach((k) => { try { const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync("/proc/" + k + "/status", "utf8")); if (m) kb += +m[1]; } catch (e) {} }); return Math.round(kb / 1024); };
  const cpu = async (label, ms) => { const t0 = procs(), w0 = Date.now(); const r = await fps(ms || +(process.env.WIN || 6000)); const t1 = procs(), w1 = Date.now(); const row = { label, cpu: +((t1 - t0) / ((w1 - w0) / 1000)).toFixed(1), fps: r.fps, p95ms: r.p95ms, rssMB: rssMB() };
    Object.assign(row, await P.evaluate(() => ({ layersMoving: document.querySelectorAll("#mapworld .bw-ring, #mapworld .bw-book canvas, #mapworld .bw-book > span").length, waterBoxes: document.querySelectorAll("#mapworld .city-water2").length })));
    console.log(JSON.stringify(row)); return row; };
  const shoot = async (name, clip) => P.screenshot({ path: path.join(OUT, name), type: "jpeg", quality: 88, clip });
  /* frames at an exact speed (CLIPFPS a second of game time): CSS animations paused + set, the GL water's clock fixed, then a picture */
  const frames = async (tag, clip, n) => { const F = +(process.env.CLIPFPS || 15); for (let i = 0; i < n; i++) {
      await P.evaluate((T) => { document.getAnimations().forEach((a) => { try { a.pause(); a.currentTime = T * 1000; } catch (e) {} }); }, i / F);
      await P.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await shoot(tag + "_" + String(i).padStart(3, "0") + ".jpg", clip); }
    await P.evaluate(() => { document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }); }); };
  fs.mkdirSync(OUT, { recursive: true }); const rows = [];
  await go(0, 0); await P.waitForTimeout(3000);
  if (process.env.CPU) { /* old / new / off, each twice, interleaved */
    const R = []; if (process.env.ZOOM) { await P.evaluate((z) => setMapZoom(z), +process.env.ZOOM); await go(0, 0); } await P.waitForTimeout(3000);
    for (let rep = 0; rep < +(process.env.REPS || 2); rep++) for (const mode of (process.env.MODES || "old,book,off").split(",")) { await look(mode); R.push(await cpu(mode + " #" + (rep + 1))); }
    if (process.env.SHOTS) for (const mode of ["old", "book"]) { await look(mode); await shoot("hive_" + mode + "_" + (process.env.VW || 430) + ".jpg"); }
    await go(30, 0); await look("book"); R.push(await cpu("away, no bases"));
    fs.writeFileSync(path.join(OUT, "cpu_" + (process.env.VW || 430) + ".json"), JSON.stringify(R, null, 1)); console.log("page errors", errs.length ? errs.slice(0, 4) : "none"); await b.close(); return; }
  if (process.env.SINGLE) { /* one base on open sea, close (the zoom of Harley's High Seas Hero video) and at the normal zoom */
    const shots = async (tag, zoom) => { await P.evaluate((a) => { setMapZoom(a.z); centerMapOnTile(a.c.x + "," + a.c.y); }, { c: hive.c, z: zoom }); await P.waitForTimeout(3000);
      const r = await P.evaluate(() => { let best = null, bd = 1e9; document.querySelectorAll("#mapworld .city-water2").forEach((e) => { const q = e.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - 215, q.top + q.height / 2 - 466); if (q.width && d < bd) { bd = d; best = { x: q.left, y: q.top, w: q.width, h: q.height }; } }); return best; });
      const cw = Math.min(430, Math.round(r.w * 1.9)), ch = Math.min(932, Math.round(r.h * 1.6)), cb = { x: Math.max(0, Math.round(r.x + r.w / 2 - cw / 2)), y: Math.max(0, Math.round(r.y + r.h * 0.62 - ch / 2)), width: cw, height: ch };
      cb.width = Math.min(cb.width, 430 - cb.x); cb.height = Math.min(cb.height, 932 - cb.y); console.log(tag, "box", JSON.stringify(cb), "tile px", await P.evaluate(() => tilePxZ()));
      await look("old"); await shoot(tag + "_old.jpg", cb); await frames(tag + "_oldf", cb, +(process.env.NF || 36));
      await look(process.env.NEWMODE || "book"); await shoot(tag + "_new.jpg", cb); await frames(tag + "_newf", cb, +(process.env.NF || 36)); };
    await P.evaluate(() => document.querySelectorAll("#mapMailBtn, #mapIdleBtn, #ksEvDock, .map-side, #mapLeftDock, #mapRightDock").forEach((e) => (e.style.visibility = "hidden")));
    await shots("single_close", +(process.env.ZC || 2.6)); await shots("single_norm", 1);
    console.log("page errors", errs.length ? errs.slice(0, 4) : "none"); await b.close(); return; }
  console.log("set CPU=1 or SINGLE=1"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
