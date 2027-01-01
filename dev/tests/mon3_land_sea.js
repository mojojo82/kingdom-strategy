/* v1938: 3D map monster test (Ironclaw Lobster model). Finds a lobster on the map, shows it with the 3D model and with the old picture, and counts
   how often the 3D layer redraws while the map is still vs panning. node dev/tests/mon3d_check.js OUT_DIR   env FACE=deg SIZE=tiles Z=zoom */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const OUTD=process.argv[2]; const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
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
  await P.fill("#ksE", "m3" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(3000);

  const info = await P.evaluate(async () => { terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId); const cx = Math.min(n-30,Math.max(30,h.x+14)), cy = Math.min(n-30,Math.max(30,h.y));
    for (let y = cy - 24; y <= cy + 24; y++) for (let x = cx - 24; x <= cx + 24; x++) terrainArr[y * n + x] = (x + y) < cx + cy ? 1 : 0; terrainReindexAll(); terrainRev++; terrainClearAll(); [...document.querySelectorAll('button,div')].filter(e=>/^🙈?\s*Hide Resources$/.test(e.textContent.trim())&&!e.children.length).forEach(e=>e.click());
    const L = []; ["knight","rhino","tank"].forEach((t, i) => { for (const [k,a] of [[-2,0],[2,1]]) L.push({ id: "t" + t + a, type: t, level: 3 + i, x: cx + k + Math.round((i - 1) * 2), y: cy + k - Math.round((i - 1) * 2) }); });
    monstersIn = () => L; reconIn = () => []; proceduralOff = 1; HIDE = 1; const z = 2.2; setMapZoom(z); await new Promise(r => setTimeout(r, 500)); const p = tileCenterPx({ x: cx, y: cy }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; window.__c = [cx, cy]; renderVisibleTiles(); return [cx, cy, n, typeof terrainChanged]; });
  console.log(JSON.stringify(info)); await P.waitForTimeout(6000);
  console.log(JSON.stringify(await P.evaluate(() => ({ r: ["knight","rhino","tank"].map(mon3dReady), sea: Object.values(monVisible).map(m => [m.type, monSea(m)]), m3: document.querySelectorAll(".mon-map.m3d").length }))));
  for (const [nm, z] of [["big", 2.2], ["norm", 1]]) { await P.evaluate((z) => { setMapZoom(z); const p = tileCenterPx({ x: __c[0], y: __c[1] }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, z); await P.waitForTimeout(3500); await P.screenshot({ path: OUTD + "/" + nm + ".png", clip: { x: 0, y: 200, width: 430, height: 560 } }); }
  console.log("SH", JSON.stringify(await P.evaluate(() => Object.keys(monEls).map(k => { const s = monEls[k]._sh; return [k, !!s, s && s.style.display, s && s.isConnected, s && s.style.cssText.slice(0,160), s && getComputedStyle(s).backgroundImage.slice(0,60)]; }))));
  await P.evaluate(() => { setMapZoom(2.2); }); for (const k of ["rhino","tank","knight"]) for (const a of [0,1]) { await P.evaluate(([k,a]) => { const m = monVisible["t"+k+a] || monstersIn().find(x=>x.id==="t"+k+a), p = tileCenterPx(m), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - 300; renderVisibleTiles(); }, [k,a]); await P.waitForTimeout(1800); const r = await P.evaluate(([k,a]) => { const b = monEls["t"+k+a].getBoundingClientRect(); return [b.left+b.width/2,b.top+b.height/2]; }, [k,a]); await P.screenshot({ path: OUTD + "/c_" + k + a + ".png", clip: { x: r[0]-70, y: r[1]-65, width: 140, height: 120 } }); }
  if (process.env.REC) { await P.evaluate(() => { Object.values(mon3dState).forEach((s) => { s.next = 0; }); }); for (let k = 0; k < 16; k++) { await P.screenshot({ path: OUTD + "/r" + String(k).padStart(2, "0") + ".png", clip: { x: 0, y: 200, width: 430, height: 560 } }); await P.waitForTimeout(150); } }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close(); })();
