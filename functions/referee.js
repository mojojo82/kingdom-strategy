// v1966: the server's fight referee. Runs the TEST game's own script (functions/engine/test.js, built by tools/build-server-engine.js from test/index.html)
// in a sandbox once per server instance, then fights from players' saves - the server decides who won, never the player's game (Harley, 2 Dec 2026).
// Used by trade raids (tradeRaidFight), World PvP base hits (pvpCityFight, v1969) and Arena wins / Boss Rush damage (arenaFightCheck, v1970).
"use strict";
const vm = require("vm"), fs = require("fs"), path = require("path");
const ENGINES = { "envs/test/": "engine/test.js" }; /* LIVE gets its own engine (built from the root index.html) when a refereed feature goes live */
const cache = {};
function engine(R) {
  if (cache[R]) return cache[R];
  const file = ENGINES[R]; if (!file) throw new Error("no fight engine for " + R);
  const src = fs.readFileSync(path.join(__dirname, file), "utf8"), t0 = Date.now();
  const quiet = { log() {}, info() {}, warn() {}, error() {}, debug() {} };
  const ctx = { console: quiet, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, queueMicrotask() {}, performance: { now: () => Date.now() - t0 },
    TextEncoder, TextDecoder, URL, atob: (s) => Buffer.from(String(s), "base64").toString("binary"), btoa: (s) => Buffer.from(String(s), "binary").toString("base64") };
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: file, timeout: 60000 });
  if (typeof ctx.tradeRaidFight !== "function" || typeof ctx.pvpCityFight !== "function" || typeof ctx.arenaFightCheck !== "function" || typeof ctx.worldPvpBattle !== "function" || typeof ctx.pvpRallyFight !== "function") throw new Error("fight engine incomplete (" + file + ")");
  ctx.__loadMs = Date.now() - t0;
  return (cache[R] = ctx);
}
const plain = (v) => (v == null ? null : JSON.parse(JSON.stringify(v))); /* Firestore data -> plain JSON for the sandbox */
/* a trade raid: raider's save + their Overlord Gear (wallet), owner's save + gear (pub/gear). Returns { win, ap, dp, ... } */
function raidFight(R, raiderSave, raiderGear, ownerSave, ownerGear, ownerId, seed, pick) { /* v2113: pick = { atk: { fh, ff }, def: { fh, ff } } - the formations used (null = the old rule) */
  const E = engine(R);
  const r = E.tradeRaidFight(plain(raiderSave) || {}, plain(raiderGear), plain(ownerSave) || {}, plain(ownerGear), String(ownerId), String(seed), plain(pick));
  return plain(r);
}
/* v1969: a World PvP attack on a city: the attacker's save (the march mid to tileId in it) + their gear, the defender's save + gear. Returns { win, at, ... } */
function pvpFight(R, atkSave, atkGear, defSave, defGear, ownerId, mid, tileId, gar) { /* v1988: gar = the city's garrison { list, saves, gears, order } */
  const E = engine(R);
  return plain(E.pvpCityFight(plain(atkSave) || {}, plain(atkGear), plain(defSave) || {}, plain(defGear), String(ownerId), String(mid), String(tileId), Date.now(), plain(gar)));
}
/* v1988: a player rally on a city: rally { leader, order, armies, heroes, forts }, everyone's saves / gears, the owner's save + gear, the garrison list + line order */
function rallyFight(R, rally, saves, gears, defSave, defGear, garrison, ownerId, seed, gOrder) {
  const E = engine(R);
  return plain(E.pvpRallyFight(plain(rally), plain(saves) || {}, plain(gears) || {}, plain(defSave) || {}, plain(defGear), plain(garrison) || [], String(ownerId), String(seed), Date.now(), plain(gOrder) || []));
}
/* v2110: a defender's save with the battles their own game hasn't booked yet taken off (L = [{ id, at, cas, gar }]) */
function pendingSave(R, save, L) { return L && L.length && save ? plain(engine(R).pvpPendingSave(plain(save), plain(L))) : save; }
/* v1970: an Arena fight (opp = the ticket's opponent) or a Boss Rush fight (opp = null) from the player's save + gear, the server's seed, the phone's
   arena size and the live-event settings. Returns { winner: "player" | "ai" | "draw" | "none", dealt, lv, ... } */
function arenaFight(R, save, gear, opp, seed, rw, rh, lo) {
  const E = engine(R);
  return plain(E.arenaFightCheck(plain(save) || {}, plain(gear), plain(opp), String(seed), rw | 0, rh | 0, plain(lo)));
}
/* v1971: server bots - a new bot's saved game (tier 0-3), a bot as an Arena opponent, a save's power, a fresh bot name */
function botSave(R, tier, opts) { return plain(engine(R).botTierSave(tier, plain(opts))); }
function botOpp(R, save, owner) { return plain(engine(R).botArenaOpp(plain(save), String(owner))); }
/* v2100: anybody's saved Arena team as the opponent - bots and players the same way, real bonuses, gear, weapons, fortress */
function arenaDefOpp(R, save, gear, owner) { return plain(engine(R).arenaDefOpp(plain(save) || {}, plain(gear), String(owner))); }
function botPower(R, save) { return engine(R).botPowerOf(plain(save)) | 0; }
/* v2127: the power the battle screen shows (their Arena team) - from a save, or from an opponent already built */
function arenaPower(R, save) { return engine(R).arenaPowerOf(plain(save) || {}) | 0; }
function arenaOppPower(R, opp) { return engine(R).arenaOppPower(plain(opp) || {}) | 0; }
function botName(R, i, used) { return String(engine(R).botGamerName(used)); } /* v1973: natural player-style names */
const has = (R) => !!ENGINES[R]; /* does this environment have a fight referee? (TEST yes; LIVE when a refereed feature goes live) */
module.exports = { engine, raidFight, pendingSave, pvpFight, rallyFight, arenaFight, botSave, botOpp, arenaDefOpp, botPower, arenaPower, arenaOppPower, botName, has };
