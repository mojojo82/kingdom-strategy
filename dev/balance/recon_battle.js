/* v2145: how often a player beats each recon camp (RECON_TIER per rarity), for saves of several strengths. The same fight engine as the game, no drawing.
   node dev/balance/recon_battle.js SAVE.json [SAVE.json ...] */
const fs = require("fs"), path = require("path"), { chromium } = require(process.env.PW_PATH || "playwright"), G = fs.readFileSync(path.join(__dirname, "../../test/index.html"), "utf8");
(async () => { const b = await chromium.launch({ args: ["--no-sandbox"] }), P = await (await b.newContext({ viewport: { width: 430, height: 932 } })).newPage(); await P.route("**/*", require("../tests/siteroute.js")(G)); P.setDefaultTimeout(0);
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { waitUntil: "domcontentloaded", timeout: 180000 }); await P.waitForFunction(() => typeof reconOpp === "function" && typeof game !== "undefined", null, { timeout: 120000 });
  for (const f of process.argv.slice(2)) { const r = await P.evaluate((s) => { game.loadState(JSON.parse(s)); const lv = game.state.conquestRoster.map((k) => k + game.state.heroes[k].level).join(" "), out = [];
      for (let ri = 0; ri < 5; ri++) { let w = 0, n = 40; for (let i = 0; i < n; i++) { reconOppC = {}; arenaOpponent = reconOpp({ id: 1, seed: 1000 * ri + i * 37 + 5, ri: ri, name: "x" }); const B = arenaBuildSim(430, 300, "t" + ri + "|" + i); let q, c = 0; while (c++ < 20000) { q = B.sim.step(); if (q.done) break; } if (q.winner === "player") w++; } out.push(Math.round(w / n * 100) + "%"); }
      arenaOpponent = null; return [lv, out.join("  ")]; }, fs.readFileSync(f, "utf8")); console.log(path.basename(f), r[1], "|", r[0]); }
  await b.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
