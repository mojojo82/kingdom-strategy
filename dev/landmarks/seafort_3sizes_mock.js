/* sea fort, 3 picture sizes at the same spot: A = the 1200 px game copy, B = right-sized (picture px = its on-screen width at zoom 1, "no backup
   pixels"), C = city-skin-sized picture (median CITY_SKINS width) stretched up to the fort's 6x6 size. Shots at zoom 1 and 2.5.
   node mock3.js OUTDIR RENDER2000.png */
const fs = require("fs"), path = require("path"), cp = require("child_process"), ROOT = "/home/claude/kingdom-strategy";
const [OUT, RENDER] = process.argv.slice(2);
const { chromium } = require("playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const FX = 0.4997, FY = 0.5919, FW = 0.9983;
function make(w, name) {
  const out = path.join(OUT, name);
  cp.execFileSync("python3", ["-c", `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGBA"); im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox())
w = int(sys.argv[2]); g = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS); g.save(sys.argv[3], "WEBP", quality=90, method=6); print(g.size)
`, RENDER, String(w), out]);
  const { width, height } = require("child_process").execFileSync("python3", ["-c", "import sys;from PIL import Image;im=Image.open(sys.argv[1]);print(im.size[0],im.size[1])", out]).toString().trim().split(" ").reduce((o, v, i) => (o[i ? "height" : "width"] = +v, o), {});
  return { src: "data:image/webp;base64," + fs.readFileSync(out).toString("base64"), w: width, h: height, kb: Math.round(fs.statSync(out).size / 1024), file: out };
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); const errs = []; P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "sg" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(12000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setTerrPaint(true); }); await P.waitForTimeout(5000);
  for (let i = 0; i < 40 && !(await P.evaluate(() => terrPaint.state === 2)); i++) await P.waitForTimeout(500);
  const F = await P.evaluate(() => { fortSeaSpot(); const f = tradeFort(0); return { x: f.x, y: f.y, k: f.k }; });
  const swap = (v) => P.evaluate((v) => {
    Object.assign(DECOR_SPRITES.skybastion, { src: v.src, fx: v.fx, fy: v.fy, fw: v.fw, aspect: v.h / v.w }); delete DECOR_SPRITES.skybastion.guns; delete DECOR_SPRITES.skybastion.upt;
    BASE_WATER2_SKIN.skybastion = { round: 1.15, glow: 0.38, glowSize: 0.06, rim: 0.28, rimW: 0.008, ringA: 0.3, ringW: 0.014, ringEnd: 1.22, ringDur: 5.2 };
    Object.keys(decorEls).forEach((k) => { if (decorEls[k].dataset.s === "skybastion") { if (decorEls[k]._water) decorEls[k]._water.remove(); decorEls[k].remove(); delete decorEls[k]; } });
    mapLodLast = -1; renderVisibleTiles();
  }, v);
  const centre = (z) => P.evaluate(({ z, F }) => { setMapZoom(z); return new Promise((res) => setTimeout(() => { const vp = document.getElementById("mapviewport"), c = tileCenterPx({ x: F.x + 0.5, y: F.y + 0.5 }); vp.scrollTo({ left: c.x - vp.clientWidth / 2, top: c.y - vp.clientHeight / 2 }); res(); }, 600)); }, { z, F });
  const refine = () => P.evaluate((k) => { const el = decorEls[k]; if (!el) return null; const r = el.getBoundingClientRect(), vp = document.getElementById("mapviewport"), vr = vp.getBoundingClientRect(); vp.scrollBy(r.left + r.width / 2 - (vr.left + vr.width / 2), r.top + r.height * 0.5 - (vr.top + vr.height / 2)); const r2 = el.getBoundingClientRect(); return { w: r2.width, h: r2.height }; }, F.k);
  /* measure: the fort's on-screen width at zoom 1, and the city skin pictures' widths */
  const A = make(1200, "A_1200.webp");
  await centre(1); await swap(Object.assign({ fx: FX, fy: FY, fw: FW }, A)); await P.waitForTimeout(2500); const m1 = await refine();
  const city = await P.evaluate(() => Promise.all(Object.keys(CITY_SKINS).map((k) => new Promise((res) => { const im = new Image(); im.onload = () => res([k, im.naturalWidth, im.naturalHeight]); im.onerror = () => res([k, 0, 0]); im.src = CITY_SKINS[k].src; setTimeout(() => res([k, -1, -1]), 15000); }))));
  const cw = city.map((c) => c[1]).filter((w) => w > 0).sort((a, b) => a - b), cityMed = cw[cw.length >> 1];
  const cityBase = await P.evaluate(() => { const im = document.querySelector("#mapworld img.city-art, #mapworld .city img"); return im ? im.getBoundingClientRect().width : null; });
  console.log("fort on screen at zoom 1 (CSS px):", JSON.stringify(m1), "city skins:", JSON.stringify(city), "median width", cityMed, "a city base on screen:", cityBase);
  const Bv = make(Math.round(m1.w), "B_right.webp"), Cv = make(cityMed, "C_city.webp");
  const V = { A, B: Bv, C: Cv };
  const info = { fortCssW_z1: m1.w, cityMedian: cityMed, city };
  for (const z of [1, 2.5]) {
    await centre(z); await P.waitForTimeout(2000);
    for (const n of ["A", "B", "C"]) {
      await swap(Object.assign({ fx: FX, fy: FY, fw: FW }, V[n])); await P.waitForTimeout(2500); const r = await refine(); await P.waitForTimeout(800);
      await P.screenshot({ path: path.join(OUT, n + "_z" + z + ".png") });
      info[n + "_z" + z] = r;
    }
  }
  for (const n of ["A", "B", "C"]) info[n] = { w: V[n].w, h: V[n].h, kb: V[n].kb, mb: +(V[n].w * V[n].h * 4 / 1048576).toFixed(2) };
  fs.writeFileSync(path.join(OUT, "info.json"), JSON.stringify(info, null, 1));
  await P.evaluate(() => setTerrPaint(false)); /* put back what the game saves */
  console.log(JSON.stringify(Object.assign({}, info, { city: undefined })), "errors", errs.length, errs.slice(0, 3));
  await b.close();
})();
