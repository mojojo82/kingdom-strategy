/* v1958 (Harley: "Build both" - an energy CONE under the ships and a Kraken-Fleet style magic STREAM, in place of the wake): checks the aura shaders build,
   then records a real-speed clip of each under a dragon ship (Ghost Galleon march skin) at a close zoom, plus a middle-zoom still with several ships.
   The page clock (performance.now + the game clock vnow) is driven by the test, 1/30 s per captured frame, so the clip plays at true speed even though
   swiftshader draws far slower than a phone. Headless phone 430x932 @3x, NOT a phone.
   node dev/tests/aura_fx.js [OUTDIR]   env FRAMES (default 90 = 3 s), ZOOM (default 2.2), ONLY (cone / stream / streaks / dreadwake / goldwake; v1962 streaks, v1963 the energy wakes) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || ".", FR = +(process.env.FRAMES || 90), ZOOM = +(process.env.ZOOM || 2.2);
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], cons = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" || /aura/i.test(m.text())) cons.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "au" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); stressShip = STRESS_SHIPS.findIndex((s) => s[1] === "ghost_galleon"); stressSend(8); setMapZoom(1); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(9000);
  // the ship sailing most sideways on screen; take over the clocks
  await P.evaluate(() => { const h = mapTileById(game.state.map, game.state.homeTileId); let best = null, bs = -1;
    stressMarches.forEach((m) => { const t = mapTileById(game.state.map, m.tileId), dx = t.x - h.x, dy = t.y - h.y, side = Math.abs(dx - dy) / (Math.abs(dx + dy) + 0.5); if (side > bs) { bs = side; best = m; } });
    window.__ship = best; const pn = performance.now.bind(performance), vn = window.vnow, p0 = pn(), v0 = vn(); window.__ft = 0;
    performance.now = function () { return p0 + window.__ft; }; window.vnow = function () { return v0 + window.__ft; }; });
  const follow = (z) => P.evaluate((z) => { const m = window.__ship, h = mapTileById(game.state.map, game.state.homeTileId), t = mapTileById(game.state.map, m.tileId), k = Math.min(1, (vnow() - (m.arriveAt - m.travelSec * 1000)) / (m.travelSec * 1000));
    if (z) setMapZoom(z); const p = tileCenterPx({ x: h.x + (t.x - h.x) * k, y: h.y + (t.y - h.y) * k }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; }, z);
  const step = async (ms) => { await P.evaluate((ms) => new Promise((r) => { window.__ft += ms; requestAnimationFrame(() => requestAnimationFrame(r)); }), ms); };
  const info = { build: await P.evaluate(() => KS_BUILD) };
  for (const [mode, nm] of [[1, "cone"], [2, "stream"], [3, "streaks"], [4, "dreadwake"], [5, "goldwake"]].filter((m) => !process.env.ONLY || m[1] === process.env.ONLY)) {   /* env ONLY=cone|stream */
    await P.evaluate((m) => { marchAuraMode = m; }, mode); await follow(ZOOM); await step(400); await step(33);
    info[nm] = await P.evaluate(() => ({ shader: !!marchAura.prog, failed: marchAura.failed, mode: marchAuraMode, wake: marchWake.prog ? { ready: marchWake.ready, failed: marchWake.failed } : null }));
    const dir = path.join(OUT, nm); fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < FR; i++) { await follow(); await step(1000 / 30); await P.screenshot({ path: path.join(dir, String(i).padStart(3, "0") + ".png"), clip: { x: 0, y: 250, width: 430, height: 400 } }); }
    // a middle-zoom still with several ships
    await P.evaluate(() => { stressSend(0); stressSend(10); }); for (let k = 0; k < 20; k++) await step(1000); await step(33);   /* let them spread out from the base */
    await P.evaluate(() => { setMapZoom(1.0); centerMapOnHome(); renderVisibleTiles(); }); await step(1000); await step(33);
    await P.screenshot({ path: path.join(OUT, nm + "_mid.png") });
    await P.evaluate(() => { stressSend(0); stressSend(8); const h = mapTileById(game.state.map, game.state.homeTileId); let best = null, bs = -1;
      stressMarches.forEach((m) => { const t = mapTileById(game.state.map, m.tileId), dx = t.x - h.x, dy = t.y - h.y, side = Math.abs(dx - dy) / (Math.abs(dx + dy) + 0.5); if (side > bs) { bs = side; best = m; } }); window.__ship = best; });
    await step(9000); await step(33);
  }
  // castle zoom: aura off there (like the wake)
  await P.evaluate(() => { setMapZoom(0.2); centerMapOnHome(); renderVisibleTiles(); }); await step(500); await step(33);
  info.castleZoomAura = await P.evaluate(() => marchAuraActive());
  console.log(JSON.stringify(info)); console.log("console", cons.slice(0, 6)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
