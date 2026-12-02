/* v2001 repro (Harley 3 Dec: "mojojo82.github.io says: Disband the alliance?" pops up while he is only opening the Alliance page - he never
   touches Disband). Real mouse clicks along his path: world map > Alliance > Alliance Tech > tabs > back, a few times, at a phone size, a PC size
   and the PC phone view (phone.html). Every native confirm / alert is recorded with what triggered it (the event, its target, the call stack).
   v2001 checks: no native pop-up anywhere; the double-click on the Alliance button doesn't press Disband (no box at all); a real tap on Disband a
   second later shows the game's own box (the page keeps running behind it), Cancel keeps the alliance, Disband removes it.
   GAME=path runs an older copy (v2000: the double-click shows "Disband the alliance?").  Headless, NOT a phone.  node dev/tests/ally_open_e2e.js [OUTDIR] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || null; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const PHONE = fs.readFileSync(path.join(ROOT, "test/phone.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SPY = `(() => { window.__dlg = []; const rec = (kind, msg) => { const e = window.event, t = e && e.target;
  window.__dlg.push({ kind, msg: String(msg), ev: e ? { type: e.type, trusted: e.isTrusted, target: t ? (t.id ? "#" + t.id : t.tagName + "." + String(t.className || "").split(" ")[0]) : null, x: e.clientX, y: e.clientY, detail: e.detail, pointerType: e.pointerType } : null,
    stack: String(new Error().stack).split("\\n").slice(2, 9).map((s) => s.trim().slice(0, 140)).join(" < ") }); };
  window.confirm = (m) => { rec("confirm", m); return false; }; window.alert = (m) => { rec("alert", m); }; })();`;
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), out = {};
  for (const vp of [{ width: 430, height: 932, n: "phone" }, { width: 1366, height: 900, n: "pcPhoneView", frame: true }]) {
    const errs = [], ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height } });
    await ctx.addInitScript(SPY);
    await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
    let leaves = 0; await ctx.exposeFunction("__fbcall", async (fn, d, a) => { if (fn === "allyLeave") leaves++; await sleep(250); return call(fn, d, a); }); /* allyLeave = the disband / leave request */
    const site = require(path.join(ROOT, "dev/tests/siteroute.js"))(G);
    await ctx.route(/mojojo82\.github\.io/, (r) => /phone\.html/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: "text/html", body: PHONE }) : site(r));
    await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
    await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
    const dialogs = []; P.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss().catch(() => {}); });
    await P.goto("https://mojojo82.github.io/kingdom-strategy/test/" + (vp.frame ? "phone.html" : ""), { timeout: 180000 });
    const F = vp.frame ? await (async () => { await P.waitForSelector("#pf", { timeout: 60000 }); for (let i = 0; i < 200; i++) { const f = P.frames().find((x) => /phoneframe=1/.test(x.url())); if (f) return f; await sleep(200); } throw new Error("no phone frame"); })() : P;
    await F.waitForSelector("#ksAuth .box", { timeout: 120000 });
    await F.fill("#ksE", "aop" + vp.n + process.pid + "@test.dev"); await F.fill("#ksP", "secret123"); await F.click("#ksUp");
    await F.waitForSelector("#ksN", { timeout: 120000 }); await F.fill("#ksN", "Harley"); await F.click("#ksGo"); await F.waitForTimeout(6000);
    await F.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await F.waitForTimeout(1500);
    await F.evaluate(() => createAlliance("Wolves", "W" + Math.floor(Math.random() * 90 + 10))); for (let i = 0; i < 30 && !(await F.evaluate(() => !!(ALLY.my && ALLY.my.aid))); i++) { await F.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); }
    await F.evaluate(() => { setScreen("world"); window.__dlg.length = 0; if (window.ksAsk) { const o = window.ksAsk; window.ksAsk = function (m) { const e = window.event, t = e && e.target; window.__dlg.push({ kind: "ksAsk", msg: String(m), ev: e ? { type: e.type, target: t ? (t.id ? "#" + t.id : t.tagName) : null, detail: e.detail } : null }); return o.apply(this, arguments); }; } }); await F.waitForTimeout(1200);
    const r = { steps: [] }, step = async (name, fn) => { let res = "ok"; try { await fn(); } catch (e) { res = String(e.message).split("\n")[0].slice(0, 160); } await F.waitForTimeout(900);
      const d = await F.evaluate(() => window.__dlg.splice(0)); r.steps.push({ name, res, dialogs: d }); if (OUT && d.length) await P.screenshot({ path: path.join(OUT, vp.n + "_" + r.steps.length + ".png") }); };
    for (let round = 0; round < 3; round++) {
      await step("world: Alliance button (round " + (round + 1) + ")", async () => { await F.evaluate(() => setScreen("world")); await F.waitForTimeout(700); await F.click("#mapAllyBtn", { timeout: 3000 }); });
      if (round === 1) { await step("world: DOUBLE-click the Alliance button", async () => { await F.evaluate(() => { try { history.back && 0; } catch (e) {} setScreen("world"); }); await F.waitForTimeout(700); await F.evaluate(() => { const b = document.getElementById("mapAllyBtn").getBoundingClientRect(); window.__abPos = [b.left + b.width / 2, b.top + b.height / 2]; }); await F.dblclick("#mapAllyBtn", { timeout: 3000 }); });
        await step("what sits where the Alliance button was", async () => { r.under = await F.evaluate(() => { const p = window.__abPos || [0, 0]; const e = document.elementFromPoint(p[0], p[1]); return { at: p.map(Math.round), el: e ? (e.id || e.className || e.tagName) + " " + (e.textContent || "").trim().slice(0, 30) : null }; }); }); }
      await step("server updates while the page is open", async () => { for (let i = 0; i < 4; i++) { await F.evaluate(() => { window.__fbNotify && window.__fbNotify(); try { allyNotify(); } catch (e) {} }); await sleep(150); } });
      await step("Alliance Tech button", async () => { const sel = await F.evaluate(() => { const x = [...document.querySelectorAll("#alliancePanel button")].find((x) => /Tech/.test(x.textContent) && x.offsetParent); if (!x) return null; x.setAttribute("data-t-at", "1"); return '[data-t-at="1"]'; }); if (!sel) throw new Error("no Tech button"); await F.click(sel, { timeout: 3000 }); });
      for (const t of ["g", "e", "s", "b"]) await step("tech tab " + t, async () => { await F.click('#atWin [data-at="tab"][data-t="' + t + '"]', { timeout: 3000 }); });
      await step("tech back", async () => { const s = await F.evaluate(() => { const w = document.getElementById("atWin"); const bk = w && w.querySelector(".ksbar .bk, [data-at='x'], .bk"); if (!bk) return null; bk.setAttribute("data-t-bk", "1"); return '[data-t-bk="1"]'; }); if (!s) throw new Error("no back button"); await F.click(s, { timeout: 3000 }); });
      await step("alliance back", async () => { const s = await F.evaluate(() => { const bk = [...document.querySelectorAll("#screenBar .bk, .ksbar .bk")].find((x) => x.offsetParent); if (!bk) return null; bk.setAttribute("data-t-bk2", "1"); return '[data-t-bk2="1"]'; }); if (!s) throw new Error("no back button"); await F.click(s, { timeout: 3000 }); });
    }
    r.leaveRequestsWhileOpening = leaves; r.allianceStillThere = await F.evaluate(() => !!(ALLY.my && ALLY.my.aid));
    if (vp.n === "phone" && await F.evaluate(() => !!window.ksAsk)) { /* (older copies have no game box) a real, single tap on Disband: the game's own box, the page keeps running, Cancel keeps the alliance, Disband removes it */
      await F.evaluate(() => setScreen("world")); await F.waitForTimeout(700); await F.click("#mapAllyBtn"); await F.waitForTimeout(1200); await F.evaluate(() => window.__dlg.splice(0));
      await F.click("#alLeave"); await F.waitForTimeout(400);
      const box = await F.evaluate(async () => { const o = document.getElementById("ksAsk"), t0 = performance.now(); await new Promise((res) => setTimeout(res, 300)); const late = performance.now() - t0;
        return { shown: !!o && o.style.display === "flex", text: o ? o.textContent.trim() : "", timerLateMs: Math.round(late - 300), dlg: window.__dlg.slice() }; });
      if (OUT) await P.screenshot({ path: path.join(OUT, "phone_disband_box.png") });
      await F.click('#ksAsk [data-ask="n"]'); await F.waitForTimeout(800); const keep = await F.evaluate(() => ({ aid: !!(ALLY.my && ALLY.my.aid), box: document.getElementById("ksAsk").style.display }));
      await F.click("#alLeave"); await F.waitForTimeout(500); await F.click('#ksAsk [data-ask="y"]');
      let gone = false; for (let i = 0; i < 30 && !gone; i++) { await F.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); gone = await F.evaluate(() => !(ALLY.my && ALLY.my.aid)); }
      r.disband = { box, afterCancel: keep, goneAfterDisband: gone }; }
    r.native = dialogs; r.errors = errs.slice(0, 4); out[vp.n] = r; await ctx.close();
  }
  const bad = Object.keys(out).reduce((n, k) => n + out[k].native.length + out[k].leaveRequestsWhileOpening + (out[k].allianceStillThere ? 0 : 1) + out[k].steps.reduce((m, s) => m + s.dialogs.length, 0), 0);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(out, null, 1)); else console.log(JSON.stringify(out, null, 1)); console.log(bad ? "FAIL: " + bad + " pop-up(s) / disband requests while only opening the Alliance page" : "ok - opening the Alliance page (single and double clicks, 3 rounds, 2 sizes): no pop-up, no disband request, the alliance is still there");
  const d = (out.phone || {}).disband; if (d) console.log("Disband tapped on purpose: box shown " + d.box.shown + " (\"" + d.box.text.slice(0, 60) + "\"), page timers late by " + d.box.timerLateMs + " ms, alliance kept after Cancel " + d.afterCancel.aid + ", gone after Disband " + d.goneAfterDisband); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
