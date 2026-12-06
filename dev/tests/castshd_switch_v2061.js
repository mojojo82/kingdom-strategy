/* v2061: Map speed test switch "no Cast shadows" hides the shadow pictures and stops new ones being made; "no Glows" label. Headless (NOT a phone). */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ps" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "PinchStill"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner").forEach((e) => e.remove()); setScreen("world"); setMapZoom(1); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(2500);
  await P.evaluate(() => { setMapZoom(1.2); const h = mapTileById(game.state.map, game.state.homeTileId); let c = null; /* a few bases on land so there are shadows */
    for (let r = 2; r < 300 && !c; r += 2) for (let a = 0; a < 24 && !c; a++) { const x = Math.round(h.x + r * Math.cos(a / 24 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 24 * 6.283)); let ok = true; for (let j = -4; j <= 4 && ok; j++) for (let i = -4; i <= 4; i++) if (!(terrainAt(x + i, y + j) > 0)) { ok = false; break; } if (ok) c = { x, y }; }
    if (c) { const sk = CITY_SKIN_ORDER; for (let k = 0; k < 4; k++) { try { applyCityRecord((c.x + (k % 2) * 3) + "," + (c.y + Math.floor(k / 2) * 3), { owner: "bot_cs_" + k, sk: sk[k], bn: "bot" + k }); } catch (e) {} } centerMapOnTile(c.x + "," + c.y); }
    renderVisibleTiles(); }); await P.waitForTimeout(6000);
  const out = await P.evaluate(async () => { const vis = () => [...document.querySelectorAll("#mapworld .cast-shd")].filter((e) => getComputedStyle(e).display !== "none").length;
    const r = { listed: mapPerfSwitchesHtml().includes('data-mpk="castshd"') && mapPerfSwitchesHtml().includes("no Glows"), before: vis(), all: document.querySelectorAll("#mapworld .cast-shd").length };
    mapPerfSet("castshd", true); r.onVisible = vis(); r.getNull = castShadowGet(CITY_SKINS.tower.src, 0.6) === null; await new Promise((res) => setTimeout(res, 1500)); r.onAfterRender = document.querySelectorAll("#mapworld .cast-shd").length;
    mapPerfSet("castshd", false); await new Promise((res) => setTimeout(res, 2500)); r.offVisible = vis(); r.build = KS_BUILD; return r; });
  const ok = out.listed && out.before > 0 && out.onVisible === 0 && out.getNull && out.offVisible > 0;
  console.log(JSON.stringify(out, null, 1)); console.log(ok ? "PASS" : "FAIL", "errors", errs.length ? errs.slice(0, 4) : "none"); await b.close(); process.exit(ok && !errs.length ? 0 : 1);
})();
