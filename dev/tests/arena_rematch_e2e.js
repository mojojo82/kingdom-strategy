/* v1976 Arena: pressing Attack again straight after a quick win (Harley, 2 Dec 2026: "Tomhector account, fight start is delayed, upon attack bot instantly
   dies"). A strong account (level 40 heroes, level 40 weapons) beats an Easy server bot in one tick, then presses Attack again 0.6 s after the result.
   Phone-like delays: every server call CALL_LAT ms (default 700), every cloud save SAVE_LAT ms (default 600). Measures Attack -> fight start for the first
   fight and each rematch, and whether every win reached the server's leaderboard. Local stand-ins (fakefb + functions via fnrunner). Headless, NOT a phone.
   GAME=path runs an older copy. node dev/tests/arena_rematch_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const ADMIN = JSON.parse(fs.readFileSync(path.join(ROOT, "functions/admins.json"), "utf8"))[0];
const CALL_LAT = +(process.env.CALL_LAT || 700), SAVE_LAT = +(process.env.SAVE_LAT || 600), ROUNDS = +(process.env.ROUNDS || 5), GAP = +(process.env.GAP || 600);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const calls = [];
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = { CALL_LAT, SAVE_LAT, GAP };
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", async (op, k, v) => { if (op === "set" && /\/save\/main$/.test(k) && !/bot_/.test(k)) await sleep(SAVE_LAT); if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (name, data, auth) => { const t0 = Date.now(); if (!/^admin/.test(name)) await sleep(CALL_LAT);
    let out, err = null; try { out = await call(name, data, /^admin/.test(name) ? JSON.stringify({ uid: ADMIN, token: { firebase: { sign_in_provider: "google.com" } } }) : auth); } catch (e) { err = e; }
    if (/fightTicket|arenaScore/.test(name)) calls.push({ name, t0, ms: Date.now() - t0, res: err ? "ERR " + (err.message || err) : String(out).slice(0, 90) }); if (err) throw err; return out; });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); if (m.type() === "warning" && /fightTicket|arenaScore/.test(m.text())) errs.push("warn: " + m.text().slice(0, 160)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "rematch" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Tom"); await P.click("#ksGo"); await P.waitForTimeout(7000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); KS_BACKEND.isAdmin = true; });
  await P.waitForTimeout(4000); info.build = await P.evaluate(() => KS_BUILD); const uid = await P.evaluate(() => PLAYER_ID);
  /* server bots (Dev Tools > Server bots > Reset & start) */
  info.reset = await P.evaluate(() => { var st = {}; return botsResetHere(st).then(() => st.textContent); });
  for (let i = 0; i < 40; i++) { await P.evaluate(() => { try { window.__fbNotify && window.__fbNotify(); } catch (e) {} }); if (await P.evaluate(() => BOTS.list.length > 0)) break; await sleep(500); }
  /* a strong account, like Tomhector's: level 40 heroes, level 40 weapons */
  await P.evaluate(() => { var st = game.state; ["gareth", "roran", "kessa"].forEach(function (k) { var h = st.heroes[k] = st.heroes[k] || {}; h.owned = true; h.level = 40; h.stars = 6; });
    st.conquestRoster = ["gareth", "roran", "kessa"]; st.weaponLevels = Object.assign({}, st.weaponLevels, { scatter_rounds: 40, flak_burst: 40, pulse_beam: 39, salvo_loader: 39, projection_wall: 38 }); persist(); try { cloudSyncNow(true); } catch (e) {} });
  await sleep(3000);
  await P.evaluate(() => { setScreen("more", "arena"); arenaView = "leaderboard"; arenaLeaderboardCache = null; renderArena(); }); await sleep(1500);
  await P.evaluate(() => (document.getElementById("arenaQuickMatchBtn").click(), [...document.querySelectorAll(".mka-gl .mka-row")].filter((r) => r.querySelector(".pw.lo")).pop().querySelector("[data-ag]").click())); await sleep(3500); /* the ticket is fetched while the opponent is on screen */
  info.opp = await P.evaluate(() => arenaOpponent && { botId: arenaOpponent.botId, name: arenaOpponent.name });
  const attack = () => P.evaluate(() => new Promise((res) => { var t0 = performance.now(); document.getElementById("arenaAttackBtn").click(); (function w() { if (arenaBattleRunning) return res(Math.round(performance.now() - t0)); if (performance.now() - t0 > 15000) return res(-1); setTimeout(w, 15); })(); }));
  const done = async () => { for (let i = 0; i < 400; i++) { if (await P.evaluate(() => !arenaBattleRunning && !document.getElementById("arenaAttackBtn").disabled && !!document.getElementById("arenaResult").textContent)) return; await sleep(50); } };
  info.fights = [];
  for (let r = 0; r < ROUNDS; r++) {
    if (r) { await P.evaluate(() => { arenaToList(); [...document.querySelectorAll(".mka-gl .mka-row")].filter((r) => r.querySelector(".pw.lo")).pop().querySelector("[data-ag]").click(); }); await sleep(2500); } /* v2098: one fight per opponent - the next one from the Challenge List */
    const t0 = Date.now(), d = await attack(); await done(); const fightMs = Date.now() - t0 - d;
    const res = await P.evaluate(() => ({ result: document.getElementById("arenaResult").textContent, srv: !!(arenaLastFight && arenaLastFight.srv), note: document.getElementById("arenaLog").textContent || "" }));
    info.fights.push({ attackToFightMs: d, fightMs, result: res.result, serverSeed: res.srv, note: res.note });
    if (r === 0) await P.screenshot({ path: path.join(OUT, "rematch_first.png") });
    await sleep(GAP); info.fights[r].noteAfter = await P.evaluate(() => document.getElementById("arenaLog").textContent || ""); /* Harley presses Attack again straight away */
  }
  await sleep(8000); await P.evaluate(() => { try { window.__fbNotify && window.__fbNotify(); } catch (e) {} });
  const d = Math.floor(Date.now() / 86400000), lb = store["envs/test/arenalb/d" + d + "/p/" + uid] || null;
  info.wins = info.fights.filter((f) => /Victory/.test(f.result)).length; info.counted = lb ? lb.n : 0; info.lastLog = await P.evaluate(() => document.getElementById("arenaLog").textContent);
  const c0 = calls.length ? calls[0].t0 : 0; info.calls = calls.map((c) => c.name + " +" + (c.t0 - c0) + "ms " + c.ms + "ms " + c.res);
  await P.screenshot({ path: path.join(OUT, "rematch_end.png") });
  console.log(JSON.stringify(info, null, 1)); console.log("ERRORS", errs.length, errs.slice(0, 8));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
