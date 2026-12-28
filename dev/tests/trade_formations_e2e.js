/* v2113: picking a formation for a raid and for each trade ship, on the local stand-ins (headless phone, NOT a phone). W / H = other screen size. node dev/tests/trade_formations_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const oldHash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
const H3 = 3 * 3600e3;
function ship(id, at, on, p, r) { const now = Date.now(), t0 = now - p * H3; store["envs/test/trades/" + id] = { o: "bot_" + id, on, aid: at ? "a_" + at : null, at, pw: 300000 + (id.length * 7919) % 200000, th: 14, r: r || "c",
  c: [{ i: "essence", n: 12 }, { i: "arcsteel", n: 150 }, { i: "res", n: 9000 }], c0: [{ i: "essence", n: 12 }, { i: "arcsteel", n: 150 }, { i: "res", n: 9000 }], t0, t1: t0 + H3, f: 1, to: 2, rd: [], rn: 0, bot: true }; }
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const ctx = await b.newContext({ viewport: { width: +(process.env.W || 430), height: +(process.env.H || 932) }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ts" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(3000);
  info.build = await P.evaluate(() => KS_BUILD);
  ship("shipe2e01", "TIDE", "Mika_07", 0.4, "e"); store["envs/test/players/bot_shipe2e01/save/main"] = JSON.parse(JSON.stringify(await P.evaluate(() => { var s = JSON.parse(JSON.stringify(stateForOwnSave())); s.isBot = true; return s; })));
  const shot = (n) => P.screenshot({ path: path.join(OUT, n) }), nt = () => P.evaluate(() => window.__fbNotify && window.__fbNotify());
  await P.evaluate(() => { const S = game.state; ["gareth", "lyra", "roran", "sera", "torvald", "kessa"].forEach((k) => { S.heroes[k].owned = true; S.heroes[k].level = 40; });
    S.formations[0].heroKeys = ["gareth", "lyra", "torvald"]; S.formations[1].heroKeys = ["roran", "sera", "kessa"]; S.formations[1].name = "Sea Wolves"; S.formations[2].heroKeys = []; persist(); cloudSyncNow(true, true); }); await sleep(1500);
  await P.evaluate(() => { tradeOpen(); TRD.sel = "shipe2e01"; TRD.pop = "ship"; }); await nt(); await sleep(1500); await P.evaluate(() => { TRD.sel = "shipe2e01"; TRD.pop = "ship"; tradeRender(); }); await sleep(900); await shot("1_raid_pick.png");
  const picks = () => P.evaluate(() => [].map.call(document.querySelectorAll("#trPop .tr-fm"), (b) => ({ t: b.querySelector("b").textContent, on: b.classList.contains("on"), off: b.disabled })));
  info.raid0 = await picks(); await P.click('#trPop [data-tr="fm"][data-i="1"]'); info.raid1 = await picks(); await shot("2_raid_picked.png");
  await P.click('#trPop [data-tr="raid"]'); for (let i = 0; i < 30 && !(await P.evaluate(() => TRD.res)); i++) { await nt(); await sleep(400); } info.res = await P.evaluate(() => ({ win: TRD.res && TRD.res.win, note: TRD.note, heroes: ((KSW.trade.w || [])[0] || {}).f && KSW.trade.w[0].f.ah.map((x) => x[0]) })); await shot("3_raided.png");
  await P.evaluate(() => { TRD.tab = "mine"; TRD.sel = null; TRD.res = null; TRD.pop = "sail"; tradeEnsureRoll(); tradeRender(); }); await sleep(2500); await shot("4_sail_pick.png"); info.sail0 = await picks();
  await P.click('#trPop [data-tr="fm"][data-i="1"]'); await P.click('#trPop [data-tr="send"]'); for (let i = 0; i < 20 && !(await P.evaluate(() => !TRD.busy && KSW.trade.out.length === 1)); i++) { await nt(); await sleep(400); }
  await P.evaluate(() => { TRD.pop = "sail"; tradeRender(); }); await sleep(1200); info.sail1 = await picks(); await shot("5_second_ship.png");
  info.again = await P.evaluate(() => KS_BACKEND.call("tradeSend", { from: 1, fm: 1, fn: "x", heroes: ["roran"], fort: 1 }).then(() => "SENT", (e) => e.message)); info.moved = await P.evaluate(() => KS_BACKEND.call("tradeSend", { from: 1, fm: 2, fn: "x", heroes: ["roran"], fort: 1 }).then(() => "SENT", (e) => e.message));
  await P.click('#trPop [data-tr="send"]'); for (let i = 0; i < 20 && !(await P.evaluate(() => !TRD.busy && KSW.trade.out.length === 2)); i++) { await nt(); await sleep(400); }
  info.ships = Object.keys(store).filter((k) => /trades\//.test(k) && !store[k].bot).map((k) => [store[k].fm, store[k].fn, (store[k].fh || []).join("+"), store[k].ff]); await P.evaluate(() => { const id = KSW.trade.out[0].id; TRD.sel = id; TRD.pop = "ship"; tradeRender(); }); await sleep(800); await shot("6_my_ship.png");
  info.pass = info.raid1.filter((x) => x.on).map((x) => x.t).join() === "Sea Wolves" && info.raid0.length === 3 && info.raid0[2].off && (info.res.heroes || []).join() === "roran,sera,kessa" && info.sail1[1].off && !info.sail1[1].on && info.sail1[0].on && info.again === "formation_at_sea" && info.moved === "hero_at_sea" && info.ships.length === 2 && !errs.length;
  console.log(JSON.stringify(info)); console.log("ERRORS", errs.length, errs.slice(0, 5)); await b.close(); process.exit(info.pass ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
