/* v2045 wandering nodes: frame-cost check (Harley: "dont do any of it if it causes more cost"). Headless, real TEST page.
   Measures (1) building map chunks from the seed, (2) renderVisibleTiles while panning the World map (default zoom + the node-diamond zoom).
   With the v2045 code present it measures again with moved nodes in every chunk on screen (5 notes per chunk), so the cost of the moves shows.
   node dev/tests/nodes_wander_bench.js [label] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store0 = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store0);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store0[k] = JSON.parse(v); else if (op === "del") delete store0[k]; return JSON.stringify(store0); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "nb" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Bench"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const r = await P.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), out = { build: KS_BUILD };
    setScreen("world"); await wait(2500);
    const M = game.state.map, home = tileXY(game.state.homeTileId);
    function buildBench(withMoves) { /* 600 chunks of a fresh map with the same seed */
      const W = new WorldMap(M.size, M.seed, M.pop), list = [];
      for (let cy = 20; cy < 40; cy++) for (let cx = 15; cx < 45; cx++) list.push([cx, cy]);
      if (withMoves) list.forEach(([cx, cy]) => { W.mv[cx + "_" + cy] = fakeMoves(W.seed, cx, cy); });
      const t0 = performance.now(); list.forEach(([cx, cy]) => W.chunk(cx, cy)); return +((performance.now() - t0) / list.length).toFixed(4); /* ms per chunk */
    }
    function fakeMoves(seed, cx, cy) { /* 5 moved nodes in the chunk, picked like the refill would */
      const lay = nodeChunkLayout(seed, cx, cy, null), mv = {}, homes = Object.keys(lay.homes).slice(0, 5);
      homes.forEach((h, i) => { const xy = h.split(","), to = nodeWanderPick(seed, +xy[0], +xy[1], h, (id) => !!lay.spots[id], 20000 + i); if (to) { delete lay.spots[h]; lay.spots[to] = h; mv[h] = to; } });
      return mv;
    }
    async function panBench() { /* 60 pan steps round my city at the current zoom, time each renderVisibleTiles */
      const vp = document.getElementById("mapviewport"), times = [];
      centerMapOnTile(game.state.homeTileId); renderVisibleTiles(); await wait(300);
      const x0 = vp.scrollLeft, y0 = vp.scrollTop;
      for (let i = 0; i < 60; i++) { vp.scrollLeft = x0 + Math.round(Math.sin(i / 6) * 600); vp.scrollTop = y0 + Math.round(Math.cos(i / 9) * 500); const t0 = performance.now(); renderVisibleTiles(); times.push(performance.now() - t0); await wait(5); }
      times.sort((a, b) => a - b); return { median: +times[30].toFixed(2), p90: +times[54].toFixed(2), mean: +(times.reduce((a, b) => a + b, 0) / times.length).toFixed(2) };
    }
    const hasMoves = typeof nodeChunkLayout === "function";
    for (let i = 0; i < 3; i++) buildBench(false); /* warm up */
    out.chunkMs = Math.min(buildBench(false), buildBench(false), buildBench(false));
    if (hasMoves) out.chunkMsMoves = Math.min(buildBench(true), buildBench(true), buildBench(true));
    setMapZoom(1); await wait(300); await panBench(); out.panZoom1 = await panBench();
    const zFar = Math.max(MAP_ZOOM_MIN, (LOD_MID_PX - 2) / isoCfg.tile); setMapZoom(zFar); await wait(300); await panBench(); out.panDiamonds = await panBench();
    if (hasMoves) { /* moved nodes in every chunk round my city, then the same pans */
      for (let cy = Math.floor(home[1] / 20) - 4; cy <= Math.floor(home[1] / 20) + 4; cy++) for (let cx = Math.floor(home[0] / 20) - 4; cx <= Math.floor(home[0] / 20) + 4; cx++) nodeMovesNote(cx + "_" + cy, fakeMoves(M.seed, cx, cy));
      setMapZoom(1); await wait(300); await panBench(); out.panZoom1Moves = await panBench();
      setMapZoom(zFar); await wait(300); await panBench(); out.panDiamondsMoves = await panBench();
    }
    return out;
  });
  console.log(JSON.stringify(Object.assign({ label: process.argv[2] || "" }, r), null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none");
  await b.close();
})();
