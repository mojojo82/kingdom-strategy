// Kingdom Strategy - Cloud Functions. Everything worth gems happens here, never on the player's device.
// Callable from the game with firebase.functions().httpsCallable(name)({ env, ... }). env = "live" | "test".
"use strict";
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentWritten, onDocumentCreated } = require("firebase-functions/v2/firestore");
const { setGlobalOptions } = require("firebase-functions/v2");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const C = require("./core");
const SO = require("./so"); /* v2118 Strongest Overlord */
const Ref = require("./referee"); /* v1966: the server fights raids itself (the game's own rules, functions/engine) */
const ADMIN_UIDS = require("./admins.json");
const PACKS = require("./packs.json");

initializeApp();
setGlobalOptions({ region: "us-central1", maxInstances: 20, invoker: "public" }); /* reachable by the game; every function still checks the signed-in player itself */
const db = getFirestore();

function uidOf(req) {
  const a = req.auth;
  if (!a) throw new HttpsError("unauthenticated", "sign in first");
  if (a.token && a.token.firebase && a.token.firebase.sign_in_provider === "anonymous") throw new HttpsError("permission-denied", "guest accounts can't do this");
  return a.uid;
}
/* Admin = on the admin list AND signed in with Google (2-step verification is enforced by Google). The local emulator (tests) accepts any sign-in. */
function isAdmin(uid, req) { const prov = req && req.auth && req.auth.token && req.auth.token.firebase ? req.auth.token.firebase.sign_in_provider : null; return ADMIN_UIDS.indexOf(uid) !== -1 && (prov === "google.com" || process.env.FUNCTIONS_EMULATOR === "true"); }
/* v942: maintenance mode. <root>config/maintenance { on, msg, until, by, at }. While on, every call from a non-admin is refused
   (saves to Firestore are refused by the rules too). Read at most every 10 s per server instance. */
const maintCache = {};
async function maintOn(R) {
  const c = maintCache[R], now = Date.now();
  if (c && now - c.t < 10000) return c.on;
  let on = false; try { const s = await db.doc(R + "config/maintenance").get(); on = !!(s.exists && s.data().on === true); } catch (e) { on = c ? c.on : false; }
  maintCache[R] = { on, t: now }; return on;
}
/* v995: Security panel. <root>bans/<uid> { kind: "suspend" | "ban" | "restore", untilMs, reason, by, at } (the player can read their own; the rules
   refuse their writes while it is active). <root>secconfig/main = admin-tuned anti-cheat (auto-rollback switch + limits). Both read at most every 15 s. */
const banCache = {}, secCache = {};
async function banOf(R, uid) {
  const k = R + uid, c = banCache[k], now = Date.now(); if (c && now - c.t < 15000) return c.b;
  let b = null; try { const s = await db.doc(R + "bans/" + uid).get(); b = s.exists ? s.data() : null; } catch (e) { b = c ? c.b : null; }
  banCache[k] = { b, t: now }; return b;
}
async function secConfig(R) {
  const c = secCache[R], now = Date.now(); if (c && now - c.t < 15000) return c.cfg;
  let cfg = C.normalizeSecConfig(null); try { const s = await db.doc(R + "secconfig/main").get(); if (s.exists) cfg = C.normalizeSecConfig(s.data()); } catch (e) { if (c) cfg = c.cfg; }
  secCache[R] = { cfg, t: now }; return cfg;
}
function wrap(fn, opts) {
  const run = async (req) => {
    try {
      const uid = uidOf(req), R = C.envRoot((req.data || {}).env);
      if (req.data && req.data.warm === true) return { warm: true }; /* v1994: the game wakes a function when its window opens (a sleeping function's first answer takes ~2 s) */
      if (!isAdmin(uid, req) && await maintOn(R)) throw new HttpsError("unavailable", "maintenance");
      if (!isAdmin(uid, req)) { const b = await banOf(R, uid); if (C.banActive(b, Date.now()) && b.kind !== "restore") throw new HttpsError("permission-denied", b.kind === "ban" ? "banned" : "suspended"); } /* v995 */
      return await fn(req, uid, R, req.data || {});
    }
    catch (e) {
      if (e instanceof HttpsError) throw e;
      if (e instanceof C.GameError) throw new HttpsError(e.code, e.message, e.extra);
      console.error(e); throw new HttpsError("internal", "server error");
    }
  };
  return opts ? onCall(opts, run) : onCall(run); /* v1966: opts = per-function settings (memory) */
}
const walletRef = (R, uid) => db.doc(R + "players/" + uid + "/wallet/main");
/* v1079: kingdoms. d.srv = the kingdom the game is in ("server0" = Atlantis, the original unprefixed paths; others live under servers/<id>/). */
function kingdomRoot(R, srv) { const s = String(srv || "server0"); if (!/^server\d{1,4}$/.test(s)) throw new C.GameError("invalid-argument", "bad_kingdom"); return s === "server0" ? R : R + "servers/" + s + "/"; }
const cityRef = (R, tileId, srv) => db.doc(kingdomRoot(R, srv) + "cities/" + C.cityDocId(tileId));
/* v1081: bases by map patch. On TEST, every server change to a base also rewrites its patch entry in the same transaction (base and patch can't disagree).
   patchesRead = reads (must come before any write in the transaction), patchPut = new state of one base, patchesWrite = the writes. */
const patchesOn = (R) => R === "envs/test/";
async function patchesRead(tx, R, srv, tileIds) {
  if (!patchesOn(R)) return null;
  const K = kingdomRoot(R, srv), P = {};
  tileIds.forEach((t) => { const cid = C.cityDocId(t), pid = C.patchIdOfCity(cid); if (pid && !P[pid]) P[pid] = { ref: db.doc(K + "patches/" + pid), b: null }; });
  for (const pid of Object.keys(P)) { const s = await tx.get(P[pid].ref); P[pid].b = Object.assign({}, (s.exists && s.data() && s.data().b) || {}); }
  return P;
}
function patchPut(P, tileId, city) {
  if (!P) return; const cid = C.cityDocId(tileId), pe = P[C.patchIdOfCity(cid)]; if (!pe) return;
  const e = C.patchEntry(city); if (e) pe.b[cid] = e; else delete pe.b[cid]; pe.dirty = true;
}
function patchesWrite(tx, P) { if (!P) return; Object.keys(P).forEach((pid) => { const pe = P[pid]; if (!pe.dirty) return; if (Object.keys(pe.b).length) tx.set(pe.ref, { b: pe.b, t: Date.now() }); else tx.delete(pe.ref); }); }
/* Borders: an action on someone else's base needs your own base in that same kingdom (cross-kingdom actions are closed until admin controls / events open them). */
async function homeInKingdom(tx, R, uid, d) {
  if (d.srv === undefined && d.home === undefined) return; /* the LIVE game (older version) sends neither and only knows Atlantis - unchanged for it */
  if (!d.home) throw new C.GameError("permission-denied", "other_kingdom");
  const hs = await tx.get(cityRef(R, d.home, d.srv));
  if (!hs.exists || !hs.data() || hs.data().owner !== uid) throw new C.GameError("permission-denied", "other_kingdom");
}
// Server-only ledger: players/<uid>/ledger/<auto id>. Written in the same transaction as the change it records, so the two can't disagree.
/* v1994: a request id per tap (wallet.rqs keeps the last 12 answers) - the game can resend a request whose answer was lost without it happening twice */
const RQ_RE = /^[A-Za-z0-9_-]{6,40}$/;
function rqSeen(wd, rq) { if (!rq || !RQ_RE.test(String(rq))) return null; const L = Array.isArray(wd && wd.rqs) ? wd.rqs : []; const x = L.find((e) => e && e.k === rq); return x ? Object.assign({ dup: true }, x.r) : null; }
function rqPut(wd, rq, res) { if (!rq || !RQ_RE.test(String(rq))) return {}; const L = (Array.isArray(wd && wd.rqs) ? wd.rqs : []).filter((e) => e && e.k !== rq).slice(-11); L.push({ k: String(rq), r: JSON.parse(JSON.stringify(res)) }); return { rqs: L }; }
/* v1995: "gems on their way" - a claim that pays gems carries a key (d.gk); the wallet keeps the last 16 keys it paid, written with the gems, so the game
   knows the moment the wallet's gem count includes that claim and stops showing it as on its way (no gems counted twice, none dropped) */
function gkPut(wd, key) { if (!key || !RQ_RE.test(String(key))) return {}; const L = (Array.isArray(wd && wd.gk) ? wd.gk : []).filter((k) => k !== key).slice(-15); L.push(String(key)); return { gk: L }; }
function ledger(tx, R, uid, item, delta, balance, reason, ref, by) { tx.set(db.collection(R + "players/" + uid + "/ledger").doc(), C.ledgerEntry(item, delta, balance, reason, ref, by, Date.now())); }

// Pay 50 gems for the next Conquest level. Order + speed checked against the game's own pacing.
exports.claimLevel = wrap(async (req, uid, R, d) => {
  const g = C.globalLevel(d.chapter, d.levelNum);
  return db.runTransaction(async (tx) => {
    const ws = await tx.get(walletRef(R, uid));
    const r = C.decideLevelClaim(ws.exists ? ws.data() : null, g, Date.now());
    if (r.wallet) { tx.set(walletRef(R, uid), r.wallet, { merge: true }); ledger(tx, R, uid, "gems", C.LEVEL_CLEAR_GEMS, r.gems, "level_clear", "level " + g); }
    return { gems: r.gems, lvl: r.wallet ? r.wallet.lvl : (ws.data() || {}).lvl, dup: r.dup };
  });
});

function ownCityCheck(city, uid) { if (!city || city.owner !== uid) throw new C.GameError("permission-denied", "not_your_city"); }

exports.extinguishBase = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const cs = await tx.get(cityRef(R, d.tileId, d.srv)), ws = await tx.get(walletRef(R, uid));
  const city = cs.exists ? cs.data() : null; ownCityCheck(city, uid);
  const r = C.decideExtinguish(city, Date.now()), left = C.needGems(ws.data(), r.cost), P = await patchesRead(tx, R, d.srv, [d.tileId]);
  tx.set(walletRef(R, uid), Object.assign({ gems: left }, gkPut(ws.data(), d.gk)), { merge: true }); tx.update(cityRef(R, d.tileId, d.srv), r.cityPatch); ledger(tx, R, uid, "gems", -r.cost, left, "extinguish", d.tileId);
  patchPut(P, d.tileId, Object.assign({}, city, r.cityPatch)); patchesWrite(tx, P);
  return { gems: left, city: r.cityPatch };
}));

exports.repairBase = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const cs = await tx.get(cityRef(R, d.tileId, d.srv)), ws = await tx.get(walletRef(R, uid));
  const city = cs.exists ? cs.data() : null; ownCityCheck(city, uid);
  const r = C.decideRepair(city, Date.now()), left = C.needGems(ws.data(), r.cost), P = await patchesRead(tx, R, d.srv, [d.tileId]);
  tx.set(walletRef(R, uid), Object.assign({ gems: left }, gkPut(ws.data(), d.gk)), { merge: true }); tx.update(cityRef(R, d.tileId, d.srv), r.cityPatch); ledger(tx, R, uid, "gems", -r.cost, left, "repair", d.tileId);
  patchPut(P, d.tileId, Object.assign({}, city, r.cityPatch)); patchesWrite(tx, P);
  return { gems: left, city: r.cityPatch };
}));

async function sameAlliance(tx, R, a, b, srv) {
  const K = kingdomRoot(R, srv), [x, y] = await Promise.all([tx.get(db.doc(K + "allyindex/" + a)), tx.get(db.doc(K + "allyindex/" + b))]);
  return x.exists && y.exists && !!x.data().aid && x.data().aid === y.data().aid;
}

// Allies put each other's fires out for free.
exports.extinguishAllyBase = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const cs = await tx.get(cityRef(R, d.tileId, d.srv)); const city = cs.exists ? cs.data() : null;
  if (!city) throw new C.GameError("not-found", "no_city");
  if (city.owner === uid) throw new C.GameError("failed-precondition", "use_extinguishBase");
  await homeInKingdom(tx, R, uid, d);
  if (!(await sameAlliance(tx, R, uid, city.owner, d.srv))) throw new C.GameError("permission-denied", "not_allies");
  const r = C.decideExtinguish(city, Date.now(), { free: true }), P = await patchesRead(tx, R, d.srv, [d.tileId]);
  tx.update(cityRef(R, d.tileId, d.srv), r.cityPatch); patchPut(P, d.tileId, Object.assign({}, city, r.cityPatch)); patchesWrite(tx, P);
  return { city: r.cityPatch };
}));

// A won attack on someone's city. No friendly fire, one hit per attacker per target every 30s.
// v1969 (Dot's code review: "World PvP trusts the phone's win"): where the server has a fight referee (TEST), the SERVER re-fights the attack from the
// attacker's saved march and the defender's saved City Guard (functions/referee.js -> pvpCityFight, same rules and seed as the game). Only a win hits the
// base, and each march hits once. d = { tileId, mid, att? }: mid = the march's number; att = the march's owner when another player's game resolves the
// march of someone who is offline (default: the caller). A lost re-fight answers { lost, fight } and changes nothing. LIVE keeps the old rule until it gets an engine.
exports.hitBase = wrap(async (req, uid, R, d) => {
  const refd = Ref.has(R); let att = uid, fight = null, mkey = "";
  if (refd) {
    att = d.att == null || d.att === "" ? uid : String(d.att); if (!PID_RE.test(att)) throw new C.GameError("invalid-argument", "bad_attacker");
    const mid = Math.trunc(+d.mid); if (!(mid >= 0) || d.mid == null) throw new C.GameError("invalid-argument", "bad_march");
    const cs0 = await cityRef(R, d.tileId, d.srv).get(), city0 = cs0.exists ? cs0.data() : null;
    if (!city0) throw new C.GameError("not-found", "no_city");
    if (city0.owner === att) throw new C.GameError("failed-precondition", "own_city"); /* (the defender's own game may resolve an offline attacker's march - the server fights it) */
    const owner = String(city0.owner || ""), base = (u) => R + "players/" + u + "/";
    if (!owner) throw new C.GameError("failed-precondition", "owner_unreadable");
    const K = kingdomRoot(R, d.srv), [as, aw, os0, og, G, ov, atl, inc0, an, aix] = await Promise.all([db.doc(base(att) + "save/main").get(), walletRef(R, att).get(), db.doc(base(owner) + "save/main").get(), gearPubRef(R, owner).get(), garrisonFor(R, kingdomRoot(R, d.srv), owner), vipLevels(R, [owner]), atFor(R, kingdomRoot(R, d.srv), [att, owner]), rlIncRef(K, owner).get(), db.doc(R + "players/" + att + "/" + NAME_DOC).get(), db.doc(K + "allyindex/" + att).get()]);
    const os = { exists: os0.exists, data: () => Ref.pendingSave(R, os0.data(), rlPending(inc0, owner)) }; /* v2110: battles the owner hasn't seen yet already cost them troops */
    if (!as.exists) throw new C.GameError("failed-precondition", "attacker_unreadable");
    if (!os.exists) throw new C.GameError("failed-precondition", "owner_unreadable");
    fight = Ref.pvpFight(R, atOn(vipOn(as.data(), vipFromWallet(aw)), atl[att]), ((aw.data() || {}).govGear) || null, atOn(vipOn(os.data(), ov[owner]), atl[owner]), og.exists ? (og.data() || {}).g || null : null, owner, mid, String(d.tileId), G.list.length ? G : null); /* v1988: + the city's garrison; v1991: + real VIP levels */
    if (fight.noMarch) throw new C.GameError("failed-precondition", "no_march");
    if (fight.shield) throw new C.GameError("failed-precondition", "shielded");
    fight.owner = owner; mkey = mid + ":" + (fight.at || 0); fight.aname = lbName(an.exists ? (an.data() || {}).data : ""); fight.atag = aix.exists ? String((aix.data() || {}).tag || "").slice(0, 4) : "";
    fight.applied = (os0.data() || {}).warDef || [];
  }
  return db.runTransaction(async (tx) => {
    const cs = await tx.get(cityRef(R, d.tileId, d.srv)); const city = cs.exists ? cs.data() : null;
    if (!city) throw new C.GameError("not-found", "no_city");
    if (city.owner === att) throw new C.GameError("failed-precondition", "own_city");
    if (fight && city.owner !== fight.owner) throw new C.GameError("aborted", "city_changed");
    await homeInKingdom(tx, R, uid, d);
    if (city.owner && !String(city.owner).startsWith("bot_") && await sameAlliance(tx, R, att, city.owner, d.srv)) throw new C.GameError("failed-precondition", "ally_city");
    const limRef = db.doc(R + "players/" + att + "/wallet/hits_" + (d.srv && d.srv !== "server0" ? d.srv + "_" : "") + C.cityDocId(d.tileId));
    const lim = await tx.get(limRef), ld = lim.exists ? lim.data() || {} : {};
    if (!fight) { /* LIVE (no referee yet): the old rule */
      C.checkHitCooldown(ld.at || 0, Date.now());
      const now = Date.now(), r = C.decideHit(city, now), P = await patchesRead(tx, R, d.srv, [d.tileId]);
      tx.update(cityRef(R, d.tileId, d.srv), r.cityPatch); tx.set(limRef, { at: now }); patchPut(P, d.tileId, Object.assign({}, city, r.cityPatch)); patchesWrite(tx, P);
      return { before: r.before, after: r.after, zeroed: r.zeroed, city: r.cityPatch };
    }
    /* v2110 (Harley 28 Dec: real losses): every battle counts, won or lost. One march = one battle: its answer is kept, so asking again (a closed game, a lost
       answer, another player's game resolving it) gets the same one and nobody loses troops twice. */
    const K = kingdomRoot(R, d.srv), owner = fight.owner, bot = owner.startsWith("bot_"), fref = db.doc(R + "players/" + att + "/wallet/fights"), fkey = (d.srv || "server0") + ":" + mkey;
    const fs = await tx.get(fref), fl = (fs.exists && Array.isArray(fs.data().l) ? fs.data().l : []).slice(), old = fl.filter((x) => x.k === fkey)[0];
    if (old) return Object.assign({ dup: true }, JSON.parse(old.r));
    const now = Date.now(), cooling = ld.at && now - ld.at < C.HIT_COOLDOWN_MS, hits = fight.win && !cooling, gars = bot ? [] : Object.keys(fight.dBy || {}).filter((u) => u !== owner);
    const [bs, inc, gs, gincs] = await Promise.all([bot && hits ? tx.get(db.doc(R + "players/" + owner + "/save/main")) : null, bot ? null : tx.get(rlIncRef(K, owner)), gars.length ? tx.get(db.doc(K + "garrison/" + owner)) : null, Promise.all(gars.map((u) => tx.get(rlIncRef(K, u))))]); /* v1971: a bot's resources */
    const r = hits ? C.decideHit(city, now) : null, P = hits ? await patchesRead(tx, R, d.srv, [d.tileId]) : null, out = { fight: slimFight(fight) };
    if (hits) {
      tx.update(cityRef(R, d.tileId, d.srv), r.cityPatch); tx.set(limRef, { at: now, m: (Array.isArray(ld.m) ? ld.m : []).concat([mkey]).slice(-30) }); patchPut(P, d.tileId, Object.assign({}, city, r.cityPatch)); patchesWrite(tx, P);
      Object.assign(out, { before: r.before, after: r.after, zeroed: r.zeroed, city: r.cityPatch });
      if (bs && bs.exists && (bs.data() || {}).stashCap) { const L = C.decideBotLoot(bs.data(), now); if (Object.keys(L.loot).length) { tx.update(db.doc(R + "players/" + owner + "/save/main"), L.patch); out.loot = L.loot; out.rcpt = receipt(tx, R, att, L.loot, "bot_raid"); } } /* 10% of what is there, to the march's owner */
    } else if (fight.win) out.hitErr = "hit_cooldown"; else out.lost = true;
    if (!bot) { /* the defenders' side: their own games book the losses from this (warDefReports) */
      const res = { v: 2, win: !!fight.win, at: now, ap: fight.ap | 0, dp: fight.dp | 0, aLeft: fight.aLeft | 0, dLeft: fight.dLeft | 0, undefended: !!fight.undefended, def: Object.keys(fight.dBy || {}), hit: r ? { before: r.before, after: r.after, zeroed: r.zeroed } : null, losses: fight.dBy || {}, dArmy: fight.dArmy || {} };
      const e = { solo: true, by: att, tag: fight.atag, lname: fight.aname, tile: String(d.tileId), owner, sent: C.sgArmyTotal(fight.sent || {}), at: now, done: true, res }, id = "b_" + att.slice(0, 10) + "_" + mkey.replace(":", "_");
      rlIncPut(tx, K, owner, inc, id, e, now, fight.applied); garHit(tx, K, owner, gs, gars, gincs, fight.dBy, id, Object.assign({}, e, { gar: true, oname: lbName(city.pn) }), now);
    }
    tx.set(fref, { l: fl.filter((x) => now - x.t < 3 * 86400000).concat([{ k: fkey, t: now, r: JSON.stringify(out) }]).slice(-20) });
    return out;
  });
}, { memory: "512MiB", timeoutSeconds: 60 });
const slimFight = (f) => ({ win: !!f.win, ap: f.ap | 0, dp: f.dp | 0, aLeft: f.aLeft | 0, dLeft: f.dLeft | 0, undefended: !!f.undefended, garrison: f.garrison | 0, cas: f.cas || {}, dCas: f.dCas || {}, dArmy: f.dArmy || {} }); /* v2110: + casualties per troop type (the game splits them: killed / wounded / walked home) */

// Admin only: add or remove gems (testing now, pack purchases later).
exports.adminGrantGems = wrap(async (req, uid, R, d) => {
  if (!isAdmin(uid, req)) throw new HttpsError("permission-denied", "admin only");
  const target = String(d.uid || ""), amount = Math.trunc(+d.amount || 0);
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(target) || !amount || Math.abs(amount) > 1e7) throw new HttpsError("invalid-argument", "bad uid/amount");
  return db.runTransaction(async (tx) => {
    const ws = await tx.get(walletRef(R, target)), before = (ws.data() || {}).gems || 0, gems = Math.max(0, before + amount);
    tx.set(walletRef(R, target), { gems }, { merge: true }); ledger(tx, R, target, "gems", gems - before, gems, "admin_grant", String(d.note || "").slice(0, 200), uid);
    tx.set(db.collection(R + "adminlog").doc(), { by: uid, uid: target, amount, at: Date.now() });
    return { gems };
  });
});

// Admin only: set a player's wallet outright (used once when moving an existing save across).
exports.adminSetWallet = wrap(async (req, uid, R, d) => {
  if (!isAdmin(uid, req)) throw new HttpsError("permission-denied", "admin only");
  const target = String(d.uid || ""), gems = Math.trunc(+d.gems), lvl = Math.trunc(+d.lvl);
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(target) || !(gems >= 0) || !(lvl >= 0)) throw new HttpsError("invalid-argument", "bad values");
  return db.runTransaction(async (tx) => {
    const ws = await tx.get(walletRef(R, target)), before = (ws.data() || {}).gems || 0;
    tx.set(walletRef(R, target), { gems, lvl, lvlAt: Date.now() }, { merge: true });
    ledger(tx, R, target, "gems", gems - before, gems, "admin_set", "level " + lvl, uid);
    tx.set(db.collection(R + "adminlog").doc(), { by: uid, uid: target, setWallet: { gems, lvl }, at: Date.now() });
    return { gems, lvl };
  });
});

// Admin (v977): copy card text into the shared card catalog (assetitems/cardcatalog) - only EMPTY slots are filled, nothing is
// overwritten, nobody's save is touched. { cards: [{ name, type, effect, narrative }] } (e.g. the cards of the old claude.ai save file).
exports.adminCardCatalog = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  if (!Array.isArray(d.cards) || d.cards.length > 60) throw new HttpsError("invalid-argument", "cards must be a list");
  const ref = db.doc(R + "assetitems/cardcatalog"), cur = await ref.get();
  const m = C.mergeCardCatalog(cur.exists ? cur.data().cards : [], d.cards), now = Date.now();
  await ref.set({ cards: m.cards, ts: now });
  await db.collection(R + "adminlog").add({ by: uid, cardCatalog: { filled: m.filled, drop: m.drop }, at: now });
  return { ok: true, filled: m.filled, drop: m.drop, names: m.cards.map((c) => c.name) };
});

// Admin: import a save into the caller's OWN account (Harley moving his claude.ai owner save into Firebase). Two kinds of call:
//  part "save":   { save, gems } -> backs up the current save to save/backup_<time>, writes the merged save, sets wallet gems + paid level
//  part "assets": { assets: { key: { data, ts } } } -> writes players/<uid>/assetitems/<key> and adds the keys to the art index
exports.adminImportSave = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const base = R + "players/" + uid + "/";
  if (d.part === "save") {
    const cur = await db.doc(base + "save/main").get(), current = cur.exists ? cur.data() : null;
    const gems = d.gems == null ? null : Math.trunc(+d.gems); if (gems != null && !(gems >= 0 && gems <= 1e9)) throw new HttpsError("invalid-argument", "bad gems");
    const merged = C.prepareImportSave(d.save, current, gems), now = Date.now();
    const lvl = Math.max(0, C.globalLevel(+((merged.idle || {}).chapter) || 1, +((merged.idle || {}).levelNum) || 1) - 1);
    if (current) await db.doc(base + "save/backup_" + now).set({ save: current, at: now, by: uid });
    await db.doc(base + "save/main").set(merged);
    if (gems != null) await db.runTransaction(async (tx) => {
      const ws = await tx.get(walletRef(R, uid)), before = (ws.data() || {}).gems || 0;
      tx.set(walletRef(R, uid), { gems, lvl, lvlAt: now }, { merge: true });
      ledger(tx, R, uid, "gems", gems - before, gems, "admin_import", "save import", uid);
    });
    await db.collection(R + "adminlog").add({ by: uid, importSave: { backup: current ? "backup_" + now : null, gems, lvl, kept: C.IMPORT_KEEP }, at: now });
    return { ok: true, backup: current ? "backup_" + now : null, gems, lvl, th: ((merged.buildings || {}).townhall || {}).level || 0 };
  }
  if (d.part === "assets") {
    const assets = d.assets || {}, keys = Object.keys(assets);
    if (!keys.length || keys.length > 60) throw new HttpsError("invalid-argument", "1-60 items per call");
    const batch = db.batch();
    keys.forEach((k) => {
      if (!/^[A-Za-z0-9_.-]{1,120}$/.test(k)) throw new HttpsError("invalid-argument", "bad key " + k);
      const a = assets[k] || {}, data = typeof a.data === "string" ? a.data : null; if (data == null || data.length > 900000) throw new HttpsError("invalid-argument", "bad item " + k);
      batch.set(db.doc(base + "assetitems/" + k), { data, ts: Math.trunc(+a.ts) || Date.now() });
    });
    const idx = await db.doc(base + "assets/overrides_index").get(), have = (idx.exists && idx.data().keys) || [];
    batch.set(db.doc(base + "assets/overrides_index"), { keys: Array.from(new Set(have.concat(keys))) });
    await batch.commit();
    return { ok: true, written: keys.length };
  }
  throw new HttpsError("invalid-argument", "part must be save or assets");
});

// Move my city to another tile. Done on the server so damage and fire move with it (teleporting can't be used as a free repair).
exports.relocateCity = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const fromRef = cityRef(R, d.from, d.srv), toRef = cityRef(R, d.to, d.srv);
  if (fromRef.path === toRef.path) throw new C.GameError("invalid-argument", "same_tile");
  const [fs, ts] = await Promise.all([tx.get(fromRef), tx.get(toRef)]);
  const from = fs.exists ? fs.data() : null; ownCityCheck(from, uid);
  if (ts.exists && ts.data() && ts.data().owner) throw new C.GameError("failed-precondition", "taken");
  const moved = { owner: uid, claimedAt: Date.now() };
  ["hp", "hpT", "burnLeft", "raidedAt", "sk", "pn", "sh"].forEach((k) => { if (from[k] !== undefined) moved[k] = from[k]; });
  const P = await patchesRead(tx, R, d.srv, [d.from, d.to]);
  tx.set(toRef, moved); tx.delete(fromRef); patchPut(P, d.from, null); patchPut(P, d.to, moved); patchesWrite(tx, P);
  return { ok: true };
}));

