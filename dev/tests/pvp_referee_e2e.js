/* v1969 World PvP referee, end to end with TWO players on the local stand-ins (fakefb + the real functions/index.js via fnrunner + the server fight engine).
   Headless phone 430x932, NOT a phone. Needs functions/engine/test.js (node tools/build-server-engine.js).
   1. honest win: Bob attacks Alice (City Guard off) - the game's own march flow; the server re-fights it and the base takes the hit.
   2. hacked phone: Alice's guard is strong; Bob's game is patched to always "win" - the server's re-fight is a loss, the base is untouched, Bob's report says so.
   3. made-up march: Bob asks for a hit with a march number that isn't in his saved game - refused.
   node dev/tests/pvp_referee_e2e.js OUTDIR */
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
  // 1. honest win
  await A.evaluate(() => { window.__sh = game.shieldLeftSec(); game.state.shieldUntil = 0; game.state.guardOn = false; persist(); cloudSyncNow(true, true); }); await sleep(1200);
  info.hp0 = cityDoc(home).hp == null ? 10000 : cityDoc(home).hp;
  info.honest = await attack(B, home, 20); info.hp1 = cityDoc(home).hp;
  // 2. hacked phone: Alice gets a strong City Guard; Bob's game always says "you won"
  await A.evaluate(() => { var st = game.state; ["gareth", "lyra"].forEach(function (k) { if (st.heroes[k]) { st.heroes[k].owned = true; st.heroes[k].level = 60; } });
    st.troops.infantry = 5000; var g = st.formations.filter(function (f) { return f.guard; })[0]; g.troops = { infantry: 5000 }; g.held = { infantry: 5000 }; g.heroKeys = ["gareth", "lyra"]; st.guardOn = true; persist(); cloudSyncNow(true, true); });
  await sleep(1500);
  await B.evaluate(() => { window.__realPvp = worldPvpBattle; worldPvpBattle = function () { var r = __realPvp.apply(this, arguments); r.win = true; r.defHpLeft = 0; return r; }; });
  await sleep(31000); /* the 30 s hit cooldown on that base */
  info.hacked = await attack(B, home, 1); info.hp2 = cityDoc(home).hp;
  await B.evaluate(() => { worldPvpBattle = __realPvp; });
  // 3. a made-up march number
  info.madeUp = await B.evaluate((x) => KS_BACKEND.call("hitBase", { tileId: x, mid: 9999 }).then(function (r) { return { ok: r }; }, function (e) { return { err: String(e && e.message) }; }), home);
  info.hp3 = cityDoc(home).hp;
  // Bob's war report for the hacked attack
  await B.evaluate(() => { try { document.getElementById("mapMailBtn").click(); } catch (e) {} }); await sleep(1200);
  await B.evaluate(() => { var t = [].filter.call(document.querySelectorAll("button, .tab, [data-tab]"), function (x) { return /^\s*war/i.test(x.textContent); })[0]; if (t) t.click(); }); await sleep(800);
  await B.evaluate(() => { var r = document.querySelector(".rp2-row, .ksrep-row, [data-rep]"); if (r) r.click(); }); await sleep(1000);
  await B.screenshot({ path: path.join(OUT, "bob_report.png") });
  info.pass = info.honest.win === true && info.hp1 === info.hp0 - 1000 && info.hacked.win === false && !!info.hacked.hitNote && info.hp2 === info.hp1 && /no_march/.test(info.madeUp.err || "") && info.hp3 === info.hp1;
  info.errors = errs.slice(0, 10); console.log(JSON.stringify(info, null, 1)); await b.close();
})();
