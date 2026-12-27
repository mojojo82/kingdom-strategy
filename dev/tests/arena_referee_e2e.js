/* v1970 Arena + Boss Rush refereed by the server, end to end on the local stand-ins (fakefb + the real functions/index.js via fnrunner + the server fight
   engine). Headless phone 430x932, NOT a phone. Needs functions/engine/test.js (node tools/build-server-engine.js).
   1. Arena quick match: the game asks for a fight ticket, fights with the server's seed, reports the win; the server fights it again - same winner, same HP.
   2. Boss Rush: same, the server's damage goes on the leaderboard - same number as the game showed.
   3. Hacked phone: the opponent is far too strong and the game is patched to always "win" - the server's re-count is a loss, no points.
   node dev/tests/arena_referee_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const C = require(path.join(ROOT, "functions/core.js")), Ref = require(path.join(ROOT, "functions/referee.js"));
const LO = C.normalizeLiveops({}); LO.br.days = [0, 1, 2, 3, 4, 5, 6]; LO.br.sec = 20; store["envs/test/config/liveops"] = LO; /* Boss Rush open today, 20 s fights */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  const snaps = {}; await ctx.exposeFunction("__fbcall", async (name, data, auth) => { try { const u = JSON.parse(auth).uid, sv = store["envs/test/players/" + u + "/save/main"]; (snaps[name] = snaps[name] || []).push(sv ? JSON.parse(JSON.stringify(sv)) : null); } catch (e) {} const t0 = Date.now(); try { const out = await call(name, data, auth); if (process.env.CALLS) console.error("CALL", name, t0 % 100000, String(data).slice(0, 80), "->", String(out).slice(0, 120)); return out; } catch (e) { if (process.env.CALLS) console.error("CALL", name, t0 % 100000, String(data).slice(0, 80), "-> ERR", e.message || e); throw e; } });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "arena" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Ari"); await P.click("#ksGo"); await P.waitForTimeout(7000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); var st = game.state; Object.keys(st.heroes).forEach(function (k) { if (st.heroes[k].owned) st.heroes[k].level = 25; }); persist(); });
  info.build = await P.evaluate(() => KS_BUILD); const uid = await P.evaluate(() => PLAYER_ID), day = C.arenaKeys(Date.now()).d, week = C.arenaKeys(Date.now()).w;
  const fightTo = async (ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await P.evaluate(() => !arenaBattleRunning && !!arenaLastFight && !!document.getElementById("arenaResult").textContent)) return true; await sleep(500); } return false; };
  const replay = (opp, f) => Ref.arenaFight("envs/test/", store["envs/test/players/" + uid + "/save/main"], null, opp, f.seed, f.rw, f.rh, LO);
  // 1. Arena quick match
  await P.evaluate(() => { setScreen("more", "arena"); }); await sleep(1500);
  await P.evaluate(() => (document.getElementById("arenaQuickMatchBtn").click(), document.querySelector("[data-ag]").click())); await sleep(1200);
  const opp1 = await P.evaluate(() => JSON.parse(JSON.stringify(arenaOppReady(arenaOpponent))));
  await P.evaluate(() => document.getElementById("arenaAttackBtn").click());
  info.arenaDone = await fightTo(90000); await sleep(2500);
  const c1 = await P.evaluate(() => ({ fight: arenaLastFight, aiHp: Math.round(arenaAnim.trueAiHp), pHp: Math.round(arenaAnim.truePlayerHp), wins: game.state.arena.record.wins, result: document.getElementById("arenaResult").textContent, log: document.getElementById("arenaLog").textContent }));
  await P.evaluate(() => cloudSyncWait(6000)); /* v1976: a lost fight isn't reported, so nothing saved it yet - the server would re-fight from this save */
  const s1 = replay(opp1, c1.fight), lb1 = store["envs/test/arenalb/d" + day + "/p/" + uid] || null;
  if (process.env.PROBE) { info.probe = await P.evaluate(([opp, f, sv]) => { var live = arenaFightCheck(stateForOwnSave(), myGovGear(), opp, f.seed, f.rw, f.rh, null), fromStore = arenaFightCheck(sv, null, opp, f.seed, f.rw, f.rh, null); return { live: live.aiHp, store: fromStore.aiHp }; }, [opp1, c1.fight, store["envs/test/players/" + uid + "/save/main"]]); info.c1 = c1; info.server1 = replay(opp1, c1.fight); if (info.server1.aiHp !== c1.aiHp || process.env.KEEP) { fs.writeFileSync(path.join(OUT, "mismatch.json"), JSON.stringify({ opp: opp1, fight: c1.fight, save: store["envs/test/players/" + uid + "/save/main"], client: c1 })); info.trace = await P.evaluate(([opp, f, sv]) => { var keep = arenaMakeSim, tr = []; arenaMakeSim = function () { var s = keep.apply(this, arguments), st = s.step; s.step = function () { var r = st.apply(this, arguments); tr.push([Math.round(r.info.playerHp), Math.round(r.info.aiHp)]); return r; }; return s; }; try { arenaFightCheck(sv, null, opp, f.seed, f.rw, f.rh, null); } finally { arenaMakeSim = keep; } return tr; }, [opp1, c1.fight, store["envs/test/players/" + uid + "/save/main"]]); fs.writeFileSync(path.join(OUT, "trace_browser.json"), JSON.stringify(info.trace)); } console.log(JSON.stringify(info)); await b.close(); return; }
  info.arena = { client: c1, server: { winner: s1.winner, aiHp: s1.aiHp, pHp: s1.playerHp }, lbPts: lb1 && lb1.pts, ticketLeft: !!store["envs/test/players/" + uid + "/wallet/fight"] };
  await P.screenshot({ path: path.join(OUT, "1_arena.png") });
  // 1b. an honest win against a weak bot: the server agrees and the points land on the leaderboard
  await sleep(2500); await P.evaluate(() => { arenaView = "leaderboard"; renderArena(); (document.getElementById("arenaQuickMatchBtn").click(), document.querySelector("[data-ag]").click()); }); await sleep(1200);
  await P.evaluate(() => { var o = arenaOpponent; o.townhallLevel = 1; Object.keys(o.heroes).forEach(function (k) { o.heroes[k].level = 1; }); o.weapons = {}; renderArena(); }); await sleep(800);
  const oppW = await P.evaluate(() => JSON.parse(JSON.stringify(arenaOppReady(arenaOpponent))));
  await P.evaluate(() => document.getElementById("arenaAttackBtn").click()); info.winDone = await fightTo(90000); await sleep(3000);
  const cw = await P.evaluate(() => ({ fight: arenaLastFight, aiHp: Math.round(arenaAnim.trueAiHp), result: document.getElementById("arenaResult").textContent, log: document.getElementById("arenaLog").textContent }));
  info.win = { client: cw, server: replay(oppW, cw.fight).winner, lbPts: (store["envs/test/arenalb/d" + day + "/p/" + uid] || {}).pts || 0 };
  await P.screenshot({ path: path.join(OUT, "1b_win.png") });
  // 2. Boss Rush
  await sleep(2500); await P.evaluate(() => kaijuFightOpen(false)); await sleep(2000);
  await P.evaluate(() => document.getElementById("arenaAttackBtn").click());
  info.bossDone = await fightTo(60000); await sleep(2500);
  const c2 = await P.evaluate(() => ({ fight: arenaLastFight, dmg: Math.max(0, Math.floor(KAIJU_INF - arenaAnim.trueAiHp)), result: document.getElementById("arenaResult").textContent }));
  if (process.env.PROBE2) { info.probe3 = await P.evaluate(([f, sv]) => { var live = stateForOwnSave(), rt = JSON.parse(JSON.stringify(live)), d = function (x, g) { return arenaFightCheck(x, g, null, f.seed, f.rw, f.rh, null).dealt; };
    var bad = []; (function walk(o, p, depth) { if (depth > 6 || !o || typeof o !== "object") return; Object.keys(o).forEach(function (k) { var v = o[k]; if (typeof v === "number" && !isFinite(v)) bad.push(p + k + "=" + v); else if (v === undefined) bad.push(p + k + "=undef"); else if (v && typeof v === "object") walk(v, p + k + ".", depth + 1); }); })(live, "", 0);
    var fields = []; Object.keys(rt).forEach(function (k) { if (JSON.stringify(rt[k]) !== JSON.stringify(sv[k])) fields.push(k); });
    return { live: d(live, myGovGear()), liveNoGear: d(live, null), roundTrip: d(rt, myGovGear()), store: d(sv, null), storeWithGear: d(sv, myGovGear()), gear: JSON.stringify(myGovGear()), nonJson: bad.slice(0, 20), liveVsStore: fields.slice(0, 20) }; }, [c2.fight, store["envs/test/players/" + uid + "/save/main"]]);
  fs.writeFileSync(path.join(OUT, "mismatch.json"), JSON.stringify({ opp: null, fight: c2.fight, save: store["envs/test/players/" + uid + "/save/main"], lo: LO }));
  { const sv = store["envs/test/players/" + uid + "/save/main"]; const tb = await P.evaluate(([f, sv, LO]) => { var keep = arenaMakeSim, tr = []; arenaMakeSim = function () { var s = keep.apply(this, arguments), st = s.step; s.step = function () { var r = st.apply(this, arguments); tr.push(JSON.stringify(r.info)); return r; }; return s; }; try { arenaFightCheck(sv, null, null, f.seed, f.rw, f.rh, LO); } finally { arenaMakeSim = keep; } return tr; }, [c2.fight, sv, LO]);
    const E = Ref.engine("envs/test/"), keep = E.arenaMakeSim, te = []; E.arenaMakeSim = function () { const s = keep.apply(this, arguments), st = s.step; s.step = function () { const r = st.apply(this, arguments); te.push(JSON.stringify(r.info)); return r; }; return s; }; E.arenaFightCheck(sv, null, null, c2.fight.seed, c2.fight.rw, c2.fight.rh, LO); E.arenaMakeSim = keep;
    let i = 0; while (i < tb.length && tb[i] === te[i]) i++; info.tickDiff = { at: i, of: tb.length }; if (i < tb.length) { const a = JSON.parse(tb[i]), c = JSON.parse(te[i]); info.tickDiff.fields = Object.keys(Object.assign({}, a, c)).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(c[k])).map((k) => k + " page=" + JSON.stringify(a[k]).slice(0, 220) + " engine=" + JSON.stringify(c[k]).slice(0, 220)); } }
  info.probe2 = await P.evaluate(([f, sv, LO]) => { var a = arenaFightCheck(stateForOwnSave(), myGovGear(), null, f.seed, f.rw, f.rh, null), b2 = arenaFightCheck(sv, null, null, f.seed, f.rw, f.rh, LO); return { liveState: a.dealt, storeLO: b2.dealt, br: JSON.stringify(LIVEOPS.br).slice(0, 160), boss: JSON.stringify(equipBonus) }; }, [c2.fight, store["envs/test/players/" + uid + "/save/main"], LO]); }
  const s2 = replay(null, c2.fight), bl = store["envs/test/bosslb/w" + week + "/p/" + uid] || null;
  if (process.env.PROBE2) { const tk = (snaps.fightTicket || []).slice(-1)[0], rp = (snaps.bossScore || []).slice(-1)[0]; info.snapAtTicket = Ref.arenaFight("envs/test/", tk, null, null, c2.fight.seed, c2.fight.rw, c2.fight.rh, LO).dealt; info.snapAtReport = Ref.arenaFight("envs/test/", rp, null, null, c2.fight.seed, c2.fight.rw, c2.fight.rh, LO).dealt;
    const diff = (a, b, pre) => { const out = []; Object.keys(Object.assign({}, a, b)).forEach((k) => { if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push(pre + k); }); return out; }; info.saveDiff = diff(tk || {}, rp || {}, "").slice(0, 30); }
  info.boss = { client: c2, server: { dealt: s2.dealt, lv: s2.lv }, lbDmg: bl && bl.dmg };
  await P.screenshot({ path: path.join(OUT, "2_boss.png") });
  // 3. hacked phone vs a far stronger bot
  await sleep(2500); await P.evaluate(() => { kaijuLeave(); try { evWinClose(); } catch (e) {} setScreen("more", "arena"); }); await sleep(1500);
  await P.evaluate(() => { (document.getElementById("arenaQuickMatchBtn").click(), document.querySelector("[data-ag]").click()); });
  await sleep(1200);
  await P.evaluate(() => { var o = arenaOpponent; o.townhallLevel = 30; Object.keys(o.heroes).forEach(function (k) { o.heroes[k].level = 300; }); o.points = 5000;
    window.__realSim = arenaMakeSim; arenaMakeSim = function () { var s = __realSim.apply(this, arguments), st = s.step; s.step = function () { var r = st.apply(this, arguments); if (r.done) r.winner = "player"; return r; }; return s; }; });
  const opp3 = await P.evaluate(() => JSON.parse(JSON.stringify(arenaOppReady(arenaOpponent))));
  const before3 = (store["envs/test/arenalb/d" + day + "/p/" + uid] || {}).pts || 0;
  await P.evaluate(() => document.getElementById("arenaAttackBtn").click());
  info.hackDone = await fightTo(90000); await sleep(3000);
  const c3 = await P.evaluate(() => ({ fight: arenaLastFight, result: document.getElementById("arenaResult").textContent, log: document.getElementById("arenaLog").textContent }));
  info.hacked = { client: c3, server: replay(opp3, c3.fight).winner, lbBefore: before3, lbAfter: (store["envs/test/arenalb/d" + day + "/p/" + uid] || {}).pts || 0 };
  await P.screenshot({ path: path.join(OUT, "3_hacked.png") });
  // 4. daily task gems: the honest claim still pays (the server checks the saved game)
  const g0 = (store["envs/test/players/" + uid + "/wallet/main"] || {}).gems || 0;
  await P.evaluate(() => { try { var D = game.dailySync(); if (!(D.p.login >= 1)) game.dailyBump("login"); dailyClaim("task", "login"); } catch (e) { console.warn(e); } try { dailyServerSync(); } catch (e) {} });
  await sleep(6000); info.daily = { gemsBefore: g0, gemsAfter: (store["envs/test/players/" + uid + "/wallet/main"] || {}).gems || 0, paid: await P.evaluate(() => game.dailySync().sv.slice()) };
  info.pass = !!(info.daily.gemsAfter === g0 + 40 && info.win.server === "player" && info.win.lbPts >= 20 && c1.fight.srv && s1.winner === (c1.wins ? "player" : s1.winner) && s1.aiHp === c1.aiHp && c2.fight.srv && s2.dealt === c2.dmg && bl && bl.dmg === c2.dmg && /Not counted/.test(c3.log) && info.hacked.lbAfter === before3);
  info.errors = errs.slice(0, 10); console.log(JSON.stringify(info, null, 1)); await b.close();
})();