// v1972: my name on my base (shown on the map after my alliance tag). The game sends it after signing in and whenever the name changes.
exports.setBaseName = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const ref = cityRef(R, d.tileId, d.srv), cs = await tx.get(ref), city = cs.exists ? cs.data() : null, pn = C.baseName(d.name);
  if (!city || city.owner !== uid) throw new C.GameError("failed-precondition", "not_your_city");
  if (!pn) throw new C.GameError("invalid-argument", "bad_name");
  if (city.pn === pn) return { pn, same: true };
  const P = await patchesRead(tx, R, d.srv, [d.tileId]); tx.update(ref, { pn }); patchPut(P, d.tileId, Object.assign({}, city, { pn })); patchesWrite(tx, P);
  return { pn };
}));
/* v2203: my Peace Shield on my base, so other players see it on the map. Read from my SAVED game (the same number the attack check uses), never from the request. Returns what was written. */
exports.setCityShield = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const ref = cityRef(R, d.tileId, d.srv), [cs, sv] = await Promise.all([tx.get(ref), tx.get(rlSaveRef(R, uid))]), city = cs.exists ? cs.data() : null; ownCityCheck(city, uid);
  const su = Math.round(+((sv.exists && sv.data()) || {}).shieldUntil || 0), sh = su > Date.now() ? Math.min(su, Date.now() + 60 * 86400000) : 0;
  if ((city.sh || 0) === sh) return { sh, same: true };
  const P = await patchesRead(tx, R, d.srv, [d.tileId]); tx.update(ref, { sh }); patchPut(P, d.tileId, Object.assign({}, city, { sh })); patchesWrite(tx, P);
  return { sh };
}));
/* v1081: in patch mode the game claims, gives up and re-skins its base through the server, so the patch lists stay right (patches are server-written only). */
const SKIN_RE = /^[a-z0-9_-]{1,24}$/;
exports.claimCity = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const ref = cityRef(R, d.tileId, d.srv), cs = await tx.get(ref), cur = cs.exists ? cs.data() : null;
  if (cur && cur.owner && cur.owner !== uid) throw new C.GameError("failed-precondition", "taken");
  if (cur && cur.owner === uid) return { ok: true, already: true };
  const P = await patchesRead(tx, R, d.srv, [d.tileId]), city = { owner: uid, claimedAt: Date.now() };
  if (d.sk && SKIN_RE.test(String(d.sk))) city.sk = String(d.sk);
  if (C.baseName(d.name)) city.pn = C.baseName(d.name); /* v1972: my name on the map */
  tx.set(ref, city); patchPut(P, d.tileId, city); patchesWrite(tx, P);
  return { ok: true };
}));
exports.releaseCity = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const ref = cityRef(R, d.tileId, d.srv), cs = await tx.get(ref), city = cs.exists ? cs.data() : null;
  if (!city) return { ok: true }; ownCityCheck(city, uid);
  if (["hp", "hpT", "burnLeft", "raidedAt"].some((k) => city[k] !== undefined)) throw new C.GameError("failed-precondition", "damaged"); /* same as the rules: a damaged base can't just be dropped */
  const P = await patchesRead(tx, R, d.srv, [d.tileId]); tx.delete(ref); patchPut(P, d.tileId, null); patchesWrite(tx, P);
  return { ok: true };
}));
exports.setCitySkin = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  if (!SKIN_RE.test(String(d.sk || ""))) throw new C.GameError("invalid-argument", "bad_skin");
  const ref = cityRef(R, d.tileId, d.srv), cs = await tx.get(ref), city = cs.exists ? cs.data() : null; ownCityCheck(city, uid);
  const P = await patchesRead(tx, R, d.srv, [d.tileId]); tx.update(ref, { sk: String(d.sk) }); patchPut(P, d.tileId, Object.assign({}, city, { sk: String(d.sk) })); patchesWrite(tx, P);
  return { ok: true };
}));
/* Admin: rebuild a kingdom's patch lists from its bases (after Dev Tools bot tools write bases directly, or as a check). Returns what changed. */
exports.adminRebuildPatches = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req); if (!patchesOn(R)) throw new C.GameError("failed-precondition", "patches are TEST only for now");
  return rebuildPatches(R, d.srv);
});
async function rebuildPatches(R, srv) {
  const K = kingdomRoot(R, srv), cs = await db.collection(K + "cities").get(), ps = await db.collection(K + "patches").get();
  const want = C.buildPatches(cs.docs.map((x) => ({ id: x.id, data: x.data() }))), have = {}; ps.docs.forEach((x) => { have[x.id] = (x.data() || {}).b || {}; });
  let wrote = 0, removed = 0, fixed = 0; const ops = [], now = Date.now();
  Object.keys(want).forEach((pid) => { if (JSON.stringify(want[pid]) !== JSON.stringify(have[pid] || null)) { ops.push([db.doc(K + "patches/" + pid), { b: want[pid], t: now }]); wrote++; if (have[pid]) fixed++; } });
  Object.keys(have).forEach((pid) => { if (!want[pid]) { ops.push([db.doc(K + "patches/" + pid), null]); removed++; } });
  for (let i = 0; i < ops.length; i += 400) { const batch = db.batch(); ops.slice(i, i + 400).forEach(([r, v]) => { if (v) batch.set(r, v); else batch.delete(r); }); await batch.commit(); } /* a batch takes at most 500 writes */
  return { bases: cs.docs.length, patches: Object.keys(want).length, wrote, fixed, removed };
}

// ---- purchases ----
// Delivers a paid pack exactly once per payment receipt: purchases/<provider>_<receipt> + wallet + ledger, all in one transaction.
// For now only an admin can call it (testing, or fixing a payment that didn't come through). When a payment provider is connected,
// its server-to-server webhook will call the same deliverPurchase() after verifying the payment.
/* v943: packs live in <root>packs/<id> (made in the admin panel); packs.json keeps the built-in test pack. */
async function loadPack(R, packId) {
  const id = String(packId || "").replace(/[^A-Za-z0-9_-]/g, ""); if (!id) return null;
  const s = await db.doc(R + "packs/" + id).get(); if (s.exists) return s.data();
  return PACKS[id] && id[0] !== "_" ? PACKS[id] : null;
}
async function allPacks(R) {
  const out = {}; Object.keys(PACKS).forEach((k) => { if (k[0] !== "_") out[k] = Object.assign({ builtIn: true, shop: false, mail: false, active: true }, PACKS[k]); });
  const qs = await db.collection(R + "packs").get(); qs.docs.forEach((d) => { out[d.id] = d.data(); });
  return out;
}
async function deliverPurchase(R, uid, packId, provider, receiptId, by) {
  const id = C.purchaseId(provider, receiptId), pref = db.doc(R + "purchases/" + id), pack = await loadPack(R, packId);
  const lo = pack && pack.grant ? ((await liveopsConfig(R)) || C.normalizeLiveops({})) : null; /* v1635: cards / Season Pass premium */
  const shop = await shopConfig(R, null), points = pack ? (((shop.tiers || {})[pack.tier || 0] || {}).points || 0) : 0; /* v945: top-up points */
  if (pack && pack.limit) { /* v943: buy limits (once ever, or N per day/week/month) */
    const ex = await pref.get();
    if (!ex.exists) {
      const qs = await db.collection(R + "purchases").where("uid", "==", uid).get();
      const mine = qs.docs.map((d) => d.data()).filter((r) => r.pack === packId);
      if (C.packBuysLeft(pack, mine, Date.now()) <= 0) throw new C.GameError("failed-precondition", "buy limit reached for " + (pack.name || packId), { resetsAt: C.limitPeriodEnd(pack.reset, Date.now()) });
    }
  }
  const done = await db.runTransaction(async (tx) => {
    const [ps, ws] = await Promise.all([tx.get(pref), tx.get(walletRef(R, uid))]);
    const r = C.decidePurchase(ps.exists ? ps.data() : null, pack, packId, ws.data(), uid, Date.now());
    if (r.dup) return { dup: true, id, record: r.record };
    const rec = C.fillPrice(Object.assign({ provider, receiptId: String(receiptId) }, r.record), shop.tiers); /* v2178: + the price */ if (by) rec.deliveredBy = by;
    if (Object.keys(r.others).length) { /* resources, shards etc. live in the player's save: they arrive as a mail to claim */
      const mref = mailCol(R, uid).doc(); rec.mailId = mref.id;
      tx.set(mref, C.makeMail("🛒 " + (pack.name || packId), "Thanks for your purchase! Here are your items.", r.others, "shop", Date.now(), "system"));
    }
    rec.points = points; const wd = ws.data() || {}, wpatch = {};
    if (r.first) wpatch.gemFirst = Object.assign({}, wd.gemFirst, { [packId]: Date.now() }); /* v2163: this size's 2X is used up */
    if (r.add > 0) { wpatch.gems = r.gems; ledger(tx, R, uid, "gems", r.add, r.gems, "purchase", id, by); }
    if (points > 0) { wpatch.topup = C.addTopup(wd.topup, shop.topups, points, Date.now()); } /* the purchase record keeps .points */
    if (pack.grant) { Object.assign(wpatch, C.applyGrant(wd, pack.grant, lo, Date.now())); rec.grant = pack.grant; } /* v1635: Weekly / Monthly Card days, Season Pass premium */
    tx.set(pref, rec); if (Object.keys(wpatch).length) tx.set(walletRef(R, uid), wpatch, { merge: true });
    return { dup: false, id, gems: r.gems, record: rec };
  });
  if (!done.dup && points > 0) await soBump(R, uid, { top: points }); /* v2118 */
  return done;
}
exports.adminDeliverPurchase = wrap(async (req, uid, R, d) => {
  if (!isAdmin(uid, req)) throw new HttpsError("permission-denied", "admin only");
  const target = String(d.uid || ""); if (!/^[A-Za-z0-9_-]{6,128}$/.test(target)) throw new HttpsError("invalid-argument", "bad uid");
  return deliverPurchase(R, target, String(d.pack || ""), String(d.provider || "manual"), String(d.receiptId || ""), uid);
});
// v945: a player claims a top-up milestone they've reached. Gems go to the wallet, everything else arrives by mail (like packs).
exports.claimTopup = wrap(async (req, uid, R, d) => {
  const shop = await shopConfig(R, null), ladder = (shop.topups || []).find((l) => l.id === String(d.ladder || "")), idx = Math.trunc(+d.idx);
  return db.runTransaction(async (tx) => {
    const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {};
    const r = C.decideTopupClaim(wd.topup, ladder, idx, Date.now());
    if (r.dup) return { dup: true, topup: wd.topup || null, gems: wd.gems || 0 };
    const patch = { topup: r.topup }, gems = Math.trunc(r.items.gems || 0), others = {}; Object.keys(r.items).forEach((k) => { if (k !== "gems") others[k] = r.items[k]; });
    let g = wd.gems || 0; if (gems > 0) { g += gems; patch.gems = g; ledger(tx, R, uid, "gems", gems, g, "topup_reward", ladder.id + "#" + idx); }
    if (Object.keys(others).length) tx.set(mailCol(R, uid).doc(), C.makeMail("🏆 " + ladder.name + " reward", "You reached " + ladder.tiers[idx].points.toLocaleString() + " top-up points!", others, "topup", Date.now(), "system"));
    tx.set(walletRef(R, uid), Object.assign(patch, gkPut(wd, d.gk)), { merge: true });
    return { dup: false, topup: r.topup, gems: g, items: r.items };
  });
});
// v1231: Daily Tasks gems (see core decideDailyClaim). d = { kind: "task" | "chest", id }
// v1995: or d.list = [{ kind, id }] (up to 20, tasks before the chest) - everything the game has waiting goes in ONE call; each gets its own result
// ({ kind, id, ok, dup?, added?, err? }) so a task that isn't done in the saved game yet doesn't block the others.
exports.claimDaily = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const one = !Array.isArray(d.list), now = Date.now(), day = Math.floor(now / 86400000);
  const list = (one ? [{ kind: d.kind, id: d.id }] : d.list.slice(0, 20)).map((x) => ({ kind: String((x && x.kind) || ""), id: String((x && x.id) || "") }))
    .sort((a, b) => (a.kind === "chest" ? 1 : 0) - (b.kind === "chest" ? 1 : 0));
  const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {};
  let save = null, fan = 0;
  if (Ref.has(R) && list.some((x) => x.kind === "task")) { /* v1970: the task must be done in the saved game today (Arena: and 3 server fight tickets) */
    const [sv, fs] = await Promise.all([tx.get(db.doc(R + "players/" + uid + "/save/main")), tx.get(fightRef(R, uid))]), f = fs.data() || {};
    save = sv.data() || {}; fan = f.ad === C.arenaKeys(now).d ? f.an || 0 : 0;
  }
  let daily = wd.daily, g = wd.gems || 0, added = 0, wrote = false, hk = 0; const results = [];
  for (const x of list) {
    try {
      if (save && x.kind === "task" && !C.dailyTaskDone(save, x.id, now, fan)) { const cur = daily && daily.t; if (!(cur && daily.d === day && cur.indexOf(x.id) >= 0)) throw new C.GameError("failed-precondition", "not_done"); }
      const r = C.decideDailyClaim(daily, x.kind, x.id, now); daily = r.daily;
      if (r.dup) { results.push({ kind: x.kind, id: x.id, ok: true, dup: true }); continue; }
      g += r.gems; added += r.gems; wrote = true; ledger(tx, R, uid, "gems", r.gems, g, "daily_" + x.kind, x.id || "chest");
      if (r.keys) { hk += r.keys; ledger(tx, R, uid, "hero_keys", r.keys, Math.max(0, Math.floor(wd.hero_keys || 0)) + hk, "daily_" + x.kind, x.id || "chest"); } /* v2128 */
      results.push({ kind: x.kind, id: x.id, ok: true, added: r.gems });
    } catch (e) { if (one || !(e instanceof C.GameError)) throw e; results.push({ kind: x.kind, id: x.id, ok: false, err: e.message }); }
  }
  if (wrote) tx.set(walletRef(R, uid), Object.assign({ gems: g, daily }, hk ? { hero_keys: Math.max(0, Math.floor(wd.hero_keys || 0)) + hk } : {}), { merge: true });
  if (one) return results[0].dup ? { dup: true, gems: g, daily } : { dup: false, gems: g, added, daily };
  return { gems: g, added, daily: daily || null, results };
}));
// Mark a purchase refunded / charged back. Records it (and who did it); what to do about the gems is your call, so nothing is taken back automatically.
/* v2178: a refund, chargeback or repayment. The admin console calls it now; a payment provider's refund notice will call the same function. */
async function applyRefund(R, id, status, mode, note, by) {
  const pref = db.doc(R + "purchases/" + id), now = Date.now(), tiers = (await shopConfig(R, null)).tiers;
  const out = await db.runTransaction(async (tx) => {
    const ps = await tx.get(pref), rec = ps.exists ? C.fillPrice(ps.data(), tiers) : null; if (!rec) throw new C.GameError("not-found", "no such purchase");
    const u = validUid(rec.uid), wref = walletRef(R, u), bref = db.doc(R + "bans/" + u), [ws, bs] = await Promise.all([tx.get(wref), tx.get(bref)]);
    const r = C.decideRefund(rec, id, ws.exists ? ws.data() : {}, status, mode, now), patch = Object.assign({ statusAt: now, statusBy: String(by || ""), statusNote: String(note || "").slice(0, 300) }, r.patch);
    const lock = ADMIN_UIDS.indexOf(u) !== -1 ? undefined : C.refundLock(r.owed, bs.exists ? bs.data() : null, now, by);
    tx.update(pref, patch); tx.set(wref, { owed: r.owed, refundPass: r.refundPass }, { merge: true });
    if (lock === null) tx.delete(bref); else if (lock) tx.set(bref, lock);
    if (r.firstPass) tx.set(mailCol(R, u).doc(), C.makeMail("Your refund", "Your refund for " + (rec.packName || rec.pack) + " went through. No hard feelings - your kingdom stays open and you keep what you got.\n\nThis works once. If another purchase is refunded, the account is locked until it is paid back.", {}, String(by || ""), now, "system"));
    return { uid: u, purchase: Object.assign({}, rec, patch), pass: r.pass, owed: r.owed, locked: !!(lock && lock.refund), unlocked: lock === null || !!(lock && !lock.refund) };
  });
  delete banCache[R + out.uid];
  await secAudit(R, by, "purchase_" + status, out.uid, { note: String(note || "").slice(0, 300), purchase: id, pass: out.pass, locked: out.locked });
  return out;
}
exports.adminMarkPurchase = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const status = String(d.status || ""); if (C.REFUND_STATUS.indexOf(status) === -1) throw new HttpsError("invalid-argument", "bad status");
  const r = await applyRefund(R, String(d.id || "").replace(/[^A-Za-z0-9_-]/g, "-"), status, d.mode === "pass" || d.mode === "lock" ? d.mode : "auto", d.note, uid);
  return Object.assign({}, r.purchase, { pass: r.pass, owed: r.owed, locked: r.locked, unlocked: r.unlocked });
});

// ---- v1594: Arena event leaderboards (per kingdom; daily + weekly). The game sends the points of each Arena win; capped per call and per day. ----
const lbCol = (K, per, key) => db.collection(K + "arenalb/" + per + key + "/p");
function lbName(n) { return String(n || "").replace(/[<>]/g, "").trim().slice(0, 24) || "Governor"; }
// v1970 (Dot's code review #5: "Arena points and Boss Rush damage are whatever the game reports"): on TEST every Arena / Boss Rush fight starts with
// a ticket from here - the server's seed, the opponent as it was when the fight began, a Boss Rush try - and the report names the ticket: the server
// fights it again from the saved game (functions/referee.js -> arenaFight, the game's own fight) and only ITS result counts. One ticket at a time,
// used once. players/<uid>/wallet/fight { id, seed, at, kind, opp, pts (my Arena points when it began), bd / bn (Boss Rush tries today) }
const fightRef = (R, uid) => db.doc(R + "players/" + uid + "/wallet/fight"), FT_RE = /^[a-z0-9]{10,32}$/;
const rid = (n) => { let x = ""; while (x.length < n) x += Math.random().toString(36).slice(2); return x.slice(0, n); };
function fightOpp(o) { /* the Arena opponent the game shows (a bot from its ladder or a quick match) - plain data, sane sizes */
  if (!o || typeof o !== "object" || Array.isArray(o)) throw new C.GameError("invalid-argument", "bad_opponent");
  const j = JSON.stringify(o); if (j.length > 40000) throw new C.GameError("invalid-argument", "bad_opponent");
  const p = JSON.parse(j); if (!Array.isArray(p.roster) || p.roster.length > 5 || p.roster.some((k) => typeof k !== "string") || !p.heroes || typeof p.heroes !== "object") throw new C.GameError("invalid-argument", "bad_opponent");
  p.townhallLevel = Math.max(1, Math.min(60, Math.trunc(+p.townhallLevel || 1))); p.points = Math.max(0, Math.min(1e7, Math.trunc(+p.points || 0))); delete p.kaiju; delete p.kaijuTest; return p;
}
const fightSize = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(+v || 0)));
/* ---- v2100: the Arena season (rules: C.ARENA_RULES). <K>arenalb/s<week>/p/<owner> { pts, sk, name, tag, pw, bot, n / w (attacks / wins this week), ad / an
   (last attack day, attacks that day), dd / dl (day, points-losing defences that day), log (the last 20 defences) } for bots and players alike.
   <K>arenalb/meta { d: the open UTC day, lock, bw: the week the bots are entered for }. Prizes: when a new day is seen first, the day before is closed - everybody's
   rank is written to arenalb/d<day>/p/<uid> (and w<week> on a Monday) for players who attacked, and claimArenaRank pays from that. No score can change
   before the day is closed (every change checks meta.d), so the ranks are exactly those at the end of the day. ---- */
const seaCol = (K, w) => lbCol(K, "s", w), arMeta = (K) => db.doc(K + "arenalb/meta"), arTag = (t) => String(t || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 4);
async function arenaOpen(K, now) {
  const today = C.arenaKeys(now).d;
  for (let i = 0; i < 25; i++) {
    const r = await db.runTransaction(async (tx) => { const s = await tx.get(arMeta(K)), m = s.data() || {}; if (!s.exists || m.d == null) { tx.set(arMeta(K), { d: today, lock: 0 }, { merge: true }); return { ok: true }; }
      if (m.d >= today) return { ok: true, bw: m.bw }; if (m.lock && Date.now() - m.lock < 60e3) return { wait: true }; tx.set(arMeta(K), { lock: Date.now() }, { merge: true }); return { close: m.d }; });
    if (r.ok) return r;
    if (r.close != null) { await arenaClose(K, r.close, today); await arMeta(K).set({ d: today, lock: 0 }, { merge: true }); return { ok: true }; }
    await new Promise((res) => setTimeout(res, 800));
  }
  throw new C.GameError("unavailable", "The Arena is counting yesterday's ranks - try again in a moment.");
}
async function arenaClose(K, day, today) {
  const week = (d) => Math.floor((d + 3) / 7), w = week(day), q = await seaCol(K, w).get(), ops = [];
  q.docs.map((x) => Object.assign({ id: x.id }, x.data())).sort((a, b) => (b.sk || b.pts || 0) - (a.sk || a.pts || 0)).forEach((r, i) => { if (r.bot) return;
    const v = { pts: r.pts, sk: r.sk || r.pts, rank: i + 1, fin: true, name: r.name || "Governor", tag: r.tag || "" };
    if (r.ad === day && r.an > 0) ops.push([lbCol(K, "d", day).doc(r.id), Object.assign({ n: r.an }, v)]); if (week(today) !== w && r.n > 0) ops.push([lbCol(K, "w", w).doc(r.id), Object.assign({ n: r.n }, v)]); });
  for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach(([ref, v]) => b.set(ref, v, { merge: true })); await b.commit(); }
}
async function arenaSeedBots(K, w, now, mark) { mark = mark || "bw"; /* v2107: mark "bn" = next week's list, made a day early */ /* every bot of this kingdom is in this week's ranking (once a week, and again after a reset / rename / level-up) */
  const m = (await arMeta(K).get()).data() || {}; if (m[mark] === w) return; const [cs, is] = await Promise.all([botsRef(K, "config").get(), botsRef(K, "index").get()]), list = (cs.data() || {}).on && Array.isArray((is.data() || {}).list) ? is.data().list : [];
  if (list.length) { const have = {}; (await seaCol(K, w).where("bot", "==", true).get()).docs.forEach((x) => { have[x.id] = 1; });
    for (let i = 0; i < list.length; i += 400) { const b = db.batch(); list.slice(i, i + 400).forEach((x) => b.set(seaCol(K, w).doc(x.o), Object.assign({ name: String(x.n || "Governor").slice(0, 24), tag: arTag(x.t), pw: x.ap || x.p || 0, bot: true }, have[x.o] ? {} : { pts: C.ARENA_RULES.start, sk: C.ARENA_RULES.start + Math.random() * 0.9, n: 0, w: 0, at: now }), { merge: true })); await b.commit(); } }
  await arMeta(K).set({ [mark]: w }, { merge: true });
}
async function arenaMine(R, K, w, uid, d, now) { /* my score doc, made (or its name / power brought up to date) from my saved game */
  const ref = seaCol(K, w).doc(uid), s = await ref.get(), me = s.data() || null, up = {}, name = d.name != null ? lbName(d.name) : null, tag = d.name != null ? arTag(d.tag) : null;
  if (name != null && (!me || me.name !== name)) up.name = name; if (tag != null && (!me || (me.tag || "") !== tag)) up.tag = tag;
  if (!me || !(me.pw > 0) || me.pv !== 3) { /* v2107: it loads the whole game engine, so not when the ladder is looked at; v2123: nor for the list - arenaSettle does it after a fight */ const sv = await db.doc(R + "players/" + uid + "/save/main").get(); if (sv.exists) { up.pw = Ref.arenaPower(R, sv.data()); up.pwAt = now; up.pv = 3; } /* v2127: battle power (pv 2), was the total; v2225: pv 3 = the real strength, bonuses included */ }
  if (!me) return db.runTransaction(async (tx) => { const s2 = await tx.get(ref); if (s2.exists) return s2.data(); const v = Object.assign({ name: "Governor", tag: "", pw: 0, bot: false, pts: C.ARENA_RULES.start, sk: C.arenaSortKey("w", w, C.ARENA_RULES.start, now), n: 0, w: 0, at: now }, up); tx.set(ref, v); return v; });
  if (Object.keys(up).length) await ref.set(up, { merge: true }); return Object.assign(me, up);
}
async function arenaNear(K, w, me, uid) { /* the 40 scores around mine */
  const [a, b] = await Promise.all([seaCol(K, w).where("sk", ">=", me.sk).orderBy("sk", "asc").limit(21).get(), seaCol(K, w).where("sk", "<", me.sk).orderBy("sk", "desc").limit(20).get()]);
  return a.docs.concat(b.docs).filter((x) => x.id !== uid).map((x) => { const v = x.data(); return { o: x.id, n: v.name || "Governor", t: v.tag || "", pts: v.pts || 0, pw: v.pw || 0, bot: !!v.bot }; });
}
async function arenaGroupNew(R, K, w, me, uid, prev, near) { /* five opponents; Sentinels (made here, no score of their own) only when the kingdom has fewer than five others */
  const g = C.arenaPickFive(near || await arenaNear(K, w, me, uid), me.pw || 0, prev, Math.random).map((r) => ({ o: r.o, g: C.arenaGain(me.pts, r.pts) }));
  for (let i = 1; g.length < 5 && i <= 5; i++) { const sv = Ref.botSave(R, Math.min(3, i - 1), { owner: "sentinel" + i, power: [0, 4e5, 1e6, 2.5e6, 6e6, 12e6][i], day: [0, 1, 3, 7, 14, 25][i], name: "Sentinel" + i, aid: null, tag: "", now: Date.now() }) /* v2101: the same five for everybody */, opp = Ref.arenaDefOpp(R, sv, null, "sentinel" + i); g.push({ o: "sentinel" + i, s: { n: "Sentinel" + i, p: Ref.arenaOppPower(R, opp), opp } }); }
  return g;
}
async function arenaGroupRows(K, w, me, gl, cut) { /* what the Challenge List shows: today's points and power -> [the first `cut` opponents, the rest] */
  const real = gl.filter((x) => !x.s), sn = real.length ? await db.getAll(...real.map((x) => seaCol(K, w).doc(x.o))) : [], by = {}; real.forEach((x, i) => { by[x.o] = sn[i].data() || {}; });
  const row = (x) => { const v = x.s ? { name: x.s.n, pw: x.s.p, pts: me.pts } : by[x.o]; return { o: x.o, n: v.name || "Governor", t: v.tag || "", pw: v.pw || 0, pts: v.pts == null ? C.ARENA_RULES.start : v.pts, bot: !!v.bot, s: !!x.s, gain: x.g || C.arenaGain(me.pts, v.pts == null ? C.ARENA_RULES.start : v.pts) }; }, by2 = (a, b) => b.pts - a.pts || b.pw - a.pw; return [gl.slice(0, cut).map(row).sort(by2), gl.slice(cut).map(row).sort(by2)];
}
const arenaFree = (f, A, now) => Math.max(0, (A.refresh == null ? 5 : A.refresh) - (f.ld === C.arenaKeys(now).d ? f.lf || 0 : 0));
/* v2123 (Harley 29 Dec 2026: "very slow to refresh/load opponents" - 1.5-2.4 s, nearly all of it lookups done one after the other): the day / bots check is one read
   next to the others, my power (it loads the fight engine) is worked out after a fight instead, and the NEXT five (f.gn) are always
   made ahead and sent along - the game shows them the moment Refresh is tapped or a fight ends. */
const loC = {};
async function liveopsSoon(R) { const c = loC[R], now = Date.now(); if (c && now - c.t < 20e3 && now >= c.t) return c.v; const v = await liveopsConfig(R); loC[R] = { t: now, v }; return v; }
async function arenaSeason(R, uid, d) { /* { season } = my score, rank and defence report; { list } = my five opponents and the next five ({ refresh: 1 } = move on to the next five, free) */
  const K = kingdomRoot(R, d.srv), now = Date.now(), { w, d: day } = C.arenaKeys(now); const look = () => Promise.all([arenaMine(R, K, w, uid, d, now), liveopsSoon(R), fightRef(R, uid).get()]);
  let [mt, got] = await Promise.all([arMeta(K).get(), look()]); mt = mt.data() || {}; if (!(mt.d >= day) || mt.bw !== w) { await arenaOpen(K, now); await arenaSeedBots(K, w, now); got = await look(); } /* a new day / week, or the bots changed: first that, then my own numbers again */
  const [me, lo, fs] = got, A = (lo && lo.arena) || C.LIVE_ARENA_DEFAULT; let f = fs.data() || {};
  const above = d.season || !d.list ? seaCol(K, w).where("sk", ">", me.sk).count().get() : null, out = { w, pts: me.pts, n: me.n || 0, log: me.log || [] };
  if (d.list) {
    const none = () => new C.GameError("resource-exhausted", "no free refreshes left today"), ok = (l) => (Array.isArray(l) && l.length && f.gw === w && f.gk === K ? l : null); if (d.refresh && arenaFree(f, A, now) <= 0) { if (above) above.catch(() => {}); throw none(); }
    const cur = ok(f.gl), nxt = ok(f.gn); let gl = d.refresh ? nxt : cur || nxt, gn = !d.refresh && cur ? nxt : null;
    if (!gl || !gn) { const near = await arenaNear(K, w, me, uid), ids = (l) => (l || []).map((x) => x.o || x); if (!gl) gl = await arenaGroupNew(R, K, w, me, uid, ids(f.gl || f.gp), near); gn = await arenaGroupNew(R, K, w, me, uid, ids(gl), near); }
    const [rows] = await Promise.all([arenaGroupRows(K, w, me, gl.concat(gn), gl.length), gl === cur && gn === nxt ? null : db.runTransaction(async (tx) => { const s = await tx.get(fightRef(R, uid)), c = s.data() || {}; if (d.refresh && arenaFree(c, A, now) <= 0) throw none();
      const up = Object.assign({ gl, gn, gw: w, gk: K }, d.refresh ? { ld: day, lf: (c.ld === day ? c.lf || 0 : 0) + 1 } : {}); if (s.exists) tx.update(fightRef(R, uid), up); else tx.set(fightRef(R, uid), up); f = Object.assign({}, c, up); })]);
    out.list = rows[0]; out.next = rows[1];
  }
  if (above) out.rank = (await above).data().count + 1;
  out.last = (Array.isArray(f.lr) ? f.lr : []).filter((x) => x && now - (x.at || 0) < 2 * 86400e3); /* v2102: my last settled fights - a game that was closed during one shows it now */
  out.tries = C.arenaTries(f, A.tries || 5, now); out.free = arenaFree(f, A, now); return out;
}
/* a finished fight on both scores, in one transaction: won = the server's own fight. more(tx) = the attacker's ticket (players) */
async function arenaResult(K, uid, opp, won, more, promised) {
  for (let i = 0; i < 3; i++) { const now = Date.now(), k = C.arenaKeys(now); await arenaOpen(K, now);
    const r = await db.runTransaction(async (tx) => { const ms = await tx.get(arMeta(K)); if (((ms.data() || {}).d) !== k.d) return { again: true };
      const ar = seaCol(K, k.w).doc(uid), dr = opp ? seaCol(K, k.w).doc(opp) : null, as = await tx.get(ar), ds = dr ? await tx.get(dr) : null, done = more ? await more(tx) : null;
      const a = as.data() || { name: "Governor", tag: "", bot: false, pts: C.ARENA_RULES.start }, x = C.arenaApply(a, ds && ds.exists ? ds.data() : null, won, k.w, now, promised);
      if (done) done(x, ds && ds.exists ? ds.data() : null, a); tx.set(ar, Object.assign(as.exists ? {} : a, x.att), { merge: true }); if (x.def) tx.set(dr, x.def, { merge: true }); return { d: k.d, w: k.w, gain: x.gain, pts: x.att.pts, lost: !won, sk: x.att.sk || a.sk || 0 }; });
    if (!r.again) return r; }
  throw new C.GameError("unavailable", "try again");
}
/* v2102 (Harley 28 Dec 2026: "what happens if they lose connection here?"): Attack was pressed -> the server fights the fight NOW, uses the attack and moves
   both scores; what the player then watches is that same fight. Closing the game or losing the connection can't change or lose it. Asking twice with one ticket
   gives the same answer (lr = the last five). d: { fight: ticket, rw, rh } */
