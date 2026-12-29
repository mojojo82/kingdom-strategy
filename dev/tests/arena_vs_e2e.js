/* v2125 the VS intro: plays on the tap, holds while a slow server works, goes away when there is no connection, is skipped when its art is not loaded.
   Headless (NOT a phone). node dev/tests/arena_vs_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright"), G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store), C = require(path.join(ROOT, "functions/core.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], out = {}, reps = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  let lag = 0, net = "ok", calls = []; const cut = JSON.stringify({ error: { code: "unavailable", message: "network" } }); await ctx.exposeFunction("__fbcall", async (fn, d, a) => { const F = /"fight":/.test(d); await sleep(F && lag ? lag : 150); if (F) calls.push(net); if (net === "down") return cut; const r = await call(fn, d, a); if (F && net === "lost") return cut; if (fn === "arenaScore") reps.push(r && (r.error ? r.error : r.data || r)); return r; });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "tries" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp"); await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Tries"); await P.click("#ksGo"); await P.waitForTimeout(7000);
  out.build = await P.evaluate(() => KS_BUILD); const uid = await P.evaluate(() => PLAYER_ID), fight = () => store[R + "players/" + uid + "/wallet/fight"] || {};
  const setup = () => P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); var st = game.state; ["gareth", "roran", "kessa", "lyra", "sera"].forEach((k) => { var h = st.heroes[k] = st.heroes[k] || {}; h.owned = true; h.level = 80; h.stars = 5; }); st.conquestRoster = ["gareth", "roran", "kessa", "lyra", "sera"]; persist(); try { cloudSyncNow(true); } catch (e) {} setScreen("more", "arena"); arenaView = "leaderboard"; renderArena(); });
  const opp = async () => { await P.evaluate(() => { arenaToList(); }); for (let i = 0; i < 60 && !await P.evaluate(() => !!document.querySelector(".mka-gl [data-ag]") && !ASN.listBusy); i++) await sleep(150);
    await P.evaluate(() => { const L = (ASN.list || []).slice().sort((a, b) => a.pw - b.pw); [...document.querySelectorAll("[data-ag]")].find((b) => b.dataset.ag === L[0].o).click(); }); for (let i = 0; i < 60 && !await P.evaluate(() => arenaView === "battle"); i++) await sleep(150); }; /* v2100: the weakest of my five */
  const attack = async () => { const w0 = await P.evaluate(() => { var r = game.state.arena.record, n = r.wins + r.losses + r.draws; document.getElementById("arenaAttackBtn").click(); return n; });
    for (let i = 0; i < 1500; i++) { await sleep(50); const s = await P.evaluate(() => { var r = game.state.arena.record; return { n: r.wins + r.losses + r.draws, run: arenaBattleRunning }; }); if (s.n > w0 && !s.run) return true; if (i > 200 && !s.run && s.n === w0) return false; } return "timeout"; };
  const Ref = require(path.join(ROOT, "functions/referee.js")); await setup(); await sleep(1500);
  const names = ["Ragna", "Olivia", "NightShark", "Yuki07", "lena_94", "JustWolf", "mateo.27", "silentwolf42", "Chill_Fox", "anaxo"], tags = ["STWD", "EMBR", "TIDE"];
  const list = Array.from({ length: 60 }, (_, i) => { const n = names[i % 10] + (i > 9 ? Math.floor(i / 10) : ""), t = tags[i % 3], sv = Ref.botSave(R, i % 4, { name: n, aid: null, tag: t, now: Date.now() }), o = "bot_t_" + i; store[R + "players/" + o + "/save/main"] = sv; return { o, n, t, tier: i % 4, p: Ref.botPower(R, sv), a: sv.arenaPts, tile: "1," + i }; });
  store[R + "bots/config"] = { on: true, startAt: Date.now(), applied: 0 }; store[R + "bots/index"] = { list }; if (store[R + "arenalb/meta"]) store[R + "arenalb/meta"].bw = null;
  const w = C.arenaKeys(Date.now()).w, sp = R + "arenalb/s" + w + "/p/", mine = () => store[sp + uid] || {}, view = () => P.evaluate(() => arenaView), wait = async (f, n = 80) => { for (let i = 0; i < n; i++) { if (await P.evaluate(f)) return true; await sleep(150); } return false; };
  await opp(); await sleep(2500);
  const log = () => P.evaluate(() => { window.__L = []; const t0 = performance.now(); window.__iv && clearInterval(__iv); window.__iv = setInterval(() => { const x = [AVS.t0 ? (AVS.cut ? "cut" : "hold") : "-", arenaBattleRunning ? "fight" : ARS.busy ? "wait" : "idle", (document.getElementById("arenaTimerSub") || { style: {} }).style.visibility === "hidden" ? "hidden" : "shown"].join(" "), l = __L[__L.length - 1]; if (!l || l[1] !== x) __L.push([Math.round(performance.now() - t0), x]); }, 10); });
  const go = async (ms) => { await log(); await P.evaluate(() => { document.getElementById("arenaAttackBtn").click(); }); await sleep(ms); return P.evaluate(() => __L); };
  out.normal = await go(4000); await wait(() => !arenaBattleRunning && !ARS.busy, 600); await P.evaluate(() => { arenaResultHide(); });
  await opp(); await sleep(2500); lag = 3000; out.slow = await go(5500); lag = 0; await wait(() => !arenaBattleRunning && !ARS.busy, 600); await P.evaluate(() => { arenaResultHide(); });
  await opp(); await sleep(2500); net = "down"; out.offline = await go(12000); net = "ok"; out.offlineBtn = await P.evaluate(() => { const b = document.getElementById("arenaAttackBtn"); return b && !b.disabled && getComputedStyle(b).visibility; }); await P.evaluate(() => { document.querySelectorAll(".ks-tell,#ksTell").forEach((e) => e.remove()); });
  await opp(); await sleep(2500); await P.evaluate(() => { AVS.im.v = new Image(); }); out.noArt = await go(3000);
  const f = (L, x) => (L.find((e) => e[1].includes(x)) || [1e9])[0]; out.fightAt = [f(out.normal, "fight"), f(out.slow, "fight"), f(out.noArt, "fight")];
  out.ok = f(out.normal, "hold") < 150 && out.fightAt[0] >= 1180 && out.fightAt[0] < 2600 && out.fightAt[1] > 3100 && out.fightAt[1] < 4200 && f(out.offline, "fight") === 1e9 && out.offline[out.offline.length - 1][1] === "- idle shown" && out.offlineBtn === "visible" && out.noArt.every((e) => e[1][0] === "-") && out.fightAt[2] < 1500 && !errs.length;
  out.errors = errs.slice(0, 5); console.log(JSON.stringify(out, null, 1)); console.log(out.ok ? "PASS" : "FAIL"); await b.close(); process.exit(out.ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
