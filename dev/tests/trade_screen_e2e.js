/* v1979 Trade Route screen (High Seas Hero layout): full-screen river, up to 12 ships, names only on a few, raided ships burn, pop-up card, My Ships slots +
   Set Sail pop-up, History. (Setup from trade_refresh_e2e.) Old header: v1975 Trade Route "Others' Ships": up to 5 ships on the river, 🔄 Refresh rolls a different set, and ships / name labels never overlap.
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
  await P.fill("#ksE", "ts" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(3000);
  info.build = await P.evaluate(() => KS_BUILD);
  const names = [["TIDE", "Mika_07"], ["TIDE", "rustyfox"], ["STWD", "NovaStar"], ["", "quietpine"], ["ASHB", "Bram99"], ["STWD", "zeroping"], ["TIDE", "LunaWaves"], ["", "GreyOwl"], ["ASHB", "pixelknight"], ["SALT", "cookies20"], ["GALE", "Lone_Knight"], ["", "lilbro4"], ["TIDE", "Olivia92"], ["ASHB", "kasxc"]];
  names.forEach((n, i) => { ship("s" + i, n[0], n[1], 0.06 + (i * 0.37) % 0.9, ["c", "r", "e", "l", "c", "r", "c", "e", "r", "c", "l", "r", "c", "e"][i]); store["envs/test/trades/s" + i].rn = i % 5 === 1 ? 1 : i % 7 === 3 ? 2 : 0; });
  const shot = async (name) => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await P.waitForTimeout(900); await P.screenshot({ path: path.join(OUT, name) }); };
  const geo = () => P.evaluate(() => { const cv = document.getElementById("trCv"), r = cv.getBoundingClientRect(), hulls = TRD.hits.filter((h) => !h.slot && h.y1 - h.y0 > 30), ov = [];
    for (let a = 0; a < hulls.length; a++) for (let b = a + 1; b < hulls.length; b++) { const A = hulls[a], B = hulls[b], sh = (H) => { const cx = (H.x0 + H.x1) / 2, hw = (H.x1 - H.x0) / 4 + 4; return [cx - hw, H.y0, cx + hw, H.y1]; }, p = sh(A), q = sh(B); if (A.id !== B.id && p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1]) ov.push(A.id + "/" + B.id); }
    return { stage: [Math.round(r.width), Math.round(r.height)], ships: hulls.length, labels: TRD.hits.filter((h) => !h.slot && h.y1 - h.y0 <= 30).length, overlaps: ov, fb: TRD.lay && TRD.lay.fb, chips: [document.getElementById("trChipA").textContent, document.getElementById("trChipB").textContent], pop: !!document.getElementById("trPop").innerHTML,
      first: hulls[0] ? { id: hulls[0].id, x: r.left + (hulls[0].x0 + hulls[0].x1) / 2, y: r.top + (hulls[0].y0 + hulls[0].y1) / 2 } : null }; });
  await P.evaluate(() => { tradeOpen(); }); await P.waitForTimeout(2500); await shot("1_others.png"); info.others = await geo();
  info.imgs = await P.evaluate(() => Object.keys(TRD_IMG).map((k) => k + ":" + TRD_IMG[k].naturalWidth));
  info.drawMs = await P.evaluate(() => { const t0 = performance.now(); for (let i = 0; i < 40; i++) tradeDrawRiver(); return Math.round((performance.now() - t0) / 40 * 10) / 10; }); /* one river frame, headless */
  if (process.env.CLIP) { fs.mkdirSync(path.join(OUT, "clip"), { recursive: true }); const box = await P.evaluate(() => { const r = document.getElementById("trCv").getBoundingClientRect(); return { x: r.left, y: r.top + r.height * 0.1, width: r.width, height: r.height * 0.55 }; });
    for (let f = 0; f < +(process.env.CLIP); f++) { await P.screenshot({ path: path.join(OUT, "clip", "f" + String(f).padStart(3, "0") + ".png"), clip: box }); await P.waitForTimeout(40); } }
  /* tap a ship */
  const tgt = await P.evaluate(() => { const cv = document.getElementById("trCv"), r = cv.getBoundingClientRect(), h = TRD.hits.filter((x) => !x.slot && x.y1 - x.y0 > 30 && (x.y0 + x.y1) / 2 < r.height * 0.45)[0]; return h && { id: h.id, x: r.left + (h.x0 + h.x1) / 2, y: r.top + (h.y0 + h.y1) / 2 }; });
  await P.mouse.click(tgt.x, tgt.y); await P.waitForTimeout(600); await shot("2_ship_card.png");
  info.card = await P.evaluate((id) => ({ sel: TRD.sel === id, pop: TRD.pop, raidBtn: !!document.querySelector('#trPop [data-tr="raid"]'), img: !!document.querySelector("#trPop .tr-ship img"), text: document.getElementById("trPop").innerText.slice(0, 160) }), tgt.id);
  await P.click('#trPop [data-tr="unsel"]'); await P.waitForTimeout(300); info.closed = await P.evaluate(() => !TRD.pop);
  /* refresh */
  const v1 = await P.evaluate(() => TRD.view.slice()); await P.click('#trWin [data-tr="refresh"]'); await P.waitForTimeout(500); const v2 = await P.evaluate(() => TRD.view.slice());
  info.refresh = { before: v1.length, after: v2.length, newOnes: v2.filter((x) => v1.indexOf(x) < 0).length, note: await P.evaluate(() => TRD.note) }; await shot("3_after_refresh.png"); info.afterRefresh = await geo();
  /* history */
  await P.click('#trWin [data-tr="hist"]'); await P.waitForTimeout(400); info.hist = await P.evaluate(() => ({ pop: TRD.pop, text: document.getElementById("trPop").innerText.slice(0, 80) })); await P.click('#trPop [data-tr="unsel"]');
  /* My Ships: two empty slots, Set Sail pop-up, send */
  await P.click('#trWin [data-tr="tab"][data-t="mine"]'); await P.waitForTimeout(2500); await shot("4_my_ships.png");
  info.mine = await P.evaluate(() => ({ slots: TRD.hits.filter((h) => h.slot).length, chips: [document.getElementById("trChipA").textContent, document.getElementById("trChipB").textContent], refreshHidden: document.getElementById("trRef").hidden, roll: !!(KSW.trade && KSW.trade.roll) }));
  const sl = await P.evaluate(() => { const cv = document.getElementById("trCv"), r = cv.getBoundingClientRect(), h = TRD.hits.filter((x) => x.slot)[0]; return h && { x: r.left + (h.x0 + h.x1) / 2, y: r.top + (h.y0 + h.y1) / 2 }; });
  if (sl) { await P.mouse.click(sl.x, sl.y); await P.waitForTimeout(1500); await shot("5_set_sail.png");
    info.sail = await P.evaluate(() => ({ pop: TRD.pop, send: !!document.querySelector('#trPop [data-tr="send"]'), reroll: (document.querySelector('#trPop [data-tr="reroll"]') || {}).textContent, img: !!document.querySelector("#trPop .tr-sailtop img"), text: document.getElementById("trPop").innerText.slice(0, 120) }));
    if (info.sail.send) { await P.click('#trPop [data-tr="send"]'); for (let i = 0; i < 30; i++) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); if (await P.evaluate(() => KSW.trade && KSW.trade.sent === 1)) break; await sleep(400); }
      await P.waitForTimeout(1500); await shot("6_sent.png"); info.sent = await P.evaluate(() => ({ sent: KSW.trade.sent, slots: TRD.hits.filter((h) => h.slot).length, myShips: TRD.hits.filter((h) => !h.slot && h.y1 - h.y0 > 30).length, toast: document.getElementById("trToast").textContent, pop: TRD.pop })); } }
  console.log(JSON.stringify(info, null, 1)); console.log("ERRORS", errs.length, errs.slice(0, 5));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