async function arenaSettle(R, uid, d) {
  const tid = String(d.fight), K0 = kingdomRoot(R, d.srv), seen = async () => { const f = (await fightRef(R, uid).get()).data() || {}, x = (Array.isArray(f.lr) ? f.lr : []).find((y) => y && y.id === tid); return x ? { f, x } : null; };
  if (!FT_RE.test(tid)) throw new C.GameError("invalid-argument", "bad_ticket");
  const max = await arenaTriesMax(R), give = (f, x, r1) => Object.assign({}, x, { r1: r1 || null, tries: C.arenaTries(f, max, Date.now()) }), old = await seen(); if (old) return Object.assign(give(old.f, old.x), { dup: true });
  const w = C.arenaKeys(Date.now()).w, [rp, ms] = await Promise.all([fightReplay(R, uid, { tid, rw: d.rw, rh: d.rh }, "arena"), seaCol(K0, w).doc(uid).get()]), K = rp.f.ok || K0, won = rp.fight.winner === "player";
  if (rp.fight.noHeroes) throw new C.GameError("failed-precondition", "no_heroes");
  const above = async (sk) => (await seaCol(K, w).where("sk", ">", sk).count().get()).data().count + 1, r0 = ms.exists ? await above(ms.data().sk || 0) : null; let nf = null, x = null;
  let r; try { r = await arenaResult(K, uid, rp.f.og || null, won, async (tx) => { const s = await tx.get(fightRef(R, uid)), f = s.data() || {}; if ((Array.isArray(f.lr) ? f.lr : []).some((y) => y && y.id === tid)) throw new C.GameError("already-exists", "dup"); const t = fightFind(f, tid); if (!t) throw new C.GameError("failed-precondition", "bad_ticket");
      return (a, def, me) => { const now = Date.now(), up = t.u ? {} : arenaUse(f, tid, max, now); if (!up) throw new C.GameError("resource-exhausted", "no_tries"); const o = t.opp || {};
        x = { id: tid, w: rp.fight.winner, won, gain: a.gain, p0: me.pts == null ? C.ARENA_RULES.start : me.pts, pts: a.att.pts, o: o.vs || "", oh: String((o.roster || [])[0] || "").slice(0, 24), on: String((def && def.name) || o.name || "Governor").slice(0, 24), ot: String((def && def.tag) || o.tag || "").slice(0, 4), op: def ? (def.pts == null ? C.ARENA_RULES.start : def.pts) : null, od: a.lost || 0, r0, at: now };
        const all = Object.assign({}, up, f.id === tid ? { id: "", opp: null } : {}, { ps: (Array.isArray(up.ps) ? up.ps : Array.isArray(f.ps) ? f.ps : []).filter((y) => y && y.id !== tid), lr: [x].concat(Array.isArray(f.lr) ? f.lr : []).slice(0, 5) }); tx.update(fightRef(R, uid), all); nf = Object.assign({}, f, all); }; }, rp.f.opp && rp.f.opp.gain); }
  catch (e) { const o2 = await seen(); if (o2) return Object.assign(give(o2.f, o2.x), { dup: true }); throw e; }
  if (won) await soBump(R, uid, { arena: 1 }); /* v2118 */
  const md = ms.exists ? ms.data() : {}, pw = !(Date.now() - (md.pwAt || 0) < 10 * 60e3) ? seaCol(K, w).doc(uid).set({ pw: Ref.arenaPower(R, rp.sv), pwAt: Date.now(), pv: 3 }, { merge: true }).catch(() => {}) : null; /* v2123: my power on the ladder, now that the engine is loaded anyway */
  const [rk] = await Promise.all([above(r.sk), pw]); return give(nf, x, rk);
}
/* the bots' own attacks (botsTick): each bot has the same number a day as a player, at its own times, five opponents from the same pool, a real fight */
async function arenaBotsAttack(R, K, list, now) {
  const k = C.arenaKeys(now), out = { fights: 0, wins: 0 }, t0 = Date.now(); if (!list.length) return out; await arenaOpen(K, now); await arenaSeedBots(K, k.w, now);
  if (C.arenaKeys(now + 86400e3).w !== k.w) await arenaSeedBots(K, k.w + 1, now, "bn"); /* v2107: Sunday - next week's ladder is ready before anybody opens it */
  const lo = (await liveopsConfig(R)) || {}, tries = ((lo.arena || C.LIVE_ARENA_DEFAULT).tries) || 5, sn = await db.getAll(...list.map((b) => seaCol(K, k.w).doc(b.o))), due = [];
  list.forEach((b, i) => { const v = sn[i].data(); if (!v) return; const left = C.arenaBotDue(b.o, k.d, tries, now) - (v.ad === k.d ? v.an || 0 : 0); for (let j = 0; j < left; j++) due.push([Math.random(), b.o]); });
  due.sort((a, b) => a[0] - b[0]); const saves = {}, load = async (o) => { if (!saves[o]) { const [s, g] = await Promise.all([db.doc(R + "players/" + o + "/save/main").get(), gearPubRef(R, o).get()]); saves[o] = { s: s.data() || null, g: g.exists ? (g.data() || {}).g || null : null }; } return saves[o]; };
  for (const [, o] of due.slice(0, 25)) { if (Date.now() - t0 > 60e3) break;
    try { const ms = await seaCol(K, k.w).doc(o).get(), me = ms.data(); if (!me) continue; const tg = C.arenaBotTarget(C.arenaPickFive(await arenaNear(K, k.w, me, o), me.pw || 0, null, Math.random), me.pw || 0); if (!tg) continue;
      const [a, b] = [await load(o), await load(tg.o)]; if (!a.s || !b.s) continue; const opp = Ref.arenaDefOpp(R, b.s, b.g, tg.o), won = opp.roster.length ? Ref.arenaFight(R, a.s, a.g, opp, "arena|" + rid(20), 430, 237, lo).winner === "player" : true;
      await arenaResult(K, o, tg.o, won); out.fights++; if (won) out.wins++; } catch (e) { out.err = String(e && e.message).slice(0, 80); } }
  return out;
}
exports.fightTicket = wrap(async (req, uid, R, d) => {
  if (d && d.warm) return { warm: true }; /* v1978: the game wakes this function when the Arena opens (its first answer after a sleep takes ~2 s) - nothing read or written */
  if (!Ref.has(R)) throw new C.GameError("failed-precondition", "no_referee");
  if (d && (d.season || d.list)) return arenaSeason(R, uid, d); /* v2100 */
  if (d && d.fight != null) return arenaSettle(R, uid, d); /* v2102 */
  /* v2096: { use: ticket } = Attack was pressed: one of today's Arena attacks is used (once per ticket). Looking at opponents only fetches tickets. */
  if (d && d.use != null) {
    const tid = String(d.use), nowU = Date.now(), max = await arenaTriesMax(R); if (!FT_RE.test(tid)) throw new C.GameError("invalid-argument", "bad_ticket");
    return db.runTransaction(async (tx) => {
      const s = await tx.get(fightRef(R, uid)), f = s.data() || {}, t = fightFind(f, tid);
      if (!t || t.u || t.kind === "boss") return { tries: C.arenaTries(f, max, nowU) };
      const up = arenaUse(f, tid, max, nowU); if (!up) throw new C.GameError("resource-exhausted", "no_tries");
      tx.update(fightRef(R, uid), up); return { tries: C.arenaTries(Object.assign({}, f, up), max, nowU) };
    });
  }
  /* v2099: { buy: "refresh", price, rq } = a new group of opponents for gems. v2097: { buy: 1, price, rq } = one more Arena attack for gems (here because this function is already awake when the Arena is open) */
  if (d && d.buy) {
    const lo = (await liveopsConfig(R)) || {}, A = lo.arena || C.LIVE_ARENA_DEFAULT, nowB = Date.now();
    return db.runTransaction(async (tx) => {
      const ws = await tx.get(walletRef(R, uid)), fs = await tx.get(fightRef(R, uid)), wd = ws.data() || {}, f = fs.data() || {}, old = rqSeen(wd, d.rq); if (old) return old;
      const ref = d.buy === "refresh", r = ref ? C.decideArenaRefresh(f, wd.gems || 0, A.rbuy, d.price, nowB) : C.decideArenaBuy(f, wd.gems || 0, A.buy, d.price, nowB), ng = ref ? Object.assign({}, r.up, { gl: Array.isArray(f.gn) && f.gn.length ? f.gn : null, gn: null, gp: (f.gl || []).map((x) => x.o) }) : r.up, out = { gems: r.gems, tries: C.arenaTries(Object.assign({}, f, r.up), A.tries || 5, nowB) };
      ledger(tx, R, uid, "gems", -r.cost, r.gems, ref ? "arena_refresh" : "arena_attack", "day" + (ref ? r.up.rd + "#" + r.up.rn : r.up.xd + "#" + r.up.xn));
      if (fs.exists) tx.update(fightRef(R, uid), ng); else tx.set(fightRef(R, uid), ng); tx.set(walletRef(R, uid), Object.assign({ gems: r.gems }, rqPut(wd, d.rq, out)), { merge: true }); return out;
    });
  }
  const kind = d.kind === "boss" ? "boss" : "arena", now = Date.now(), k = C.arenaKeys(now);
  /* v1974 (Harley: "a delay before the fight begins"): the reads in parallel, no fight engine, only my Arena points from my save (not the whole save), the
     live settings for Boss Rush and (v2096) the Arena attacks a day */
  /* v2100: an Arena opponent is one of MY five on the server (d.vs); the server builds it from their saved Arena team. The game no longer sends one. */
  let opp = null, og = null; const K = kingdomRoot(R, d.srv);
  if (kind === "arena") {
    const g0 = ((await fightRef(R, uid).get()).data() || {}), g = (Array.isArray(g0.gl) && g0.gw === k.w && g0.gk === K ? g0.gl : []).find((x) => x && x.o === String(d.vs || "")); if (!g) throw new C.GameError("failed-precondition", "pick an opponent from your list");
    if (g.s) opp = Object.assign({}, g.s.opp, { name: g.s.n }); else { const [os, gr, sd, ms] = await Promise.all([db.doc(R + "players/" + g.o + "/save/main").get(), gearPubRef(R, g.o).get(), seaCol(K, k.w).doc(g.o).get(), seaCol(K, k.w).doc(uid).get()]); if (!os.exists) throw new C.GameError("not-found", "that opponent is gone - refresh the list");
      const v = sd.data() || {}; opp = Object.assign(Ref.arenaDefOpp(R, os.data(), gr.exists ? (gr.data() || {}).g || null : null, g.o), { name: v.name || "Governor", tag: v.tag || "", points: v.pts == null ? C.ARENA_RULES.start : v.pts });
      const bp = Ref.arenaOppPower(R, opp); if (sd.exists && bp > 0 && bp !== v.pw) seaCol(K, k.w).doc(g.o).set({ pw: bp, pv: 3 }, { merge: true }).catch(() => {}); } /* v2127: the list shows what the battle shows */
    og = g.s ? null : g.o; opp.vs = g.o; opp.gain = g.g || C.arenaGain(0, 0);
  }
  const lo0 = await liveopsConfig(R);
  const lo = lo0 || {}, BR = lo.br || C.LIVE_BR_DEFAULT;
  if (kind === "boss" && !C.bossRunOpen(BR, now)) throw new C.GameError("failed-precondition", "Boss Rush isn't running");
  const pts = 0;
  return db.runTransaction(async (tx) => {
    const fs = await tx.get(fightRef(R, uid)), f = fs.data() || {};
    if (now - (f.at || 0) < (kind === "arena" ? 250 : 1000)) throw new C.GameError("resource-exhausted", "too_fast"); /* v1976: 2 s -> 1 s (the next fight's ticket comes while a quick fight plays) */
    let bd = f.bd || null, bn = f.bn || 0, ad = f.ad || null, an = f.an || 0;
    if (kind === "boss") { if (bd !== k.d) { bd = k.d; bn = 0; } if (bn >= (BR.tries || 3)) throw new C.GameError("resource-exhausted", "no_tries"); bn++; }
    else { if (ad !== k.d) { ad = k.d; an = 0; } an++; } /* Arena fights today (the daily task "Fight Arena battles" checks it) */
    /* v1976: the game fetches the next fight's ticket while a fight plays - the last few tickets not reported yet stay valid (each counts once, 20 min) */
    const ps = (f.id ? [{ id: f.id, seed: f.seed, at: f.at, kind: f.kind, opp: f.opp || null, pts: f.pts || 0, u: !!f.u, og: f.og || null, ok: f.ok || null }] : []).concat(Array.isArray(f.ps) ? f.ps : []).filter((x) => x && x.id && now - (x.at || 0) < 20 * 60e3).slice(0, 3);
    const t = { id: rid(16), seed: rid(20), at: now, kind, opp, pts, bd, bn, ad, an, ps, u: false, og, ok: K, td: f.td == null ? null : f.td, tn: f.tn || 0, ax: f.ax || 0, xd: f.xd == null ? null : f.xd, xn: f.xn || 0, rd: f.rd == null ? null : f.rd, rn: f.rn || 0 };
    if (fs.exists) tx.update(fightRef(R, uid), t); else tx.set(fightRef(R, uid), t); /* v2100: update - the five opponents and today's counts stay */
    return { id: t.id, seed: t.seed, triesLeft: kind === "boss" ? Math.max(0, (BR.tries || 3) - bn) : null, opp: opp || undefined, tries: kind === "arena" ? C.arenaTries(t, (lo.arena || C.LIVE_ARENA_DEFAULT).tries || 5, now) : undefined };
  });
});
/* the report's ticket: re-fight it (outside the transaction - the fight takes ~0.1 s) -> { f, fight, lo } */
async function fightReplay(R, uid, d, kind) {
  const tid = String(d.tid || ""); if (!FT_RE.test(tid)) throw new C.GameError("invalid-argument", "bad_ticket");
  const [fs, sv, wv, lo] = await Promise.all([fightRef(R, uid).get(), db.doc(R + "players/" + uid + "/save/main").get(), walletRef(R, uid).get(), liveopsConfig(R)]);
  const f = fightFind(fs.data(), tid) || {}; /* v1976: the current ticket or one of the last few */
  if (f.id !== tid || f.kind !== kind || Date.now() - (f.at || 0) > 20 * 60e3) throw new C.GameError("failed-precondition", "bad_ticket");
  if (!sv.exists) throw new C.GameError("failed-precondition", "no_save");
  const fight = Ref.arenaFight(R, sv.data(), ((wv.data() || {}).govGear) || null, kind === "arena" ? f.opp : null, "arena|" + f.seed, fightSize(d.rw, 120, 2400), fightSize(d.rh, 60, 1600), lo || null);
  return { f, fight, lo: lo || {}, sv: sv.data() };
}
async function arenaTriesMax(R) { const lo = await liveopsConfig(R); return ((lo && lo.arena) || C.LIVE_ARENA_DEFAULT).tries || 5; }
/* v2096: the change that uses one Arena attack for this ticket (null = none left) and marks the ticket used up */
function arenaUse(f, tid, max, now) { const sp = C.arenaSpend(f, max, now); if (!sp) return null;
  sp.gl = Array.isArray(f.gn) && f.gn.length ? f.gn : null; sp.gn = null; sp.gp = (f.gl || []).map((x) => x.o); /* v2100: this five is done, win or lose; v2123: the next five are already there */
  return Object.assign(sp, f.id === tid ? { u: true } : { ps: (Array.isArray(f.ps) ? f.ps : []).map((x) => x && x.id === tid ? Object.assign({}, x, { u: true }) : x) }); }
/* a report whose "use" call hasn't arrived (a one-second fight, a lost call): the attack is used here, so a win never counts for free */
function arenaUseOnReport(tx, R, uid, s, tid, max, now) { const f = s.data() || {}, t = fightFind(f, tid); if (!t || t.u) return s; const up = arenaUse(f, tid, max, now); if (!up) throw new C.GameError("resource-exhausted", "no_tries");
  tx.update(fightRef(R, uid), up); const nf = Object.assign({}, f, up); return { data: () => nf }; }
function fightFind(f, tid) { f = f || {}; if (tid && f.id === tid) return f; return (Array.isArray(f.ps) ? f.ps : []).find((x) => x && x.id === tid) || null; }
async function fightUse(tx, R, uid, tid) { const s = await tx.get(fightRef(R, uid)); if (!fightFind(s.data(), tid)) throw new C.GameError("failed-precondition", "bad_ticket"); return s; }
/* a ticket is used: the current one is cleared (the doc keeps today's Boss Rush tries / Arena fight count), an earlier one leaves the list */
function fightDone(tx, R, uid, s, tid) { const f = s.data() || {}; if (f.id === tid) tx.update(fightRef(R, uid), { id: "", opp: null }); else tx.update(fightRef(R, uid), { ps: (Array.isArray(f.ps) ? f.ps : []).filter((x) => x && x.id !== tid) }); }
exports.arenaScore = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), k = C.arenaKeys(now), name = lbName(d.name), tag = String(d.tag || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 4);
  const gain = Math.trunc(+d.gain || 0);
  if (Ref.has(R)) { /* v1970: the server's own re-count decides. v2100: on the season's scores - mine up, the beaten defender's down */
    const rp = await fightReplay(R, uid, d, "arena"), tid = String(d.tid), mx = (rp.lo.arena || C.LIVE_ARENA_DEFAULT).tries || 5;
    const ar = await arenaResult(rp.f.ok || K, uid, rp.f.og || null, rp.fight.winner === "player", async (tx) => { const fsn = await fightUse(tx, R, uid, tid); return () => { fightDone(tx, R, uid, arenaUseOnReport(tx, R, uid, fsn, tid, mx, now), tid); }; }, rp.f.opp && rp.f.opp.gain);
    if (rp.fight.winner === "player") await soBump(R, uid, { arena: 1 }); return ar; /* v2118 */
  }
  if (!(gain >= 1 && gain <= 100)) throw new C.GameError("invalid-argument", "bad gain");
  const dr = lbCol(K, "d", k.d).doc(uid), wr = lbCol(K, "w", k.w).doc(uid);
  return db.runTransaction(async (tx) => {
    const ds = await tx.get(dr), ws = await tx.get(wr), dd = ds.data() || {}, wd = ws.data() || {};
    if ((dd.n || 0) >= 200) throw new C.GameError("resource-exhausted", "daily limit");
    const dp = (dd.pts || 0) + gain, wp = (wd.pts || 0) + gain;
    tx.set(dr, { pts: dp, sk: C.arenaSortKey("d", k.d, dp, now), n: (dd.n || 0) + 1, name, tag, at: now }, { merge: true }); tx.set(wr, { pts: wp, sk: C.arenaSortKey("w", k.w, wp, now), n: (wd.n || 0) + 1, name, tag, at: now }, { merge: true }); /* v2096: sk = ties go to whoever got there first */
    return { d: k.d, w: k.w, dpts: dp, wpts: wp, gain };
  });
}, { memory: "512MiB", timeoutSeconds: 60 });
exports.claimArenaRank = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), per = d.per === "w" ? "w" : "d", key = Math.trunc(+d.key), cur = C.arenaKeys(Date.now())[per];
  if (!(key < cur && key >= cur - 30)) throw new C.GameError("failed-precondition", "not finished yet");
  const ref = lbCol(K, per, key).doc(uid), s = await ref.get(), me = s.exists ? s.data() : null;
  if (!me || !(me.pts > 0)) throw new C.GameError("not-found", "no score");
  if (me.claimed) return { dup: true, rank: me.rank };
  const lw = me.fin ? me.rank : null; /* v2100: the rank written when the day / week was closed */
  const cnt = async (f, v) => (await lbCol(K, per, key).where(f, ">", v).count().get()).data().count;
  const rank = lw || Math.max(await cnt("pts", me.pts), me.sk ? await cnt("sk", me.sk) : 0) + 1; /* v2096: sk splits equal points (scores from before it have none) */
  const lo = (await liveopsConfig(R)) || {}, A = lo.arena || C.LIVE_ARENA_DEFAULT, items0 = C.arenaRankReward(per === "w" ? A.rankW : A.rankD, rank), items = items0 ? C.resolveFeatured(items0, lo.fhw ? lo : { fhw: C.normalizeLiveops({}).fhw }) : null;
  return db.runTransaction(async (tx) => {
    const s2 = await tx.get(ref); if (s2.data().claimed) return { dup: true, rank: s2.data().rank };
    tx.update(ref, { claimed: true, rank });
    if (items) tx.set(mailCol(R, uid).doc(), C.makeMail("🏆 Arena " + (per === "w" ? "weekly" : "daily") + " rank #" + rank, "Your Arena " + (per === "w" ? "week" : "day") + " finished with " + me.pts.toLocaleString("en-US") + " points.", items, "arena", Date.now(), "system"));
    return { dup: false, rank, items: items || {} };
  });
});

// ---- v1971 (Harley 2 Dec 2026): SERVER BOTS. <K>bots/config { on, startAt, days, applied }, <K>bots/index { list: [{ o, n, t, aid, tile, tier, p, a, f }] }.
// Bots are normal bases + saved games (owner "bot_..."), made here from the game's own rules (referee: botTierSave). The admin's game picks the
// places (it knows the sea / land map) and sends the plan; the server checks them against every base, removes the old bots, writes everything.
const botsRef = (K, d) => db.doc(K + "bots/" + d);
const isLoadBot = (o, v) => String(o).startsWith("bot_load_") || !!(v && v.loadBot); /* dev/load/live_crowd.js stress-test bases - never touched by the server bots */
async function botsWipe(R, K) { /* every bot base, saved game, bot alliance (members, requests, chat, tag lock, index) and bot ship in this kingdom */
  const cs = await db.collection(K + "cities").get(), ops = [], bots = new Set();
  cs.docs.forEach((x) => { const v = x.data() || {}, o = v.owner; if (typeof o === "string" && o.startsWith("bot_") && !isLoadBot(o, v)) { bots.add(o); ops.push(db.doc(K + "cities/" + x.id)); } }); /* the stress-test crowd stays (Harley: "they are kind of their own thing") */
  const sw = C.arenaKeys(Date.now()).w; bots.forEach((o) => { ops.push(seaCol(K, sw).doc(o)); /* v2100 */ ops.push(db.doc(R + "players/" + o + "/save/main")); ops.push(idxRef(K, o)); });
  const al = await db.collection(K + "alliances").where("bot", "==", true).get();
  for (const a of al.docs) { for (const sub of ["members", "requests", "chat"]) { const q = await db.collection(K + "alliances/" + a.id + "/" + sub).get(); q.docs.forEach((m) => { ops.push(db.doc(K + "alliances/" + a.id + "/" + sub + "/" + m.id)); if (sub === "members") ops.push(idxRef(K, m.id)); }); }
    const tag = (a.data() || {}).tag; if (tag) { const tl = await tagRef(K, tag).get(); if (tl.exists && (tl.data() || {}).aid === a.id) ops.push(tagRef(K, tag)); } ops.push(allyRef(K, a.id)); }
  const tr = await db.collection(K + "trades").get(); tr.docs.forEach((x) => { const o = (x.data() || {}).o; if (typeof o === "string" && o.startsWith("bot_") && !isLoadBot(o)) ops.push(db.doc(K + "trades/" + x.id)); });
  for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach((r) => b.delete(r)); await b.commit(); }
  await arMeta(K).set({ bw: null }, { merge: true }); /* v2100: the new bots join the Arena season */
  return { bases: bots.size, alliances: al.docs.length };
}
function botsCheckPlan(plan, others) { /* drops any spot on or next to a real base, or next to another planned spot (3x3 blocks may touch, not overlap) */
  const taken = new Set(others), ok = (t) => { const m = /^(\d{1,5}),(\d{1,5})$/.exec(String(t || "")); if (!m) return null; const x = +m[1], y = +m[2];
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (taken.has((x + dx) + "," + (y + dy))) return null; taken.add(x + "," + y); return x + "," + y; };
  const A = (Array.isArray(plan && plan.alliances) ? plan.alliances : []).slice(0, 6).map((a) => ({ name: String(a.name || "").trim().slice(0, 24) || "Bot Alliance", tag: String(a.tag || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4), sea: !!a.sea,
    tiles: (Array.isArray(a.tiles) ? a.tiles : []).slice(0, 40).map((x) => ({ t: ok(x && x.t), f: Math.max(0, Math.min(C.TRADE.FORTS - 1, Math.trunc(+(x && x.f) || 0))) })).filter((x) => x.t) })).filter((a) => a.tag.length >= 3 && a.tiles.length);
  const L = (Array.isArray(plan && plan.lone) ? plan.lone : []).slice(0, 30).map((x) => ({ t: ok(x && x.t), f: Math.max(0, Math.min(C.TRADE.FORTS - 1, Math.trunc(+(x && x.f) || 0))) })).filter((x) => x.t);
  const clear = [...new Set((Array.isArray(plan && plan.clear) ? plan.clear : []).slice(0, 3000).map(String).filter((t) => /^\d{1,5},\d{1,5}$/.test(t)))]; /* resource nodes under the alliances - removed from every game's map */
  return { alliances: A, lone: L, clear };
}
exports.adminBotsReset = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req); if (!Ref.has(R)) throw new C.GameError("failed-precondition", "bots are TEST only for now");
  const K = kingdomRoot(R, d.srv), now = Date.now(), wiped = await botsWipe(R, K);
  const cs = await db.collection(K + "cities").get(), others = cs.docs.map((x) => x.id.replace("_", ","));
  const plan = botsCheckPlan(d.plan, others), stamp = now.toString(36), used = {}, ops = [], list = [], out = { removed: wiped.bases, alliances: [], lone: plan.lone.length, placed: 0, cleared: plan.clear.length };
  const skins = ["tower", "skullfort", "bonedock", "ironsent", "fieldsent", "frostgate5", "royal2"]; /* v2012: Frost Gate I-III retired -> Frost Gate V */ /* v2009: Skull Bastion replaced the Royal Castle ("castle") */
  const tiers = C.botTierList(plan.alliances.reduce((q, a) => q + a.tiles.length, 0) + plan.lone.length);
  const mk = (spot, i, ally, rank) => {
    const owner = "bot_" + stamp + "_" + (ally ? ally.ai : "x") + i, name = Ref.botName(R, i, used), aid = ally ? ally.aid : null;
    const tier = tiers[list.length], save = Ref.botSave(R, tier, { owner, day: 1, name, aid, tag: ally ? ally.tag : "", now }), power = Ref.botPower(R, save), th = ((save.buildings || {}).townhall || {}).level || 1;
    const city = { owner, claimedAt: now, bn: name, sk: ally ? "seafurnace" : skins[Math.floor(Math.random() * skins.length)] };
    ops.push([cityRef(R, spot.t, d.srv), city], [db.doc(R + "players/" + owner + "/save/main"), save]);
    if (ally) { ops.push([memRef(K, aid, owner), { rank, name, power, th, joinedAt: now, bot: true }], [idxRef(K, owner), { aid, tag: ally.tag, rank }]); }
    list.push({ o: owner, n: name, t: ally ? ally.tag : "", aid, tile: spot.t, tier, v: 2, gd: 1, th, p: power, ap: Ref.arenaPower(R, save), av: 3, a: save.arenaPts || 1000, f: spot.f });
    return { owner, power, th };
  };
  plan.alliances.forEach((a, ai) => {
    const aid = a.tag.toLowerCase() + "_" + stamp, ally = { ai: "a" + ai + "_", aid, tag: a.tag }; let leader = null;
    a.tiles.forEach((spot, i) => { const rank = i === 0 ? 5 : i <= 2 ? 4 : i <= 5 ? 3 : i <= 10 ? 2 : 1, m = mk(spot, i, ally, rank); if (i === 0) leader = m.owner; });
    const cx = Math.round(a.tiles.reduce((s2, x) => s2 + +x.t.split(",")[0], 0) / a.tiles.length), cy = Math.round(a.tiles.reduce((s2, x) => s2 + +x.t.split(",")[1], 0) / a.tiles.length);
    ops.push([allyRef(K, aid), { name: a.name, tag: a.tag, leader, joinMode: "approval", minPower: 0, minTH: 1, memberCount: a.tiles.length, createdAt: now, bot: true, home: cx + "," + cy }], [tagRef(K, a.tag), { aid }]);
    out.alliances.push({ tag: a.tag, name: a.name, n: a.tiles.length, sea: a.sea, at: cx + "," + cy });
  });
  plan.lone.forEach((spot, i) => mk(spot, i, null, 0));
  out.placed = list.length;
  ops.push([botsRef(K, "config"), { on: true, startAt: now, by: uid, at: now }], [botsRef(K, "index"), { list, clear: plan.clear, at: now }]);
  for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach(([r, v]) => b.set(r, v)); await b.commit(); }
  if (patchesOn(R)) out.patches = await rebuildPatches(R, d.srv);
  await db.collection(R + "adminlog").add({ by: uid, botsReset: { srv: d.srv || "server0", removed: wiped.bases, placed: out.placed }, at: now });
  return out;
}, { memory: "512MiB", timeoutSeconds: 120 });

