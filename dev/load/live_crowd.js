/* v1923-era (Harley 30 Nov; 1 Dec: 3,000 bases / 900 ships round his base): LIVE load crowd on the TEST database (Atlantis TEST), so a real phone gets real data under load:
   "a performance test under load for what a single player may experience on their device with other players doing whatever they're doing around the map".
   Run in an admin-signed-in TEST game tab (Claude runs it in the built-in browser on Harley's PC). Paste this file's text, then:
     await LC.setup(1000)   - writes 1000 labelled bot bases (cities docs, owner bot_load_N, loadBot:true) on land, then rebuilds the patch lists
     LC.run(300)            - keeps 300 bot marches out: each one is a real march record (same fields as syncMyMarchRecords) - created, updated
                              on arrival with a battle report, deleted when home; 90% of trips go to something within 60 tiles of home, 10% anywhere
     LC.status()            - counts + writes so far
     await LC.stop()        - stops the driver and deletes every bot_load march
     await LC.teardown()    - stop + delete every bot_load base + rebuild the patch lists
   Records are created already resolved (the update on arrival still happens) so no player's phone tries to resolve a bot march if this tab lags. */
window.LC = (function () {
  var P = "bot_load_", bases = [], trips = {}, timer = null, writes = 0, seq = 0, want = 0, startedAt = 0, errs = 0, focus = null, homes = null; /* focus {x,y,r}: busy-area mode - every ship starts from a bot base within r tiles of x,y and goes to something within 60 tiles of it */
  var col = function (c) { return cloudDb.collection(serverPrefix() + c); };
  function sampleReport() { var r = (game.state.battleReports || [])[0]; return r ? JSON.parse(JSON.stringify(r)) : { result: "win", enemyName: "Load Bot", lost: { infantry: 120 }, killed: { infantry: 340 }, loot: { gold: 1200, wood: 800 } }; }
  async function commit(ops) { /* the game's cloudDb wrapper has no batch(): plain writes, 40 at a time */
    for (var i = 0; i < ops.length; i += 40) await Promise.all(ops.slice(i, i + 40).map(function (o) { var pr = o[1] === null ? o[0].delete() : o[2] ? o[0].update(o[1]) : o[0].set(o[1]); return Promise.resolve(pr).then(function () { writes++; }, function (e) { errs++; console.warn("[LC] write failed", e && e.code, e && e.message); }); })); }
  async function setup(N) {
    var all = await col("cities").get(), taken = {}, base0 = 0; all.docs.forEach(function (d) { var o = String(d.data().owner); taken[docIdToTileId(d.id)] = o; if (o.indexOf(P) === 0) base0 = Math.max(base0, +o.slice(P.length) + 1); }); /* adding more later continues the numbering */
    var n = mapSizeTiles(), R2 = BASE_FP_R * 2, picks = [], tries = 0, land = 0; for (var i = 0; i < terrainArr.length; i += 101) if (terrainArr[i]) land++;
    var onLand = land * 101 > N * 60, near = function (x, y) { for (var dx = -R2; dx <= R2; dx++) for (var dy = -R2; dy <= R2; dy++) if (taken[(x + dx) + "," + (y + dy)]) return true; return false; };
    while (picks.length < N && tries++ < N * 80) {
      var x = BASE_FP_R + Math.floor(Math.random() * (n - 2 * BASE_FP_R)), y = BASE_FP_R + Math.floor(Math.random() * (n - 2 * BASE_FP_R)), id = x + "," + y;
      if (onLand && !terrainArr[y * terrainN + x]) continue; var t = mapTileAt(game.state.map, x, y); if (!t || t.type !== "empty" || near(x, y)) continue;
      var bad = false; for (var rx = -BASE_FP_R; rx <= BASE_FP_R && !bad; rx++) for (var ry = -BASE_FP_R; ry <= BASE_FP_R; ry++) { var rt = mapTileAt(game.state.map, x + rx, y + ry); if (rt && rt.type === "resource") { bad = true; break; } } if (bad) continue;
      var owner = P + (base0 + picks.length); taken[id] = owner; picks.push({ id: id, x: x, y: y, owner: owner });
    }
    var sk = Object.keys(CITY_SKINS), now = Date.now();
    await commit(picks.map(function (p, i) { return [col("cities").doc(tileIdToDocId(p.id)), { owner: p.owner, claimedAt: now - Math.floor(Math.random() * 864e5), sk: sk[i % sk.length], bn: "Load Bot " + (base0 + i), loadBot: true }]; }));
    var r = await KS_BACKEND.call("adminRebuildPatches", {}); await loadBases(); console.log("[LC] bases", picks.length, "patches", JSON.stringify(r)); return { bases: picks.length, onLand: onLand, patches: r };
  }
  async function loadBases() { var all = await col("cities").get(); bases = all.docs.filter(function (d) { return String(d.data().owner).indexOf(P) === 0; }).map(function (d) { var id = docIdToTileId(d.id), xy = tileXY(id); return { id: id, x: xy[0], y: xy[1], owner: d.data().owner }; }); return bases.length; }
  function pickTarget(w) {
    var nearOnly = focus || Math.random() < 0.9;
    for (var k = 0; k < 40; k++) {
      if (Math.random() < 0.35) { var c = bases[Math.floor(Math.random() * bases.length)]; if (c !== w && (!nearOnly || (Math.abs(c.x - w.x) <= 60 && Math.abs(c.y - w.y) <= 60))) return { id: c.id, action: "attack", owner: c.owner }; continue; }
      var R = nearOnly ? 60 : mapSizeTiles(), t = mapTileAt(game.state.map, w.x + Math.round((Math.random() * 2 - 1) * R), w.y + Math.round((Math.random() * 2 - 1) * R));
      if (t && t.type === "resource") return { id: t.id, action: "gather", owner: null };
      if (t && t.type === "npc") return { id: t.id, action: "attack", owner: null };
    }
    return null;
  }
  var skins = function () { return MARCH_SKINS.filter(function (k) { return !k.hidden; }).map(function (k) { return k.id; }); };
  function newTrip(now, fresh) {
    var from = homes || bases, w = from[Math.floor(Math.random() * from.length)], tg = pickTarget(w); if (!tg) return null;
    var travel = 60 + Math.floor(Math.random() * 540), start = fresh ? now - Math.floor(Math.random() * (2 * travel) * 1000) : now, arrive = start + travel * 1000, end = arrive + 5000, ret = end + travel * 1000;
    var key = w.owner + "_lm" + (++seq) + "_" + now.toString(36), S = skins();
    var data = { skin: S[seq % S.length] || "voidspire", ownerId: w.owner, ownerName: "Load Bot " + w.owner.slice(P.length), mid: "lm" + seq, tileId: tg.id, homeTileId: w.id, patches: marchPatchList(w.id, tg.id), targetOwner: tg.owner, aid: null,
      action: tg.action, travelSec: travel, arriveAt: arrive, actionEnd: end, returnAt: ret, army: { infantry: 4000 + Math.floor(Math.random() * 20000), ranged: Math.floor(Math.random() * 9000), cavalry: Math.floor(Math.random() * 6000) },
      heroKeys: ["gareth", "lyra", "sera"].slice(0, 1 + Math.floor(Math.random() * 3)), resolved: true, result: { loot: {} }, report: null, updatedAt: now, loadBot: true };
    trips[key] = { arrive: arrive, ret: ret, arrived: now >= arrive }; return [col("marches").doc(key), data];
  }
  async function tick() {
    var now = Date.now(), ops = [];
    Object.keys(trips).forEach(function (k) { var t = trips[k]; if (now >= t.ret) { ops.push([col("marches").doc(k), null]); delete trips[k]; } else if (!t.arrived && now >= t.arrive) { t.arrived = true; ops.push([col("marches").doc(k), { report: sampleReport(), result: { loot: { gold: 800 + Math.floor(Math.random() * 3000) } }, updatedAt: now }, true]); } });
    var fresh = !startedAt || Object.keys(trips).length === 0; if (!startedAt) startedAt = now;
    for (var g = 0; Object.keys(trips).length < want && g < want * 3; g++) { var o = newTrip(now, fresh); if (o) ops.push(o); }
    if (ops.length) try { await commit(ops); } catch (e) { errs++; console.warn("[LC] write failed", e && e.code, e && e.message); }
  }
  async function run(M, f) { if (!bases.length) await loadBases(); want = M; focus = f || null; homes = focus ? bases.filter(function (b) { return Math.max(Math.abs(b.x - focus.x), Math.abs(b.y - focus.y)) <= focus.r; }) : null; if (homes && !homes.length) homes = null; if (!timer) { await tick(); timer = setInterval(tick, 2000); } return status(); }
  function status() { return { bases: bases.length, homes: homes ? homes.length : bases.length, focus: focus, out: Object.keys(trips).length, want: want, writes: writes, errs: errs, minutes: startedAt ? +((Date.now() - startedAt) / 60000).toFixed(1) : 0 }; }
  async function stop() { clearInterval(timer); timer = null; want = 0; startedAt = 0; var all = await col("marches").where("loadBot", "==", true).get(); await commit(all.docs.map(function (d) { return [col("marches").doc(d.id), null]; })); trips = {}; return { marchesRemoved: all.docs.length }; }
  async function teardown() { var a = await stop(); var all = await col("cities").get(), mine = all.docs.filter(function (d) { return String(d.data().owner).indexOf(P) === 0; }); await commit(mine.map(function (d) { return [col("cities").doc(d.id), null]; })); var r = await KS_BACKEND.call("adminRebuildPatches", {}); bases = []; return { marchesRemoved: a.marchesRemoved, basesRemoved: mine.length, patches: r }; }
  return { setup: setup, run: run, status: status, stop: stop, teardown: teardown, loadBases: loadBases };
})();
