/* v1956 (Harley: "Our goal is to show it crisp like that pumpkin head rider"): the 3D ship layer's sharpness by zoom (MARCH_GL_SHARP), how often the WebGL
   canvas changes size during a zoom sweep (resizing it over and over crashed his iPhone in v1877), and close-up shots with Sharp on / off.
   Headless phone 430x932 @3x (swiftshader - graphics on the CPU, NOT a phone). node dev/tests/sharp3d.js [OUTDIR]   env SOLDIERS=1 (mini troops out) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || ".";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "sh" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); stressShip = STRESS_SHIPS.findIndex((s) => s[1] === "ghost_galleon"); stressSend(30); setMapZoom(1); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(8000);
  const state = () => P.evaluate(() => { const cv = document.getElementById("marchGL"); return { zoom: +mapZoom.toFixed(2), tilePx: +tilePxZ().toFixed(1), ratio: +(cv.width / Math.max(1, parseFloat(cv.style.width))).toFixed(2), canvas: cv.width + "x" + cv.height, shown: cv.style.display }; });
  // sharpness at each zoom, Sharp on and off
  for (const off of [false, true]) {
    await P.evaluate((off) => { marchSharpOff = off; }, off);
    for (const z of [0.5, 0.8, 1.2, 1.6, 2.5]) { await P.evaluate((z) => { setMapZoom(z); centerMapOnHome(); renderVisibleTiles(); }, z); await P.waitForTimeout(1200); console.log(off ? "sharp OFF" : "sharp ON ", JSON.stringify(await state())); }
  }
  // zoom sweep 0.3 -> 2.5 -> 0.3, one step a frame (like wheel / buttons): count canvas size changes
  for (const off of [true, false]) {
  await P.evaluate((off) => { marchSharpOff = off; stressSend(0); stressSend(30); }, off); await P.waitForTimeout(1500);
  const sweep = await P.evaluate(async () => { const cv = document.getElementById("marchGL"); let last = cv.width + "x" + cv.height, n = 0; const zs = []; for (let i = 0; i <= 40; i++) zs.push(0.3 + (2.2 * i) / 40); const all = zs.concat(zs.slice().reverse());
    for (const z of all) { setMapZoom(z); centerMapOnHome(); renderVisibleTiles(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const k = cv.width + "x" + cv.height; if (k !== last) { n++; last = k; } }
    return { steps: all.length, resizes: n }; });
  console.log("zoom sweep, sharp", off ? "off" : "on", JSON.stringify(sweep)); }
  await P.evaluate(() => { stressSend(0); stressSend(30); setMapZoom(1); centerMapOnHome(); }); await P.waitForTimeout(6000);
  // close-up shots, the same ship: Sharp on, Sharp off
  const shipAt = () => P.evaluate(() => { const m = stressMarches[0], t = mapTileById(game.state.map, m.tileId), h = mapTileById(game.state.map, game.state.homeTileId), k = Math.min(1, (vnow() - (m.arriveAt - m.travelSec * 1000)) / (m.travelSec * 1000)); return { x: h.x + (t.x - h.x) * k, y: h.y + (t.y - h.y) * k }; });
  for (const off of [false, true]) {
    await P.evaluate((off) => { marchSharpOff = off; }, off);
    const s = await shipAt(); await P.evaluate(([x, y]) => { setMapZoom(2.2); const p = tileCenterPx({ x: x, y: y }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, [s.x, s.y]);
    await P.waitForTimeout(1500); await P.screenshot({ path: path.join(OUT, off ? "sharp_off.png" : "sharp_on.png") }); console.log("shot", off ? "off" : "on", JSON.stringify(await state()));
  }
  // frame time at the close zoom, on vs off (swiftshader: only the difference means anything)
  const measure = () => P.evaluate(async () => { const t = []; await new Promise((done) => { let i = 0, last = performance.now(); const st = (n) => { if (i) t.push(n - last); last = n; if (i++ > 40) return done(); requestAnimationFrame(st); }; requestAnimationFrame(st); }); t.sort((a, b) => a - b); return +t[t.length >> 1].toFixed(1); });
  for (const off of [false, true]) { await P.evaluate((off) => { marchSharpOff = off; setMapZoom(2.2); renderVisibleTiles(); }, off); await P.waitForTimeout(1500); console.log("frame ms (median) close zoom, sharp", off ? "off" : "on", await measure()); }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
