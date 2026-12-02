/* v1984 check: the Events window (EVERY tab) and the Arena ladder as the game now draws them (City > Research look), headless phone 430x932 @2x, Blue UI -
   NOT a phone. SAMPLE=1 adds the mockups' sample progress (dev/ui_mock/rp_skin.js mkSample, display only). node dev/ui_mock/check_real.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "cr" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setUiSkin("blue"); }); await P.waitForTimeout(1500);
  if (process.env.SAMPLE) { await P.evaluate(fs.readFileSync(path.join(__dirname, "rp_skin.js"), "utf8")); await P.evaluate(() => mkSample()); }
  const info = { build: await P.evaluate(() => KS_BUILD), tabs: [] };
  const tabs = await P.evaluate(() => evTabs().map((t) => t.id));
  for (const t of tabs) {
    await P.evaluate((t) => evWinOpen(t), t); await P.waitForTimeout(1500);
    info.tabs.push(await P.evaluate(() => { const ov = document.getElementById("evWin"); return { tab: EVW.tab, bars: ov.querySelectorAll(":scope > .ksbar").length, ribbons: ov.querySelectorAll(".evw-rib, .evw-sec").length, btns: ov.querySelectorAll(".evw-body .ks-btn").length }; }));
    await P.screenshot({ path: path.join(OUT, "tab_" + t + ".png") });
    const h = await P.evaluate(() => { const s = document.querySelector("#evWin .evw-body"); return Math.ceil(932 + s.scrollHeight - s.clientHeight); });
    await P.setViewportSize({ width: 430, height: Math.min(4000, h) }); await P.waitForTimeout(500); await P.screenshot({ path: path.join(OUT, "tab_" + t + "_full.png") }); await P.setViewportSize({ width: 430, height: 932 }); await P.waitForTimeout(300);
  }
  /* the back button closes the window */
  info.backCloses = await P.evaluate(() => { document.querySelector("#evWin > .ksbar .bk").click(); return document.getElementById("evWin").style.display === "none"; });
  await P.evaluate(() => { setScreen("more", "arena"); arenaView = "leaderboard"; arenaLeaderboardCache = null; renderArena(); }); await P.waitForTimeout(2500);
  await P.screenshot({ path: path.join(OUT, "arena.png") });
  info.arena = await P.evaluate(() => ({ rows: document.querySelectorAll("#arenaCard .mka-row").length, podium: document.querySelectorAll("#arenaCard .mka-pc").length, screenBarHidden: getComputedStyle(document.getElementById("screenBar")).display === "none", banner: getComputedStyle(document.querySelector(".mka-ban")).backgroundImage.length > 1000 }));
  /* Challenge opens a fight, Back from the fight returns to the ladder, the ladder's Back goes to More */
  await P.evaluate(() => document.getElementById("arenaQuickMatchBtn").click()); await P.waitForTimeout(2000);
  info.arena.afterChallenge = await P.evaluate(() => ({ view: arenaView, lbClass: document.body.classList.contains("arena-lb"), screenBar: getComputedStyle(document.getElementById("screenBar")).display }));
  await P.screenshot({ path: path.join(OUT, "arena_fight.png") });
  await P.evaluate(() => { arenaView = "leaderboard"; renderArena(); }); await P.waitForTimeout(800);
  await P.evaluate(() => document.querySelector("#arenaCard .mka > .ksbar .bk").click()); await P.waitForTimeout(800);
  info.arena.backTo = await P.evaluate(() => appScreen + "/" + appSub);
  console.log(JSON.stringify(info, null, 1)); console.log("ERRORS", errs.length, errs.slice(0, 5)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
