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
  const r = await P.evaluate(() => { var B = kaijuBR(), L = function (d) { return kaijuLevel(B, d).lv; }, O = kaijuBossCfg(), at = [], ok = true, prev = 0, S = 0;
    for (var l = 2; l <= 100; l++) { var t = 1e9 * Math.pow((l - 1) / 99, 4); if (L(t * 1.000001) !== l || L(t * 0.999999) !== l - 1) ok = false; if (t - prev < S) ok = false; S = t - prev; prev = t; var K = kaijuLevel(B, t * 1.000001); if (l < 100 && !(K.into >= 0 && K.into < K.need)) ok = false; }
    return { ms: B.ms.map((m) => m.at), old: [4800, 15156, 67722, 440741, 2652853].map((d) => L(d * 1.01)), at: [1e4, 657175, 1e6, 1e7, 1e8, 193e6, 999e6, 1.001e9].map(L), exact: ok, hit: [1e4, 657175, 1e7, 1e9 + 5e6].map((d) => kaijuLevel(O, d).lv), siege: typeof sgBossCfg === "function" ? kaijuLevel(sgBossCfg(), 657175).lv : null }; });
  console.log(JSON.stringify(r));
  ok(r.exact, "all 100 levels start exactly at 1 billion x ((L-1)/99)^4, each bar bigger than the last");
  ok(r.at.join() === "6,16,18,32,56,66,99,100", "10K = Lv6, 657K = Lv16, 1M = Lv18, 10M = Lv32, 100M = Lv56, 193M = Lv66, 1B = Lv100");
  ok(r.old.every((l, i) => l >= r.ms[i]), "every reward needs about the same damage as before or less (" + r.ms.join(" / ") + ")");
  ok(r.hit.join() === "7,38,61,100" && r.siege === 38, "his hits grow as before; the Alliance Siege boss keeps its levels");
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
