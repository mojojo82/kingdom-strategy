/* v2057 (Harley 6 Dec: "It crashes over the sea too with no bases around" - only with the graphics-chip map OFF): headless phone 430x932 @3x with real
   touch (CDP), open sea far from land, pinch out step by step (fingers down), lift, repeat down to the far zoom. GPU=1 turns the graphics-chip map
   prototype on. Records memory per process (PSS), the layers mid-pinch (biggest + total), canvases and elements.  GPU=0|1 node dev/perf/sea_pinch_mem.js OUT.json */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/sea_pinch.json", GPU = process.env.GPU === "1";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const procs = () => { const all = {}; for (const d of fs.readdirSync("/proc")) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync("/proc/" + d + "/stat", "utf8"), r = st.slice(st.lastIndexOf(")") + 2).split(" "); all[d] = r[1]; } catch (e) {} }
  const out = new Set([String(process.pid)]); let grew = true; while (grew) { grew = false; for (const k in all) if (!out.has(k) && out.has(all[k])) { out.add(k); grew = true; } } out.delete(String(process.pid)); return [...out]; };
const pss = () => { const o = { total: 0 }; for (const p of procs()) { try { const cmd = fs.readFileSync("/proc/" + p + "/cmdline", "utf8"); if (cmd.indexOf("chrom") < 0) continue; const t = (cmd.match(/--type=([a-z-]+)/) || [0, "browser"])[1];
  const v = +((fs.readFileSync("/proc/" + p + "/smaps_rollup", "utf8").match(/^Pss:\s+(\d+)/m) || [0, 0])[1]) / 1024; o[t] = Math.round((o[t] || 0) + v); o.total += v; } catch (e) {} } o.total = Math.round(o.total); return o; };
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("crash", () => errs.push("PAGE CRASHED"));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "sp" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "SeaPinch"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await P.evaluate((z) => { window.__Z0 = z; }, +(process.env.Z0 || 0.75));
  const spot = await P.evaluate((gpu) => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove());
    try { if (typeof setGpuLand === "function") setGpuLand(gpu); } catch (e) {}
    setScreen("world"); setMapZoom(window.__Z0 || 0.75); const h = mapTileById(game.state.map, game.state.homeTileId), n = mapSizeTiles();
    const sea = (x, y) => { for (let dy = -25; dy <= 25; dy += 2) for (let dx = -25; dx <= 25; dx += 2) if (terrainAt(x + dx, y + dy) > 0 || occupiedTileIds[(x + dx) + "," + (y + dy)]) return false; return true; };
    let c = null; for (let r = 30; r < 600 && !c; r += 5) for (let a = 0; a < 48 && !c; a++) { const x = Math.round(h.x + r * Math.cos(a / 48 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 48 * 6.283)); if (x > 30 && y > 30 && x < n - 30 && y < n - 30 && sea(x, y)) c = { x, y }; }
    if (c) centerMapOnTile(c.x + "," + c.y); renderVisibleTiles(); return c; }, GPU);
  await P.waitForTimeout(4000);
  const cdp = await ctx.newCDPSession(P); let layers = []; cdp.on("LayerTree.layerTreeDidChange", (e) => { if (e.layers) layers = e.layers; }); await cdp.send("DOM.enable"); await cdp.send("LayerTree.enable");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let peak = { total: 0 }; const tick = setInterval(() => { const m = pss(); if (m.total > peak.total) peak = m; }, 120);
  const layerInfo = async () => { const L = layers.filter((l) => l.drawsContent); const big = L.slice().sort((a, c) => c.width * c.height - a.width * a.height).slice(0, 4); const out = [];
    for (const l of big) { let nm = "?"; if (l.backendNodeId) { try { const d = await cdp.send("DOM.describeNode", { backendNodeId: l.backendNodeId }), at = d.node.attributes || [], g = (k) => { const i = at.indexOf(k); return i >= 0 ? at[i + 1] : ""; }; nm = d.node.nodeName.toLowerCase() + (g("id") ? "#" + g("id") : g("class") ? "." + g("class").split(" ")[0] : ""); } catch (e) {} }
      out.push(nm + " " + Math.round(l.width) + "x" + Math.round(l.height)); }
    return { n: L.length, smallMpx3x: +(L.filter((l) => l.width * l.height * 9 < 20e6).reduce((s, l) => s + l.width * l.height * 9, 0) / 1e6).toFixed(1), big: out }; };
  const page = () => P.evaluate(() => { const cv = [...document.querySelectorAll("canvas")].filter((c) => c.width * c.height > 0); return { zoom: +mapZoom.toFixed(3), els: document.getElementsByTagName("*").length,
    canvases: cv.map((c) => (c.id || c.className || "?").toString().slice(0, 18) + " " + c.width + "x" + c.height).join(", "), canvasMpx: +(cv.reduce((s, c) => s + c.width * c.height, 0) / 1e6).toFixed(1), gpuLand: typeof gpuLand === "object" ? gpuLand.on : null }; });
  const rows = []; const rec = async (label) => { await sleep(500); rows.push({ label, pss: pss(), peakSinceLast: peak, layers: await layerInfo(), page: await page() }); peak = { total: 0 }; console.log(JSON.stringify(rows[rows.length - 1])); };
  await rec("open sea, start zoom");
  const cx = 215, cy = 470, tp = (d) => [{ x: cx - d / 2, y: cy, id: 1 }, { x: cx + d / 2, y: cy, id: 2 }];
  for (let k = 0; k < 6; k++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(320) });
    for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp(320 - 220 * i / 12) }); await sleep(40); if (i === 6) await rec("pinch " + (k + 1) + " halfway"); }
    await rec("pinch " + (k + 1) + " fingers down");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1200); await rec("pinch " + (k + 1) + " lifted");
    if (rows[rows.length - 1].page.zoom <= 0.03) break; }
  clearInterval(tick); fs.writeFileSync(OUT, JSON.stringify({ gpu: GPU, spot, rows, errors: errs.slice(0, 4) }, null, 1)); console.log("errors", errs.length ? errs : "none"); await b.close();
})();
