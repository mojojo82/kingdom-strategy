/* v2053 (Harley 6 Dec: "replacement march skin for the Voidspire" - his Meshy alien spire battleship). Headless (NOT a phone; swiftshader = software
   graphics, so the ms are only for before/after comparison, not phone numbers), 430x932 @3x:
   - Skins > Marches list (the new Voidspire picture),
   - the Voidspire model + texture loading, its wake (dread),
   - Voidspire ships on the map at a close zoom (1.6), the normal zoom (0.75) and far out (0.35), with a Blackwatch beside them for size,
   - ship draw cost: 40 Voidspire ships on screen, average marchGLDraw time over 60 frames.
   Run on the old page too: GAME=old_index.html node dev/tests/voidspire_march_v2053.js OUT_DIR   (default: test/index.html) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/vs2053";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], cons = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" || /march model/i.test(m.text())) cons.push(m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "vs" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  /* Skins > Marches */
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("more", "skins"); skinsTab = "march"; renderSkinsScreen(); });
  await P.waitForTimeout(1500); await P.screenshot({ path: path.join(OUT, "skins_marches.png") });
  const list = await P.evaluate(() => [...document.querySelectorAll("#skinsPanel .lb2-row")].map((r) => r.innerText.split("\n").slice(0, 2).join(" | ")));
  /* the page clock driven by the test so ships move at true speed */
  await P.evaluate(() => { setScreen("world"); setMapZoom(1.6); centerMapOnHome(); renderVisibleTiles();
    const pn = performance.now.bind(performance), vn = window.vnow, p0 = pn(), v0 = vn(); window.__ft = 0; performance.now = function () { return p0 + window.__ft; }; window.vnow = function () { return v0 + window.__ft; }; });
  const step = (ms) => P.evaluate((ms) => new Promise((r) => { window.__ft += ms; requestAnimationFrame(() => requestAnimationFrame(r)); }), ms);
  /* 5 Voidspires + 1 Blackwatch from home, then look at the ones still at sea */
  const send = (vs, bw) => P.evaluate(([vs, bw]) => { stressSend(0); game.state.formations.forEach((f) => { if (!f.guard) f.marchSkin = "voidspire"; }); stressShip = 0; stressSend(vs);
    if (bw) { const keep = stressMarches.slice(); stressShip = STRESS_SHIPS.findIndex((s) => s[1] === "voidspire_crimson"); stressSend(bw); stressMarches = keep.concat(stressMarches); stressShip = 0; stressMarchList(vnow()); } }, [vs, bw]);
  await send(6, 2);
  const look = () => P.evaluate(() => { const h = mapTileById(game.state.map, game.state.homeTileId); let best = null, bs = -1;
    stressMarches.forEach((m) => { if (m.skin !== "voidspire") return; const t = mapTileById(game.state.map, m.tileId), dx = t.x - h.x, dy = t.y - h.y, side = Math.abs(dx - dy) / (Math.abs(dx + dy) + 0.5); if (side > bs) { bs = side; best = m; } });
    const t = mapTileById(game.state.map, best.tileId), k = Math.min(1, (vnow() - (best.arriveAt - best.travelSec * 1000)) / (best.travelSec * 1000)), p = tileCenterPx({ x: h.x + (t.x - h.x) * k, y: h.y + (t.y - h.y) * k }), vp = document.getElementById("mapviewport");
    vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); });
  for (let k = 0; k < 22; k++) await step(1000); /* ~7 tiles out: spread apart */
  const st = await P.evaluate(() => ({ build: KS_BUILD, models: Object.keys(marchGL.models || {}), vsTex: !!(marchGL.models && marchGL.models.voidspire_ship && marchGL.models.voidspire_ship.tex), aura: marchShipAura(MARCH_SKINS_BY_ID.voidspire) }));
  for (const z of [1.6, 0.75, 0.35]) { await P.evaluate((z) => setMapZoom(z), z); await look(); await step(33); await step(33); await step(33);
    await P.screenshot({ path: path.join(OUT, "zoom_" + z + ".png"), clip: { x: 0, y: 260, width: 430, height: 420 } }); }
  /* draw cost: 40 Voidspires at the normal zoom */
  await P.evaluate(() => setMapZoom(0.75)); await send(40, 0); for (let k = 0; k < 3; k++) await step(1000);
  await P.evaluate(() => { window.__rt = Object.getPrototypeOf(performance).now.bind(performance); centerMapOnHome(); renderVisibleTiles(); const f = window.marchGLDraw; window.__gd = [];
    window.marchGLDraw = function () { const t0 = window.__rt(); const r = f.apply(this, arguments); window.__gd.push(window.__rt() - t0); return r; }; });
  for (let k = 0; k < 60; k++) await step(33);
  const cost = await P.evaluate(() => { const a = window.__gd.slice(5).sort((x, y) => x - y); const avg = a.reduce((s, x) => s + x, 0) / (a.length || 1);
    return { frames: a.length, avgMs: +avg.toFixed(2), medMs: +(a[a.length >> 1] || 0).toFixed(2), ships: stressMarches.length }; });
  await P.screenshot({ path: path.join(OUT, "forty.png") });
  console.log(JSON.stringify({ skinsList: list, state: st, drawCost40: cost }, null, 1));
  console.log("console", cons.slice(0, 6)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
