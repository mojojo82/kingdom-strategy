/* v1993 repro (Harley 3 Dec: "There is missing data from the warfare report in trades ... The reports should be like world pvp. Literally the same fight
   model, but minus troops or aka identical to an arena battle"). Bob (a kitted player save) raids (1) a server bot's ship and (2) Alice's ship (a kitted
   player), then opens each Warfare Battle Report; the fight numbers are printed next to an Arena fight of the same two sides.
   Headless phone 430x932 @3x, NOT a phone.  node dev/tests/trade_report_repro.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const Ref = require(path.join(ROOT, "functions/referee.js")), C = require(path.join(ROOT, "functions/core.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function player(b, email, name, errs) {
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(name + ": " + e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(name + ": " + m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", email); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", name); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(2500);
  return P;
}
const until = async (P, fn, arg, ms) => { const t0 = Date.now(); for (;;) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); if (await P.evaluate(fn, arg)) return true; if (Date.now() - t0 > (ms || 20000)) return false; await sleep(400); } };
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const A = await player(b, "alice" + process.pid + "@test.dev", "Alice", errs), B = await player(b, "bob" + process.pid + "@test.dev", "Bob", errs);
  info.build = await B.evaluate(() => KS_BUILD);
  /* kit both players like mid-game accounts (a tier-2 bot's heroes / weapons / esper / fortress), keep them players */
  const kit = async (P, seed) => { const s = JSON.parse(JSON.stringify(Ref.botSave(R, 2, { seed }))); await P.evaluate((s) => { const st = game.state;
      Object.keys(s.heroes).forEach((k) => { st.heroes[k] = Object.assign(st.heroes[k] || {}, s.heroes[k], { owned: true }); }); st.conquestRoster = s.conquestRoster.slice();
      st.equippedWeapons = s.equippedWeapons.slice(); st.weaponLevels = Object.assign({}, st.weaponLevels || {}, s.weaponLevels); st.equippedEsper = s.equippedEsper || Object.keys(ESPER_DEFS)[0]; st.fortressTech = s.fortressTech;
      st.buildings.townhall.level = s.buildings.townhall.level;
      const f = st.formations.filter((x) => !x.guard)[0]; if (f) f.heroKeys = s.conquestRoster.slice(0, 5); const gd = st.formations.filter((x) => x.guard)[0]; if (gd) { gd.heroKeys = s.conquestRoster.slice(0, 5); st.guardOn = true; }
      persist(); cloudSyncNow(true, true); }, s); await sleep(2500); };
  await kit(B, "bobk"); await kit(A, "alik");
  /* (1) a server bot's ship, (2) Alice's ship */
  const bot = JSON.parse(JSON.stringify(Ref.botSave(R, 1, { seed: "botx", name: "Captain Grim" }))); store[R + "players/bot_x0001/save/main"] = bot;
  const now = Date.now(), ship = (o, on, extra) => Object.assign({ o, on, aid: null, at: "", pw: 1000000, th: 12, r: "e", c: [{ i: "essence", n: 40 }, { i: "speedup_general_1h", n: 3 }], c0: [{ i: "essence", n: 40 }, { i: "speedup_general_1h", n: 3 }], t0: now - 3600e3, t1: now + 2 * 3600e3, f: 2, to: 3, rd: [], rn: 0 }, extra || {});
  store[R + "trades/botship001"] = ship("bot_x0001", "Captain Grim", { bot: true });
  const aliceId = await A.evaluate(() => PLAYER_ID); store[R + "trades/aliship001"] = ship(aliceId, "Alice");
  await B.evaluate(() => { tradeOpen(); }); await until(B, () => !!(TRD.ships.botship001 && TRD.ships.aliship001));
  for (const id of ["botship001", "aliship001"]) {
    await B.evaluate((id) => { TRD.sel = id; TRD.pop = "ship"; TRD.res = null; tradeRender(); }, id); await sleep(400);
    await B.evaluate((id) => tradeRaid(TRD.ships[id]), id); await until(B, () => !!TRD.res && !TRD.busy, null, 30000); await sleep(600);
  }
  await B.evaluate(() => { TRD.res = null; TRD.pop = "hist"; TRD.htab = "war"; tradeRender(); }); await sleep(500); await B.screenshot({ path: path.join(OUT, "1_warfare.png") });
  info.war = await B.evaluate(() => (TRD.warL || []).map((e) => ({ k: e.k, w: e.w, on: e.on, f: e.f ? { ap: e.f.ap, dp: e.f.dp, al: e.f.al, dl: e.f.dl, ar: e.f.ar, dr: e.f.dr, ah: e.f.ah, dh: e.f.dh, ai: !!e.f.ai, di: e.f.di ? { pw: e.f.di.pw, pb: e.f.di.pb, weapons: e.f.di.weapons, esper: e.f.di.esper, bonus: e.f.di.bonus, heroes: e.f.di.heroes, equip: (e.f.di.equip || []).length, cards: e.f.di.cards, gear: e.f.di.gear } : null } : null })));
  for (let i = 0; i < 2; i++) {
    await B.evaluate((i) => tradeBatOpen(i), i); await sleep(900); await B.screenshot({ path: path.join(OUT, "2_report_" + i + ".png") });
    await B.evaluate(() => { document.querySelector("#repFull .rf-body").scrollTop = 1400; }); await sleep(300); await B.screenshot({ path: path.join(OUT, "2_report_" + i + "_b.png") });
    await B.evaluate(() => tradeRepClose());
  }
  info.errors = errs.slice(0, 8); console.log(JSON.stringify(info, null, 1)); await b.close();
})();
