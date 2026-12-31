/* v2184: Baelgor's new Fear as built in the game (Lv 1-3 one hero, Lv 4-5 everybody, Lv 5 cancels the grabbed leap): who is stunned for how long, whether the leap still lands, and the win
   rates per level (Lv80, no weapons / cards).  node dev/balance/baelgor_fear_v2184.js */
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
  const PERT = +arg("per", 16), OPP = +arg("opp", 20);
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
    /* every set of 4 teammates, the same on both sides: X + 4 vs Hanzo + 4 */
    const sets = []; for (let a = 0; a < pool.length; a++) for (let b = a + 1; b < pool.length; b++) for (let c = b + 1; c < pool.length; c++) for (let d = c + 1; d < pool.length; d++) sets.push([pool[a], pool[b], pool[c], pool[d]]);
    let hs = heroes(5, 5, 80); const S = pick(sets, 400), rows = {}, one = (A, B, sd, seed) => { const sim = arenaMakeSim(mk(sd ? B : A, true, hs), mk(sd ? A : B, false, hs), Object.assign({ rng: worldPvpSeededRng(seed), critSeed: seed }, window.__KIT ? { weapons: __KIT.specs, aiWeapons: __KIT.specs, salvoP: __KIT.salvo, salvoA: __KIT.salvo, shieldPct: __KIT.shieldPct, aiShieldPct: __KIT.shieldPct } : {})), w = sim.runToEnd(); return w === (sd ? "ai" : "player") ? 1 : w === "player" || w === "ai" ? 0 : 0.5; };
    /* 1. rules: one fight, the ticks after Fear lands */
    const watch = (lvl, foes, n) => { const A = mk(["baelgor"], true, heroes(lvl, 5, 80)), B = mk(foes, false, heroes(lvl, 5, 80)); (A.heroHp || []).forEach((e) => { e.max = e.hp = 1e9; }); (B.heroHp || []).forEach((e) => { e.max *= 1e6; e.hp = e.max; }); A.maxHp = B.maxHp = 1e12; const sim = arenaMakeSim(A, B, { rng: worldPvpSeededRng("w"), critSeed: "w" }), o = { st: {}, ev: [], d: {} }; let r, t = 0, fear = 0;
      do { r = sim.step(); t++; (r.info.casts || []).forEach((c) => { if (/gaze|uncast|land|lost/.test(c)) o.ev.push((t * dt).toFixed(2) + " " + c); if (/gaze/.test(c)) fear = fear || t; }); if (fear) r.info.aiHeroes.forEach((e) => { if (e.st > 0) o.st[e.id] = Math.max(o.st[e.id] || 0, +e.st.toFixed(2)); }); } while (t < (n || 24) && !r.done); return o; };
    rows.watch = { lv1: watch(1, ["gareth", "kessa", "hanzo"]), lv3: watch(3, ["gareth", "kessa", "lyra"]), lv4: watch(4, ["gareth", "kessa", "hanzo"]), lv5: watch(5, ["gareth", "kessa", "hanzo"]), lv5none: watch(5, ["gareth", "kessa", "lyra"]), lv5caelum: watch(5, ["gareth", "caelum"]), lv4caelum: watch(4, ["gareth", "caelum"]), lv5tom: watch(5, ["gareth", "tom"]), lv4tom: watch(4, ["gareth", "tom"]) };
    /* 2. win rates */
    const seat = async (opps) => { let w = 0, n = 0; for (let q = 0; q < mates.length; q++) { const m = mates[q].slice(); m.splice(q % 5, 0, "baelgor"); for (let o = 0; o < opps.length; o++) for (const sd of [0, 1]) { w += one(m, opps[o], sd, "S" + q + "|" + o + "|" + sd); n++; } await new Promise((r) => setTimeout(r, 0)); } return +(100 * w / n).toFixed(1); };
    const mir = async () => { let w = 0, n = 0; for (let q = 0; q < S.length; q++) { const m = S[q]; for (let z = 0; z < 4; z++) { const p = z % 2 ? 0 : 4, A = m.slice(), B = m.slice(); A.splice(p, 0, "baelgor"); B.splice(p, 0, "hanzo"); w += one(A, B, z >> 1, "M" + q + "|" + z); n++; } if (q % 20 === 0) await new Promise((r) => setTimeout(r, 0)); } return +(100 * w / n).toFixed(1); };
    for (const l of [1, 2, 3, 4, 5]) { hs = heroes(l, 5, 80); rows["Lv" + l] = { others: await seat(oth), hanzoTeams: await seat(han), sameTeamVsHanzo: await mir() }; }
    /* 3. the same with ship weapons on both sides (Lv 40) */
    for (const [nm, ws] of [["missile+laser+railgun", ["missile_barrage", "laser_beam", "railgun"]], ["missile+laser+flak", ["missile_barrage", "laser_beam", "flak_burst"]]]) { window.__KIT = botWeaponsToSim(Object.fromEntries(ws.map((w) => [w, 40])), 1); for (const l of [3, 5]) { hs = heroes(l, 5, 80); rows["Lv" + l + " " + nm] = { others: await seat(oth), hanzoTeams: await seat(han), sameTeamVsHanzo: await mir() }; } } window.__KIT = null;
    return rows; }, { PERT, OPP, TRACE: !!process.env.TRACE }); if (process.env.TRACE) { console.log(res.join("\n\n")); await b.close(); return; }
  Object.keys(res).forEach((k) => console.log(k, JSON.stringify(res[k]))); fs.writeFileSync(path.join(ROOT, "dev/balance/results/baelgor_fear_v2184.json"), JSON.stringify(res, null, 1)); await b.close();
})();
