/* Pictures of the Arena Victory / Defeat screen mockup over a real fight: /tmp/r_win.png, /tmp/r_lose.png. Headless (NOT a phone).
   node dev/tests/arena_result_mock.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright"), G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store), C = require(path.join(ROOT, "functions/core.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], out = {}, reps = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  let net = "ok", calls = []; const cut = JSON.stringify({ error: { code: "unavailable", message: "network" } }); await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(150); const F = /"fight":/.test(d); if (F) calls.push(net); if (net === "down") return cut; const r = await call(fn, d, a); if (F && net === "lost") return cut; if (fn === "arenaScore") reps.push(r && (r.error ? r.error : r.data || r)); return r; });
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
  await P.addScriptTag({ content: fs.readFileSync(path.join(ROOT, "dev/ui/arena_result_mock.js"), "utf8") }); await opp(); await sleep(1500); await P.evaluate(() => document.getElementById("arenaAttackBtn").click()); await sleep(800); await wait(() => !arenaBattleRunning && !ARS.busy, 500); await sleep(800);
  await P.evaluate(() => { const av = getAvatar(), me = av ? '<img src="' + av + '">' : '<img src="' + evFace("gareth") + '">'; window.__D = { win: true, r0: 138, r1: 110, me: { av: me, n: "[STWD] Harley", p: 1320, d: 10 }, op: { av: '<img src="' + evFace("lyra") + '">', n: "[EMBR] NightShark", p: 1317, d: -5 }, items: [["shards_gareth", 2]] }; arenaResultMock(__D); }); await sleep(900); await P.screenshot({ path: "/tmp/r_win.png" });
  await P.evaluate(() => { __D.win = false; __D.r0 = __D.r1 = 138; __D.me.p = 1310; __D.me.d = 0; __D.op.p = 1322; __D.op.d = 0; arenaResultMock(__D); }); await sleep(700); await P.screenshot({ path: "/tmp/r_lose.png" });
  out.errors = errs.slice(0, 5); console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
