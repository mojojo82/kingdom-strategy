/* v2091 juice step 0 "popups pop in" (Harley 21 Dec, from High Seas Hero). Headless (NOT a phone), 430x932 @3x: opens the world tile card, a monster card and
   a few popups (Power Details, Overlord Gear, the bag item popup) and grabs frames 0-200 ms after each opens, plus each panel's transform after the pop
   (must be its own, not stuck at a scale). node dev/tests/popup_pop_v2091.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/poppop";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "pp" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "PopTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(0.75); centerMapOnHome(); renderVisibleTiles(); });
  const frames = async (name, open, sel, clip) => {
    await P.evaluate(open); const out = [];
    for (const t of [0, 40, 80, 120, 200]) {
      if (t) await P.waitForTimeout(t - (out.length ? [0, 40, 80, 120, 200][out.length - 1] : 0));
      const r = await P.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e), b = e.getBoundingClientRect(); return { op: +(+cs.opacity).toFixed(2), tf: cs.transform, w: Math.round(b.width), x: Math.round(b.left), y: Math.round(b.top), h: Math.round(b.height) }; }, sel);
      out.push(r); await P.screenshot({ path: path.join(OUT, name + "_" + t + ".png"), clip: clip || undefined });
    }
    await P.waitForTimeout(400); const after = await P.evaluate((sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).transform + " op " + getComputedStyle(e).opacity : null; }, sel);
    rows.push({ name, frames: out.map((f) => f && (f.op + " " + f.tf.replace("matrix", "m") + " w" + f.w)), after });
  };
  const rows = [];
  await frames("tile", () => { const h = game.state.homeTileId; selectedTile = h; renderVisibleTiles(); renderTileInfo(); }, "#tileinfo");
  await P.evaluate(() => { selectedTile = null; renderTileInfo(); });
  await frames("power", () => { setScreen("more", "profile"); openPowerDetails(); }, "#powerDetailsOverlay > :first-child");
  await P.evaluate(() => { document.getElementById("powerDetailsOverlay").style.display = "none"; });
  await frames("gear", () => { openGovGear("cannon"); }, "#govGearOverlay > :first-child");
  await P.evaluate(() => { try { closeGovGear(); } catch (e) {} setScreen("world"); });
  await P.waitForTimeout(1500);
  await frames("monster", () => { const m = (game.state.monsters || worldMonsters || []).length ? null : null; const ids = Object.keys(monEls || {}); if (ids.length) openMonsterCard(ids[0]); }, "#monCardOverlay .mon-pop");
  console.log(JSON.stringify({ build: await P.evaluate(() => KS_BUILD), rows }, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
