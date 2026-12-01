/* v1955 (Harley: "Replace the ghost galleon march with this as is"): the Ghost Galleon march skin draws the Meshy dragon ship (art/models/dragon_ship).
   Checks the model + 2K texture load, then shots of stress-tool ships at a close and a middle zoom, and frame times of 60 stress ships with each test ship
   (swiftshader = graphics on the CPU, NOT a phone - only the comparison means anything; the phone's FPS counter is the real answer).
   node dev/tests/dragon_ship.js [OUTDIR]   env GAME (another index.html for a before/after) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || ".";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], warns = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") warns.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "dr" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const pick = (id) => P.evaluate((id) => { stressShip = STRESS_SHIPS.findIndex((s) => s[1] === id); stressSend(0); }, id);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(2000);
  // close look: 6 dragon ships, follow the first one
  await pick("ghost_galleon");
  await P.evaluate(() => { stressSend(6); setMapZoom(2.5); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(9000);
  const info = await P.evaluate(() => { const m = marchGL.models && marchGL.models.dragon_tx; return { build: KS_BUILD, loaded: !!m, tex: !!(m && m.tex), corners: m ? m.n : 0, skin: MARCH_SKINS_BY_ID.ghost_galleon.model }; });
  console.log("model", JSON.stringify(info));
  const shipAt = () => P.evaluate(() => { const m = stressMarches[0], t = mapTileById(game.state.map, m.tileId), h = mapTileById(game.state.map, game.state.homeTileId), k = Math.min(1, (vnow() - (m.arriveAt - m.travelSec * 1000)) / (m.travelSec * 1000));
    return { x: h.x + (t.x - h.x) * k, y: h.y + (t.y - h.y) * k }; });
  for (const [z, nm] of [[2.5, "close"], [1.2, "mid"]]) {
    const s = await shipAt();
    await P.evaluate(([x, y, z]) => { setMapZoom(z); const p = tileCenterPx({ x: x, y: y }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, [s.x, s.y, z]);
    await P.waitForTimeout(2500); await P.screenshot({ path: path.join(OUT, "dragon_" + nm + ".png") });
  }
  // the same spot with the old textured Galleon and your own ship, for a side-by-side look
  for (const [id, nm] of [["ghost_galleon_tx", "galleon_tx"]]) {
    await pick(id); await P.evaluate(() => { stressSend(6); setMapZoom(2.5); centerMapOnHome(); }); await P.waitForTimeout(9000);
    const s = await shipAt(); await P.evaluate(([x, y]) => { const p = tileCenterPx({ x: x, y: y }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, [s.x, s.y]);
    await P.waitForTimeout(2500); await P.screenshot({ path: path.join(OUT, nm + "_close.png") });
  }
  // frame times: 60 stress ships at a middle zoom, each test ship in turn
  const measure = () => P.evaluate(async () => { const t = []; await new Promise((done) => { let i = 0, last = performance.now(); const st = (n) => { if (i) t.push(n - last); last = n; if (i++ > 60) return done(); requestAnimationFrame(st); }; requestAnimationFrame(st); });
    t.sort((a, b) => a - b); return { avgMs: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1), medMs: +t[t.length >> 1].toFixed(1) }; });
  for (const [id, nm] of [["", "mine (Voidspire)"], ["ghost_galleon_tx", "old textured Galleon (8.5k, 1K)"], ["ghost_galleon", "dragon (2.75k, 2K)"]]) {
    await pick(id); await P.evaluate(() => { stressSend(60); setMapZoom(1.0); centerMapOnHome(); renderVisibleTiles(); }); await P.waitForTimeout(6000);
    const r = await measure(); r.ships = await P.evaluate(() => stressMarches.length); console.log("60 ships", nm.padEnd(32), JSON.stringify(r));
  }
  console.log("warnings", warns.filter((w) => /march|webgl|gl/i.test(w)).slice(0, 5)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
