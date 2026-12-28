/* v2030: Kingshot-style gathering (Harley 4 Dec 2026). Headless, real TEST page + an in-page mock shared database.
   Checks: a march stays on the node (acting) for the right time (full node = level x 1 h / gather bonus), load caps what it takes, the node's shared
   entry carries the gather record (and other tiles in the chunk survive the write), the flag + Recall panel show, parked gatherers aren't drawn as
   ships, another player's gatherer blocks the node, Recall brings home what was gathered so far, a natural end brings home the load, an offline owner's
   arrival resolved by someone else carries the gather record, and the owner adopts it.
   node dev/tests/gather_v2030.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
let G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store0 = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store0);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store0[k] = JSON.parse(v); else if (op === "del") delete store0[k]; return JSON.stringify(store0); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_|net::/.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ga" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Gath"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const r = await P.evaluate(async () => {
    const out = {}, store = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)), J = (x) => JSON.parse(JSON.stringify(x));
    const realDb = cloudDb;
    cloudDb = { doc(p) { return { get: async () => ({ exists: p in store, data: () => store[p] && J(store[p]) }), set: async (d) => { store[p] = J(d); }, update: async (d) => { if (!(p in store)) throw new Error("not_found"); store[p] = Object.assign(store[p], J(d)); }, delete: async () => { delete store[p]; }, acquire: async () => ({ acquired: true }), onSnapshot() { return function () {}; } }; },
      collection() { const q = { onSnapshot() { return function () {}; }, get: async () => ({ docs: [] }), doc: (id) => cloudDb.doc(id), where: () => q, orderBy: () => q, limit: () => q }; return q; } };
    const SP = serverPrefix(), st = game.state, me = PLAYER_ID, home = mapTileById(st.map, st.homeTileId);
    st.troops.infantry = 200000; st.formations.forEach((f) => { f.held = {}; });
    /* resource tiles near home, two of them in the same chunk */
    const near = []; for (let d = 2; d < 45 && near.length < 160; d++) for (let dx = -d; dx <= d; dx++) for (let dy = -d; dy <= d; dy++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue; const t = mapTileAt(st.map, home.x + dx, home.y + dy); if (t && t.type === "resource" && !t.gather && !isTileOccupied(t.id)) near.push(t); }
    const byChunk = {}; near.forEach((t) => { (byChunk[chunkIdForTile(t)] = byChunk[chunkIdForTile(t)] || []).push(t); });
    const pair = Object.values(byChunk).find((a) => a.length >= 2); const others = near.filter((t) => pair.indexOf(t) < 0);
    const A = pair[0], B2 = pair[1], C = others[0], D = others[1];
    async function arrive(tile, army, fake) {
      const res = game.sendMarch(army, tile.id, "gather", []); if (!res.ok) return { err: res.reason };
      const m = res.march; m.arriveAt = vnow() - 5; m.status = "resolving";
      await resolveMarchAgainstSharedWorld(m); return { m };
    }
    /* 1) a big march on a full node: takes everything, full node = level x 1 h / gather bonus */
    const fullA = gatherLeft(A, vnow()), LA = resNodeLevel(A);
    const a1 = await arrive(A, { infantry: 100000 });
    const m1 = a1.m, g1 = m1.result && m1.result.gather, entA = (store[SP + "chunks/" + chunkIdForTile(A)] || { tiles: {} }).tiles[A.id];
    const expTake = Math.min(fullA, Math.floor(game.armyLoad(m1.army) * GATHER_RATIO[A.resourceType])); /* the march is capped to its march size, so its load may be less than the node */
    out.full = { status: m1.status, take: g1 && g1.cap, expTake: expTake, nodeHad: fullA, fullNodeHours: g1 && +(resNodeAmount(A.x, A.y, A.resourceType) / (g1.r * 3600000)).toFixed(3), expectHours: +(RES_NODE_FOOD[LA - 1] / GATHER_FOOD_HR / game.gatherResMult(A.resourceType)).toFixed(3),
      durOk: g1 && Math.abs((m1.actionEnd - g1.t0) - expTake / g1.r) < 1500, lootMatches: (m1.result.loot || {})[A.resourceType] === expTake,
      entryOwner: entA && entA.g && entA.g.o === me, entryCap: entA && entA.g && entA.g.cap, tileFlag: gatherOn(A, vnow()), parked: marchParked(m1) };
    /* 2) a small march in the SAME chunk: load caps it (300 T1 = 300); the first tile's entry must survive the write */
    const a2 = await arrive(B2, { infantry: 300 });
    const m2 = a2.m, ch = store[SP + "chunks/" + chunkIdForTile(A)];
    out.load = { take: m2.result.gather && m2.result.gather.cap, loadOf300: Math.min(resNodeAmount(B2.x, B2.y, B2.resourceType), Math.floor(game.armyLoad({ infantry: 300 }) * GATHER_RATIO[B2.resourceType])), t5load: game.armyLoad({ infantry_t5: 100 }), bothInChunk: !!(ch.tiles[A.id] && ch.tiles[A.id].g && ch.tiles[B2.id] && ch.tiles[B2.id].g) };
    /* 3) the map: flag on the node, no ship for parked gatherers, Recall panel on my node */
    try { render(); } catch (e) {}
    try { centerOnTile && centerOnTile(A.id); } catch (e) {}
    try { selectedTile = A.id; renderTileInfo(); } catch (e) { out.tiErr = e.message; }
    await wait(500);
    try { updateMarchMarkers(true); } catch (e) {}
    const flagEl = document.querySelector('#mapworld .tile .res-gath.mine');
    out.ui = { flagOnMap: !!flagEl, recallBtn: !!document.getElementById("gathRecall"), panelLine: (document.getElementById("gathLine") || {}).textContent || null,
      shipMarkers: document.querySelectorAll("#mapMarchLayer .march-marker").length, anyNonParked: st.marches.some((m) => !marchParked(m)) };
    /* 4) another player is gathering C: my march finds it taken and comes home with nothing */
    const cid = chunkIdForTile(C), T = vnow(); const ent = { updatedAt: Date.now(), amountLeft: C.amountLeft, g: { o: "B", m: 7, n: "Bob", a: null, t0: T - 60000, end: T + 3600000, r: 0.001, a0: C.amountLeft, cap: 1000 } };
    store[SP + "chunks/" + cid] = Object.assign(store[SP + "chunks/" + cid] || { tiles: {} }); store[SP + "chunks/" + cid].tiles = Object.assign({}, store[SP + "chunks/" + cid].tiles, { [C.id]: ent });
    applyChunkDataToLocalMap(cid, J(store[SP + "chunks/" + cid]));
    const flagFoe = gatherSide(C.gather);
    const nRep = st.battleReports.length; const a4 = await arrive(C, { infantry: 500 });
    out.taken = { side: flagFoe, status: a4.m.status, quick: a4.m.actionEnd - a4.m.arriveAt <= 2000, loot: J(a4.m.result.loot), note: (st.battleReports[0] || {}).note || null, stillBobs: store[SP + "chunks/" + cid].tiles[C.id].g.o === "B" };
    /* 5) Recall: let ~30 game-minutes pass (dev speed), recall the big march on A */
    setDevSpeed(600); await wait(300); setDevSpeed(1); /* ~3 game minutes */
    const res0 = st.resources[A.resourceType] || 0, t5 = vnow(), expGot = Math.min(g1.cap, Math.floor(g1.r * (t5 - g1.t0)));
    const rr = gatherRecallUI(m1.id); await wait(300);
    const entA2 = store[SP + "chunks/" + chunkIdForTile(A)].tiles[A.id];
    out.recall = { ok: rr && rr.ok, got: rr && rr.got, expGot: expGot, close: rr && Math.abs(rr.got - expGot) <= Math.max(5, expGot * 0.02), status: m1.status, loot: J(m1.result.loot), entryEnd: entA2.g.end === rr.t, entryCap: entA2.g.cap === rr.got,
      nodeLeft: gatherLeft(A, vnow()), nodeLeftOk: gatherLeft(A, vnow()) === fullA - rr.got, flagGone: !gatherOn(A, vnow()) };
    /* the march goes home: resources + report */
    m1.returnAt = vnow() - 1; await wait(20); game.tick();
    const rep1 = st.battleReports.find((x) => x.kind === "gather" && x.marchId === m1.id);
    out.recallHome = { gone: !st.marches.some((m) => m.id === m1.id), gained: (st.resources[A.resourceType] || 0) - res0, report: rep1 ? { gathered: rep1.gathered, recalled: rep1.recalled, secs: rep1.secs } : null };
    /* 6) natural end: the small march on B2 finishes its 300 load */
    const res2 = st.resources[B2.resourceType] || 0; m2.actionEnd = vnow() - 1; await wait(20); game.tick(); m2.returnAt = vnow() - 1; await wait(20); game.tick(); /* tick() skips a call in the same millisecond */
    const rep2 = st.battleReports.find((x) => x.kind === "gather" && x.marchId === m2.id);
    out.natural = { gained: (st.resources[B2.resourceType] || 0) - res2, report: rep2 ? rep2.gathered : null };
    /* 7) an offline owner (B) arrives at D: I resolve it - the record + node carry B's gather, then B adopts it */
    const bs = J(Object.assign({}, st, { map: undefined })); store["players/B/save/main"] = bs;
    const T7 = Date.now(), rec = { ownerId: "B", ownerName: "Bob", aid: null, mid: 3, tileId: D.id, homeTileId: st.homeTileId, action: "gather", travelSec: 300, arriveAt: T7 - 60000, actionEnd: T7 - 55000, returnAt: T7 + 245000, army: { infantry: 800 }, heroKeys: [], resolved: false };
    worldMarches["B_3"] = J(rec); store[SP + "marches/B_3"] = J(rec); worldMarchesReady = true;
    lastForeignSweep = 0; foreignSweepBusy = false; foreignResolveSweep(); for (let i = 0; i < 40 && !(store[SP + "marches/B_3"] || {}).resolved; i++) await wait(200);
    worldMarches["B_3"] = J(store[SP + "marches/B_3"]);
    const o = store[SP + "marches/B_3"] || {}, entD = (store[SP + "chunks/" + chunkIdForTile(D)] || { tiles: {} }).tiles[D.id];
    out.foreign = { resolved: !!o.resolved, gatherInRecord: !!(o.result && o.result.gather), cap: o.result && o.result.gather && o.result.gather.cap, longAction: o.actionEnd - o.arriveAt > 60000, nodeOwner: entD && entD.g && entD.g.o, nodeName: entD && entD.g && entD.g.n,
      notDrawn: !foreignMarchList(Date.now()).some((x) => x.id === "w_B_3") };
    PLAYER_ID = "B"; delete worldMarches["B_3"]; worldMarches["B_3"] = J(store[SP + "marches/B_3"]);
    st.marches.push({ id: 3, army: { infantry: 800 }, tileId: D.id, action: "gather", status: "resolving", heroKeys: [], travelSec: 300, arriveAt: T7 - 60000, actionEnd: null, returnAt: null, result: null });
    const mb = st.marches[st.marches.length - 1]; adoptSharedMarchResults();
    out.adopt = { status: mb.status, hasGather: !!(mb.result && mb.result.gather), parked: marchParked(mb) };
    st.marches = st.marches.filter((m) => m !== mb); PLAYER_ID = me; cloudDb = realDb;
    /* 8) recall pays exactly once: a fresh gather, recalled twice in a row (double tap), ticked a few times */
    const E = others[2]; st.troops.infantry = 200000; const a8 = await arrive(E, { infantry: 400 }); const m8 = a8.m;
    setDevSpeed(600); await wait(200); setDevSpeed(1);
    const res8 = st.resources[E.resourceType] || 0, nGath8 = st.battleReports.filter((x) => x.kind === "gather" && x.marchId === m8.id).length;
    const r8a = gatherRecallUI(m8.id), r8b = gatherRecallUI(m8.id); await wait(20); game.tick(); m8.returnAt = vnow() - 1; await wait(20); game.tick(); await wait(20); game.tick();
    const r8c = gatherRecallUI(m8.id);
    out.once = { first: r8a && r8a.ok, got: r8a && r8a.got, second: r8b && r8b.ok, third: r8c && r8c.ok, gained: (st.resources[E.resourceType] || 0) - res8, reports: st.battleReports.filter((x) => x.kind === "gather" && x.marchId === m8.id).length - nGath8, home: !st.marches.some((m) => m.id === m8.id) };
    /* 9) two players' marches land on two DIFFERENT nodes of the same chunk at once and neither gets the chunk lease (someone else holds it):
          the real database wrapper (Firebase fake). Run once like the old code (whole tile map written from the chunk as read) and once with
          the v2030 per-tile atomic write - both nodes' records must survive the second. */
    const pairs = Object.values(byChunk).filter((a) => a.length >= 2 && a.indexOf(A) < 0 && a.indexOf(B2) < 0 && a.indexOf(C) < 0 && a.indexOf(D) < 0 && a.indexOf(E) < 0);
    async function race(pairT, atomic) {
      const realDoc = realDb.doc.bind(realDb), cid = chunkIdForTile(pairT[0]);
      cloudDb = Object.assign(Object.create(realDb), { doc(p) { const d = realDoc(p); if (p.indexOf("chunks/") < 0) return d; const o = Object.assign({}, d, { acquire: async () => ({ acquired: false }) }); if (!atomic) delete o.updateIn; return o; } });
      await realDb.doc(SP + "chunks/" + cid).set({ tiles: { "0,0": { updatedAt: Date.now(), amountLeft: 1 } } }); /* the chunk already exists (someone touched it earlier) */
      const ms = pairT.map((t) => { const res = game.sendMarch({ infantry: 300 }, t.id, "gather", []); const m = res.march; m.arriveAt = vnow() - 5; m.status = "resolving"; return m; });
      await Promise.all(ms.map((m) => resolveMarchAgainstSharedWorld(m)));
      const d = (await realDb.doc(SP + "chunks/" + cid).get()).data() || { tiles: {} };
      cloudDb = realDb; st.marches = st.marches.filter((m) => ms.indexOf(m) < 0);
      return { first: !!(d.tiles[pairT[0].id] && d.tiles[pairT[0].id].g), second: !!(d.tiles[pairT[1].id] && d.tiles[pairT[1].id].g), earlier: !!d.tiles["0,0"], dbg: { ids: pairT.map((t) => t.id), keys: Object.keys(d.tiles), st: ms.map((m) => m.status + ':' + JSON.stringify(m.result && m.result.loot)), rep: st.battleReports.slice(0, 2).map((x) => x.note || x.kind) } };
    }
    out.raceOld = await race(pairs[0].slice(0, 2), false);
    out.raceAtomic = await race(pairs[1].slice(0, 2), true);
    /* the refill sweep removes only the stale tile (atomic delete), another tile written meanwhile stays */
    const cidS = chunkIdForTile(pairs[1][0]), refS = realDb.doc(SP + "chunks/" + cidS);
    await refS.updateIn([[["tiles", "1,1"], { updatedAt: 1, amountLeft: 5 }]]);
    const before = (await refS.get()).data().tiles; await refS.updateIn([[["tiles", "1,1"], { __delete: true }]]); const after = (await refS.get()).data().tiles;
    out.sweepDelete = { hadIt: !!before["1,1"], goneNow: !after["1,1"], othersKept: Object.keys(after).length === Object.keys(before).length - 1 };
    return out;
  });
  console.log(JSON.stringify(r, null, 1)); console.log("errors", errs.length ? errs.slice(0, 8) : "none");
  const ok = r.full.status === "acting" && r.full.take === r.full.expTake && r.full.durOk && Math.abs(r.full.fullNodeHours - r.full.expectHours) < 0.01 && r.full.lootMatches && r.full.entryOwner && r.full.tileFlag && r.full.parked
    && r.load.take > 0 && r.load.take === r.load.loadOf300 && r.load.t5load === 18800 && r.load.bothInChunk
    && r.ui.flagOnMap && r.ui.recallBtn && r.ui.shipMarkers === 0 && !r.ui.anyNonParked
    && r.taken.side === "foe" && r.taken.quick && !Object.keys(r.taken.loot).length && /Bob/.test(r.taken.note || "") && r.taken.stillBobs
    && r.recall.ok && r.recall.close && r.recall.got > 0 && r.recall.entryEnd && r.recall.entryCap && r.recall.nodeLeftOk && r.recall.flagGone
    && r.recallHome.gone && r.recallHome.gained === r.recall.got && r.recallHome.report && r.recallHome.report.recalled
    && r.natural.gained === r.load.take && r.natural.report === r.load.take
    && r.foreign.resolved && r.foreign.gatherInRecord && r.foreign.longAction && r.foreign.nodeOwner === "B" && r.foreign.nodeName === "Bob" && r.foreign.notDrawn
    && r.adopt.status === "acting" && r.adopt.hasGather && r.adopt.parked
    && r.once.first && r.once.got > 0 && !r.once.second && !r.once.third && r.once.gained === r.once.got && r.once.reports === 1 && r.once.home
    && r.raceAtomic.first && r.raceAtomic.second && r.raceAtomic.earlier && r.sweepDelete.hadIt && r.sweepDelete.goneNow && r.sweepDelete.othersKept && !errs.length;
  console.log("old whole-map write lost a node:", !(r.raceOld.first && r.raceOld.second && r.raceOld.earlier), "(expected true - the bug the atomic write fixes)");
  console.log(ok ? "PASS" : "FAIL"); await b.close(); process.exit(ok ? 0 : 1);
})();
