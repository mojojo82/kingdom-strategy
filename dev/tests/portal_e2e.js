/* v2013: Frost Gate V's turning portal (CITY_PORTALS). Headless 430x932 @3x, NOT a phone. Your base on Frost Gate V: at full zoom and map zoom 1.0 the
   portal flip-book is there, lined up on the picture's portal and moving; at map zoom 0.5 (Harley's "this zoom height and higher") it's hidden.
   Saves full-zoom shots a moment apart.  node dev/tests/portal_e2e.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/portal_e2e", SKIN = process.env.SKIN || "frostgate5"; /* v2014: SKIN=frostgate4 */
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.addInitScript((sk) => { try { localStorage.setItem("kingdomMapCitySkin_v1", sk); } catch (e) {} }, SKIN);
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "portal" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate((sk) => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); mapCitySkin = sk; setScreen("world"); }, SKIN); await P.waitForTimeout(2500);
  fs.mkdirSync(OUT, { recursive: true });
  const at = (z) => P.evaluate(async (z) => { setMapZoom(z); const h = mapTileById(game.state.map, game.state.homeTileId), p = tileCenterPx({ x: h.x + 1.5, y: h.y + 0.5 }), vp = document.getElementById("mapviewport");
    vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); await new Promise((r) => setTimeout(r, 1500)); renderVisibleTiles(); await new Promise((r) => setTimeout(r, 1200));
    const el = document.querySelector(".tile.mycity .city-portal"), img = el && el.querySelector("span"), base = document.querySelector(".tile.mycity img.city-icon-img");
    const r = el && el.getBoundingClientRect(), rb = base && base.getBoundingClientRect(), sp = el && el.querySelector("span").getBoundingClientRect();
    return { zoom: mapZoom, skin: myCitySkinId(), portalInPage: !!el, shown: !!(el && getComputedStyle(el).display !== "none"), still: document.getElementById("mapworld").classList.contains("portal-still"),
      sameBoxAsPicture: !!(r && rb && Math.abs(r.left - rb.left) < 0.6 && Math.abs(r.width - rb.width) < 0.6 && Math.abs(r.bottom - rb.bottom) < 0.6),
      portalCss: sp ? [Math.round(sp.left - rb.left), Math.round(sp.top - rb.top), Math.round(sp.width), Math.round(sp.height)] : null, anim: img ? getComputedStyle(img).animationName + " " + getComputedStyle(img).animationTimingFunction : null }; }, z);
  const out = {};
  out.full = await at(2.5); await P.screenshot({ path: path.join(OUT, "portal_full_a.png") }); await P.waitForTimeout(700); await P.screenshot({ path: path.join(OUT, "portal_full_b.png") });
  out.zoom1 = await at(1.0); await P.screenshot({ path: path.join(OUT, "portal_zoom1.png") });
  out.zoom05 = await at(0.5); await P.screenshot({ path: path.join(OUT, "portal_zoom05.png") });
  out.back = await at(1.0);
  out.errors = errs.slice(0, 5); console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
