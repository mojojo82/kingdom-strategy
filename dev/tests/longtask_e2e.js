/* v1997 (Harley 3 Dec: "its like something is blocking my clicks temporarily then works, then doesnt work, repeat cycle"): records every main-thread
   freeze over 50 ms (PerformanceObserver longtask) for SECS seconds with the Alliance tech window open, signed in, in an alliance, plus the cost of the
   top bar's gem count and of render(). GAME= runs an older copy. Headless 430x932, NOT a phone.  node dev/tests/longtask_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), SECS = +process.env.SECS || 30;
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const Ref = require(path.join(ROOT, "functions/referee.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(200); return call(fn, d, a); });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "lt" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  out.build = await P.evaluate(() => KS_BUILD);
  const kit = JSON.parse(JSON.stringify(Ref.botSave(R, 3, { seed: "ltk" }))); /* a bigger account */
  await P.evaluate((s) => { const st = game.state; Object.keys(s.heroes).forEach((k) => { st.heroes[k] = Object.assign(st.heroes[k] || {}, s.heroes[k], { owned: true }); }); Object.keys(s.buildings || {}).forEach((k) => { if (st.buildings[k]) st.buildings[k].level = s.buildings[k].level; }); persist(); }, kit);
  await P.evaluate(() => createAlliance("Wolves", "WLF")); for (let i = 0; i < 30 && !(await P.evaluate(() => !!(ALLY.my && ALLY.my.aid))); i++) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); }
  /* Harley: More > Alliance, then the panel's "Alliance Tech" button */
  await P.evaluate(() => { setScreen("more", "alliance"); }); await sleep(1500);
  out.how = await P.evaluate(() => { const b = [...document.querySelectorAll("#alliancePanel button")].find((x) => /Alliance Tech/.test(x.textContent)); if (b) { b.click(); return "panel button"; } atOpen("g"); return "atOpen (no button)"; });
  await sleep(1000);
  await P.evaluate(() => { window.__mut = 0; window.__alRen = 0; new MutationObserver(() => { window.__mut++; }).observe(document.getElementById("atWin"), { childList: true, subtree: true });
    const ap = document.getElementById("alliancePanel"); if (ap) new MutationObserver(() => { window.__alRen++; }).observe(ap, { childList: true }); });
  out.cost = await P.evaluate(() => { const t = (f, n) => { const t0 = performance.now(); for (let i = 0; i < n; i++) f(); return +((performance.now() - t0) / n).toFixed(2); };
    return { gemsShownMs: typeof gemsShown === "function" ? t(gemsShown, 50) : null, renderMs: t(render, 10), dailyChestsMs: t(() => game.dailyChests(), 50), evSyncMs: t(() => game.evSync(), 50) }; });
  await P.evaluate(() => { window.__lt = []; try { new PerformanceObserver((l) => { l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)])); }).observe({ type: "longtask", buffered: false }); } catch (e) { window.__lt = null; } });
  /* a click every 250 ms on the Battle tab: how long until the click handler runs */
  const lag = []; const t0 = Date.now();
  while (Date.now() - t0 < SECS * 1000) { lag.push(await P.evaluate(() => new Promise((res) => { const s = performance.now(); setTimeout(() => res(Math.round(performance.now() - s)), 0); }))); await sleep(250); }
  out.longtasks = await P.evaluate(() => window.__lt); out.atWinChanges = await P.evaluate(() => window.__mut); out.alliancePanelRedraws = await P.evaluate(() => window.__alRen);
  out.cost2 = await P.evaluate(() => { const t = (f, n) => { const t0 = performance.now(); for (let i = 0; i < n; i++) f(); return +((performance.now() - t0) / n).toFixed(2); }; return { renderAlliancePanel: t(renderAlliancePanel, 5), myPower: t(myPower, 5) }; }); out.freezesOver100 = (out.longtasks || []).filter((x) => x[1] > 100).length;
  out.timerLag = { max: Math.max.apply(null, lag), over100: lag.filter((x) => x > 100).length, n: lag.length };
  out.errors = errs.slice(0, 5); console.log(JSON.stringify(out, null, 1)); await b.close();
})();
