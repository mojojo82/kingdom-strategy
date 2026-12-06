/* v2069 (Harley 7 Dec: "Remove these 2 from the game" - Bonewake (fortress) and Frost Gate IV (city skin)): headless check.
   Skins lists without them; Bonewake 2 still draws with its moving sails (shares Bonewake's sheet); a save on Bonewake -> Blackwatch II;
   a saved Frost Gate IV -> Frost Gate V (with its portal); Skins page shots; no errors.  node dev/tests/retire_bonewake_fg4_v2069.js OUTDIR */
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
  const P = await ctx.newPage(), errs = [];
  P.on("pageerror", (e) => errs.push(e.message)); P.on("requestfailed", (rq) => { if (!/fonts\./.test(rq.url())) errs.push("FAILED " + rq.url().slice(-60)); });
  const clean = () => P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "rt" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(10000); await clean();
  const lists = await P.evaluate(() => ({ build: KS_BUILD, fortress: skinsCatalog("fortress").map((x) => x.id), cityAll: CITY_SKIN_ORDER.slice(), portals: Object.keys(CITY_PORTALS) }));
  /* old choices saved before the update */
  await P.evaluate(() => { game.state.fortressSkin = "serpent"; persist(); localStorage.setItem(MAP_CITY_SKIN_KEY, "frostgate4"); }); await P.waitForTimeout(3000);
  await P.reload(); await P.waitForTimeout(15000); await clean();
  const after = await P.evaluate(() => ({ savedFortress: game.state.fortressSkin, shownFortress: fortressSkin().id, city: mapCitySkin, cityStored: localStorage.getItem(MAP_CITY_SKIN_KEY), cityFix: citySkinFix("frostgate4") }));
  /* the Skins page, both tabs */
  await P.evaluate(() => { skinsTab = "fortress"; document.getElementById("skinsPanel") || 0; }); 
  const shots = [];
  for (const tab of ["fortress", "city"]) { await P.evaluate((t) => { skinsTab = t; var el = document.getElementById("skinsPanel"); if (el) { el.style.display = "block"; } renderSkinsScreen(); var p = document.getElementById("skinsPanel"); if (p && p.closest) { let o = p; while (o && o !== document.body) { if (o.style.display === "none") { o.style.display = "block"; (window.__forced = window.__forced || []).push(o); } o = o.parentElement; } } }, tab); await P.waitForTimeout(1500);
    const names = await P.evaluate(() => [...document.querySelectorAll("#skinsPanel .lb2-name")].map((e) => e.textContent)); shots.push({ tab, names }); }
  /* Bonewake 2 in Conquest (shares the moving-parts sheet) */
  await P.evaluate(() => { (window.__forced || []).forEach((o) => { o.style.display = "none"; }); var sp = document.getElementById("skinsPanel"); if (sp) sp.style.display = "none"; game.state.fortressSkin = "serpent2"; setScreen("conquest"); }); await P.waitForTimeout(5000);
  const bw2 = await P.evaluate(() => { const sk = fortressSkin(), a = sk.anim; return { id: sk.id, cq: sk.cq.naturalWidth, sheet: a.sheet.naturalWidth, back: a.back.naturalWidth }; });
  await P.screenshot({ path: path.join(OUT, "retire_bonewake2_conquest.png"), clip: { x: 0, y: 330, width: 260, height: 160 } });
  await P.evaluate(() => { game.state.fortressSkin = "blackwatch2"; persist(); });
  console.log(JSON.stringify({ lists, after, skinsPage: shots, bonewake2: bw2, errors: errs.slice(0, 8) }, null, 1));
  await b.close();
})();
