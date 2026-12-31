// Runs inside `firebase emulators:exec` on GitHub Actions: real Firestore rules + real Cloud Functions, local emulators.
// Signs in real (emulated) players and checks that nothing worth gems can be done from a player's device.
"use strict";
const assert = require("assert");
const { initializeApp, deleteApp } = require("firebase/app");
const { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithCustomToken, signInAnonymously } = require("firebase/auth");
const { getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, updateDoc, deleteDoc } = require("firebase/firestore");
const { getFunctions, connectFunctionsEmulator, httpsCallable } = require("firebase/functions");
const adminApp = require("firebase-admin/app"), adminAuth = require("firebase-admin/auth"), { getFirestore: adminDb } = require("firebase-admin/firestore");

const PROJECT = process.env.GCLOUD_PROJECT || "demo-kingdom";
let passed = 0, failed = 0;
async function t(name, fn) { try { await fn(); passed++; console.log("ok   -", name); } catch (e) { failed++; console.log("FAIL -", name, "\n      ", e && (e.stack || e.message || e)); } }
async function denied(p) { try { await p; } catch (e) { if (/permission|PERMISSION_DENIED|insufficient/i.test(String(e.code || "") + e.message)) return; throw e; } throw new Error("expected permission denied, but it was allowed"); }
async function fnErr(p, re) { try { await p; } catch (e) { const s = (e.code || "") + " " + e.message + " " + JSON.stringify(e.details || {}); if (re.test(s)) return e; throw new Error("wrong error: " + s); } throw new Error("expected an error matching " + re); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let n = 0;
async function player(kind, uid) {
  const app = initializeApp({ projectId: PROJECT, apiKey: "demo-key", authDomain: PROJECT + ".firebaseapp.com" }, "p" + (n++));
  const auth = getAuth(app); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getFirestore(app); connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const fns = getFunctions(app, "us-central1"); connectFunctionsEmulator(fns, "127.0.0.1", 5001);
  let cred;
  if (kind === "anon") cred = await signInAnonymously(auth);
  else if (kind === "custom") cred = await signInWithCustomToken(auth, await adminAuth.getAuth().createCustomToken(uid));
  else cred = await createUserWithEmailAndPassword(auth, "p" + Date.now() + n + "@test.dev", "secret123");
  const u = cred.user.uid;
  return { app, db, uid: u, call: (name, data) => httpsCallable(fns, name)(Object.assign({ env: ENV }, data || {})).then((r) => r.data) };
}
let ENV = "test", R = "envs/test/";
const P = (s) => R + s;

(async () => {
  process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"; process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
  adminApp.initializeApp({ projectId: PROJECT });
  const A = await player(), B = await player(), Cc = await player(), ADM = await player("custom", "ciadmin0001"), ANON = await player("anon");

  await t("own save: write ok, someone else's save: denied", async () => {
    await setDoc(doc(A.db, P("players/" + A.uid + "/save/main")), { gems: 999999, x: 1 });
    await denied(setDoc(doc(A.db, P("players/" + B.uid + "/save/main")), { x: 1 }));
  });
  await t("wallet: players cannot write their own or read others'", async () => {
    await denied(setDoc(doc(A.db, P("players/" + A.uid + "/wallet/main")), { gems: 1e9 }));
    await denied(getDoc(doc(A.db, P("players/" + B.uid + "/wallet/main"))));
  });
  await t("anti-cheat: an impossible save jump is flagged (admins can read it, the player can't read or erase it, the save is untouched)", async () => {
    await setDoc(doc(A.db, P("players/" + A.uid + "/save/main")), { resources: { food: 500, wood: 500, stone: 300, gold: 100 }, idle: { chapter: 1, levelNum: 1 } });
    await sleep(1500);
    await setDoc(doc(A.db, P("players/" + A.uid + "/save/main")), { resources: { food: 500, wood: 500, stone: 300, gold: 1e9 }, idle: { chapter: 9, levelNum: 1 } });
    let f = null; for (let i = 0; i < 20 && !(f && f.exists()); i++) { await sleep(1000); f = await getDoc(doc(ADM.db, P("acplayers/" + A.uid))); }
    assert.ok(f && f.exists(), "flag written by the save trigger");
    const reasons = (f.data().recent || [])[0].reasons.join(" | "); assert.ok(/Conquest/.test(reasons) && /gold/.test(reasons), reasons);
    await denied(getDoc(doc(A.db, P("acplayers/" + A.uid))));
    await denied(setDoc(doc(A.db, P("acplayers/" + A.uid)), { count: 0 }));
    const sv = await getDoc(doc(A.db, P("players/" + A.uid + "/save/main"))); assert.strictEqual(sv.data().resources.gold, 1e9, "flag only: save untouched");
  });
  await t("guest (anonymous) accounts can't write or use the server", async () => {
    await denied(setDoc(doc(ANON.db, P("players/" + ANON.uid + "/save/main")), { x: 1 }));
    await fnErr(ANON.call("claimLevel", { chapter: 1, levelNum: 1 }), /permission-denied|guest/);
  });
  await t("level gems: next level only, once each, not faster than the game allows", async () => {
    let r = await A.call("claimLevel", { chapter: 1, levelNum: 1 }); assert.strictEqual(r.gems, 50);
    r = await A.call("claimLevel", { chapter: 1, levelNum: 1 }); assert.ok(r.dup); assert.strictEqual(r.gems, 50);
    await fnErr(A.call("claimLevel", { chapter: 1, levelNum: 3 }), /out_of_order/);
    const e = await fnErr(A.call("claimLevel", { chapter: 1, levelNum: 2 }), /too_fast/);
    await sleep(Math.min(6000, (e.details && e.details.retryAfterMs) || 4500) + 300);
    r = await A.call("claimLevel", { chapter: 1, levelNum: 2 }); assert.strictEqual(r.gems, 100);
    const w = await getDoc(doc(A.db, P("players/" + A.uid + "/wallet/main"))); assert.strictEqual(w.data().gems, 100);
  });
  await t("cities: claim own tile ok; HP fields, other players' cities: denied", async () => {
    await setDoc(doc(A.db, P("cities/10_10")), { owner: A.uid, claimedAt: Date.now() });
    await denied(setDoc(doc(B.db, P("cities/30_30")), { owner: A.uid, claimedAt: 1 }));
    await denied(setDoc(doc(B.db, P("cities/31_31")), { owner: B.uid, hp: 10000, hpT: 1 }));
    await denied(updateDoc(doc(B.db, P("cities/10_10")), { owner: B.uid }));
    await denied(deleteDoc(doc(B.db, P("cities/10_10"))));
    await setDoc(doc(B.db, P("cities/40_40")), { owner: B.uid, claimedAt: Date.now() });
  });
  /* v1969: on TEST the server re-fights every attack from the saves before a base takes a hit - so the players need saves with their marches in them.
     A and Cc: City Guard off (undefended - a straight win). B: a strong City Guard. Cc's march on B is far too weak and must lose. */
  const E4 = { troops: {}, heroKeys: [] }, OFF = { formations: [E4, E4, E4, { guard: true, troops: {}, heroKeys: [] }], guardOn: false };
  const MARCH = (id, tileId, n) => ({ id, tileId, action: "attack", army: { infantry: n }, heroKeys: [], arriveAt: 1000 + id, status: "outbound" });
  await updateDoc(doc(A.db, P("players/" + A.uid + "/save/main")), OFF);
  await setDoc(doc(B.db, P("players/" + B.uid + "/save/main")), { marches: [MARCH(1, "10,10", 10), MARCH(3, "70,70", 10)], guardOn: true, troops: { infantry: 5000 },
    formations: [E4, E4, E4, { guard: true, troops: { infantry: 5000 }, held: { infantry: 5000 }, heroKeys: ["gareth", "lyra"] }], heroes: { gareth: { owned: true, level: 60 }, lyra: { owned: true, level: 60 } } });
  await setDoc(doc(Cc.db, P("players/" + Cc.uid + "/save/main")), Object.assign({ marches: [MARCH(1, "40,40", 1), MARCH(2, "10,10", 10)] }, OFF));
  await t("hits: server only, no hitting yourself, 30s cooldown per target", async () => {
    const h = await B.call("hitBase", { tileId: "10,10", mid: 1 }); assert.strictEqual(h.before, 10000); assert.strictEqual(h.after, 9000); assert.strictEqual(h.fight.win, true);
    const again = await B.call("hitBase", { tileId: "10,10", mid: 1 }); assert.ok(again.dup && again.after === 9000, JSON.stringify(again)); /* v2110: one march = one battle - asking again gives the same answer */
    await fnErr(A.call("hitBase", { tileId: "10,10", mid: 1 }), /own_city/);
    await denied(updateDoc(doc(A.db, P("cities/10_10")), { burnLeft: 0 }));
    await denied(updateDoc(doc(A.db, P("cities/10_10")), { hp: 10000 }));
  });
  await t("v1969: World PvP is refereed by the server - no march, no hit; a lost fight hits nothing; each march hits once (Dot's review)", async () => {
    await fnErr(Cc.call("hitBase", { tileId: "10,10" }), /bad_march/);                 /* "I won" with no march: refused */
    await fnErr(Cc.call("hitBase", { tileId: "10,10", mid: 9 }), /no_march/);           /* a march that isn't in my saved game */
    const lost = await Cc.call("hitBase", { tileId: "40,40", mid: 1 });                  /* 1 soldier against B's strong guard */
    assert.strictEqual(lost.lost, true); assert.strictEqual(lost.fight.win, false); assert.ok(lost.fight.dp > lost.fight.ap, JSON.stringify(lost.fight));
    assert.ok(!(await getDoc(doc(B.db, P("cities/40_40")))).data().hp, "a lost fight leaves the base alone");
    await fnErr(B.call("hitBase", { tileId: "10,10", mid: 1, att: Cc.uid }), /no_march/); /* resolving someone else's march: THEIR save is fought */
    await adminDb(adminApp.getApp()).doc(P("players/" + B.uid + "/wallet/hits_10_10")).update({ at: 0 }); /* skip the 30 s wait */
    assert.ok((await B.call("hitBase", { tileId: "10,10", mid: 1 })).dup); assert.strictEqual((await getDoc(doc(A.db, P("cities/10_10")))).data().hp, 9000, "one march hits once");
    const bi = (await getDoc(doc(B.db, P("incoming/" + B.uid)))).data().r, be = Object.values(bi)[0]; assert.ok(be.solo && be.res.v === 2 && be.res.losses[B.uid], "v2110: the defender gets the battle and its casualties: " + JSON.stringify(bi)); await denied(getDoc(doc(Cc.db, P("incoming/" + B.uid))));
  });
  await t("putting out my fire costs 100 gems (server-side)", async () => {
    const r = await A.call("extinguishBase", { tileId: "10,10" }); assert.strictEqual(r.gems, 0); assert.strictEqual(r.city.burnLeft, 0);
    await fnErr(A.call("extinguishBase", { tileId: "10,10" }), /not_burning/);
    await fnErr(B.call("extinguishBase", { tileId: "10,10" }), /not_your_city/);
  });
  await t("repair needs gems; admin grant works; non-admin grant denied", async () => {
    await fnErr(A.call("repairBase", { tileId: "10,10" }), /not_enough_gems/);
    await fnErr(A.call("adminGrantGems", { uid: A.uid, amount: 5000 }), /admin only|permission/);
    const g = await ADM.call("adminGrantGems", { uid: A.uid, amount: 1000 }); assert.strictEqual(g.gems, 1000);
    const r = await A.call("repairBase", { tileId: "10,10" }); assert.strictEqual(r.gems, 775); assert.ok(r.city.hp > 9900);
  });
  await t("alliances: no friendly fire; allies put out fires for free", async () => {
    /* v1967: membership is made by the server only (ally* functions) */
    const mk = await A.call("allyCreate", { name: "Wolves", tag: "WLF", pname: "A" }); assert.ok(mk.aid);
    await A.call("allySettings", { joinMode: "open" }); const jn = await B.call("allyJoin", { aid: mk.aid, name: "B" }); assert.strictEqual(jn.joined, true);
    const nt = await A.call("allyNotice", { text: " Rally at 20:00 ", name: "A" }); assert.strictEqual(nt.notice, "Rally at 20:00"); /* v2020: announcement, R4 / R5 only */
    await fnErr(B.call("allyNotice", { text: "hi" }), /officers_only/);
    const bn = await A.call("allyBanner", { banner: { s: "round", c: "crimson", i: "wolf" } }); assert.deepStrictEqual(bn.banner, { s: "round", c: "crimson", i: "wolf" }); /* v2021 */
    await fnErr(B.call("allyBanner", { banner: { s: "round" } }), /officers_only/);
    await sleep(31000);
    await fnErr(B.call("hitBase", { tileId: "10,10", mid: 1 }), /ally_city/);
    await Cc.call("hitBase", { tileId: "10,10", mid: 2 });
    const r = await B.call("extinguishAllyBase", { tileId: "10,10" }); assert.strictEqual(r.city.burnLeft, 0);
    const w = await getDoc(doc(A.db, P("players/" + A.uid + "/wallet/main"))); assert.strictEqual(w.data().gems, 775, "ally extinguish must not charge the owner");
    await fnErr(Cc.call("extinguishAllyBase", { tileId: "10,10" }), /not_allies/);
  });
  await t("v1967: alliance + march records belong to their owners (Dot's review)", async () => {
    const w = (await getDoc(doc(A.db, P("allyindex/" + A.uid)))).data(), aid = w.aid;
    await denied(setDoc(doc(Cc.db, P("allyindex/" + Cc.uid)), { aid, tag: "WLF", rank: 5 }));              /* can't put yourself in an alliance */
    await denied(updateDoc(doc(B.db, P("allyindex/" + B.uid)), { rank: 5 }));                              /* or promote yourself */
    await denied(updateDoc(doc(B.db, P("alliances/" + aid + "/members/" + B.uid)), { rank: 5 }));
    await updateDoc(doc(B.db, P("alliances/" + aid + "/members/" + B.uid)), { name: "Bee", power: 123, th: 2 }); /* own roster line: ok */
    await denied(updateDoc(doc(B.db, P("alliances/" + aid + "/members/" + A.uid)), { name: "x" }));
    await denied(updateDoc(doc(B.db, P("alliances/" + aid)), { leader: B.uid }));
    await denied(setDoc(doc(Cc.db, P("alliances/" + aid + "/members/" + Cc.uid)), { rank: 1 }));
    await setDoc(doc(B.db, P("alliances/" + aid + "/chat/1_" + B.uid)), { pid: B.uid, name: "B", text: "hi", ts: 1 });
    await denied(setDoc(doc(Cc.db, P("alliances/" + aid + "/chat/2_" + Cc.uid)), { pid: Cc.uid, name: "C", text: "spam", ts: 2 })); /* not a member */
    await fnErr(B.call("allyKick", { pid: A.uid }), /officers_only/);
    await fnErr(B.call("allySetRank", { pid: B.uid, rank: 4 }), /officers_only/);
    await fnErr(Cc.call("allyAccept", { pid: Cc.uid }), /not_in_alliance/);
    const r = await A.call("allySetRank", { pid: B.uid, rank: 4 }); assert.strictEqual(r.rank, 4);
    await fnErr(B.call("allyKick", { pid: A.uid }), /rank_too_high/);
    await A.call("allySetRank", { pid: B.uid, rank: 1 });
    /* marches: own records only; someone else may only resolve an unresolved one */
    await denied(setDoc(doc(B.db, P("marches/" + A.uid + "_9")), { ownerId: A.uid, tileId: "1,1" }));
    await denied(setDoc(doc(B.db, P("marches/" + B.uid + "_9")), { ownerId: A.uid, tileId: "1,1" }));
    await setDoc(doc(A.db, P("marches/" + A.uid + "_9")), { ownerId: A.uid, tileId: "1,1", army: { infantry: 10 }, returnAt: Date.now() + 60000 });
    await denied(updateDoc(doc(B.db, P("marches/" + A.uid + "_9")), { ownerId: B.uid }));
    await denied(updateDoc(doc(B.db, P("marches/" + A.uid + "_9")), { resolved: true, resolvedBy: Cc.uid }));
    await denied(updateDoc(doc(B.db, P("marches/" + A.uid + "_9")), { tileId: "2,2", resolved: true, resolvedBy: B.uid }));
    await updateDoc(doc(B.db, P("marches/" + A.uid + "_9")), { resolved: true, resolvedBy: B.uid, army: { infantry: 9 }, result: { loot: {} }, actionEnd: 1, returnAt: Date.now() + 60000, updatedAt: 1 });
    await denied(updateDoc(doc(Cc.db, P("marches/" + A.uid + "_9")), { army: {}, resolvedBy: Cc.uid }));          /* already resolved */
    await denied(deleteDoc(doc(B.db, P("marches/" + A.uid + "_9"))));                                             /* not a week old */
    await deleteDoc(doc(A.db, P("marches/" + A.uid + "_9")));
  });
  await t("teleport keeps damage; deleting a damaged city client-side is denied", async () => {
    await denied(deleteDoc(doc(A.db, P("cities/10_10"))));
    const before = (await getDoc(doc(A.db, P("cities/10_10")))).data();
    await A.call("relocateCity", { from: "10,10", to: "20,20" });
    const after = (await getDoc(doc(A.db, P("cities/20_20")))).data(); assert.strictEqual(after.owner, A.uid); assert.strictEqual(after.hp, before.hp);
    assert.ok(!(await getDoc(doc(A.db, P("cities/10_10")))).exists());
    await fnErr(A.call("relocateCity", { from: "20,20", to: "40,40" }), /taken/);
  });
  await t("v1080: a second kingdom (servers/server1) has the same rules; server actions stay in it; borders closed", async () => {
    const K = (x) => P("servers/server1/" + x);
    await setDoc(doc(A.db, K("cities/10_10")), { owner: A.uid, claimedAt: Date.now(), sk: "castle" });
    await setDoc(doc(B.db, K("cities/30_30")), { owner: B.uid, claimedAt: Date.now() });
    await denied(setDoc(doc(B.db, K("cities/31_31")), { owner: B.uid, hp: 10000, hpT: 1 }));
    await denied(updateDoc(doc(B.db, K("cities/10_10")), { owner: B.uid }));
    await setDoc(doc(A.db, K("marches/" + A.uid + "_1")), { ownerId: A.uid, tileId: "30,30" });
    await setDoc(doc(B.db, K("marchreports/" + A.uid + "_1")), { ownerId: A.uid, mid: 1, report: { win: true }, at: 1 }); /* v1930: B resolved A's march while A was offline */
    assert.strictEqual((await getDoc(doc(A.db, K("marchreports/" + A.uid + "_1")))).data().report.win, true);
    await denied(getDoc(doc(B.db, K("marchreports/" + A.uid + "_1"))));
    await denied(getDoc(doc(Cc.db, K("marchreports/" + A.uid + "_1"))));
    await deleteDoc(doc(A.db, K("marchreports/" + A.uid + "_1")));
    await setDoc(doc(A.db, K("chunks/0_0")), { tiles: {} });
    await denied(setDoc(doc(A.db, K("allyindex/" + A.uid)), { aid: "k1", tag: "K1" })); /* v1967: the server writes membership */
    const k1 = await A.call("allyCreate", { srv: "server1", name: "Kingdom One", tag: "KONE" }); assert.ok((await getDoc(doc(A.db, K("allyindex/" + A.uid)))).data().aid === k1.aid);
    assert.ok(!(await getDoc(doc(A.db, P("allyindex/" + A.uid)))).data() || (await getDoc(doc(A.db, P("allyindex/" + A.uid)))).data().tag !== "KONE", "server1's alliance stays in server1");
    await setDoc(doc(A.db, K("worldchat/1_" + A.uid)), { pid: A.uid, name: "A", text: "hi", ts: 1 });
    await denied(setDoc(doc(A.db, K("terrain/0_0")), { s: "0", t: 1 }));
    await denied(setDoc(doc(A.db, K("patches/0_0")), { b: {} }));
    await getDoc(doc(B.db, K("patches/0_0")));
    const r = await B.call("hitBase", { srv: "server1", home: "30,30", tileId: "10,10", mid: 1 }); assert.ok(r.after < r.before);
    const hit = (await getDoc(doc(A.db, K("cities/10_10")))).data(); assert.strictEqual(hit.hp, r.after);
    await fnErr(Cc.call("hitBase", { srv: "server1", home: "20,20", tileId: "10,10", mid: 2 }), /other_kingdom/);
    await fnErr(B.call("hitBase", { srv: "server1/../x", home: "30,30", tileId: "10,10", mid: 1 }), /bad_kingdom/);
    await A.call("relocateCity", { srv: "server1", from: "10,10", to: "12,12" });
    const moved = (await getDoc(doc(A.db, K("cities/12_12")))).data(); assert.strictEqual(moved.owner, A.uid); assert.strictEqual(moved.hp, hit.hp); assert.strictEqual(moved.sk, "castle");
    assert.ok(!(await getDoc(doc(A.db, P("cities/12_12")))).exists(), "nothing written into Atlantis");
  });
  await t("v1081: bases by patch - the server keeps patches/<px>_<py> in step (claim, hit, teleport, skin, give up), players can only read them", async () => {
    const K = (x) => P("servers/server1/" + x), pb = async (id) => { const d = await getDoc(doc(B.db, K("patches/" + id))); return d.exists() ? d.data().b : null; };
    await Cc.call("claimCity", { srv: "server1", tileId: "70,70", sk: "tower" });
    assert.deepStrictEqual(await pb("1_1"), { "70_70": { o: Cc.uid, sk: "tower" } });
    await fnErr(B.call("claimCity", { srv: "server1", tileId: "70,70" }), /taken/);
    const h = await B.call("hitBase", { srv: "server1", home: "30,30", tileId: "70,70", mid: 3 });
    assert.strictEqual((await pb("1_1"))["70_70"].hp, h.after);
    await Cc.call("relocateCity", { srv: "server1", from: "70,70", to: "120,10" });
    assert.strictEqual(await pb("1_1"), null, "empty patch removed"); assert.strictEqual((await pb("2_0"))["120_10"].hp, h.after);
    await Cc.call("setCitySkin", { srv: "server1", tileId: "120,10", sk: "castle" }); assert.strictEqual((await pb("2_0"))["120_10"].sk, "castle");
    await fnErr(Cc.call("releaseCity", { srv: "server1", tileId: "120,10" }), /damaged/);
    await denied(setDoc(doc(Cc.db, K("patches/2_0")), { b: {} }));
    const rb = await ADM.call("adminRebuildPatches", { srv: "server1" }); assert.ok(rb.bases >= 3, JSON.stringify(rb));
    assert.strictEqual((await pb("0_0"))["30_30"].o, B.uid, "rebuild picks up a base written straight to cities (the earlier test)"); assert.strictEqual((await pb("2_0"))["120_10"].o, Cc.uid);
    await fnErr(B.call("adminRebuildPatches", { srv: "server1" }), /admin only|permission/);
  });
  await t("world chat: post as yourself only, max 500 chars, no edits", async () => {
    await setDoc(doc(A.db, P("worldchat/1_" + A.uid)), { pid: A.uid, name: "A", text: "hi", ts: 1 });
    await denied(setDoc(doc(A.db, P("worldchat/2_" + A.uid)), { pid: B.uid, name: "B", text: "fake", ts: 2 }));
    await setDoc(doc(A.db, P("worldchat/4_" + A.uid)), { pid: A.uid, name: "A", text: "x".repeat(2000), ts: 4 }); /* v1019: up to 2000 characters */
    await denied(setDoc(doc(A.db, P("worldchat/3_" + A.uid)), { pid: A.uid, name: "A", text: "x".repeat(2001), ts: 3 }));
    await denied(updateDoc(doc(A.db, P("worldchat/1_" + A.uid)), { text: "edited" }));
  });
  await t("painted map: admin only", async () => {
    await denied(setDoc(doc(A.db, P("terrain/0_0")), { s: "0", t: 1 }));
    await setDoc(doc(ADM.db, P("terrain/0_0")), { s: "0", t: 1 });
    await denied(setDoc(doc(A.db, P("mapdecor/1_1")), { s: "x", t: 1 }));
  });
  await t("ledger: every gem change is recorded by the server, readable only by the player and admins", async () => {
    const { getDocs, collection, query, orderBy } = require("firebase/firestore");
    const q = await getDocs(query(collection(A.db, P("players/" + A.uid + "/ledger")), orderBy("at")));
    const rows = q.docs.map((x) => x.data().reason + ":" + x.data().delta + "=" + x.data().balance);
    assert.deepStrictEqual(rows, ["level_clear:50=50", "level_clear:50=100", "extinguish:-100=0", "admin_grant:1000=1000", "repair:-225=775"], JSON.stringify(rows));
    await denied(getDocs(collection(B.db, P("players/" + A.uid + "/ledger"))));
    await denied(setDoc(doc(A.db, P("players/" + A.uid + "/ledger/fake")), { item: "gems", delta: 999, balance: 999, reason: "purchase", at: 1 }));
    const adm = await getDocs(collection(ADM.db, P("players/" + A.uid + "/ledger"))); assert.strictEqual(adm.size, 5);
  });
  await t("purchases: delivered once per receipt, recorded, only admin can deliver/mark", async () => {
    await fnErr(A.call("adminDeliverPurchase", { uid: A.uid, pack: "test_gems_100", provider: "manual", receiptId: "r-0001" }), /admin only|permission/);
    let r = await ADM.call("adminDeliverPurchase", { uid: A.uid, pack: "test_gems_100", provider: "manual", receiptId: "r-0001" }); assert.ok(!r.dup); assert.strictEqual(r.gems, 875);
    r = await ADM.call("adminDeliverPurchase", { uid: A.uid, pack: "test_gems_100", provider: "manual", receiptId: "r-0001" }); assert.ok(r.dup, "second delivery of same receipt must be a no-op");
    const w = await getDoc(doc(A.db, P("players/" + A.uid + "/wallet/main"))); assert.strictEqual(w.data().gems, 875);
    const mine = await getDoc(doc(A.db, P("purchases/manual_r-0001"))); assert.strictEqual(mine.data().status, "delivered"); assert.strictEqual(mine.data().uid, A.uid);
    await denied(getDoc(doc(B.db, P("purchases/manual_r-0001"))));
    await denied(setDoc(doc(A.db, P("purchases/fake")), { uid: A.uid, status: "delivered" }));
    await fnErr(ADM.call("adminDeliverPurchase", { uid: A.uid, pack: "no_such_pack", provider: "manual", receiptId: "r-0002" }), /unknown pack/);
    const m = await ADM.call("adminMarkPurchase", { id: "manual_r-0001", status: "refunded", note: "test" }); assert.strictEqual(m.status, "refunded");
    const w2 = await getDoc(doc(A.db, P("players/" + A.uid + "/wallet/main"))); assert.strictEqual(w2.data().gems, 875, "refund marks only, never takes gems by itself");
    assert.strictEqual(m.locked, false, "a free pack never locks");
    /* v2178: a paid pack refunded with "lock" -> the rules refuse saves, the player reads what they owe; repaid -> open again */
    const pk = Object.keys((await ADM.call("adminCatalog")).packs).filter((k) => k !== "test_gems_100")[0]; if (pk) {
      await ADM.call("adminDeliverPurchase", { uid: B.uid, pack: pk, provider: "manual", receiptId: "r-0178" });
      const l = await ADM.call("adminMarkPurchase", { id: "manual_r-0178", status: "refunded", mode: "lock" }); if (l.owed.length) { assert.ok(l.locked, JSON.stringify(l));
        await denied(setDoc(doc(B.db, P("players/" + B.uid + "/save/main")), { x: 1 })); assert.ok((await getDoc(doc(B.db, P("bans/" + B.uid)))).data().refund);
        const o = await ADM.call("adminMarkPurchase", { id: "manual_r-0178", status: "repaid" }); assert.ok(o.unlocked); assert.ok(!(await getDoc(doc(B.db, P("bans/" + B.uid)))).exists()); } }
  });
  await t("account dates: server writes created/last seen; players can't edit them", async () => {
    const r = await A.call("touch"); assert.ok(r.createdAt && r.lastSeen);
    const d = await getDoc(doc(A.db, P("players/" + A.uid + "/meta/account"))); assert.strictEqual(d.data().createdAt, r.createdAt);
    assert.deepStrictEqual(Object.keys(d.data()).sort(), ["createdAt", "lastSeen"], "only the two dates are stored");
    await denied(setDoc(doc(A.db, P("players/" + A.uid + "/meta/account")), { createdAt: 1, lastSeen: 1 }));
    await denied(getDoc(doc(B.db, P("players/" + A.uid + "/meta/account"))));
  });
  await t("mail: admin sends any items; player claims once; each item recorded; players can't fake mail", async () => {
    await fnErr(A.call("adminSendMail", { uid: B.uid, title: "x", items: { gems: 5 } }), /admin only|permission/);
    await fnErr(ADM.call("adminSendMail", { uid: A.uid, title: "x", items: { dragons: 5 } }), /unknown item/);
    await ADM.call("adminSendMail", { uid: A.uid, title: "Sorry!", body: "For the bug", items: { gems: 25, food: 1000, shards_gareth: 3 } });
    const { getDocs, collection } = require("firebase/firestore");
    const ms = await getDocs(collection(A.db, P("players/" + A.uid + "/mail"))); assert.strictEqual(ms.size, 1); const mid = ms.docs[0].id;
    assert.deepStrictEqual(ms.docs[0].data().items, { gems: 25, food: 1000, shards_gareth: 3 });
    await denied(getDocs(collection(B.db, P("players/" + A.uid + "/mail"))));
    await denied(setDoc(doc(A.db, P("players/" + A.uid + "/mail/fake")), { title: "free stuff", items: { gems: 99999 }, sentAt: 1 }));
    await denied(updateDoc(doc(A.db, P("players/" + A.uid + "/mail/" + mid)), { claimedAt: null }));
    const before = (await getDoc(doc(A.db, P("players/" + A.uid + "/wallet/main")))).data().gems;
    let r = await A.call("claimMail", { id: mid }); assert.ok(!r.dup); assert.strictEqual(r.gems, before + 25);
    assert.deepStrictEqual(r.items.map((x) => x.id + ":" + x.qty + ":" + x.kind).sort(), ["food:1000:save", "gems:25:wallet", "shards_gareth:3:save"]);
    r = await A.call("claimMail", { id: mid }); assert.ok(r.dup, "second claim is a no-op");
    assert.strictEqual((await getDoc(doc(A.db, P("players/" + A.uid + "/wallet/main")))).data().gems, before + 25);
    await fnErr(B.call("claimMail", { id: mid }), /no such mail/);
    const info = await ADM.call("adminPlayerInfo", { uid: A.uid });
    const mailRows = info.ledger.filter((l) => l.reason === "mail" && l.ref === mid).map((l) => l.item + "+" + l.delta).sort();
    assert.deepStrictEqual(mailRows, ["food+1000", "gems+25", "shards_gareth+3"]);
    assert.ok(info.mail[0].claimedAt > 0);
    const lt = await ADM.call("adminLifetime", { uid: A.uid }); assert.ok(lt.uid === A.uid && typeof lt.server === "object" && typeof lt.game === "object" && lt.buys >= 0 && lt.points >= 0, JSON.stringify(lt)); /* v2177 */
    await fnErr(A.call("adminLifetime", { uid: B.uid }), /admin only|permission/);
  });
  await t("admin lookups: search by id/name, info, catalog; mail to all; non-admins refused", async () => {
    await setDoc(doc(A.db, P("players/" + A.uid + "/assetitems/kingdom_prototype_playername_v1")), { data: "Alicia", ts: 1 });
    let f = await ADM.call("adminFindPlayers", { q: "alic" }); assert.ok(f.players.some((p) => p.uid === A.uid && p.name === "Alicia"), JSON.stringify(f));
    f = await ADM.call("adminFindPlayers", { q: B.uid }); assert.strictEqual(f.players[0].uid, B.uid);
    await fnErr(A.call("adminFindPlayers", { q: "a" }), /admin only|permission/);
    await fnErr(A.call("adminPlayerInfo", { uid: B.uid }), /admin only|permission/);
    const c = await ADM.call("adminCatalog"); assert.ok(c.items.gems && c.items.food && c.packs.test_gems_100);
    const all = await ADM.call("adminSendMail", { all: true, title: "Event", items: { wood: 10 } }); assert.ok(all.sent >= 3, "sent " + all.sent);
  });
  await t("message-only mail (v939): no items, claiming just marks it read", async () => {
    await ADM.call("adminSendMail", { uid: Cc.uid, title: "Server news", body: "Maintenance at 9pm" });
    const { getDocs, collection } = require("firebase/firestore");
    const ms = await getDocs(collection(Cc.db, P("players/" + Cc.uid + "/mail"))); const m = ms.docs.find((d) => d.data().title === "Server news");
    assert.ok(m); assert.deepStrictEqual(m.data().items, {});
    const r = await Cc.call("claimMail", { id: m.id }); assert.ok(!r.dup); assert.deepStrictEqual(r.items, []); assert.ok(r.claimedAt > 0);
  });
  await t("shop (v943): packs + tiers + tabs made by admins only; players read them; delivery = gems + other items by mail; buy limits", async () => {
    await fnErr(A.call("adminSavePack", { pack: { name: "Free gems", items: { gems: 999 } } }), /admin only|permission/);
    const sv = await ADM.call("adminSavePack", { pack: { name: "Starter Pack", icon: "🎁", items: { gems: 300, wood: 5000 }, tier: 4, limit: 1 } }); assert.strictEqual(sv.id, "starter_pack");
    await ADM.call("adminSavePack", { pack: { name: "Daily Deal", items: { gems: 60 }, tier: 1, limit: 1, reset: "daily" } });
    const pd = await getDoc(doc(A.db, P("packs/starter_pack"))); assert.strictEqual(pd.data().tier, 4, "players can read packs (for the shop)");
    await denied(setDoc(doc(A.db, P("packs/starter_pack")), { name: "x", items: { gems: 1e6 } }));
    await fnErr(A.call("adminSaveShop", { tabs: [] }), /admin only|permission/);
    await fnErr(ADM.call("adminSaveShop", { tabs: [{ name: "Deals", items: [{ pack: "nope" }] }] }), /unknown pack/);
    const sh = await ADM.call("adminSaveShop", { tabs: [{ name: "Deals", icon: "🔥", items: [{ pack: "daily_deal", badge: "-50%" }, { pack: "starter_pack" }] }] });
    assert.strictEqual(sh.shop.tiers[1].NZD, 1.69);
    const cfg = await getDoc(doc(A.db, P("config/shop"))); assert.strictEqual(cfg.data().tabs[0].items[0].badge, "-50%", "players can read the shop layout");
    await denied(setDoc(doc(A.db, P("config/shop")), { tabs: [] }));
    const c = await ADM.call("adminCatalog"); assert.ok(c.packs.starter_pack && c.packs.test_gems_100 && c.shop.tabs.length === 1, "catalog = built-in + admin packs + shop");
    const before = ((await getDoc(doc(Cc.db, P("players/" + Cc.uid + "/wallet/main")))).data() || {}).gems || 0;
    const r = await ADM.call("adminDeliverPurchase", { uid: Cc.uid, pack: "starter_pack", receiptId: "ci-pack-0001" }); assert.strictEqual(r.gems, before + 300);
    const { getDocs, collection } = require("firebase/firestore");
    const ms = await getDocs(collection(Cc.db, P("players/" + Cc.uid + "/mail"))); const m = ms.docs.find((d) => d.id === r.record.mailId);
    assert.ok(m && m.data().items.wood === 5000 && !m.data().items.gems, "wood comes by mail");
    assert.ok((await ADM.call("adminDeliverPurchase", { uid: Cc.uid, pack: "starter_pack", receiptId: "ci-pack-0001" })).dup, "same receipt never twice");
    await fnErr(ADM.call("adminDeliverPurchase", { uid: Cc.uid, pack: "starter_pack", receiptId: "ci-pack-0002" }), /limit/);
    await ADM.call("adminDeliverPurchase", { uid: Cc.uid, pack: "daily_deal", receiptId: "ci-pack-0003" });
    await fnErr(ADM.call("adminDeliverPurchase", { uid: Cc.uid, pack: "daily_deal", receiptId: "ci-pack-0004" }), /limit/);
    /* v945: top-up points from the purchases above (tier 4 = 2,500, tier 1 = 500) + a ladder to claim from */
    await ADM.call("adminSaveShop", { topups: [{ name: "Daily Top-up", period: "daily", tiers: [{ points: 3000, items: { gems: 70, wood: 100 } }, { points: 9000, items: { gems: 1 } }] }] });
    await ADM.call("adminDeliverPurchase", { uid: Cc.uid, pack: "starter_pack", receiptId: "ci-pack-0009" }).catch(() => {}); /* one-time pack: refused, adds nothing */
    const w1 = (await getDoc(doc(Cc.db, P("players/" + Cc.uid + "/wallet/main")))).data(); assert.strictEqual(w1.topup.life, 3000, "2,500 + 500 lifetime points");
    await denied(setDoc(doc(Cc.db, P("players/" + Cc.uid + "/wallet/main")), { topup: { life: 1e9 } }));
    /* the ladder was saved after those purchases, so its daily counter starts empty: buy something now */
    await ADM.call("adminSavePack", { pack: { name: "Gem Chest", items: { gems: 10 }, tier: 5 } });
    await ADM.call("adminDeliverPurchase", { uid: Cc.uid, pack: "gem_chest", receiptId: "ci-pack-0010" });
    const cl = await Cc.call("claimTopup", { ladder: "daily_top_up", idx: 0 }); assert.ok(!cl.dup && cl.items.gems === 70);
    assert.ok((await Cc.call("claimTopup", { ladder: "daily_top_up", idx: 0 })).dup, "once");
    await fnErr(Cc.call("claimTopup", { ladder: "daily_top_up", idx: 1 }), /not enough/);
    await fnErr(ADM.call("adminDeletePack", { id: "test_gems_100" }), /can't delete/);
    const dl = await ADM.call("adminDeletePack", { id: "daily_deal" }); assert.ok(!dl.packs.daily_deal && dl.shop.tabs[0].items.length === 1, "deleted + removed from tabs");
  });
  await t("events (v946): admins make events; claims checked against the saved power and the player's own window", async () => {
    await fnErr(A.call("adminSaveEvents", { events: [] }), /admin only|permission/);
    const r = await ADM.call("adminSaveEvents", { events: [{ name: "Burst of Life", tag: "Beginner", goal: "power", schedule: { type: "newplayer", days: 7 }, milestones: [{ target: 50000, worth: 300, items: { gems: 100, wood: 1000 } }, { target: 4000000, worth: 54000, items: { skin_city_titan: 1 } }] }] });
    assert.strictEqual(r.events[0].id, "burst_of_life");
    const cfg = await getDoc(doc(A.db, P("config/events"))); assert.strictEqual(cfg.data().events[0].milestones.length, 2, "players can read events");
    await denied(setDoc(doc(A.db, P("config/events")), { events: [] }));
    await A.call("touch"); /* account created now -> the 7-day window is open */
    await setDoc(doc(A.db, P("players/" + A.uid + "/save/main")), { power: 20000 });
    await fnErr(A.call("claimEvent", { event: "burst_of_life", idx: 0 }), /not reached/);
    await setDoc(doc(A.db, P("players/" + A.uid + "/save/main")), { power: 60000 });
    const c = await A.call("claimEvent", { event: "burst_of_life", idx: 0 }); assert.ok(!c.dup && c.items.gems === 100);
    assert.ok((await A.call("claimEvent", { event: "burst_of_life", idx: 0 })).dup, "once");
    await fnErr(A.call("claimEvent", { event: "burst_of_life", idx: 1 }), /not reached/);
  });
  await t("maintenance (v942): admin switch; players locked out of saves and server calls; admins and the other env unaffected", async () => {
    await fnErr(A.call("adminMaintenance", { set: { on: true } }), /admin only|permission/);
    let m = await ADM.call("adminMaintenance", { set: { on: true, msg: "Upgrading the forge", until: 1893456000000 } }); assert.strictEqual(m.on, true); assert.strictEqual(m.msg, "Upgrading the forge");
    const cfg = await getDoc(doc(A.db, P("config/maintenance"))); assert.strictEqual(cfg.data().on, true, "players can read the switch");
    await denied(setDoc(doc(A.db, P("config/maintenance")), { on: false }));
    await denied(setDoc(doc(A.db, P("players/" + A.uid + "/save/main")), { x: 2 }));
    await sleep(11000); /* each server instance re-reads the switch at most every 10 s (the save lock in the rules is instant) */
    await fnErr(A.call("claimLevel", { chapter: 1, levelNum: 2 }), /maintenance|unavailable/);
    await fnErr(A.call("claimMail", { id: "x" }), /maintenance|unavailable/);
    const f = await ADM.call("adminFindPlayers", { q: A.uid }); assert.strictEqual(f.players[0].uid, A.uid, "admins still work");
    await setDoc(doc(ADM.db, P("players/" + ADM.uid + "/save/main")), { x: 1 }); /* admin can still save */
    await setDoc(doc(A.db, "players/" + A.uid + "/save/main"), { x: 3 }); /* live env is not in maintenance */
    m = await ADM.call("adminMaintenance", { set: { on: false } }); assert.strictEqual(m.on, false);
    await setDoc(doc(A.db, P("players/" + A.uid + "/save/main")), { x: 4 });
    m = await ADM.call("adminMaintenance", {}); assert.strictEqual(m.on, false, "read without changing");
  });
  await t("security panel (v995): suspend / ban lock saves + server calls, the player sees their own notice, rollback restores the pre-flag save, auto-rollback, restrict", async () => {
    await fnErr(Cc.call("adminSecAction", { uid: B.uid, action: "ban" }), /admin only|permission/);
    await fnErr(Cc.call("adminSecOverview", {}), /admin only|permission/);
    await setDoc(doc(Cc.db, P("players/" + Cc.uid + "/save/main")), { resources: { food: 500, wood: 500, stone: 300, gold: 100 }, idle: { chapter: 1, levelNum: 1 } });
    /* suspend: rules refuse writes at once, the player can read (only) their own ban doc, server calls refused */
    let r = await ADM.call("adminSecAction", { uid: Cc.uid, action: "suspend", hours: 2, note: "test" }); assert.strictEqual(r.ban.kind, "suspend");
    await denied(setDoc(doc(Cc.db, P("players/" + Cc.uid + "/save/main")), { x: 1 }));
    const own = await getDoc(doc(Cc.db, P("bans/" + Cc.uid))); assert.strictEqual(own.data().kind, "suspend");
    await denied(getDoc(doc(Cc.db, P("bans/" + B.uid))));
    await denied(setDoc(doc(Cc.db, P("bans/" + Cc.uid)), { kind: "none" }));
    await sleep(16000); /* the server re-reads a ban at most every 15 s per instance (the rules are instant) */
    await fnErr(Cc.call("claimLevel", { chapter: 1, levelNum: 2 }), /suspended|permission/);
    await ADM.call("adminSecAction", { uid: Cc.uid, action: "unsuspend" });
    await setDoc(doc(Cc.db, P("players/" + Cc.uid + "/save/main")), { resources: { food: 500, wood: 500, stone: 300, gold: 100 }, idle: { chapter: 1, levelNum: 1 } });
    /* ban: same lock, no end date */
    await ADM.call("adminSecAction", { uid: Cc.uid, action: "ban" }); await denied(setDoc(doc(Cc.db, P("players/" + Cc.uid + "/save/main")), { x: 2 }));
    await ADM.call("adminSecAction", { uid: Cc.uid, action: "unban" });
    /* a cheat jump -> flag + snapshot of the save before it -> rollback puts that save back (and backs up the cheated one) */
    await sleep(1500);
    await setDoc(doc(Cc.db, P("players/" + Cc.uid + "/save/main")), { resources: { food: 500, wood: 500, stone: 300, gold: 9e9 }, idle: { chapter: 1, levelNum: 1 } });
    let f = null; for (let i = 0; i < 20 && !(f && f.exists()); i++) { await sleep(1000); f = await getDoc(doc(ADM.db, P("acplayers/" + Cc.uid))); }
    assert.ok(f && f.exists() && f.data().snapAt, "flag with a snapshot");
    const ov = await ADM.call("adminSecOverview", {}); assert.ok(ov.feed.some((e) => e.uid === Cc.uid) && ov.summary.flags24h >= 1 && ov.players.some((p) => p.uid === Cc.uid));
    r = await ADM.call("adminSecAction", { uid: Cc.uid, action: "rollback" }); assert.ok(r.ok && r.ban && r.ban.kind === "restore");
    const sv = await getDoc(doc(ADM.db, P("players/" + Cc.uid + "/save/main"))); assert.strictEqual(sv.data().resources.gold, 100, "pre-flag save restored");
    await denied(setDoc(doc(Cc.db, P("players/" + Cc.uid + "/save/main")), { x: 3 })); /* their old open game can't overwrite it for a minute */
    const au = await ADM.call("adminSecAudit", {}); assert.ok(au.rows.some((x) => x.action === "rollback" && x.target === Cc.uid) && au.rows.some((x) => x.action === "suspend"));
    /* auto-rollback switch: a flagged save is put back by the server */
    let c = await ADM.call("adminSecConfig", { autoRevert: true, limits: { res: { perSec: 150 } } }); assert.strictEqual(c.config.autoRevert, true); assert.strictEqual(c.config.limits.res.perSec, 150);
    await sleep(16000);
    await setDoc(doc(B.db, P("players/" + B.uid + "/save/main")), { resources: { food: 500, wood: 500, stone: 300, gold: 100 }, idle: { chapter: 1, levelNum: 1 } });
    await sleep(1500);
    await setDoc(doc(B.db, P("players/" + B.uid + "/save/main")), { resources: { food: 500, wood: 500, stone: 300, gold: 9e9 }, idle: { chapter: 1, levelNum: 1 } });
    let g = 9e9; for (let i = 0; i < 20 && g === 9e9; i++) { await sleep(1000); g = (await getDoc(doc(B.db, P("players/" + B.uid + "/save/main")))).data().resources.gold; }
    assert.strictEqual(g, 100, "auto-rollback put the save back");
    c = await ADM.call("adminSecConfig", { autoRevert: false }); assert.strictEqual(c.config.autoRevert, false);
    /* restrict: no event rewards */
    await ADM.call("adminSecAction", { uid: B.uid, action: "restrict" });
    await setDoc(doc(B.db, P("players/" + B.uid + "/save/main")), { power: 60000 });
    await fnErr(B.call("claimEvent", { event: "burst_of_life", idx: 0 }), /restricted|permission/);
    await ADM.call("adminSecAction", { uid: B.uid, action: "unrestrict" });
    await fnErr(ADM.call("adminSecAction", { uid: ADM.uid, action: "ban" }), /admin account|failed-precondition/);
  });
  await t("v1970: Arena wins and Boss Rush damage are refereed by the server - fight tickets, the server's own re-count (Dot's review #5)", async () => {
    const CORE = require(require("path").join(__dirname, "../functions/core.js")), Dd = await player(); /* a fresh player (Cc was suspended in the security test) */
    await setDoc(doc(Dd.db, P("players/" + Dd.uid + "/save/main")), { heroes: { gareth: { owned: true, level: 60 }, lyra: { owned: true, level: 60 } }, conquestRoster: ["gareth", "lyra"], arena: { points: 0, record: { wins: 0, losses: 0, draws: 0 } } });
    /* v2100 Arena season: opponents only from my five on the server (nobody else here yet: five Sentinels). foe() = the weakest of the current five */
    const lvl = (n) => updateDoc(doc(Dd.db, P("players/" + Dd.uid + "/save/main")), { "heroes.gareth.level": n, "heroes.lyra.level": n }), foe = async () => (await Dd.call("fightTicket", { list: 1, name: "C", tag: "" })).list.slice().sort((x, y) => x.pw - y.pw)[0].o;
    const season = async (u) => (await getDoc(doc(Dd.db, P("arenalb/s" + CORE.arenaKeys(Date.now()).w + "/p/" + u)))).data(); await ADM.call("adminSecAction", { uid: Dd.uid, action: "trust" }); /* the auto-rollback test above would undo these level jumps */ await lvl(1); /* the opponents fit this strength (kept 10 min); the fights are then won at level 80 */
    await fnErr(Dd.call("arenaScore", { gain: 100, name: "C" }), /bad_ticket/);                    /* "I won, +100": refused without a ticket */
    await fnErr(Dd.call("fightTicket", { kind: "arena", opp: { name: "Weak", roster: ["gareth"], heroes: { gareth: { owned: true, level: 1 } } } }), /from your list/); /* the game can't bring its own opponent */
    const g0 = await Dd.call("fightTicket", { list: 1, name: "C", tag: "" }); assert.strictEqual(g0.list.length, 5, JSON.stringify(g0)); assert.strictEqual(g0.pts, 1000); await lvl(80);
    const o1 = await foe(), t1 = await Dd.call("fightTicket", { kind: "arena", vs: o1 }); assert.ok(t1.id && t1.seed && t1.opp.vs === o1);
    await fnErr(Promise.all([Dd.call("fightTicket", { kind: "arena", vs: o1 }), Dd.call("fightTicket", { kind: "arena", vs: o1 })]), /too_fast/);
    const w = await Dd.call("arenaScore", { tid: t1.id, rw: 430, rh: 237, gain: 100, name: "C" }); assert.ok(!w.lost && w.gain >= 8 && w.gain <= 13 && w.pts === 1000 + w.gain, "a win is +8..13, not the game's number: " + JSON.stringify(w));
    await fnErr(Dd.call("arenaScore", { tid: t1.id, rw: 430, rh: 237, name: "C" }), /bad_ticket/);   /* a ticket counts once */
    await sleep(2100); const t2 = await Dd.call("fightTicket", { kind: "arena", vs: await foe() }); await lvl(1); /* a hopeless fight */
    const l = await Dd.call("arenaScore", { tid: t2.id, rw: 430, rh: 237, gain: 100, name: "C" }); assert.strictEqual(l.lost, true, "the server's re-count of a hopeless fight is a loss");
    const lb = await season(Dd.uid); assert.strictEqual(lb.pts, w.pts, "only the real win counted, a loss costs nothing"); assert.strictEqual(lb.n, 2); await lvl(80);
    /* daily task gems: the task must be done in the saved game today; "Fight Arena battles" also needs 3 server fight tickets (2 so far) */
    const today = Math.floor(Date.now() / 86400000);
    await fnErr(Dd.call("claimDaily", { kind: "task", id: "login" }), /not_done/);
    await updateDoc(doc(Dd.db, P("players/" + Dd.uid + "/save/main")), { daily: { day: today, p: { login: 1, arena: 3 }, c: [], ch: [], sv: [], gc: false } });
    const dl = await Dd.call("claimDaily", { kind: "task", id: "login" }); assert.strictEqual(dl.added, 40);
    await sleep(2100); await Dd.call("fightTicket", { kind: "arena", vs: await foe() });
    const da = await Dd.call("claimDaily", { kind: "task", id: "arena" }); assert.strictEqual(da.added, 40);
    /* v1976: the game fetches the next fight's ticket while a fight plays - the earlier ticket still counts, and only once */
    await sleep(2100); const o3 = await foe(), t3 = await Dd.call("fightTicket", { kind: "arena", vs: o3 }); await sleep(2100); const t4 = await Dd.call("fightTicket", { kind: "arena", vs: o3 });
    const w3 = await Dd.call("arenaScore", { tid: t3.id, rw: 430, rh: 237, name: "C" }); assert.ok(w3.gain > 0, "an earlier ticket still counts: " + JSON.stringify(w3));
    await fnErr(Dd.call("arenaScore", { tid: t3.id, rw: 430, rh: 237, name: "C" }), /bad_ticket/);
    const w4 = await Dd.call("arenaScore", { tid: t4.id, rw: 430, rh: 237, name: "C" }); assert.ok(w4.gain > 0, "the newer ticket too: " + JSON.stringify(w4));
    /* v2102: Attack settles the fight at once; the same ticket again = the same answer, and the old report can't count it a second time */
    { await sleep(2100); const o5 = await foe(), t5 = await Dd.call("fightTicket", { kind: "arena", vs: o5 }), n0 = (await season(Dd.uid)).n, x1 = await Dd.call("fightTicket", { fight: t5.id, rw: 430, rh: 237 }), x2 = await Dd.call("fightTicket", { fight: t5.id, rw: 430, rh: 237 }), s5 = await season(Dd.uid);
      assert.ok(x1.won && x1.gain >= 8 && x1.r1 >= 1 && s5.n === n0 + 1 && s5.pts === x1.pts, JSON.stringify([x1, s5])); assert.ok(x2.dup && x2.pts === x1.pts); await fnErr(Dd.call("arenaScore", { tid: t5.id, rw: 430, rh: 237, name: "C" }), /bad_ticket/);
      const se = await Dd.call("fightTicket", { season: 1, name: "C", tag: "" }); assert.strictEqual(se.last[0].id, t5.id); await sleep(300); const t6 = await Dd.call("fightTicket", { kind: "arena", vs: await foe() }); await fnErr(Dd.call("fightTicket", { fight: t6.id, rw: 430, rh: 237 }), /no_tries/); }
    const L = CORE.normalizeLiveops({}); L.br.days = [0, 1, 2, 3, 4, 5, 6]; L.br.sec = 20; L.br.tries = 2; await ADM.call("adminSaveLiveops", { liveops: L });
    await sleep(2100); const b1 = await Dd.call("fightTicket", { kind: "boss" }); assert.strictEqual(b1.triesLeft, 1);
    const bs = await Dd.call("bossScore", { tid: b1.id, rw: 430, rh: 237, dmg: 1e12, lv: 999, name: "C" }); assert.ok(bs.dmg > 0 && bs.dmg < 1e9, "the server's damage, not the game's: " + JSON.stringify(bs));
    await sleep(2100); await Dd.call("fightTicket", { kind: "boss" }); await sleep(2100); await fnErr(Dd.call("fightTicket", { kind: "boss" }), /no_tries/);
    await ADM.call("adminSaveLiveops", { liveops: CORE.normalizeLiveops({}) });
  });
  await t("v1971: server bots - admin reset places bots + alliance, Arena opponent from a bot's save, raiding a bot takes 10%, the bots' clock", async () => {
    const Ee = await player();
    await fnErr(Ee.call("adminBotsReset", { plan: {} }), /admin only|permission/);
    const r = await ADM.call("adminBotsReset", { plan: { alliances: [{ name: "Test Tide", tag: "TTDE", sea: true, tiles: [{ t: "500,500", f: 0 }, { t: "503,500", f: 0 }, { t: "506,500", f: 0 }, { t: "507,500", f: 0 }] }], lone: [{ t: "520,520", f: 1 }], clear: ["501,501"] } });
    assert.strictEqual(r.placed, 4, "the 4th spot overlaps the 3rd and is dropped: " + JSON.stringify(r)); assert.strictEqual(r.alliances[0].n, 3);
    const idx = (await getDoc(doc(Ee.db, P("bots/index")))).data(), cfg = (await getDoc(doc(Ee.db, P("bots/config")))).data();
    assert.strictEqual(idx.list.length, 4); assert.deepStrictEqual(idx.clear, ["501,501"]); assert.ok(cfg.on && cfg.startAt > 0);
    await denied(setDoc(doc(Ee.db, P("bots/config")), { on: false }));
    const TT = idx.list.filter((x) => x.aid).sort((x, y) => x.tier - y.tier)[0].tile; /* v2101: the four levels are dealt at random - attack the weakest */
    const city = (await getDoc(doc(Ee.db, P("cities/" + TT.replace(",", "_"))))).data(); assert.ok(city.owner.startsWith("bot_") && city.sk === "seafurnace" && city.bn);
    const al = (await getDoc(doc(Ee.db, P("allyindex/" + city.owner)))).data(); assert.strictEqual(al.tag, "TTDE");
    await setDoc(doc(Ee.db, P("players/" + Ee.uid + "/save/main")), { heroes: { gareth: { owned: true, level: 60 }, lyra: { owned: true, level: 60 } }, conquestRoster: ["gareth", "lyra"],
      marches: [{ id: 1, tileId: TT, action: "attack", army: { infantry: 20000 }, heroKeys: ["gareth", "lyra"], arriveAt: 1, status: "outbound" }] });
    /* v2100: the bots are in the Arena season; a beaten bot loses 5 and has it in its defence report */
    let ls = await Ee.call("fightTicket", { list: 1, name: "Eve", tag: "" }); for (let i = 0; i < 5 && !ls.list.some((x) => x.o === city.owner); i++) ls = await Ee.call("fightTicket", { list: 1, refresh: 1, name: "Eve", tag: "" });
    assert.ok(ls.list.some((x) => x.o === city.owner && x.bot), JSON.stringify(ls.list)); await sleep(400);
    const tk = await Ee.call("fightTicket", { kind: "arena", vs: city.owner }); assert.strictEqual(tk.opp.vs, city.owner); assert.strictEqual(tk.opp.name, city.bn);
    const CK = require(require("path").join(__dirname, "../functions/core.js")).arenaKeys(Date.now()), sc = await Ee.call("arenaScore", { tid: tk.id, rw: 430, rh: 237, name: "Eve" }), bd = (await getDoc(doc(Ee.db, P("arenalb/s" + CK.w + "/p/" + city.owner)))).data();
    assert.strictEqual(bd.pts, sc.lost ? 1000 : 995, JSON.stringify([sc, bd])); assert.strictEqual(bd.log[0].n, "Eve"); assert.strictEqual(bd.log[0].w, sc.lost ? 0 : 1); await denied(setDoc(doc(Ee.db, P("arenalb/s" + CK.w + "/p/" + Ee.uid)), { pts: 9999 }));
    const h = await Ee.call("hitBase", { tileId: TT, mid: 1 }); assert.ok(h.fight.win && h.after < h.before, JSON.stringify(h));
    assert.ok(h.loot && h.loot.wood > 0 && h.rcpt, "10% of the bot's resources: " + JSON.stringify(h.loot));
    const rc = (await getDoc(doc(Ee.db, P("players/" + Ee.uid + "/receipts/" + h.rcpt)))).data(); assert.deepStrictEqual(rc.items, h.loot);
    assert.ok(idx.list.every((b) => b.v === 2 && b.gd === 1 && b.p > 2e5 && b.p < 3e6), "v2101: day-1 power " + JSON.stringify(idx.list.map((b) => [b.tier, b.p])));
    const tick = await Ee.call("botsTick", {}); assert.ok(tick.ships != null || tick.skipped, JSON.stringify(tick));
    /* v1972: player names on bases ([TAG] Name on the map) */
    await Ee.call("claimCity", { tileId: "540,540", name: "Eve" }); assert.strictEqual((await getDoc(doc(Ee.db, P("cities/540_540")))).data().pn, "Eve");
    const sb = await Ee.call("setBaseName", { tileId: "540,540", name: "  Eve <the> Bold  " }); assert.strictEqual(sb.pn, "Eve the Bold");
    await fnErr(ADM.call("setBaseName", { tileId: "540,540", name: "x" }), /not_your_city/);
  });
  await t("live env is separate from test env", async () => {
    const w0 = await getDoc(doc(B.db, P("players/" + B.uid + "/wallet/main"))), g0 = (w0.exists() && w0.data().gems) || 0; /* v2178: B may have test gems from a delivered pack */
    ENV = "live"; R = "";
    const r = await B.call("claimLevel", { chapter: 1, levelNum: 1 }); assert.strictEqual(r.gems, 50);
    const wTest = await getDoc(doc(B.db, "envs/test/players/" + B.uid + "/wallet/main")); assert.strictEqual((wTest.exists() && wTest.data().gems) || 0, g0);
    await denied(setDoc(doc(A.db, "players/" + A.uid + "/wallet/main"), { gems: 1 }));
    ENV = "test"; R = "envs/test/";
  });

  await t("v2087 mailbox cap: non-reward mail capped to 50 per category, unclaimed rewards survive", async () => {
    const admin = adminDb(), mail = admin.collection(P("players/" + A.uid + "/mail")), base = 1.7e12;
    // 55 plain war reports (trimmable) + 3 unclaimed-reward war mails (exempt)
    for (let i = 0; i < 55; i++) await mail.doc("rep" + i).set({ category: "wars", sentAt: base + i, items: {}, title: "report " + i });
    for (let i = 0; i < 3; i++) await mail.doc("rew" + i).set({ category: "wars", sentAt: base + 100 + i, items: { gems: 100 }, title: "reward " + i });
    // give the onDocumentCreated triggers time to settle
    for (let tries = 0; tries < 20; tries++) { await sleep(600); const q = await mail.where("category", "==", "wars").get(); const plain = q.docs.filter((d) => !(d.data().items && Object.keys(d.data().items).length)); if (plain.length <= 50) break; }
    const q = await mail.where("category", "==", "wars").get();
    const docs = q.docs.map((d) => d.data());
    const plain = docs.filter((d) => !(d.data ? false : d.items && Object.keys(d.items).length));
    assert.ok(plain.length <= 50, "plain war reports capped to 50, got " + plain.length);
    for (let i = 0; i < 3; i++) { const r = await mail.doc("rew" + i).get(); assert.ok(r.exists, "unclaimed reward rew" + i + " survived"); }
    // the newest plain reports are the ones kept (oldest dropped first)
    const keptIds = q.docs.map((d) => d.id);
    assert.ok(keptIds.indexOf("rep54") >= 0, "newest plain report kept");
    assert.ok(keptIds.indexOf("rep0") < 0, "oldest plain report dropped");
  });

  console.log("\n" + passed + " passed, " + failed + " failed");
  await Promise.all([A, B, Cc, ADM, ANON].map((p) => deleteApp(p.app).catch(() => {})));
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("CRASH", e); process.exit(1); });
