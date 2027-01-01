/* v2197: the Alliance Siege boss (rust mech): warps in once per hunt, then idles / slashes; a reload doesn't warp again; no WebGL = the still picture; monsters
   keep off his spot; gone when the hunt ends.  node dev/tests/siege_mech.js   (NODE_PATH / PW_PATH / CHROME_PATH as usual) */
/* v1948 (Harley: "Will it be the chevrons or 3d layer that is heavy"): the Dev Tools map speed switches "no Route arrows" / "no 3D ships" work, and
   the map timing readout splits out the 3D ships. Stress tool boats at the castle zoom. Headless swiftshader (graphics on the CPU - NOT a phone:
   use the switches on the phone for the real answer).  node dev/tests/march_layers.js */
const fs = require("fs"), path = require("path"), ROOT = require("path").join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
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
  await P.fill("#ksE", "ml" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);



  const assert = require("assert"), out = {};
  const setup = () => P.evaluate(async () => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(1); centerMapOnHome(); renderVisibleTiles(); await new Promise((r) => setTimeout(r, 2000));
    const sp = sgSpot(); window.__end = Date.now() + 9e5; SG.hid = "hunt1"; sgPickHunt = () => {}; sgActive = () => (Date.now() < window.__end ? { end: window.__end } : null); sgInfo = () => ({ id: SG.hid, x: sp.x, y: sp.y }); sgMapRender(); const sc = document.getElementById("mapviewport"), a = SG.el.getBoundingClientRect(); sc.scrollLeft += a.left + a.width / 2 - 215; sc.scrollTop += a.top + a.height / 2 - 450; });
  const seq = (ms) => P.evaluate(async (ms) => { const o = [], t0 = Date.now(); while (Date.now() - t0 < ms) { o.push([+(SGM.w || 0).toFixed(2), SG.el ? SG.el.classList.contains("warping") : null]); await new Promise((r) => setTimeout(r, 200)); } return o; }, ms);
  await setup(); const s1 = await seq(60000); out.warped = s1.some((x) => x[1]) && s1[s1.length - 1][0] === -1; out.live = await P.evaluate(() => ({ live: SG.el._live, mo: !!SGM.mo, bad: SGM.bad, seen: localStorage.getItem("ks_sgwarp"), cv: [SGM.cv.width, SGM.cv.height], img: !!SG.el.querySelector(".sgpic") }));
  out.monstersNear = await P.evaluate(() => { const i = sgInfo(); return Object.values(monVisible).filter((m) => !m.rc && Math.abs(m.x - i.x) < 2 && Math.abs(m.y - i.y) < 2).length; });
  await P.evaluate(() => { SG.el.remove(); SG.el = null; SGM.hid = null; sgMapRender(); }); const s2 = await seq(3000); out.again = s2.some((x) => x[1]); /* same hunt: no second warp */
  await P.evaluate(() => { SG.hid = "hunt2"; }); const s3 = await seq(5000); out.nextHunt = s3.some((x) => x[1]);
  await P.evaluate(() => { SGM.gl.getExtension("WEBGL_lose_context").loseContext(); }); await P.waitForTimeout(6000); out.afterLost = await P.evaluate(() => ({ el: !!SG.el, mo: !!SGM.mo, bad: SGM.bad }));
  await P.evaluate(() => { SGM.bad = true; sgmDrop(); sgMapRender(); }); await P.waitForTimeout(1500); out.still = await P.evaluate(() => { const i = SG.el.querySelector(".sgpic"); return i && i.naturalWidth > 0; });
  await P.evaluate(() => { window.__end = 0; sgMapRender(); }); out.gone = await P.evaluate(() => !SG.el); out.errs = errs;
  console.log(JSON.stringify(out, null, 1)); await b.close();
  assert(out.warped && out.live.mo && !out.live.bad && out.live.seen === "hunt1" && !out.monstersNear && !out.again && out.nextHunt && out.afterLost.mo && out.still && out.gone && !errs.length); console.log("siege_mech: all passed"); })();
