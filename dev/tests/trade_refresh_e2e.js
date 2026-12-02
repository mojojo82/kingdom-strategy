/* (v1979: replaced by dev/tests/trade_screen_e2e.js - the screen was redesigned) v1975 Trade Route "Others' Ships": up to 5 ships on the river, 🔄 Refresh rolls a different set, and ships / name labels never overlap.
   One player on the local stand-ins (fakefb + functions via fnrunner); other players' / bots' ships are put straight into the store.
   Headless phone 430x932 @3x, NOT a phone. GAME=path/to/index.html runs an older copy (for a before shot).
   node dev/tests/trade_refresh_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const oldHash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
const H3 = 3 * 3600e3;
function ship(id, at, on, p, r) { const now = Date.now(), t0 = now - p * H3; store["envs/test/trades/" + id] = { o: "bot_" + id, on, aid: at ? "a_" + at : null, at, pw: 300000 + (id.length * 7919) % 200000, th: 14, r: r || "c",
  c: [{ i: "essence", n: 12 }, { i: "arcsteel", n: 150 }, { i: "res", n: 9000 }], c0: [{ i: "essence", n: 12 }, { i: "arcsteel", n: 150 }, { i: "res", n: 9000 }], t0, t1: t0 + H3, f: 1, to: 2, rd: [], rn: 0, bot: true }; }
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "rf" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(3000);
  info.build = await P.evaluate(() => KS_BUILD);
  /* 1) Harley's screenshot: three bot ships, two of them in the same lane at nearly the same point of the trip */
  let a = null, c = null; for (let i = 0; i < 4000 && !c; i++) { const id = "shipA" + i; if (!a) { a = id; continue; } if (oldHash(id) % 60 === oldHash(a) % 60) c = id; }
  ship("shipLazy", "ASHB", "lazycat", 0.62); ship(a, "STWD", "JustWolf", 0.44); ship(c, "ASHB", "kasxc", 0.43);
  const shot = async (name) => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await P.waitForTimeout(700); await P.screenshot({ path: path.join(OUT, name) }); };
  const overlaps = () => P.evaluate(() => { const h = TRD.hits, out = []; /* hull boxes cut to the drawn hull width, label boxes as they are */
    const box = (k) => { const q = h[k]; if (k % 2) return q; const cx = (q.x0 + q.x1) / 2, hw = (q.x1 - q.x0) / 4 + 2; return { id: q.id, x0: cx - hw, x1: cx + hw, y0: q.y0, y1: q.y1 }; };
    for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) { const A = box(i), B = box(j); if (A.id !== B.id && A.x0 < B.x1 && A.x1 > B.x0 && A.y0 < B.y1 && A.y1 > B.y0) out.push(A.id + "/" + B.id); }
    return out; });
  await P.evaluate(() => { tradeOpen(); }); await P.waitForTimeout(1500); await shot("1_three_ships.png");
  info.three = { onRiver: await P.evaluate(() => TRD.hits.length), overlaps: await overlaps(), refreshBtn: await P.evaluate(() => !!document.querySelector('#trWin [data-tr="refresh"]')) };
  if (!info.three.refreshBtn) { info.note = "old build - no Refresh"; console.log(JSON.stringify(info, null, 1)); console.log("ERRORS", errs.length, errs.slice(0, 5)); await b.close(); return; }
  info.three.bar = await P.evaluate(() => document.getElementById("trRbar").textContent);
  await P.click('#trWin [data-tr="refresh"]'); await P.waitForTimeout(400); info.three.note = await P.evaluate(() => TRD.note); await shot("2_three_refresh.png");
  /* 2) twelve ships at sea, six of them bunched at the same point of the trip: 5 shown, Refresh finds the others, nothing overlaps */
  const names = [["TIDE", "Mika_07"], ["TIDE", "rustyfox"], ["STWD", "NovaStar"], ["", "quietpine"], ["ASHB", "Bram99"], ["STWD", "zeroping"], ["TIDE", "LunaWaves"], ["", "GreyOwl"], ["ASHB", "pixelknight"]];
  names.forEach((n, i) => ship("shipB" + i, n[0], n[1], i < 6 ? 0.5 + i * 0.004 : 0.15 + i * 0.07, ["c", "r", "e", "l"][i % 4]));
  await P.evaluate(() => { TRD.view = null; TRD.lay = null; window.__fbNotify && window.__fbNotify(); }); await P.waitForTimeout(1500); await shot("3_twelve_ships.png");
  const view = () => P.evaluate(() => (TRD.view || []).slice());
  info.twelve = { pool: await P.evaluate(() => tradeOthersPool(Date.now()).length), view1: await view(), bar: await P.evaluate(() => document.getElementById("trRbar").textContent), overlaps: await overlaps() };
  await P.click('#trWin [data-tr="refresh"]'); await P.waitForTimeout(500); await shot("4_after_refresh.png");
  info.twelve.view2 = await view(); info.twelve.note = await P.evaluate(() => TRD.note); info.twelve.overlaps2 = await overlaps(); info.twelve.fb2 = await P.evaluate(() => TRD.lay && TRD.lay.fb);
  info.twelve.newShips = info.twelve.view2.filter((id) => info.twelve.view1.indexOf(id) < 0).length;
  await P.waitForTimeout(800); await P.click('#trWin [data-tr="refresh"]'); await P.waitForTimeout(500); info.twelve.view3 = await view(); info.twelve.overlaps3 = await overlaps(); await shot("4b_refresh2.png");
  /* every way of picking 5 of the 12 ships: the layout never has to squeeze two together */
  info.twelve.allPicks = await P.evaluate(() => { const ids = tradeOthersPool(Date.now()).map((x) => x.id), n = ids.length; let combos = 0, bad = 0, worst = 0; const cv = document.getElementById("trCv"), g = cv.getContext("2d"), W = cv.parentNode.clientWidth, H = cv.parentNode.clientHeight;
    const bank = Math.max(26, W * 0.1), L = Math.min(96, H * 0.24), Wd = L * 0.3;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) { const list = [a, b, c, d, e].map((i) => TRD.ships[ids[i]]); TRD.lay = null;
      const lay = tradeLayout(list, W, bank, W - bank, L * 0.56 + 16, H - L * 0.55, L, Wd, g, Date.now()); combos++; if (lay.fb) bad++; worst = Math.max(worst, ...Object.values(lay.m).map((o) => Math.abs(o.dy) / (H - L * 1.1 - 16))); }
    TRD.lay = null; return { combos, squeezed: bad, worstNudgePctOfRiver: Math.round(worst * 100) }; });
  /* 3) a ship tapped on the world map always shows on the river */
  const offRiver = await P.evaluate(() => tradeOthersPool(Date.now()).map((x) => x.id).filter((id) => TRD.view.indexOf(id) < 0)[0]);
  await P.evaluate((id) => { tradeClose(); tradeOpen(id); }, offRiver); await P.waitForTimeout(1200); await shot("5_map_tap.png");
  info.mapTap = { id: offRiver, shown: await P.evaluate((id) => TRD.view.indexOf(id) >= 0, offRiver), panel: await P.evaluate(() => !!document.querySelector('#trWin [data-tr="raid"]')), view: await view() };
  /* 4) tap a ship's name label on the river opens it */
  const lab = await P.evaluate(() => { const h = TRD.hits[1], r = document.getElementById("trCv").getBoundingClientRect(); return { id: h.id, x: r.left + (h.x0 + h.x1) / 2, y: r.top + (h.y0 + h.y1) / 2 }; });
  await P.mouse.click(lab.x, lab.y); await P.waitForTimeout(400); info.labelTap = { want: lab.id, sel: await P.evaluate(() => TRD.sel) };
  /* 5) My Ships tab: no refresh row */
  await P.click('#trWin [data-tr="tab"][data-t="mine"]'); await P.waitForTimeout(400); info.mineBarHidden = await P.evaluate(() => document.getElementById("trRbar").hidden);
  console.log(JSON.stringify(info, null, 1)); console.log("ERRORS", errs.length, errs.slice(0, 5));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
