/* v1949 (Harley: 900-ship live crowd, "It barely looks 50. Ive done up to 120 ships with 60fps" with the stress tool): a crowd built like
   dev/load/live_crowd.js (244 bot bases within 100 tiles of yours, 900 march records spread over their 2-20 min trips, 4 ship skins) put straight
   into worldMarches, at the castle zoom. Counts ships drawn vs on screen, march code ms, frame ms. Headless swiftshader (3D is on the CPU here, so
   frame times are inflated - compare before/after only). node dev/tests/live_crowd_cull.js   env GAME (older index.html), Z (zoom, default 0.3) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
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
  await P.fill("#ksE", "lc" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await P.evaluate((Z) => {
    document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world");
    const h = mapTileById(game.state.map, game.state.homeTileId); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const homes = []; let tries = 0; while (homes.length < 244 && tries++ < 20000) { const x = h.x + Math.round((rnd() * 2 - 1) * 100), y = h.y + Math.round((rnd() * 2 - 1) * 100); if (homes.some((o) => Math.abs(o.x - x) < 5 && Math.abs(o.y - y) < 5)) continue; const t = mapTileAt(game.state.map, x, y); if (!t) continue; homes.push({ x, y, id: x + "," + y, owner: "bot_load_" + homes.length }); applyCityRecord(x + "," + y, { owner: "bot_load_" + homes.length, sk: "castle" }); }
    const S = ["voidspire", "voidspire_crimson", "voidspire_gilded", "ghost_galleon"], now = vnow();
    for (let i = 0; i < 900; i++) { const w0 = homes[Math.floor(rnd() * homes.length)], tx = Math.max(1, w0.x + Math.round((rnd() * 2 - 1) * 60)), ty = Math.max(1, w0.y + Math.round((rnd() * 2 - 1) * 60)), tr = 60 + Math.floor(rnd() * 540), st = now - Math.floor(rnd() * 2 * tr * 1000), ar = st + tr * 1000;
      worldMarches["bot_load_x_lm" + i] = { skin: S[i % 4], ownerId: w0.owner, ownerName: "Load Bot", mid: "lm" + i, tileId: tx + "," + ty, homeTileId: w0.id, targetOwner: null, action: rnd() < 0.5 ? "gather" : "attack", travelSec: tr, arriveAt: ar, actionEnd: ar + 5000, returnAt: ar + 5000 + tr * 1000, resolved: true, loadBot: true }; }
    setMapZoom(Z); centerMapOnHome(); renderVisibleTiles();
  }, +(process.env.Z || 0.3));
  await P.waitForTimeout(5000);
  const r = await P.evaluate(async () => {
    const vp = document.getElementById("mapviewport"), orig = marchGLDraw; let cap = []; window.marchGLDraw = function (s) { cap = s; return orig.apply(this, arguments); };
    const t0 = performance.now(); for (let i = 0; i < 3; i++) updateMarchMarkers(false); const jsMs = (performance.now() - t0) / 3; window.marchGLDraw = orig;
    const ships = cap.filter((s) => !s.gun), L = vp.scrollLeft, T = vp.scrollTop, W = vp.clientWidth, H = vp.clientHeight, on = ships.filter((s) => s.ox > L && s.ox < L + W && s.oy > T && s.oy < T + H).length;
    const ft = []; await new Promise((done) => { let i = 0, last = performance.now(); const st = (n) => { if (i) ft.push(n - last); last = n; if (i++ > 6) return done(); requestAnimationFrame(st); }; requestAnimationFrame(st); });
    return { build: KS_BUILD, px: +tilePxZ().toFixed(1), shipsDrawn: ships.length, shipsOnScreen: on, markerDivs: document.querySelectorAll("#mapworld .march-marker").length, arrowStrips: document.querySelectorAll("#mapworld .march-path").length, marchJsMsPerFrame: +jsMs.toFixed(1), frameMs: +(ft.reduce((a, b) => a + b, 0) / ft.length).toFixed(0) };
  });
  console.log(JSON.stringify(r)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
