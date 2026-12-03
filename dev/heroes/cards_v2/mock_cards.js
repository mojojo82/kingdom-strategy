/* Hero card portraits v2 - MOCKUP (Harley 4 Dec: "lets just do a few first to get the style and look right"). Headless 430x932 @3x, NOT a phone.
   Opens Heroes with every hero owned, shoots each listed hero's card as it is now, then swaps in the new picture (CARDS_DIR/<hero>.webp, made by
   build_card.py) and shoots it again, plus the whole list after.   node dev/heroes/cards_v2/mock_cards.js CARDS_DIR OUT_DIR hero1,hero2,... */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), DIR = process.argv[2], OUT = process.argv[3], HEROES = process.argv[4].split(",");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const NEW = {}; HEROES.forEach((h) => { NEW[h] = "data:image/webp;base64," + fs.readFileSync(path.join(DIR, h + ".webp")).toString("base64"); });
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage();
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "hc" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); Object.keys(HERO_DEFS).forEach((k) => { const h = game.state.heroes[k]; if (h && HERO_DEFS[k].class !== "governor") { h.owned = true; h.level = Math.max(1, h.level | 0); } }); setScreen("heroes"); renderHeroes(); });
  await P.waitForTimeout(2500);
  fs.mkdirSync(OUT, { recursive: true });
  const shootCards = async (tag) => { for (const h of HEROES) { const el = await P.evaluateHandle((k) => [...document.querySelectorAll("#heroesList .hcard")].find((c) => (c.title || "").indexOf(HERO_DEFS[k].name + " ") === 0), h); const e = el.asElement(); if (e) { await e.scrollIntoViewIfNeeded(); await e.screenshot({ path: path.join(OUT, tag + "_" + h + ".png") }); } } };
  await shootCards("now"); await P.evaluate(() => { const l = document.getElementById("heroesList"); if (l) l.scrollIntoView(); }); await P.screenshot({ path: path.join(OUT, "list_now.png") });
  await P.evaluate((NEW) => { Object.assign(HERO_CARD_ART2, NEW); document.getElementById("heroesList")._sig = ""; renderHeroes(); }, NEW); await P.waitForTimeout(1500);
  await shootCards("new"); await P.screenshot({ path: path.join(OUT, "list_new.png") });
  await b.close(); console.log("saved", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
