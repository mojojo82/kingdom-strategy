/* v1965 merchant trade ships, end to end with TWO players on the local stand-ins (fakefb + the real functions/index.js via fnrunner). Headless phone 430x932 @3x, NOT a phone.
   Alice rolls / rerolls / sends a ship; Bob sees it on the river, raids it (the real World PvP fight without troops, then tradeRaid); the ship is moved to
   "arrived" in the store and Alice's game claims it. Screenshots of each step + the world map with the ship and the outer forts.
   node dev/tests/trade_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function player(b, email, name, errs) {
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(name + ": " + e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(name + ": " + m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", email); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", name); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(4000);
  return P;
}
const until = async (P, fn, arg, ms) => { const t0 = Date.now(); for (;;) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); if (await P.evaluate(fn, arg)) return true; if (Date.now() - t0 > (ms || 20000)) return false; await sleep(400); } };
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const A = await player(b, "alice" + process.pid + "@test.dev", "Alice", errs), B = await player(b, "bob" + process.pid + "@test.dev", "Bob", errs);
  info.build = await A.evaluate(() => KS_BUILD);
  if (process.env.ALLY) { /* v1967: alliances made by the server - create, open it, join, promote, chat, kick, leave (disband) */
    const ok = async (P, f, arg) => { const r = await P.evaluate(f, arg); await sleep(300); await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); return r; };
    info.create = await ok(A, () => createAlliance("Wolves", "WLF")); await until(A, () => !!ALLY.my);
    info.myA = await A.evaluate(() => ALLY.my); info.settings = await ok(A, () => saveAllianceSettings({ joinMode: "open", minPower: 0, minTH: 1 }));
    await until(B, () => Object.keys(ALLY.list).length > 0); const aid = await B.evaluate(() => Object.keys(ALLY.list)[0]);
    info.join = await ok(B, (a) => joinAlliance(a), aid); await until(B, () => !!ALLY.my); await until(A, () => Object.keys(ALLY.members).length === 2);
    info.rank = await ok(A, (pid) => setMemberRank(pid, 4), await B.evaluate(() => PLAYER_ID)); await until(A, () => Object.values(ALLY.members).some((m) => m.rank === 4));
    info.chat = await ok(B, () => sendAllianceChat("hello wolves"));
    info.leaderLeave = await ok(A, () => leaveAlliance()); info.leaderMsg = await A.evaluate(() => ALLY.msg);
    info.kick = await ok(A, (pid) => kickMember(pid), await B.evaluate(() => PLAYER_ID)); await until(B, () => !ALLY.my);
    info.disband = await ok(A, () => leaveAlliance()); await until(A, () => !ALLY.my);
    info.storeAlliances = Object.keys(store).filter((k) => /\/alliances\/[^/]+$/.test(k)).length; info.storeIdx = Object.keys(store).filter((k) => /allyindex\//.test(k)).length;
    await A.evaluate(() => { setScreen("more", "alliance"); }); await A.waitForTimeout(800); await A.screenshot({ path: path.join(OUT, "ally_after.png") });
    info.errors = errs.slice(0, 8); console.log(JSON.stringify(info, null, 1)); await b.close(); return;
  } info.tradeOnA = await A.evaluate(() => tradeOn()); info.dockA = await A.evaluate(() => !!document.querySelector('#ksEvDock [data-ek="trade"]'));
  // Alice: open, wait for the roll, reroll once (free), send
  await A.evaluate(() => { tradeOpen(); TRD.tab = "mine"; TRD.pop = "sail"; tradeEnsureRoll(); tradeRender(); }); /* v1979: the Set Sail pop-up (a slot tapped) */
  info.rolled = await until(A, () => !!(KSW.trade && KSW.trade.roll));
  await A.screenshot({ path: path.join(OUT, "1_alice_myships.png") });
  const roll0 = await A.evaluate(() => JSON.stringify(KSW.trade.roll));
  await A.click('#trWin [data-tr="reroll"]'); info.rerolled = await until(A, (r0) => KSW.trade && KSW.trade.roll && JSON.stringify(KSW.trade.roll) !== r0 && KSW.trade.roll.k === 1, roll0);
  info.rerollLabel = await A.evaluate(() => (document.querySelector('#trWin [data-tr="reroll"]') || {}).textContent);
  await A.click('#trWin [data-tr="send"]'); info.sent = await until(A, () => KSW.trade && KSW.trade.sent === 1 && Object.keys(TRD.ships).filter((k) => !TRD.ships[k].pend).length === 1); /* v1995: the ship sails on the tap - wait for the real one */
  const shipId = await A.evaluate(() => Object.keys(TRD.ships).filter((k) => !TRD.ships[k].pend)[0]); info.shipId = shipId; info.shipDoc = store["envs/test/trades/" + shipId] ? { r: store["envs/test/trades/" + shipId].r, slots: store["envs/test/trades/" + shipId].c.length, f: store["envs/test/trades/" + shipId].f, to: store["envs/test/trades/" + shipId].to, on: store["envs/test/trades/" + shipId].on } : null;
  await A.waitForTimeout(800); await A.screenshot({ path: path.join(OUT, "2_alice_sent.png") });
  /* v1986: the sent ship stays in its slot in the middle of the river (not at the bottom) */
  await A.evaluate(() => { TRD.pop = null; tradeRender(); }); await A.waitForTimeout(1200); await A.screenshot({ path: path.join(OUT, "2b_alice_slot.png") });
  info.mySlot = await A.evaluate((id) => { const cv = document.getElementById("trCv"), H = cv.parentNode.clientHeight, W = cv.parentNode.clientWidth, L = Math.max(56, Math.min(84, W * 0.2, H * 0.12)), row = Math.round((70 + L * 0.5 + H - L * 0.5 - 34) / 2);
    const h = TRD.hits.filter((q) => q.id === id)[0], sl = TRD.hits.filter((q) => q.slot); return { shipCy: h ? Math.round((h.y0 + h.y1) / 2) : null, rowCy: row, freeSlots: sl.length, slotCy: sl[0] ? Math.round((sl[0].y0 + sl[0].y1) / 2) : null }; }, shipId);
  // world map: the ship between two forts
  await A.evaluate(() => tradeClose());
  info.map = await A.evaluate(() => { const l = tradeMarchList(Date.now()); if (!l.length) return { ships: 0 }; const m = l[0], t = mapTileById(game.state.map, m.tileId), h = m._home; setMapZoom(1.4);
    const k = 0, p = tileCenterPx({ x: h.x + (t.x - h.x) * k, y: h.y + (t.y - h.y) * k }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles();
    const forts = FORT_SEAS.filter((f) => f.tf != null); return { ships: l.length, skin: m.skin, from: [h.x, h.y], to: [t.x, t.y], forts: forts.filter((f) => f.x >= 0).length, land: forts.filter((f) => f.s === "skybastion_land").length }; });
  await A.waitForTimeout(2500); await A.screenshot({ path: path.join(OUT, "3_alice_map.png") });
  // Bob: sees it, raids it
  await B.evaluate(() => { tradeOpen(); });
  info.bobSees = await until(B, (id) => !!TRD.ships[id], shipId);
  await B.evaluate((id) => { TRD.sel = id; TRD.pop = "ship"; tradeRender(); }, shipId); await B.waitForTimeout(600); /* v1979: the ship's pop-up card */
  await B.screenshot({ path: path.join(OUT, "4_bob_river.png") });
  info.bobRaidBtn = await B.evaluate(() => !!document.querySelector('#trWin [data-tr="raid"]'));
  info.bobHeroes = await B.evaluate(() => tradeAttacker().heroKeys);
  if (process.env.BOB_STRONG !== "0") { /* v1966: the server fights from Bob's SAVED game - make his heroes strong and save, so the raid wins */
    await B.evaluate(() => { Object.keys(game.state.heroes).forEach((k) => { if (game.state.heroes[k].owned) game.state.heroes[k].level = 60; }); persist(); cloudSyncNow(true); });
    await B.waitForTimeout(2500); }
  if (info.bobRaidBtn) { await B.click('#trWin [data-tr="raid"]'); await B.waitForTimeout(300); info.raidNote1 = await B.evaluate(() => TRD.note); info.raided = await until(B, () => !!TRD.res, null, 30000); info.raid = await B.evaluate(() => TRD.res); info.raidNote = await B.evaluate(() => TRD.note); }
  await B.waitForTimeout(500); await B.screenshot({ path: path.join(OUT, "5_bob_raid.png") });
  /* v1986: History -> tap the raid -> its full battle report */
  await B.evaluate(() => { TRD.res = null; TRD.pop = "hist"; tradeRender(); }); await B.waitForTimeout(500); await B.screenshot({ path: path.join(OUT, "5b_bob_history.png") });
  await B.click('#trWin [data-tr="bat"][data-i="0"]'); await B.waitForTimeout(800); await B.screenshot({ path: path.join(OUT, "5c_bob_report.png") }); /* v1990: Warfare -> Battle Report */
  await B.evaluate(() => { document.querySelector("#repFull .rf-body").scrollTop = 99999; }); await B.waitForTimeout(300); await B.screenshot({ path: path.join(OUT, "5d_bob_report_end.png") });
  info.bobWar = await B.evaluate(() => ({ lines: Array.from(document.querySelectorAll("#trWin .tr-wr")).map((x) => x.textContent.replace(/\s+/g, " ").trim()), w: (KSW.trade.w || []).length, h: (KSW.trade.h || []).length, powerSecs: document.querySelectorAll("#repFull .rf-side .rf-sec").length, hasBonus: !!document.querySelector("#repFull .rf-bon") }));
  info.bobReport = await B.evaluate(() => { const el = document.getElementById("repFull"); return { open: document.body.classList.contains("repfull-open"), title: (el.querySelector(".ksbar .t") || {}).textContent, cols: el.querySelectorAll(".rf-cols").length, heroes: el.querySelectorAll(".rf-wp").length, tiles: el.querySelectorAll(".rf-tiles .evw-tile").length, fight: ((KSW.trade.w || [])[0] || {}).f ? "kept" : null, z: getComputedStyle(el).zIndex }; });
  await B.evaluate(() => tradeRepClose());
  info.shipAfterRaid = store["envs/test/trades/" + shipId] ? { rn: store["envs/test/trades/" + shipId].rn, rd: (store["envs/test/trades/" + shipId].rd || []).length } : null;
  info.bobEssenceBefore = info.raid && info.raid.took ? info.raid.took.essence || 0 : 0;
  // the ship arrives (moved forward 3 h in the store), Alice's game claims it
  const sd = store["envs/test/trades/" + shipId]; sd.t1 = Date.now() - 1000; sd.t0 = sd.t1 - 3 * 3600 * 1000;
  const aw = Object.keys(store).find((k) => /players\/[^/]+\/wallet\/main$/.test(k) && store[k].trade && (store[k].trade.out || []).some((o) => o.id === shipId)); store[aw].trade.out.forEach((o) => { if (o.id === shipId) o.t1 = sd.t1; });
  const ess0 = await A.evaluate(() => game.state.training.essence || 0);
  await A.evaluate(() => { window.__fbNotify && window.__fbNotify(); });
  if (process.env.LOST !== "0") { /* v1968: the claim's answer is LOST (the server committed, the game never heard back) - the receipt must deliver it */
    info.lostClaim = await A.evaluate((id) => KS_BACKEND.call("tradeClaim", { id: id }).then((r) => ({ rcpt: r.rcpt, items: r.items })), shipId);
    info.receiptStored = !!Object.keys(store).find((k) => k.indexOf("/receipts/" + info.lostClaim.rcpt) > 0);
    info.essenceBeforeSync = await A.evaluate(() => game.state.training.essence || 0);
    await A.evaluate(() => { RCPT.busy = false; rcptSync(); }); await sleep(2500);
    info.essenceAfterSync = await A.evaluate(() => game.state.training.essence || 0);
    await A.evaluate(() => { RCPT.busy = false; rcptSync(); }); await sleep(1500); /* applied again? (must not) */
    info.essenceAfterSecondSync = await A.evaluate(() => game.state.training.essence || 0);
    await A.evaluate(() => cloudSyncNow(true)); await sleep(2500); await A.evaluate(() => { RCPT.busy = false; rcptSync(); }); await sleep(2500);
    info.receiptAcked = !Object.keys(store).find((k) => k.indexOf("/receipts/" + info.lostClaim.rcpt) > 0);
  }
  await A.waitForTimeout(1500); await A.evaluate(() => { tradeOpen(); TRD.tab = "mine"; tradeRender(); });
  await A.evaluate((id) => tradeCollect(id), shipId); /* v2080: no auto-collect - the player taps the arrived ship (tradeCollect) */
  info.claimed = await until(A, (id) => !(KSW.trade.out || []).some((o) => o.id === id), shipId, 20000);
  info.shipGone = !store["envs/test/trades/" + shipId];
  info.aliceEssence = [ess0, await A.evaluate(() => game.state.training.essence || 0)];
  info.aliceWallet = { arcsteel: store[aw].arcsteel || 0, tradeVoucher: store[aw].tradeVoucher || 0, gems: store[aw].gems || 0 };
  await A.waitForTimeout(600); await A.screenshot({ path: path.join(OUT, "6_alice_claimed.png") });
  info.aliceDotBefore = await A.evaluate(() => document.querySelector("#trWin .tr-histb").classList.contains("dot"));
  await A.click('#trWin [data-tr="hist"]'); await A.waitForTimeout(400); await A.screenshot({ path: path.join(OUT, "7_alice_history.png") }); /* v1990: opens on Warfare - Bob's raid as a Defense line */
  info.aliceWar = await A.evaluate(() => ({ lines: Array.from(document.querySelectorAll("#trWin .tr-wr")).map((x) => x.textContent.replace(/\s+/g, " ").trim()), w: (KSW.trade.w || []).map((e) => e.k + (e.w ? "+" : "-") + (e.f && e.f.di ? " info" : "")) }));
  await A.click('#trWin [data-tr="bat"][data-i="0"]'); await A.waitForTimeout(800); await A.screenshot({ path: path.join(OUT, "7b_alice_battle.png") });
  info.aliceBattle = await A.evaluate(() => { const el = document.getElementById("repFull"); return { title: (el.querySelector(".ksbar .t") || {}).textContent, banners: Array.from(el.querySelectorAll(".rf-ban b")).map((x) => x.textContent), cols: el.querySelectorAll(".rf-cols").length, secs: Array.from(el.querySelectorAll(".rf-side.me .rf-sec")).map((x) => x.textContent) }; });
  await A.evaluate(() => tradeRepClose()); await A.click('#trWin [data-tr="htab"][data-t="rep"]'); await A.waitForTimeout(400); await A.screenshot({ path: path.join(OUT, "7c_alice_reports.png") });
  info.aliceCards = await A.evaluate(() => document.querySelectorAll("#trWin .tr-vc").length);
  await A.click('#trWin [data-tr="rep"][data-i="0"]'); await A.waitForTimeout(800); await A.screenshot({ path: path.join(OUT, "8_alice_report.png") });
  info.aliceRaidRow = await A.evaluate(() => { const r = document.querySelector("#repFull [data-trbat]"); if (!r) return null; r.click(); return true; }); await A.waitForTimeout(600); await A.screenshot({ path: path.join(OUT, "8b_alice_raid_battle.png") });
  info.aliceFromReport = await A.evaluate(() => { const t1 = (document.querySelector("#repFull .ksbar .t") || {}).textContent; tradeRepClose(); const t2 = (document.querySelector("#repFull .ksbar .t") || {}).textContent; return [t1, t2, document.body.classList.contains("repfull-open")]; });
  info.aliceReport = await A.evaluate(() => { const el = document.getElementById("repFull"); return { title: (el.querySelector(".ksbar .t") || {}).textContent, banners: Array.from(el.querySelectorAll(".rf-ban b")).map((x) => x.textContent), cols: el.querySelectorAll(".rf-cols").length, tiles: el.querySelectorAll(".rf-tiles .evw-tile").length }; });
  await A.evaluate(() => { const b = document.querySelector("#repFull .ksbar .bk"); if (b) b.click(); }); info.aliceReportClosed = await A.evaluate(() => !document.body.classList.contains("repfull-open"));
  info.errors = errs.slice(0, 8); console.log(JSON.stringify(info, null, 1)); await b.close();
})();
