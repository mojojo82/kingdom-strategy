/* v2110 real World PvP losses, two players on the local stand-ins (headless phone 430x932, NOT a phone): Bob loses against Alice's City Guard; both games book
   their own losses once; the server's answer is lost once; Alice plays on while it happens and once after "being away"; reports of both.
   node dev/tests/pvp_losses_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function player(b, email, name, errs) {
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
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
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000);
  return P;
}
const until = async (P, fn, arg, ms) => { const t0 = Date.now(); for (;;) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); if (await P.evaluate(fn, arg)) return true; if (Date.now() - t0 > (ms || 20000)) return false; await sleep(400); } };
const cityDoc = (tile) => store["envs/test/cities/" + tile.replace(",", "_")] || {};
/* Bob sends a march at Alice's home, makes it arrive now, and waits for his game to resolve it the normal way (cityAttackOutcome -> hitBase) */
async function attack(B, home, n) {
  const mid = await B.evaluate(([x, n]) => { game.state.troops.infantry = (game.state.troops.infantry || 0) + n; var r = game.sendMarch({ infantry: n }, x, "attack", []); if (!r.ok) return "send:" + r.reason;
    r.march.arriveAt = Date.now() + 500; persist(); return r.march.id; }, [home, n]);
  if (typeof mid !== "number") return { err: mid };
  const done = await until(B, (id) => { var r = (game.state.battleReports || [])[0]; return !!(r && r.marchId === id && (r.baseHit != null || r.hitNote || r.note)); }, mid, 40000);
  await sleep(800);
  return Object.assign({ mid, done }, await B.evaluate((id) => { var r = game.state.battleReports[0]; return { win: r.win, baseHit: r.baseHit, hitNote: r.hitNote || null, note: r.note || null, ap: r.atkPower, dp: r.defPower }; }, mid));
}
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const A = await player(b, "alice" + process.pid + "@test.dev", "Alice", errs), B = await player(b, "bob" + process.pid + "@test.dev", "Bob", errs);
  info.build = await A.evaluate(() => KS_BUILD);
  const aid = await A.evaluate(() => PLAYER_ID), home = await A.evaluate(() => game.state.homeTileId); info.home = home;
  await sleep(3000); /* Bob's map learns about Alice's city */
  const S = (P) => P.evaluate(() => ({ t: game.state.troops.infantry | 0, w: game.woundedTotal(), rep: (game.state.battleReports[0] || {}).loss3 || null, note: (game.state.battleReports[0] || {}).note || null, n: (game.state.warDef || []).length }));
  info.shieldH = await A.evaluate(() => game.shieldLeftSec() / 3600);
  await A.evaluate(() => { var st = game.state; st.shieldUntil = 0; ["gareth", "lyra"].forEach(function (k) { st.heroes[k].owned = true; st.heroes[k].level = 40; }); st.buildings.infirmary.level = 5; st.troops.infantry = 5000;
    var g = st.formations.filter(function (f) { return f.guard; })[0]; g.troops = { infantry: 5000 }; g.held = { infantry: 5000 }; g.heroKeys = ["gareth", "lyra"]; st.guardOn = true; persist(); cloudSyncNow(true, true); }); await sleep(1500);
  await B.evaluate(() => { var st = game.state; st.buildings.commandcenter.level = 20; st.buildings.infirmary.level = 1; ["gareth", "lyra"].forEach(function (k) { st.heroes[k].owned = true; st.heroes[k].level = 60; }); persist(); });
  /* the first answer gets lost on the way */
  await B.evaluate(() => { window.__c0 = KS_BACKEND.call; var n = 0; KS_BACKEND.call = function (f, d) { if (f !== "hitBase") return __c0.apply(this, arguments); window.__hits = ++n; var p = __c0.apply(this, arguments); return n === 1 ? p.then(function () { throw new Error("network"); }) : p; }; });
  const att = (n) => B.evaluate(([x, n]) => { game.state.troops.infantry = (game.state.troops.infantry || 0) + n; var r = game.sendMarch({ infantry: n }, x, "attack", ["gareth", "lyra"]); if (!r.ok) return "send:" + r.reason; r.march.arriveAt = Date.now() + 500; persist(); return r.march.id; }, [home, n]);
  const res = async (mid) => { await until(B, (id) => { var r = game.state.battleReports[0]; return !!(r && r.marchId === id && (r.loss3 || r.note)); }, mid, 40000); await sleep(1500); };
  info.a0 = await S(A); const m1 = await att(3000); info.m1 = m1; await res(m1); info.hits = await B.evaluate(() => window.__hits); info.b1 = await S(B); info.army1 = await B.evaluate((id) => { var m = game.state.marches.filter((x) => x.id === id)[0]; return m && m.army.infantry; }, m1);
  await until(A, () => (game.state.warDef || []).length === 1, null, 15000); info.a1 = await S(A);
  await A.evaluate(() => { var r = game.state.battleReports[0]; repFullOpen(r.id); }); await sleep(900); await A.screenshot({ path: path.join(OUT, "alice_def.png") }); await A.evaluate(() => repFullClose());
  await B.evaluate(() => { repFullOpen(game.state.battleReports[0].id); }); await sleep(900); await B.screenshot({ path: path.join(OUT, "bob_att.png") }); await B.evaluate(() => document.querySelector("#repFull .rf-body").scrollTo(0, 420)); await sleep(300); await B.screenshot({ path: path.join(OUT, "bob_att2.png") }); await B.evaluate(() => repFullClose());
  /* the march comes home with the survivors */
  await B.evaluate((id) => { var m = game.state.marches.filter((x) => x.id === id)[0]; if (m) m.actionEnd = Date.now() - 10; }, m1); await sleep(2500); await B.evaluate((id) => { var m = game.state.marches.filter((x) => x.id === id)[0]; if (m) m.returnAt = Date.now() - 10; }, m1); await sleep(3000); info.bHome = await S(B); info.marches = await B.evaluate(() => game.state.marches.length);
  /* Alice is away (page closed) for the next one, then opens the game */
  await A.goto("about:blank"); const m2 = await att(1000); await res(m2); info.b2 = await S(B);
  await A.goto("https://mojojo82.github.io/kingdom-strategy/test/"); await A.waitForTimeout(9000); await until(A, () => typeof game !== "undefined" && (game.state.warDef || []).length === 2, null, 40000); info.a2 = await S(A);
  await A.reload(); await A.waitForTimeout(12000); info.a3 = await S(A);
  info.errors = errs.slice(0, 8);
  const c = info.b1.rep, d = info.a1.rep, k = 3000 - info.army1; info.pass = info.shieldH > 71 && info.hits >= 2 && !!c && c.k + c.w === k && c.l > 0 && !!d && info.a1.t === info.a0.t - d.k - d.w && info.a1.w === d.w && info.a2.n === 2 && info.a3.t === info.a2.t && info.a3.w === info.a2.w && info.a2.t < info.a1.t && !errs.length;
  console.log(JSON.stringify(info, null, 1)); await b.close(); process.exit(info.pass ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
