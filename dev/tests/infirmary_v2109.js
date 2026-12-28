/* v2109: the Infirmary like Kingshot - room by level, 10% cost, 10% time, Ward Expansion / Field Hospital, heal as many as you can pay for, old saves.
   Headless (NOT a phone). Pictures /tmp/i9_*.png. node dev/tests/infirmary_v2109.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
let G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store0 = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store0);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store0[k] = JSON.parse(v); else if (op === "del") delete store0[k]; return JSON.stringify(store0); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_|net::/.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ga" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Gath"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const r = await P.evaluate(async () => { const out = {}, st = game.state, B = st.buildings, wait = (ms) => new Promise((r) => setTimeout(r, ms)); document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove());
    B.infirmary.level = 0; out.lv0 = game.infirmaryCapacity(); out.cap = [1, 10, 20, 30].map((l) => { B.infirmary.level = l; return game.infirmaryCapacity(); }); st.tech.wardExpansion = 10; out.capMax = game.infirmaryCapacity(); st.tech.wardExpansion = 0;
    const c = game.healCost("infantry_t10", 10000); out.t10 = { cost: c, h: +(game.healSecs("infantry_t10", 10000) / 3600).toFixed(2) }; st.tech.fieldHospital = 10; out.fast = +(game.healSecs("infantry_t10", 10000) / 3600).toFixed(2); out.mult = game.healSpeedMult(); st.tech.fieldHospital = 0;
    B.infirmary.level = 20; B.townhall.level = 20; B.academy.level = 16; Object.assign(st.resources, { food: 1e6, wood: 1e6, stone: 2e5, gold: 5e4 }); st.wounded = { infantry_t7: 6000, archer_t7: 1500, cavalry_t10: 2500 };
    out.can = game.healMax("cavalry_t10"); const f0 = st.resources.food; const before = st.wounded.cavalry_t10; setScreen("city", "infirmary"); await wait(500); out.text = document.getElementById("infirmaryPanel").innerText.replace(/\n+/g, " | "); return out; });
  await P.screenshot({ path: "/tmp/i9_inf.png" });
  const q = await P.evaluate(async () => { const st = game.state, f0 = st.resources.food; document.querySelector('[data-heal="cavalry_t10"]').click(); await new Promise((r) => setTimeout(r, 300)); const j = st.healQueue[0]; const o = { queued: j.count, left: st.wounded.cavalry_t10, food: Math.round(f0 - st.resources.food), secs: Math.round(j.duration), held: game.woundedTotal() + game.healingTotal() }; j.finishAt = vnow() - 1; const t0 = st.troops.cavalry_t10 || 0; game.tick(); o.back = (st.troops.cavalry_t10 || 0) - t0; return o; });
  await P.evaluate(() => { setScreen("city", "research"); renderTechs(); }); await P.waitForTimeout(400); await P.evaluate(() => { const c = document.querySelector('[data-rh="growth"]'); if (c) c.click(); }); await P.waitForTimeout(500);
  await P.evaluate(() => { const n = document.querySelector('.rt-node[data-k="wardExpansion"]'); n.scrollIntoView({ block: "center" }); }); await P.waitForTimeout(300); await P.screenshot({ path: "/tmp/i9_tech.png" }); await P.evaluate(() => document.querySelector('.rt-node[data-k="wardExpansion"]').click()); await P.waitForTimeout(400); await P.screenshot({ path: "/tmp/i9_pop.png" });
  console.log(JSON.stringify({ r, q }, null, 1)); console.log("errors", errs.length ? errs.slice(0, 6) : "none"); await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
