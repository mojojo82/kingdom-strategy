/* v1964 (Harley 2 Dec 2026: "your fix for the sails to be cutout properly"): the dragon ship (Ghost Galleon march skin) with its torn sails cut out
   (art/models/dragon_ship_1k.webp now has alpha, dev/glb/sail_cutout.py; the textured-model shader drops alpha < 0.5). One ship, game clock frozen,
   close zoom: after.png = as the game draws it now; env BEFORE=../art/models/<old file>.webp swaps in an old texture (no alpha) for before.png.
   Headless phone 430x932 @3x (not a phone).  node dev/tests/sail_cutout.js [OUTDIR]   env ZOOM (default 2.5), BEFORE */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || ".", ZOOM = +(process.env.ZOOM || 2.5), BEFORE = process.env.BEFORE || "";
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
  await P.fill("#ksE", "tx" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); stressShip = STRESS_SHIPS.findIndex((s) => s[1] === "ghost_galleon"); stressSend(8); setMapZoom(1); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(9000);
  // keep the ship that sails most sideways on screen (sails face the camera), drop the rest, freeze the game clock, zoom in on it
  const pos = await P.evaluate((Z) => { const h = mapTileById(game.state.map, game.state.homeTileId); let best = null, bs = -1;
    stressMarches.forEach((m) => { const t = mapTileById(game.state.map, m.tileId), dx = t.x - h.x, dy = t.y - h.y, side = Math.abs(dx - dy) / (Math.abs(dx + dy) + 0.5); if (side > bs) { bs = side; best = m; } });
    stressMarches = [best]; const tf = vnow(); window.vnow = function () { return tf; };
    const t = mapTileById(game.state.map, best.tileId), k = Math.min(1, (tf - (best.arriveAt - best.travelSec * 1000)) / (best.travelSec * 1000)), x = h.x + (t.x - h.x) * k, y = h.y + (t.y - h.y) * k;
    setMapZoom(Z); const p = tileCenterPx({ x: x, y: y }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles();
    return { x: +x.toFixed(2), y: +y.toFixed(2), side: +bs.toFixed(2) }; }, ZOOM);
  await P.waitForTimeout(3000);
  await P.waitForTimeout(2500);
  const info = await P.evaluate(() => { const mo = marchGL.models.dragon_tx; return { loaded: !!(mo && mo.tex), build: KS_BUILD }; });
  console.log("ship", JSON.stringify(pos), JSON.stringify(info));
  await P.screenshot({ path: path.join(OUT, "after.png") });
  if (BEFORE) {   /* the old texture (no alpha) through the same code = how it looked before */
    console.log("before:", await P.evaluate((src) => new Promise((done) => { const G = marchGL, gl = G.gl, mo = G.models.dragon_tx, im = new Image(); im.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      mo.tex = t; G.bound = null; done(im.naturalWidth + "x" + im.naturalHeight); }; im.onerror = () => done("load failed"); im.src = src; }), BEFORE));
    await P.waitForTimeout(2500); await P.screenshot({ path: path.join(OUT, "before.png") });
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
