/* Capture the CURRENT Events window tabs, Arena ladder and City > Research (the UI reference) headless, Blue UI, phone 430x932 @2x (same pixel size as
   Harley's ChatGPT mockups, 860 px wide). NOT a phone. node dev/ui_mock/capture_current.js OUTDIR */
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
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "cc" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setUiSkin("blue"); });
  await P.waitForTimeout(1500);
  await P.evaluate(() => setScreen("city", "research")); await P.waitForTimeout(2000); await P.screenshot({ path: path.join(OUT, "cur_research.png") });
  for (const t of ["fhw", "shop", "daily"]) { await P.evaluate((t) => evWinOpen(t), t); await P.waitForTimeout(1800); await P.screenshot({ path: path.join(OUT, "cur_ev_" + t + ".png") }); }
  await P.evaluate(() => evWinClose());
  await P.evaluate(() => { setScreen("more", "arena"); arenaView = "leaderboard"; arenaLeaderboardCache = null; renderArena(); }); await P.waitForTimeout(3000); await P.screenshot({ path: path.join(OUT, "cur_arena.png") });
  console.log("ERRORS", errs.length, errs.slice(0, 4)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
