/* v2050-v2051 (Harley 6 Dec: Lord Rush border - "Begin on these": one thick cream line that stays the same size on screen, their dash / gap sizes, the
   neighbour's side ~80% darker, the neighbour's name along the border; v2051: the name laid flat on the ground). Also the west edge (Kingdom 1). Headless (NOT a phone), 430x932 @3x: our kingdom's edge facing Vanaheim
   at four zooms (close 1.6, castle 0.35, 0.15, far 0.03); per zoom: border pieces, line width / dash / gap in CSS px, label angle + opacity,
   shading colour. Screenshots per zoom.  node dev/tests/kingdom_border_v2050.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/kborder";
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
  await P.fill("#ksE", "kb" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "BorderTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  const n = await P.evaluate(() => terrainN), rows = [];
  for (const [z, nm, ex] of [[1.6, "close"], [0.35, "castle"], [0.15, "mid"], [0.03, "far"], [0.35, "castle_west", "w"], [0.15, "mid_west", "w"]]) {
    await P.evaluate(([x, y, z]) => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(z); centerMapOnTile(x + "," + y); renderVisibleTiles(); try { drawMapBorder(); } catch (e) {} }, ex === "w" ? [0, Math.round(n * 0.5), z] : [Math.round(n * 0.5), n - 1, z]);
    await P.waitForTimeout(3500); await P.evaluate(() => { renderVisibleTiles(); try { drawMapBorder(); } catch (e) {} }); await P.waitForTimeout(800);
    await P.screenshot({ path: path.join(OUT, nm + ".png") });
    rows.push(await P.evaluate((nm) => { const box = document.getElementById("mapBorder"), kids = [...box.children], lines = kids.filter((k) => !k.className);
      const ln = lines.map((l) => { const bg = l.style.background, m = bg.match(/rgb\(234, 234, 170\) 0px? ([\d.]+)px, transparent [\d.]+px ([\d.]+)px/); return { h: +parseFloat(l.style.height).toFixed(2), dash: m ? +(+m[1]).toFixed(1) : null, per: m ? +(+m[2]).toFixed(1) : null }; });
      const al = kids.filter((k) => k.classList.contains("along")).map((k) => ({ text: k.textContent, op: +k.style.opacity, tf: k.style.transform, fs: k.style.fontSize }));
      const sh = kids.filter((k) => k.className === "kd-shade").map((k) => getComputedStyle(k).backgroundColor);
      return { zoom: nm, tilePx: +tilePxZ().toFixed(1), lines: ln.length, line: ln[0], shade: sh, alongLabels: al.length, along: al[0] || null, z: getComputedStyle(box).zIndex }; }, nm));
  }
  console.log(JSON.stringify(rows, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
