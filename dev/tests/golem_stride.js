/* v2039 (Harley 5 Dec 2026: "measure his walk animation compared to the actual march speed now"). Runs the game's own walk code (golemPose / golemChain,
   pulled out of test/index.html) on the golem model and works out how fast his planted foot slides back under him - the speed his legs "walk" -
   in map tiles a second, against how fast marches really move on the map (travelSec = Chebyshev tiles x TRAVEL_CONST / slowest troop speed).
   No browser.  node dev/tests/golem_stride.js */
const fs = require("fs"), path = require("path"), vm = require("vm"), ROOT = path.join(__dirname, "../..");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const fn = (name) => { const i = G.indexOf("function " + name + "("); if (i < 0) throw new Error(name); let d = 0, j = G.indexOf("{", i); for (let k = j; k < G.length; k++) { if (G[k] === "{") d++; else if (G[k] === "}" && --d === 0) return G.slice(i, k + 1); } };
const grab = (re) => { const m = G.match(re); if (!m) throw new Error(String(re)); return m[0]; };
const src = [grab(/var GOLEM_WALK = \{[^}]*\};/), "var TRAVEL_CONST = " + grab(/var TRAVEL_CONST = [0-9.]+/).split("=")[1] + ";",
  ...["walkMul", "walkT", "walkRx", "walkRy", "walkRz", "walkUnturn", "golemPivots", "golemLegs", "golemPose", "golemChain"].map(fn)].join("\n");
const ctx = {}; vm.createContext(ctx); vm.runInContext(src, ctx);
const M = JSON.parse(fs.readFileSync(path.join(ROOT, "art/models/golem_halo7.json"), "utf8")), mo = { M };
const size = +(G.match(/id: *"golem"[^}]*?size: *([0-9.]+)/) || [])[1], m3d = +(G.match(/march3dSize = ([0-9.]+)/) || [])[1], uS = m3d * size / M.H; /* tiles per model unit */
const W = ctx.GOLEM_WALK, T = 1 / W.hz, N = 2000, I = ctx.walkT(0, 0, 0), bi = { L: M.bones.findIndex((b) => b.n === "footL"), R: M.bones.findIndex((b) => b.n === "footR") };
const footAt = (ph, side) => { const Mx = ctx.golemChain(mo, ctx.golemPose(mo, ph, true, 0), I), m = Mx[bi[side]], v = M.bones[bi[side]].v; return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2] + m[3], m[4] * v[0] + m[5] * v[1] + m[6] * v[2] + m[7], m[8] * v[0] + m[9] * v[1] + m[10] * v[2] + m[11]]; };
/* the planted foot = the lower one (soles stay flat, so the foot's pivot height tells which is down) */
let slide = [], side = [];
for (let k = 0; k < N; k++) { const ph = 2 * Math.PI * k / N, dph = 2 * Math.PI / N, L = footAt(ph, "L"), R = footAt(ph, "R"), down = L[1] <= R[1] ? "L" : "R", a = footAt(ph, down), b = footAt(ph + dph, down), dt = T / N;
  slide.push(-(b[2] - a[2]) / dt); side.push((b[0] - a[0]) / dt); } /* model units / s: forward slide back under him (+), sideways */
const avg = slide.reduce((s, v) => s + v, 0) / N, mn = Math.min(...slide), mx = Math.max(...slide), stepLen = avg * T / 2;
const back = slide.reduce((s, v) => s + Math.max(0, v), 0) * T / N, fwd = slide.reduce((s, v) => s + Math.max(0, -v), 0) * T / N; /* per stride, while planted: pushed back vs slid forward */
let zs = []; for (let k = 0; k < N; k++) zs.push(footAt(2 * Math.PI * k / N, "L")[2]); const sweep = Math.max(...zs) - Math.min(...zs); /* how far a foot swings front to back */
const tiles = (v) => +(v * uS).toFixed(3);
const out = { model: { heightTiles: +(M.H * uS).toFixed(2), uS: +uS.toFixed(3), stridesPerSec: W.hz, stepLengthTiles: +(stepLen * uS).toFixed(3) },
  legsWalkTilesPerSec: { average: tiles(avg), slowest: tiles(mn), fastest: tiles(mx), sidewaysMax: tiles(Math.max(...side.map(Math.abs))) },
  perStride: { footSweepTiles: tiles(sweep), plantedFootPushedBackTiles: tiles(back), plantedFootSlidForwardTiles: tiles(fwd), ifPlantedWholeBackSwingTilesPerSec: tiles(2 * sweep / T) },
  marchTilesPerSec: {} };
const troops = (G.match(/var TROOP_DEFS = \{[\s\S]*?\n\};/) || [""])[0], sp = {}; ["infantry", "archer", "cavalry"].forEach((t) => { const m = troops.match(new RegExp(t + ":[^}]*?speed: *([0-9.]+)")); if (m) sp[t] = +m[1]; });
Object.keys(sp).forEach((t) => { const straight = sp[t] / ctx.TRAVEL_CONST; out.marchTilesPerSec[t] = { straight: +straight.toFixed(3), diagonal: +(straight * Math.SQRT2).toFixed(3), legsVsMarch: +(tiles(avg) / straight).toFixed(2) }; });
console.log(JSON.stringify(out, null, 1));
