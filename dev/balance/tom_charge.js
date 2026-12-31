/* 31 Dec 2026 (Harley: "blocked hits charge him with power and the next basic atk releases that stored energy"): the same 4 random teammates + Tom (as he is / with one idea on) or another hero, against the same random
   opponents, both sides, Lv80, 5 stars, skills Lv5, no weapons or cards. Page-only patches, nothing in the game changes.  node dev/balance/tom_charge.js [--per 24] [--opp 40] [--level 80] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const PER = +arg("per", 12), SEEDS = +arg("seeds", 1), LEVELS = arg("levels", "40,80").split(",").map(Number);
(async () => {
  const { chromium } = require(process.env.PW_PATH || "/opt/npm-tools/node_modules/playwright");
  const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
  const GAME = fs.readFileSync(process.env.GAMEFILE || path.join(ROOT, "test/index.html"), "utf8").replace("e.blocks = (e.blocks || 0) + 1; if (TOM_KNOCK_BY[id]", "e.blocks = (e.blocks || 0) + 1; tomChg(e, dmg); if (!window.__NK && TOM_KNOCK_BY[id]").replace("    if (dodgePort(best)) return false; /* v992: Shadow Step */", "    if (best.id === 'tom' && window.__AB > 0 && dodgeRoll(best.abE || (best.abE = {}), window.__AB)) { tomChg(best, dmg); return false; }\n    if (dodgePort(best)) return false;")
    .replace("if (meleeHit(pHH, aHH, aiStats, id, dmg)) playerDmg", "dmg = tomRel(pHH, id, dmg); if (meleeHit(pHH, aHH, aiStats, id, dmg)) playerDmg").replace("if (meleeHit(aHH, pHH, playerStats, id, dmg)) aiDmg", "dmg = tomRel(aHH, id, dmg); if (meleeHit(aHH, pHH, playerStats, id, dmg)) aiDmg")
    .replace("playerCd[a.key] -= (isStunned(pHH", "playerCd[a.key] -= tomCd(pHH, a.key); playerCd[a.key] -= (isStunned(pHH").replace("aiCd[a.key] -= (isStunned(aHH", "aiCd[a.key] -= tomCd(aHH, a.key); aiCd[a.key] -= (isStunned(aHH")
    .replace("var av = a.value * ", "var av = a.value * tomSk(pHH, a.key) * ").replace("var avA = a.value * ", "var avA = a.value * tomSk(aHH, a.key) * ")
    .replace("function dodgeRoll(ent, p) {", "function tomCd(hh, k) { var C = window.__CH; if (k !== 'tom' || !C || !C.cd) return 0; var e = hh.by.tom, n = (e.chN || 0) - (e.chC || 0); if (n <= 0) return 0; e.chC = e.chN; return n * C.cd / (window.__CDU || 1); }\nfunction tomSk(hh, k) { var C = window.__CH; if (k !== 'tom' || !C || C.sk == null) return 1; var e = hh.by.tom, n = e.chN || 0; e.chN = 0; e.chC = 0; window.__ST.r++; window.__ST.x += n * C.sk; return 1 + n * C.sk; }\nfunction tomChg(e, d) { var C = window.__CH; if (e.id !== 'tom' || !C) return; e.chN = Math.min(C.max, (e.chN || 0) + 1); e.chD = (e.chN < C.max || (e.chD || 0) === 0 ? (e.chD || 0) : (e.chD || 0)) + d; window.__ST.b++; }\nfunction tomRel(hh, id, dmg) { var C = window.__CH; if (id !== 'tom' || !C || C.sk != null) return dmg; var e = hh.by.tom; window.__ST.a++; if (!e || !e.chN) return dmg; var x = C.per ? dmg * C.per * e.chN : e.chD * C.ret; e.chN = 0; e.chD = 0; window.__ST.r++; window.__ST.x += x / dmg; return dmg + x; }\nfunction dodgeRoll(ent, p) {"), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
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
  const PERT = +arg("per", 24), OPP = +arg("opp", 40), LV = +arg("level", 80);
  const res = await P.evaluate(async ({ PERT, OPP, LV }) => {
    const ALL = Object.keys(HERO_DEFS).filter((k) => !HERO_DEFS[k].comingSoon), T = HERO_DEFS.tom, S = T.conquestSkills, S0 = JSON.stringify(S);
    let rs = 4242; const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; }, pick = (arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
    const NO = ["tom", "hanzo", "kessa", "ironlily", "baelgor"], mates = Array.from({ length: PERT }, () => pick(ALL.filter((k) => NO.indexOf(k) < 0 && k !== "torvald" && k !== "gareth" && k !== "halo7"), 4)), opps = Array.from({ length: OPP }, (_, i) => pick(ALL.filter((k) => k !== "tom" && (i % 5 === 0 || k !== "hanzo")), 5));
    const lvl = LV, arms = lvl >= 80 ? 25 : 10, sk = lvl >= 80 ? 5 : 3, hs = {}; ALL.forEach((k) => { hs[k] = { owned: true, level: lvl, stars: arms, skillLevels: { conquest: [sk, sk, sk], expedition: [sk, sk, sk] } }; });
      const mk = (roster, isP) => { const st = arenaSideStats(roster, hs, 20, arenaBaseHpPlayer, false, null, null, undefined, ZERO_BONUS); (st.heroHp || []).forEach((e) => { const ix = roster.indexOf(e.id); if (ix >= 0) e.runL = arenaRunDist(400, 240, ix, isP); }); return st; };
    const rr = (x) => { S[1].rangedRedByLevel = [0, 0, 0, 0, x]; };
    window.__ST = { a: 0, b: 0, r: 0, x: 0 }; const A = (g, ab, ch, nk) => () => { S[1].flat = g; window.__AB = ab; window.__CH = ch; window.__NK = nk; window.__ST = { a: 0, b: 0, r: 0, x: 0 }; }, per = (p, m) => ({ per: p, max: m || 5 }), ret = (r) => ({ ret: r, max: 99 });
    const SKC = (x, cd) => ({ sk: x, cd: cd || 0, max: 99 });
    const V = [["As he is", "tom", A(.5, 0, null)], ["Blocks 75% + 1 in 3 arrows, no charge", "tom", A(.75, 1/3, null, 1)], ["NEXT ATTACK +50% a block", "tom", A(.75, 1/3, per(.5), 1)], ["NEXT ATTACK +100% a block", "tom", A(.75, 1/3, per(1), 1)],
      ["SKILL +30% damage a block", "tom", A(.75, 1/3, SKC(.3), 1)], ["SKILL +100% damage a block", "tom", A(.75, 1/3, SKC(1), 1)], ["SKILL 1s sooner a block", "tom", A(.75, 1/3, SKC(0, 1), 1)], ["SKILL 2s sooner a block", "tom", A(.75, 1/3, SKC(0, 2), 1)], ["SKILL 2s sooner + 30% damage", "tom", A(.75, 1/3, SKC(.3, 2), 1)], ["SKILL 2s sooner, skill damage x2", "tom", () => { A(.75, 1/3, SKC(0, 2), 1)(); S[0].pctByLevel[4] = 1.8; }], ["SKILL 2s sooner, skill damage x4", "tom", () => { A(.75, 1/3, SKC(0, 2), 1)(); S[0].pctByLevel[4] = 3.6; }]], hp0 = T.hpMult || 1;
    const out = [];
    for (const [name, key, f] of V) { const b0 = JSON.parse(S0); Object.keys(S[1]).forEach((k) => { if (!(k in b0[1])) delete S[1][k]; }); S[0].cooldown = b0[0].cooldown; S[0].pctByLevel = b0[0].pctByLevel; S[1].flat = b0[1].flat; window.__RIDERS = false; T.hpMult = hp0; f();
      let w = 0, n = 0; for (let i = 0; i < mates.length; i++) { const ro = mates[i].slice(); ro.splice(i % 5, 0, key); for (let j = 0; j < opps.length; j++) for (const side of [0, 1]) { const seed = "I" + i + "|" + j + "|" + side, r = arenaMakeSim(mk(side ? opps[j] : ro, true), mk(side ? ro : opps[j], false), { rng: worldPvpSeededRng(seed), critSeed: seed }).runToEnd(); n++; w += r === (side ? "ai" : "player") ? 1 : r === "player" || r === "ai" ? 0 : 0.5; } await new Promise((q) => setTimeout(q, 0)); }
      const st = window.__ST; out.push([name + (st.b ? "   | swings " + (st.a / n).toFixed(1) + " blocks " + (st.b / n).toFixed(1) + " charged " + (st.r / n).toFixed(1) + " avg bonus x" + (st.x / Math.max(1, st.r)).toFixed(2) : ""), +(w / n * 100).toFixed(1), n]); }
    return out; }, { PERT, OPP, LV });
  res.forEach((r) => console.log(String(r[1]).padStart(5) + "%  " + r[0] + "  (" + r[2] + ")")); await b.close();
})();
