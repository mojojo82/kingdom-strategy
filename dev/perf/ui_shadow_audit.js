/* UI glows / shadows audit (Harley 4 Dec 2026: "Does any of our ui or the icons have any glows or shadows? Im looking for hidden things that may cost").
   Headless, NOT a phone. World screen: lists every visible element with a box-shadow, text-shadow or filter (drop-shadow / blur), and every running
   animation; then measures CPU of all browser processes with every shadow / glow / filter switched off vs on (interleaved), standing still on land and
   over open sea (ripples moving).  node dev/perf/ui_shadow_audit.js [OUT_DIR] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/ui_audit";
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
    let k = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (true) continue; /* no bases */ const id = (c.x + i * 3) + "," + (c.y + j * 3); ids.push(id);
      await cloudDb.doc(serverPrefix() + "cities/" + tileIdToDocId(id)).set({ owner: "bot_hive_" + k, claimedAt: Date.now() - 864e5, sk: SK[k % SK.length], bn: "[STWD] " + names[k] });
      /* and in its map patch (the map loads bases by 50 x 50 patch and drops any base its patch doesn't list) */
      const xy = tileXY(id), pid = Math.floor(xy[0] / PATCH_TILES) + "_" + Math.floor(xy[1] / PATCH_TILES), ref = cloudDb.doc(serverPrefix() + "patches/" + pid), snap = await ref.get(), d = (snap && snap.exists && snap.data()) || { b: {} };
      d.b = d.b || {}; d.b[tileIdToDocId(id)] = { o: "bot_hive_" + k, sk: SK[k % SK.length], bn: "[STWD] " + names[k] }; await ref.set(d); k++; }
    ids.forEach((id, i) => { try { applyCityRecord(id, { owner: "bot_hive_" + i, sk: SK[i % SK.length], bn: "[STWD] " + names[i] }); } catch (e) {} });
    return { c, ids };
  }, !!process.env.SINGLE);
  fs.mkdirSync(OUT, { recursive: true });
  await P.evaluate(() => centerMapOnTile(game.state.homeTileId)); await P.waitForTimeout(4000);
  const audit = await P.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth ? r : null; };
    const key = (e) => { const inMap = !!e.closest("#mapworld"); let k = e.id ? "#" + e.id : (e.className && typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : e.tagName.toLowerCase());
      const p = e.parentElement && (e.parentElement.id ? "#" + e.parentElement.id : e.parentElement.className && typeof e.parentElement.className === "string" ? "." + e.parentElement.className.trim().split(/\s+/)[0] : ""); return (inMap ? "[map] " : "[ui] ") + (p ? p + " > " : "") + k; };
    const G = {};
    document.querySelectorAll("body *").forEach((e) => { const r = vis(e); if (!r) return; const cs = getComputedStyle(e); if (cs.visibility === "hidden" || +cs.opacity === 0) return;
      const fx = []; if (cs.boxShadow !== "none") fx.push("box-shadow"); if (cs.textShadow !== "none") fx.push("text-shadow"); if (cs.filter !== "none") fx.push("filter:" + cs.filter.replace(/rgba?\([^)]*\)/g, "c").slice(0, 60)); if (cs.backdropFilter && cs.backdropFilter !== "none") fx.push("backdrop-filter");
      ["::before", "::after"].forEach((ps) => { const c2 = getComputedStyle(e, ps); if (c2.content && c2.content !== "none" && (c2.boxShadow !== "none" || c2.filter !== "none")) fx.push(ps + ":" + (c2.boxShadow !== "none" ? "box-shadow" : "filter")); });
      if (!fx.length) return; const k = key(e) + "  {" + fx.join(", ") + "}"; const g = G[k] = G[k] || { n: 0, area: 0 }; g.n++; g.area += Math.round(r.width * r.height); });
    const anims = document.getAnimations().map((a) => { const t = a.effect && a.effect.target; return (t ? (t.closest && t.closest("#mapworld") ? "[map] " : "[ui] ") + (t.id ? "#" + t.id : t.className && typeof t.className === "string" ? "." + t.className.trim().split(/\s+/)[0] : t.tagName) : "?") + " : " + (a.animationName || a.transitionProperty || "script") + (a.playState !== "running" ? " (" + a.playState + ")" : ""); });
    const A = {}; anims.forEach((s) => (A[s] = (A[s] || 0) + 1));
    return { effects: Object.entries(G).sort((a, b) => b[1].area - a[1].area).map(([k, v]) => ({ k, n: v.n, area: v.area })), animations: A };
  });
  if (!process.env.PULSE) console.log("EFFECTS (" + audit.effects.length + " groups):"); audit.effects.forEach((e) => console.log("  " + String(e.n).padStart(3) + "x  area " + String(e.area).padStart(7) + "  " + e.k));
  if (!process.env.PULSE) console.log("RUNNING ANIMATIONS:"); if (!process.env.PULSE) Object.entries(audit.animations).forEach(([k, n]) => console.log("  " + String(n).padStart(3) + "x  " + k));
  await P.screenshot({ path: path.join(OUT, "home.jpg"), type: "jpeg", quality: 80 });
  const procs = () => { const all = {}; for (const d of fs.readdirSync("/proc")) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync("/proc/" + d + "/stat", "utf8"), r = st.slice(st.lastIndexOf(")") + 2).split(" "); all[d] = { pp: r[1], t: +r[11] + +r[12] }; } catch (e) {} }
    const root = String(process.pid), out = new Set([root]); let grew = true; while (grew) { grew = false; for (const k in all) if (!out.has(k) && out.has(all[k].pp)) { out.add(k); grew = true; } }
    let t = 0; out.forEach((k) => { if (all[k]) t += all[k].t; }); return t; };
  const OFF = "*, *::before, *::after { box-shadow:none !important; text-shadow:none !important; filter:none !important; backdrop-filter:none !important; }";
  const fx = (on) => P.evaluate((css) => { let s = document.getElementById("__nofx"); if (!s) { s = document.createElement("style"); s.id = "__nofx"; document.head.appendChild(s); } s.textContent = css; }, on ? "" : OFF);
  const R = [];
  if (process.env.PULSE) { /* the gold pulse on lit buttons (a moving glow) vs off vs every animation stopped, standing still on land */
    const PUL = "#mapMailBtn.has::before, #mapIdleBtn.full::before, #ksEvDock .ed.has .eb::before { animation:none !important; opacity:.6 !important; }";
    const STOP = PUL + " *, *::before, *::after { animation-play-state:paused !important; } .wcap { display:none !important; }";
    const css = (t) => P.evaluate((t) => { let s = document.getElementById("__pul"); if (!s) { s = document.createElement("style"); s.id = "__pul"; document.head.appendChild(s); } s.textContent = t; }, t);
    await P.evaluate(() => centerMapOnTile(game.state.homeTileId)); await P.waitForTimeout(4000);
    console.log("lit buttons pulsing:", await P.evaluate(() => document.querySelectorAll("#mapMailBtn.has, #mapIdleBtn.full, #ksEvDock .ed.has").length), "running animations:", await P.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length));
    for (let rep = 0; rep < 3; rep++) for (const [lab, t] of [["normal", ""], ["gold pulse off", PUL], ["every animation stopped", STOP]]) { await css(t); await P.waitForTimeout(2000); const t0 = procs(), w0 = Date.now(); await P.waitForTimeout(8000);
      const row = { view: "land, standing still", test: lab, cpu: +((procs() - t0) / ((Date.now() - w0) / 1000)).toFixed(1) }; R.push(row); console.log(JSON.stringify(row)); }
    await css(""); console.log("page errors", errs.length ? errs.slice(0, 4) : "none"); await b.close(); return; }
  for (const [view, goView] of [["land, standing still", () => P.evaluate(() => centerMapOnTile(game.state.homeTileId))], ["open sea, ripples moving", () => P.evaluate((c) => centerMapOnTile(c.x + "," + c.y), hive.c)]]) {
    await goView(); await P.waitForTimeout(4000);
    for (let rep = 0; rep < 3; rep++) for (const on of [true, false]) { await fx(on); await P.evaluate(() => { if (window.gc) gc(); }); await P.waitForTimeout(2000); const t0 = procs(), w0 = Date.now(); await P.waitForTimeout(8000);
      const row = { view, effects: on ? "on" : "ALL OFF", cpu: +((procs() - t0) / ((Date.now() - w0) / 1000)).toFixed(1) }; R.push(row); console.log(JSON.stringify(row)); } }
  await fx(true); fs.writeFileSync(path.join(OUT, "ui_shadow_audit.json"), JSON.stringify({ audit, R }, null, 1));
  console.log("page errors", errs.length ? errs.slice(0, 4) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
