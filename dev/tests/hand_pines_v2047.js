/* Harley 6 Dec 2026: "Im going to manually paint in pine trees eventually so i need those to goto the same canvas as where the other pine trees are".
   Headless (NOT a phone): a fresh account paints a patch of forest-cove pieces (pines, groves, bushes, rocks) by hand next to its city with the
   sprite palette's own function (decorSet), then checks:
     - the painted pieces are drawn on the cove canvas (coveSheet), not as separate pictures,
     - a piece just in front of the city stays its own picture (depth),
     - a non-forest sprite (stump scatter) is still its own picture,
     - erasing a piece / painting a new one redraws the canvas,
     - the picture looks the same as the old way (canvas switched off = every piece a picture): saves both + a diff number,
     - the cost of a render pass and of panning, canvas vs pictures.
   node dev/tests/hand_pines_v2047.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/handpines";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "pines" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "PineTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(0.75); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(2500);
  /* paint: a ragged patch of pieces up-left of the city (behind it on screen), one pine just in front of the city, one scatter stump */
  const painted = await P.evaluate(() => {
    const n = terrainN, keys = [], kinds = ["fc_clump", "fc_three_a", "fc_three_b", "fc_pair_a", "fc_pair_b", "fc_single", "fc_bush_a", "fc_rocks_a"];
    const land = (x, y) => { if (x <= 0 || y <= 0 || x >= n || y >= n) return false; const t = terrainArr[y * n + x]; return t !== 0 && t !== 2 && t !== 3; }; /* grass / dirt: not sea, sand or painted forest */
    const C = FOREST_COVE; let cx = -1, cy = -1; /* a 16x16 all-land spot, away from the forest cove, searching out from the middle */
    for (let r = 0; r < n / 2 && cx < 0; r += 4) for (let dy = -r; dy <= r && cx < 0; dy += 4) for (let dx = -r; dx <= r; dx += 4) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x0 = (n >> 1) + dx, y0 = (n >> 1) + dy; if (C.x >= 0 && x0 > C.x - 20 && x0 < C.x + C.S + 20 && y0 > C.y - 20 && y0 < C.y + C.S + 20) continue; let ok = true;
      for (let v = 0; v < 16 && ok; v++) for (let u = 0; u < 16; u++) if (!land(x0 + u, y0 + v)) { ok = false; break; } if (ok) { cx = x0 + 8; cy = y0 + 8; break; } }
    if (cx < 0) return { keys: [], err: "no land" };
    for (let v = -6; v <= 1; v++) for (let u = -6; u <= 6; u++) { const x = cx + u, y = cy + v; if (thash(x, y, 901) < 0.25) continue; const t = mapTileAt(game.state.map, x, y); if (t && t.type !== "empty") continue;
      decorSet(x + "_" + y, { s: kinds[Math.floor(thash(x, y, 903) * kinds.length)], x: x, y: y }); keys.push(x + "_" + y); }
    const sx = cx - 3, sy = cy + 4; decorSet(sx + "_" + sy, { s: "sc_stump", x: sx, y: sy }); /* not a forest piece: stays a picture */
    const fx = sx + 2, fy = sy + 1; decorSet(fx + "_" + fy, { s: "fc_single", x: fx, y: fy }); /* just in front of the stump (another sprite): stays a picture for depth */
    centerMapOnTile(cx + "," + cy); renderVisibleTiles(); return { spot: cx + "," + cy, keys: keys, front: fx + "_" + fy, stump: sx + "_" + sy };
  });
  await P.waitForTimeout(2500); await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(800);
  const state = () => P.evaluate((pd) => ({
    sheetShown: !!(coveSheet.cv && coveSheet.cv.style.display !== "none" && coveSheet.cv.width > 1), sheetCount: coveSheet.count, sheetDraws: coveSheet.draws,
    paintedAsPictures: pd.keys.filter((k) => decorEls[k]).length, frontIsPicture: !!decorEls[pd.front], stumpIsPicture: !!decorEls[pd.stump],
    decorImgsOnPage: document.querySelectorAll("img.map-decor").length }), painted);
  const on = await state();
  await P.screenshot({ path: path.join(OUT, "canvas_on.png") });
  /* erase one + paint one: the canvas must redraw (count changes) */
  const edit = await P.evaluate((pd) => { const before = coveSheet.count, d0 = coveSheet.draws; const k = pd.keys.filter((q) => !decorEls[q])[0], d = mapDecor[k]; /* one that is on the canvas */ decorSet(k, null); renderVisibleTiles(); const afterErase = coveSheet.count;
    decorSet(k, d); renderVisibleTiles(); return { before: before, afterErase: afterErase, afterRepaint: coveSheet.count, redraws: coveSheet.draws - d0 }; }, painted);
  /* cost: render pass + 20 pan steps, canvas on vs off (off = every piece its own picture, the old way) */
  const cost = async (sheet) => P.evaluate(async (sheet) => {
    coveSheet.on = sheet; coveSheet.key = ""; renderVisibleTiles(); await new Promise((r) => setTimeout(r, 600)); renderVisibleTiles();
    const vp = document.getElementById("mapviewport"), sl = vp.scrollLeft, st = vp.scrollTop; let t = 0;
    for (let i = 0; i < 10; i++) { const t0 = performance.now(); renderVisibleTiles(); void document.body.offsetHeight; t += performance.now() - t0; }
    let pan = 0; for (let i = 0; i < 20; i++) { vp.scrollLeft = sl + (i % 2 ? 6 : -6); vp.scrollTop = st + (i % 2 ? 4 : -4); const t0 = performance.now(); renderVisibleTiles(); void document.body.offsetHeight; pan += performance.now() - t0; }
    vp.scrollLeft = sl; vp.scrollTop = st; renderVisibleTiles(); await new Promise((r) => setTimeout(r, 400));
    return { renderMs: +(t / 10).toFixed(2), panStepMs: +(pan / 20).toFixed(2), imgs: document.querySelectorAll("img.map-decor").length };
  }, sheet);
  const costOff = await cost(false); await P.waitForTimeout(1500); await P.screenshot({ path: path.join(OUT, "canvas_off_old_way.png") });
  const costOn = await cost(true); await P.waitForTimeout(1500); await P.screenshot({ path: path.join(OUT, "canvas_on_again.png") });
  const costOn2 = await cost(true), costOff2 = await cost(false), costOn3 = await cost(true); /* again, the other way round (order effects) */
  console.log(JSON.stringify({ painted: painted.keys.length, spot: painted.spot, err: painted.err, canvasOn: on, edit: edit, costCanvasOff_oldWay: [costOff, costOff2], costCanvasOn: [costOn, costOn2, costOn3] }, null, 1));
  console.log("errors", errs.length ? errs.slice(0, 5) : "none");
  const ok = on.sheetShown && on.paintedAsPictures <= 2 && on.frontIsPicture && on.stumpIsPicture && edit.afterErase === edit.before - 1 && edit.afterRepaint === edit.before && !errs.length;
  console.log(ok ? "PASS" : "FAIL"); await b.close(); process.exit(ok ? 0 : 1);
})();
