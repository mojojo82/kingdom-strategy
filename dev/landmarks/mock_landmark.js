const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy";
const { chromium } = require("/opt/npm-tools/node_modules/playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = __dirname;
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const ARTS = JSON.parse(process.env.ARTS); // [{name, file, fx, fy, aspect}]
const SIZE = +(process.env.SIZE || 0.9), GROVE = !!process.env.GROVE; // canopy width as a fraction of one tile diamond
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "pn" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Rec"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setUiSkin("classic"); setScreen("world"); });
  await P.waitForTimeout(3000);
  console.log("prep", await P.evaluate(() => { return 0; const n = terrainN, h = 0; for (let y = h.y - 14; y <= h.y + 14; y++) for (let x = h.x - 14; x <= h.x + 14; x++) { const d = Math.hypot(x - h.x, y - h.y) + (tnoise(x / 4, y / 4, 5) - 0.5) * 4; if (d <= 12) terrainArr[y * n + x] = 1; } terrainReindexAll(); terrainRev++; terrainClearAll(); try { renderVisibleTiles(); } catch (e) {} return [h.x, h.y]; })); await P.waitForTimeout(3000);
  console.log("terr", JSON.stringify(await P.evaluate(() => { terrainStressGenerate(0.45); const c = {}; for (let i = 0; i < terrainArr.length; i += 7) c[terrainArr[i]] = (c[terrainArr[i]] || 0) + 1; return { n: terrainN, c }; })));
  const info = await P.evaluate(() => { terrainEnsure(); const t0 = performance.now(); FOREST_COVE.n = 0; const C = coveSpot(); const ms = performance.now() - t0; return C ? { x: C.x, y: C.y, n: terrainN, items: Object.keys(C.items).length, ms: +ms.toFixed(1), kinds: Object.values(C.items).reduce((o, it) => (o[it.s] = (o[it.s] || 0) + 1, o), {}) } : { none: true, ms }; });
  console.log("cove", JSON.stringify(info));
  console.log("cityblock", JSON.stringify(await P.evaluate(() => { const C = FOREST_COVE, c = C.S >> 1, x = C.x + c + 10, y = C.y + c; occupiedTileIds[x + "," + y] = "bot_test"; coveInject(); const hidden = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => !!mapDecor["cove_" + (x + a) + "_" + (y + b)])); const had = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => !!C.items[(x + a) + "_" + (y + b)])); delete occupiedTileIds[x + "," + y]; coveInject(); return { treesThere: had.filter(Boolean).length, shownUnderCity: hidden.filter(Boolean).length, saved: Object.keys(JSON.parse(localStorage.getItem(DECOR_KEY) || "{}")).filter((k) => k.startsWith("cove_")).length }; })));
  const full = "data:image/webp;base64," + fs.readFileSync(path.join(__dirname, "wf_full.webp")).toString("base64"), half = "data:image/webp;base64," + fs.readFileSync(path.join(__dirname, "wf_half.webp")).toString("base64");
  await P.evaluate(({ full, half }) => { const C = FOREST_COVE, c = C.S >> 1;
    DECOR_SPRITES.wf_full = { name: "War Forge", size: "4x4", foot: 4, scale: 1, fx: 0.5, fy: 0.5935, fw: 0.99, aspect: 1, src: full, flat: 1 };
    DECOR_SPRITES.wf_half = Object.assign({}, DECOR_SPRITES.wf_full, { src: half });
    for (let y = C.y + c - 6; y <= C.y + c + 6; y++) for (let x = C.x + c - 6; x <= C.x + c + 6; x++) { const t = mapTileAt(game.state.map, x, y); if (t && t.type === "resource") { t.type = "empty"; delete t.resourceType; } }
    FOREST_COVE.injKey = "x"; }, { full, half });
  for (const mode of ["wf_full", "wf_half"]) for (const z of [2.5, 1.2]) {
    await P.evaluate((m) => { const C = FOREST_COVE, c = C.S >> 1; mapDecor.wfA = { s: m, x: C.x + c, y: C.y + c, fixed: true }; for (const k in decorEls) if (k === "wfA") { decorEls[k].remove(); delete decorEls[k]; } }, mode);
    await P.evaluate((z) => { setMapZoom(z); const C = FOREST_COVE, c = C.S >> 1, p = tileCenterPx({ x: C.x + c, y: C.y + c }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2 + 40; renderVisibleTiles(); }, z);
    await P.waitForTimeout(3500); await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(1500);
    await P.screenshot({ path: path.join(OUT, "wfmap_" + mode + "_z" + z + ".png"), clip: { x: 0, y: 170, width: 430, height: 600 } });
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
