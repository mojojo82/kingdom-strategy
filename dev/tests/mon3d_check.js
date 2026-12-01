/* v1938: 3D map monster test (Ironclaw Lobster model). Finds a lobster on the map, shows it with the 3D model and with the old picture, and counts
   how often the 3D layer redraws while the map is still vs panning. node dev/tests/mon3d_check.js OUT_DIR   env FACE=deg SIZE=tiles Z=zoom */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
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
  await P.evaluate(({ face, size }) => { if (face) MONSTER_3D.knight.face = face; if (size) MONSTER_3D.knight.size = size;
    terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId); for (let y = h.y - 25; y <= h.y + 25; y++) for (let x = h.x - 25; x <= h.x + 25; x++) if (x >= 0 && y >= 0 && x < n && y < n) terrainArr[y * n + x] = 1; terrainReindexAll(); terrainRev++; terrainClearAll();
    setMapZoom(1.3); renderVisibleTiles(); }, { face: +(process.env.FACE || 0), size: +(process.env.SIZE || 0) });
  await P.waitForTimeout(2500);
  const found = await P.evaluate(() => { const h = mapTileById(game.state.map, game.state.homeTileId); const all = monstersIn(h.x - 25, h.x + 25, h.y - 25, h.y + 25); const l = all.filter((m) => m.type === "knight"); if (!l.length) return { n: all.length };
    l.sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y)); return { n: all.length, m: l[0] }; });
  console.log("monsters near home", found.n, "lobster", JSON.stringify(found.m));
  if (!found.m) { await b.close(); return; }
  const center = async (z) => { await P.evaluate(({ m, z }) => { setMapZoom(z); const p = tileCenterPx({ x: m.x, y: m.y }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2 - 40; renderVisibleTiles(); }, { m: found.m, z }); await P.waitForTimeout(3000); };
  fs.mkdirSync(OUT, { recursive: true });
  const Z = +(process.env.Z || 1.3);
  await center(Z); await P.waitForTimeout(2000);
  const st = await P.evaluate(() => ({ ready: mon3dReady("knight"), gl: marchGL.ok, m3d: document.querySelectorAll(".mon-map.m3d").length, mons: document.querySelectorAll(".mon-map").length }));
  console.log("3D state", JSON.stringify(st));
  await P.screenshot({ path: path.join(OUT, "mon3d_on_z" + Z + ".png") });
  if (process.env.REC) { /* REC=seconds: frames of the idle + turning (real time), close-up round the monster */
    const r = await P.evaluate(() => { const vp = document.getElementById("mapviewport").getBoundingClientRect(); return { x: vp.left + vp.width / 2 - 110, y: vp.top + vp.height / 2 - 60, width: 220, height: 170 }; });
    const t0 = Date.now(); let k = 0; while (Date.now() - t0 < +process.env.REC * 1000) { await P.screenshot({ path: path.join(OUT, "rec_" + String(k++).padStart(4, "0") + ".png"), clip: r }); }
    console.log("rec frames", k, "in", (Date.now() - t0) / 1000, "s");
  }
  /* redraw count: still for 2 s, then panning for 2 s */
  const counts = await P.evaluate(async () => { const gl = marchGL.gl; let n = 0; const orig = gl.clear.bind(gl); gl.clear = (m) => { n++; return orig(m); };
    await new Promise((r) => setTimeout(r, 2000)); const still = n; n = 0; const vp = document.getElementById("mapviewport");
    for (let i = 0; i < 40; i++) { vp.scrollLeft += 2; await new Promise((r) => requestAnimationFrame(r)); } const pan = n; gl.clear = orig; return { stillRedraws2s: still, panRedraws40frames: pan }; });
  console.log("3D layer redraws", JSON.stringify(counts));
  await center(Z);
  await P.evaluate(() => { mon3dOn = false; renderVisibleTiles(); }); await P.waitForTimeout(2500);
  await P.screenshot({ path: path.join(OUT, "mon3d_off_z" + Z + ".png") });
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
