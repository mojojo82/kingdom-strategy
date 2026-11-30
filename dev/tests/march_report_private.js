/* v1930: battle reports out of the shared march records (Harley 1 Dec 2026). Headless, real game page + an in-page mock database:
   1) another player's phone (A) resolves B's march while B is offline -> the shared record has NO report (repDoc: true) and the report is in
      marchreports/B_1 (owner B); 2) B comes back -> adoptSharedMarchResults fetches it, adds the battle report + wounded once, deletes the doc, and
      the march can't be fought a second time while the fetch runs; 3) an old record that still carries the report is adopted the old way.
   node dev/tests/march_report_private.js */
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
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "mr" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Rep"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const r = await P.evaluate(async () => {
    const out = {}, store = {}, slow = { on: false }, wait = (ms) => new Promise((r) => setTimeout(r, ms)), J = (x) => JSON.parse(JSON.stringify(x));
    const realDb = cloudDb;
    cloudDb = { doc(p) { return { get: async () => { if (slow.on && /marchreports/.test(p)) await wait(1500); return { exists: p in store, data: () => store[p] && J(store[p]) }; }, set: async (d) => { store[p] = J(d); }, update: async (d) => { store[p] = Object.assign(store[p] || {}, J(d)); }, delete: async () => { delete store[p]; }, acquire: async () => ({ acquired: true }) }; }, collection() { const q = { onSnapshot() { return function () {}; }, get: async () => ({ docs: [] }), doc: (id) => cloudDb.doc(id), where: () => q, orderBy: () => q, limit: () => q }; return q; } };
    const SP = serverPrefix(), st = game.state, k = Object.keys(TROOP_DEFS)[0], me = PLAYER_ID;
    /* 1) I (A) resolve B's attack on C's city while B is offline */
    const bs = J(Object.assign({}, st, { map: undefined })); bs.troops[k] = 800; bs.formations = []; store["players/B/save/main"] = bs;
    const cs = J(bs); cs.troops[k] = 100; store["players/C/save/main"] = cs;
    const tl = st.map.find((x) => x.type === "empty" && x.id !== st.homeTileId); occupiedTileIds[tl.id] = "C";
    const T = Date.now(), rec = { ownerId: "B", mid: 1, tileId: tl.id, homeTileId: st.homeTileId, action: "attack", travelSec: 300, arriveAt: T - 120000, actionEnd: T - 115000, returnAt: T + 185000, army: { [k]: 600 }, heroKeys: [], resolved: false };
    worldMarches["B_1"] = J(rec); store[SP + "marches/B_1"] = J(rec);
    lastForeignSweep = 0; foreignSweepBusy = false; foreignResolveSweep(); for (let i = 0; i < 40 && !(store[SP + "marches/B_1"] || {}).resolved; i++) await wait(200);
    const o = store[SP + "marches/B_1"], d = store[SP + "marchreports/B_1"];
    out.step1 = { resolved: !!o.resolved, by: o.resolvedBy === me, recordReport: o.report, repDoc: o.repDoc, docOwner: d && d.ownerId, docHasReport: !!(d && d.report), docWin: d && d.report && d.report.win };
    /* 2) B comes back (pretend this page is B): adopt via the private doc; a slow fetch must not let the march be fought again */
    PLAYER_ID = "B"; const nRep = st.battleReports.length;
    st.marches.push({ id: 1, army: { [k]: 600 }, tileId: tl.id, action: "attack", status: "resolving", heroKeys: [], travelSec: 300, arriveAt: T - 120000, actionEnd: null, returnAt: null, result: null });
    const m = st.marches[st.marches.length - 1]; worldMarches["B_1"] = J(store[SP + "marches/B_1"]);
    slow.on = true; let localFights = 0; const realRes = window.resolveMarchAgainstSharedWorld; window.resolveMarchAgainstSharedWorld = function () { localFights++; return Promise.resolve(); };
    processMarchResolutions(); out.duringFetch = { status: m.status, inFlight: worldTileResolutionInFlight[1] || null };
    processMarchResolutions(); await wait(2200);
    out.step2 = { status: m.status, newReports: st.battleReports.length - nRep, reportWin: st.battleReports[0] && st.battleReports[0].win, sameAsDoc: !!(d && st.battleReports[0] && st.battleReports[0].marchId === d.report.marchId), docDeleted: !(SP + "marchreports/B_1" in store), localFights: localFights, inFlightLeft: worldTileResolutionInFlight[1] || null };
    /* 3) an old-style record (report inside it) still works */
    slow.on = false; const n3 = st.battleReports.length;
    st.marches.push({ id: 2, army: { [k]: 50 }, tileId: tl.id, action: "attack", status: "outbound", heroKeys: [], travelSec: 60, arriveAt: T - 5000, actionEnd: null, returnAt: null, result: null });
    worldMarches["B_2"] = { ownerId: "B", mid: 2, resolved: true, resolvedBy: "Z", army: { [k]: 40 }, result: { loot: {} }, report: { marchId: 2, win: true, woundedSent: {} }, actionEnd: T + 5000, returnAt: T + 65000 };
    adoptSharedMarchResults(); out.step3 = { newReports: st.battleReports.length - n3, status: st.marches[st.marches.length - 1].status };
    window.resolveMarchAgainstSharedWorld = realRes; PLAYER_ID = me; cloudDb = realDb;
    return out;
  });
  console.log(JSON.stringify(r, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none");
  const ok = r.step1.resolved && r.step1.recordReport == null && r.step1.repDoc === true && r.step1.docOwner === "B" && r.step1.docHasReport
    && r.duringFetch.status === "resolving" && r.duringFetch.inFlight === "rep" && (r.step2.status === "acting" || r.step2.status === "returning") /* the tick right after adopting moves it on: its fight ended 115 s ago */ && r.step2.newReports === 1 && r.step2.docDeleted && r.step2.localFights === 0 && !r.step2.inFlightLeft
    && r.step3.newReports === 1 && r.step3.status === "acting" && !errs.length;
  console.log(ok ? "PASS" : "FAIL"); await b.close(); process.exit(ok ? 0 : 1);
})();