// v1973 (Harley: bot names "a bit more natural"): give every bot in this kingdom a new player-style name - saved game, base label, alliance roster,
// Arena list and ships on the road (the stress-test crowd has no names and is left alone).
exports.adminBotsRename = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req); if (!Ref.has(R)) throw new C.GameError("failed-precondition", "bots are TEST only for now");
  const K = kingdomRoot(R, d.srv), is = await botsRef(K, "index").get(), idx = is.data() || {}, list = Array.isArray(idx.list) ? idx.list.slice() : [];
  if (!list.length) return { renamed: 0 };
  const used = {}, ops = [], byOwner = {}, sample = [];
  for (const b of list) {
    const n = Ref.botName(R, 0, used); byOwner[b.o] = n; b.n = n; if (sample.length < 8) sample.push(n);
    ops.push([db.doc(R + "players/" + b.o + "/save/main"), { botName: n }]);
    if (b.tile) ops.push([cityRef(R, b.tile, d.srv), { bn: n }]);
    if (b.aid) ops.push([memRef(K, b.aid, b.o), { name: n }]);
  }
  const tr = await db.collection(K + "trades").get(); tr.docs.forEach((x) => { const o = (x.data() || {}).o; if (byOwner[o]) ops.push([db.doc(K + "trades/" + x.id), { on: byOwner[o].slice(0, 16) }]); });
  ops.push([botsRef(K, "index"), { list }]);
  for (let i = 0; i < ops.length; i += 400) { const bt = db.batch(); ops.slice(i, i + 400).forEach(([ref, v]) => bt.set(ref, v, { merge: true })); await bt.commit(); }
  await arMeta(K).set({ bw: null }, { merge: true }); /* v2100: new names in the Arena ranking */
  const patches = patchesOn(R) ? await rebuildPatches(R, d.srv) : null;
  return { renamed: list.length, sample, patches };
}, { memory: "512MiB", timeoutSeconds: 120 });
// v1971: the bots' clock - called by games that are online (every few minutes; the server does the work at most every 5 minutes per kingdom).
// Sends the merchant ships that are due today, clears bot ships that have arrived, and (v2101) lets every bot grow once a day.
exports.botsTick = wrap(async (req, uid, R, d) => {
  if (!Ref.has(R)) return { off: true };
  const K = kingdomRoot(R, d.srv), now = Date.now(), cref = botsRef(K, "config");
  const go = await db.runTransaction(async (tx) => { const c = await tx.get(cref), cfg = c.data() || {}; if (!cfg.on || now - (cfg.tickAt || 0) < 5 * 60e3) return null; tx.update(cref, { tickAt: now }); return cfg; });
  if (!go) return { skipped: true };
  const [is, ss] = await Promise.all([botsRef(K, "index").get(), botsRef(K, "ships").get()]), idx = is.data() || {}, list = Array.isArray(idx.list) ? idx.list.slice() : [];
  const day = Math.floor(now / 86400000), sh = ss.data() || {}, sent = sh.d === day ? Object.assign({}, sh.sent || {}) : {}, out = { ships: 0, cleared: 0, raised: 0 };
  /* 1. v2101: every bot grows once a day (some at every call, so not all at the same moment); its name, base, alliance, level and Arena place stay */
  const bday = C.botDay(go, now), ops = [], due = list.filter((b) => b.v !== 2 || b.ap == null || b.av !== 3 || (b.gd || 0) < bday).sort((a, b) => C.botHash(a.o + bday) - C.botHash(b.o + bday)).slice(0, 25);
  if (due.length) {
    const old = await db.getAll(...due.map((b) => db.doc(R + "players/" + b.o + "/save/main")));
    due.forEach((b, i) => { if (b.v !== 2) { b.tier = C.botTierOf(b.o); b.v = 2; } const o = old[i].data() || {}, save = Ref.botSave(R, b.tier, { owner: b.o, day: bday, name: b.n, aid: b.aid, tag: b.t, now });
      if (o.stash && o.stashCap) { const st = C.botStashAt(o, now); Object.keys(save.stash).forEach((k) => { save.stash[k] = Math.min(save.stashCap[k], st[k] || 0); }); } /* raided resources stay raided */
      b.gd = bday; b.p = Ref.botPower(R, save); b.ap = Ref.arenaPower(R, save); b.av = 3; /* v2225 */ b.th = ((save.buildings || {}).townhall || {}).level || 1; delete b.a;
      ops.push([db.doc(R + "players/" + b.o + "/save/main"), save, false]); if (b.aid) ops.push([memRef(K, b.aid, b.o), { power: b.p, th: b.th }, true]); out.raised++; });
    ops.push([botsRef(K, "index"), { list }, true], [arMeta(K), { bw: null }, true]); /* v2100: new power in the Arena ranking */
  }
  /* 2. merchant ships due today */
  for (const b of list) { if (sent[b.o] != null) continue; const pl = C.botShipPlan(b.o, day); if (!pl) { sent[b.o] = 0; continue; } if (pl.at > now) continue;
    sent[b.o] = 1; if (pl.at + C.TRADE.TRIP_MS <= now) continue; /* it would already be in port */
    const rng = Math.random, th = Math.max(1, b.th || 5), r = C.tradePickRarity(0, rng), c = C.tradeRollCargo(r, th, rng), f = Math.max(0, Math.min(C.TRADE.FORTS - 1, b.f | 0));
    ops.push([db.collection(K + "trades").doc(), { o: b.o, on: String(b.n || "").slice(0, 16), aid: b.aid || null, at: String(b.t || "").slice(0, 6), pw: b.p || 0, th, r, c: c.map((x) => ({ i: x.i, n: x.n })), c0: c.map((x) => ({ i: x.i, n: x.n })), t0: pl.at, t1: pl.at + C.TRADE.TRIP_MS, f, to: (f + (rng() < 0.5 ? 1 : C.TRADE.FORTS - 1)) % C.TRADE.FORTS, rd: [], rn: 0, bot: true }, false]); out.ships++; }
  ops.push([botsRef(K, "ships"), { d: day, sent }, false]);
  /* 3. bot ships that reached port (nobody collects them) */
  const tr = await db.collection(K + "trades").get(); tr.docs.forEach((x) => { const v = x.data() || {}; if (typeof v.o === "string" && v.o.startsWith("bot_") && (v.t1 || 0) < now - 10 * 60e3) { ops.push([db.doc(K + "trades/" + x.id), null, false]); out.cleared++; } });
  for (let i = 0; i < ops.length; i += 400) { const bt = db.batch(); ops.slice(i, i + 400).forEach(([ref, v, merge]) => { if (v === null) bt.delete(ref); else if (merge) bt.set(ref, v, { merge: true }); else bt.set(ref, v); }); await bt.commit(); }
  out.arena = await arenaBotsAttack(R, K, list, now); /* v2100 */
  try { await soTick(R, K, d.srv, now); } catch (e) { console.warn("soTick", e && e.message); } /* v2118: yesterday's Strongest Overlord prizes */
  return out;
}, { memory: "512MiB", timeoutSeconds: 120 });

// ---- v1600: Boss Rush damage leaderboard (per kingdom, per run week). The game sends each fight's damage; only the player's best fight is kept. ----
const egLevel = async (R, uid) => { const s = await db.doc(R + "players/" + uid + "/save/main").get(); return Math.max(1, Math.trunc(+((((s.data() || {}).buildings || {}).townhall || {}).level) || 1)); }; /* v2176 */
const bossCol = (K, w) => db.collection(K + "bosslb/w" + w + "/p");
exports.bossScore = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), k = C.arenaKeys(now), name = lbName(d.name), tag = String(d.tag || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 4);
  let dmg = Math.trunc(+d.dmg || 0), lvIn = d.lv, rp = null;
  if (Ref.has(R)) { rp = await fightReplay(R, uid, d, "boss"); dmg = Math.trunc(rp.fight.dealt || 0); lvIn = rp.fight.lv; } /* v1970: the server's own re-count of the damage */
  const lo = rp ? rp.lo : ((await liveopsConfig(R)) || {}), BR = lo.br || C.LIVE_BR_DEFAULT;
  if (!C.bossRunOpen(BR, now)) throw new C.GameError("failed-precondition", "Boss Rush isn't running");
  if (!(dmg >= 1 && dmg <= 1e13)) { if (rp) await db.runTransaction(async (tx) => { const fsn = await fightUse(tx, R, uid, String(d.tid)); fightDone(tx, R, uid, fsn, String(d.tid)); }); throw new C.GameError("invalid-argument", "bad damage"); }
  const ref = bossCol(K, k.w).doc(uid);
  return db.runTransaction(async (tx) => {
    const fsn = rp ? await fightUse(tx, R, uid, String(d.tid)) : null;
    const s = await tx.get(ref), o = s.data() || {}, today = o.day === k.d ? (o.nd || 0) : 0;
    if (today >= (BR.tries || 3) + 2) throw new C.GameError("resource-exhausted", "daily limit");
    if (rp) fightDone(tx, R, uid, fsn, String(d.tid)); /* used */
    const best = Math.max(o.dmg || 0, dmg), lv = Math.max(1, Math.min(1000, Math.trunc(+lvIn || 1))), bestLv = dmg >= (o.dmg || 0) ? lv : (o.lv || lv);
    tx.set(ref, { dmg: best, lv: bestLv, name, tag, at: now, day: k.d, nd: today + 1, fh: (lo.fhw && lo.fhw.hero) || null }, { merge: true }); /* fh: the run week's featured hero - rank rewards pay that hero even if claimed later */
    return { w: k.w, best, isBest: dmg >= best, dmg };
  });
}, { memory: "512MiB", timeoutSeconds: 60 });
exports.claimBossRank = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), w = Math.trunc(+d.key), now = Date.now(), lo = (await liveopsConfig(R)) || {}, BR = lo.br || C.LIVE_BR_DEFAULT;
  if (!(w >= C.arenaKeys(now).w - 4) || !C.bossRunOver(BR, w, now)) throw new C.GameError("failed-precondition", "not finished yet");
  const ref = bossCol(K, w).doc(uid), s = await ref.get(), me = s.exists ? s.data() : null;
  if (!me || !(me.dmg > 0)) throw new C.GameError("not-found", "no score");
  if (me.claimed) return { dup: true, rank: me.rank };
  const above = await bossCol(K, w).where("dmg", ">", me.dmg).count().get(), rank = above.data().count + 1, items0 = C.arenaRankReward(BR.rank, rank), items = items0 ? C.resRankExtra(C.resolveFeatured(items0, me.fh ? { fhw: { hero: me.fh } } : lo.fhw ? lo : { fhw: C.normalizeLiveops({}).fhw }), C.RES_X.brRank, BR.rank.findIndex((x) => x.items === items0), await egLevel(R, uid)) : null; /* v2176: + supply chests */
  return db.runTransaction(async (tx) => {
    const s2 = await tx.get(ref); if (s2.data().claimed) return { dup: true, rank: s2.data().rank };
    tx.update(ref, { claimed: true, rank });
    if (items) tx.set(mailCol(R, uid).doc(), C.makeMail("🐉 Boss Rush rank #" + rank, "Boss Rush finished - your best fight did " + me.dmg.toLocaleString("en-US") + " damage.", items, "bossrush", Date.now(), "system"));
    return { dup: false, rank, items: items || {} };
  });
});

// ---- v1623: Alliance Siege (Bear Hunt style) ----
// <K>siege/<aid> { hunts: [{ id, start, end, x, y, by }] }   <K>siege/<aid>/h/<hid> { start, end, x, y, total, dmg: {uid}, names: {uid}, busy: {uid: rid}, hits, last: [...], claimed: {uid} }
// <K>siege/<aid>/r/<rid> { hid, leader, lname, launch, members: {uid: name}, done, hit, shares: {uid} }
const sgRoot = (K, aid) => K + "siege/" + aid;
function sgId(s) { s = String(s || ""); if (!/^[A-Za-z0-9_-]{1,80}$/.test(s)) throw new C.GameError("invalid-argument", "bad id"); return s; }
async function sgConfig(R) { const lo = (await liveopsConfig(R)) || {}; const SG = lo.sg || C.LIVE_SG_DEFAULT; if (SG.on === false) throw new C.GameError("failed-precondition", "Alliance Siege is off"); return { SG, lo }; }
async function sgMember(tx, K, uid) { const ix = await tx.get(db.doc(K + "allyindex/" + uid)); const o = ix.exists ? ix.data() : null; if (!o || !o.aid) throw new C.GameError("failed-precondition", "not in an alliance"); return o; }
function sgChat(tx, K, aid, text, now) { tx.set(db.doc(K + "alliances/" + aid + "/chat/" + now + "_siege" + Math.floor(Math.random() * 1e6)), { pid: "system", name: "🤖 Alliance Siege", text: text.slice(0, 300), ts: now, sys: true }); }
function sgWhen(t) { const d = new Date(t); return d.toISOString().slice(5, 16).replace("T", " ") + " UTC"; }
exports.siegeSchedule = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), { SG } = await sgConfig(R);
  const start = d.now ? now : Math.trunc(+d.start || 0), x = Math.trunc(+d.x), y = Math.trunc(+d.y);
  if (!(start >= now - 60000 && start <= now + 8 * 86400000)) throw new C.GameError("invalid-argument", "pick a time in the next 7 days");
  if (!(x >= 0 && x < 100000 && y >= 0 && y < 100000)) throw new C.GameError("invalid-argument", "bad spot");
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid); if (!(me.rank >= 4)) throw new C.GameError("permission-denied", "only R4 and R5 can schedule a hunt");
    const ref = db.doc(sgRoot(K, me.aid)), s = await tx.get(ref), hunts = ((s.exists && s.data().hunts) || []).filter((h) => h.end > now - 14 * 86400000);
    const end = start + SG.mins * 60000, wk = C.arenaKeys(start).w;
    if (hunts.filter((h) => C.arenaKeys(h.start).w === wk).length >= SG.perWeek) throw new C.GameError("resource-exhausted", "all " + SG.perWeek + " hunts for that week are already scheduled");
    if (hunts.some((h) => h.start < end && start < h.end)) throw new C.GameError("failed-precondition", "another hunt is at that time");
    const hid = start + "_" + uid.slice(0, 8), h = { id: hid, start, end, x, y, by: lbName(d.name) };
    hunts.push(h); hunts.sort((a, b) => a.start - b.start);
    tx.set(ref, { hunts }, { merge: true });
    tx.set(db.doc(sgRoot(K, me.aid) + "/h/" + hid), { start, end, x, y, total: 0, dmg: {}, names: {}, busy: {}, hits: 0, last: [], claimed: {} });
    sgChat(tx, K, me.aid, d.now ? "🤖 " + h.by + " started an Alliance Siege - the boss is on the World map for " + SG.mins + " minutes. Rally up!" : "🤖 " + h.by + " scheduled an Alliance Siege for " + sgWhen(start) + " (" + SG.mins + " minutes).", now);
    return { ok: true, hunt: h };
  });
});
exports.siegeCancel = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), hid = sgId(d.hid);
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid); if (!(me.rank >= 4)) throw new C.GameError("permission-denied", "only R4 and R5 can cancel a hunt");
    const ref = db.doc(sgRoot(K, me.aid)), s = await tx.get(ref), hunts = (s.exists && s.data().hunts) || [], h = hunts.filter((x) => x.id === hid)[0];
    if (!h) throw new C.GameError("not-found", "no such hunt"); if (h.start <= now) throw new C.GameError("failed-precondition", "it has already started");
    tx.set(ref, { hunts: hunts.filter((x) => x.id !== hid) }, { merge: true }); tx.delete(db.doc(sgRoot(K, me.aid) + "/h/" + hid));
    sgChat(tx, K, me.aid, "🤖 The Alliance Siege at " + sgWhen(h.start) + " was cancelled.", now);
    return { ok: true };
  });
});
exports.siegeRally = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), hid = sgId(d.hid), { SG, lo } = await sgConfig(R);
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid), href = db.doc(sgRoot(K, me.aid) + "/h/" + hid), hs = await tx.get(href); if (!hs.exists) throw new C.GameError("not-found", "no such hunt");
    const h = hs.data(); if (!(now >= h.start && now + SG.wait * 1000 <= h.end)) throw new C.GameError("failed-precondition", now < h.start ? "the hunt hasn't started" : "too late for a new rally");
    if (h.busy && h.busy[uid]) throw new C.GameError("failed-precondition", "your march is already in a rally");
    const ws = await tx.get(walletRef(R, uid)); /* v1628: rally gems (read before any write) */
    const rid = now + "_" + uid.slice(0, 8), name = lbName(d.name), doc = { hid, leader: uid, lname: name, launch: now + SG.wait * 1000, members: { [uid]: name }, done: false, at: now };
    if (d.army) { /* v1705 (Harley): troop rally - the leader sends troops + picks the heroes that lead the whole rally; the rally's size comes from the leader */
      const sv = await tx.get(db.doc(R + "players/" + uid + "/save/main")), save = sv.exists ? sv.data() : {}, H = save.heroes || {};
      const heroes = (Array.isArray(d.heroes) ? d.heroes : []).map(String).filter((k, i, a) => /^[a-z0-9_]{1,40}$/.test(k) && H[k] && H[k].owned && a.indexOf(k) === i).slice(0, 5);
      const army = sgTroopsCheck(C.sgArmy(d.army), save), n = C.sgArmyTotal(army), mine = C.sgMarchCap(save, heroes), cap = C.sgRallyCap(save, heroes);
      if (n > mine) throw new C.GameError("invalid-argument", "that's more than your march size (" + mine.toLocaleString("en-US") + ")");
      Object.assign(doc, { armies: { [uid]: army }, heroes, fort: [1, 2, 3].indexOf(+d.fort) >= 0 ? +d.fort : 0, cap, sent: n });
    }
    tx.set(db.doc(sgRoot(K, me.aid) + "/r/" + rid), doc);
    const busy = Object.assign({}, h.busy || {}); busy[uid] = rid; tx.update(href, { busy });
    const gp = payGemAct(tx, R, uid, ws, "rally", lo.ga, rid, now);
    return { ok: true, rid, launch: now + SG.wait * 1000, cap: doc.cap || null, army: doc.armies ? doc.armies[uid] : null, gems: gp.gems, added: gp.added };
  });
});
exports.siegeJoin = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), rid = sgId(d.rid), { SG, lo } = await sgConfig(R);
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid), rref = db.doc(sgRoot(K, me.aid) + "/r/" + rid), rs = await tx.get(rref); if (!rs.exists) throw new C.GameError("not-found", "no such rally");
    const r = rs.data(); if (r.done || now >= r.launch) throw new C.GameError("failed-precondition", "that rally has already marched");
    if (r.members[uid]) return { ok: true, dup: true };
    if (Object.keys(r.members).length >= SG.maxRally) throw new C.GameError("resource-exhausted", "that rally is full");
    const href = db.doc(sgRoot(K, me.aid) + "/h/" + r.hid), h = (await tx.get(href)).data() || {}; if (h.busy && h.busy[uid]) throw new C.GameError("failed-precondition", "your march is already in a rally");
    const ws = await tx.get(walletRef(R, uid)); /* v1628: rally gems */
    const members = Object.assign({}, r.members); members[uid] = lbName(d.name); const up = { members }; let army = null;
    if (r.armies) { /* v1705: troop rally - up to my own march size and the room left in the rally (the leader's size) */
      const sv = await tx.get(db.doc(R + "players/" + uid + "/save/main")), save = sv.exists ? sv.data() : {};
      army = sgTroopsCheck(C.sgArmy(d.army), save); const n = C.sgArmyTotal(army), mine = C.sgMarchCap(save, null), room = Math.max(0, (r.cap || 0) - (r.sent || 0));
      if (n > mine) throw new C.GameError("invalid-argument", "that's more than your march size (" + mine.toLocaleString("en-US") + ")");
      if (n > room) throw new C.GameError("resource-exhausted", room > 0 ? "only " + room.toLocaleString("en-US") + " more troops fit in that rally" : "that rally is full");
      up.armies = Object.assign({}, r.armies, { [uid]: army }); up.sent = (r.sent || 0) + n;
    }
    tx.update(rref, up);
    const busy = Object.assign({}, h.busy || {}); busy[uid] = rid; tx.update(href, { busy });
    const gp = payGemAct(tx, R, uid, ws, "rally", lo.ga, rid, now);
    return { ok: true, army, gems: gp.gems, added: gp.added };
  });
});
/* v1705: every troop sent must be one the player has at home in their latest save */
function sgTroopsCheck(army, save) {
  const T = (save && save.troops) || {}; if (!(C.sgArmyTotal(army) > 0)) throw new C.GameError("invalid-argument", "send at least one troop");
  Object.keys(army).forEach((k) => { if (army[k] > Math.floor(+T[k] || 0)) throw new C.GameError("failed-precondition", "you don't have that many troops at home - try again in a few seconds"); });
  return army;
}
exports.siegeHit = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), rid = sgId(d.rid), { SG } = await sgConfig(R);
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid), base = sgRoot(K, me.aid), rref = db.doc(base + "/r/" + rid), rs = await tx.get(rref); if (!rs.exists) throw new C.GameError("not-found", "no such rally");
    const r = rs.data(); if (r.done) return { ok: true, dup: true, hit: r.hit, shares: r.shares };
    if (now < r.launch) throw new C.GameError("failed-precondition", "not yet");
    const href = db.doc(base + "/h/" + r.hid), h = (await tx.get(href)).data() || {}, ids = Object.keys(r.members);
    if (C.sgHitTooLate(h, now)) { /* v1969: the results are locked (claims are open) - this rally counts for nothing */
      const busy0 = Object.assign({}, h.busy || {}); ids.forEach((m) => { if (busy0[m] === rid) delete busy0[m]; });
      tx.update(href, { busy: busy0 }); tx.update(rref, { done: true, hit: 0, shares: {}, expired: true }); return { ok: true, expired: true, hit: 0, shares: {} }; }
    let shares = {}, hit = 0;
    if (r.armies) { /* v1705 (Harley): troop rally - the game ran ONE World PvP-style battle (leader's heroes + every member's troops vs the boss) and reports
         the total + each member's share; the server checks the shares add up and the total is believable for the troops sent */
      const lsv = await tx.get(db.doc(R + "players/" + r.leader + "/save/main")), lpw = lsv.exists ? +lsv.data().power || 0 : 0;
      const all = {}; Object.keys(r.armies).forEach((m) => { const a = r.armies[m] || {}; Object.keys(a).forEach((k) => { all[k] = (all[k] || 0) + a[k]; }); });
      if (d.sent != null && +d.sent !== (r.sent || 0)) throw new C.GameError("aborted", "the rally changed - fighting it again"); /* the game fought with an older list of troops */
      const total = Math.floor(+d.total), sh = d.shares || {}, max = C.sgDmgCap(SG, C.sgTroopPower(all), lpw);
      if (!(total >= 0 && total <= max)) throw new C.GameError("invalid-argument", "that hit doesn't add up");
      let sum = 0; ids.forEach((m) => { const v = Math.floor(+sh[m] || 0); if (v < 0) throw new C.GameError("invalid-argument", "bad share"); shares[m] = v; sum += v; });
      if (Math.abs(sum - total) > ids.length) throw new C.GameError("invalid-argument", "the shares don't add up");
      hit = sum;
    }
    const mem = r.armies ? [] : await Promise.all(ids.map((m) => tx.get(db.doc(K + "alliances/" + me.aid + "/members/" + m))));
    const svs = r.armies ? [] : await Promise.all(ids.map((m) => tx.get(db.doc(R + "players/" + m + "/save/main")))); /* v1704 (Harley): each member's power right now - read from their cloud save (the game writes its power with every save), not the alliance roster number written when they joined. Bots / no save: the roster number */
    if (!r.armies) ids.forEach((m, i) => { const svPw = svs[i].exists ? +svs[i].data().power : NaN; const pw = svPw > 0 ? svPw : (mem[i].exists ? (mem[i].data().power || 0) : 0); const sh = C.sgShare(SG, pw, ids.length, Math.random()); shares[m] = sh; hit += sh; });
    const wss = await Promise.all(ids.map((m) => tx.get(walletRef(R, m)))); /* v1725: lifetime siege damage (never resets) for the milestone list */
    const topD = C.sgTopDmg(SG), as = topD > 0 && (h.total || 0) < topD && (h.total || 0) + hit >= topD ? await tx.get(allyRef(K, me.aid)) : null; /* v2173: this hit reaches the top tier -> the War Tails flag */
    const dmg = Object.assign({}, h.dmg || {}), names = Object.assign({}, h.names || {}), busy = Object.assign({}, h.busy || {});
    if (as && as.exists) { const c = C.allyFlagCheck((as.data() || {}).flags, { siege: (h.total || 0) + hit, top: topD }, now); allyFlagsWrite(tx, K, me.aid, c.flags, c.fresh, now); }
    ids.forEach((m) => { dmg[m] = (dmg[m] || 0) + shares[m]; names[m] = r.members[m]; if (busy[m] === rid) delete busy[m]; });
    ids.forEach((m, i) => { if (shares[m] > 0) tx.set(walletRef(R, m), { sgLife: ((wss[i].data() || {}).sgLife || 0) + shares[m] }, { merge: true }); });
    const last = (h.last || []).concat([{ t: now, hit, n: ids.length, by: r.lname }]).slice(-8);
    tx.update(href, { dmg, names, busy, total: (h.total || 0) + hit, hits: (h.hits || 0) + 1, last });
    tx.update(rref, { done: true, hit, shares });
    return { ok: true, hit, shares };
  });
});
exports.siegeClaim = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), hid = sgId(d.hid), lo = (await liveopsConfig(R)) || {}, SG = lo.sg || C.LIVE_SG_DEFAULT, eg = await egLevel(R, uid);
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid), href = db.doc(sgRoot(K, me.aid) + "/h/" + hid), hs = await tx.get(href); if (!hs.exists) throw new C.GameError("not-found", "no such hunt");
    const h = hs.data(), cs = C.sgClaimState(h, now); if (cs === "early") throw new C.GameError("failed-precondition", "the hunt isn't over yet");
    if (cs === "counting") throw new C.GameError("failed-precondition", "the last rallies are still being counted - try again in a minute", { pending: C.sgPending(h) }); /* v1969 */
    const mine = (h.dmg || {})[uid] || 0; if (!(mine > 0)) throw new C.GameError("failed-precondition", "you didn't take part in that hunt");
    if (h.claimed && h.claimed[uid]) return { dup: true };
    const place = C.sgRankOf(h.dmg, uid), pT = C.sgRankRow(SG.rank, place), aT = C.sgTier(SG.alliance, h.total || 0), items = {}; /* v1725 (Harley): your final place in the alliance's damage ranking + the alliance tier */
    [pT, aT].forEach((t) => { if (t) Object.keys(t.items).forEach((k) => { items[k] = (items[k] || 0) + t.items[k]; }); });
    const claimed = Object.assign({}, h.claimed || {}); claimed[uid] = true; tx.update(href, { claimed });
    const out = C.resRankExtra(C.resRankExtra(C.resolveFeatured(items, lo.fhw ? lo : { fhw: C.normalizeLiveops({}).fhw }), C.RES_X.sgRank, pT ? SG.rank.indexOf(pT) : -1, eg), C.RES_X.sgAll, aT ? SG.alliance.indexOf(aT) : -1, eg); /* v2176: + supply chests */
    if (Object.keys(out).length) tx.set(mailCol(R, uid).doc(), C.makeMail("🤖 Alliance Siege rewards", "Your damage: " + mine.toLocaleString("en-US") + " (#" + place + " in your alliance) · alliance total: " + (h.total || 0).toLocaleString("en-US") + ".", out, "siege", now, "alliance"));
    return { dup: false, items: out, mine, total: h.total || 0, place };
  });
});
/* v1725 (Harley): lifetime siege damage milestones - an achievement list that never resets. wallet.sgLife = total damage (added in siegeHit),
   wallet.sgMs = the milestone amounts already claimed (by amount, so editing the list never re-pays). Pays milestone d.idx once, by mail. */
exports.siegeMs = wrap(async (req, uid, R, d) => {
  const lo = (await liveopsConfig(R)) || {}, SG = lo.sg || C.LIVE_SG_DEFAULT, idx = Math.trunc(+d.idx), now = Date.now();
  const acs = await db.doc(R + "acplayers/" + uid).get(); if (acs.exists && acs.data().restricted) throw new C.GameError("permission-denied", "restricted");
  const m = (SG.ms || [])[idx]; if (!m) throw new C.GameError("invalid-argument", "no such milestone");
  return db.runTransaction(async (tx) => {
    const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}, life = wd.sgLife || 0, got = Array.isArray(wd.sgMs) ? wd.sgMs.slice() : [];
    if (got.indexOf(m.at) >= 0) return { dup: true, sgLife: life, sgMs: got };
    if (life < m.at) throw new C.GameError("failed-precondition", "not reached yet");
    got.push(m.at); tx.set(walletRef(R, uid), { sgMs: got }, { merge: true });
    const out = C.resolveFeatured(m.items, lo.fhw ? lo : { fhw: C.normalizeLiveops({}).fhw });
    if (Object.keys(out).length) tx.set(mailCol(R, uid).doc(), C.makeMail("🤖 Siege milestone reward", "Lifetime siege damage reached " + m.at.toLocaleString("en-US") + "!", out, "siege", now, "alliance"));
    return { dup: false, items: out, sgLife: life, sgMs: got };
  });
});

