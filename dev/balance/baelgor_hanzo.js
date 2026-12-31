/* 31 Dec 2026 (Harley: "His skill at max level is supposed to catch hanzo before he fires his own skill. Test and report"): what Baelgor's Fear really does to Hanzo's leap, per
   Fear level, in the real Arena sim (Lv80, 5 stars, no weapons / cards), the same random teams for every row, both sides. Nothing in the game changes.
   node dev/balance/baelgor_hanzo.js [--per 16] [--opp 24] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const PER = +arg("per", 12), SEEDS = +arg("seeds", 1), LEVELS = arg("levels", "40,80").split(",").map(Number);
(async () => {
  const { chromium } = require(process.env.PW_PATH || "/opt/npm-tools/node_modules/playwright");
  const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
  let GAME = fs.readFileSync(process.env.GAMEFILE || path.join(ROOT, "test/index.html"), "utf8"), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
  /* test-only hooks (this page, not the game): the Storm / Fear say what happened; __V = what-if switches */
  const sub = (a, b2) => { if (GAME.split(a).length !== 2) throw new Error("hook not found: " + a.slice(0, 60)); GAME = GAME.replace(a, () => b2); };
  sub("var mine = q.sd === 'P' ? pHH : aHH; if (isKo(mine, q.key)) return;\n      var dS =", "var mine = q.sd === 'P' ? pHH : aHH; castEv.push((q.sd === 'P' ? 'p_' : 'a_') + q.key + (isKo(mine, q.key) ? ':lost:' : ':land:')); if (isKo(mine, q.key)) return;\n      var dS =");
  sub("if (!opp || isKo(mine, q.key)) { castEv.push((q.sd === 'P' ? 'p_' : 'a_') + q.key + ':gaze:');", "if (!opp || isKo(mine, q.key)) { castEv.push((q.sd === 'P' ? 'p_' : 'a_') + q.key + ':gaze:!ko');");
  sub("      castEv.push((q.sd === 'P' ? 'p_' : 'a_') + q.key + ':gaze:' + (best ? best.id : ''));", "      if (best && window.__V && __V.cancel) stormQ = stormQ.filter(function (s0) { return !(s0.sd === oSdG && s0.key === best.id); });\n      castEv.push((q.sd === 'P' ? 'p_' : 'a_') + q.key + ':gaze:' + (best ? best.id : ''));");
  /* __V.wait: Fear stays loaded while the enemy Hanzo stands and isn't about to leap (his timer runs out this tick) or just leaping */
  [["player", "P", "aHH", "ai", "A"], ["ai", "A", "pHH", "player", "P"]].forEach((x) => sub("if (" + x[0] + "Cd[a.key] <= 0) {\n        if (a.requiresClose", "if (" + x[0] + "Cd[a.key] <= 0) {\n        if (a.gaze && window.__V && __V.wait && " + x[2] + " && " + x[2] + ".by.hanzo && !" + x[2] + ".by.hanzo.ko && !" + x[2] + ".by.hanzo.dead && !(" + x[3] + "Cd.hanzo <= dtS && !animating('" + x[4] + "', 'hanzo') && !isStunned(" + x[2] + ", 'hanzo')) && !stormQ.some(function (z) { return z.sd === '" + x[4] + "' && z.key === 'hanzo' && z.at - tick >= 5; })) { " + x[0] + "Cd[a.key] = 0; return; }\n        if (a.requiresClose"));
  const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
  const b = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(GAME));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => process.stderr.write("PAGEERR " + e.message + "\n"));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "tomid" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Sim"); await P.click("#ksGo"); await P.waitForTimeout(5000);
  await P.evaluate(() => setScreen("city"));
  const PERT = +arg("per", 16), OPP = +arg("opp", 24);
  const res = await P.evaluate(async ({ PERT, OPP, TRACE }) => {
    window.__V = {}; window.__TRACE = TRACE;
    const ALL = Object.keys(HERO_DEFS).filter((k) => !HERO_DEFS[k].comingSoon), F = HERO_DEFS.baelgor.conquestSkills[0], F0 = JSON.stringify(F), dt = ARENA_TICK_MS / 1000, out = {};
    let rs = 4242; const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; }, pick = (arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
    const pool = ALL.filter((k) => ["hanzo", "baelgor"].indexOf(k) < 0), mates = Array.from({ length: PERT }, () => pick(pool, 4)), oth = Array.from({ length: OPP }, () => pick(pool, 5)), han = oth.map((t, i) => { const a = t.slice(0, 4); a.splice(i % 5, 0, "hanzo"); return a; });
    const heroes = (bs, hsk, lv, blv) => { const hs = {}; ALL.forEach((k) => { const s = k === "baelgor" ? bs : k === "hanzo" ? hsk : 5, L = k === "baelgor" && blv ? blv : lv; hs[k] = { owned: true, level: L, stars: L >= 80 ? 25 : L >= 60 ? 18 : 10, skillLevels: { conquest: [s, s, s], expedition: [s, s, s] } }; }); return hs; };
    const mk = (ro, isP, hs) => { const st = arenaSideStats(ro, hs, 20, arenaBaseHpPlayer, false, null, null, undefined, ZERO_BONUS); (st.heroHp || []).forEach((e) => { const ix = ro.indexOf(e.id); if (ix >= 0) e.runL = arenaRunDist(400, 240, ix, isP); }); return st; };
    const run = async (key, opps, hs, mts) => { const S = { n: 0, w: 0, sec: 0, fear: 0, hanzo: 0, other: 0, none: 0, ko: 0, open: 0, openAny: 0, casts: 0, land: 0, lost: 0, first: 0, firstN: 0, dtF: {}, oth: {}, bKo: 0, k1: 0, k1n: 0, up: 0, tk: 0, wC: 0, wN: 0 }; mts = mts || mates;
      for (let i = 0; i < mts.length; i++) { const ro = mts[i].slice(); if (key) ro.splice(i % (mts[i].length + 1), 0, key);
        for (let j = 0; j < opps.length; j++) for (const sd of [0, 1]) { const seed = "B" + i + "|" + j + "|" + sd, sim = arenaMakeSim(mk(sd ? opps[j] : ro, true, hs), mk(sd ? ro : opps[j], false, hs), { rng: worldPvpSeededRng(seed), critSeed: seed }), me = sd ? "a_" : "p_", op = sd ? "p_" : "a_"; let r, t = 0, nF = 0, fl = 0, oc = 0, kd = 0;
          do { r = sim.step(); t++; { const bh = ((sd ? r.info.aiHeroes : r.info.playerHeroes) || []).find((e) => e.id === (key || 'baelgor')); if (bh) { S.tk++; if (!bh.ko) S.up++; else if (!kd) { kd = 1; S.k1 += t * dt; S.k1n++; } } } (r.info.casts || []).forEach((c) => { if (c === op + "hanzo") S.casts++; else if (c === op + "hanzo:land:") { S.land++; if (!fl) { fl = 1; S.first += t * dt; S.firstN++; } } else if (c === op + "hanzo:lost:") S.lost++;
            else if (c.indexOf(me + "baelgor:gaze:") === 0) { const w = c.slice(me.length + 13); nF++; S.fear++; if (w === "hanzo") S.hanzo++; else if (w === "!ko") S.ko++; else if (w) { S.other++; S.oth[w] = (S.oth[w] || 0) + 1; } else S.none++; if (nF === 1) { S.openAny++; if (w === "hanzo") { S.open++; oc = 1; } if (w === "!ko") S.bKo++; S.dtF[(t * dt).toFixed(2)] = (S.dtF[(t * dt).toFixed(2)] || 0) + 1; } } }); } while (!r.done && t < 4000);
          S.n++; S.sec += t * dt; const win = sim.winner || r.winner; const v = win === (sd ? "ai" : "player") ? 1 : win === "player" || win === "ai" ? 0 : 0.5; S.w += v; if (oc) { S.wC += v; S.wN++; } } await new Promise((q) => setTimeout(q, 0)); }
      const f = (x) => +x.toFixed(2); return { fights: S.n, win: f(100 * S.w / S.n), sec: f(S.sec / S.n), fearPerFight: f(S.fear / S.n), openCaught: S.openAny ? f(100 * S.open / S.n) : null, openKo: f(100 * S.bKo / S.n), winWhenCaught: S.wN ? f(100 * S.wC / S.wN) : null, firstKo: S.k1n ? f(S.k1 / S.k1n) : null, standing: S.tk ? f(100 * S.up / S.tk) : null, others: S.oth, fearHit: { hanzo: S.hanzo, otherJumper: S.other, nobody: S.none, baelgorKo: S.ko }, hanzoCasts: f(S.casts / S.n), stormsLanded: f(S.land / S.n), stormsLost: f(S.lost / S.n), firstStorm: S.firstN ? f(S.first / S.firstN) : null, firstFearAt: S.dtF }; };
    const put = async (n, ...a) => { out[n] = await run(...a); };
    if (window.__TRACE) { const L = []; const hs = heroes(5, 5, 80); for (const [nm, V, cd] of [["as built", {}, 0], ["waits+cancel+5s", { wait: 1, cancel: 1 }, 5]]) { __V = V; if (cd) F.cdByLevel = [12, 12, 12, 12, cd]; else delete F.cdByLevel; for (const c of [[["baelgor"], ["hanzo"]], ...[0, 1, 2, 3, 4, 5].map((i) => [["baelgor"].concat(mates[i]), han[i]])]) { const sim = arenaMakeSim(mk(c[0], true, hs), mk(c[1], false, hs), { rng: worldPvpSeededRng("q"), critSeed: "q" }); let r, t = 0, o = [], ko = {}; do { r = sim.step(); t++; (r.info.casts || []).forEach((x) => { if (/hanzo|baelgor/.test(x)) o.push((t * dt).toFixed(1) + " " + x); }); [["p", r.info.playerHeroes], ["a", r.info.aiHeroes]].forEach(([q, l]) => (l || []).forEach((e) => { if (e.id === "hanzo" || e.id === "baelgor") { if (e.ko !== !!ko[e.id]) o.push((t * dt).toFixed(1) + " " + e.id + (e.ko ? " KO" : " back")); ko[e.id] = e.ko; } })); } while (!r.done); L.push(nm + " " + c.map((x) => x.join("+")).join(" vs ") + " | " + o.join(", ")); } } return L; }
    /* 1. Fear by skill level, against Hanzo teams and against teams without him */
    for (const s of [1, 2, 3, 4, 5]) { await put("vsHanzo Fear Lv" + s, "baelgor", han, heroes(s, 5, 80)); await put("vsOthers Fear Lv" + s, "baelgor", oth, heroes(s, 5, 80)); }
    /* 2. the same seat with other heroes */
    for (const k of ["aurek", "gareth", "tom", "ironlily", "kessa", "halo7"]) { const mt = mates.map((m) => m.map((x) => x === k ? pool.filter((q) => m.indexOf(q) < 0 && q !== k)[0] : x)); await put("vsHanzo seat " + k, k, han, heroes(5, 5, 80), mt); await put("vsOthers seat " + k, k, oth, heroes(5, 5, 80), mt); await put("vsHanzo seat baelgor (mates of " + k + ")", "baelgor", han, heroes(5, 5, 80), mt); }
    /* 3. duels + uneven levels */
    for (const s of [1, 5]) await put("duel Fear Lv" + s + " vs Hanzo", "baelgor", Array(20).fill(["hanzo"]), heroes(s, 5, 80), [[]]);
    for (const hsk of [1, 4]) await put("vsHanzo skill Lv" + hsk + " (Fear 5)", "baelgor", han, heroes(5, hsk, 80));
    await put("vsHanzo all Lv60", "baelgor", han, heroes(5, 5, 60)); await put("vsHanzo Baelgor Lv60 rest 80", "baelgor", han, heroes(5, 5, 80, 60));
    /* 4. what-ifs, on this page only */
    const what = async (n, f) => { f(); await put("vsHanzo IF " + n, "baelgor", han, heroes(5, 5, 80)); await put("vsOthers IF " + n, "baelgor", oth, heroes(5, 5, 80)); Object.assign(F, JSON.parse(F0)); delete F.cdByLevel; window.__V = {}; };
    await what("grab cancels the Storm", () => { __V.cancel = 1; });
    await what("cooldown 7s", () => { F.cdByLevel = [12, 12, 12, 12, 7]; });
    await what("cooldown 5s", () => { F.cdByLevel = [12, 12, 12, 12, 5]; });
    await what("cancel + cooldown 7s", () => { __V.cancel = 1; F.cdByLevel = [12, 12, 12, 12, 7]; });
    await what("cancel + cooldown 5s", () => { __V.cancel = 1; F.cdByLevel = [12, 12, 12, 12, 5]; });
    await what("Fear always misses (lands after the Storm)", () => { F.gaze.at = 2.9; });
    await what("cancel + 8s hold", () => { __V.cancel = 1; F.gaze.sec = 8; });
    await what("waits for his leap", () => { __V.wait = 1; });
    await what("waits + cancel", () => { __V.wait = 1; __V.cancel = 1; });
    await what("waits + cancel + cooldown 7s", () => { __V.wait = 1; __V.cancel = 1; F.cdByLevel = [12, 12, 12, 12, 7]; });
    await what("waits + cancel + cooldown 5s", () => { __V.wait = 1; __V.cancel = 1; F.cdByLevel = [12, 12, 12, 12, 5]; });
    __V.wait = 1; __V.cancel = 1; F.cdByLevel = [12, 12, 12, 12, 5]; await put("duel IF waits + cancel + 5s", "baelgor", Array(20).fill(["hanzo"]), heroes(5, 5, 80), [[]]);
    return out; }, { PERT, OPP, TRACE: !!process.env.TRACE }); if (process.env.TRACE) { console.log(res.join("\n\n")); await b.close(); return; }
  Object.keys(res).forEach((k) => console.log(k.padEnd(48), JSON.stringify(res[k]))); fs.writeFileSync(path.join(ROOT, "dev/balance/results/baelgor_hanzo.json"), JSON.stringify(res, null, 1)); await b.close();
})();
