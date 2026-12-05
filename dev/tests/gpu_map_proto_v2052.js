/* v2052 (Harley 6 Dec: graphics-chip map prototype, staged - stage 1 = the land follows the view live). Headless (NOT a phone - no graphics chip,
   so timings are NOT phone numbers), 430x932 @3x, a land spot at zoom 0.75:
   - prototype OFF vs ON at rest: same picture (the land drawn the same way, just in a screen-sized canvas),
   - a pinch-out held at 0.4x (the map stretched by CSS like the real pinch): OFF shows the old land picture stretched with bare sea round it, ON the
     land drawn sharp and complete at the live zoom; the map pieces (nodes) still sit on the same land spots,
   - panning: the land canvas stays on screen and redraws; canvas size never changes with the zoom (iPhone crash rule),
   - turning it off puts everything back.  node dev/tests/gpu_map_proto_v2052.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/gpumap";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" || /GPU map/.test(m.text())) errs.push("console: " + m.text().slice(0, 160)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "gm" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "GpuMapTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  /* a spot with coast in view (land + sea) */
  const spot = await P.evaluate(() => { const n = terrainN; for (let r = 0; r < 500; r += 6) for (let a = 0; a < 360; a += 15) { const x = Math.round(n / 2 + Math.cos(a * Math.PI / 180) * r), y = Math.round(n / 2 + Math.sin(a * Math.PI / 180) * r);
      if (terrainAt(x, y) > 0 && terrainAt(x + 25, y) === 0) return x + 8 + "," + y; } return game.state.homeTileId; });
  await P.evaluate((spot) => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(0.75); centerMapOnTile(spot); renderVisibleTiles(); }, spot);
  await P.waitForTimeout(3000);
  const nodeAt = () => P.evaluate(() => { const t = [...document.querySelectorAll(".tile.resource .res-art")].map((i) => i.getBoundingClientRect()).filter((r) => r.top > 150 && r.top < 700 && r.left > 60 && r.left < 360)[0]; return t ? [Math.round(t.left), Math.round(t.top)] : null; });
  const state = () => P.evaluate(() => { const cv = terrGL.cv; return { on: gpuLand.on, canvasIn: cv && cv.parentNode && (cv.parentNode.id || cv.parentNode.className), size: cv ? cv.width + "x" + cv.height : null, draws: gpuLand.draws, lastMs: +(terrGL.lastMs || 0).toFixed(1) }; });
  const pinch = (f) => P.evaluate((f) => { const vp = document.getElementById("mapviewport"), w = document.getElementById("mapworld"); w.style.transformOrigin = (vp.scrollLeft + vp.clientWidth / 2) + "px " + (vp.scrollTop + vp.clientHeight / 2) + "px"; w.style.transform = f === 1 ? "" : "translate3d(0px,0px,0) scale(" + f + ")"; }, f);
  const rows = {};
  for (const on of [false, true]) {
    const tag = on ? "on" : "off";
    await P.evaluate((on) => setGpuLand(on), on); await P.waitForTimeout(1500);
    await P.screenshot({ path: path.join(OUT, tag + "_rest.png") }); const rest = await state(), n0 = await nodeAt();
    await pinch(0.4); await P.waitForTimeout(600); await P.screenshot({ path: path.join(OUT, tag + "_pinch04.png") }); const pin = await state();
    await pinch(1); await P.waitForTimeout(400);
    const d0 = (await state()).draws; await P.evaluate(() => { const vp = document.getElementById("mapviewport"); vp.scrollLeft += 160; vp.scrollTop += 90; }); await P.waitForTimeout(500);
    await P.screenshot({ path: path.join(OUT, tag + "_panned.png") }); const pan = await state();
    await P.evaluate(() => { const vp = document.getElementById("mapviewport"); vp.scrollLeft -= 160; vp.scrollTop -= 90; }); await P.waitForTimeout(400);
    rows[tag] = { rest, node: n0, pinch: pin, panRedraws: pan.draws - d0, panSize: pan.size };
  }
  /* zoom steps with it on: canvas size must stay the same */
  const sizes = []; for (const z of [1.2, 0.5, 0.2, 0.08, 0.75]) { await P.evaluate((z) => { setMapZoom(z); renderVisibleTiles(); }, z); await P.waitForTimeout(500); sizes.push((await state()).size); }
  await P.evaluate(() => setGpuLand(false)); await P.waitForTimeout(800); const back = await state();
  console.log(JSON.stringify({ spot, rows, zoomCanvasSizes: sizes, afterOff: back }, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
