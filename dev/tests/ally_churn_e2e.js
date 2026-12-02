/* v2002 (Harley 3 Dec: the Alliance / Alliance Tech freeze happens in his normal Edge, NOT in a private window - so one of his extensions;
   Dashlane, a password manager, is one of them). Password managers watch every input box a page adds. This measures what the page hands them
   while the Alliance page is open with Alliance Tech on top and alliance updates arriving (another member donating every 2 s, other alliance
   updates every 0.4 s), for 20 s: elements added, input boxes added, the Alliance page / tech page redrawn, password boxes left in the page.
   GAME=path measures an older copy (before). Headless 430x932, NOT a phone - no extension is run here.  node dev/tests/ally_churn_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), SECS = +(process.env.SECS || 20);
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const R = "envs/test/", sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
  await P.fill("#ksE", "churn" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  await P.evaluate(() => createAlliance("Wolves", "W" + Math.floor(Math.random() * 90 + 10))); for (let i = 0; i < 30 && !(await P.evaluate(() => !!(ALLY.my && ALLY.my.aid))); i++) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); }
  const aid = await P.evaluate(() => ALLY.my.aid), out = { build: await P.evaluate(() => KS_BUILD), secs: SECS };
  out.passwordBoxesAfterSignIn = await P.evaluate(() => document.querySelectorAll('input[type="password"]').length);
  out.emailBoxesAfterSignIn = await P.evaluate(() => document.querySelectorAll('input[type="email"], #ksE').length);
  await P.click("#mapAllyBtn"); await P.waitForTimeout(1200);
  await P.evaluate(() => { const x = [...document.querySelectorAll("#alliancePanel button")].find((x) => /Tech/.test(x.textContent) && x.offsetParent); x.setAttribute("data-c", "tech"); });
  await P.click('[data-c="tech"]'); await P.waitForTimeout(1000);
  await P.evaluate(() => { const C = window.__ch = { added: 0, inputs: 0, panel: 0, tech: 0, tagged: 0 };
    const isIn = (n) => n.nodeType === 1 && /^(INPUT|SELECT|TEXTAREA)$/.test(n.tagName);
    new MutationObserver((ms) => { ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType !== 1) return; C.added += 1 + n.getElementsByTagName("*").length;
      const ins = (isIn(n) ? [n] : []).concat([...n.querySelectorAll("input,select,textarea")]); C.inputs += ins.length; ins.forEach((x) => { let q = x, id = ""; while (q && !id) { id = q.id; q = q.parentElement; } C.where = C.where || {}; C.where[id || "?"] = (C.where[id || "?"] | 0) + 1; }); if (n.id || n.parentElement) { const pid = (n.parentElement && (n.parentElement.id || n.parentElement.className)) || n.id; C.by = C.by || {}; C.by[pid] = (C.by[pid] | 0) + 1 + n.getElementsByTagName("*").length; } C.tagged += ins.filter((x) => x.getAttribute("data-form-type") === "other").length; })); }).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(() => { C.panel++; }).observe(document.getElementById("alliancePanel"), { childList: true });
    new MutationObserver(() => { C.tech++; }).observe(document.querySelector("#atWin .vw-page"), { childList: true }); });
  /* the updates: every 0.4 s an alliance update arrives; every 2 s another member donates to Alliance Tech (its doc changes) */
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < SECS * 1000) {
    if (n % 5 === 0) { const k = R + "allytech/" + aid, d = store[k] || { lv: {}, pr: {} }; d.pr = d.pr || {}; d.pr.tools1 = (d.pr.tools1 | 0) + 10; store[k] = d; }
    await P.evaluate(() => { window.__fbNotify && window.__fbNotify(); try { allyNotify(); } catch (e) {} }); n++; await sleep(400);
  }
  Object.assign(out, await P.evaluate(() => window.__ch), { updates: n });
  out.allianceInputsTagged = await P.evaluate(() => { const a = [...document.querySelectorAll("#alliancePanel input, #alliancePanel select")]; return a.filter((x) => x.getAttribute("data-form-type") === "other").length + "/" + a.length; });
  /* a change while the Alliance page is covered shows once Alliance Tech closes */
  const ak = R + "alliances/" + aid; if (store[ak]) { store[ak].name = "Wolves Renamed"; } await P.evaluate(() => { window.__fbNotify && window.__fbNotify(); try { allyNotify(); } catch (e) {} }); await sleep(600);
  out.renameWhileCovered = await P.evaluate(() => ({ inData: (ALLY.alliance || {}).name, onPage: /Wolves Renamed/.test(document.getElementById("alliancePanel").textContent) }));
  await P.evaluate(() => atClose()); await P.waitForTimeout(400);
  out.renameAfterClose = await P.evaluate(() => /Wolves Renamed/.test(document.getElementById("alliancePanel").textContent));
  out.panelAfterClose = await P.evaluate(() => { const b = [...document.querySelectorAll("#alliancePanel button")].find((x) => /Tech/.test(x.textContent)); return b ? b.textContent.trim() : null; });
  out.signInBoxGone = await P.evaluate(() => !document.getElementById("ksAuth"));
  out.errors = errs.slice(0, 4); console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
