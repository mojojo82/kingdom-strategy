/* v2056 (Harley 6 Dec: "Getting a crash on web version phone while zooming out ... tomhector account is the one crashing (no gpu land). Can we diagnose
   which change today has caused that"). Headless Chromium (NOT a phone - Blink, not Safari; only for comparing versions), 430x932 @3x, touch: real two-finger
   pinch-outs through the game's own touch handlers from zoom 0.75 down to the far zoom, graphics-chip land OFF (default). The browser's composited layer
   tree (CDP LayerTree) is watched the whole time: biggest total layer area and biggest single layer (device px), plus elements / canvases.
   GAME=old.html node dev/perf/zoomout_layers.js OUT_DIR [edge]   (edge: start near the kingdom's south edge so the neighbour shows) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/zoomlayers", EDGE = process.argv.includes("edge");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "zl" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "ZoomLayers"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  await P.evaluate((edge) => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); try { localStorage.setItem("kingdom_gpuMapProto_v1", "0"); if (typeof setGpuLand === "function") setGpuLand(false); } catch (e) {}
    setScreen("world"); setMapZoom(0.75); if (edge) centerMapOnTile(Math.round(terrainN / 2) + "," + (terrainN - 40)); else centerMapOnHome(); renderVisibleTiles(); }, EDGE);
  await P.waitForTimeout(3000);
  const cdp = await ctx.newCDPSession(P); let cur = { total: 0, big: 0, n: 0, bigName: "" }, peak = { total: 0, big: 0, n: 0, bigName: "" };
  await cdp.send("DOM.enable"); await cdp.send("LayerTree.enable");
  cdp.on("LayerTree.layerTreeDidChange", (e) => { if (!e.layers) return; let t = 0, bg = 0, nm = ""; e.layers.forEach((l) => { if (!l.drawsContent) return; const a = l.width * l.height; t += a; if (a > bg) { bg = a; nm = (l.backendNodeId || "") + " " + Math.round(l.width) + "x" + Math.round(l.height); } });
    cur = { total: t, big: bg, n: e.layers.length, bigName: nm, bigNode: 0 }; e.layers.forEach((l) => { if (l.drawsContent && l.width * l.height === bg) cur.bigNode = l.backendNodeId || 0; }); if (t > peak.total) peak = Object.assign({}, cur); });
  async function nodeName(id) { if (!id) return "(no node)"; try { const d = await cdp.send("DOM.describeNode", { backendNodeId: id }); const n = d.node, at = n.attributes || [], g = (k) => { const i = at.indexOf(k); return i >= 0 ? at[i + 1] : ""; }; return n.nodeName.toLowerCase() + (g("id") ? "#" + g("id") : "") + (g("class") ? "." + g("class").split(" ").join(".") : ""); } catch (e) { return "(gone " + id + ")"; } }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function pinchOut() { const cx = 215, cy = 470, d0 = 300, d1 = 120, steps = 14; const tp = (d) => [{ x: cx - d / 2, y: cy, id: 1 }, { x: cx + d / 2, y: cy, id: 2 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(d0) });
    for (let i = 1; i <= steps; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp(d0 + (d1 - d0) * i / steps) }); await sleep(30); }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900); }
  const rows = [];
  for (let k = 0; k < 9; k++) {
    peak = { total: 0, big: 0, n: 0, bigName: "" }; await pinchOut();
    const st = await P.evaluate(() => { const cv = [...document.querySelectorAll("canvas")].filter((c) => c.width * c.height > 0); const bd = document.getElementById("mapBorder");
      const bk = bd ? [...bd.children].map((c) => c.offsetWidth * c.offsetHeight).sort((a, b) => b - a) : [];
      return { zoom: +mapZoom.toFixed(3), tilePx: +tilePxZ().toFixed(2), els: document.getElementsByTagName("*").length, canvases: cv.length, canvasMpx: +(cv.reduce((s, c) => s + c.width * c.height, 0) / 1e6).toFixed(1),
        border: bd ? { kids: bd.children.length, biggestKidCssMpx: +((bk[0] || 0) / 1e6).toFixed(2), z: getComputedStyle(bd).zIndex } : null }; });
    const who = await nodeName(peak.bigNode); rows.push(Object.assign(st, { biggestLayerNode: who, peakLayerMpx: +(peak.total / 1e6).toFixed(1), peakLayers: peak.n, biggestLayer: peak.bigName, biggestLayerMpx: +(peak.big / 1e6).toFixed(1), afterLayerMpx: +(cur.total / 1e6).toFixed(1) }));
    if (st.zoom <= 0.06) break;
  }
  await P.screenshot({ path: path.join(OUT, "end.png") });
  const mx = rows.reduce((m, r) => Math.max(m, r.peakLayerMpx), 0);
  const res = { build: await P.evaluate(() => KS_BUILD), edge: EDGE, maxPeakLayerMpx: mx, rows }; fs.writeFileSync(path.join(OUT, "res.json"), JSON.stringify(res, null, 1)); console.log(JSON.stringify({ build: await P.evaluate(() => KS_BUILD), edge: EDGE, maxPeakLayerMpx: mx, rows }, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
