/* 31 Dec 2026 (Harley: "ideas to make tom stronger when hes maxed out"): the same 4 random teammates + Tom (as he is / with one idea on) or another hero, against the same random
   opponents, both sides, Lv80, 5 stars, skills Lv5, no weapons or cards. Page-only patches, nothing in the game changes.  node dev/balance/tom_ideas.js [--per 24] [--opp 40] [--level 80] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const PER = +arg("per", 12), SEEDS = +arg("seeds", 1), LEVELS = arg("levels", "40,80").split(",").map(Number);
(async () => {
  const { chromium } = require(process.env.PW_PATH || "/opt/npm-tools/node_modules/playwright");
  const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
  const GAME = fs.readFileSync(process.env.GAMEFILE || path.join(ROOT, "test/index.html"), "utf8"), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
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
    const G0 = JSON.stringify(S[1]), K0 = JSON.stringify(S[0].pctByLevel), set = (m, sh, c, sk) => () => { S[1].blockByLevel[4] = m; S[1].shotByLevel[4] = sh; S[1].chargeByLevel[4] = c; S[0].pctByLevel[4] = sk; };
    const V = [["Tom Guard Lv5", "tom", () => {}]].concat([1, 2, 3, 4].map((n) => ["Tom Guard Lv" + n, "tom", () => lvOf(n)()])).concat([["(Kessa)", "kessa", () => {}], ["(Hanzo)", "hanzo", () => {}], ["(Halo-7)", "halo7", () => {}], ["(Gareth)", "gareth", () => {}]]); const lvOf = (n) => () => { Object.assign(S[1], JSON.parse(G0)); S[1].blockByLevel[4] = S[1].blockByLevel[n - 1]; S[1].shotByLevel[4] = S[1].shotByLevel[n - 1]; S[1].chargeByLevel[4] = S[1].chargeByLevel[n - 1]; };
    const out = [];
    for (const [name, key, f] of V) { Object.assign(S[1], JSON.parse(G0)); S[0].pctByLevel = JSON.parse(K0); f();
      let w = 0, n = 0; for (let i = 0; i < mates.length; i++) { const ro = mates[i].slice(); ro.splice(i % 5, 0, key); for (let j = 0; j < opps.length; j++) for (const side of [0, 1]) { const seed = "I" + i + "|" + j + "|" + side, r = arenaMakeSim(mk(side ? opps[j] : ro, true), mk(side ? ro : opps[j], false), { rng: worldPvpSeededRng(seed), critSeed: seed }).runToEnd(); n++; w += r === (side ? "ai" : "player") ? 1 : r === "player" || r === "ai" ? 0 : 0.5; } await new Promise((q) => setTimeout(q, 0)); }
      out.push([name, +(w / n * 100).toFixed(1), n]); }
    return out; }, { PERT, OPP, LV });
  res.forEach((r) => console.log(String(r[1]).padStart(5) + "%  " + r[0] + "  (" + r[2] + ")")); await b.close();
})();
