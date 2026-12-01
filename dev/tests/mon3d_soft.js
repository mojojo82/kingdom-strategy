/* v1939 (Harley: the 3D lobster is "a bit too sharp compared to the surroundings"): the same lobster in a few softer looks, side by side with the
   picture. node dev/tests/mon3d_soft.js OUT_DIR   env DPR (default 1, like a PC browser), Z (zoom). Writes OUT_DIR/v_<name>.png crops. */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2], DPR = +(process.env.DPR || 1);
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const VARIANTS = (process.env.SET === "sat") ? [
  ["A_now", {}],
  ["S75_saturation_75", { model: "mon_lobster_s75", tx: "mon_lobster_s75" }],
  ["S60_saturation_60", { model: "mon_lobster_s60", tx: "mon_lobster_s60" }],
  ["P_picture", { off: true }],
] : [
  ["A_now", {}],
  ["B_softlight", { soft: [0.8, 0.12, 0.82] }],
  ["C_softlight_softtex", { soft: [0.8, 0.12, 0.82], model: "mon_lobster_soft", tx: "mon_lobster_soft" }],
  ["D_C_plus_smooth_edges", { soft: [0.8, 0.12, 0.82], model: "mon_lobster_soft", tx: "mon_lobster_soft", aa: true }],
  ["P_picture", { off: true }],
];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: DPR });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ms" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(3000);
  const m = await P.evaluate(() => { terrainEnsure(); const n = terrainN, h = mapTileById(game.state.map, game.state.homeTileId); for (let y = h.y - 25; y <= h.y + 25; y++) for (let x = h.x - 25; x <= h.x + 25; x++) if (x >= 0 && y >= 0 && x < n && y < n) terrainArr[y * n + x] = 1; terrainReindexAll(); terrainRev++; terrainClearAll();
    const l = monstersIn(h.x - 25, h.x + 25, h.y - 25, h.y + 25).filter((q) => q.type === "knight"); l.sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y)); return l[0] || null; });
  if (!m) { console.log("no lobster"); await b.close(); return; }
  fs.mkdirSync(OUT, { recursive: true });
  const base = await P.evaluate(() => Object.assign({}, MONSTER_3D.knight));
  for (const [name, v] of VARIANTS) {
    await P.evaluate(({ m, v, base, z }) => { const k = Object.assign({}, base); if (v.soft) k.soft = v.soft; if (v.model) { k.model = v.model; k.tx = v.tx; } MONSTER_3D.knight = k; mon3dOn = !v.off;
      if (!!v.aa !== marchAA) marchGLRebuild(!!v.aa); marchGL.stillKey = null;
      setMapZoom(z); const p = tileCenterPx({ x: m.x, y: m.y }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles(); }, { m, v, base, z: +(process.env.Z || 1.3) });
    await P.waitForTimeout(3500); await P.evaluate(() => { marchGL.stillKey = null; renderVisibleTiles(); }); await P.waitForTimeout(1500);
    const r = await P.evaluate(() => { const vp = document.getElementById("mapviewport").getBoundingClientRect(); return { x: vp.left + vp.width / 2 - 70, y: vp.top + vp.height / 2 - 80 }; });
    await P.screenshot({ path: path.join(OUT, "v_" + name + ".png"), clip: { x: r.x, y: r.y, width: 140, height: 120 } });
  }
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
