/* v2023 (Harley 4 Dec "update the game"): new hero card pictures. Headless 430x932 @3x, NOT a phone. Shoots the Heroes list (top + scrolled),
   one hero's full card (still the card video); counts broken pictures and console errors.   node dev/tests/hero_cards_v2023.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/hero_cards_v2023";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text().slice(0, 160)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "hc" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  console.log("build", await P.evaluate(() => KS_BUILD));
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); Object.keys(HERO_DEFS).forEach((k) => { const h = game.state.heroes[k]; if (h && HERO_DEFS[k].class !== "governor") { h.owned = true; h.level = Math.max(1, h.level | 0); } }); setScreen("heroes"); renderHeroes(); });
  await P.waitForTimeout(2500); fs.mkdirSync(OUT, { recursive: true });
  const imgs = await P.evaluate(() => { const a = [...document.querySelectorAll("#heroesList img")]; return { n: a.length, broken: a.filter((i) => i.complete && !i.naturalWidth).length, cards: document.querySelectorAll("#heroesList .hcard").length }; });
  console.log("heroes list:", JSON.stringify(imgs));
  await P.screenshot({ path: path.join(OUT, "1_heroes_top.png") });
  await P.evaluate(() => { const l = document.querySelector("#heroesList .hcard:nth-last-child(1)"); if (l) l.scrollIntoView({ block: "end" }); }); await P.waitForTimeout(800);
  await P.screenshot({ path: path.join(OUT, "2_heroes_bottom.png") });
  await P.evaluate(() => openHeroDetail("caelum")); await P.waitForTimeout(2500); await P.screenshot({ path: path.join(OUT, "3_detail_caelum.png") });
  console.log("errors", errs.length ? errs.slice(0, 6) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
