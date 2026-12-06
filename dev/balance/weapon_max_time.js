/* Weapon max-out time (Harley, 6 Dec 2026: "how long it takes new player max out super rare and elite weapons").
   Brand-new accounts in the real TEST engine (createGame + a sim clock), run day by day until every Elite and every Super Rare weapon that the draw
   can give is at WEAPON_MAX_LEVEL (50). The player checks in 5 times a day (07:30, 11:00, 14:30, 18:00, 21:30, like f2p_timeline.js) and each time:
   collects the Idle Chest and claims / starts Recon (both real engine: their real ticket drops; Date.now follows the sim clock for Recon's windows), then draws with every ticket (real weaponDraw: the
   pool levels, odds and pity) and levels every weapon it can (real levelUpWeapon). Fragment costs, odds, pool curve: all the game's own.
   Tickets that need the player to do things the sim doesn't play are added by the rules in the game's config:
     A "everyday free player": + Daily Tasks (all 10 claimed: 10 x 5) + the 2nd daily activity chest (20) = 70 a day.
     B "active free player":   A + the New-Player event (its task / chest days, 180 in 14 days), the Season Pass free track (6 x 10 per 28 days),
                               Arena's 160-point daily milestone (10 a day), Conquest Sprint's boss task (20 every 2 weeks), Forge Frenzy milestones
                               (10 + 20 every 2 weeks). No gems, no shops (shops would be faster).
   No research (Field Logistics would make Idle Chest drops a little faster). TRIALS accounts per scenario (draws are random).
   node dev/balance/weapon_max_time.js [trials=8] [maxDays=900]  -> results/weapon_max_time.json */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../.."), TRIALS = +process.argv[2] || 8, MAXD = +process.argv[3] || 900, LEGONLY = process.env.LEG === "1";   /* LEG=1: stop at the first Legendary fragment */
