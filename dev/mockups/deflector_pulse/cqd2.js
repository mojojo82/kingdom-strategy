/* How much do weapons decide an Arena fight? Lv80 5* heroes skills 5, full fortress research both sides. EXCL=hanzo,ironlily (default). Run: PW_PATH=playwright CHROME_PATH=... node dev/balance/weapons_impact.js */
const fs = require("fs"), path = require("path");
const ROOT = require("path").join("/home/claude/kingdom-strategy"), OUTD = __dirname + "/results";
const { chromium } = require("playwright");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), GAME = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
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
  await P.waitForTimeout(1500); const W = process.argv[2]; await P.evaluate((id) => { const st = game.state; fortressSkin = () => FORTRESS_SKINS.find(s => s.id === id); hexShieldCfg.shape = "sphere"; st.equippedWeapons = ["hex_shield","deflector_dome","orbit_shield"]; st.equippedWeapons.forEach(w => st.weaponLevels[w] = 30); WEAPON_DEFS_BY_ID.deflector_dome.p.dur = 14; window.__h = 0; const f0 = defFxDomeHit; defFxDomeHit = (k, b) => { __h++; f0(k, b); }; setScreen("conquest"); document.querySelectorAll(".ks-update,#ksUpdate").forEach(x=>x.remove()); }, W);
  await P.evaluate(() => { const I = game.state.idle; window.__L = Object.keys(I).filter(k => /level|stage|chapter/i.test(k)).map(k => k + "=" + I[k]); const e0 = setInterval(() => { (I.enemies || []).forEach(e => { e.type = "boss"; e.arrived = true; e.hp = e.maxHp = 1e9; }); I.playerHp = 1e9; I.shield = 1e9; }, 200); }); await P.waitForTimeout(16000); console.log("types", JSON.stringify(await P.evaluate(() => [__L, typeof IDLE_ENEMY_SHOT_FLIGHT_SEC !== "undefined" ? IDLE_ENEMY_SHOT_FLIGHT_SEC : 0, (game.state.idle.enemies||[]).map(e => e.type).slice(0,4)]))); console.log(W, JSON.stringify(await P.evaluate(() => [game.state.idle.shieldMax, __h, (DEF_FX.c||{}).dome, appScreen, Object.entries(hexShieldSets).map(([k,s]) => [k, s.live, s.R])]))); await P.screenshot({ path: "/tmp/mechw/cqd_" + W + ".png", clip: { x: 0, y: 60, width: 430, height: 420 } });
  console.log(errs); await b.close(); })();