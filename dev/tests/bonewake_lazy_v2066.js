/* v2066 (Harley: Bonewake "only should be loaded if the player has it equipped"): headless check.
   1) a new player (Blackwatch II) starts to the world map: no Bonewake file is downloaded;  2) equip Bonewake + open Conquest: its 6 files load
   and it draws with its moving parts;  3) console errors. node dev/tests/bonewake_lazy_v2066.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy", OUT = process.argv[2] || "/tmp";
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(), errs = [], got = []; let phase = "start";
  P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  P.on("requestfailed", (rq) => errs.push("FAILED " + rq.url().slice(0, 90))); P.on("request", (rq) => { const u = rq.url(); if (/serpent/.test(u)) got.push({ phase, f: u.split("/").pop() }); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "bw" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(6000);
  const s1 = await P.evaluate(() => ({ build: KS_BUILD, skin: fortressSkin().id, splashList: KS_ASSETS.filter((u) => /serpent/.test(u)).length }));
  const startGot = got.length;
  phase = "equip"; await P.evaluate(() => { game.state.fortressSkin = "serpent"; setScreen("conquest"); }); await P.waitForTimeout(7000);
  const s2 = await P.evaluate(() => { const sk = fortressSkin(), a = sk.anim; return { skin: sk.id, cq: sk.cq.naturalWidth, back: a.back.naturalWidth, front: a.front.naturalWidth, sheet: a.sheet.naturalWidth,
    b2: FORTRESS_SKINS[2].cq.naturalWidth }; });
  await P.screenshot({ path: path.join(OUT, "bonewake_conquest_v2066.png") });
  /* put the skin back (nothing saved matters here: a throwaway test account in the fake server) */
  await P.evaluate(() => { game.state.fortressSkin = "blackwatch2"; });
  console.log(JSON.stringify({ s1, bonewakeFilesAtStart: startGot, s2, filesAfterEquip: got.filter((g) => g.phase === "equip").map((g) => g.f), errors: errs.slice(0, 8) }, null, 1));
  await b.close();
})();
