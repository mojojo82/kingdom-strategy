/* 1 Dec 2026 (Harley's v1935 screenshot at X:278 Y:684: panning away from his base, the blue sea turned green). Supercontinent land (the admin
   Dev Tools toggle, GPU land) at his spot; screenshots before and after panning away and back. node dev/tests/sea_green_repro.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (/GPU|land|WebGL/i.test(m.text())) errs.push("console: " + m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "sg" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(3000);
  const info = await P.evaluate(() => { const fr = terrainSupercontinentGenerate(0.3); return { fr, gl: terrGLWanted(), failed: terrGL.failed, n: terrainN }; });
  console.log("land", JSON.stringify(info));
  if (process.env.NOGL) { await P.evaluate(() => terrGLSet(false)); console.log("GPU land switched off (per-chunk drawing)"); } /* NOGL=1: check the per-chunk land drawing too */
  const go = async (x, y, name) => { await P.evaluate(({ x, y }) => { setMapZoom(1.3); const p = tileCenterPx({ x, y }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, { x, y }); await P.waitForTimeout(2500); await P.screenshot({ path: path.join(OUT, name + ".png") }); };
  fs.mkdirSync(OUT, { recursive: true });
  await go(278, 684, "a_spot");
  console.log("at sea point", JSON.stringify(await P.evaluate(() => { const els = document.elementsFromPoint(60, 230).slice(0, 8);
    const vp = document.getElementById("mapviewport"), wr = document.getElementById("mapworld").getBoundingClientRect(), g = isoGeom(), A = (60 - wr.left - g.offX) / g.r2, B = (230 - wr.top - g.offY) / (g.r2 * ISO_K);
    return { tile: [Math.floor((A + B) / 2), Math.floor((B - A) / 2)], terr: terrainAt(Math.floor((A + B) / 2), Math.floor((B - A) / 2)), els: els.map((e) => e.tagName + "#" + e.id + "." + (e.className && e.className.baseVal === undefined ? e.className : "") + " bg=" + getComputedStyle(e).backgroundColor + " " + getComputedStyle(e).backgroundImage.slice(0, 60)) }; })));
  if (process.env.HIDEGL) { console.log("layers", JSON.stringify(await P.evaluate(() => { const w = document.getElementById("mapworld"); return [...w.children].slice(0, 12).map((e) => e.id + "/" + e.className + " z=" + getComputedStyle(e).zIndex + " kids=" + e.children.length); }))); await P.evaluate(() => { terrGL.cv.style.visibility = "hidden"; }); await P.waitForTimeout(500); await P.screenshot({ path: path.join(OUT, "a_nogl.png") }); await P.evaluate(() => { terrGL.cv.style.visibility = ""; }); }
  for (let k = 0; k < 12; k++) { await P.evaluate((k) => { const vp = document.getElementById("mapviewport"); vp.scrollLeft += 120; vp.scrollTop += 60; }, k); await P.waitForTimeout(250); } /* pan away in steps */
  await P.waitForTimeout(1500); await P.screenshot({ path: path.join(OUT, "b_away.png") });
  await go(278, 684, "c_back");
  console.log("gl after", JSON.stringify(await P.evaluate(() => ({ vpBack: document.getElementById("mapviewport").style.background || "(sea gradient)", gl: terrGLWanted(), failed: terrGL.failed, draws: terrGL.draws, sea: terrainAt(276, 682) }))));
  console.log("errors", errs.length ? errs.slice(0, 6) : "none"); await b.close();
})();
