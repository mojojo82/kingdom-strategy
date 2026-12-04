/* v2027 sea patches: is it really free? (Harley 4 Dec 2026: "test headless. id only use if it really is \"Free\"").
   Headless (software drawing, NOT a phone). Patches on/off live (terrain GL uniform uSeaPat), same page, interleaved:
   1) one sea redraw, timed to the end (gl.finish) - the extra work per redraw;  2) idle over the sea: CPU of all browser processes + redraws;
   3) panning (scrolled a little every frame): CPU + redraws + fps;  4) pictures.  node dev/perf/sea_patch_cost.js [OUT_DIR] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/sea_patch";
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
  await P.evaluate(() => { const ob = baseWaterBuild; window.__bwT = []; baseWaterBuild = function (m, im) { const t = performance.now(); ob(m, im); window.__bwT.push({ src: (im.src || "").slice(-40), ms: +(performance.now() - t).toFixed(1), book: !!m.bookC || !!m.bookUrl }); }; });
  const hive = await P.evaluate(async (single) => { const SK = ["tower", "skybastion", "fortress6", "castle", "pirate", "titan"];
    const h = mapTileById(game.state.map, game.state.homeTileId), n = mapSizeTiles(), sea = (x, y) => { for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) if (terrainAt(x + dx, y + dy) > 0) return false; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const t = mapTileAt(game.state.map, x + i * 3, y + j * 3); if (!t || t.type !== "empty") return false; } return true; }; /* open sea round it; the 25 base tiles themselves empty */
    let c = null; for (let r = 12; r < 200 && !c; r += 3) for (let a = 0; a < 24 && !c; a++) { const x = Math.round(h.x + r * Math.cos(a / 24 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 24 * 6.283)); if (x > 12 && y > 12 && x < n - 12 && y < n - 12 && sea(x, y)) c = { x, y }; }
    if (!c) return null; const names = ["momof3", "THTomas", "JustWolf", "Crazy_Panda", "Olivia", "lena_94", "Olga", "Sam", "Fatima92", "Yuki07", "silentwolf42", "MX_Zoe", "NightShark", "IcePanda4", "angryninja51", "wildslayer39", "Chill_Fox", "SavageSniper", "Josh", "nightowl", "anaxo", "firecaptain", "Mia", "Rex", "Kai"], ids = [];
    let k = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (single && (i || j)) continue; const id = (c.x + i * 3) + "," + (c.y + j * 3); ids.push(id);
      await cloudDb.doc(serverPrefix() + "cities/" + tileIdToDocId(id)).set({ owner: "bot_hive_" + k, claimedAt: Date.now() - 864e5, sk: SK[k % SK.length], bn: "[STWD] " + names[k] });
      /* and in its map patch (the map loads bases by 50 x 50 patch and drops any base its patch doesn't list) */
      const xy = tileXY(id), pid = Math.floor(xy[0] / PATCH_TILES) + "_" + Math.floor(xy[1] / PATCH_TILES), ref = cloudDb.doc(serverPrefix() + "patches/" + pid), snap = await ref.get(), d = (snap && snap.exists && snap.data()) || { b: {} };
      d.b = d.b || {}; d.b[tileIdToDocId(id)] = { o: "bot_hive_" + k, sk: SK[k % SK.length], bn: "[STWD] " + names[k] }; await ref.set(d); k++; }
    ids.forEach((id, i) => { try { applyCityRecord(id, { owner: "bot_hive_" + i, sk: SK[i % SK.length], bn: "[STWD] " + names[i] }); } catch (e) {} });
    return { c, ids };
  }, !!process.env.SINGLE);
  console.log("bases at", JSON.stringify(hive && hive.c));
  fs.mkdirSync(OUT, { recursive: true });
  const procs = () => { const all = {}; for (const d of fs.readdirSync("/proc")) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync("/proc/" + d + "/stat", "utf8"), r = st.slice(st.lastIndexOf(")") + 2).split(" "); all[d] = { pp: r[1], t: +r[11] + +r[12] }; } catch (e) {} }
    const root = String(process.pid), out = new Set([root]); let grew = true; while (grew) { grew = false; for (const k in all) if (!out.has(k) && out.has(all[k].pp)) { out.add(k); grew = true; } }
    let t = 0; out.forEach((k) => { if (all[k]) t += all[k].t; }); return t; };
  const pat = (v) => P.evaluate((v) => { SEA_PATCHES = v; const g = terrGL.gl; g.useProgram(terrGL.prog); g.uniform1f(terrGL.L.uSeaPat, v); terrGLRender(true); }, v);
  const R = [];
  await P.evaluate((c) => centerMapOnTile(game.state.homeTileId), hive.c); await P.waitForTimeout(4000);
  console.log("terrain GL on:", await P.evaluate(() => !!(window.terrGL && terrGL.gl && terrGL.prog)), "screen", await P.evaluate(() => { const v = document.getElementById("mapviewport"); return [v.clientWidth, v.clientHeight, devicePixelRatio, terrGL.cv && [terrGL.cv.width, terrGL.cv.height]]; }));
  /* 1) one redraw, to the end */
  if (!process.env.PICS_ONLY) for (const rep of [1, 2, 3]) for (const v of [0, 1]) { await pat(v); const o = await P.evaluate(() => { const g = terrGL.gl, T = [], px = new Uint8Array(4), d0 = terrGL.draws || 0; for (let i = 0; i < 15; i++) { const t = performance.now(); const ok = terrGLRender(true); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); T.push(performance.now() - t); } T.sort((a, b) => a - b); return { ms: +T[7].toFixed(2), drew: (terrGL.draws || 0) - d0, px: Array.from(px) }; });
    R.push(Object.assign({ test: "one sea redraw, to the end (median of 15, ms)", patches: v }, o)); console.log(JSON.stringify(R[R.length - 1])); }
  /* 2) idle, 3) panning */
  const run = async (label, v, pan) => { await pat(v); await P.evaluate(() => { if (window.gc) gc(); }); await P.waitForTimeout(1500);
    const d0 = await P.evaluate(() => terrGL.draws || 0), t0 = procs(), w0 = Date.now();
    const f = await P.evaluate((pan) => new Promise((res) => { const vp = document.getElementById("mapviewport"), T = []; let dir = 1, n = 0; const step = (now) => { T.push(now); if (pan) { if (++n % 150 === 0) dir = -dir; vp.scrollLeft += 3 * dir; vp.scrollTop += 1.5 * dir; } if (now - T[0] < 8000) requestAnimationFrame(step); else res(+((T.length - 1) / ((T[T.length - 1] - T[0]) / 1000)).toFixed(1)); }; requestAnimationFrame(step); }), pan);
    const cpu = +((procs() - t0) / ((Date.now() - w0) / 1000)).toFixed(1), draws = (await P.evaluate(() => terrGL.draws || 0)) - d0;
    R.push({ test: label, patches: v, cpu, sea_redraws: draws, fps: f }); console.log(JSON.stringify(R[R.length - 1])); };
  if (!process.env.PICS_ONLY) for (const rep of [1, 2, 3]) for (const v of [0, 1]) await run("idle over the sea, 8 s", v, false);
  if (!process.env.PICS_ONLY) for (const rep of [1, 2, 3]) for (const v of [0, 1]) await run("panning, 8 s", v, true);
  /* 4) pictures: home view and the bases, zoom 1 and 2.2 */
  for (const [vn, z, tile] of [["home_z1", 1, null], ["home_z22", 2.2, null], ["bases_z1", 1, hive.c]]) {
    await P.evaluate((a) => { setMapZoom(a.z); centerMapOnTile(a.t ? a.t.x + "," + (a.t.y + 4) : game.state.homeTileId); }, { z, t: tile }); await P.waitForTimeout(4000);
    for (const v of [0, 1]) { await pat(v); await P.waitForTimeout(3500); /* let the fps counter settle after the forced redraw */ await P.screenshot({ path: path.join(OUT, vn + "_" + (v ? "patches" : "flat") + ".jpg"), type: "jpeg", quality: 90 }); } }
  fs.writeFileSync(path.join(OUT, "sea_patch_cost.json"), JSON.stringify(R, null, 1));
  console.log("page errors", errs.length ? errs.slice(0, 4) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
