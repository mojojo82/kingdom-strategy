/* v2025 base water check (headless, NOT a phone): bases of several skins on open sea (square, round, ship) with the new flip-book water;
   how long each skin's flip-book takes to make, how many moving pictures, page errors, and close-up pictures.  node dev/tests/base_water_v2025.js [OUT_DIR] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/bw_check";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"] }), errs = [];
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
  const go = async (dx, dy) => { await P.evaluate((a) => { centerMapOnTile((a.c.x + a.dx) + "," + (a.c.y + a.dy)); }, { c: hive.c, dx, dy }); await P.waitForTimeout(4000); };
  fs.mkdirSync(OUT, { recursive: true });
  await go(0, 0); await P.screenshot({ path: path.join(OUT, "hive_zoom1.jpg"), type: "jpeg", quality: 85 });
  await P.evaluate(() => setMapZoom(2.2)); await go(0, 0); await P.screenshot({ path: path.join(OUT, "hive_zoom22.jpg"), type: "jpeg", quality: 85 });
  const r = await P.evaluate(() => ({ build: window.__bwT, water: document.querySelectorAll("#mapworld .city-water2").length, books: document.querySelectorAll("#mapworld .city-water2.bw-book > span").length,
    rings: document.querySelectorAll("#mapworld .bw-ring").length, decorWater: document.querySelectorAll(".map-decor-water .city-water2").length,
    anim: (() => { const im = document.querySelector("#mapworld .bw-book > span"); if (!im) return null; const cs = getComputedStyle(im); return [cs.animationName, cs.animationDuration, cs.animationTimingFunction, cs.width, cs.height]; })() }));
  console.log(JSON.stringify(r, null, 1));
  /* Dev Tools switch: old rings on this device, then back */
  const cnt = () => P.evaluate(() => ({ books: document.querySelectorAll("#mapworld .bw-book > span").length, rings: document.querySelectorAll("#mapworld .bw-ring").length, btn: (document.getElementById("devBaseWaterBookBtn") || {}).textContent }));
  await P.evaluate(() => document.getElementById("devBaseWaterBookBtn").click()); await P.waitForTimeout(4000); console.log("switched to old:", JSON.stringify(await cnt()));
  await P.evaluate(() => document.getElementById("devBaseWaterBookBtn").click()); await P.waitForTimeout(4000); console.log("back to new:", JSON.stringify(await cnt()));
  await P.screenshot({ path: path.join(OUT, "hive_zoom22_after.jpg"), type: "jpeg", quality: 85 });
  console.log("page errors", errs.length ? errs.slice(0, 4) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
