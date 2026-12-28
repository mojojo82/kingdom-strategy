/* What a free player scores on each day of the Strongest Overlord event (claude/strongest-overlord-event-plan.md). Reads the EVT=1 logs of f2p_power.js:
   EVT=1 GATHER=1 POL=1 OUT=event_max node dev/balance/f2p_power.js 90 > dev/balance/results/event_max.log   (CASUAL=1 -> event_cas.log)
   save 0 = only what is earned and spent that day; 3 = also everything saveable from the 3 days before; all = since that item's last event day (14 / 28 days).
   Monsters / Arena / trade ships are not in the logs: fixed guesses below. node dev/balance/event_points.js */
const fs = require("fs"), path = require("path"), R = (n) => fs.readFileSync(path.join(__dirname, "results", n), "utf8").split("\n").filter((l) => l[0] === "{").map((l) => JSON.parse(l.replace(/\s+\(\d+s\)$/, "")));
const P = Object.assign({ sp: 30, bfood: 1 / 1000, bstone: 1 / 200, bgold: 1 / 50, g: 5, mon: 1500, ship: 5000, raid: 5000, Rare: 350, Epic: 1220, Legendary: 3040, book: 50, valor: 0.1, tick: 20, ess: 30, forge: 2, arc: 10, arena: 3000 }, JSON.parse(process.env.PTS || "{}"));
const TM = +(process.env.TM || 1), T = [0, 3, 4, 5, 8, 12, 18, 25, 35, 45, 60].map((x) => x * TM), CH = (process.env.CH || "").split(",").filter(Boolean).map(Number), num = (x) => x || 0;
const DO = { max: { mon: 24, ship: 4, raid: 4, arena: 5 }, cas: { mon: 8, ship: 2, raid: 1, arena: 2 } };
const city = (e) => (num(e.sp_build) + num(e.sp_research)) * P.sp, cityR = (e) => (num(e.b_food) + num(e.b_wood)) * P.bfood + num(e.b_stone) * P.bstone + num(e.b_gold) * P.bgold;
const gath = (e) => ((num(e.g_food) + num(e.g_wood)) / 1000 + num(e.g_stone) / 200 + num(e.g_gold) / 50) * P.g, hero = (e) => num(e.sh_Rare) * P.Rare + num(e.sh_Epic) * P.Epic + num(e.sh_Legendary) * P.Legendary + num(e.books) * P.book + num(e.valor) * P.valor;
const ars = (e) => num(e.tickets) * P.tick + num(e.essence) * P.ess, forge = (e) => num(e.forge) * P.forge, tr = (e) => { let s = 0; for (let i = 1; i <= 10; i++) s += num(e["t" + i]) * T[i]; return s; }, trs = (e) => num(e.sp_train) * P.sp, arc = (e) => num(e.arc) * P.arc;
const K = (n) => (n / 1000).toFixed(n < 1e5 ? 1 : 0).padStart(7);
for (const who of ["max", "cas"]) { const L = R("event_" + who + ".log"), D = DO[who], ev = (d) => (L[d - 1] || { evt: {} }).evt; console.log("\n" + who + "  (thousands of points)   City  Gather    Hero Arsenal   Troop   Power");
  for (const [d0, gap, v2] of [[6, 5, 0], [20, 14, 0], [34, 14, 0], [48, 14, 0], [62, 14, 0], [76, 14, 0], [76, 28, 1]]) { if (!L[d0 + 4]) continue; for (const save of [0, 3, "all"]) {
    const sum = (f, d, back) => { let s = 0; for (let i = Math.max(1, d - back); i <= d; i++) s += f(ev(i)); return s; }, b = save === "all" ? gap - 1 : save, avg = (f, d) => sum(f, d + 1, 2) / 3; /* a 3-day average for things that can't be saved: smooths single big upgrades */
    const pB = (off) => Math.min(b, 5 - off); /* Power Day: what came in since that item's own day */
    const mon = D.mon * P.mon, trade = D.ship * P.ship + D.raid * P.raid, r = [sum(city, d0, b) + avg(cityR, d0), avg(gath, d0 + 1) + mon + trade, sum(hero, d0 + 2, b), sum(ars, d0 + 3, b) + avg(forge, d0 + 3), avg(tr, d0 + 4) + sum(trs, d0 + 4, b)];
    r.push(avg(cityR, d0 + 5) + avg(gath, d0 + 5) + mon + trade + avg(forge, d0 + 5) + avg(tr, d0 + 5) + D.arena * P.arena + sum(city, d0 + 5, pB(0)) + sum(hero, d0 + 5, pB(2)) + sum(ars, d0 + 5, pB(3)) + (v2 ? sum(arc, d0 + 5, b) : 0));
    console.log(("day " + d0 + (v2 ? " v2" : "")).padEnd(10) + ("save " + save).padEnd(9) + "TH" + (L[d0 - 1] || {}).th + "  " + r.map(K).join(" ") + (CH.length ? "   chests " + r.map((x, i) => CH.filter((c) => x >= c * (i === 5 ? 3 : 1)).length).join(" ") : "")); } } }
/* second version of the points (28 Dec 2026): PTS='{"Rare":200,"Epic":600,"Legendary":1500,"tick":80,"ess":150,"forge":4}' TM=3 CH=10000,30000,75000,150000,250000 (Power Day chests x3) */
