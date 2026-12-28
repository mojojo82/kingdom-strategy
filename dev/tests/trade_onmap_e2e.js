/* v2115: "View on map" on trade ship cards + tapping a trade ship on the map (headless phone, NOT a phone). node dev/tests/trade_onmap_e2e.js OUTDIR */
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
  const ctx = await b.newContext({ viewport: { width: +(process.env.W || 430), height: +(process.env.H || 932) }, deviceScaleFactor: 3 });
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
  ship("shipe2e01", "TIDE", "Mika_07", 0.4, "e"); ship("shipe2e02", "", "Solo", 0.7, "l"); store["envs/test/trades/mine1"] = Object.assign({}, store["envs/test/trades/shipe2e02"], { o: await P.evaluate(() => PLAYER_ID), on: "Harley", bot: false, f: 5, to: 4 });
  const shot = (n) => P.screenshot({ path: path.join(OUT, n) }), nt = () => P.evaluate(() => window.__fbNotify && window.__fbNotify());
  await P.evaluate(() => { const S = game.state; ["gareth", "lyra", "torvald"].forEach((k) => { S.heroes[k].owned = true; }); S.formations[0].heroKeys = ["gareth", "lyra", "torvald"]; persist(); tradeSubscribe(); }); await nt(); await sleep(1200);
  const open = (id) => P.evaluate((q) => { TRD.tab = TRD.ships[q].o === PLAYER_ID ? "mine" : "others"; tradeOpen(q); }, id);
  const state = (id) => P.evaluate((q) => { var vp = document.getElementById("mapviewport"), p = tradeShipTile(q), c = tileCenterPx(p), r = vp.getBoundingClientRect(), wr = document.getElementById("mapworld").getBoundingClientRect(); return { win: !!document.getElementById("trWin"), off: [Math.round(c.x - vp.scrollLeft - vp.clientWidth / 2), Math.round(c.y - vp.scrollTop - vp.clientHeight / 2)], sx: wr.left + c.x, sy: wr.top + c.y, mark: (document.querySelector("#trMark b") || {}).textContent || "", tile: p, zoom: mapZoom, sel: TRD.sel, tab: TRD.tab, pop: TRD.pop, card: selectedTile, btn: document.querySelectorAll('#trWin [data-tr="onmap"]').length }; }, id);
  const near = (s) => Math.abs(s.off[0]) < 90 && Math.abs(s.off[1]) < 90; let ok = true; const chk = (n, v) => { info[n] = v; if (!v) ok = false; };
  for (const id of ["shipe2e01", "shipe2e02", "mine1"]) {
    await open(id); await sleep(900); await shot("card_" + id + ".png"); chk("btn_" + id, (await state(id)).btn === 1);
    await P.click('#trWin [data-tr="onmap"]'); await sleep(2200); let s = await state(id); await shot("map_" + id + ".png"); chk("fly_" + id, !s.win && near(s) && !!s.mark); info["at_" + id] = s;
    await P.mouse.click(s.sx, s.sy); await sleep(600); const t = await state(id); chk("tap_" + id, t.win && t.sel === id && t.pop === "ship" && t.tab === (id === "mine1" ? "mine" : "others") && !t.card && !t.mark); await P.evaluate(() => tradeClose()); }
  /* v2117: the route - speed, both ends, no jumps, for both directions; the ring keeps up with the ship */
  info.route = await P.evaluate(() => { const o = {}; ["shipe2e01", "mine1"].forEach((id) => { const x = TRD.ships[id], pos = (t) => { const m = tradeMarchList(t).filter((q) => q.id === "tr_" + id)[0], b = tileXY(m.tileId), k = (t - (m.arriveAt - m.travelSec * 1000)) / (m.travelSec * 1000); return [m._home.x + (b[0] - m._home.x) * k, m._home.y + (b[1] - m._home.y) * k]; }; let q = null, mx = 0, mn = 9; for (let t = x.t0; t < x.t1; t += 2000) { const p = pos(t); if (q) { const v = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2; mx = Math.max(mx, v); mn = Math.min(mn, v); } q = p; } const A = tradeFort(x.f), B = tradeFort(x.to), s = pos(x.t0), e = pos(x.t1 - 1); o[id] = { mx, mn, start: Math.hypot(s[0] - A.x, s[1] - A.y), end: Math.hypot(e[0] - B.x, e[1] - B.y), stops: tradePath(x).w.length }; }); return o; });
  for (const k in info.route) { const r = info.route[k]; chk("route_" + k, r.mx < 1 && r.mx > 0.4 && r.mn > 0.3 && r.start < 6 && r.end < 6 && r.stops === 34); }
  await open("shipe2e01"); await P.click('#trWin [data-tr="onmap"]'); await sleep(4000); chk("ring_follows", await P.evaluate(() => { const r = document.querySelector("#trMark i").getBoundingClientRect(), w = document.getElementById("mapworld").getBoundingClientRect(), c = tileCenterPx(tradeShipTile("shipe2e01")); info_ = [r.left + r.width / 2 - w.left - c.x, r.top + r.height / 2 - w.top - c.y]; return Math.abs(info_[0]) < 6 && Math.abs(info_[1]) < 8; })); await shot("ring4s.png"); await P.mouse.click(5, 400);
  /* open water away from the ship still opens the tile's own card; zoomed right out a fingertip near the ship still finds it */
  let s = await state("shipe2e01"); await P.evaluate((p) => { centerMapOnTile(Math.round(p.x) + "," + Math.round(p.y)); }, s.tile); await sleep(2500); s = await state("shipe2e01"); await P.mouse.click(s.sx + 110, s.sy + 60); await sleep(500); s = await state("shipe2e01"); chk("water", !s.win && !!s.card);
  await P.evaluate(() => { selectedTile = null; renderTileInfo(); setMapZoom(0.3); }); await sleep(800); await open("shipe2e01"); await sleep(400); await P.click('#trWin [data-tr="onmap"]'); await sleep(1800); s = await state("shipe2e01"); await shot("map_far.png"); chk("fly_far", near(s)); await P.mouse.click(s.sx + 8, s.sy + 5); await sleep(500); s = await state("shipe2e01"); chk("tap_far", s.win && s.sel === "shipe2e01"); info.far = s.zoom;
  /* a ship that has arrived has no button */
  store["envs/test/trades/shipe2e01"].t1 = Date.now() - 1000; await nt(); await sleep(500); await P.evaluate(() => { TRD.ships.shipe2e01 && (TRD.ships.shipe2e01.t1 = Date.now() - 1000); tradeRender(); }); chk("arrived", (await P.evaluate(() => document.querySelectorAll('#trWin [data-tr="onmap"]').length)) === 0);
  info.pass = ok && !errs.length; console.log(JSON.stringify(info, null, 1)); console.log("ERRORS", errs.length, errs.slice(0, 5)); await b.close(); process.exit(info.pass ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
