/* Placeholder trade cargo ship mockup (Harley 2 Dec 2026: "model a cheap cargo ships as a placeholder"). Nothing is added to the game: the test loads
   the models made by dev/glb/cargo_ship.py into the running TEST page (marchGL.build), adds hidden march skins for them and sails them out with the
   stress tool, next to the Meshy dragon ship (Ghost Galleon skin) for size. Headless phone 430x932 @3x, NOT a phone.
   node dev/tests/cargo_ship_mock.js MODELDIR OUTDIR     env SIZE (march skin size, default 1.0), OLDIR (a second model set to compare, e.g. outlined) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), MD = process.argv[2], OUT = process.argv[3] || ".", SIZE = +(process.env.SIZE || 1.0);
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const RAR = ["common", "rare", "epic", "legendary"], models = {};
RAR.forEach((r) => { models["cargo_" + r] = JSON.parse(fs.readFileSync(path.join(MD, "cargo_" + r + ".json"), "utf8")); });
if (process.env.OLDIR) RAR.forEach((r) => { models["cargoOL_" + r] = JSON.parse(fs.readFileSync(path.join(process.env.OLDIR, "cargo_" + r + ".json"), "utf8")); });
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "cs" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); stressShip = STRESS_SHIPS.findIndex((s) => s[1] === "ghost_galleon"); stressSend(2); setMapZoom(1); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(8000);
  const info = await P.evaluate(({ models, SIZE }) => {
    Object.keys(models).forEach((k) => { marchGL.models[k] = marchGL.build(models[k]); const sk = { id: "mock_" + k, name: k, model: k, size: SIZE, hidden: true, lo: [0.16, 0.19, 0.27], hi: [0.5, 0.56, 0.7], glow: [0, 0, 0], hot: [0, 0, 0], thumb: "" };
      MARCH_SKINS.push(sk); MARCH_SKINS_BY_ID[sk.id] = sk; STRESS_SHIPS.push(["mock", sk.id]); });
    marchGL.bound = null;
    const send = (id, n) => { stressShip = STRESS_SHIPS.findIndex((s) => s[1] === id); stressSend(n); };
    Object.keys(models).forEach((k) => send("mock_" + k, k.indexOf("OL") > 0 ? 1 : 2));
    // clocks under the test's control (1/30 s steps)
    const pn = performance.now.bind(performance), vn = window.vnow, p0 = pn(), v0 = vn(); window.__ft = 0;
    performance.now = function () { return p0 + window.__ft; }; window.vnow = function () { return v0 + window.__ft; };
    return { build: KS_BUILD, ships: stressMarches.length, models: Object.keys(marchGL.models).length };
  }, { models, SIZE });
  const step = async (ms) => { await P.evaluate((ms) => new Promise((r) => { window.__ft += ms; requestAnimationFrame(() => requestAnimationFrame(r)); }), ms); };
  for (let k = 0; k < 14; k++) await step(1000);   // let them spread out from the base
  await P.evaluate(() => { setMapZoom(1.0); centerMapOnHome(); renderVisibleTiles(); }); await step(500); await step(33);
  await P.screenshot({ path: path.join(OUT, "mid.png") });
  // close-ups: follow one ship of each kind
  const follow = (skin, z) => P.evaluate(({ skin, z }) => { const m = stressMarches.filter((s) => s.skin === skin)[0]; if (!m) return false; const h = mapTileById(game.state.map, game.state.homeTileId), t = mapTileById(game.state.map, m.tileId),
      k = Math.min(1, (vnow() - (m.arriveAt - m.travelSec * 1000)) / (m.travelSec * 1000)); if (z) setMapZoom(z);
    const p = tileCenterPx({ x: h.x + (t.x - h.x) * k, y: h.y + (t.y - h.y) * k }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); return true; }, { skin, z });
  const kinds = ["ghost_galleon"].concat(Object.keys(models).map((k) => "mock_" + k));
  for (const z of [2.2, 1.4]) for (const sk of kinds) { if (!(await follow(sk, z))) continue; await step(300); await follow(sk); await step(33);
    await P.screenshot({ path: path.join(OUT, "z" + z + "_" + sk + ".png"), clip: { x: 65, y: 316, width: 300, height: 300 } }); }
  info.errors = errs.slice(0, 6); console.log(JSON.stringify(info)); await b.close();
})();
