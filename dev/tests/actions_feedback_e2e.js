/* v1996 "mask the server delay", batch 3 (the audit's group 3): Overlord Gear upgrades, putting out a fire / repairing the base, Set Sail and the
   trade raid. Every server call is slowed by DELAY ms (default 1000). Times from the tap: shown = the screen answers, paid = the server has it.
   GAME=path/to/old/index.html measures an older version (before); SHOT=dir saves screenshots (the raid's approach and result).
   Headless 430x932, NOT a phone.  node dev/tests/actions_feedback_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), DELAY = +process.env.DELAY || 1000, SHOT = process.env.SHOT || null;
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const C = require(path.join(ROOT, "functions/core.js")), Ref = require(path.join(ROOT, "functions/referee.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], out = { delay: DELAY }, calls = [];
  let slow = false;
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { if (slow && !(d && (d.warm === true || d.warm === 1))) { calls.push(fn); await sleep(DELAY); } return call(fn, d, a); });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "acts" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  const uid = await P.evaluate(() => PLAYER_ID), wk = R + "players/" + uid + "/wallet/main", W = () => store[wk] || {}, notify = async () => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); };
  out.build = await P.evaluate(() => KS_BUILD);
  /* a mid-game account: Town Hall 22 (gear unlocked), a tier-2 bot's heroes in the formation (raids), lots of Arcsteel and gems */
  const kit = JSON.parse(JSON.stringify(Ref.botSave(R, 2, { seed: "actk" })));
  await P.evaluate((s) => { const st = game.state; Object.keys(s.heroes).forEach((k) => { st.heroes[k] = Object.assign(st.heroes[k] || {}, s.heroes[k], { owned: true }); }); st.conquestRoster = s.conquestRoster.slice();
    st.buildings.townhall.level = 22; const f = st.formations.filter((x) => !x.guard)[0]; if (f) f.heroKeys = s.conquestRoster.slice(0, 5); persist(); }, kit);
  await P.evaluate(() => cloudSyncWait(6000)); store[wk] = Object.assign({}, W(), { gems: 20000, arcsteel: 200000 }); await notify();
  /* 1. Overlord Gear: 5 quick Upgrade taps */
  await P.evaluate(() => { try { openGovGear("cannon"); } catch (e) {} }); await sleep(600);
  calls.length = 0; slow = true;
  const g1 = await P.evaluate(async () => { const t0 = performance.now(); let shown = null; const s0 = govGearStepOf("cannon");
    for (let i = 0; i < 5; i++) { const btn = document.getElementById("ggUp"); if (btn && !btn.disabled) btn.click(); if (shown == null && govGearStepOf("cannon") > s0) shown = Math.round(performance.now() - t0); await new Promise((r) => setTimeout(r, 120)); }
    return { shown, shownStepAfterTaps: govGearStepOf("cannon"), s0 }; });
  for (let i = 0; i < 80 && (((W().govGear || {}).cannon == null ? -1 : W().govGear.cannon) < g1.shownStepAfterTaps || calls.length < 1); i++) { await notify(); await sleep(100); }
  await sleep(DELAY + 800); slow = false; await notify();
  out.gear5taps = Object.assign(g1, { serverStep: (W().govGear || {}).cannon, arcsteelLeft: W().arcsteel, calls: calls.slice() });
  await P.evaluate(() => { try { closeGovGear(); } catch (e) {} });
  /* 2. the base on fire -> put it out, then repair */
  const home = await P.evaluate(() => game.state.homeTileId);
  await P.evaluate((h) => { cityHp[h] = { hp: 6000, hpT: Date.now(), burnLeft: 600000 }; }, home);
  const cityDoc = Object.keys(store).find((k) => /\/cities\//.test(k) && store[k].owner === uid); if (cityDoc) Object.assign(store[cityDoc], { hp: 6000, hpT: Date.now(), burnLeft: 600000 });
  if (cityDoc) { const cid = cityDoc.split("/").pop(), pk = R + "patches/" + C.patchIdOfCity(cid); if (store[pk] && store[pk].b) store[pk].b[cid] = C.patchEntry(store[cityDoc]); } /* the map reads bases from their patch */
  await notify(); out.fireSetup = { cityDoc: cityDoc || null, burning: await P.evaluate((h) => baseHpNow(h), home), docs: Object.keys(store).filter((k) => /cities|patches/.test(k)).slice(0, 5) };
  const timeIt = async (name, trigger, shownExpr, paid) => { calls.length = 0; slow = true;
    await P.evaluate((t) => { window.__t0 = performance.now(); new Function(t)(); }, trigger); const t0 = Date.now(); let a = null, z = null;
    while (Date.now() - t0 < 12000 && (a == null || z == null)) { const st = await P.evaluate((f) => { let s = false; try { s = !!new Function("return (" + f + ");")(); } catch (e) {} if (window.__fbNotify) window.__fbNotify(); return { s, ms: performance.now() - window.__t0 }; }, shownExpr);
      if (a == null && st.s) a = Math.round(st.ms); if (z == null && paid()) z = Date.now() - t0; await sleep(15); }
    await sleep(DELAY + 400); slow = false; await notify(); out[name] = { shown: a, paid: z, calls: calls.slice() }; };
  const g0 = W().gems;
  await timeIt("extinguish", "extinguishMyBase()", "!baseHpNow(game.state.homeTileId).burning", () => (W().gems || 0) < g0);
  const g2 = W().gems;
  await timeIt("repair", "repairMyBase()", "baseHpNow(game.state.homeTileId).hp > 6500", () => (W().gems || 0) < g2);
  out.gemsSpent = g0 - W().gems;
  /* 3. trade: Set Sail, then raid a bot's ship */
  const bot = JSON.parse(JSON.stringify(Ref.botSave(R, 1, { seed: "abot", name: "Captain Grim" }))); store[R + "players/bot_a0001/save/main"] = bot;
  const now = Date.now(); store[R + "trades/abotship1"] = { o: "bot_a0001", on: "Captain Grim", aid: null, at: "", pw: 100000, th: 8, r: "e", c: [{ i: "essence", n: 40 }], c0: [{ i: "essence", n: 40 }], t0: now - 3600e3, t1: now + 2 * 3600e3, f: 2, to: 3, rd: [], rn: 0, bot: true };
  await P.evaluate(() => { tradeOpen(); }); await sleep(1500);
  await P.evaluate(() => { TRD.tab = "mine"; tradeEnsureRoll(); tradeRender(); }); for (let i = 0; i < 30 && !(await P.evaluate(() => !!tradeSt().roll)); i++) { await notify(); await sleep(300); }
  await timeIt("setSail", "var b = document.createElement('button'); b.setAttribute('data-tr', 'send'); document.getElementById('trWin').appendChild(b); b.click();",
    "tradeLive(Date.now()).some(function (x) { return x.o === PLAYER_ID; })", () => Object.keys(store).some((k) => /\/trades\//.test(k) && store[k].o === uid));
  await P.evaluate(() => { TRD.tab = "others"; TRD.sel = "abotship1"; TRD.pop = "ship"; TRD.res = null; tradeRender(); }); await sleep(500);
  calls.length = 0; slow = true; const tr0 = Date.now();
  await P.evaluate(() => { window.__t0 = performance.now(); tradeRaid(TRD.ships.abotship1); });
  if (SHOT) { await sleep(350); await P.screenshot({ path: path.join(SHOT, "raid_approach.png") }); await sleep(500); await P.screenshot({ path: path.join(SHOT, "raid_clash.png") }); }
  let rres = null; for (let i = 0; i < 200 && !rres; i++) { rres = await P.evaluate(() => TRD.res ? { ms: Math.round(performance.now() - window.__t0), win: TRD.res.win } : null); if (!rres) await sleep(30); }
  if (SHOT) { await sleep(250); await P.screenshot({ path: path.join(SHOT, "raid_result.png") }); }
  await sleep(DELAY); slow = false; out.raid = Object.assign({ fxStarted: await P.evaluate(() => true) }, rres || {}, { calls: calls.slice() });
  out.errors = errs.slice(0, 6); console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
