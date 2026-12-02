/* v1991 VIP end to end on the local stand-ins (fakefb + the real functions/index.js via fnrunner). Headless phone 430x932 @3x, NOT a phone.
   A new player: the VIP badge on the avatar (with the claim dot), VIP Levels (claim the daily reward, buy VIP XP -> VIP 3), the perks in the game
   (production, Protected Reserve, presets), VIP Store (locked rows, the buy sheet, buying several), screenshots of each step.  node dev/tests/vip_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "vip" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(2500);
  const uid = await P.evaluate(() => PLAYER_ID), wk = "envs/test/players/" + uid + "/wallet/main";
  const notify = async () => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(600); };
  store[wk] = Object.assign({}, store[wk] || {}, { gems: 30000 }); await notify();
  info.build = await P.evaluate(() => KS_BUILD);
  info.before = await P.evaluate(() => ({ pill: document.getElementById("vipPill").textContent, dot: document.getElementById("vipPill").classList.contains("dot"), lv: game.state.vipLv, food: +game.resourceMult("food").toFixed(3), reserve: game.protectedReserve(), presets: game.formPresets().length }));
  await P.screenshot({ path: path.join(OUT, "1_topbar.png"), clip: { x: 0, y: 0, width: 430, height: 120 } });
  await P.click("#vipPill"); await P.waitForTimeout(800); await P.screenshot({ path: path.join(OUT, "2_levels.png") });
  await P.click('#vipWin [data-vw="claim"]'); await P.waitForTimeout(1500); await notify(); await P.screenshot({ path: path.join(OUT, "3_claimed.png") });
  info.claim = await P.evaluate(() => ({ xp: KSW.vipXp, books: game.state.idle.conquestBooks, note: (document.querySelector("#vipWin .vw-note") || {}).textContent, dot: document.getElementById("vipPill").classList.contains("dot") }));
  await P.click('#vipWin [data-vw="xp"][data-a="10000"]'); await P.waitForTimeout(1500); await notify(); await P.screenshot({ path: path.join(OUT, "4_vip3.png") });
  info.after = await P.evaluate(() => ({ xp: KSW.vipXp, gems: KSW.gems, pill: document.getElementById("vipPill").textContent, lv: game.state.vipLv, food: +game.resourceMult("food").toFixed(3), reserve: game.protectedReserve(), presets: game.formPresets().length, note: (document.querySelector("#vipWin .vw-note") || {}).textContent }));
  await P.evaluate(() => { document.querySelector("#vipWin .vw-page").scrollTop = 99999; }); await P.waitForTimeout(300); await P.screenshot({ path: path.join(OUT, "5_levels_perks.png") });
  await P.click('#vipWin [data-vw="lv"][data-d="1"]'); await P.click('#vipWin [data-vw="lv"][data-d="1"]'); await P.click('#vipWin [data-vw="lv"][data-d="1"]'); await P.waitForTimeout(300);
  await P.evaluate(() => { document.querySelector("#vipWin .vw-page").scrollTop = 99999; }); await P.screenshot({ path: path.join(OUT, "5b_vip6_perks.png") });
  await P.click('#vipWin [data-vw="tab"][data-t="st"]'); await P.waitForTimeout(600); await P.screenshot({ path: path.join(OUT, "6_store.png") });
  info.store = await P.evaluate(() => ({ open: document.querySelectorAll("#vipWin .vw-si:not(.lock)").length, locked: document.querySelectorAll("#vipWin .vw-si.lock").length }));
  await P.click('#vipWin [data-vw="pick"][data-id="g1h"]'); await P.waitForTimeout(300); await P.click('#vipBuy [data-vw="q"][data-d="max"]'); await P.waitForTimeout(300); await P.screenshot({ path: path.join(OUT, "7_buy_sheet.png") });
  info.sheet = await P.evaluate(() => (document.querySelector('#vipBuy [data-vw="buy"]') || {}).textContent);
  await P.click('#vipBuy [data-vw="buy"]'); await P.waitForTimeout(1500); await notify(); await P.screenshot({ path: path.join(OUT, "8_bought.png") });
  info.bought = await P.evaluate(() => ({ g1h: (game.state.speedups || {}).general_1h || 0, gems: KSW.gems, left: VIP_STORE.filter((r) => r.id === "g1h").map((r) => vipStockOf(r, vipLvNow()) - vipBought("g1h"))[0], note: (document.querySelector("#vipWin .vw-note") || {}).textContent }));
  await P.click('#vipWin [data-vw="pick"][data-id="g8h"]'); await P.waitForTimeout(300); info.lockedNote = await P.evaluate(() => (document.querySelector("#vipWin .vw-note") || {}).textContent);
  await P.evaluate(() => { document.querySelector("#vipWin .vw-page").scrollTop = 99999; }); await P.waitForTimeout(300); await P.screenshot({ path: path.join(OUT, "9_store_locked.png") });
  await P.evaluate(() => vipClose()); await P.waitForTimeout(300); await P.screenshot({ path: path.join(OUT, "10_topbar_after.png"), clip: { x: 0, y: 0, width: 430, height: 120 } });
  info.pub = store["envs/test/players/" + uid + "/pub/vip"]; info.errors = errs.slice(0, 8);
  console.log(JSON.stringify(info, null, 1)); await b.close();
})();