// ---- v1988 (Harley, 3 Dec 2026): PLAYER RALLIES + GARRISONS (claude/rally-design.md) ----
// <K>rallies/<aid> { busy: {uid: rid} }
// <K>rallies/<aid>/r/<rid> { leader, lname, aid, tile, home, owner, oname, members: {uid: name}, order: [uid], armies, heroes, forts, cap, sent, wait, launch, arrive, at, done, res }
// <K>garrison/<owner> { m: {uid: { n, army, heroes, fort, at, aid }}, order: [uid] }      <K>garout/<uid> { owner, tile, at } (where my garrison is)
// The rally fight (rallyHit) and a solo attack on a garrisoned city (hitBase) are fought by the referee from everyone's saves. No rewards: a win = one hit.
const rlRoot = (K, aid) => K + "rallies/" + aid;
const rlSaveRef = (R, u) => db.doc(R + "players/" + u + "/save/main");
function rlChat(tx, K, aid, text, now) { tx.set(db.doc(K + "alliances/" + aid + "/chat/" + now + "_rally" + Math.floor(Math.random() * 1e6)), { pid: "system", name: "📣 Rally", text: text.slice(0, 300), ts: now, sys: true }); }
function rlFort(v) { const f = Math.trunc(+v); return [1, 2, 3].indexOf(f) >= 0 ? f : 0; }
/* v1989: the defender's warning - <K>incoming/<owner> { r: { rid: { aid, tag, lname, home, tile, skin, launch, arrive, n, sent, at, done?, res? } } }, kept 6 h. Bots get none. */
const rlIncRef = (K, owner) => db.doc(K + "incoming/" + owner);
function rlIncPut(tx, K, owner, incSnap, rid, entry, now, applied) {
  if (!owner || String(owner).startsWith("bot_")) return;
  const cur = (incSnap && incSnap.exists && incSnap.data().r) || {}, r = {}, done = applied || [];
  /* 6 h for everything - but a battle whose losses the player's game hasn't booked yet (v2110, res.v 2) waits up to 14 days, the newest 60 of them */
  const wait = Object.keys(cur).filter((k) => cur[k] && cur[k].res && cur[k].res.v === 2 && done.indexOf(k) < 0 && now - (cur[k].at || 0) < 14 * 86400000).sort((a, b) => cur[b].at - cur[a].at).slice(0, 60);
  Object.keys(cur).forEach((k) => { const e = cur[k]; if (e && (now - (e.at || 0) < 6 * 3600000 ? !(e.solo && done.indexOf(k) >= 0) : wait.indexOf(k) >= 0)) r[k] = e; });
  if (entry === null) delete r[rid]; else r[rid] = Object.assign({}, r[rid] || {}, entry);
  tx.set(rlIncRef(K, owner), { r });
}
/* v2110: the battles in a player's incoming list that carry their losses, for Ref.pendingSave */
function rlPending(incSnap, uid) { const r = (incSnap && incSnap.exists && incSnap.data().r) || {}; return Object.keys(r).filter((k) => r[k] && r[k].done && r[k].res && r[k].res.v === 2).map((k) => ({ id: k, at: r[k].at || 0, gar: !!r[k].gar, cas: (r[k].res.losses || {})[uid] || null })).filter((x) => x.cas); }
/* v2110: a battle at a city with garrisons: their wounded (35% of the casualties, rounded like the game's pvpSplit) leave the garrison, and each player gets the battle in their own list */
function garHit(tx, K, owner, gs, uids, incs, by, id, entry, now) {
  if (!uids.length) return; const g = gs && gs.exists ? gs.data() || {} : {}, gm = Object.assign({}, g.m || {}); let ch = false;
  uids.forEach((u, i) => { rlIncPut(tx, K, u, incs[i], id, entry, now); if (!gm[u]) return; const army = Object.assign({}, gm[u].army || {});
    Object.keys(by[u] || {}).forEach((t) => { const n = Math.min(Math.floor(by[u][t] || 0), army[t] || 0), w = Math.min(n, Math.round(n * 0.35)); if (w > 0) { army[t] -= w; if (army[t] <= 0) delete army[t]; ch = true; } });
    gm[u] = Object.assign({}, gm[u], { army }); });
  if (ch) tx.set(db.doc(K + "garrison/" + owner), { m: gm, order: C.garOrder({ m: gm, order: g.order }) });
}
function rlDefChat(tx, K, defAid, text, now) { if (defAid) tx.set(db.doc(K + "alliances/" + defAid + "/chat/" + now + "_rdef" + Math.floor(Math.random() * 1e6)), { pid: "system", name: "⚠️ Under attack", text: text.slice(0, 300), ts: now, sys: true }); }
function rlArmy(d, save, heroes) { /* the troops I send: at home in my latest save, within my march size */
  const army = sgTroopsCheck(C.sgArmy(d.army), save), n = C.sgArmyTotal(army), mine = C.sgMarchCap(save, heroes);
  if (n > mine) throw new C.GameError("invalid-argument", "that's more than your march size (" + mine.toLocaleString("en-US") + ")");
  return { army, n };
}
exports.rallyStart = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), tile = String(d.tileId || ""); C.rallyTile(tile);
  if (!d.home) throw new C.GameError("failed-precondition", "no_home");
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid), cs = await tx.get(cityRef(R, tile, d.srv)), city = cs.exists ? cs.data() : null;
    if (!city || !city.owner) throw new C.GameError("not-found", "no_city");
    const owner = String(city.owner); if (owner === uid) throw new C.GameError("failed-precondition", "own_city");
    await homeInKingdom(tx, R, uid, d);
    if (!owner.startsWith("bot_") && await sameAlliance(tx, R, uid, owner, d.srv)) throw new C.GameError("failed-precondition", "ally_city");
    const bref = db.doc(rlRoot(K, me.aid)), bs = await tx.get(bref), busy = Object.assign({}, (bs.exists && bs.data().busy) || {});
    if (busy[uid]) throw new C.GameError("failed-precondition", "your troops are already in a rally");
    const [sv, os, oix, inc, ats] = await Promise.all([tx.get(rlSaveRef(R, uid)), tx.get(rlSaveRef(R, owner)), tx.get(db.doc(K + "allyindex/" + owner)), tx.get(rlIncRef(K, owner)), tx.get(atRef(K, me.aid))]), save = sv.exists ? sv.data() : {}, osave = os.exists ? os.data() : {};
    if ((+osave.shieldUntil || 0) > now) throw new C.GameError("failed-precondition", "shielded");
    const heroes = C.rallyHeroes(d.heroes, save), A = rlArmy(d, save, heroes), cap = C.sgRallyCap(save, heroes);
    if (A.n > cap) throw new C.GameError("invalid-argument", "that's more than the rally size (" + cap.toLocaleString("en-US") + ")");
    const wait = C.rallyWait(d.wait), rid = now + "_" + uid.slice(0, 8), name = lbName(d.name), launch = now + wait * 1000, armies = { [uid]: A.army };
    const doc = { leader: uid, lname: name, aid: me.aid, tile, home: String(d.home), owner, oname: lbName(d.oname || "a city"), members: { [uid]: name }, order: [], armies,
      heroes: { [uid]: heroes }, forts: { [uid]: rlFort(d.fort) }, cap, sent: A.n, wait, launch, arrive: launch + C.rallyTravelSec(d.home, tile, armies) * 1000, at: now, done: false,
      skin: /^[a-z0-9_]{1,24}$/.test(String(d.skin || "")) ? String(d.skin) : "voidspire", tag: String(me.tag || "").slice(0, 4), maxP: C.RALLY.MAX + C.atRallyBonus(ats.exists ? ats.data() : null, now) }; /* v1992: + Rally Expansion */
    tx.set(db.doc(rlRoot(K, me.aid) + "/r/" + rid), doc);
    busy[uid] = rid; tx.set(bref, { busy });
    rlChat(tx, K, me.aid, "📣 " + name + " started a rally on " + doc.oname + " (" + tile + ") - " + Math.round(wait / 60) + " min to join!", now);
    rlIncPut(tx, K, owner, inc, rid, { aid: me.aid, tag: doc.tag, lname: name, home: doc.home, tile, skin: doc.skin, launch, arrive: doc.arrive, n: 1, sent: A.n, at: now }, now); /* v1989: the defender's warning */
    const defAid = oix.exists ? oix.data().aid : null; if (defAid) rlDefChat(tx, K, defAid, "⚠️ " + (doc.tag ? "[" + doc.tag + "] " : "") + name + " is gathering a rally against " + doc.oname + "'s city (" + tile + ") - it marches in " + Math.round(wait / 60) + " min. Reinforce them!", now);
    return { ok: true, rid, launch, arrive: doc.arrive, cap, army: A.army };
  });
});
exports.rallyJoin = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), rid = sgId(d.rid);
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid), rref = db.doc(rlRoot(K, me.aid) + "/r/" + rid), rs = await tx.get(rref); if (!rs.exists) throw new C.GameError("not-found", "no such rally");
    const r = rs.data(); if (r.done || now >= r.launch) throw new C.GameError("failed-precondition", "that rally has already marched");
    if (r.members[uid]) return { ok: true, dup: true };
    if (Object.keys(r.members).length >= (r.maxP || C.RALLY.MAX)) throw new C.GameError("resource-exhausted", "that rally is full"); /* v1992: maxP = 15 + Rally Expansion */
    const bref = db.doc(rlRoot(K, me.aid)), bs = await tx.get(bref), busy = Object.assign({}, (bs.exists && bs.data().busy) || {});
    if (busy[uid]) throw new C.GameError("failed-precondition", "your troops are already in a rally");
    const [sv, inc] = await Promise.all([tx.get(rlSaveRef(R, uid)), tx.get(rlIncRef(K, r.owner))]), save = sv.exists ? sv.data() : {}, heroes = C.rallyHeroes(d.heroes, save), A = rlArmy(d, save, heroes), room = Math.max(0, (r.cap || 0) - (r.sent || 0));
    if (A.n > room) throw new C.GameError("resource-exhausted", room > 0 ? "only " + room.toLocaleString("en-US") + " more troops fit in that rally" : "that rally is full");
    const armies = Object.assign({}, r.armies, { [uid]: A.army }), arrive = r.launch + C.rallyTravelSec(r.home, r.tile, armies) * 1000;
    tx.update(rref, { members: Object.assign({}, r.members, { [uid]: lbName(d.name) }), armies, heroes: Object.assign({}, r.heroes, { [uid]: heroes }), forts: Object.assign({}, r.forts || {}, { [uid]: rlFort(d.fort) }),
      order: C.rallyOrder(r).concat([uid]), sent: (r.sent || 0) + A.n, arrive });
    rlIncPut(tx, K, r.owner, inc, rid, { n: Object.keys(r.members).length + 1, sent: (r.sent || 0) + A.n, arrive }, now);
    busy[uid] = rid; tx.set(bref, { busy });
    return { ok: true, army: A.army };
  });
});
exports.rallyCancel = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), rid = sgId(d.rid);
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid), rref = db.doc(rlRoot(K, me.aid) + "/r/" + rid), rs = await tx.get(rref); if (!rs.exists) throw new C.GameError("not-found", "no such rally");
    const r = rs.data(); if (r.done) return { ok: true, dup: true };
    if (r.leader !== uid) throw new C.GameError("permission-denied", "only the rally leader can cancel it");
    if (now >= r.launch) throw new C.GameError("failed-precondition", "the rally has already marched");
    const bref = db.doc(rlRoot(K, me.aid)), [bs, inc] = await Promise.all([tx.get(bref), tx.get(rlIncRef(K, r.owner))]), busy = Object.assign({}, (bs.exists && bs.data().busy) || {});
    Object.keys(r.members).forEach((u) => { if (busy[u] === rid) delete busy[u]; }); tx.set(bref, { busy });
    tx.update(rref, { done: true, cancelled: true, res: null }); rlIncPut(tx, K, r.owner, inc, rid, null, now);
    rlChat(tx, K, me.aid, "📣 " + r.lname + "'s rally on " + r.oname + " was called off - troops are home.", now);
    return { ok: true };
  });
});
exports.rallyOrder = wrap(async (req, uid, R, d) => { /* the leader sets the hero line (Harley: join order, the rally leader can reorder) */
  const K = kingdomRoot(R, d.srv), now = Date.now(), rid = sgId(d.rid);
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid), rref = db.doc(rlRoot(K, me.aid) + "/r/" + rid), rs = await tx.get(rref); if (!rs.exists) throw new C.GameError("not-found", "no such rally");
    const r = rs.data(); if (r.done || now >= (r.arrive || 0)) throw new C.GameError("failed-precondition", "too late - the rally is fighting");
    if (r.leader !== uid) throw new C.GameError("permission-denied", "only the rally leader can change the line");
    const order = C.rallyOrder(r, d.order); tx.update(rref, { order }); return { ok: true, order };
  });
});
/* the garrison in a city that still counts: members of the owner's alliance right now, with a readable save */
async function garrisonFor(R, K, owner) {
  const gs = await db.doc(K + "garrison/" + owner).get(), g = gs.exists ? gs.data() || {} : {}, gm = g.m || {}, ids = Object.keys(gm);
  if (!ids.length || String(owner).startsWith("bot_")) return { list: [], saves: {}, gears: {}, order: [] };
  const [oix, ixs] = await Promise.all([db.doc(K + "allyindex/" + owner).get(), Promise.all(ids.map((u) => db.doc(K + "allyindex/" + u).get()))]);
  const oaid = oix.exists ? oix.data().aid : null, ok = ids.filter((u, i) => oaid && ixs[i].exists && ixs[i].data().aid === oaid);
  const [svs, gps, vps, ats] = await Promise.all([Promise.all(ok.map((u) => rlSaveRef(R, u).get())), Promise.all(ok.map((u) => gearPubRef(R, u).get())), vipLevels(R, ok), oaid ? atRef(K, oaid).get() : null]), saves = {}, gears = {};
  const atl = C.atLevels(ats && ats.exists ? ats.data() : null, Date.now()); /* v1992: they are all in the owner's alliance */
  ok.forEach((u, i) => { if (svs[i].exists) saves[u] = atOn(vipOn(svs[i].data(), vps[u]), atl); if (gps[i].exists && (gps[i].data() || {}).g) gears[u] = gps[i].data().g; }); /* v1991: + real VIP levels */
  return { list: ok.filter((u) => saves[u]).map((u) => Object.assign({ uid: u }, gm[u])), saves, gears, order: C.garOrder(g) };
}
exports.rallyHit = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), rid = sgId(d.rid);
  if (!Ref.has(R)) throw new C.GameError("failed-precondition", "rallies need the fight referee");
  const ix = await db.doc(K + "allyindex/" + uid).get(), aid = ix.exists ? ix.data().aid : null; if (!aid) throw new C.GameError("failed-precondition", "not in an alliance");
  const rref = db.doc(rlRoot(K, aid) + "/r/" + rid), rs = await rref.get(); if (!rs.exists) throw new C.GameError("not-found", "no such rally");
  const r = rs.data(); if (r.done) return { ok: true, dup: true, res: r.res || null };
  if (now < (r.arrive || 0)) throw new C.GameError("failed-precondition", "not yet");
  const cs0 = await cityRef(R, r.tile, d.srv).get(), city0 = cs0.exists ? cs0.data() : null; let res, applied = [];
  if (!city0 || city0.owner !== r.owner) res = { win: false, gone: true };
  else { /* the referee fights it from everyone's saves (outside the transaction - it reads a lot) */
    const ids = [r.leader].concat(C.rallyOrder(r)), owner = r.owner, G = await garrisonFor(R, K, owner);
    const [aSv, lw, oSv0, oG, vl, atl, inc0] = await Promise.all([Promise.all(ids.map((u) => rlSaveRef(R, u).get())), walletRef(R, r.leader).get(), rlSaveRef(R, owner).get(), gearPubRef(R, owner).get(), vipLevels(R, ids.concat([owner])), atFor(R, K, [r.leader, owner]), rlIncRef(K, owner).get()]);
    const oSv = { exists: oSv0.exists, data: () => Ref.pendingSave(R, oSv0.data(), rlPending(inc0, owner)) }; applied = ((oSv0.exists && oSv0.data()) || {}).warDef || []; /* v2110 */
    const saves = Object.assign({}, G.saves), gears = Object.assign({}, G.gears); ids.forEach((u, i) => { if (aSv[i].exists) saves[u] = atOn(vipOn(aSv[i].data(), u === r.leader ? vipFromWallet(lw) : vl[u]), atl[r.leader]); }); /* v1991: + real VIP levels; v1992: + the rally's alliance tech */
    const lg = (lw.data() || {}).govGear; if (lg) gears[r.leader] = lg; else delete gears[r.leader];
    res = Ref.rallyFight(R, { leader: r.leader, order: C.rallyOrder(r), armies: r.armies, heroes: r.heroes, forts: r.forts || {} }, saves, gears, oSv.exists ? atOn(vipOn(oSv.data(), vl[owner]), atl[owner]) : {}, oG.exists ? (oG.data() || {}).g || null : null, G.list, owner, rid, G.order);
  }
  return db.runTransaction(async (tx) => {
    const r2 = (await tx.get(rref)).data() || {}; if (r2.done) return { ok: true, dup: true, res: r2.res || null };
    const cs = await tx.get(cityRef(R, r.tile, d.srv)), city = cs.exists ? cs.data() : null, bref = db.doc(rlRoot(K, aid)), [bs, inc, oix] = await Promise.all([tx.get(bref), tx.get(rlIncRef(K, r.owner)), tx.get(db.doc(K + "allyindex/" + r.owner))]), gars = Object.keys(res.dLosses || {}).filter((u) => u !== r.owner);
    const gs = gars.length ? await tx.get(db.doc(K + "garrison/" + r.owner)) : null, gincs = await Promise.all(gars.map((u) => tx.get(rlIncRef(K, u))));
    const win = !!res.win && !res.shield && !!city && city.owner === r.owner, hit = win ? C.decideHit(city, now) : null, P = hit ? await patchesRead(tx, R, d.srv, [r.tile]) : null;
    if (hit) { tx.update(cityRef(R, r.tile, d.srv), hit.cityPatch); patchPut(P, r.tile, Object.assign({}, city, hit.cityPatch)); patchesWrite(tx, P); }
    const busy = Object.assign({}, (bs.exists && bs.data().busy) || {}); Object.keys(r2.members || {}).forEach((u) => { if (busy[u] === rid) delete busy[u]; }); tx.set(bref, { busy });
    const out = { v: 2, win, at: now, shield: !!res.shield, gone: !!res.gone, undefended: !!res.undefended, ap: res.ap | 0, dp: res.dp | 0, aLeft: res.aLeft | 0, dLeft: res.dLeft | 0, ticks: res.ticks | 0,
      used: res.used || null, nA: res.nA | 0, nD: res.nD | 0, losses: res.losses || {}, def: res.def || [], dLead: res.dLead || null, hit: hit ? { before: hit.before, after: hit.after, zeroed: hit.zeroed } : null };
    tx.update(rref, { done: true, res: out });
    rlIncPut(tx, K, r.owner, inc, rid, { done: true, res: { v: 2, win: out.win, at: now, ap: out.ap, dp: out.dp, aLeft: out.aLeft, dLeft: out.dLeft, nA: out.nA, nD: out.nD, gone: out.gone, shield: out.shield, undefended: out.undefended, def: out.def, hit: out.hit,
      losses: res.dLosses || {}, dArmy: res.dArmy || {} }, owner: r.owner, lname: r.lname, tag: r.tag || "", at: r.at || now }, now, applied); /* v1989: the defender's report; v2110: their game books the losses from it */
    if (gars.length) garHit(tx, K, r.owner, gs, gars, gincs, res.dLosses, rid, { gar: true, owner: r.owner, oname: r.oname, tile: r.tile, tag: r.tag || "", lname: r.lname, n: Object.keys(r.members || {}).length, sent: r.sent || 0, at: now, done: true,
      res: { v: 2, win: out.win, at: now, ap: out.ap, dp: out.dp, aLeft: out.aLeft, dLeft: out.dLeft, nA: out.nA, nD: out.nD, def: out.def, hit: out.hit, losses: res.dLosses, dArmy: res.dArmy || {} } }, now);
    const defAid = oix.exists ? oix.data().aid : null; if (defAid && !out.gone) rlDefChat(tx, K, defAid, (win ? "💥 " + r.oname + "'s city was hit by " + (r.tag ? "[" + r.tag + "] " : "") + r.lname + "'s rally" + (hit && hit.zeroed ? " and raided." : ".") : "🛡️ " + r.oname + "'s city held against " + (r.tag ? "[" + r.tag + "] " : "") + r.lname + "'s rally!"), now);
    rlChat(tx, K, aid, "📣 Rally on " + r.oname + ": " + (out.gone ? "the city wasn't there any more - troops are home." : out.shield ? "a Peace Shield went up - no battle." : win ? "Victory! " + (out.undefended ? "Undefended - " : "") + "their base took a hit" + (hit.zeroed ? " and was raided." : " (" + hit.before.toLocaleString("en-US") + " -> " + hit.after.toLocaleString("en-US") + " HP).") : "Defeat."), now);
    return { ok: true, res: out };
  });
}, { memory: "1GiB", timeoutSeconds: 120 });
exports.garrisonSend = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), now = Date.now(), tile = String(d.tileId || ""); C.rallyTile(tile);
  return db.runTransaction(async (tx) => {
    const me = await sgMember(tx, K, uid), cs = await tx.get(cityRef(R, tile, d.srv)), city = cs.exists ? cs.data() : null;
    if (!city || !city.owner) throw new C.GameError("not-found", "no_city");
    const owner = String(city.owner); if (owner === uid) throw new C.GameError("failed-precondition", "own_city");
    const oix = await tx.get(db.doc(K + "allyindex/" + owner)); if (!oix.exists || oix.data().aid !== me.aid) throw new C.GameError("failed-precondition", "you can only reinforce your alliance's cities");
    await homeInKingdom(tx, R, uid, d);
    const oref = db.doc(K + "garout/" + uid), os = await tx.get(oref); if (os.exists) throw new C.GameError("failed-precondition", "your troops are already reinforcing a city - recall them first");
    const gref = db.doc(K + "garrison/" + owner), gs = await tx.get(gref), g = gs.exists ? gs.data() || {} : {}, gm = Object.assign({}, g.m || {});
    if (Object.keys(gm).length >= C.RALLY.GAR_MAX) throw new C.GameError("resource-exhausted", "that city already has " + C.RALLY.GAR_MAX + " garrisons");
    const [sv, osv] = await Promise.all([tx.get(rlSaveRef(R, uid)), tx.get(rlSaveRef(R, owner))]), save = sv.exists ? sv.data() : {}, heroes = C.rallyHeroes(d.heroes, save), A = rlArmy(d, save, heroes);
    const room = Math.max(0, C.sgRallyCap(osv.exists ? osv.data() : {}, []) - C.garTotal(g)); /* a city holds up to its owner's rally size in garrison troops */
    if (A.n > room) throw new C.GameError("resource-exhausted", room > 0 ? "only " + room.toLocaleString("en-US") + " more troops fit in that city" : "that city's garrison is full");
    gm[uid] = { n: lbName(d.name), army: A.army, heroes, fort: rlFort(d.fort), at: now, aid: me.aid };
    tx.set(gref, { m: gm, order: C.garOrder({ m: gm, order: g.order }) }); tx.set(oref, { owner, tile, at: now });
    return { ok: true, army: A.army, owner };
  });
});
exports.garrisonRecall = wrap(async (req, uid, R, d) => { /* my garrison comes home - or (d.member) the city owner sends someone's garrison home */
  const K = kingdomRoot(R, d.srv), who = d.member ? String(d.member) : uid; if (!PID_RE.test(who)) throw new C.GameError("invalid-argument", "bad player");
  return db.runTransaction(async (tx) => {
    const oref = db.doc(K + "garout/" + who), os = await tx.get(oref); if (!os.exists) return { ok: true, none: true };
    const owner = os.data().owner; if (who !== uid && owner !== uid) throw new C.GameError("permission-denied", "only the city owner can send a garrison home");
    const gref = db.doc(K + "garrison/" + owner), gs = await tx.get(gref), g = gs.exists ? gs.data() || {} : {}, gm = Object.assign({}, g.m || {}), had = gm[who] || null;
    delete gm[who]; tx.set(gref, { m: gm, order: C.garOrder({ m: gm, order: g.order }) }); tx.delete(oref);
    return { ok: true, army: had ? had.army : null, owner };
  });
});
exports.garrisonOrder = wrap(async (req, uid, R, d) => { /* the city owner sets the garrison line (default: the order they arrived) */
  const K = kingdomRoot(R, d.srv);
  return db.runTransaction(async (tx) => {
    const gref = db.doc(K + "garrison/" + uid), gs = await tx.get(gref); if (!gs.exists) throw new C.GameError("not-found", "no garrison in your city");
    const order = C.garOrder(gs.data(), d.order); tx.update(gref, { order }); return { ok: true, order };
  });
});

// ---- account dates ----
// "Account created" and "last seen" only. No IPs, devices or sessions. Called by the game once per session (and at most hourly).
exports.touch = wrap(async (req, uid, R) => {
  const ref = db.doc(R + "players/" + uid + "/meta/account"), now = Date.now(), lo = (await liveopsConfig(R)) || C.normalizeLiveops({});
  return db.runTransaction(async (tx) => {
    const s = await tx.get(ref), d = s.exists ? s.data() : {};
    if (d.lastSeen && now - d.lastSeen < 10 * 60 * 1000) return { createdAt: d.createdAt, lastSeen: d.lastSeen, cb: C.comebackCheck(d, lo.cb, now) };
    const cb = C.comebackCheck(d, lo.cb, now); /* v1631: back after cb.away days -> Welcome Back starts today */
    const out = { createdAt: d.createdAt || now, lastSeen: now }; if (cb) out.cb = cb; /* only kept while there is one (the account doc stays just the dates otherwise) */
    tx.set(ref, out, { merge: true }); return Object.assign({ cb: cb || null }, out);
  });
});

// ---- mail (admin gifts of any catalogue item) ----
const mailCol = (R, uid) => db.collection(R + "players/" + uid + "/mail");
function adminOnly(uid, req) { if (!isAdmin(uid, req)) throw new HttpsError("permission-denied", "admin only"); }
function validUid(u) { u = String(u || ""); if (!/^[A-Za-z0-9_-]{6,128}$/.test(u)) throw new HttpsError("invalid-argument", "bad uid"); return u; }
async function allPlayerIds(R) { /* every player that has data in this environment (bots excluded) */
  const refs = await db.collection(R + "players").listDocuments();
  return refs.map((r) => r.id).filter((id) => !id.startsWith("bot_") && !id.startsWith("guest-"));
}

// Send a mail with items to one player (uid) or everyone (all: true). Nothing is given until the player claims it.
exports.adminSendMail = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const mail = C.makeMail(d.title, d.body, d.items, uid, Date.now(), d.category);
  const targets = d.all === true ? await allPlayerIds(R) : [validUid(d.uid)];
  for (let i = 0; i < targets.length; i += 400) {
    const batch = db.batch();
    targets.slice(i, i + 400).forEach((t) => batch.set(mailCol(R, t).doc(), mail));
    await batch.commit();
  }
  await db.collection(R + "adminlog").add({ by: uid, mail: { title: mail.title, items: mail.items }, to: d.all === true ? "ALL" : targets[0], count: targets.length, at: Date.now() });
  return { sent: targets.length };
});

/* v1994: Mail -> Claim All in ONE request (it was one request per mail, one after another). Up to 30 mails; each is claimed once, like claimMail. */
/* v2088: mail the player's unclaimed Daily Tasks / activity chests from their last played day (C.decideDailyMissed). The game keeps that day's record
   in the save as dailyPrev at the day change and calls this once the save is up; wallet.dmail stops a day mailing twice. */
const SHARD_ITEMS = require("./items.json");
exports.mailDailyMissed = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const now = Date.now(), today = Math.floor(now / 86400000);
  const [sv, ws, fs] = await Promise.all([tx.get(db.doc(R + "players/" + uid + "/save/main")), tx.get(walletRef(R, uid)), tx.get(fightRef(R, uid))]);
  const save = sv.data() || {}, wd = ws.data() || {}, f = fs.data() || {}, prev = save.dailyPrev;
  const arenaOk = (day) => (f.ad === day ? (f.an || 0) >= 3 : (f.ad == null || f.ad < day ? false : undefined)); /* later fights wrote over that day: trust the save */
  const heroOk = (h) => /^[a-z0-9]+$/.test(h) && !!SHARD_ITEMS["shards_" + h] && !!(save.heroes && save.heroes[h] && save.heroes[h].owned);
  const r = C.decideDailyMissed(prev, wd, now, arenaOk, heroOk, ((save.buildings || {}).townhall || {}).level);
  if (!r) {
    if (prev && prev.day >= 0 && prev.day < today && !(wd.dmail >= prev.day)) tx.set(walletRef(R, uid), { dmail: prev.day }, { merge: true });
    return { mailed: false, day: prev && prev.day >= 0 ? prev.day : null };
  }
  const date = new Date(r.day * 86400000).toISOString().slice(0, 10), parts = [];
  if (r.tasks.length) parts.push(r.tasks.length + " finished task" + (r.tasks.length > 1 ? "s" : ""));
  if (r.chests.length) parts.push(r.chests.length + " activity chest" + (r.chests.length > 1 ? "s" : ""));
  const ref = mailCol(R, uid).doc();
  tx.set(ref, C.makeMail("Unclaimed Daily Tasks", "Daily Tasks (" + date + " UTC): you didn't collect " + parts.join(" and ") + " before the daily reset, so here they are.", r.items, "server", now, "system"));
  tx.set(walletRef(R, uid), { dmail: r.day }, { merge: true });
  return { mailed: true, id: ref.id, tasks: r.tasks.length, chests: r.chests.length, day: r.day };
}));
exports.claimMailBatch = wrap(async (req, uid, R, d) => {
  const ids = (Array.isArray(d.ids) ? d.ids : []).slice(0, 30).map((x) => String(x || "").replace(/[^A-Za-z0-9_-]/g, "")).filter(Boolean);
  if (!ids.length) return { results: [], gems: null };
  return db.runTransaction(async (tx) => {
    const refs = ids.map((id) => mailCol(R, uid).doc(id)), snaps = await Promise.all(refs.map((r) => tx.get(r))), ws = await tx.get(walletRef(R, uid)), w0 = ws.data() || {}, now = Date.now();
    let gems = w0.gems || 0, walletPatch = null; const results = [];
    snaps.forEach((ms, i) => {
      let r; try { r = C.decideMailClaim(ms.exists ? ms.data() : null, now); } catch (e) { results.push({ id: ids[i], ok: false, err: String(e.message || e) }); return; }
      if (r.dup) { results.push({ id: ids[i], ok: true, dup: true, items: r.list, claimedAt: ms.data().claimedAt }); return; }
      r.list.forEach((x) => {
        if (x.kind === "wallet" && x.id === "gems") { gems += x.qty; walletPatch = Object.assign(walletPatch || {}, { gems }); ledger(tx, R, uid, "gems", x.qty, gems, "mail", refs[i].id); }
        else if (x.kind === "wallet") { const nv = Math.max(0, Math.floor((walletPatch && walletPatch[x.id] != null ? walletPatch[x.id] : w0[x.id]) || 0)) + x.qty; walletPatch = Object.assign(walletPatch || {}, { [x.id]: nv }); ledger(tx, R, uid, x.id, x.qty, nv, "mail", refs[i].id); }
        else ledger(tx, R, uid, x.id, x.qty, null, "mail", refs[i].id); });
      tx.update(refs[i], r.patch); results.push({ id: ids[i], ok: true, dup: false, items: r.list, claimedAt: r.patch.claimedAt });
    });
    if (walletPatch) tx.set(walletRef(R, uid), Object.assign(walletPatch, gkPut(w0, d.gk)), { merge: true });
    if (walletPatch && walletPatch.vipXp != null) tx.set(vipPubRef(R, uid), { v: C.vipLevel(walletPatch.vipXp), t: Date.now() });
    return { results, gems };
  });
});
// Player claims a mail: once only. Server-held items (gems) are added here; save items are returned for the game to add to the save.
exports.claimMail = wrap(async (req, uid, R, d) => {
  const ref = mailCol(R, uid).doc(String(d.id || "x").replace(/[^A-Za-z0-9_-]/g, ""));
  return db.runTransaction(async (tx) => {
    const [ms, ws] = await Promise.all([tx.get(ref), tx.get(walletRef(R, uid))]);
    const r = C.decideMailClaim(ms.exists ? ms.data() : null, Date.now());
    if (r.dup) return { dup: true, id: ref.id, items: r.list, claimedAt: ms.data().claimedAt };
    let gems = (ws.data() || {}).gems || 0, walletPatch = null;
    const w0 = ws.data() || {};
    r.list.forEach((x) => {
      if (x.kind === "wallet" && x.id === "gems") { gems += x.qty; walletPatch = Object.assign(walletPatch || {}, { gems }); ledger(tx, R, uid, "gems", x.qty, gems, "mail", ref.id); }
      else if (x.kind === "wallet") { const nv = Math.max(0, Math.floor((walletPatch && walletPatch[x.id] != null ? walletPatch[x.id] : w0[x.id]) || 0)) + x.qty; walletPatch = Object.assign(walletPatch || {}, { [x.id]: nv }); ledger(tx, R, uid, x.id, x.qty, nv, "mail", ref.id); } /* v1842: Arcsteel, Gear Reset */
      else ledger(tx, R, uid, x.id, x.qty, null, "mail", ref.id);
    });
    if (walletPatch) tx.set(walletRef(R, uid), Object.assign(walletPatch, gkPut(w0, d.gk)), { merge: true });
    if (walletPatch && walletPatch.vipXp != null) tx.set(vipPubRef(R, uid), { v: C.vipLevel(walletPatch.vipXp), t: Date.now() }); /* v1991: VIP XP by mail */
    tx.update(ref, r.patch);
    return { dup: false, id: ref.id, items: r.list, gems, claimedAt: r.patch.claimedAt };
  });
});

