/* Bot levels vs a new free player (Harley, Dec 2026). Takes the accounts saved by SNAP=dir node dev/balance/f2p_power.js 60 (max effort) or with CASUAL=1
   (ordinary, an estimate) and, for each day, fights N of THAT day's bots of every level with the server's own Arena fight. v2101: bots grow by the day.
   Prints power and the player's win rate attacking / defending. node dev/balance/bots_vs_player.js DIR [N=40] */
const fs = require("fs"), path = require("path"), Ref = require("../../functions/referee.js"), R = "envs/test/", dir = process.argv[2], N = +process.argv[3] || 40;
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], M = (x) => (x / 1e6).toFixed(1) + "M";
fs.readdirSync(dir).filter((f) => /^d\d\d\.json$/.test(f)).sort().forEach((f) => { const day = +f.slice(1, 3), s = JSON.parse(fs.readFileSync(path.join(dir, f))), g = s.govGear || null, me = Ref.arenaDefOpp(R, s, g, "me");
  const r = [0, 1, 2, 3].map((t) => { const L = Array.from({ length: N }, (_, i) => Ref.botSave(R, t, { owner: "bot_" + t + "_" + i, day, name: "b" })); let a = 0, d = 0;
    L.forEach((b, i) => { if (Ref.arenaFight(R, s, g, Ref.arenaDefOpp(R, b, null, "b"), "arena|" + i, 430, 237, null).winner === "player") a++; if (Ref.arenaFight(R, b, null, me, "arena|d" + i, 430, 237, null).winner !== "player") d++; });
    return M(med(L.map((b) => Ref.botPower(R, b)))).padStart(6) + " " + String(Math.round(a / N * 100)).padStart(3) + "/" + String(Math.round(d / N * 100)).padStart(3) + "%"; });
  console.log("day " + String(day).padStart(2) + "  player " + M(Ref.botPower(R, s)).padStart(6) + " | Easy " + r[0] + " | Medium " + r[1] + " | Hard " + r[2] + " | Very Hard " + r[3]); });
