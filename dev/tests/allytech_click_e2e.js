/* v1997 repro (Harley 3 Dec: the Alliance tech window "is unresponsive or stuck" - "all the tabs"). Real mouse clicks (Playwright reports anything
   covering the buttons), at a phone size and a PC size. Headless, NOT a phone.  node dev/tests/allytech_click_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), out = {};
  for (const vp of [{ width: 430, height: 932, n: "phone" }, { width: 1366, height: 900, n: "pc" }]) {
    const errs = [], ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height } });
    await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
    await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(300); return call(fn, d, a); });
    await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
    await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
    await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
    await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
    await P.fill("#ksE", "atc" + vp.n + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
    await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
    await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
    await P.evaluate(() => createAlliance("Wolves", "W" + Math.floor(Math.random() * 90 + 10))); for (let i = 0; i < 30 && !(await P.evaluate(() => !!(ALLY.my && ALLY.my.aid))); i++) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); }
    /* open it the way a player does: the Alliance panel's tech button */
    const how = await P.evaluate(() => { const btn = [...document.querySelectorAll("button, [data-al]")].find((x) => /Alliance Tech|Tech/.test(x.textContent || "") && x.offsetParent); if (btn) { btn.click(); return "button: " + btn.textContent.trim().slice(0, 30); } atOpen("b"); return "atOpen"; });
    await P.waitForTimeout(800); await P.evaluate(() => { if (!document.getElementById("atWin") || document.getElementById("atWin").style.display !== "flex") atOpen("b"); }); await P.waitForTimeout(600);
    await P.screenshot({ path: path.join(OUT, vp.n + "_0_open.png") });
    const r = { how, tabs: [] };
    for (const t of ["g", "e", "s", "b"]) {
      const sel = '#atWin [data-at="tab"][data-t="' + t + '"]';
      const top = await P.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return "no button"; const bb = e.getBoundingClientRect(), el = document.elementFromPoint(bb.left + bb.width / 2, bb.top + bb.height / 2); return el ? (el.id || el.className || el.tagName) + (e.contains(el) ? " (the tab)" : " (COVERS IT)") : "nothing"; }, sel);
      let clicked = "ok"; try { await P.click(sel, { timeout: 2500 }); } catch (e) { clicked = String(e.message).split("\n").slice(0, 6).join(" | ").slice(0, 400); }
      await P.waitForTimeout(400); r.tabs.push({ t, top, clicked, tabNow: await P.evaluate(() => ATW.tab) });
    }
    try { await P.click('#atWin [data-at="don"]', { timeout: 2500 }); r.donate = "ok"; } catch (e) { r.donate = String(e.message).split("\n").slice(0, 6).join(" | ").slice(0, 400); }
    await P.waitForTimeout(1500); r.after = await P.evaluate(() => ({ coins: atCoins(), note: ATW.note })); await P.screenshot({ path: path.join(OUT, vp.n + "_1_after.png") });
    if (vp.n === "phone") { await P.evaluate(() => { ATW.tab = "e"; atRender(); }); await P.waitForTimeout(300); await P.screenshot({ path: path.join(OUT, "phone_econ.png") });
      await P.evaluate(() => { ATW.tab = "s"; atRender(); }); await P.waitForTimeout(300); await P.screenshot({ path: path.join(OUT, "phone_store.png") }); }
    r.errors = errs.slice(0, 5); out[vp.n] = r; await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
