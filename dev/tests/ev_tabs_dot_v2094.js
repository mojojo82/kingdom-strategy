/* v2094 (Harley 27 Dec): Events window - (1) the tab bar jumped back to the selected tab while he scrolled it, (2) a red dot on Featured Hero with nothing
   to claim in sight (a finished Weekly Checklist task, on the other sub-tab). Headless (NOT a phone), 430x932. node dev/tests/ev_tabs_dot_v2094.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ev" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "EvTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); evWinOpen("fhw"); });
  await P.waitForTimeout(800);
  // 1) scroll the tab bar to the far left, then make the window redraw (a Conquest kill counts for Hero Week)
  const scroll = await P.evaluate(async () => {
    const t = () => document.querySelector("#evWin .evw-tabs"); const start = t().scrollLeft; t().scrollLeft = 0; const set = t().scrollLeft;
    const el0 = t(); game.evAct("kill"); game.evAct("arena"); evWinRender(false); window.__same = el0 === t(); await new Promise((r) => setTimeout(r, 1300));
    return { start: Math.round(start), set: Math.round(set), afterRedraw: Math.round(t().scrollLeft), max: t().scrollWidth - t().clientWidth, sameBar: window.__same };
  });
  // 2) finish one Weekly Checklist task: is there a dot anyone can see on the Earn Medals page?
  const dot = await P.evaluate(async () => {
    const E = game.evSync(), c = (LIVEOPS.fhw.check || [])[0]; if (!c) return "no checklist"; E.ck[c.id] = c.need; EVW.sub = "earn"; evWinRender(true);
    const q = (s) => !!document.querySelector(s);
    return { task: c.id, ready: game.evReady().fhw, tabDot: q('#evWin .evw-tab[data-evt="fhw"] .dot'), subDot: q('#evWin .evw-sub [data-evsub="check"] .dot'), subOn: (document.querySelector("#evWin .evw-sub .on") || {}).textContent };
  });
  await P.evaluate(() => document.querySelector("#evWin .evw-sub").scrollIntoView({ block: "center" })); await P.screenshot({ path: "/tmp/ev_subdot.png" });
  // 3) switching tabs still brings the new one into view
  const sw = await P.evaluate(async () => { const t = document.querySelector("#evWin .evw-tabs"); t.scrollLeft = 0; const last = [...t.querySelectorAll(".evw-tab")].pop(); last.click(); await new Promise((r) => setTimeout(r, 300));
    const t2 = document.querySelector("#evWin .evw-tabs"), on = t2.querySelector(".evw-tab.on"), r1 = on.getBoundingClientRect(), r2 = t2.getBoundingClientRect(); return { tab: on.dataset.evt, inView: r1.left >= r2.left - 1 && r1.right <= r2.right + 1 }; });
  console.log(JSON.stringify({ build: await P.evaluate(() => KS_BUILD), scroll, dot, sw }, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
