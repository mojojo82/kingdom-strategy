/* v1995: the daily gems shown on the tap when the server says no or its answer is lost. Headless 430x932, NOT a phone.
   1. a task the saved game doesn't have done: shown at once, then the save is pushed and it's tried twice more, then the gems go back off the top bar
      with a note - the wallet is unchanged.
   2. a lost answer (the server paid, the answer never came): the wallet's own daily record settles it (or the resend 15 s later) -> paid ONCE, the top
      bar never counts it twice.
   3. the login gift's answer lost: sent once more -> paid once, the note still says collected (not "already collected").
   node dev/tests/daily_gems_fail_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = []; let loseNext = null, blockTickets = false, nCalls = {};
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") { const o = JSON.parse(v); if (blockTickets && /\/save\/main$/.test(k) && o.daily && o.daily.p) delete o.daily.p.tickets; store[k] = o; } else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { nCalls[fn] = (nCalls[fn] || 0) + 1; await sleep(300); const r = await call(fn, d, a); if (loseNext === fn) { loseNext = null; return JSON.stringify({ error: { code: "unavailable", message: "network error (answer lost)" } }); } return r; });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "dfail" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  const uid = await P.evaluate(() => PLAYER_ID), wk = R + "players/" + uid + "/wallet/main", notify = async () => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); };
  store[wk] = Object.assign({}, store[wk] || {}, { gems: 1000 }); await notify();
  const wGems = () => (store[wk] || {}).gems || 0;
  await P.evaluate(() => evWinOpen("daily")); await sleep(1500);
  /* 1. refused: the saved game never has the tickets task */
  blockTickets = true;
  await P.evaluate(async () => { const D = game.dailySync(); D.p.tickets = 15; persist(); evWinRender(true); });
  const w0 = wGems();
  const s1 = await P.evaluate(async () => { const g0 = gemsShown(); document.querySelector('#evWin [data-evdt="tickets"]').click(); await new Promise((r) => setTimeout(r, 200)); const mid = gemsShown() - g0;
    const t0 = Date.now(); while (Date.now() - t0 < 20000 && dailyPendGems() > 0) { if (window.__fbNotify) window.__fbNotify(); await new Promise((r) => setTimeout(r, 200)); }
    return { mid, end: gemsShown() - g0, note: EVW.note, sx: game.dailySync().sx || [] }; });
  ok(s1.mid === 40, "refused task: +40 shown at once (" + s1.mid + ")");
  ok(s1.end === 0 && s1.sx.indexOf("tickets") >= 0 && /didn't pay/.test(s1.note) && wGems() === w0, "refused after 2 more tries: gems back off the top bar (" + s1.end + "), note \"" + String(s1.note).replace(/<[^>]+>/g, "") + "\", wallet unchanged");
  blockTickets = false;
  /* 2. lost answer -> tried again 15 s later, paid once */
  const w1 = wGems(); loseNext = "claimDaily"; nCalls = {};
  const s2 = await P.evaluate(async () => { const g0 = gemsShown(); document.querySelector('#evWin [data-evdt="login"]').click(); let max = 0;
    const t0 = Date.now(); while (Date.now() - t0 < 22000) { max = Math.max(max, gemsShown() - g0); if (window.__fbNotify) window.__fbNotify(); if (Date.now() - t0 > 2000 && dailyPendGems() === 0) break; await new Promise((r) => setTimeout(r, 150)); }
    return { max, end: gemsShown() - g0, ms: Date.now() - t0 }; });
  await notify();
  ok(wGems() - w1 === 40 && s2.max === 40 && s2.end === 40, "lost answer: settled after " + Math.round(s2.ms / 1000) + " s (the wallet's own record says paid, or the 15 s resend), paid once (wallet +" + (wGems() - w1) + "), top bar never above +40 (" + s2.max + "), calls " + JSON.stringify(nCalls));
  /* 3. login gift: the answer is lost -> sent once more, paid once */
  const w2 = wGems(); loseNext = "claimGemAct";
  const s3 = await P.evaluate(async () => { const g0 = gemsShown(); document.querySelector('#evWin [data-galogin]').click(); const mid = gemsShown() - g0;
    await new Promise((r) => setTimeout(r, 3500)); return { mid, end: gemsShown() - g0, note: EVW.note, done: !document.querySelector('#evWin [data-galogin]') }; });
  ok(s3.mid === 300 && s3.end === 300 && wGems() - w2 === 300 && /collected/.test(s3.note) && !/Already/.test(s3.note) && s3.done, "login gift, answer lost: resent, paid once (+" + (wGems() - w2) + "), note \"" + s3.note + "\"");
  ok(!errs.length, "no page errors " + JSON.stringify(errs.slice(0, 3)));
  console.log(fails ? fails + " FAILED" : "all daily failure-path checks passed"); await b.close(); process.exit(fails ? 1 : 0);
})();
