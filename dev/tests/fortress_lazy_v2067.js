/* v2067 (Harley: "the only fortress skin that should be getting downloaded on the worldmap is the skin the player has equipped"): headless check.
   A) new player (Blackwatch II) to the world map: which fortress files download;  B) equip Bonewake, save, restart: only Bonewake's files;
   C) Conquest shots for several skins (layered, crawler treads, walker rig, mecha parts, pirate flags) to compare with the old build;
   D) the Arena warm-up still loads every skin.  node dev/tests/fortress_lazy_v2067.js OUTDIR [TAG]   (env PAGEFILE = another copy of the page) */
const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy", OUT = process.argv[2] || "/tmp", TAG = process.argv[3] || "new";
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.PAGEFILE || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const FORT = /\/assets\/(serpent|ironclad2|blackwatch2|crawler|walker|mecha|void3b|sanctum|hauler|warship|pirate)[a-z0-9]*-x-/;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(), errs = [], got = []; let phase = "A";
  P.on("pageerror", (e) => errs.push(phase + " " + e.message)); P.on("requestfailed", (rq) => { if (!/fonts\./.test(rq.url())) errs.push(phase + " FAILED " + rq.url().slice(-60)); });
  P.on("request", (rq) => { const u = rq.url(); if (FORT.test(u)) got.push({ phase, f: u.split("/").pop().replace(/-x-[0-9a-f]+\.webp/, "") }); });
  const clean = () => P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "fl" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await clean(); await P.evaluate(() => setScreen("world")); await P.waitForTimeout(10000);
  const a = await P.evaluate(() => ({ build: KS_BUILD, skin: game.state.fortressSkin, screen: appScreen }));
  phase = "B"; await P.evaluate(() => { game.state.fortressSkin = "serpent"; persist(); }); await P.waitForTimeout(3000);
  await P.reload(); await P.waitForTimeout(12000); await clean(); await P.evaluate(() => { if (typeof setScreen === "function") setScreen("world"); }); await P.waitForTimeout(10000);
  const bInfo = await P.evaluate(() => ({ skin: game.state.fortressSkin, screen: appScreen, bw2: FORTRESS_SKINS[0].cq.naturalWidth }));
  phase = "C"; const shots = {};
  for (const id of ["serpent", "blackwatch2", "crawlerb", "walker", "mecha", "blacktide", "sanctum"]) {
    await P.evaluate((id) => { game.state.fortressSkin = id; setScreen("conquest"); }, id); await P.waitForTimeout(4500);
    shots[id] = await P.evaluate(() => { const sk = fortressSkin(); return sk.cq.naturalWidth; });
    await P.screenshot({ path: path.join(OUT, "fl_" + TAG + "_" + id + ".png"), clip: { x: 0, y: 330, width: 260, height: 160 } });
  }
  phase = "D"; await P.evaluate(() => { preloadArenaAssets(); }); await P.waitForTimeout(6000);
  const d = await P.evaluate(() => FORTRESS_SKINS.map((sk) => sk.id + ":" + (sk.cq.naturalWidth ? "ok" : "MISSING") + ((sk.anim && sk.anim.flags) ? " flags " + sk.anim.flags.filter((f) => f.img.naturalWidth).length + "/" + sk.anim.flags.length : "")).join("  "));
  await P.evaluate(() => { game.state.fortressSkin = "blackwatch2"; persist(); });
  const by = (p) => [...new Set(got.filter((g) => g.phase === p).map((g) => g.f))];
  console.log(JSON.stringify({ a, worldMapA: by("A"), bInfo, worldMapAfterRestartWithBonewake: by("B"), conquestLoaded: shots, arena: d, errors: errs.slice(0, 10) }, null, 1));
  await b.close();
})();
