/* Bot levels vs a new player (Harley, Dec 2026: "look at the bot power levels for a new server"). Takes the accounts saved by
   SNAP=dir node dev/balance/f2p_power.js 60 (max effort) or CASUAL=1 (ordinary, an estimate), and fights N random bots of every level with the
   server's own Arena fight. Prints power and the player's win rate. node dev/balance/bots_vs_player.js DIR [N=30] */
const fs = require("fs"), path = require("path"), Ref = require("../../functions/referee.js"), R = "envs/test/", dir = process.argv[2], N = +process.argv[3] || 30;
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], M = (x) => (x / 1e6).toFixed(2) + "M";
const T = [0, 1, 2, 3].map((t) => Array.from({ length: N }, (_, i) => { const s = Ref.botSave(R, t, { name: "b" + i, now: Date.now() }); return { p: Ref.botPower(R, s), o: Ref.arenaDefOpp(R, s, null, "b" + i) }; }));
console.log("bot power (low / median / high): " + T.map((l) => [Math.min(...l.map((x) => x.p)), med(l.map((x) => x.p)), Math.max(...l.map((x) => x.p))].map(M).join(" / ")).join("  |  "));
fs.readdirSync(dir).sort().forEach((f) => { const s = JSON.parse(fs.readFileSync(path.join(dir, f))), pw = Ref.botPower(R, s);
  console.log(f.replace(".json", "").padEnd(6), M(pw).padStart(7), " beats Easy / Medium / Hard / Very Hard:", T.map((l) => Math.round(l.filter((x, i) => Ref.arenaFight(R, s, s.govGear || null, x.o, "arena|s" + i, 430, 237, null).winner === "player").length / N * 100) + "%").join(" / ")); });
