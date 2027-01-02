/* v2224: is the Arena fair? Every team attacks an exact copy of itself (bots' accounts read as players, no Duplicate weapon). Attack and defence should win about
   equally often (v2223: gaps 0.7-0.9; what is left is exact ties broken by rounding). node dev/balance/arena_mirror_fair.js */
const Ref = require("../../functions/referee.js"), R = "envs/test/"; let bad = 0;
for (const [d, t] of [[1, 0], [3, 2], [14, 1], [30, 2]]) { const q = { player: 0, ai: 0, draw: 0 };
  for (let i = 0; i < 20; i++) { const s = Ref.botSave(R, t, { owner: "bot_m" + i, day: d, name: "b" }); delete s.isBot; delete s.heroBonus; s.equippedWeapons = s.equippedWeapons.filter((x) => x !== "duplicate");
    const o = Ref.arenaDefOpp(R, s, null, "b"); for (let k = 0; k < 10; k++) q[Ref.arenaFight(R, s, null, o, "arena|" + i + "|" + k, 430, 237, null).winner]++; }
  const gap = (q.ai - q.player) / 200; if (Math.abs(gap) > 0.5) bad++; console.log("day " + d + " level " + t, JSON.stringify(q), "gap", gap.toFixed(2)); }
console.log(bad ? "UNFAIR" : "ok"); process.exit(bad ? 1 : 0);
