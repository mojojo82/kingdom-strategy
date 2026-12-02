/* v2003 (Harley's Edge trace, 3 Dec: the 9.6 s Alliance freezes were Dashlane's kwift.CHROME.js splitting a huge text into words - regexes \s+,
   non-letters, ([a-z])([A-Z]), ([A-Z])([A-Z][a-z]) - triggered by input boxes it counts as on screen). Dashlane can't run headless, so this copies that
   work: the page's text, split the same way, timed. Also: how many input boxes count as on screen while Alliance Tech is open (Dashlane checks
   position, not what's on top). GAME=path runs an older copy (before). Headless 430x932, NOT a phone, NOT Dashlane.  node dev/tests/page_text_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), ctx = await b.newContext({ viewport: { width: 430, height: 932 } }), errs = [];
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(150); return call(fn, d, a); });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ptext" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  await P.evaluate(() => createAlliance("Wolves", "W" + Math.floor(Math.random() * 90 + 10))); for (let i = 0; i < 30 && !(await P.evaluate(() => !!(ALLY.my && ALLY.my.aid))); i++) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); }
  await P.click("#mapAllyBtn"); await P.waitForTimeout(1200);
  const measure = () => P.evaluate(() => {
    const words = (t) => { const out = []; t.split(/\s+/).forEach((w) => { w = w.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z])([A-Z][a-z])/g, "$1 $2"); w.split(/[^a-zA-Z0-9]+/).forEach((x) => { if (x) out.push(x.toLowerCase()); }); }); return out.length; };
    const t0 = performance.now(), bt = document.body.textContent, n = words(bt), ms = performance.now() - t0;
    const onScreen = [...document.querySelectorAll("input, select, textarea")].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length;
    return { build: KS_BUILD, pageTextMB: +(document.documentElement.textContent.length / 1e6).toFixed(2), bodyTextMB: +(bt.length / 1e6).toFixed(2), words: n, splitMs: Math.round(ms), inputBoxesOnScreen: onScreen, scriptsLeft: document.querySelectorAll("script:not([src])").length };
  });
  const out = { alliancePage: await measure() };
  await P.evaluate(() => { const x = [...document.querySelectorAll("#alliancePanel button")].find((x) => /Tech/.test(x.textContent) && x.offsetParent); x.setAttribute("data-c", "tech"); });
  await P.click('[data-c="tech"]'); await P.waitForTimeout(1000);
  out.allianceTech = await measure();
  await P.evaluate(() => atClose()); await P.waitForTimeout(500);
  out.afterClosingTech = await P.evaluate(() => ({ panelShown: !!document.getElementById("alliancePanel").offsetParent, tech: !![...document.querySelectorAll("#alliancePanel button")].find((x) => /Tech/.test(x.textContent) && x.offsetParent) }));
  out.music = await P.evaluate(() => (typeof MUSIC_DATA_B64 === "string" ? MUSIC_DATA_B64.length : -1));
  out.errors = errs.slice(0, 4); console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
