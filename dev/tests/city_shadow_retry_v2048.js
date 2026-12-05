/* v2048 (Harley 6 Dec: "Some bases missing their shadow" - his Watchtower + a Sea Furnace base on the phone; every skin makes its shadow headless).
   Headless (NOT a phone) reproduction of the mechanism: making the shadow fails for a while (the scratch 2D canvas is refused - what an iPhone does
   when canvas memory is tight), then works again. Before v2048 the base stays without a shadow for the rest of the session; v2048 retries.
   GAME=path/to/index.html node dev/tests/city_shadow_retry_v2048.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/shdretry";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { window.__failShd = true; const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t) { if (t === "2d" && window.__failShd && /castShadowGet|im\.onload/.test(new Error().stack || "")) return null; return g.apply(this, arguments); }; });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "shdr" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "ShadowRetry"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  await P.evaluate(() => { const id = game.state.homeTileId, x = +id.split(",")[0], y = +id.split(",")[1]; if (!castShadowLand(x, y)) { for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) terrainArr[(y + v) * terrainN + x + u] = 1; terrainRev++; }
    document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(1.2); centerMapOnHome(); skinAlignPreview = "seafurnace"; renderVisibleTiles(); });
  const look = () => P.evaluate(() => { const d = mapTileEls[game.state.homeTileId]; return { v: KS_BUILD, baseShadow: !!(d && d.querySelector(".cast-shd")), nodeShadows: document.querySelectorAll(".tile.resource .cast-shd").length, landNodesWithArt: [...document.querySelectorAll(".tile.resource .res-art")].filter((im) => { const t = im.closest(".tile"); const id = Object.keys(mapTileEls).find((k) => mapTileEls[k] === t); if (!id) return false; const p = id.split(","); return castShadowLand(+p[0], +p[1]); }).length, waiting: Object.keys(castShadowCache).filter((k) => !castShadowCache[k].u).length, stat: typeof castShadowStat !== "undefined" ? castShadowStat : null }; });
  await P.waitForTimeout(6000); await P.evaluate(() => renderVisibleTiles());
  const during = await look();
  await P.evaluate(() => { window.__failShd = false; }); /* memory recovers */
  for (let i = 0; i < 20; i++) { await P.waitForTimeout(1000); await P.evaluate(() => renderVisibleTiles()); }
  const after = await look();
  const bb = await P.evaluate(() => { const r = mapTileEls[game.state.homeTileId].querySelector(".city-icon-img").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  await P.screenshot({ path: path.join(OUT, "after_" + after.v + ".png"), clip: { x: Math.max(0, bb[0] - 120), y: Math.max(0, bb[1] - 50), width: 360, height: bb[3] + 90 } });
  console.log(JSON.stringify({ whileFailing: during, after20s: after })); console.log("errors", errs.length ? errs.slice(0, 3) : "none");
  await b.close();
})();
