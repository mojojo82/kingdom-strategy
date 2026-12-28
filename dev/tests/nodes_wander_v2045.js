/* v2045: WANDERING NODES (Harley 5 Dec 2026: radius 5, no timer, a node gathered empty moves at its daily refill; "dont do any of it if it causes more cost").
   Headless, real TEST page + the fake Firebase (its read / write counters).
   Checks:
   1) a node only partly gathered refills where it is at the sweep (old behaviour) - reads / writes of that sweep are the baseline;
   2) a node gathered EMPTY: the sweep deletes its entry and writes its note mv[home] = new tile in the SAME single write - reads / writes equal the baseline;
      the new tile is within 5 tiles of home, inside the home's chunk, not on another node; the local map moves the node (same type, the new tile's level /
      amount), the World map draws it there and not at the old tile;
   3) a march sent before the move arrives after it: "the node had moved" report, nothing written to the chunk;
   4) the moved node can be gathered (its entry lives in the same chunk doc); gathered empty again it moves again - still within 5 of HOME;
   5) the chunk dropped from memory and rebuilt keeps the moved layout; a whole-document write (no updateIn) keeps the notes;
   6) many rounds of moving every node in a block of chunks: always within 5 of home + inside the chunk, never two on one tile, node count kept,
      density at chunk edges about the same as in the middle; nodes that never moved stay on their seed tiles.
   node dev/tests/nodes_wander_v2045.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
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
  await P.fill("#ksE", "nw" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Wander"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const r = await P.evaluate(async () => {
    const out = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)), J = (x) => JSON.parse(JSON.stringify(x)), DAY = 86400000;
    const SP = serverPrefix(), st = game.state, M = st.map, db = cloudDb, homeT = mapTileById(M, st.homeTileId), cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    const XY = (id) => id.split(",").map(Number), chunkOf = (id) => chunkIdAt(XY(id)[0], XY(id)[1]);
    st.troops.infantry = 200000; st.formations.forEach((f) => { f.held = {}; });
    setScreen("world"); await wait(1500);
    /* a chunk round my city (so it's listened to) with 3+ free nodes */
    const hc = chunkOf(st.homeTileId).split("_").map(Number), cand = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cid = (hc[0] + dx) + "_" + (hc[1] + dy); const lay = nodeChunkLayout(M.seed, hc[0] + dx, hc[1] + dy, null);
      const ok = Object.keys(lay.spots).filter((id) => { const t = mapTileById(M, id); return t && t.type === "resource" && !baseCenterNear(t.x, t.y); }); if (ok.length >= 4) cand.push([cid, ok]); }
    const [CID, nodes] = cand[0], [A, B, Cn] = nodes.map((id) => mapTileById(M, id)), A0 = A.id, typeA = A.resourceType;
    const ref = db.doc(SP + "chunks/" + CID), now0 = Date.now();
    syncChunkSubs(); for (let i = 0; i < 30 && !(chunkSubs[CID]); i++) await wait(100);
    out.setup = { chunk: CID, A: A0, B: B.id, C: Cn.id, listened: !!chunkSubs[CID], active: deviceIsActive };
    async function arrive(tile, army) { const res = game.sendMarch(army, tile.id, "gather", []); if (!res.ok) return { err: res.reason }; const m = res.march; m.arriveAt = vnow() - 5; m.status = "resolving"; await resolveMarchAgainstSharedWorld(m); return { m }; }
    const stats = () => J(window.__fbStats), delta = (a, b2) => ({ reads: b2.reads - a.reads, writes: b2.writes - a.writes, chunkReads: ((b2.byPath["chunks/*"] || {}).reads || 0) - ((a.byPath["chunks/*"] || {}).reads || 0), chunkWrites: ((b2.byPath["chunks/*"] || {}).writes || 0) - ((a.byPath["chunks/*"] || {}).writes || 0) });
    const doc = async () => (await ref.get()).data() || {};
    async function sweep() { await wait(200); const s0 = stats(); await runWorldFadeSweep(); await wait(600); const s1 = stats(); const dd = (await ref.get()).data() || {}; await heard((d) => nodeMovesSig(d.mv) === nodeMovesSig(dd.mv) && Object.keys(d.tiles || {}).length === Object.keys(dd.tiles || {}).length); await wait(100); return delta(s0, s1); }
    async function heard(fn) { for (let i = 0; i < 100; i++) { const d = chunkSubs[CID] && chunkSubs[CID].data; if (d && fn(d)) return true; await wait(50); } return false; } /* the listener has delivered it (the fake's delivery can lag) */
    async function age(id) { const T = Date.now() - DAY - 3600000; await ref.updateIn([[["tiles", id, "updatedAt"], T], [["tiles", id, "g", "end"], T], [["tiles", id, "g", "t0"], T - 600000]]); await heard((d) => d.tiles && d.tiles[id] && d.tiles[id].updatedAt === T); }
    async function gatherEmptyOrPart(tile, empty) { /* the node had 200 left (someone gathered it before); a march of 300 takes it all, 1 troop leaves some */
      await ref.updateIn([[["tiles", tile.id], { updatedAt: Date.now(), amountLeft: 200 }]]); await heard((d) => d.tiles && d.tiles[tile.id] && d.tiles[tile.id].amountLeft === 200 && !d.tiles[tile.id].g);
      const a = await arrive(tile, { infantry: empty ? 300 : 1 }); st.marches = st.marches.filter((m) => m !== a.m); return a.m.result && a.m.result.gather;
    }
    /* 1) partly gathered B: refills in place */
    const gB = await gatherEmptyOrPart(B, false); await age(B.id);
    const costRefill = await sweep(); const d1 = await doc();
    out.refill = { took: gB && gB.cap, entryGone: !(d1.tiles || {})[B.id], noNote: !d1.mv || !Object.keys(d1.mv).length, stillThere: mapTileById(M, B.id).type === "resource", full: mapTileById(M, B.id).amountLeft === resNodeAmount(B.x, B.y, B.resourceType), cost: costRefill };
    /* 2) A gathered EMPTY: moves */
    const gA = await gatherEmptyOrPart(A, true); await age(A0);
    const costMove = await sweep(); const d2 = await doc(), to = d2.mv && d2.mv[A0];
    await wait(300); const nA = to && mapTileById(M, to);
    out.move = { took: gA && gA.cap, left: gA && gA.a0 - gA.cap, entryGone: !(d2.tiles || {})[A0], note: to || null, dist: to ? cheb(XY(to), XY(A0)) : null, sameChunk: to ? chunkOf(to) === CID : null,
      notOnNode: to ? !nodeChunkLayout(M.seed, +CID.split("_")[0], +CID.split("_")[1], null).spots[to] : null,
      oldEmpty: mapTileById(M, A0).type === "empty", newIsNode: !!nA && nA.type === "resource", sameType: !!nA && nA.resourceType === typeA, newAmount: !!nA && nA.amountLeft === resNodeAmount(nA.x, nA.y, nA.resourceType), cost: costMove };
    /* drawn there on the World map (normal zoom), not at the old tile */
    setMapZoom(1); centerMapOnTile(to); for (let i = 0; i < 30; i++) { renderVisibleTiles(); if (mapTileEls[to]) break; await wait(100); }
    out.drawn = { atNew: !!(mapTileEls[to] && /res|resource/.test(mapTileEls[to].className + mapTileEls[to].innerHTML)), atOld: !!mapTileEls[A0] && /res|resource/.test(mapTileEls[A0].className + mapTileEls[A0].innerHTML), cls: mapTileEls[to] ? mapTileEls[to].className : null,
      dbg: { n: Object.keys(mapTileEls).filter((k) => /resource/.test(mapTileEls[k].className)).length, lod: mapLod(), zoom: mapZoom, scr: document.body.dataset.screen, vpVis: !!document.getElementById("mapviewport").offsetParent, near: Object.keys(mapTileEls).map((k) => cheb(XY(k), XY(to))).sort((a, b2) => a - b2).slice(0, 3), type: mapTileById(M, to).type, inDom: !!document.querySelector('[title="' + to + '"]'), hidden: mapResHidden(), hideRes: mapHideResources, base: baseCenterNear(XY(to)[0], XY(to)[1]) } };
    /* 3) a march sent to Cn before Cn moves, arriving after: Cn emptied + aged + swept while the march is on its way; this phone has NOT heard (listener paused) */
    const gC = await gatherEmptyOrPart(Cn, true); await age(Cn.id);
    const res3 = game.sendMarch({ infantry: 300 }, Cn.id, "gather", []), m3 = res3.march; m3.arriveAt = vnow() + 3600000; /* (on its way - the game loop mustn't resolve it yet) */
    const subData = chunkSubs[CID]; const unsub = subData.unsub; subData.unsub = null; unsub && unsub(); /* stop listening: the local map still has Cn where it was */
    await runWorldFadeSweep.call(null); /* (the sweep reads its data from the listened chunk's last data, which still has Cn's aged entry) */
    await wait(600); const d3 = await doc(); const cTo = d3.mv && d3.mv[Cn.id];
    const localStill = mapTileById(M, Cn.id).type === "resource";
    m3.arriveAt = vnow() - 5; m3.status = "resolving"; const s3 = stats(); await resolveMarchAgainstSharedWorld(m3); const d3b = await doc();
    out.lateMarch = { cMoved: !!cTo, localStillHadIt: localStill, nowEmpty: mapTileById(M, Cn.id).type === "empty", note: (st.battleReports[0] || {}).note || null, quick: m3.actionEnd - m3.arriveAt <= 2000, noEntryWritten: !(d3b.tiles || {})[Cn.id], writes: delta(s3, stats()).chunkWrites };
    st.marches = st.marches.filter((m) => m !== m3); delete chunkSubs[CID]; syncChunkSubs(); for (let i = 0; i < 30 && !(chunkSubs[CID] && chunkSubs[CID].data); i++) await wait(100);
    /* 4) gather the moved node empty again -> it moves again, still within 5 of HOME */
    const gA2 = await gatherEmptyOrPart(nA, true); const entA2 = ((await doc()).tiles || {})[to]; await age(to);
    const pre4 = await doc(), held4 = J(chunkSubs[CID] && chunkSubs[CID].data || null), sim4 = nodeWanderMoves(CID, pre4, Object.keys(pre4.tiles || {}).filter((id) => (pre4.tiles[id].updatedAt || 0) < Date.now() - DAY), Date.now());
    await sweep(); const d4 = await doc(), to2 = d4.mv && d4.mv[A0];
    out.dbg4 = { preEntry: (pre4.tiles || {})[to] || null, heldEntry: held4 && held4.tiles && held4.tiles[to] || null, heldMv: held4 && held4.mv, sim: sim4, after: (d4.tiles || {})[to] || null, mvAfter: d4.mv, active: deviceIsActive, occ: isTileOccupied(to) };
    out.again = { gathered: !!gA2 && gA2.a0 - gA2.cap === 0, entryInChunk: !!(entA2 && entA2.g), moved: !!to2 && to2 !== to, distHome: to2 ? cheb(XY(to2), XY(A0)) : null, sameChunk: to2 ? chunkOf(to2) === CID : null, nodeThere: !!to2 && mapTileById(M, to2).type === "resource", oldGone: mapTileById(M, to).type !== "resource" || to2 === to };
    /* 5) dropped from memory + rebuilt: keeps the layout. Whole-document write (no updateIn) keeps the notes */
    delete M.chunks[CID]; M.count--; M._lc = null; const reb = mapTileById(M, to2);
    const noUp = Object.assign(Object.create(ref), { updateIn: undefined }); /* the sweep's fallback for databases without updateIn */
    await ref.updateIn([[["tiles", "1,1"], { updatedAt: 1, amountLeft: 5 }]]);
    const realDoc = cloudDb.doc.bind(cloudDb); cloudDb = Object.assign(Object.create(db), { doc(p) { const d = realDoc(p); if (p.indexOf("chunks/") < 0) return d; const o = Object.create(d); o.updateIn = undefined; return o; } });
    chunkSubs[CID].data = await doc(); await runWorldFadeSweep(); await wait(500); cloudDb = db; const d5 = await doc();
    out.rebuild = { nodeStill: !!reb && reb.type === "resource", homeEmpty: mapTileById(M, A0).type === "empty", wholeDocKeptNotes: !!(d5.mv && d5.mv[A0] === to2 && d5.mv[Cn.id] === cTo), staleGone: !(d5.tiles || {})["1,1"] };
    /* 6) many rounds of moving every node in a 6x6 block of chunks (pure layout + pick, as the sweep does) */
    const S = MAP_CHUNK, blk = [], seed = M.seed; for (let cy = 20; cy < 26; cy++) for (let cx = 20; cx < 26; cx++) blk.push([cx, cy]);
    let bad = { far: 0, outside: 0, twice: 0 }, count0 = 0, count1 = 0, edge = 0, mid = 0, edgeArea = 0, midArea = 0, stayed = 0, stayedOk = 0;
    for (const [cx, cy] of blk) {
      let mv = {}; const lay0 = nodeChunkLayout(seed, cx, cy, null); count0 += Object.keys(lay0.spots).length;
      const keep = Object.keys(lay0.homes).filter((h, i) => i % 5 === 0); /* every 5th node never moves */
      for (let round = 0; round < 40; round++) {
        const lay = nodeChunkLayout(seed, cx, cy, mv), tiles = {}, gone = [];
        Object.keys(lay.spots).forEach((sp) => { if (keep.indexOf(lay.spots[sp]) >= 0) return; tiles[sp] = { updatedAt: 1, amountLeft: 0 }; gone.push(sp); });
        nodeWanderMoves(cx + "_" + cy, { tiles: tiles, mv: mv }, gone, Date.UTC(2027, 0, 1) + round * DAY).forEach((p) => { if (p[1] === null) delete mv[p[0]]; else mv[p[0]] = p[1]; });
      }
      const lay = nodeChunkLayout(seed, cx, cy, mv), seen = {}; count1 += Object.keys(lay.spots).length;
      Object.keys(lay.homes).forEach((h) => { const s2 = lay.homes[h], a = XY(h), q = XY(s2); if (cheb(a, q) > NODE_WANDER_R) bad.far++; if (Math.floor(q[0] / S) !== cx || Math.floor(q[1] / S) !== cy) bad.outside++; if (seen[s2]) bad.twice++; seen[s2] = 1;
        if (keep.indexOf(h) >= 0) { stayed++; if (s2 === h) stayedOk++; } });
      Object.keys(lay.spots).forEach((s2) => { const q = XY(s2), lx = q[0] - cx * S, ly = q[1] - cy * S, e = lx < 3 || ly < 3 || lx > S - 4 || ly > S - 4; if (e) edge++; else mid++; });
    }
    edgeArea = S * S - (S - 6) * (S - 6); midArea = (S - 6) * (S - 6);
    out.spread = { chunks: blk.length, nodesBefore: count0, nodesAfter: count1, bad: bad, edgeDensity: +(edge / (edgeArea * blk.length)).toFixed(4), midDensity: +(mid / (midArea * blk.length)).toFixed(4), seedShare: 0.0631, neverMovedStayed: stayedOk + "/" + stayed };
    return out;
  });
  console.log(JSON.stringify(r, null, 1)); console.log("errors", errs.length ? errs.slice(0, 8) : "none");
  const sp = r.spread, ratio = sp.edgeDensity / sp.midDensity;
  const ok = r.setup.listened && r.refill.entryGone && r.refill.noNote && r.refill.stillThere && r.refill.full
    && r.move.left === 0 && r.move.entryGone && r.move.note && r.move.dist <= 5 && r.move.sameChunk && r.move.notOnNode && r.move.oldEmpty && r.move.newIsNode && r.move.sameType && r.move.newAmount
    && r.move.cost.chunkReads === r.refill.cost.chunkReads && r.move.cost.chunkWrites === r.refill.cost.chunkWrites && r.move.cost.reads === r.refill.cost.reads && r.move.cost.writes === r.refill.cost.writes
    && r.drawn.atNew && !r.drawn.atOld
    && r.lateMarch.cMoved && r.lateMarch.localStillHadIt && r.lateMarch.nowEmpty && /moved/.test(r.lateMarch.note || "") && r.lateMarch.quick && r.lateMarch.noEntryWritten && r.lateMarch.writes === 0
    && r.again.gathered && r.again.entryInChunk && r.again.moved && r.again.distHome <= 5 && r.again.sameChunk && r.again.nodeThere && r.again.oldGone
    && r.rebuild.nodeStill && r.rebuild.homeEmpty && r.rebuild.wholeDocKeptNotes && r.rebuild.staleGone
    && sp.nodesAfter === sp.nodesBefore && !sp.bad.far && !sp.bad.outside && !sp.bad.twice && ratio > 0.8 && ratio < 1.25 && sp.neverMovedStayed.split("/")[0] === sp.neverMovedStayed.split("/")[1] && !errs.length;
  console.log("edge / middle density", ratio.toFixed(3)); console.log(ok ? "PASS" : "FAIL"); await b.close(); process.exit(ok ? 0 : 1);
})();