(async () => {
  const { chromium } = require(process.env.PW_PATH || "playwright");
  const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
  const GAME = fs.readFileSync(process.env.GAMEFILE || path.join(ROOT, "test/index.html"), "utf8"), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
  const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
  const b = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(__dirname, "../tests/siteroute.js"))(GAME));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); const errs = []; P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "wmax" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "WMax"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const info = await P.evaluate(() => {
    const pick = (r) => WEAPON_DEFS.filter((w) => !w.visualOnly && !w.noDraw && w.rarity === r).map((w) => w.id);
    return { v: KS_BUILD, max: WEAPON_MAX_LEVEL, elite: pick("Elite"), sr: pick("Super Rare"), epic: pick("Epic"), leg: pick("Legendary"),
      noDraw: WEAPON_DEFS.filter((w) => !w.visualOnly && w.noDraw).map((w) => w.id + ":" + w.rarity) };
  });
  console.log("TEST " + info.v + " | max level " + info.max + " | Elite " + info.elite.length + " (" + info.elite.join(", ") + ") | Super Rare " + info.sr.length + " (" + info.sr.join(", ") + ")" + (info.noDraw.length ? " | not in the draw: " + info.noDraw.join(", ") : ""));
  /* WCOST (with GAMEFILE = a copy whose weaponLevelUpCost asks window.__wcost): a test cost rule, body of function (L, wid, c, rarity) -> fragments */
  if (process.env.WCOST) { await P.evaluate((src) => { window.__wcost = new Function("L", "wid", "c", "rar", src); }, process.env.WCOST); console.log("test cost rule: " + process.env.WCOST); }
  const out = { when: new Date().toISOString(), version: info.v, trials: TRIALS, weapons: info, wcost: process.env.WCOST || null, scenarios: {} };
  for (const sc of ["A", "B"]) {
    const res = await P.evaluate(([sc, TRIALS, MAXD, LEGONLY]) => {
      const START = Date.UTC(2026, 0, 5, 0, 0, 0), SESS = [7.5, 11, 14.5, 18, 21.5];
      const LEG = WEAPON_DEFS.filter((w) => !w.visualOnly && !w.noDraw && w.rarity === "Legendary").map((w) => w.id);
      const ELITE = WEAPON_DEFS.filter((w) => !w.visualOnly && !w.noDraw && w.rarity === "Elite").map((w) => w.id), SR = WEAPON_DEFS.filter((w) => !w.visualOnly && !w.noDraw && w.rarity === "Super Rare").map((w) => w.id);
      /* B's event tickets by day (item weapon_tickets x 10): New-Player event tasks d2/d5/d7/d9/d11/d13/d14 + chests d2/d5/d9/d12 (LIVEOPS.np) */
      const NP = { 2: 10 + 10, 5: 10 + 20, 7: 20, 9: 10 + 20, 11: 20, 12: 30, 13: 10, 14: 20 };
      const runs = [];
      for (let t = 0; t < TRIALS; t++) {
        let simTime = START; const g = createGame({ now: () => simTime, mapSize: 5, seed: 100 + t, combatSeed: 900 + t }), s = g.state;
        const realNow = Date.now; Date.now = () => simTime;   /* Recon's 8 h windows (and the daily day) read Date.now - give them the sim clock */
        const r = { elite: null, sr: null, leg: null, legDraws: null, legPity: false, poolLv4: null, poolLv15: null, lv15Draws: null, src: { chest: 0, recon: 0, daily: 0, events: 0 }, perDay: [] };
        for (let day = 0; day < MAXD && (LEGONLY ? r.leg == null : (r.elite == null || r.sr == null)); day++) {
          let got = 0;
          for (const hr of SESS) {
            const target = START + (day * 24 + hr) * 3600000; if (target > simTime) { simTime = target; g.tick(); }
            let t0 = s.weaponTickets || 0; try { g.collectBucket(); } catch (e) {} let t1 = s.weaponTickets || 0; r.src.chest += t1 - t0; got += t1 - t0;
            try { g.reconSync(); (s.recon.missions || []).forEach((m) => { if (g.reconIsReady(m)) g.reconClaim(m.id); }); (s.recon.missions || []).forEach((m) => { if (m.status === "available") g.reconStart(m.id); }); } catch (e) {}
            let t2 = s.weaponTickets || 0; r.src.recon += t2 - t1; got += t2 - t1;
            if (hr === SESS[0]) {
              g.addWeaponTickets(70); r.src.daily += 70; got += 70;   /* Daily Tasks 10 x 5 + the 2nd activity chest 20 */
              if (sc === "B") {
                let ev = 10;   /* Arena: the 160-point daily milestone */
                const dn = day + 1; if (NP[dn]) ev += NP[dn];
                if (dn % 28 === 4 || dn % 28 === 8 || dn % 28 === 12 || dn % 28 === 16 || dn % 28 === 20 || dn % 28 === 24) ev += 10;   /* Season Pass free track: 6 ticket levels a season */
                if (dn % 14 === 7) ev += 20;   /* Conquest Sprint: "beat your next chapter boss" (every other week) */
                if (dn % 14 === 13) ev += 30;  /* Forge Frenzy: 200 + 1,000 point milestones (every other weekend) */
                g.addWeaponTickets(ev); r.src.events += ev; got += ev;
              }
            }
            if ((s.weaponTickets || 0) > 0) { const pity0 = s.weaponPity || 0, d0 = s.weaponDraws || 0; const dr = g.weaponDraw(s.weaponTickets);   /* (some Legendary weapons are owned from the start - go by what the draw gave) */
              if (r.leg == null && dr && dr.got && dr.got.some((x) => LEG.indexOf(x.id) >= 0)) { r.leg = day + 1; r.legDraws = s.weaponDraws; r.legPity = pity0 + (s.weaponDraws - d0) >= 5000; } }
            ELITE.concat(SR).forEach((id) => { for (let n = 0; n < 60; n++) if (!g.levelUpWeapon(id).ok) break; });
          }
          r.perDay.push(got);
          const lv = (id) => g.weaponLevel(id) || 0, pl = (function () { var d = s.weaponDraws || 0, l = 1; while (l < 15 && d >= (l < 1 ? 0 : 10 * Math.round(17 * Math.pow(l, 1.5)))) l++; return l; })();
          if (r.poolLv4 == null && pl >= 4) r.poolLv4 = day + 1; if (r.poolLv15 == null && pl >= 15) { r.poolLv15 = day + 1; r.lv15Draws = s.weaponDraws; }
          if (r.elite == null && ELITE.every((id) => lv(id) >= WEAPON_MAX_LEVEL)) r.elite = day + 1;
          if (r.sr == null && SR.every((id) => lv(id) >= WEAPON_MAX_LEVEL)) r.sr = day + 1;
          if ((day + 1) % 30 === 0) r["d" + (day + 1)] = { draws: s.weaponDraws, eliteMin: Math.min.apply(null, ELITE.map(lv)), srMin: Math.min.apply(null, SR.map(lv)), srAvg: +(SR.reduce((a, id) => a + lv(id), 0) / SR.length).toFixed(1) };
        }
        Date.now = realNow; r.draws = s.weaponDraws; r.ticketsDay = { first7: r.perDay.slice(0, 7).reduce((a, x) => a + x, 0) / 7, d8to30: r.perDay.slice(7, 30).reduce((a, x) => a + x, 0) / 23, after30: r.perDay.slice(30).reduce((a, x) => a + x, 0) / Math.max(1, r.perDay.length - 30) };
        delete r.perDay; runs.push(r);
      }
      return runs;
    }, [sc, TRIALS, MAXD, LEGONLY]);
    out.scenarios[sc] = res;
    const med = (a) => { const x = a.filter((v) => v != null).sort((p, q) => p - q); return x.length ? x[Math.floor((x.length - 1) / 2)] : null; }, rng = (a) => { const x = a.filter((v) => v != null); return x.length ? Math.min(...x) + "-" + Math.max(...x) : "-"; };
    const E = res.map((r) => r.elite), S = res.map((r) => r.sr);
    console.log("\nScenario " + sc + ": tickets/day first week " + Math.round(res[0].ticketsDay.first7) + ", days 8-30 " + Math.round(res[0].ticketsDay.d8to30) + ", later " + Math.round(res[0].ticketsDay.after30));
    console.log("  all Elite at max: day " + med(E) + " (range " + rng(E) + ")   all Super Rare at max: day " + med(S) + " (range " + rng(S) + ")" + (S.some((v) => v == null) ? " - some not done by day " + MAXD : ""));
    console.log("  Super Rare in the pool (pool Lv 4) from day " + med(res.map((r) => r.poolLv4)) + "; pool Lv 15 from day " + med(res.map((r) => r.poolLv15)));
    const L = res.map((r) => r.leg); console.log("  first Legendary fragment: day " + med(L) + " (range " + rng(L) + "), pulls at the time " + med(res.map((r) => r.legDraws)) + " (range " + rng(res.map((r) => r.legDraws)) + "), by pity in " + res.filter((r) => r.legPity).length + " of " + res.length);
    console.log("  sources over the run (trial 1): " + JSON.stringify(res[0].src));
    [30, 90, 180, 360].forEach((d) => { const x = res[0]["d" + d]; if (x) console.log("  day " + d + " (trial 1): draws " + x.draws + ", lowest Elite Lv " + x.eliteMin + ", lowest SR Lv " + x.srMin + ", SR average Lv " + x.srAvg); });
  }
  fs.mkdirSync(path.join(__dirname, "results"), { recursive: true });
  if (!process.env.WCOST) fs.writeFileSync(path.join(__dirname, LEGONLY ? "results/weapon_first_legendary.json" : "results/weapon_max_time.json"), JSON.stringify(out, null, 1));
  if (errs.length) console.log("page errors:", errs.slice(0, 3));
  await b.close();
})();