// ---- v1842: Overlord gear. Upgrade one piece one step (pays Arcsteel), or reset one piece (uses a Gear Reset item, full Arcsteel refund).
// The levels are mirrored to players/<uid>/pub/gear so other players' games read the real values when they fight this player.
const gearPubRef = (R, uid) => db.doc(R + "players/" + uid + "/pub/gear");
exports.gearUpgrade = wrap(async (req, uid, R, d) => { const out = await db.runTransaction(async (tx) => {
  const piece = String(d.piece || "");
  const [ws, ss] = await Promise.all([tx.get(walletRef(R, uid)), tx.get(db.doc(R + "players/" + uid + "/save/main"))]);
  const sv = ss.exists ? ss.data() || {} : {}, th = (sv.buildings && sv.buildings.townhall && +sv.buildings.townhall.level) || 0, w0 = ws.data() || {};
  if (d.to != null) { /* v1995: the game shows each upgrade on the tap and sends the step it showed (d.to) - a resend / a step already reached = nothing charged, a step out of order = refused */
    const cur = C.gearStep(w0, piece), to = Math.trunc(+d.to);
    if (cur >= to) return { dup: true, piece, step: cur, arcsteel: Math.max(0, Math.floor(w0.arcsteel || 0)), govGear: w0.govGear || {} };
    if (cur + 1 !== to) throw new C.GameError("failed-precondition", "out_of_step", { step: cur });
  }
  const r = C.decideGearUpgrade(w0, piece, th);
  const best0 = Math.max(C.gearStep(w0, piece), Math.trunc(+((w0.gearBest || {})[piece] == null ? -1 : w0.gearBest[piece]))); /* v2118: only a new best step scores in Strongest Overlord (a reset pays the Arcsteel back) */
  tx.set(walletRef(R, uid), { arcsteel: r.arcsteel, govGear: r.govGear, gearBest: Object.assign({}, w0.gearBest || {}, { [piece]: Math.max(best0, r.step) }) }, { merge: true });
  tx.set(gearPubRef(R, uid), { g: r.govGear, t: Date.now() });
  ledger(tx, R, uid, "arcsteel", -r.cost, r.arcsteel, "gear_" + piece, String(r.step));
  return { piece, step: r.step, cost: r.cost, arcsteel: r.arcsteel, govGear: r.govGear, so: r.step > best0 ? r.cost : 0 };
}); if (out.so > 0) await soBump(R, uid, { arc: out.so }); return out; });
exports.gearReset = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const piece = String(d.piece || "");
  const ws = await tx.get(walletRef(R, uid)), w0 = ws.data() || {};
  if (d.from != null && C.gearStep(w0, piece) < 0) return { dup: true, piece, refund: 0, arcsteel: Math.max(0, Math.floor(w0.arcsteel || 0)), gearReset: Math.max(0, Math.floor(w0.gearReset || 0)), govGear: w0.govGear || {} }; /* v1995: a resend after the reset went through */
  const r = C.decideGearReset(w0, piece);
  tx.set(walletRef(R, uid), { arcsteel: r.arcsteel, gearReset: r.gearReset, govGear: r.govGear, gearBest: Object.assign({}, w0.gearBest || {}, { [piece]: Math.max(C.gearStep(w0, piece), Math.trunc(+((w0.gearBest || {})[piece] == null ? -1 : w0.gearBest[piece]))) }) }, { merge: true }); /* v2118 gearBest */
  tx.set(gearPubRef(R, uid), { g: r.govGear, t: Date.now() });
  ledger(tx, R, uid, "arcsteel", r.refund, r.arcsteel, "gear_reset_" + piece, null);
  ledger(tx, R, uid, "gearReset", -1, r.gearReset, "gear_reset_" + piece, null);
  return { piece, refund: r.refund, arcsteel: r.arcsteel, gearReset: r.gearReset, govGear: r.govGear };
}));

// ---- v1968: delivery receipts (Dot's review #3: "if the response is lost after the server commits, there's no automatic redelivery ... I'd save a receipt so
// the player can safely retry without losing items or paying twice"). Whenever the server hands out items the GAME must add to its save, it writes
// players/<uid>/receipts/<id> { items, why, at } in the same transaction. The game adds a receipt's items once (it remembers the id in its save, state.rcpt),
// fetches any receipt it hasn't applied (a lost response), and acknowledges a receipt only after a cloud save that includes it - then it is deleted here.
const rcptCol = (R, uid) => db.collection(R + "players/" + uid + "/receipts");
function receipt(tx, R, uid, items, why) { const it = {}; Object.keys(items || {}).forEach((k) => { const n = Math.floor(items[k]); if (n > 0) it[k] = n; }); if (!Object.keys(it).length) return null;
  const ref = rcptCol(R, uid).doc(); tx.set(ref, { items: it, why: String(why || ""), at: Date.now() }); return ref.id; }
exports.ackReceipts = wrap(async (req, uid, R, d) => {
  const ids = (Array.isArray(d.ids) ? d.ids : []).slice(0, 100).map(String).filter((x) => /^[A-Za-z0-9_-]{6,40}$/.test(x));
  if (ids.length) { const b = db.batch(); ids.forEach((x) => b.delete(db.doc(R + "players/" + uid + "/receipts/" + x))); await b.commit(); }
  return { acked: ids.length };
});

// ---- v1965: Merchant trade ships (rules: C.decideTrade*). Player state: wallet.trade (+ wallet.tradeVoucher); ships: <kingdom>trades/<id>
// (everyone in the kingdom can read them; only these functions write them). Items held by the server (gems, Arcsteel, vouchers) go into the
// wallet here; everything else is returned for the game to add to the save (and recorded in the ledger).
const tradeRef = (R, srv, id) => db.doc(kingdomRoot(R, srv) + "trades/" + id);
const TRADE_ID_RE = /^[A-Za-z0-9_-]{6,40}$/;
async function tradeMe(R, uid, heroes) { /* v1980: only the two numbers it needs from the saved game (the whole save is ~100 KB) */
  const sv = (await db.getAll(db.doc(R + "players/" + uid + "/save/main"), { fieldMask: ["buildings.townhall.level", "power"].concat(heroes ? ["heroes"] : []) }))[0], s = sv.exists ? sv.data() || {} : {};
  return { th: (s.buildings && s.buildings.townhall && +s.buildings.townhall.level) || 0, power: +s.power || 0, save: s };
}
function tradePay(tx, R, uid, wd, items, reason, ref) {
  const patch = {}, save = {};
  Object.keys(items || {}).forEach((id) => { const n = Math.floor(items[id]); if (!(n > 0)) return;
    if (C.TRADE_WALLET_ITEMS.indexOf(id) >= 0) { const bal = Math.max(0, Math.floor(wd[id] || 0)) + n; patch[id] = bal; wd[id] = bal; ledger(tx, R, uid, id, n, bal, reason, ref); }
    else { save[id] = n; if (C.LEDGER_ITEMS.indexOf(id) >= 0) ledger(tx, R, uid, id, n, null, reason, ref); } });
  return { patch, save };
}
const tradeName = (d) => String((d && d.name) || "").replace(/[<>]/g, "").trim().slice(0, 16);
/* v1965 follow-up (Harley / ChatGPT review, 2 Dec): a raid's win is still reported by the raider's game, so trade ships stay TEST-only on the server
   (the LIVE game has no Trade screen, but these functions could be called with env "live" directly) until the server fights the raid itself. */
function tradeTestOnly(R) { if (R !== "envs/test/") throw new C.GameError("permission-denied", "trade_test_only"); }
exports.tradeRoll = wrap(async (req, uid, R, d) => {
  if (d && d.warm) return { warm: true }; /* v1980: the Trade screen wakes this function when it opens (its first answer after a sleep takes ~2 s) */
  tradeTestOnly(R);
  const me = await tradeMe(R, uid);
  return db.runTransaction(async (tx) => { const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {};
    const r = C.decideTradeRoll(wd.trade, me.th, Date.now(), Math.random);
    tx.set(walletRef(R, uid), { trade: r.trade }, { merge: true });
    return { trade: r.trade, tradeVoucher: wd.tradeVoucher || 0, gems: wd.gems || 0 }; });
});
exports.tradeReroll = wrap(async (req, uid, R, d) => {
  if (d && d.warm) return { warm: true }; /* v1980: the Trade screen wakes this function when it opens (its first answer after a sleep takes ~2 s) */
  tradeTestOnly(R);
  const me = await tradeMe(R, uid);
  return db.runTransaction(async (tx) => { const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {};
    const r = C.decideTradeReroll(wd.trade, String(d.pay || ""), wd, me.th, Date.now(), Math.random);
    if (r.cost === "gems") ledger(tx, R, uid, "gems", -C.TRADE.REROLL_GEMS, r.gems, "trade_reroll", null);
    if (r.cost === "voucher") ledger(tx, R, uid, "tradeVoucher", -1, r.tradeVoucher, "trade_reroll", null);
    tx.set(walletRef(R, uid), { trade: r.trade, gems: r.gems, tradeVoucher: r.tradeVoucher }, { merge: true });
    return { trade: r.trade, gems: r.gems, tradeVoucher: r.tradeVoucher, cost: r.cost }; });
});
exports.tradeSend = wrap(async (req, uid, R, d) => {
  if (d && d.warm) return { warm: true }; /* v1980: the Trade screen wakes this function when it opens (its first answer after a sleep takes ~2 s) */
  tradeTestOnly(R);
  const me = await tradeMe(R, uid, true), team = C.tradeTeam(d, me.save), K = kingdomRoot(R, d.srv), ai = await db.doc(K + "allyindex/" + uid).get(), ax = ai.exists ? ai.data() || {} : {};
  const out = await db.runTransaction(async (tx) => {
    if (d.srv !== undefined || d.home !== undefined) await homeInKingdom(tx, R, uid, d);
    const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}, ref = db.collection(K + "trades").doc();
    const r = C.decideTradeSend(wd.trade, d.from, { uid, name: tradeName(d), aid: ax.aid || null, tag: ax.tag || "", power: me.power, th: me.th, team }, ref.id, Date.now(), Math.random);
    tx.set(ref, r.ship); tx.set(walletRef(R, uid), { trade: r.trade }, { merge: true });
    return { id: ref.id, ship: r.ship, trade: r.trade }; });
  await soBump(R, uid, { ship: 1 }); return out;
});
exports.tradeRaid = wrap(async (req, uid, R, d) => {
  if (d && d.warm) return { warm: true }; /* v1980: the Trade screen wakes this function when it opens (its first answer after a sleep takes ~2 s) */
  tradeTestOnly(R);
  const id = String(d.id || ""); if (!TRADE_ID_RE.test(id)) throw new C.GameError("invalid-argument", "bad_ship");
  const K = kingdomRoot(R, d.srv), sref = tradeRef(R, d.srv, id);
  /* v1966 (Harley 2 Dec, after a code review): the SERVER fights the raid - from both players' saves and their server-held Overlord Gear, with the game's
     own rules (functions/referee.js). The game no longer says who won; it only shows the result returned here. */
  const s0 = await sref.get(), ship0 = s0.exists ? s0.data() : null;
  if (!ship0) throw new C.GameError("not-found", "no_ship");
  if (ship0.o === uid) throw new C.GameError("failed-precondition", "own_ship");
  const base = (u) => R + "players/" + u + "/";
  const [rs, os, og, rw] = await Promise.all([db.doc(base(uid) + "save/main").get(), db.doc(base(ship0.o) + "save/main").get(), gearPubRef(R, ship0.o).get(), walletRef(R, uid).get()]);
  if (!os.exists) throw new C.GameError("failed-precondition", "owner_unreadable");
  const fight = Ref.raidFight(R, rs.exists ? rs.data() : {}, ((rw.data() || {}).govGear) || null, os.data(), og.exists ? (og.data() || {}).g || null : null, ship0.o, id + "|" + uid,
    { atk: C.tradeTeam(d, rs.exists ? rs.data() : {}), def: Array.isArray(ship0.fh) ? { fh: ship0.fh, ff: ship0.ff | 0 } : null }); /* v2113: the formation the raider picked against the formation on the ship */
  if (fight.noHeroes) throw new C.GameError("failed-precondition", "no_heroes");
  const out = await db.runTransaction(async (tx) => {
    const [ss, ws, ai, ow] = await Promise.all([tx.get(sref), tx.get(walletRef(R, uid)), tx.get(db.doc(K + "allyindex/" + uid)), tx.get(walletRef(R, ship0.o))]); /* v1990: + the owner's wallet (their Defense report) */
    const ship = ss.exists ? ss.data() : null, ax = ai.exists ? ai.data() || {} : {};
    const ally = !!(ship && ship.o !== uid && await sameAlliance(tx, R, uid, ship.o, d.srv));
    const wd = ws.data() || {}, r = C.decideTradeRaid(ship, wd.trade, { uid, name: tradeName(d), tag: ax.tag || "" }, fight.win === true, ally, Date.now(), Math.random, fight, ((ow.data() || {}).trade) || null); /* v1986: fight kept for the reports */
    const pay = tradePay(tx, R, uid, wd, C.tradeTotals(r.took), "trade_raid", id);
    tx.update(sref, r.shipPatch); tx.set(walletRef(R, uid), Object.assign({ trade: r.trade }, pay.patch), { merge: true });
    if (ship.o === ship0.o && !String(ship0.o).startsWith("bot_")) tx.set(walletRef(R, ship0.o), { trade: r.ownerTrade }, { merge: true }); /* v1990: the owner's Warfare gets the Defense Victory / Defeat now */
    return { trade: r.trade, took: r.took, items: pay.save, wallet: pay.patch, rcpt: receipt(tx, R, uid, pay.save, "trade_raid"), entry: r.entry, fight: { win: fight.win, ap: fight.ap, dp: fight.dp, aLeft: fight.aLeft, dLeft: fight.dLeft } }; });
  if (out.fight && out.fight.win) await soBump(R, uid, { raid: 1 }); return out;
}, { memory: "512MiB", timeoutSeconds: 60 });
exports.tradeClaim = wrap(async (req, uid, R, d) => {
  tradeTestOnly(R);
  const id = String(d.id || ""); if (!TRADE_ID_RE.test(id)) throw new C.GameError("invalid-argument", "bad_ship");
  return db.runTransaction(async (tx) => {
    const sref = tradeRef(R, d.srv, id), [ss, ws] = await Promise.all([tx.get(sref), tx.get(walletRef(R, uid))]);
    const wd = ws.data() || {};
    if (!ss.exists) { const t = C.tradeState(wd.trade, Date.now()); t.out = t.out.filter((x) => x.id !== id); tx.set(walletRef(R, uid), { trade: t }, { merge: true }); return { gone: true, trade: t }; } /* claimed before (or never existed): just tidy my list */
    const r = C.decideTradeClaim(ss.data(), wd.trade, uid, id, Date.now());
    const pay = tradePay(tx, R, uid, wd, r.items, "trade_ship", id);
    tx.delete(sref); tx.set(walletRef(R, uid), Object.assign({ trade: r.trade }, pay.patch), { merge: true });
    return { trade: r.trade, got: r.got, items: pay.save, wallet: pay.patch, rcpt: receipt(tx, R, uid, pay.save, "trade_ship") }; });
});

// ---- v1967: alliances (rules: C.allyCheck*). Every membership change is made here; the database rules no longer let players write alliance docs,
// members, requests or allyindex (they can still update their own roster line: name / power / Town Hall, and post in their own alliance's chat).
const allyRef = (K, aid) => db.doc(K + "alliances/" + aid), memRef = (K, aid, pid) => db.doc(K + "alliances/" + aid + "/members/" + pid);
const reqRef = (K, aid, pid) => db.doc(K + "alliances/" + aid + "/requests/" + pid), idxRef = (K, pid) => db.doc(K + "allyindex/" + pid), tagRef = (K, tag) => db.doc(K + "allytags/" + tag);
const AID_RE = /^[a-z0-9_]{3,40}$/, PID_RE = /^[A-Za-z0-9_-]{4,64}$/;
async function allyStats(R, uid) { const sv = await db.doc(R + "players/" + uid + "/save/main").get(), s = sv.exists ? sv.data() || {} : {}; return { power: Math.max(0, Math.round(+s.power || 0)), th: (s.buildings && s.buildings.townhall && +s.buildings.townhall.level) || 1 }; }
const allyMember = (rank, d, st) => ({ rank, name: C.allyPlayerName(d.name), power: st.power, th: st.th, joinedAt: Date.now() });
const idxOf = (snap) => (snap.exists && snap.data() && snap.data().aid ? snap.data() : null);
function allyPid(d) { const pid = String(d.pid || ""); if (!PID_RE.test(pid)) throw new C.GameError("invalid-argument", "bad_player"); return pid; }
exports.allyCreate = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), name = C.allyName(d.name), tag = C.allyTag(d.tag), st = await allyStats(R, uid);
  const old = await db.collection(K + "alliances").where("tag", "==", tag).get(); if (old.docs.length) throw new C.GameError("already-exists", "tag_taken"); /* alliances made before the tag locks */
  return db.runTransaction(async (tx) => {
    const [me, tl] = await Promise.all([tx.get(idxRef(K, uid)), tx.get(tagRef(K, tag))]);
    C.allyCheckCreate(idxOf(me), name, tag); if (tl.exists) throw new C.GameError("already-exists", "tag_taken");
    const aid = tag.toLowerCase() + "_" + Date.now().toString(36), a = { name, tag, leader: uid, joinMode: "approval", minPower: 0, minTH: 1, memberCount: 1, createdAt: Date.now() };
    if (d.banner && typeof d.banner === "object") { a.banner = C.allyBanner(d.banner); if (C.ALLY_FLAG_EARN[a.banner.s]) a.banner.s = "point"; } /* v2021: the banner picked when making it (v2173: earned flags come later) */
    tx.set(allyRef(K, aid), a); tx.set(memRef(K, aid, uid), allyMember(5, { name: d.pname }, st)); /* d.name = the alliance's name, d.pname = mine */ tx.set(idxRef(K, uid), { aid, tag, rank: 5 }); tx.set(tagRef(K, tag), { aid });
    return { aid, alliance: a };
  });
});
exports.allyJoin = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), aid = String(d.aid || ""); if (!AID_RE.test(aid)) throw new C.GameError("invalid-argument", "bad_alliance");
  const st = await allyStats(R, uid);
  return db.runTransaction(async (tx) => {
    const [me, as] = await Promise.all([tx.get(idxRef(K, uid)), tx.get(allyRef(K, aid))]), a = as.exists ? as.data() : null;
    const how = C.allyCheckJoin(idxOf(me), a, st);
    if (how === "request") { tx.set(reqRef(K, aid, uid), { name: C.allyPlayerName(d.name), power: st.power, th: st.th, at: Date.now() }); return { requested: true }; }
    tx.set(memRef(K, aid, uid), allyMember(1, d, st)); tx.set(idxRef(K, uid), { aid, tag: a.tag, rank: 1 }); tx.update(allyRef(K, aid), { memberCount: (a.memberCount || 0) + 1 });
    return { joined: true, aid };
  });
});
exports.allyAccept = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), pid = allyPid(d);
  return db.runTransaction(async (tx) => {
    const ms = await tx.get(idxRef(K, uid)), me = idxOf(ms); C.allyCheckOfficer(me);
    const [rq, ts, as] = await Promise.all([tx.get(reqRef(K, me.aid, pid)), tx.get(idxRef(K, pid)), tx.get(allyRef(K, me.aid))]), a = as.exists ? as.data() : null;
    try { C.allyCheckAccept(me, rq.exists ? rq.data() : null, idxOf(ts), a); }
    catch (e) { if (e.message === "joined_elsewhere") tx.delete(reqRef(K, me.aid, pid)); else throw e; return { joinedElsewhere: true }; }
    const r = rq.data();
    tx.set(memRef(K, me.aid, pid), { rank: 1, name: C.allyPlayerName(r.name), power: Math.max(0, +r.power || 0), th: Math.max(1, +r.th || 1), joinedAt: Date.now() });
    tx.set(idxRef(K, pid), { aid: me.aid, tag: a.tag, rank: 1 }); tx.delete(reqRef(K, me.aid, pid)); tx.update(allyRef(K, me.aid), { memberCount: (a.memberCount || 0) + 1 });
    return { accepted: true };
  });
});
exports.allyDecline = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), pid = allyPid(d);
  return db.runTransaction(async (tx) => { const me = idxOf(await tx.get(idxRef(K, uid))); C.allyCheckOfficer(me); tx.delete(reqRef(K, me.aid, pid)); return { declined: true }; });
});
exports.allyKick = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), pid = allyPid(d);
  return db.runTransaction(async (tx) => {
    const [ms, ts] = await Promise.all([tx.get(idxRef(K, uid)), tx.get(idxRef(K, pid))]), me = idxOf(ms), target = idxOf(ts);
    C.allyCheckKick(me, target, uid, pid); const as = await tx.get(allyRef(K, me.aid)), a = as.exists ? as.data() : {};
    tx.delete(memRef(K, me.aid, pid)); tx.delete(idxRef(K, pid)); tx.update(allyRef(K, me.aid), { memberCount: Math.max(0, (a.memberCount || 1) - 1) });
    return { kicked: true };
  });
});
exports.allySetRank = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), pid = allyPid(d);
  return db.runTransaction(async (tx) => {
    const [ms, ts] = await Promise.all([tx.get(idxRef(K, uid)), tx.get(idxRef(K, pid))]), me = idxOf(ms), target = idxOf(ts);
    const rank = C.allyCheckRank(me, target, uid, pid, d.rank);
    tx.update(memRef(K, me.aid, pid), { rank }); tx.update(idxRef(K, pid), { rank }); return { rank };
  });
});
exports.allyTransfer = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), pid = allyPid(d);
  return db.runTransaction(async (tx) => {
    const [ms, ts] = await Promise.all([tx.get(idxRef(K, uid)), tx.get(idxRef(K, pid))]), me = idxOf(ms), target = idxOf(ts);
    C.allyCheckTransfer(me, target, uid, pid);
    tx.update(memRef(K, me.aid, pid), { rank: 5 }); tx.update(idxRef(K, pid), { rank: 5 }); tx.update(memRef(K, me.aid, uid), { rank: 4 }); tx.update(idxRef(K, uid), { rank: 4 }); tx.update(allyRef(K, me.aid), { leader: pid });
    return { leader: pid };
  });
});
exports.allySettings = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), set = C.allySettings(d);
  return db.runTransaction(async (tx) => { const me = idxOf(await tx.get(idxRef(K, uid))); C.allyCheckOfficer(me); tx.update(allyRef(K, me.aid), set); return set; });
});
exports.allyNotice = wrap(async (req, uid, R, d) => { /* v2020: the alliance announcement (R4 / R5) */
  const K = kingdomRoot(R, d.srv), set = C.allyNotice(d, d.name, Date.now());
  return db.runTransaction(async (tx) => { const me = idxOf(await tx.get(idxRef(K, uid))); C.allyCheckOfficer(me); tx.update(allyRef(K, me.aid), set); return set; });
});
/* v2173: the flags the alliance has earned (C.allyFlagCheck). Works them out from the member count, the tech levels and the hunts of the last 14 days, writes
   down new ones; siegeHit and soCloseWeek add theirs the moment they happen. */
async function allyFlagsNow(tx, R, K, aid, SG, now) {
  const [as, ts, ss] = await Promise.all([tx.get(allyRef(K, aid)), tx.get(db.doc(K + "allytech/" + aid)), tx.get(db.doc(K + "siege/" + aid))]), a = as.exists ? as.data() || {} : {};
  let best = 0; if (!(a.flags || {}).tails) { const hs = ((ss.exists && ss.data().hunts) || []).filter((h) => h.start <= now).slice(-12), q = await Promise.all(hs.map((h) => tx.get(db.doc(K + "siege/" + aid + "/h/" + h.id)))); q.forEach((x) => { if (x.exists) best = Math.max(best, x.data().total || 0); }); }
  const x = { members: a.memberCount || 0, tech: C.allyTechLevels(ts.exists ? ts.data() : null, now), siege: best, top: C.sgTopDmg(SG) }; return { r: C.allyFlagCheck(a.flags, x, now), x };
}
function allyFlagsWrite(tx, K, aid, flags, fresh, now) { if (!fresh.length) return; tx.set(allyRef(K, aid), { flags }, { merge: true }); fresh.forEach((id) => rlChat(tx, K, aid, "🏳️ Our alliance earned a new flag: " + C.ALLY_FLAG_NAMES[id] + "! R4 / R5 can use it in Settings.", now)); }
exports.allyFlags = wrap(async (req, uid, R, d) => { /* the banner maker asks this when it opens (R4 / R5) */
  const K = kingdomRoot(R, d.srv), now = Date.now(), lo = (await liveopsConfig(R)) || {}, SG = lo.sg || C.LIVE_SG_DEFAULT;
  return db.runTransaction(async (tx) => { const me = idxOf(await tx.get(idxRef(K, uid))); C.allyCheckOfficer(me); const { r, x } = await allyFlagsNow(tx, R, K, me.aid, SG, now); allyFlagsWrite(tx, K, me.aid, r.flags, r.fresh, now); return { flags: r.flags, at: x }; });
});
exports.allyBanner = wrap(async (req, uid, R, d) => { /* v2021: the alliance banner - flag, colour, badge (R4 / R5) */
  const K = kingdomRoot(R, d.srv), banner = C.allyBanner(d.banner), now = Date.now(), earn = !!C.ALLY_FLAG_EARN[banner.s], lo = earn ? (await liveopsConfig(R)) || {} : {}, SG = lo.sg || C.LIVE_SG_DEFAULT;
  return db.runTransaction(async (tx) => { const me = idxOf(await tx.get(idxRef(K, uid))); C.allyCheckOfficer(me);
    if (earn) { const { r } = await allyFlagsNow(tx, R, K, me.aid, SG, now); if (!r.flags[banner.s]) throw new C.GameError("failed-precondition", "flag_locked"); allyFlagsWrite(tx, K, me.aid, r.flags, r.fresh, now); }
    tx.update(allyRef(K, me.aid), { banner }); return { banner }; });
});
exports.allyLeave = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), me0 = idxOf(await idxRef(K, uid).get()); if (!me0) throw new C.GameError("failed-precondition", "not_in_alliance");
  const mem = await db.collection(K + "alliances/" + me0.aid + "/members").get(), others = mem.docs.filter((x) => x.id !== uid).length;
  const out = await db.runTransaction(async (tx) => {
    const me = idxOf(await tx.get(idxRef(K, uid))), how = C.allyCheckLeave(me, others), as = await tx.get(allyRef(K, me.aid)), a = as.exists ? as.data() : {};
    tx.delete(memRef(K, me.aid, uid)); tx.delete(idxRef(K, uid));
    if (how === "disband") { tx.delete(allyRef(K, me.aid)); if (a.tag) tx.delete(tagRef(K, a.tag)); } else tx.update(allyRef(K, me.aid), { memberCount: Math.max(0, (a.memberCount || 1) - 1) });
    return { how, aid: me.aid };
  });
  if (out.how === "disband") { /* tidy what a gone alliance leaves behind (requests, chat) - best effort, outside the transaction */
    for (const sub of ["requests", "chat"]) { try { const q = await db.collection(K + "alliances/" + out.aid + "/" + sub).get(); const docs = q.docs.slice(0, 450); if (docs.length) { const b = db.batch(); docs.forEach((x) => b.delete(db.doc(K + "alliances/" + out.aid + "/" + sub + "/" + x.id))); await b.commit(); } } catch (e) {} }
  }
  return out;
});

// ---- admin panel lookups ----
// v942: maintenance switch. { set: { on, msg, until } } changes it; always returns the current state.
exports.adminMaintenance = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const ref = db.doc(R + "config/maintenance");
  if (d.set && typeof d.set === "object") {
    const m = { on: d.set.on === true, msg: String(d.set.msg || "").trim().slice(0, 300), until: Number.isFinite(+d.set.until) && +d.set.until > 0 ? +d.set.until : null, by: uid, at: Date.now() };
    await ref.set(m); maintCache[R] = { on: m.on, t: Date.now() };
    await db.collection(R + "adminlog").add({ by: uid, maintenance: { on: m.on, msg: m.msg, until: m.until }, at: m.at });
  }
  const s = await ref.get(); return s.exists ? s.data() : { on: false, msg: "", until: null };
});
async function shopConfig(R, packIds) {
  const s = await db.doc(R + "config/shop").get(); const d = s.exists ? s.data() : {};
  try { return C.normalizeShop({ tiers: d.tiers, topups: d.topups, popups: (d.popups || []).filter((x) => !packIds || packIds.indexOf(x.pack) >= 0), tabs: (d.tabs || []).map((t) => Object.assign({}, t, { items: (t.items || []).filter((e) => !packIds || packIds.indexOf(e.pack) >= 0) })) }, null); }
  catch (e) { return C.normalizeShop({}, null); }
}
async function liveopsConfig(R) { const s = await db.doc(R + "config/liveops").get(); if (!s.exists) return null; try { return C.normalizeLiveops(s.data()); } catch (e) { return null; } }
async function eventsConfig(R) { const s = await db.doc(R + "config/events").get(); try { return C.normalizeEvents(s.exists ? s.data().events : []); } catch (e) { return []; } }
exports.adminCatalog = wrap(async (req, uid, R) => { adminOnly(uid, req); const packs = await allPacks(R); return { items: C.ITEMS, packs, shop: await shopConfig(R, Object.keys(packs)), events: await eventsConfig(R), liveops: await liveopsConfig(R), currencies: C.SHOP_CURRENCIES, resets: C.PACK_RESETS }; });
// v1593: live events (Featured Hero Week, Event Shop, Weekly Chest). Players read <root>config/liveops; only this function writes it.
exports.adminSaveLiveops = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const lo = C.normalizeLiveops(d.liveops);
  await db.doc(R + "config/liveops").set(Object.assign({}, lo, { updatedAt: Date.now(), updatedBy: uid }));
  await db.collection(R + "adminlog").add({ by: uid, liveops: lo.fhw.hero + " ms" + lo.fhw.ms.length + " shop" + lo.shop.items.length, at: Date.now() });
  return { liveops: lo };
});
// v946: events (Burst of Life etc). Players read <root>config/events; only this function writes it.
exports.adminSaveEvents = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const events = C.normalizeEvents(d.events);
  await db.doc(R + "config/events").set({ events, updatedAt: Date.now(), updatedBy: uid });
  await db.collection(R + "adminlog").add({ by: uid, events: events.map((e) => e.name + ":" + e.milestones.length), at: Date.now() });
  return { events };
});
// v946: a player claims an event milestone. Progress comes from their saved game (the game saves its power with every cloud save).
exports.claimEvent = wrap(async (req, uid, R, d) => {
  const acs = await db.doc(R + "acplayers/" + uid).get(); if (acs.exists && acs.data().restricted) throw new C.GameError("permission-denied", "restricted"); /* v995: Security panel "hide from rankings & event rewards" */
  const events = await eventsConfig(R), ev = events.find((e) => e.id === String(d.event || "")), idx = Math.trunc(+d.idx), base = R + "players/" + uid + "/";
  const lo = (await liveopsConfig(R)) || C.normalizeLiveops({});
  const [sv, mt] = await Promise.all([db.doc(base + "save/main").get(), db.doc(base + "meta/account").get()]);
  const save = sv.exists ? sv.data() : {}, createdAt = (mt.exists && mt.data().createdAt) || save.startedAt || null;
  const win = C.eventWindow(ev, createdAt), progress = ev ? C.eventProgress(ev.goal, save) : 0;
  return db.runTransaction(async (tx) => {
    const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}, evs = wd.events || {};
    const r = C.decideEventClaim(evs[ev ? ev.id : ""], ev, idx, progress, win, Date.now());
    if (r.dup) return { dup: true, events: evs, gems: wd.gems || 0 };
    if (r.items && r.items.pick_shards) r.items = C.resolvePickShards(r.items, d.pick, (((lo || {}).wk || {}).heroes || []).length ? lo.wk.heroes : C.WK_HEROES_DEFAULT); /* v1630: hero of your choice */
    const patchEvents = Object.assign({}, evs); patchEvents[ev.id] = r.claimed;
    const patch = { events: patchEvents }, gems = Math.trunc(r.items.gems || 0), others = {}; Object.keys(r.items).forEach((k) => { if (k !== "gems") others[k] = r.items[k]; });
    let g = wd.gems || 0; if (gems > 0) { g += gems; patch.gems = g; ledger(tx, R, uid, "gems", gems, g, "event_reward", ev.id + "#" + idx); }
    if (Object.keys(others).length) tx.set(mailCol(R, uid).doc(), C.makeMail("🎉 " + ev.name + " reward", ev.goal === "signin" ? "Day " + (idx + 1) + " reward!" : "Milestone reached: " + ev.milestones[idx].target.toLocaleString() + "!", others, "events", Date.now(), "system"));
    tx.set(walletRef(R, uid), Object.assign(patch, gkPut(wd, d.gk)), { merge: true });
    return { dup: false, events: patchEvents, gems: g, items: r.items, progress };
  });
});
/* v1636: Hero Shop - buy with gems (server-held), weekly stock per player; returns the items for the game to add */
exports.buyHeroShop = wrap(async (req, uid, R, d) => {
  const lo = (await liveopsConfig(R)) || C.normalizeLiveops({}), now = Date.now();
  return db.runTransaction(async (tx) => { const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}; const old = rqSeen(wd, d.rq); if (old) return old; /* v1994: a resent buy */
    const r = C.decideHeroShop(wd.hs, lo.hs, String(d.id || ""), d.n, wd.gems || 0, lo, now);
    ledger(tx, R, uid, "gems", -r.cost, r.gems, "hero_shop", String(d.id || "")); Object.keys(r.items).forEach((id) => { if (C.LEDGER_ITEMS.indexOf(id) >= 0) ledger(tx, R, uid, id, r.items[id], null, "hero_shop", String(d.id || "")); });
    const out = { gems: r.gems, items: r.items, hs: r.hs, left: r.left, rcpt: receipt(tx, R, uid, r.items, "hero_shop") }; /* v1968: receipt */
    tx.set(walletRef(R, uid), Object.assign({ gems: r.gems, hs: r.hs }, rqPut(wd, d.rq, out)), { merge: true }); return out; });
});
/* ---- v2128: Hero Draw (rules: C.HERO_DRAW, C.decideHeroDraw). The server rolls; shards and items go back to the game with a receipt. */
const hdRnd = () => require("crypto").randomInt(0, 281474976710655) / 281474976710655;
exports.heroDraw = wrap(async (req, uid, R, d) => {
  return db.runTransaction(async (tx) => { const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}, old = rqSeen(wd, d.rq); if (old) return old;
    const r = C.decideHeroDraw(wd.hd, wd.hero_keys, d.n, d.free === true, Date.now(), hdRnd), ref = "x" + r.got.length + (d.free === true ? " free" : "");
    if (d.free !== true) ledger(tx, R, uid, "hero_keys", -r.got.length, r.keys, "hero_draw", ref); Object.keys(r.items).forEach((id) => { if (C.LEDGER_ITEMS.indexOf(id) >= 0) ledger(tx, R, uid, id, r.items[id], null, "hero_draw", ref); });
    const out = { keys: r.keys, hd: r.hd, got: r.got, items: r.items, rcpt: receipt(tx, R, uid, r.items, "hero_draw") };
    tx.set(walletRef(R, uid), Object.assign({ hero_keys: r.keys, hd: r.hd }, rqPut(wd, d.rq, out)), { merge: true }); return out; });
});
exports.heroKeyBuy = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}, old = rqSeen(wd, d.rq); if (old) return old; const r = C.decideHeroKeyBuy(wd.hd, wd.hero_keys, d.n, wd.gems || 0, Date.now());
  ledger(tx, R, uid, "gems", -r.cost, r.gems, "hero_keys", "x" + d.n); ledger(tx, R, uid, "hero_keys", Math.trunc(+d.n), r.keys, "hero_keys", "gems");
  const out = { gems: r.gems, keys: r.keys, hd: r.hd }; tx.set(walletRef(R, uid), Object.assign({ gems: r.gems, hero_keys: r.keys, hd: r.hd }, rqPut(wd, d.rq, out)), { merge: true }); return out;
}));
/* ---- v1991: VIP (rules: C.VIP, C.decideVip*). wallet.vipXp = VIP XP (the level comes from it), wallet.vip = { st: login streak, cd: last claim day },
   wallet.vs = { w: week, b: { row: bought } } (the VIP store this week). pub/vip = { v: level } - public, so fights against you use your real VIP level. */
