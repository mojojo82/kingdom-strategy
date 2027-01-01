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
  await P.waitForTimeout(3000);
  if (process.env.SKIPR) await P.evaluate(() => { ARENA_MELEE_BASIC_SKIPS_RANGED = true; });
  await P.evaluate((ex) => { window.__EXCL = ex; }, process.env.EXCL || "hanzo,ironlily"); if (process.env.OLDARENA) await P.evaluate(() => { ARENA_BASIC_MULT_ON = false; });
  if (process.env.MULT) await P.evaluate((m) => { ARENA_MELEE_ATK_MULT = m; }, +process.env.MULT);
  await P.waitForTimeout(3000);
  await P.screenshot({path:"/tmp/mechw/sh0.png"}); for (const [nm, a, e, cap] of [["mecha_now","blackwatch2","mecha",0],["normal","blacktide","blackwatch2",0],["tank","blackwatch2","blackwatch2",0]].filter(x=>x[0]===process.argv[2])) {
   await P.evaluate(([a,e,cap]) => { const st = game.state, R = ["gareth","kessa","torvald"]; R.forEach(k => { st.heroes[k].owned = true; st.heroes[k].level = 38; });
    hexShieldCfg.shape = "sphere"; st.equippedWeapons = ["hex_shield"]; st.weaponLevels.hex_shield = 50; ARENA_HP_MULT = 50; const S = id => FORTRESS_SKINS.find(s => s.id === id);
    fortressSkin = () => S(a); arenaOpponentFortressSkin = () => S(e); const h = {}; R.forEach(k => h[k] = { owned: true, level: 38, stars: 5, skillLevels: { conquest: [3,3,3], expedition: [3,3,3] } });
    arenaOpponent = { name: "Test", townhallLevel: 16, roster: R, heroes: h, fortressTech: {}, bonus: { atk:0,hp:0,def:0,skill:0 }, weapons: { hex_shield: 50 }, esper: null, points: 100 }; setScreen("more","arena"); document.querySelectorAll(".ks-update,#ksUpdate").forEach(x=>x.remove()); renderArenaBattleScreen(); document.getElementById("arenaAttackBtn").click(); }, [a,e,cap]);
   await P.evaluate(() => document.querySelectorAll(".ks-update,#ksUpdate").forEach(x=>x.remove())); await P.waitForTimeout(3600); await P.evaluate(() => document.querySelectorAll(".ks-update,#ksUpdate").forEach(x=>x.remove())); console.log(nm, JSON.stringify(await P.evaluate(() => Object.entries(hexShieldSets).map(([k,s]) => [k, s.live, s.R])))); await P.screenshot({ path: "/tmp/mechw/gd/bg_" + nm + ".png", clip: await P.evaluate(() => { const r = document.querySelector(".arena-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: 430, height: r.height }; }) }); }
  if (process.argv[2] !== "normal") { console.log("conquest", await P.evaluate(() => { game.state.idle.shieldOn = false; setScreen("conquest"); return 1; })); await P.waitForTimeout(5000); console.log(JSON.stringify(await P.evaluate(() => Object.entries(hexShieldSets).map(([k,s]) => [k, s.live, s.R])))); await P.screenshot({ path: "/tmp/mechw/cq_" + process.argv[2] + ".png" }); }
  console.log(errs.slice(0,4)); await b.close(); })();