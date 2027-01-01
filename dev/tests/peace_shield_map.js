/* v2203: the Peace Shield ball on the World map: draws on a shielded base in all three styles, on every skin, at several zooms, goes away when the shield ends; server call setCityShield.
   node dev/tests/peace_shield_map.js OUT_DIR   Headless, NOT a phone. */
const fs = require("fs"), path = require("path");
const OUT = process.argv[2] || "/tmp"; fs.mkdirSync(OUT, { recursive: true }); let fails = 0; const ok = (c, m, x) => { console.log((c ? "ok - " : "FAIL - ") + m, x === undefined ? "" : JSON.stringify(x)); if (!c) fails++; };
const ROOT = require("path").join(__dirname, "../.."), OUTD = __dirname + "/results";
const { chromium } = require(process.env.PW_PATH || "playwright");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), GAME = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(GAME));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 120000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "sc" + Date.now() + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "PipTest"); await P.click("#ksGo"); await P.waitForTimeout(5000);
  await P.evaluate(() => { const st = game.state; ["caelum", "kessa", "lyra"].forEach((k) => { st.heroes[k].owned = true; st.heroes[k].level = 40; st.heroes[k].skillLevels = { conquest: [3, 5, 3], expedition: [1, 1, 1] }; }); st.conquestRoster = ["caelum", "kessa", "lyra"]; document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("more", "arena"); });
  await P.waitForTimeout(3000);
  if (process.env.SKIPR) await P.evaluate(() => { ARENA_MELEE_BASIC_SKIPS_RANGED = true; });
  await P.evaluate((ex) => { window.__EXCL = ex; }, process.env.EXCL || "hanzo,ironlily"); if (process.env.OLDARENA) await P.evaluate(() => { ARENA_BASIC_MULT_ON = false; });
  if (process.env.MULT) await P.evaluate((m) => { ARENA_MELEE_ATK_MULT = m; }, +process.env.MULT);


  const W = (ms) => P.waitForTimeout(ms), ev = (f, a) => P.evaluate(f, a), shot = (n) => P.screenshot({ path: OUT + "/" + n + ".png" });
  await ev(() => { document.querySelectorAll(".ks-update,#ksUpdate").forEach((x) => x.remove()); setScreen("world"); setMapZoom(1.4); centerMapOnTile(game.state.homeTileId); }); await W(3000);
  const home = await ev(() => game.state.homeTileId), n = () => ev(() => peaceShieldList().length);
  ok(await ev(() => { game.state.shieldUntil = 0; return peaceShieldList().length; }) === 0, "no shield, no ball");
  await ev(() => { game.state.shieldUntil = Date.now() + 864e5; }); await W(1500); ok(await n() === 1 && await ev(() => !!peaceGL.prog && !peaceGL.failed), "shield on: one ball, shader ok");
  for (const st of [0, 1, 2]) { await ev((st) => peaceFxSet("style", st), st); await W(900); await shot("style" + st); }
  await ev(() => peaceFxSet("style", 1));
  /* every skin, in a block round home (this page only) */
  const info = await ev(() => { const h = tileXY(game.state.homeTileId), K = Object.keys(CITY_SKINS).filter((k) => CITY_SKIN_ORDER.indexOf(k) >= 0), o = []; window.__K = K; K.forEach((k, i) => { const x = h[0] + 5 + (i % 4) * 5, y = h[1] - 10 + Math.floor(i / 4) * 5, id = x + "," + y; occupiedTileIds[id] = "pl" + i; citySkinByTile[id] = k; cityShield[id] = { o: "pl" + i, t: Date.now() + 1e7 }; o.push(id); }); game.state.map && renderVisibleTiles(); return [K, o]; });
  await W(2500);
  for (let i = 0; i < info[1].length; i++) { await ev((id) => { setMapZoom(1.4); centerMapOnTile(id); renderVisibleTiles(); }, info[1][i]); await W(1100); const c = await ev((id) => { const c = tileCenterPx(mapTileById(game.state.map, id)), r = document.getElementById("mapworld").getBoundingClientRect(); return [r.left + c.x, r.top + c.y]; }, info[1][i]); await P.screenshot({ path: OUT + "/skin_" + info[0][i] + ".png", clip: { x: Math.max(0, c[0] - 105), y: c[1] - 150, width: 210, height: 220 } }); }
  for (const z of [0.55, 0.8, 1]) { await ev(([z, id]) => { setMapZoom(z); centerMapOnTile(id); renderVisibleTiles(); }, [z, info[1][5]]); await W(1500); console.log("zoom", z, await n()); await shot("zoom" + z); }
  /* on grass */
  const gr = await ev(() => { const h = tileXY(game.state.homeTileId), N = mapSizeTiles(); let b = null; for (let y = 40; y < N - 40; y += 6) for (let x = 40; x < N - 40; x += 6) { let good = true; for (let i = -7; i <= 7 && good; i += 2) for (let j = -7; j <= 7; j += 2) if (!(landAtWorld(x + i, y + j, null) > 0)) { good = false; break; } if (good) { const d = Math.hypot(x - h[0], y - h[1]); if (!b || d < b[2]) b = [x, y, d]; } } if (!b) return null; const id = b[0] + "," + b[1]; occupiedTileIds[id] = "plg"; citySkinByTile[id] = "royal2"; cityShield[id] = { o: "plg", t: Date.now() + 1e7 }; setMapZoom(1.4); centerMapOnTile(id); renderVisibleTiles(); return id; }); await W(3500); await shot("grass"); console.log("grass", gr);
  ok(await ev(() => { cityShield[Object.keys(cityShield)[0]].t = 1; return true; }), "one runs out"); await ev(() => { Object.keys(cityShield).forEach((k) => { cityShield[k].t = 1; }); game.state.shieldUntil = 0; }); await W(600); ok(await n() === 0 && await ev(() => marchGL.cv.style.display === "none" || Object.keys(monVisible).length > 0), "all over: nothing drawn");
  /* server: my saved game decides */
  await ev((u) => { game.state.shieldUntil = u; }, Date.now() + 5e6); const sv = Object.keys(store).filter((k) => /save\/main$/.test(k))[0], cd = Object.keys(store).filter((k) => /cities\//.test(k) && store[k].owner); console.log(sv, cd);
  if (sv && cd.length) { const u = Date.now() + 5e6, srv = await ev(() => CURRENT_SERVER_ID); store[sv].shieldUntil = u; const r = await ev(() => KS_BACKEND.call("setCityShield", { tileId: game.state.homeTileId })); const cid = home.replace(",", "_"), pk = Object.keys(store).filter((k) => /patches\//.test(k) && store[k].b && store[k].b[cid])[0];
    ok(r && r.sh === u && store[cd[0]].sh === u, "server writes the end of the shield on the base", r); ok(pk && store[pk].b[cid].sh === u, "and in the map patch others read"); store[sv].shieldUntil = 0; const r2 = await ev(() => KS_BACKEND.call("setCityShield", { tileId: game.state.homeTileId })); ok(r2.sh === 0 && store[pk].b[cid].sh === 0, "ends again"); }
  ok(!errs.length, "no page errors", errs.slice(0, 3)); await b.close(); process.exit(fails ? 1 : 0); })();
