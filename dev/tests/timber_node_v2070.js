/* v2070: the new timber node (Meshy, adjusted v2) on the real map - painted land on, a timber node on grass, zoom 1.8 (with its cast shadow)
   and 0.75; checks the picture loads at 400 px with fy 0.68 / aspect 1.0264 and no errors. node dev/tests/timber_node_v2070.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy", OUT = process.argv[2] || "/tmp";
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); const errs = []; P.on("pageerror", (e) => errs.push(e.message)); P.on("requestfailed", (rq) => { if (!/fonts\./.test(rq.url())) errs.push("FAILED " + rq.url().slice(-50)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "tn" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(12000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setTerrPaint(true); }); await P.waitForTimeout(5000);
  const id = await P.evaluate(() => { const grass = (x, y) => { const t = terrainAt(x, y); return t === 1 || t === 4; }; const W = game.state.map.filter((t) => t.type === "resource" && t.resourceType === "wood" && grass(t.x, t.y) && grass(t.x + 1, t.y) && grass(t.x, t.y + 1)); return W[0] && W[0].id; });
  const res = {};
  for (const z of [1.8, 0.75]) { await P.evaluate(({ id, z }) => { setMapZoom(z); setTimeout(() => centerMapOnTile(id), 300); }, { id, z }); await P.waitForTimeout(5000);
    res[z] = await P.evaluate((id) => { const el = mapTileEls[id]; const im = el && el.querySelector("img.res-art"); const sh = el && el.querySelector("img.cast-shd"); return { art: im ? im.naturalWidth + "x" + im.naturalHeight : null, shadow: !!sh }; }, id);
    await P.screenshot({ path: path.join(OUT, "timber_v2070_z" + z + ".png") }); }
  const cfg = await P.evaluate(() => { const a = RES_NODE_ART.wood; return { build: KS_BUILD, fx: a.fx, fy: a.fy, fw: a.fw, aspect: a.aspect, srcLen: a.src.length }; });
  await P.evaluate(() => setTerrPaint(false));
  console.log(JSON.stringify({ cfg, node: id, res, errors: errs.slice(0, 5) }));
  await b.close();
})();
