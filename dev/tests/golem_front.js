/* v2038 (Harley 5 Dec 2026, phone shot of Halo-7 walking towards the camera: "Bit of angle when he walks. Front of his body either needs to stay straight
   or alternate the angle left and right like how it would in real life"). Headless 430x932 @3x, NOT a phone: one stress-tool golem walks from your base
   straight down the screen (towards the camera, like the returning march in his shot); 10 shots across one stride (0.8 strides a second) at full zoom.
   node dev/tests/golem_front.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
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
  await P.fill("#ksE", "gf" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(2500);
  await P.evaluate((s) => { window.__secs = s; }, +(process.env.SECS || 900));
  const info = await P.evaluate(() => { /* a golem march from home straight down the screen: +k on both map axes */
    const home = mapTileById(game.state.map, game.state.homeTileId); let tile = null, k = 14;
    for (let d = 0; d < 8 && !tile; d++) { const c = mapTileAt(game.state.map, home.x + k + d, home.y + k + d); if (c && c.type === "empty") tile = c; }
    if (!tile) return null; const t0 = vnow(), secs = +(window.__secs || 900);
    stressMarches = [{ id: "st_front", _sid: 99001, skin: "golem", ownerName: "Stress test", status: "outbound", action: "gather", tileId: tile.id, travelSec: secs, arriveAt: t0 + secs * 600 }]; /* already 40% of the way: clear of your base */
    stressMarchList(t0); try { startMarchAnim(); } catch (e) {} setMapZoom(2.5); return { home: [home.x, home.y], to: [tile.x, tile.y], secs };
  });
  if (!info) { console.log("no target tile"); await b.close(); return; }
  await P.waitForTimeout(9000);
  const follow = () => P.evaluate((i) => { const f = 0.4 + 9.5 / i.secs, x = Math.round(i.home[0] + (i.to[0] - i.home[0]) * f), y = Math.round(i.home[1] + (i.to[1] - i.home[1]) * f); centerMapOnTile(x + "," + y); renderVisibleTiles(); }, info);
  await follow(); await P.waitForTimeout(1500);
  for (let i = 0; i < 10; i++) { await P.screenshot({ path: path.join(OUT, "front_" + String(i).padStart(2, "0") + ".png") }); await P.waitForTimeout(115); }
  console.log(JSON.stringify(info), "errors", errs.length ? errs.slice(0, 4) : "none"); await b.close();
})();
