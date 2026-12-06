/* v2057 (Harley 6 Dec: "what is using up 1.7gb memory?"): headless Chromium (NOT a phone, NOT Safari) memory broken down by process and, inside each
   process, by Chrome's own memory accounting (memory-infra dump: JS heap, page objects, strings / buffers, decoded pictures, layers, graphics...).
   Snapshots: an empty page, the game on the world map, over a 25-base mixed-skin hive.   node dev/perf/mem_breakdown.js OUT.json */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/mem_breakdown.json";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const procs = () => { const all = {}; for (const d of fs.readdirSync("/proc")) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync("/proc/" + d + "/stat", "utf8"), r = st.slice(st.lastIndexOf(")") + 2).split(" "); all[d] = r[1]; } catch (e) {} }
  const out = new Set([String(process.pid)]); let grew = true; while (grew) { grew = false; for (const k in all) if (!out.has(k) && out.has(all[k])) { out.add(k); grew = true; } } out.delete(String(process.pid)); return [...out]; };
const procMem = () => { const o = {}; for (const p of procs()) { try { const cmd = fs.readFileSync("/proc/" + p + "/cmdline", "utf8"); if (cmd.indexOf("chrom") < 0) continue; const t = (cmd.match(/--type=([a-z-]+)/) || [0, "browser"])[1];
  const sm = fs.readFileSync("/proc/" + p + "/smaps_rollup", "utf8"), g = (k) => +((sm.match(new RegExp("^" + k + ":\\s+(\\d+)", "m")) || [0, 0])[1]) / 1024;
  const k = t === "utility" ? "utility" : t; o[k] = o[k] || { n: 0, rss: 0, pss: 0 }; o[k].n++; o[k].rss += g("Rss"); o[k].pss += g("Pss"); } catch (e) {} }
  for (const k in o) { o[k].rss = Math.round(o[k].rss); o[k].pss = Math.round(o[k].pss); } return o; };
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  const cdp = await ctx.newCDPSession(P);
  async function dump(label) {
    await P.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await P.waitForTimeout(1500);
    const evs = []; const onData = (e) => evs.push(...e.value);
    cdp.on("Tracing.dataCollected", onData);
    await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["disabled-by-default-memory-infra"], excludedCategories: ["*"], memoryDumpConfig: { triggers: [] } }, transferMode: "ReportEvents" });
    await new Promise((r) => setTimeout(r, 300)); let ok = false; try { ok = (await cdp.send("Tracing.requestMemoryDump", { deterministic: true, levelOfDetail: "detailed" })).success; } catch (e) {}
    const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r)); await cdp.send("Tracing.end"); await done; cdp.off("Tracing.dataCollected", onData);
    const byPid = {};
    for (const e of evs) { if (e.ph !== "v" || !e.args || !e.args.dumps || !e.args.dumps.allocators) continue; const A = e.args.dumps.allocators, top = {};
      for (const name in A) { const parts = name.split("/"); const sz = A[name].attrs && A[name].attrs.size ? parseInt(A[name].attrs.size.value, 16) : 0; if (!sz) continue;
        const key = parts.length === 1 ? parts[0] : null; if (key) top[key] = Math.max(top[key] || 0, sz); }
      /* a few useful second-level nodes */
      const pick = ["blink_gc/main/heap", "partition_alloc/partitions/buffer", "partition_alloc/partitions/array_buffer", "partition_alloc/partitions/fast_malloc", "v8/main/heap", "skia/sk_glyph_cache", "skia/sk_resource_cache",
        "cc/tile_memory", "gpu/gl", "gpu/shared_images", "canvas", "web_cache/Image_resources", "web_cache/Script_resources", "web_cache/Other_resources", "discardable", "blink_objects/Document", "blink_objects/Node"];
      for (const k of pick) for (const name in A) if (name === k && A[name].attrs && A[name].attrs.size) top[k] = parseInt(A[name].attrs.size.value, 16);
      const ps = e.args.dumps.process_totals ? parseInt(e.args.dumps.process_totals.resident_set_bytes || "0", 16) : 0;
      byPid[e.pid] = byPid[e.pid] || {}; Object.assign(byPid[e.pid], top, ps ? { _rss: ps } : {}); }
    const MB = (v) => Math.round(v / 1048576);
    const procOut = {}; for (const pid in byPid) { const o = byPid[pid], r = {}; Object.keys(o).sort((a, c) => o[c] - o[a]).forEach((k) => { if (o[k] >= 1048576) r[k] = MB(o[k]); }); procOut[pid] = r; }
    const pg = await P.evaluate(() => { try { return { screen: document.body.getAttribute("data-screen"), zoom: typeof mapZoom !== "undefined" ? +mapZoom.toFixed(2) : null, els: document.getElementsByTagName("*").length, imgs: document.images.length,
      canvasMpx: +([...document.querySelectorAll("canvas")].reduce((s, c) => s + c.width * c.height, 0) / 1e6).toFixed(1), htmlMB: +(document.documentElement.outerHTML.length / 1048576).toFixed(1) }; } catch (e) { return {}; } });
    const heap = (await cdp.send("Runtime.getHeapUsage").catch(() => ({}))) || {};
    const row = { label, dumpOk: ok, processes: procMem(), page: pg, jsHeapMB: heap.usedSize ? MB(heap.usedSize) : null, chromeAccounting: procOut };
    console.log(JSON.stringify(row)); return row; }
  const rows = [];
  await P.goto("about:blank"); rows.push(await dump("empty page"));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "mb" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "MemBreak"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); });
  rows.push(await dump("game open (start screen)"));
  await P.evaluate(() => { setScreen("world"); setMapZoom(1); centerMapOnHome(); renderVisibleTiles(); }); await P.waitForTimeout(4000);
  rows.push(await dump("world map, at home, zoom 1"));
  const hive = await P.evaluate(async () => { /* v2057: 25 bases, every one a different skin in turn, on open sea (as dev/perf/hive_zoom_mem.js) so every run has the same hive */
    const h = mapTileById(game.state.map, game.state.homeTileId), n = mapSizeTiles(), MIX = CITY_SKIN_ORDER.filter((q) => CITY_SKINS[q]), ids = [];
    const sea = (x, y) => { for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) if (terrainAt(x + dx, y + dy) > 0) return false; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const t = mapTileAt(game.state.map, x + i * 3, y + j * 3); if (!t || t.type !== "empty" || occupiedTileIds[(x + i * 3) + "," + (y + j * 3)]) return false; } return true; };
    let c = null; for (let r = 12; r < 500 && !c; r += 3) for (let a = 0; a < 48 && !c; a++) { const x = Math.round(h.x + r * Math.cos(a / 48 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 48 * 6.283)); if (x > 12 && y > 12 && x < n - 12 && y < n - 12 && sea(x, y)) c = { x, y }; }
    if (!c) c = { x: h.x + 8, y: h.y };
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const id = (c.x + i * 3) + "," + (c.y + j * 3); if (occupiedTileIds[id]) continue; try { applyCityRecord(id, { owner: "bot_mb_" + ids.length, sk: MIX[ids.length % MIX.length], bn: "[STWD] bot" + ids.length }); } catch (e) {} ids.push(id); }
    window.__mbC = c; centerMapOnTile(c.x + "," + c.y); renderVisibleTiles(); return ids.length; });
  await P.waitForTimeout(5000); rows.push(Object.assign(await dump("over a " + hive + "-base mixed hive, zoom 1"), {}));
  await P.evaluate(() => { setMapZoom(0.45); centerMapOnTile(window.__mbC.x + "," + window.__mbC.y); renderVisibleTiles(); }); await P.waitForTimeout(3000); rows.push(await dump("same spot, zoom 0.45"));
  await P.evaluate(() => { setMapZoom(0.12); centerMapOnTile(window.__mbC.x + "," + window.__mbC.y); renderVisibleTiles(); }); await P.waitForTimeout(3000); rows.push(await dump("same spot, zoom 0.12"));
  fs.writeFileSync(OUT, JSON.stringify({ rows, errors: errs.slice(0, 4) }, null, 1)); console.log("errors", errs.length ? errs.slice(0, 3) : "none"); await b.close();
})();