const vipPubRef = (R, uid) => db.doc(R + "players/" + uid + "/pub/vip");
function vipPay(tx, R, uid, wd, items, reason, ref) { /* server-held items into the wallet, the rest back to the game (with a receipt) */
  const patch = {}, save = {};
  Object.keys(items || {}).forEach((id) => { const n = Math.floor(items[id]); if (!(n > 0)) return;
    if (C.WALLET_ITEMS.indexOf(id) >= 0 && id !== "gems") { const bal = Math.max(0, Math.floor(wd[id] || 0)) + n; patch[id] = bal; wd[id] = bal; ledger(tx, R, uid, id, n, bal, reason, ref); }
    else { save[id] = n; if (C.LEDGER_ITEMS.indexOf(id) >= 0) ledger(tx, R, uid, id, n, null, reason, ref); } });
  return { patch, save };
}
exports.vipClaim = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}, old = rqSeen(wd, d.rq); if (old) return old; const r = C.decideVipClaim(wd.vip, wd.vipXp, Date.now());
  ledger(tx, R, uid, "vipXp", r.add, r.xp, "vip_daily", "day" + r.vip.cd);
  const pay = vipPay(tx, R, uid, wd, r.items, "vip_chest", "VIP" + r.level);
  const out = { vip: r.vip, vipXp: r.xp, add: r.add, level: r.level, up: r.up, items: pay.save, wallet: pay.patch, rcpt: receipt(tx, R, uid, pay.save, "vip_chest") };
  tx.set(walletRef(R, uid), Object.assign({ vip: r.vip, vipXp: r.xp }, pay.patch, rqPut(wd, d.rq, out)), { merge: true }); tx.set(vipPubRef(R, uid), { v: r.level, t: Date.now() });
  return out;
}));
exports.vipBuy = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}, old = rqSeen(wd, d.rq); if (old) return old; const id = String(d.id || "").slice(0, 20), r = C.decideVipBuy(wd.vs, wd.vipXp, id, d.n, wd.gems || 0, Date.now());
  if (r.cost > 0) ledger(tx, R, uid, "gems", -r.cost, r.gems, "vip_store", id);
  const pay = vipPay(tx, R, uid, wd, r.items, "vip_store", id);
  const out = { gems: r.gems, vs: r.vs, left: r.left, items: pay.save, wallet: pay.patch, rcpt: receipt(tx, R, uid, pay.save, "vip_store") };
  tx.set(walletRef(R, uid), Object.assign({ gems: r.gems, vs: r.vs }, pay.patch, rqPut(wd, d.rq, out)), { merge: true }); return out;
}));
exports.vipBuyXp = wrap(async (req, uid, R, d) => db.runTransaction(async (tx) => {
  const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}, old = rqSeen(wd, d.rq); if (old) return old; const r = C.decideVipXpBuy(wd.vipXp, d.amt, wd.gems || 0);
  ledger(tx, R, uid, "gems", -r.cost, r.gems, "vip_xp", String(d.amt)); ledger(tx, R, uid, "vipXp", r.xp - Math.max(0, Math.floor(+wd.vipXp || 0)), r.xp, "vip_xp", "gems");
  const out = { gems: r.gems, vipXp: r.xp, level: r.level, up: r.up };
  tx.set(walletRef(R, uid), Object.assign({ gems: r.gems, vipXp: r.xp }, rqPut(wd, d.rq, out)), { merge: true }); tx.set(vipPubRef(R, uid), { v: r.level, t: Date.now() });
  return out;
}));
/* a save going into a fight gets its owner's real VIP level (never the save's own copy); bots keep theirs (the server made them) */
const vipOn = (save, lv) => { if (!save || save.isBot) return save; return Object.assign({}, save, { vipLv: Math.max(1, Math.min(C.VIP.MAX, lv | 0 || 1)) }); };
const vipFromWallet = (w) => C.vipLevel(((w && w.data && w.data()) || {}).vipXp);
async function vipLevels(R, ids) { const ds = await Promise.all(ids.map((u) => vipPubRef(R, u).get())), o = {}; ids.forEach((u, i) => { o[u] = ds[i].exists ? (ds[i].data() || {}).v | 0 || 1 : 1; }); return o; }
// ---- v1992: alliance tech + the alliance store (rules: C.ATECH_C / ALLY_TECH / ALLY_STORE / decideAlly*). <K>allytech/<aid> = { lv: { tech: level },
// pr: { tech: donations into the next level }, run: { id, end, lv } | null, flag, cov, at }; wallet.allyCoins (the player's own coins), wallet.ad = { n, t }
// (donation chances: 1 every 10 min, hold 25), wallet.as = { d, w, bd, bw } (alliance store buys today / this week). Food donations: the game takes the food
// (resources live in the save, like the rest of the economy); the server limits the chances and pays the coins.
const atRef = (K, aid) => db.doc(K + "allytech/" + aid);
async function atMe(tx, K, uid) { const ix = await tx.get(db.doc(K + "allyindex/" + uid)), x = ix.exists ? ix.data() || {} : {}; if (!x.aid) throw new C.GameError("failed-precondition", "not in an alliance"); return x; }
exports.allyDonate = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), id = String(d.tech || "").slice(0, 20), pay = d.pay === "gems" ? "gems" : "food";
  return db.runTransaction(async (tx) => {
    const me = await atMe(tx, K, uid), [ts, ws] = await Promise.all([tx.get(atRef(K, me.aid)), tx.get(walletRef(R, uid))]), wd = ws.data() || {}, now = Date.now();
    const old = rqSeen(wd, d.rq); if (old) return old; /* v1994: a resent donation */
    const r = C.decideAllyDonate(ts.exists ? ts.data() : null, wd.ad, wd.allyCoins, wd.gems || 0, id, d.n, pay, now);
    tx.set(atRef(K, me.aid), r.tech);
    const patch = { ad: r.ad, allyCoins: r.coins }; if (pay === "gems") { patch.gems = r.gems; ledger(tx, R, uid, "gems", -(r.n * C.ATECH_C.GEMS), r.gems, "ally_donate", id); }
    ledger(tx, R, uid, "allyCoins", r.add, r.coins, "ally_donate", id);
    const out = { tech: r.tech, ad: r.ad, allyCoins: r.coins, add: r.add, n: r.n, food: r.food, gems: pay === "gems" ? r.gems : undefined, filled: r.filled, up: r.up, level: r.level };
    tx.set(walletRef(R, uid), Object.assign(patch, rqPut(wd, d.rq, Object.assign({}, out, { gems: out.gems == null ? null : out.gems }))), { merge: true });
    if (r.filled && !r.up && id !== "cov") rlChat(tx, K, me.aid, "🔬 " + lbName(d.name) + " filled " + C.atTech(id).name + " Lv " + r.level + " - an R4 / R5 can start the research.", now);
    if (r.up) rlChat(tx, K, me.aid, "🔬 " + C.atTech(id).name + " reached Lv " + r.level + "!", now);
    return out;
  });
});
exports.allyTechStart = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), id = String(d.tech || "").slice(0, 20);
  return db.runTransaction(async (tx) => { const me = await atMe(tx, K, uid), ts = await tx.get(atRef(K, me.aid)), now = Date.now(), r = C.decideAllyTechStart(ts.exists ? ts.data() : null, me.rank, id, now);
    tx.set(atRef(K, me.aid), r.tech); rlChat(tx, K, me.aid, "🔬 Research started: " + C.atTech(id).name + (r.tech.run ? " Lv " + r.tech.run.lv : ""), now); return { tech: r.tech }; });
});
exports.allyTechFlag = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), id = d.tech ? String(d.tech).slice(0, 20) : null;
  return db.runTransaction(async (tx) => { const me = await atMe(tx, K, uid), ts = await tx.get(atRef(K, me.aid)), r = C.decideAllyTechFlag(ts.exists ? ts.data() : null, me.rank, id, Date.now()); tx.set(atRef(K, me.aid), r.tech); return { tech: r.tech }; });
});
exports.allyTechDone = wrap(async (req, uid, R, d) => { /* a finished research is written down (anyone in the alliance can ask; the game counts it anyway) */
  const K = kingdomRoot(R, d.srv);
  return db.runTransaction(async (tx) => { const me = await atMe(tx, K, uid), ts = await tx.get(atRef(K, me.aid)), now = Date.now(), s = C.atState(ts.exists ? ts.data() : null, now);
    if (s.done) { tx.set(atRef(K, me.aid), { lv: s.lv, pr: s.pr, run: null, flag: s.flag, cov: s.cov, at: now }); } return { done: s.done, tech: { lv: s.lv, pr: s.pr, run: s.run, flag: s.flag, cov: s.cov } }; });
});
exports.allyStoreBuy = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), tab = d.tab === "w" ? "w" : "d", id = String(d.id || "").slice(0, 20);
  return db.runTransaction(async (tx) => { await atMe(tx, K, uid); const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {}, old = rqSeen(wd, d.rq); if (old) return old; const r = C.decideAllyStoreBuy(wd.as, wd.allyCoins, tab, id, d.n, Date.now());
    ledger(tx, R, uid, "allyCoins", -r.cost, r.coins, "ally_store", tab + ":" + id);
    const pay = vipPay(tx, R, uid, wd, r.items, "ally_store", tab + ":" + id);
    const out = { allyCoins: r.coins, as: r.as, left: r.left, items: pay.save, wallet: pay.patch, rcpt: receipt(tx, R, uid, pay.save, "ally_store") };
    tx.set(walletRef(R, uid), Object.assign({ allyCoins: r.coins, as: r.as }, pay.patch, rqPut(wd, d.rq, out)), { merge: true });
    if (pay.patch.vipXp != null) tx.set(vipPubRef(R, uid), { v: C.vipLevel(pay.patch.vipXp), t: Date.now() }); /* VIP XP from the alliance store */
    return out; });
});
/* the alliance tech of each player (by their alliance, from the server) - a save going into a fight gets these, never its own copy */
async function atFor(R, K, uids) {
  const ix = await Promise.all(uids.map((u) => db.doc(K + "allyindex/" + u).get())), aids = {}, o = {};
  uids.forEach((u, i) => { const a = ix[i].exists ? (ix[i].data() || {}).aid : null; if (a) aids[a] = 1; o[u] = a; });
  const ids = Object.keys(aids), ds = await Promise.all(ids.map((a) => atRef(K, a).get())), lv = {}, now = Date.now();
  ids.forEach((a, i) => { lv[a] = C.atLevels(ds[i].exists ? ds[i].data() : null, now); });
  uids.forEach((u) => { o[u] = o[u] ? lv[o[u]] : {}; }); return o;
}
const atOn = (save, levels) => { if (!save || save.isBot) return save; return Object.assign({}, save, { allyTech: levels || {} }); };
/* v1635: TEST game only - "Unlock for testing" a card (or the Season Pass premium) without a payment. Refused on LIVE. */
exports.testGrant = wrap(async (req, uid, R, d) => {
  if (R !== "envs/test/") throw new C.GameError("permission-denied", "TEST game only"); const grant = String(d.grant || ""); if (!grant || C.PACK_GRANTS.indexOf(grant) < 0) throw new C.GameError("invalid-argument", "bad grant");
  const lo = (await liveopsConfig(R)) || C.normalizeLiveops({});
  return db.runTransaction(async (tx) => { const ws = await tx.get(walletRef(R, uid)), patch = C.applyGrant(ws.data() || {}, grant, lo, Date.now()); tx.set(walletRef(R, uid), patch, { merge: true }); return patch; });
});
/* v1628: activity gems (C.decideGemAct). payGemAct runs inside a transaction after its reads; claimGemAct is the game's report of a monster / camp /
   Arena win / the daily login. Over the day's cap it just pays nothing. */
function payGemAct(tx, R, uid, ws, act, GA, ref, now, gk) {
  const wd = (ws && ws.data && ws.data()) || {}, r = C.decideGemAct(wd.ga, act, GA, now), patch = Object.assign({ ga: r.ga }, r.gems > 0 ? gkPut(wd, gk) : {});
  let g = wd.gems || 0; if (r.gems > 0) { g += r.gems; patch.gems = g; ledger(tx, R, uid, "gems", r.gems, g, "act_" + act, ref || ""); }
  tx.set(walletRef(R, uid), patch, { merge: true }); return { gems: g, added: r.gems, left: r.left };
}
exports.claimGemAct = wrap(async (req, uid, R, d) => {
  const act = String(d.act || ""); if (act === "rally") throw new C.GameError("invalid-argument", "rallies pay by themselves");
  const lo = (await liveopsConfig(R)) || C.normalizeLiveops({}), now = Date.now();
  return db.runTransaction(async (tx) => { const ws = await tx.get(walletRef(R, uid)); return payGemAct(tx, R, uid, ws, act, lo.ga, "", now, d.gk); }); /* v1995: d.gk */
});
/* v1625: an event-reward claim from the game (Featured Hero Week, Arena milestones, Forge Frenzy, Boss Rush, Weekly Chest, New Player Path, Conquest
   Sprint, Season Pass). The game shows the reward at once and queues this call; the server works out the reward from the live config (the game
   never sends items or amounts), checks the event period and that this reward wasn't paid before, pays gems into the wallet (daily cap) and records
   the server-paid items in the ledger. Progress (points, task counts) is the game's own count - as with Daily Tasks.
   Record: players/<uid>/evclaims/<src>_<period> { r: [refs] }. */
/* ---- v2118 (Harley 28 Dec 2026: "Start building"): STRONGEST OVERLORD. Rules + numbers: so.js. Settings: <root>config/so { cfg, start: { <kingdom> | "*": { day, v } | { off } } }.
   <K>solb/meta { e: event key, v, c: days closed (7 = overall too), lock }; <K>solb_<key>_<day 0-5>/<uid> = a day's score { n (from the game), f (still being
   gathered today), s (server's), pts, sk, fin }; <K>solb_<key>/<uid> = the whole week { d: { i: pts }, pts, sk }. Players never read these: soSync answers.
   Things the server sees itself (ships, raids, Arena wins, Arcsteel, top-ups) are counted on players/<uid>/wallet/so { d, s }. */
const SO_BOOT = { "*": { day: 20815, v: 1 } }; /* TEST only, until the admin console saves its own start: Monday 28 Dec 2026 (Harley: "activate the event on the test server when it gets added") */
const soDay = (K, key, i) => db.collection(K + "solb/" + key + "_" + i + "/p"), soAll = (K, key) => db.collection(K + "solb/" + key + "/p"), soMeta = (K) => db.doc(K + "solb/meta"), soSrvRef = (R, uid) => db.doc(R + "players/" + uid + "/wallet/so");
const soItemOk = (id) => id === "gems" || (!!C.ITEMS[id] && id[0] !== "_" && C.ITEMS[id].kind === "save"), soBad = (m) => new C.GameError("invalid-argument", m);
async function soConfig(R) { const s = await db.doc(R + "config/so").get(), v = s.exists ? s.data() || {} : {}; let cfg; try { cfg = SO.normalize(v.cfg, soItemOk, soBad); } catch (e) { cfg = SO.normalize(null); } return { cfg, start: v.start || (R === "envs/test/" ? SO_BOOT : {}) }; }
async function soEvent(R, srv, now, conf) { conf = conf || await soConfig(R); srv = String(srv || "server0"); return SO.eventAt(conf.cfg, conf.start[srv] || conf.start["*"], await soMade(R, srv, conf), now); }
const soMadeC = {}; async function soMade(R, srv, conf) { if (!conf.cfg.auto) return 0; const k = R + srv; if (!(soMadeC[k] > 0)) { const m = await db.doc(R + "servers/" + srv).get(); soMadeC[k] = m.exists ? +(m.data() || {}).createdAt || 0 : 0; } return soMadeC[k]; } /* when the kingdom opened: never changes */
const soNext = async (R, srv, now, conf) => SO.nextAt(conf.cfg, conf.start[srv] || conf.start["*"], await soMade(R, srv, conf), now); /* v2187 calendar */
async function soBump(R, uid, add) { /* counts what the server saw happen; never breaks the thing that happened */
  try { const d = SO.day(Date.now()); await db.runTransaction(async (tx) => { const r = soSrvRef(R, uid), s = await tx.get(r), o = s.data() || {}, c = o.d === d ? Object.assign({}, o.s || {}) : {}; Object.keys(add).forEach((k) => { c[k] = (c[k] || 0) + add[k]; }); tx.set(r, { d, s: c }); }); } catch (e) { console.warn("soBump", uid, add, e && e.message); }
}
const soOk = {}, soBotsC = {};
async function soBots(K, now) { const c = soBotsC[K]; if (c && now - c.at < 300e3 && now >= c.at) return c.list; const [cs, is] = await Promise.all([botsRef(K, "config").get(), botsRef(K, "index").get()]), list = (cs.data() || {}).on && Array.isArray((is.data() || {}).list) ? is.data().list.map((b) => ({ o: b.o, n: String(b.n || "Governor").slice(0, 24), t: arTag(b.t), tier: b.tier || 0 })) : []; soBotsC[K] = { at: now, list }; return list; }
/* moves the event on: closes finished days (prizes + unopened chests by mail) and, after day six, the whole week. One caller does the work (lock), the others go on. */
async function soTick(R, K, srv, now, conf, ev) {
  conf = conf || await soConfig(R); if (ev === undefined) ev = await soEvent(R, srv, now, conf); const d = SO.day(now), tag = (ev ? ev.key + ":" + ev.i : "-") + ":" + d; if (soOk[K] === tag) return ev;
  for (let g = 0; g < 9; g++) {
    const job = await db.runTransaction(async (tx) => { const s = await tx.get(soMeta(K)), m = s.data() || {};
      if (m.e != null) { const done = Math.max(0, Math.min(6, d - m.e)), over = d >= m.e + 6, live = ev && ev.key === m.e;
        if ((m.c || 0) < done || (over && (m.c || 0) < 7)) { if (m.lock && now - m.lock < 120e3 && now >= m.lock) return { wait: true }; tx.set(soMeta(K), { lock: now }, { merge: true }); return { key: m.e, v: m.v || 1, i: m.c || 0 }; }
        if (live) return null; if (!ev && !s.exists) return null; }
      if (ev) tx.set(soMeta(K), { e: ev.key, v: ev.v, c: ev.i, lock: 0 }); else if (m.e != null) tx.set(soMeta(K), { e: null, c: 0, lock: 0 }); return null; });
    if (!job) { soOk[K] = tag; return ev; } if (job.wait) return ev;
    if (job.i < 6) await soCloseDay(R, K, conf.cfg, job, now); else await soCloseWeek(R, K, conf.cfg, job, now);
    await soMeta(K).set({ c: job.i + 1, lock: 0 }, { merge: true });
  } return ev;
}
async function soEach(list, fn) { for (let i = 0; i < list.length; i += 20) await Promise.all(list.slice(i, i + 20).map(fn)); }
const soSum = (a, b) => { const o = Object.assign({}, a); Object.keys(b || {}).forEach((k) => { o[k] = (o[k] || 0) + b[k]; }); return o; };
async function soCloseDay(R, K, cfg, ev, now) {
  const srv = soSrvOf(R, K), q = await soDay(K, ev.key, ev.i).get(), rows = q.docs.map((x) => { const o = x.data(), n = Object.assign({}, o.n || {}); Object.keys(o.f || {}).forEach((k) => { n[k] = (n[k] || 0) + o.f[k]; }); const pts = Math.max(o.pts || 0, SO.points(cfg, ev.v, ev.i, n, o.s)); return { id: x.id, o, pts, sk: (o.sk || o.pts || 0) + (pts - (o.pts || 0)) }; }).filter((r) => r.pts > 0).sort((a, b) => b.sk - a.sk);
  const name = cfg.days[ev.i].name;
  await soEach(rows.map((r, i) => Object.assign(r, { rank: i + 1 })), (r) => db.runTransaction(async (tx) => {
    const dr = soDay(K, ev.key, ev.i).doc(r.id), ar = soAll(K, ev.key).doc(r.id), cr = db.doc(R + "players/" + r.id + "/evclaims/so_" + ev.key), [ds, as, cs] = [await tx.get(dr), await tx.get(ar), await tx.get(cr)]; if ((ds.data() || {}).fin) return;
    const a = as.data() || {}, c = cs.data() || {}, refs = Array.isArray(c.r) ? c.r.slice() : [], mailed = [], xj = []; let left = {}, nLeft = 0;
    cfg.chests.forEach((ch, j) => { const ref = srv + ":c:" + ev.i + ":" + j; if (r.pts >= SO.chestAt(cfg, ev.i, j) && refs.indexOf(ref) < 0) { refs.push(ref); mailed.push(ref); left = soSum(left, SO.realItems(cfg, ch.items)); nLeft++; if (j < 2) xj.push(j); } });
    if (xj.length) { const xs = await tx.get(db.doc(R + "players/" + r.id + "/save/main")), xl = (((xs.data() || {}).buildings || {}).townhall || {}).level || 1; xj.forEach((j) => { left = soSum(left, C.resSoExtra(j, xl)); }); } /* v2176: the resource packs the game shows in the first two chests */
    const dd = Object.assign({}, a.d || {}, { [ev.i]: r.pts }), tot = Object.keys(dd).reduce((x, k) => x + dd[k], 0), prize = SO.dayPrize(cfg, ev.i, r.rank, r.pts);
    tx.set(dr, { fin: true, rank: r.rank, pts: r.pts, sk: r.sk }, { merge: true }); tx.set(ar, Object.assign({ name: r.o.name || "Governor", tag: r.o.tag || "" }, { d: dd, pts: tot, sk: tot + ((a.sk || 0) % 1) }), { merge: true });
    if (mailed.length) tx.set(cr, { src: "so", k: ev.key, at: now, r: refs, m: (c.m || []).concat(mailed) }, { merge: true });
    if (prize) tx.set(mailCol(R, r.id).doc(), C.makeMail("👑 " + name + ": place #" + r.rank, "Strongest Overlord - you scored " + r.pts.toLocaleString("en-US") + " points and finished #" + r.rank + " among the players.", SO.realItems(cfg, prize), "so", now, "system"));
    if (nLeft) tx.set(mailCol(R, r.id).doc(), C.makeMail("🎁 " + name + ": unopened chests", "You earned " + nLeft + " more chest" + (nLeft > 1 ? "s" : "") + " on " + name + ". Here is what was inside.", left, "so", now, "system"));
  }));
}
async function soCloseWeek(R, K, cfg, ev, now) {
  const srv = soSrvOf(R, K), rows = (await soAll(K, ev.key).get()).docs.map((x) => Object.assign({ id: x.id }, x.data())).filter((r) => r.pts > 0).sort((a, b) => (b.sk || b.pts) - (a.sk || a.pts));
  await soEach(rows.map((r, i) => ({ r, rank: i + 1 })), ({ r, rank }) => db.runTransaction(async (tx) => {
    const ar = soAll(K, ev.key).doc(r.id), cr = db.doc(R + "players/" + r.id + "/evclaims/so_" + ev.key), as = await tx.get(ar), cs = await tx.get(cr); if ((as.data() || {}).fin) return;
    if (rank === 1) { const ix = idxOf(await tx.get(idxRef(K, r.id))), al = ix ? await tx.get(allyRef(K, ix.aid)) : null, f = al && al.exists ? (al.data() || {}).flags || {} : null; if (f && !f.rays) allyFlagsWrite(tx, K, ix.aid, Object.assign({}, f, { rays: now }), ["rays"], now); } /* v2173: the winner's alliance earns the Sunburst flag */
    const c = cs.data() || {}, refs = Array.isArray(c.r) ? c.r.slice() : [], md = SO.medalCount(cfg, soMine(refs, srv)), prize = SO.weekPrize(cfg, rank, r.pts, md), mailed = []; let left = {}, arc = 0;
    cfg.medals.forEach((m, j) => { const ref = srv + ":m:" + j; if (md >= m.at && refs.indexOf(ref) < 0) { refs.push(ref); mailed.push(ref); left = soSum(left, SO.realItems(cfg, m.items)); if (ev.v === 2 && m.arc2) arc += m.arc2; } });
    if (arc) left.arcsteel = (left.arcsteel || 0) + arc;
    tx.set(ar, { fin: true, rank }, { merge: true }); if (mailed.length) tx.set(cr, { src: "so", k: ev.key, at: now, r: refs, m: (c.m || []).concat(mailed) }, { merge: true });
    if (prize) { const it = SO.realItems(cfg, prize); if (rank === 1 && cfg.frameDays > 0 && C.ITEMS["frame30_" + cfg.frame]) it["frame30_" + cfg.frame] = cfg.frameDays;
      tx.set(mailCol(R, r.id).doc(), C.makeMail("👑 Strongest Overlord: place #" + rank, (rank === 1 ? "You are the Strongest Overlord of the kingdom! " : "") + "Six days, " + r.pts.toLocaleString("en-US") + " points, place #" + rank + " among the players.", it, "so", now, "system")); }
    if (mailed.length) tx.set(mailCol(R, r.id).doc(), C.makeMail("🏅 Overlord Medals: your rewards", "You collected " + md + " Overlord Medals. Here are the rewards you hadn't claimed.", left, "so", now, "system"));
  }));
}
function soSrvOf(R, K) { return K === R ? "server0" : K.slice(R.length).split("/")[1]; }
const soMine = (refs, srv) => (refs || []).filter((x) => x.startsWith(srv + ":")).map((x) => x.slice(srv.length + 1));
/* d: { srv, key, i, n: counts today, f: still to be gathered today by marches on a node, name, tag, board: 1 = the rankings too, cfg: 1 = the settings too } */
exports.soSync = wrap(async (req, uid, R, d) => {
  const K = kingdomRoot(R, d.srv), srv = soSrvOf(R, K), now = Date.now(), conf = await soConfig(R), cfg = conf.cfg, ev = await soTick(R, K, srv, now, conf); const nx = await soNext(R, srv, now, conf); if (!ev) return { ev: null, now, next: nx };
  const same = +d.key === ev.key && +d.i === ev.i, name = d.name != null ? lbName(d.name) : null, tag = arTag(d.tag), out = { ev, now, next: nx }; if (d.cfg) out.cfg = Object.assign({ T: SO.TASKS }, cfg);
  const acs = await db.doc(R + "acplayers/" + uid).get(), out0 = acs.exists && acs.data().restricted;
  if (ev.i < 6) { const r = await db.runTransaction(async (tx) => {
    const dr = soDay(K, ev.key, ev.i).doc(uid), ar = soAll(K, ev.key).doc(uid), [ds, as, ss] = [await tx.get(dr), await tx.get(ar), await tx.get(soSrvRef(R, uid))], o = ds.data() || {}, a = as.data() || {}, sv = ss.data() || {}, s = sv.d === ev.key + ev.i ? sv.s || {} : {};
    const n = Object.assign({}, o.n || {}); let f = o.f || {}; if (same) { const x = SO.cleanCounts(d.n); Object.keys(x).forEach((k) => { n[k] = Math.max(n[k] || 0, x[k]); }); f = {}; const y = SO.cleanCounts(d.f); ["g_fw", "g_st", "g_go"].forEach((k) => { f[k] = y[k] || 0; }); /* all three, every time: a merge keeps keys that aren't sent */ }
    const pts = SO.points(cfg, ev.v, ev.i, n, s); if (out0 || (!pts && !Object.keys(f).some((k) => f[k] > 0) && !ds.exists)) return { pts, n, s, sk: 0, a: a.pts || 0, d: a.d || {} };
    const up = Object.assign({ n, f, s, pts, at: now }, name ? { name, tag } : ds.exists ? {} : { name: "Governor", tag: "" }); if (!(pts <= (o.pts || 0))) up.sk = SO.sortKey(pts, ev.key + ev.i, 1, now); tx.set(dr, up, { merge: true });
    const dd = Object.assign({}, a.d || {}, { [ev.i]: pts }), tot = Object.keys(dd).reduce((x, k) => x + dd[k], 0), aup = Object.assign({ d: dd, pts: tot, at: now }, name ? { name, tag } : as.exists ? {} : { name: "Governor", tag: "" }); if (!(tot <= (a.pts || 0))) aup.sk = SO.sortKey(tot, ev.key, 6, now); tx.set(ar, aup, { merge: true });
    return { pts, n, s, sk: up.sk || o.sk || 0, a: tot, ask: aup.sk || a.sk || 0, d: dd }; });
    out.pts = r.pts; out.n = r.n; out.s = r.s; out.all = r.a; out.d = r.d; out._sk = r.sk; out._ask = r.ask || 0; }
  else { const a = (await soAll(K, ev.key).doc(uid).get()).data() || {}; out.all = a.pts || 0; out.d = a.d || {}; out._ask = a.sk || 0; }
  const cs = (await db.doc(R + "players/" + uid + "/evclaims/so_" + ev.key).get()).data() || {}; out.r = soMine(cs.r, srv);
  if (d.board) { const bots = await soBots(K, now), H = C.botHash, i = Math.min(5, ev.i);
    const board = async (col, my, bp) => { const q = await col.orderBy("sk", "desc").limit(50).get(), B = bots.map((b) => ({ id: b.o, name: b.n, tag: b.t, pts: bp(b), bot: 1 })).filter((b) => b.pts > 0), rows = q.docs.map((x) => { const v = x.data(); return { id: x.id, name: v.name || "Governor", tag: v.tag || "", pts: v.pts || 0, sk: v.sk || 0 }; });
      const pr = my > 0 ? (await col.where("sk", ">", my).count().get()).data().count + 1 : null, rank = my > 0 ? pr + B.filter((b) => b.pts > my).length : null; /* pr = my place among the players: the prize goes by it */
      return { pr, rank, rows: rows.concat(B).sort((x, y) => (y.sk || y.pts) - (x.sk || x.pts)).slice(0, 50).map((x) => ({ id: x.id, name: x.name, tag: x.tag, pts: x.pts })) }; };
    const my = ev.i < 6 ? out._sk : ((await soDay(K, ev.key, 5).doc(uid).get()).data() || {}).sk || 0;
    [out.day, out.week] = await Promise.all([board(soDay(K, ev.key, i), my, (b) => SO.botDayPts(cfg, H, b.o, b.tier, ev.key, i, now)), board(soAll(K, ev.key), out._ask, (b) => SO.botWeekPts(cfg, H, b.o, b.tier, ev.key, now))]); }
  delete out._sk; delete out._ask; return out;
}, { memory: "512MiB", timeoutSeconds: 120 });
/* chest / medal rewards go through claimEv like every event: ref = "<kingdom>:c:<day>:<chest>" or "<kingdom>:m:<medal reward>" */
const SO_REF = /^(server\d{1,4}):(?:c:([0-5]):([0-4])|m:(\d{1,2}))$/;
async function soClaimLoad(tx, R, uid, list, now) { const X = { cfg: (await soConfig(R)).cfg, day: {}, meta: {} };
  for (const x of list) { const m = SO_REF.exec(x.ref); if (!m) continue; const K = kingdomRoot(R, m[1]), key = Math.trunc(+x.k); if (!X.meta[m[1]]) { const s = await tx.get(soMeta(K)); X.meta[m[1]] = s.data() || {}; } if (m[2] == null) continue; const id = m[1] + ":" + key + ":" + m[2]; if (X.day[id] === undefined) { const s = await tx.get(soDay(K, key, +m[2]).doc(uid)); X.day[id] = s.exists ? s.data().pts || 0 : 0; } } return X; }
