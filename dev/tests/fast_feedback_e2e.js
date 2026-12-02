/* v1994 "mask the server delay" measurement (Harley 3 Dec: "I am trying to mask the delay sometimes caused by server controlled actions"). Every
   server call is slowed by DELAY ms (default 1000, like a slow phone connection / a waking function) and each action is timed from the tap:
   feedback = something on screen answers the tap (Bought / Claimed / the bar moves); confirmed = the server's answer is in. Also counts server calls.
   GAME=path/to/old/index.html measures an older version (before). Headless 430x932, NOT a phone.  node dev/tests/fast_feedback_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), DELAY = +process.env.DELAY || 1000;
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const C = require(path.join(ROOT, "functions/core.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], out = { delay: DELAY }, calls = [];
  let slow = false;
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { if (slow) { calls.push(fn); await sleep(DELAY); } return call(fn, d, a); });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  store[R + "config/events"] = { events: C.normalizeEvents([{ name: "Power Push", goal: "power", schedule: { type: "newplayer", days: 30 }, milestones: [{ target: 1, items: { gems: 50 } }] }]) };
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "fast" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(2000);
  const uid = await P.evaluate(() => PLAYER_ID), wk = R + "players/" + uid + "/wallet/main", notify = async () => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); };
  out.build = await P.evaluate(() => KS_BUILD);
  store[wk] = Object.assign({}, store[wk] || {}, { gems: 100000 });
  for (let i = 1; i <= 6; i++) store[R + "players/" + uid + "/mail/m" + i] = C.makeMail("Gift " + i, "test", { gems: 10 }, "system", Date.now() - i * 1000, "system");
  await notify(); await P.evaluate(() => createAlliance("Fast", "FST")); for (let i = 0; i < 20 && !(await P.evaluate(() => !!(ALLY.my && ALLY.my.aid))); i++) await notify();
  await P.evaluate(() => { game.state.resources.food = 100000; persist(); });
  /* time one action in the page: trigger, then poll for the feedback and the confirmed conditions */
  const time = async (name, trigger, fb, done) => { calls.length = 0; slow = true;
    const r = await P.evaluate(async ([t, f, d]) => { const T = new Function(t), F = new Function("try { return !!(" + f + "); } catch (e) { return false; }"), D = new Function("try { return !!(" + d + "); } catch (e) { return false; }");
      const t0 = performance.now(); T(); let a = null, z = null; while (performance.now() - t0 < 20000) { if (a == null && F()) a = performance.now() - t0; if (z == null && D()) z = performance.now() - t0; if (a != null && z != null) break; if (window.__fbNotify) window.__fbNotify(); await new Promise((res) => setTimeout(res, 15)); }
      return { feedback: a == null ? null : Math.round(a), confirmed: z == null ? null : Math.round(z) }; }, [trigger, fb, done]);
    await sleep(DELAY + 600); slow = false; out[name] = Object.assign(r, { serverCalls: calls.filter((c) => !/touch|rcpt|ack/i.test(c)).length, calls: calls.slice(0, 12) }); };
  /* 1. Hero Shop: one buy */
  await P.evaluate(() => evWinOpen("hs")); await sleep(700);
  await time("heroShopBuy", "hsBuy('uepic')", "/Bought/.test(EVW.note)", "KSW.hs && (KSW.hs.b || {}).uepic >= 1 && !EVW.hsBusy");
  /* 2. configurable event claim (power goal - the server reads the saved game) */
  await P.evaluate(() => { evWinClose && evWinClose(); }); const evId = store[R + "config/events"].events[0].id;
  await P.evaluate((id) => evWinOpen("x:" + id), evId); await sleep(900);
  await time("eventClaim", "ksEvClaim('" + evId + "', 0)", "/Claimed/.test((document.getElementById('ksEvNote') || {}).textContent || '') || /Claimed/.test((document.querySelector('#evWin .evw-note2') || {}).textContent || '') || !!document.querySelector('#evWin .edone')",
    "KSW.events && KSW.events['" + evId + "'] && JSON.stringify(KSW.events['" + evId + "']).indexOf('0') >= 0");
  await P.evaluate(() => { try { evWinClose(); } catch (e) {} });
  /* 3. Mail: one claim, then Claim All (5) */
  await P.evaluate(() => { document.getElementById("mapMailBtn").click(); }); await sleep(800); await P.evaluate(() => { KSM.tab = "system"; ksMailRender(); });
  await time("mailClaimOne", "ksMailClaim('m1')", "KSM.list.some(function (m) { return m.id === 'm1' && m.claimedAt; })", "(game.state.mailApplied || {}).m1");
  await time("mailClaimAll5", "ksMailClaimAll()", "['m2','m3','m4','m5','m6'].every(function (id) { return KSM.list.some(function (m) { return m.id === id && m.claimedAt; }); })", "['m2','m3','m4','m5','m6'].every(function (id) { return (game.state.mailApplied || {})[id]; })");
  await P.evaluate(() => { document.body.classList.remove("mail-open"); });
  /* 4. VIP daily claim, VIP store buy */
  await P.evaluate(() => vipOpen("lv")); await sleep(600);
  await time("vipClaim", "document.querySelector('#vipWin [data-vw=\"claim\"]').click()", "/VIP XP/.test(VIPW.note) || /Claimed/.test((document.querySelector('#vipWin .vw-claim') || {}).textContent || '')", "KSW.vip && KSW.vip.cd === Math.floor(Date.now() / 86400000)");
  await P.evaluate(() => { VIPW.tab = "st"; VIPW.pick = "g5m"; VIPW.qty = 3; vipRender(); }); await sleep(300);
  await time("vipBuy", "document.querySelector('#vipBuy [data-vw=\"buy\"]').click()", "/Bought/.test(VIPW.note)", "KSW.vs && (KSW.vs.b || {}).g5m >= 3");
  await P.evaluate(() => vipClose());
  /* 5. Alliance: 5 quick donations */
  await P.evaluate(() => atOpen("g")); await sleep(700);
  await time("allyDonate5", "for (var i = 0; i < 5; i++) { var b = document.querySelector('#atWin [data-at=\"don\"][data-t=\"tools1\"]'); if (b && !b.disabled) b.click(); }", "(atCoins ? atCoins() : 0) >= 150 || /coins/.test(ATW.note)", "(KSW.allyCoins || 0) >= 150");
  out.allyCoinsAfter = await P.evaluate(() => KSW.allyCoins); out.allyBar = (store[R + "allytech/" + (await P.evaluate(() => ALLY.my.aid))] || {}).pr;
  out.errors = errs.slice(0, 6); console.log(JSON.stringify(out, null, 1)); await b.close();
})();
