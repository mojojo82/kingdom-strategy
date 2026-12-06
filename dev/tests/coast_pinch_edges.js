/* Harley 7 Dec 2026: "does the land not being included in a zoom prevent the land not updating visually on the fly like a castle icon to full base
   art? Im specifically referring to the edges of land". Pinch over a coastline with the fingers held down, and compare the land's edge mid-pinch
   with the same zoom after the fingers lift: (1) start in the far "overview" land (tiles < LOD_MID_PX) and pinch in past it, (2) start close and
   pinch out past it. Synthetic two-finger touches, headless phone 430x932 @3x - NOT a phone. node dev/tests/coast_pinch_edges.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "cp" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000); info.build = await P.evaluate(() => KS_BUILD); info.gpuLand = await P.evaluate(() => gpuLand.on);
  /* a coast near home: the nearest land tile with sea 2 tiles south-east of it */
  info.coast = await P.evaluate(() => { terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId);
    for (let r = 0; r < 300; r++) for (let a = 0; a < 64; a++) { const x = Math.round(h.x + r * Math.cos(a / 64 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 64 * 6.283)); if (x < 3 || y < 3 || x > n - 4 || y > n - 4) continue; if (terrainAt(x, y) > 0 && terrainAt(x + 3, y + 3) === 0 && terrainAt(x - 3, y - 3) > 0) return [x, y]; } return null; });
  const goZoom = (z) => P.evaluate(([z, c]) => { setMapZoom(z); const p = tileCenterPx({ x: c[0], y: c[1] }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, [z, info.coast]);
  const touch = (type, d) => P.evaluate(([type, d]) => { const vp = document.getElementById("mapviewport"), r = vp.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const t = (id, x) => new Touch({ identifier: id, target: vp, clientX: x, clientY: cy }), list = type === "touchend" ? [] : [t(1, cx - d / 2), t(2, cx + d / 2)];
    vp.dispatchEvent(new TouchEvent(type, { touches: list, targetTouches: list, changedTouches: list.length ? list : [t(1, cx - d / 2), t(2, cx + d / 2)], bubbles: true, cancelable: true })); }, [type, d]);
  const frame = () => P.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const st = () => P.evaluate(() => { const w = document.getElementById("mapworld"), wr = w.getBoundingClientRect(), f = wr.width / w.offsetWidth; return { zoom: +mapZoom.toFixed(3), liveTilePx: +(tilePxZ() * f).toFixed(1), overview: terrainOverviewWanted() }; });
  const clip = { x: 65, y: 316, width: 300, height: 300 };   /* the middle of the screen, where the coast is */
  const shot = async (name) => { await frame(); await P.waitForTimeout(300); info[name] = await st(); await P.screenshot({ path: path.join(OUT, name + ".png"), clip }); };
  const D0 = 200;
  /* 1) far (overview land) -> pinch in x2.4 with fingers down -> lift */
  await goZoom(0.25); await P.waitForTimeout(2500); await shot("1_far_start");
  await touch("touchstart", D0); await frame(); for (const f of [1.3, 1.6, 2.0, 2.4]) { await touch("touchmove", D0 * f); await frame(); }
  await shot("2_pinched_in_fingers_down");
  await touch("touchend", 0); await P.waitForTimeout(2000); await shot("3_lifted");
  /* 2) close (detailed land) -> pinch out x0.4 with fingers down -> lift */
  await goZoom(0.6); await P.waitForTimeout(2500); await shot("4_close_start");
  await touch("touchstart", D0); await frame(); for (const f of [0.8, 0.6, 0.5, 0.4]) { await touch("touchmove", D0 * f); await frame(); }
  await shot("5_pinched_out_fingers_down");
  await touch("touchend", 0); await P.waitForTimeout(2000); await shot("6_lifted");
  console.log(JSON.stringify(info, null, 1)); console.log("ERRORS", errs.length, errs.slice(0, 3));
  await b.close();
})();