function soPlan(X, x, now) { const m = SO_REF.exec(x.ref), key = Math.trunc(+x.k), d = SO.day(now); if (!m) throw new C.GameError("not-found", "no such reward"); if (!(key <= d && d <= key + 8)) throw new C.GameError("failed-precondition", "event not running");
  if (m[2] != null) { const c = X.cfg.chests[+m[3]]; if (!c) throw new C.GameError("not-found", "no such reward"); return { k: key, items: SO.realItems(X.cfg, c.items), srv: m[1], day: +m[2], chest: +m[3], ref: x.ref }; }
  const q = X.cfg.medals[+m[4]]; if (!q) throw new C.GameError("not-found", "no such reward"); const mt = X.meta[m[1]]; return { k: key, items: SO.realItems(X.cfg, q.items), srv: m[1], medal: q.at, arc: q.arc2 && mt.e === key && mt.v === 2 ? q.arc2 : 0, ref: x.ref }; }
function soRefuse(X, rec, p) { if (rec && (rec.m || []).indexOf(p.ref) >= 0) return new C.GameError("failed-precondition", "it was sent to your mail"); if (rec && (rec.r || []).indexOf(p.ref) >= 0) return null; /* paid before: dup */
  if (p.day != null) return (X.day[p.srv + ":" + p.k + ":" + p.day] || 0) >= SO.chestAt(X.cfg, p.day, p.chest) ? null : new C.GameError("aborted", "not enough points yet");
  return SO.medalCount(X.cfg, soMine((rec || {}).r, p.srv)) >= p.medal ? null : new C.GameError("aborted", "not enough medals yet"); }
/* admin: d.cfg = save the settings; d.start = { srv, day: which day of the event today is (1-6), v } starts it by hand, { srv, off: true } stops it, { srv, clear: true } = back to the automatic dates */
exports.adminSo = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req); const ref = db.doc(R + "config/so"), now = Date.now(), cur = await soConfig(R), up = { start: Object.assign({}, cur.start), updatedAt: now, updatedBy: uid };
  if (d.cfg) up.cfg = SO.normalize(d.cfg, soItemOk, soBad);
  if (d.start) { const st = d.start, srv = st.srv === "*" ? "*" : soSrvOf(R, kingdomRoot(R, st.srv)); if (srv === "*") up.start = {}; if (st.clear) up.start[srv] = null; else if (st.off) up.start[srv] = { off: true }; else { const n = Math.trunc(+st.day); if (!(n >= 1 && n <= 6)) throw soBad("day must be 1-6"); up.start[srv] = { day: SO.day(now) - n + 1, v: +st.v === 2 ? 2 : 1 }; } }
  const o = {}; Object.keys(up.start).forEach((k) => { if (up.start[k]) o[k] = up.start[k]; }); up.start = o;
  if (d.cfg || d.start) { const old = (await ref.get()).data() || {}; await ref.set(Object.assign({}, old.cfg ? { cfg: old.cfg } : {}, up)); await db.collection(R + "adminlog").add({ by: uid, so: d.start ? JSON.stringify(d.start).slice(0, 120) : "settings", at: now }); }
  const c2 = await soConfig(R); return { cfg: c2.cfg, start: c2.start, T: SO.TASKS, today: SO.day(now), ev: await soEvent(R, d.srv, now, c2) };
});
exports.claimEv = wrap(async (req, uid, R, d) => {
  /* v1634: one call can carry many claims (d.list, up to 30 - "Claim all", a queue that built up offline); a single claim still works (d.src/k/ref) */
  const one = !Array.isArray(d.list), list = (one ? [{ src: d.src, k: d.k, ref: d.ref }] : d.list.slice(0, 30)).map((x) => ({ src: String((x && x.src) || ""), k: x && x.k, ref: String((x && x.ref) || "").slice(0, 60) }));
  const now = Date.now(), base = R + "players/" + uid + "/", has = (s) => list.some((x) => x.src === s);
  const acs = await db.doc(R + "acplayers/" + uid).get(); if (acs.exists && acs.data().restricted) throw new C.GameError("permission-denied", "restricted");
  const lo = (await liveopsConfig(R)) || C.normalizeLiveops({});
  let save = null, meta = null;
  if (has("hc") || has("np")) { const sv = await db.doc(base + "save/main").get(); save = sv.exists ? sv.data() : {}; } /* v1632: Hero Collection checks the saved heroes */
  if (has("cb") || has("np")) { const mt = await db.doc(base + "meta/account").get(); meta = mt.exists ? mt.data() : {}; }
  const startOf = (src) => src === "cb" ? (meta && meta.cb && meta.cb.start != null ? meta.cb.start : null) /* v1631: comeback start day */
    : src === "np" ? ((meta && meta.createdAt) || (save && save.startedAt) || null) : null;
  return db.runTransaction(async (tx) => {
    const ws = await tx.get(walletRef(R, uid)), wd = ws.data() || {};
    const soX = has("so") ? await soClaimLoad(tx, R, uid, list.filter((x) => x.src === "so"), now) : null; /* v2118 */
    const plans = list.map((x) => { try { return { x, plan: x.src === "so" ? soPlan(soX, x, now) : C.evClaimPlan(lo, x.src, x.k, x.ref, { now, createdAt: startOf(x.src), save, cards: wd.cards, prem: (k) => R === "envs/test/" || wd.spPrem === k }) }; } /* premium: TEST unlocks it for testing; LIVE needs the purchase (wallet.spPrem = season) */
      catch (e) { if (one || !(e instanceof C.GameError)) throw e; return { x, err: { code: e.code, message: e.message } }; } });
    const recs = {}, refs = {};
    for (const p of plans) { if (!p.plan) continue; const key = p.x.src + "_" + p.plan.k; if (!refs[key]) { refs[key] = db.doc(base + "evclaims/" + key); const cs = await tx.get(refs[key]); recs[key] = cs.exists ? cs.data() : null; } }
    let g = wd.gems || 0, gd = wd.evg, arc = 0; const out = [], dirty = {};
    plans.forEach((p) => { if (p.err) { out.push({ error: p.err }); return; }
      const key = p.x.src + "_" + p.plan.k, so = p.x.src === "so"; if (so) { const no = soRefuse(soX, recs[key], p.plan); if (no) { if (one) throw no; out.push({ error: { code: no.code, message: no.message } }); return; } }
      const r = C.decideEvClaim(recs[key], p.plan, p.plan.ref || p.x.ref, so ? Object.assign({}, lo.items || C.normalizeLiveops({}).items, { gemDay: 1e9 }) : lo.items, so ? null : gd, now); /* a card pick: once per milestone whichever choice. v2118: so = the server checked the score itself, so its gems are outside the day's event gem limit */
      if (r.dup) { out.push({ dup: true }); return; }
      recs[key] = Object.assign({ src: p.x.src, k: p.plan.k, at: now }, so && recs[key] && recs[key].m ? { m: recs[key].m } : {}, r.rec); dirty[key] = 1; if (!so) gd = r.gd; if (p.plan.arc > 0) { arc += p.plan.arc; ledger(tx, R, uid, "arcsteel", p.plan.arc, (wd.arcsteel || 0) + arc, "ev_so", p.x.ref); }
      const why = "ev_" + p.x.src, tag = p.plan.k + ":" + p.x.ref + (p.x.src === "cdp" ? ":pick" : ""); if (r.gems > 0) { g += r.gems; ledger(tx, R, uid, "gems", r.gems, g, why, tag); }
      Object.keys(r.save).forEach((id) => { if (C.LEDGER_ITEMS.indexOf(id) >= 0) ledger(tx, R, uid, id, r.save[id], null, why, tag); });
      out.push({ dup: false, added: r.gems, capped: r.capped, save: r.save }); });
    Object.keys(dirty).forEach((key) => tx.set(refs[key], recs[key]));
    if (Object.keys(dirty).length) tx.set(walletRef(R, uid), Object.assign({}, gd ? { evg: gd } : {}, g !== (wd.gems || 0) ? { gems: g } : {}, arc ? { arcsteel: Math.max(0, Math.floor(wd.arcsteel || 0)) + arc } : {}, gkPut(wd, d.gk)), { merge: true });
    return one ? Object.assign({ gems: g }, out[0]) : { gems: g, results: out };
  });
});
// v943: shop layout - price tiers and tabs (Deals, Shop, ...). Players read <root>config/shop; only this function writes it.
exports.adminSaveShop = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const packs = await allPacks(R), cur = await shopConfig(R, Object.keys(packs));
  const shop = C.normalizeShop({ tiers: d.tiers || cur.tiers, tabs: d.tabs || cur.tabs, topups: d.topups || cur.topups, popups: d.popups || cur.popups }, Object.keys(packs));
  shop.updatedAt = Date.now(); shop.updatedBy = uid;
  await db.doc(R + "config/shop").set(shop);
  await db.collection(R + "adminlog").add({ by: uid, shop: { tabs: shop.tabs.map((t) => t.name + ":" + t.items.length), tiers: Object.keys(shop.tiers).length, topups: shop.topups.map((l) => l.name + ":" + l.period) }, at: shop.updatedAt });
  return { shop, packs };
});
// v943: create / edit / delete packs (shop packs and quick-pick mail bundles). Purchases already made keep what they delivered.
exports.adminSavePack = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const pack = C.normalizePack(d.pack), id = d.id ? String(d.id).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40) : C.packIdFrom(pack.name);
  if (!id || PACKS[id]) throw new HttpsError("invalid-argument", "that pack id is taken by a built-in pack");
  pack.updatedAt = Date.now(); pack.updatedBy = uid;
  await db.doc(R + "packs/" + id).set(pack);
  await db.collection(R + "adminlog").add({ by: uid, pack: { id, name: pack.name, items: pack.items, tier: pack.tier, limit: pack.limit, reset: pack.reset }, at: pack.updatedAt });
  const packs = await allPacks(R); return { id, pack, packs, shop: await shopConfig(R, Object.keys(packs)) };
});
exports.adminDeletePack = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const id = String(d.id || "").replace(/[^A-Za-z0-9_-]/g, ""); if (!id || PACKS[id]) throw new HttpsError("invalid-argument", "can't delete that pack");
  await db.doc(R + "packs/" + id).delete();
  const packs = await allPacks(R), shop = await shopConfig(R, Object.keys(packs)); /* drop it from every tab */
  await db.doc(R + "config/shop").set(Object.assign(shop, { updatedAt: Date.now(), updatedBy: uid }));
  await db.collection(R + "adminlog").add({ by: uid, packDeleted: id, at: Date.now() });
  return { packs, shop };
});

const NAME_DOC = "assetitems/kingdom_prototype_playername_v1";
exports.adminFindPlayers = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const q = String(d.q || "").trim().toLowerCase(); if (!q) throw new HttpsError("invalid-argument", "type a name or player id");
  const ids = (await allPlayerIds(R)).slice(0, 5000);
  if (!ids.length) return { players: [] };
  const nameSnaps = await db.getAll(...ids.map((id) => db.doc(R + "players/" + id + "/" + NAME_DOC)));
  const hits = [];
  ids.forEach((id, i) => { const n = nameSnaps[i].exists ? String((nameSnaps[i].data() || {}).data || "") : ""; if (id.toLowerCase() === q || id.toLowerCase().startsWith(q) || (n && n.toLowerCase().includes(q))) hits.push({ uid: id, name: n }); });
  const top = hits.slice(0, 25);
  if (top.length) { const metas = await db.getAll(...top.map((h) => db.doc(R + "players/" + h.uid + "/meta/account"))); top.forEach((h, i) => { const m = metas[i].exists ? metas[i].data() : {}; h.lastSeen = m.lastSeen || null; h.createdAt = m.createdAt || null; }); }
  return { players: top, total: hits.length };
});

/* v2177: the console's Lifetime tab - what the player has used (counted by the game in their save), server-held things (from the whole ledger), top-up points, purchases */
exports.adminLifetime = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const t = validUid(d.uid), base = R + "players/" + t + "/";
  const [w, sv, led, pur, shop] = await Promise.all([db.doc(base + "wallet/main").get(), db.doc(base + "save/main").get(), db.collection(base + "ledger").get(), db.collection(R + "purchases").where("uid", "==", t).get(), shopConfig(R, null)]);
  const S = (sv.exists && sv.data()) || {}, top = ((w.exists && w.data()) || {}).topup || {}, L = C.lifetimeTotals(led.docs.map((x) => x.data()), pur.docs.map((x) => C.fillPrice(x.data(), shop.tiers)));
  return { uid: t, game: S.used || {}, gameFrom: S.usedFrom || null, server: L.used, points: top.life || 0, buys: L.buys, back: L.back, spent: L.spent, first: L.first, last: L.last };
});
exports.adminPlayerInfo = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const t = validUid(d.uid), base = R + "players/" + t + "/";
  const [w, m, n, led, mail, pur, ac, bn] = await Promise.all([
    db.doc(base + "wallet/main").get(), db.doc(base + "meta/account").get(), db.doc(base + NAME_DOC).get(),
    db.collection(base + "ledger").orderBy("at", "desc").limit(200).get(),
    db.collection(base + "mail").orderBy("sentAt", "desc").limit(100).get(),
    db.collection(R + "purchases").where("uid", "==", t).get(),
    db.doc(R + "acplayers/" + t).get(), db.doc(R + "bans/" + t).get() /* v995 */
  ]);
  const purchases = pur.docs.map((x) => Object.assign({ id: x.id }, x.data())).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 100);
  return { uid: t, name: n.exists ? (n.data() || {}).data || "" : "", wallet: w.exists ? w.data() : {}, meta: m.exists ? m.data() : {},
    ledger: led.docs.map((x) => Object.assign({ id: x.id }, x.data())), mail: mail.docs.map((x) => Object.assign({ id: x.id }, x.data())), purchases,
    flags: ac.exists ? ac.data() : null, ban: bn.exists ? bn.data() : null };
});

// ---- anti-cheat stage 2 (v920): every save write is compared with the previous one (C.checkSave). FLAG ONLY for now: a jump the game can't
// produce is recorded in <env>acplayers/<uid> (admin-only), the save is never touched. AC_REVERT = true would also put the previous save back
// (destructive: only once Harley has reviewed real flags and asked for it). Admins and bots are skipped (dev tools edit saves freely).
const AC_REVERT = false; /* v995: the real switch is now secconfig/main.autoRevert (Security panel); this stays as a hard OFF default */
function acHandler(R) {
  return async (event) => {
    const uid = event.params.uid;
    if (!event.data || !event.data.after || !event.data.after.exists) return;
    if (ADMIN_UIDS.indexOf(uid) !== -1 || /^bot_/.test(uid) || uid === "owner") return;
    const bS = event.data.before, aS = event.data.after;
    const before = bS && bS.exists ? bS.data() : null, after = aS.data();
    const tA = aS.updateTime ? aS.updateTime.toMillis() : Date.now(), tB = before && bS.updateTime ? bS.updateTime.toMillis() : null;
    const dt = tB == null ? null : (tA - tB) / 1000;
    const cfg = await secConfig(R);
    let r = C.checkSave(before, after, dt, {}, cfg.limits);
    if (!r.reasons.length) return;
    if (r.mailCouldHelp && tB != null) { /* only now look up mail claimed in that window (most saves never need this read) */
      const ms = await db.collection(R + "players/" + uid + "/mail").where("claimedAt", ">=", tB - 120000).get();
      r = C.checkSave(before, after, dt, C.mailAllowance(ms.docs.map((x) => x.data())), cfg.limits);
      if (!r.reasons.length) return;
    }
    const ref = db.doc(R + "acplayers/" + uid), snapRef = db.doc(R + "acsnap/" + uid), entry = { at: tA, dtSec: dt == null ? null : Math.round(dt), reasons: r.reasons.slice(0, 10) };
    let revert = false;
    await db.runTransaction(async (tx) => {
      const s0 = await tx.get(ref), cur = s0.exists ? s0.data() : {};
      const recent = [entry].concat(Array.isArray(cur.recent) ? cur.recent : []).slice(0, 20);
      const newEpisode = !s0.exists || cur.status === "dismissed" || !cur.snapAt; /* v995: keep the last good save from BEFORE the first flag of this episode */
      revert = (AC_REVERT || cfg.autoRevert) && !!before && !cur.trusted;
      if (newEpisode && before) tx.set(snapRef, { uid, at: tB, save: before });
      tx.set(ref, Object.assign({}, cur, { uid, count: (cur.count || 0) + 1, firstAt: cur.firstAt || tA, lastAt: tA, recent, reverted: (cur.reverted || 0) + (revert ? 1 : 0),
        status: cur.status === "watch" ? "watch" : "open", snapAt: newEpisode && before ? tB : (cur.snapAt || null) }));
    });
    console.warn("anti-cheat flag", R || "live", uid, JSON.stringify(entry.reasons), revert ? "REVERTED" : "");
    if (revert) await aS.ref.set(before);
  };
}
const FEATURES = require("./features.json");
if (FEATURES.saveTriggers || process.env.FUNCTIONS_EMULATOR === "true") { /* the save triggers need 3 one-time IAM grants on the project (HANDOVER) */
  exports.onSaveWriteLive = onDocumentWritten("players/{uid}/save/main", acHandler(""));
  exports.onSaveWriteTest = onDocumentWritten("envs/test/players/{uid}/save/main", acHandler("envs/test/"));
}

// v2087: mailbox cap. When a mail is added, trim that player's mailbox to MAIL_CAP (50) per category, oldest first, keeping unclaimed rewards
// (C.trimMail). onDocumentCreated only (a delete never re-fires it). Looks at the newest 500 mails - enough to hold each category at its cap and
// to clear existing bloat over the next few mails. Gated like the save triggers (needs the one-time trigger IAM grant); the emulator always runs it.
function mailCapHandler(R) {
  return async (event) => {
    const uid = event.params && event.params.uid; if (!uid) return;
    const col = mailCol(R, uid);
    const snap = await col.orderBy("sentAt", "desc").limit(500).get();
    const mails = snap.docs.map((x) => Object.assign({ id: x.id }, x.data()));
    const del = C.trimMail(mails, C.MAIL_CAP);
    for (let i = 0; i < del.length; i += 400) { const b = db.batch(); del.slice(i, i + 400).forEach((id) => b.delete(col.doc(id))); await b.commit(); }
  };
}
if (FEATURES.mailCap || process.env.FUNCTIONS_EMULATOR === "true") {
  exports.onMailCreateLive = onDocumentCreated("players/{uid}/mail/{mailId}", mailCapHandler(""));
  exports.onMailCreateTest = onDocumentCreated("envs/test/players/{uid}/mail/{mailId}", mailCapHandler("envs/test/"));
}

// Admin: players with anti-cheat flags, most recent first.
exports.adminFlagged = wrap(async (req, uid, R) => {
  adminOnly(uid, req);
  const q = await db.collection(R + "acplayers").orderBy("lastAt", "desc").limit(50).get();
  const rows = q.docs.map((x) => x.data());
  if (rows.length) { const ns = await db.getAll(...rows.map((x) => db.doc(R + "players/" + x.uid + "/" + NAME_DOC))); rows.forEach((x, i) => { x.name = ns[i].exists ? String((ns[i].data() || {}).data || "") : ""; }); }
  return { players: rows };
});


// ===== v995: Security panel (admin console). Feed + overview, per-player actions, the auto-rollback switch and limit sliders, audit log. =====
function secAudit(R, by, action, target, detail) { return db.collection(R + "secaudit").add({ at: Date.now(), by, action, target: target || null, detail: detail || null }); }
async function namesFor(R, uids) {
  const u = Array.from(new Set(uids.filter(Boolean))).slice(0, 100), out = {}; if (!u.length) return out;
  const ns = await db.getAll(...u.map((x) => db.doc(R + "players/" + x + "/" + NAME_DOC))); u.forEach((x, i) => { out[x] = ns[i].exists ? String((ns[i].data() || {}).data || "") : ""; }); return out;
}
exports.adminSecOverview = wrap(async (req, uid, R) => {
  adminOnly(uid, req);
  const now = Date.now();
  const [q, bq, cfg] = await Promise.all([db.collection(R + "acplayers").orderBy("lastAt", "desc").limit(200).get(), db.collection(R + "bans").get(), secConfig(R)]);
  const rows = q.docs.map((x) => x.data()), bans = bq.docs.map((x) => Object.assign({ uid: x.id }, x.data()));
  const names = await namesFor(R, rows.slice(0, 60).map((x) => x.uid).concat(bans.map((b) => b.uid)));
  rows.forEach((x) => { x.name = names[x.uid] || ""; }); bans.forEach((b) => { b.name = names[b.uid] || ""; b.active = C.banActive(b, now); });
  const feed = []; rows.forEach((p) => (p.recent || []).forEach((e) => feed.push({ uid: p.uid, name: p.name, at: e.at, dtSec: e.dtSec, reasons: e.reasons, status: p.status || "open" })));
  feed.sort((a, b) => b.at - a.at);
  const players = rows.slice(0, 100).map((p) => ({ uid: p.uid, name: p.name, count: p.count || 0, lastAt: p.lastAt, firstAt: p.firstAt, status: p.status || "open", trusted: !!p.trusted, restricted: !!p.restricted,
    reverted: p.reverted || 0, snapAt: p.snapAt || null, why: (p.recent && p.recent[0] && p.recent[0].reasons && p.recent[0].reasons[0]) || "" }));
  return { now, triggersOn: !!(FEATURES.saveTriggers || process.env.FUNCTIONS_EMULATOR === "true"), config: { autoRevert: cfg.autoRevert, limits: C.mergeLimits(cfg.limits), changed: cfg.limits }, defaults: C.AC_DEFAULT, keys: C.LIMIT_KEYS, labels: C.LIMIT_LABELS,
    summary: C.secSummary(rows, bans, now), feed: feed.slice(0, 40), players, bans: bans.filter((b) => b.active) };
});
exports.adminSecAction = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const t = validUid(d.uid), action = String(d.action || ""), note = String(d.note || "").slice(0, 300), now = Date.now();
  if (C.SEC_ACTIONS.indexOf(action) < 0) throw new C.GameError("invalid-argument", "unknown action");
  if (ADMIN_UIDS.indexOf(t) !== -1) throw new C.GameError("failed-precondition", "that's an admin account");
  const acRef = db.doc(R + "acplayers/" + t), banRef = db.doc(R + "bans/" + t);
  let detail = note ? { note } : null;
  if (action === "dismiss") await acRef.set({ uid: t, status: "dismissed", dismissedAt: now, dismissedBy: uid }, { merge: true });
  else if (action === "watch" || action === "unwatch") await acRef.set({ uid: t, status: action === "watch" ? "watch" : "open" }, { merge: true });
  else if (action === "trust" || action === "untrust") await acRef.set({ uid: t, trusted: action === "trust" }, { merge: true });
  else if (action === "restrict" || action === "unrestrict") await acRef.set({ uid: t, restricted: action === "restrict" }, { merge: true });
  else if (action === "suspend") {
    const bn = await banRef.get(); if (bn.exists && (bn.data() || {}).refund) throw new C.GameError("failed-precondition", "this account is already locked for a refund"); /* v2178: a suspension would end and open it */
    const h = Math.trunc(+d.hours); if (!(h >= 1 && h <= C.SUSPEND_MAX_HOURS)) throw new C.GameError("invalid-argument", "hours must be 1-" + C.SUSPEND_MAX_HOURS);
    await banRef.set({ kind: "suspend", untilMs: now + h * 3600000, reason: note, by: uid, at: now }); detail = { hours: h, note };
  } else if (action === "ban") await banRef.set({ kind: "ban", untilMs: null, reason: note, by: uid, at: now });
  else if (action === "unsuspend" || action === "unban") { /* v2178: lifting a refund lock forgives what's owed; lifting an admin ban puts a refund lock back if something is still owed */
    const wref = walletRef(R, t), [bn, ws] = await Promise.all([banRef.get(), wref.get()]), owed = ((ws.exists && ws.data()) || {}).owed || [];
    if (bn.exists && (bn.data() || {}).refund) { await wref.set({ owed: [] }, { merge: true }); const l = C.refundLock([], bn.data(), now, uid); if (l) await banRef.set(l); else await banRef.delete(); detail = { forgiven: owed.map((x) => x.id) }; }
    else { const l = owed.length ? C.refundLock(owed, null, now, uid) : null; if (l) await banRef.set(l); else await banRef.delete(); }
  }
  else if (action === "rollback") {
    const [sn, cur, bn] = await Promise.all([db.doc(R + "acsnap/" + t).get(), db.doc(R + "players/" + t + "/save/main").get(), banRef.get()]);
    if (!sn.exists || !(sn.data() || {}).save) throw new C.GameError("failed-precondition", "no_snapshot");
    const backup = "backup_" + now;
    if (cur.exists) await db.doc(R + "players/" + t + "/save/" + backup).set(cur.data()); /* the rollback can itself be undone */
    if (!C.banActive(bn.exists ? bn.data() : null, now)) await banRef.set({ kind: "restore", untilMs: now + 60000, reason: "rollback", by: uid, at: now }); /* their open game stops saving and reloads */
    await db.doc(R + "players/" + t + "/save/main").set(sn.data().save);
    await acRef.set({ uid: t, restoredAt: now, restoredTo: sn.data().at || null, status: "dismissed", dismissedAt: now, dismissedBy: uid }, { merge: true });
    detail = { to: sn.data().at || null, backup: cur.exists ? backup : null, note };
  }
  delete banCache[R + t];
  await secAudit(R, uid, action, t, detail);
  const [a2, b2] = await Promise.all([acRef.get(), banRef.get()]);
  return { ok: true, flags: a2.exists ? a2.data() : null, ban: b2.exists ? b2.data() : null };
});
exports.adminSecConfig = wrap(async (req, uid, R, d) => {
  adminOnly(uid, req);
  const cfg = C.normalizeSecConfig(d);
  await db.doc(R + "secconfig/main").set(Object.assign({}, cfg, { updatedAt: Date.now(), updatedBy: uid }));
  delete secCache[R];
  await secAudit(R, uid, "config", null, { autoRevert: cfg.autoRevert, limits: cfg.limits });
  return { config: { autoRevert: cfg.autoRevert, limits: C.mergeLimits(cfg.limits), changed: cfg.limits } };
});
exports.adminSecAudit = wrap(async (req, uid, R) => {
  adminOnly(uid, req);
  const q = await db.collection(R + "secaudit").orderBy("at", "desc").limit(100).get(), rows = q.docs.map((x) => x.data());
  const names = await namesFor(R, rows.map((x) => x.target)); rows.forEach((x) => { x.name = x.target ? names[x.target] || "" : ""; });
  return { rows };
});
