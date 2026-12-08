/* v2080 trade ships: instant reroll / next ship (rolled ahead on the server) and NO auto-collect (an arrived ship waits in its slot on My Ships until the
   player taps it; it keeps its slot until then). One player on the local stand-ins (fakefb + the real functions via fnrunner) with every server call slowed
   to LAG ms (default 1200, about a slow phone far from the server) - so "instant" means the screen changed before the server answered.
   Headless phone 430x932 @3x, NOT a phone.   node dev/tests/trade_collect_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call0 = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const LAG = +(process.env.LAG || 1200), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const calls = []; const call = async function () { const a = arguments; calls.push(String(a[0])); await sleep(LAG); return call0.apply(null, a); };
const until = async (P, fn, arg, ms) => { const t0 = Date.now(); for (;;) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); if (await P.evaluate(fn, arg)) return Date.now() - t0; if (Date.now() - t0 > (ms || 20000)) return false; await sleep(150); } };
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
  await P.fill("#ksE", "tc" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(3000);
  info.build = await P.evaluate(() => KS_BUILD);
  const pop = () => P.evaluate(() => { const p = document.getElementById("trPop"); return p ? p.textContent.replace(/\s+/g, " ").trim().slice(0, 140) : ""; });
  const shot = async (n) => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await P.waitForTimeout(700); await P.screenshot({ path: path.join(OUT, n) }); };
  // 1. My Ships, tap the free slot: the first roll ever comes from the server (with the next reroll and the next ship rolled ahead)
  await P.evaluate(() => { tradeOpen(); TRD.tab = "mine"; TRD.pop = "sail"; tradeEnsureRoll(); tradeRender(); });
  info.firstRollMs = await until(P, () => !!(KSW.trade && KSW.trade.roll && KSW.trade.nx && KSW.trade.fs));
  await shot("1_sail.png");
  // 2. reroll: the next result shows on the tap (before the server answers)
  const st0 = await P.evaluate(() => JSON.stringify({ nx: KSW.trade.nx, v: KSW.tradeVoucher || 0 }));
  const t0 = Date.now(); await P.click('#trWin [data-tr="reroll"]');
  info.rerollShownMs = await until(P, (s) => JSON.stringify(KSW.trade.roll) === JSON.stringify(JSON.parse(s).nx), st0, 5000); info.rerollShownMs = Date.now() - t0;
  info.rerollPop = await pop();
  info.rerollConfirmedMs = await until(P, () => !TRD.busy && !!KSW.trade.nx); info.serverKept = await P.evaluate((s) => KSW.trade.roll.k === 1 && JSON.stringify({ r: KSW.trade.roll.r, c: KSW.trade.roll.c }) === JSON.stringify({ r: JSON.parse(s).nx.r, c: JSON.parse(s).nx.c }), st0);
  await shot("2_rerolled.png");
  // 3. two quick rerolls in a row (the second tap lands while the first is being checked) - with a voucher so it's paid
  await P.evaluate(() => { KSW.tradeVoucher = 0; }); const wk = Object.keys(store).find((k) => /players\/[^/]+\/wallet\/main$/.test(k)); store[wk].tradeVoucher = 3; await P.evaluate(() => { KSW.tradeVoucher = 3; tradeRender(); });
  await P.click('#trWin [data-tr="reroll"]'); await P.waitForTimeout(150); await P.click('#trWin [data-tr="reroll"]');
  info.doubleReroll = await until(P, () => !TRD.busy && !TRD.rrQ && KSW.trade.roll.k === 3, null, 12000); info.vouchersLeft = [await P.evaluate(() => KSW.tradeVoucher), store[wk].tradeVoucher];
  // 4. Set Sail: the ship sails at once and the next ship (rolled ahead) is ready at once - no "Loading cargo"
  const fs0 = await P.evaluate(() => JSON.stringify(KSW.trade.fs)); await P.click('#trWin [data-tr="send"]');
  info.afterSendNextReady = await P.evaluate((f) => JSON.stringify(KSW.trade.roll) === f, fs0);
  await P.evaluate(() => { TRD.pop = "sail"; tradeRender(); }); info.sailPopAfterSend = await pop();
  info.sent1 = await until(P, () => !TRD.busy && KSW.trade.sent === 1 && KSW.trade.out.length === 1 && !/^_pend/.test(KSW.trade.out[0].id));
  const id1 = await P.evaluate(() => KSW.trade.out[0].id);
  await P.evaluate(() => { TRD.pop = null; tradeRender(); }); await shot("3_sent.png");
  // 5. the ship arrives (moved forward in the store): NOT collected by itself, waits in its slot
  const arrive = async (id) => { const sd = store["envs/test/trades/" + id]; sd.t1 = Date.now() - 1000; sd.t0 = sd.t1 - 3 * 3600e3; store[wk].trade.out.forEach((o) => { if (o.id === id) o.t1 = sd.t1; }); await P.evaluate(() => window.__fbNotify && window.__fbNotify()); };
  await arrive(id1); await P.evaluate(() => { tradeClose(); TRD.ships = {}; TRD.sub = null; tradeOpen(); TRD.tab = "mine"; tradeRender(); }); /* a fresh open (the arrived ship is no longer in the river query) */
  await sleep(9000); await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(800);
  info.notAutoCollected = await P.evaluate((id) => KSW.trade.out.some((o) => o.id === id), id1) && !!store["envs/test/trades/" + id1];
  info.arrivedOnRiver = await P.evaluate((id) => ({ hit: TRD.hits.some((h) => h.id === id), slots: TRD.hits.filter((h) => h.slot).length, badge: document.getElementById("trTabM").textContent }), id1);
  await shot("4_arrived_waiting.png");
  // 6. send the 2nd ship (1 slot free), then the slots are full (arrived + sailing): no free slot, Set Sail says Collect first
  await P.evaluate(() => { TRD.pop = "sail"; tradeRender(); }); await P.waitForTimeout(300); await P.click('#trWin [data-tr="send"]');
  info.sent2 = await until(P, () => !TRD.busy && KSW.trade.sent === 2 && KSW.trade.out.length === 2 && !KSW.trade.out.some((o) => /^_pend/.test(o.id)));
  await P.evaluate(() => { TRD.pop = "sail"; tradeRender(); }); await P.waitForTimeout(300);
  info.fullSlots = await P.evaluate(() => ({ freeSlots: TRD.hits.filter((h) => h.slot).length, sendBtn: (document.querySelector('#trWin [data-tr="send"]') || {}).textContent, disabled: !!(document.querySelector('#trWin [data-tr="send"]') || {}).disabled }));
  info.serverRefuses = await P.evaluate(() => KS_BACKEND.call("tradeSend", { from: tradeMyFort(), name: "x" }).then(() => "sent?!", (e) => String(e && e.message)));
  await P.evaluate(() => { TRD.pop = null; tradeRender(); }); await shot("5_full.png");
  // 7. tap the arrived ship: collected (one tap), its slot frees
  const ess0 = await P.evaluate(() => game.state.training.essence || 0);
  const pt = await P.evaluate((id) => { const h = TRD.hits.filter((q) => q.id === id)[0], r = document.getElementById("trCv").getBoundingClientRect(); return h ? { x: r.left + (h.x0 + h.x1) / 2, y: r.top + (h.y0 + h.y1) / 2 } : null; }, id1);
  if (pt) { await P.mouse.click(pt.x, pt.y); await P.waitForTimeout(100); info.tapNote = await P.evaluate(() => TRD.note); info.hiddenOnTap = await P.evaluate((id) => !TRD.hits.some((h) => h.id === id), id1); }
  info.collected = await until(P, (id) => !KSW.trade.out.some((o) => o.id === id), id1); info.collectNote = await P.evaluate(() => TRD.note);
  info.shipDocGone = !store["envs/test/trades/" + id1]; info.essence = [ess0, await P.evaluate(() => game.state.training.essence || 0)];
  info.afterCollect = await P.evaluate(() => ({ freeSlots: TRD.hits.filter((h) => h.slot).length, out: KSW.trade.out.length }));
  await shot("6_collected.png");
  info.calls = calls.reduce((m, c) => { m[c] = (m[c] || 0) + 1; return m; }, {});
  info.errors = errs.slice(0, 8); console.log(JSON.stringify(info, null, 1)); await b.close();
})();
