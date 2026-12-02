/* v1987 (Harley, 3 Dec 2026, option B): the kaiju's level curve - level 1 = 1,000 health, +12.6% a level, level 100 at ~1 billion total damage.
   Checks the game's own kaijuLevel() with the default Boss Rush settings, then a short Boss Test fight (HUD level matches the damage dealt). Headless, NOT a phone.
   node dev/tests/kaiju_curve.js [OUTDIR] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "kj" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const r = await P.evaluate(() => { var B = kaijuBR(), L = function (d) { return kaijuLevel(B, d).lv; }, tot = 0, g = 1 + B.hpGrow / 100;
    for (var l = 1; l < B.maxLv; l++) tot += B.hp1 * Math.pow(g, l - 1);
    return { hp1: B.hp1, hpGrow: B.hpGrow, dmgGrow: B.dmgGrow, maxLv: B.maxLv, tot: tot, l1e5: L(1e5), l1e6: L(1e6), l1e7: L(1e7), l1e8: L(1e8), l193: L(193e6), below: L(tot - 1), at: L(tot + 1) }; });
  console.log(JSON.stringify(r));
  ok(r.hp1 === 1000 && r.hpGrow === 12.6 && r.dmgGrow === 8 && r.maxLv === 100, "default Boss Rush: level 1 = 1,000 health, +12.6% health, +8% damage, top level 100");
  ok(r.tot > 0.99e9 && r.tot < 1.01e9, "level 100 needs " + Math.round(r.tot).toLocaleString() + " total damage (~1 billion)");
  ok(r.below === 99 && r.at === 100, "1 short of that = level 99, reaching it = level 100");
  ok(r.l1e5 === 22 && r.l1e6 === 41 && r.l1e7 === 61 && r.l1e8 === 80 && r.l193 === 86, "100K = Lv22, 1M = Lv41, 10M = Lv61, 100M = Lv80, 193M = Lv86");
  /* a short Boss Test fight: the HUD level follows the damage dealt */
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); kaijuFightOpen(true); });
  await P.waitForTimeout(2500);
  await P.evaluate(() => { var bt = Array.prototype.filter.call(document.querySelectorAll("button"), function (x) { return x.offsetParent && /Fight/.test(x.textContent); })[0]; if (bt) bt.click(); }); /* the Fight button under the arena */
  await P.waitForTimeout(15000);
  const f = await P.evaluate(() => { var d = kaijuDealt(); return { dealt: d, lv: kaijuLevel(kaijuBR(), d).lv, shown: kaijuState.lvShown, kaiju: !!(arenaAnim && arenaAnim.kaiju !== false) }; });
  console.log(JSON.stringify(f)); await P.screenshot({ path: path.join(OUT, "kaiju_fight.png") });
  ok(f.dealt > 0, "Boss Test fight runs and deals damage (" + f.dealt.toLocaleString() + ")");
  ok(f.lv >= 1 && (!f.shown || Math.abs(f.shown - f.lv) <= 1), "HUD level " + f.shown + " vs level from damage " + f.lv);
  ok(errs.length === 0, "no page errors " + JSON.stringify(errs.slice(0, 3)));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
