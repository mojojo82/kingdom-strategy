/* v2049 (Harley 6 Dec: "the uploaded model replace crimson voidspire and that march skin gets renamed to Blackwatch. Also make all "boat" march skins use
   the dreadwake as their default wake method. also remove the "test" from halo 7"). Headless (NOT a phone), 430x932 @3x:
   - Skins > Marches list (names, the new Blackwatch picture),
   - which wake each march skin draws (marchShipAura), the Blackwatch model + texture loading,
   - stress ships of each boat on the map at a close zoom (dread wake), Blackwatch next to Voidspire, and the water-wake test mode (stress button).
   node dev/tests/blackwatch_march_v2049.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/bw2049";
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
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" || /march model|aura|wake/i.test(m.text())) cons.push(m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "bw" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  /* Skins > Marches */
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("more", "skins"); skinsTab = "march"; renderSkinsScreen(); });
  await P.waitForTimeout(1500); await P.screenshot({ path: path.join(OUT, "skins_marches.png") });
  const list = await P.evaluate(() => [...document.querySelectorAll("#skinsPanel .lb2-row")].map((r) => r.innerText.split("\n").slice(0, 2).join(" | ")));
  const auras = await P.evaluate(() => MARCH_SKINS.map((k) => k.id + "=" + marchShipAura(k) + (k.hidden ? " (hidden)" : "")));
  /* ships on the map: the page clock driven by the test so the effects move at true speed */
  await P.evaluate(() => { setScreen("world"); setMapZoom(1.6); centerMapOnHome(); renderVisibleTiles();
    const pn = performance.now.bind(performance), vn = window.vnow, p0 = pn(), v0 = vn(); window.__ft = 0; performance.now = function () { return p0 + window.__ft; }; window.vnow = function () { return v0 + window.__ft; }; });
  const step = (ms) => P.evaluate((ms) => new Promise((r) => { window.__ft += ms; requestAnimationFrame(() => requestAnimationFrame(r)); }), ms);
  const shots = {};
  for (const [label, skin] of [["blackwatch", "voidspire_crimson"], ["voidspire", "voidspire"], ["galleon", "ghost_galleon"], ["gilded", "voidspire_gilded"]]) {
    await P.evaluate((skin) => { stressSend(0); game.state.formations.forEach((f) => { if (!f.guard) f.marchSkin = skin; }); stressShip = 0; stressSend(6); }, skin);
    for (let k = 0; k < 7; k++) await step(1000);
    const st = await P.evaluate(() => { const h = mapTileById(game.state.map, game.state.homeTileId); let best = null, bs = -1;
      stressMarches.forEach((m) => { const t = mapTileById(game.state.map, m.tileId), dx = t.x - h.x, dy = t.y - h.y, side = Math.abs(dx - dy) / (Math.abs(dx + dy) + 0.5); if (side > bs) { bs = side; best = m; } });
      const t = mapTileById(game.state.map, best.tileId), k = Math.min(1, (vnow() - (best.arriveAt - best.travelSec * 1000)) / (best.travelSec * 1000)), p = tileCenterPx({ x: h.x + (t.x - h.x) * k, y: h.y + (t.y - h.y) * k }), vp = document.getElementById("mapviewport");
      vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles();
      return { skin: best.marchSkin || null, models: Object.keys(marchGL.models || {}), bwTex: !!(marchGL.models && marchGL.models.blackwatch_ship && marchGL.models.blackwatch_ship.tex), wake: marchWake.prog ? { ready: marchWake.ready, failed: marchWake.failed } : null, auraFailed: marchAura.failed }; });
    await step(33); await step(33);
    await P.screenshot({ path: path.join(OUT, label + ".png"), clip: { x: 0, y: 260, width: 430, height: 420 } });
    shots[label] = st;
  }
  /* water-wake test mode on the Blackwatch */
  await P.evaluate(() => { stressSend(0); game.state.formations.forEach((f) => { if (!f.guard) f.marchSkin = "voidspire_crimson"; }); stressSend(6); marchAuraMode = MARCH_AURA_WATER; });
  for (let k = 0; k < 7; k++) await step(1000);
  await P.evaluate(() => { const vp = document.getElementById("mapviewport"), m = stressMarches[0], h = mapTileById(game.state.map, game.state.homeTileId), t = mapTileById(game.state.map, m.tileId), k = Math.min(1, (vnow() - (m.arriveAt - m.travelSec * 1000)) / (m.travelSec * 1000)), p = tileCenterPx({ x: h.x + (t.x - h.x) * k, y: h.y + (t.y - h.y) * k }); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); });
  await step(33); await step(33); await P.screenshot({ path: path.join(OUT, "blackwatch_water_mode.png"), clip: { x: 0, y: 260, width: 430, height: 420 } });
  const waterAura = await P.evaluate(() => marchShipAura(MARCH_SKINS_BY_ID.voidspire_crimson));
  /* castle zoom: no wake there */
  await P.evaluate(() => { marchAuraMode = 0; setMapZoom(0.2); centerMapOnHome(); renderVisibleTiles(); }); await step(500);
  const castle = await P.evaluate(() => marchShipAura(MARCH_SKINS_BY_ID.voidspire));
  console.log(JSON.stringify({ build: await P.evaluate(() => KS_BUILD), skinsList: list, auraPerSkin: auras, ships: shots, waterModeAura: waterAura, castleZoomAura: castle }, null, 1));
  console.log("console", cons.slice(0, 6)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
