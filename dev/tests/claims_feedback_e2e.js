/* v1995 "mask the server delay", batch 2 - claims and payouts (the audit's group 1). Every server call is slowed by DELAY ms (default 1000) and each
   claim is timed from the tap: shown = the screen answers (Claimed / the gems on the top bar), paid = the server has it (read from the fake database).
   GAME=path/to/old/index.html measures an older version (before); RACE=1 delays every answer past the database change. Headless 430x932, NOT a phone.  node dev/tests/claims_feedback_e2e.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), DELAY = +process.env.DELAY || 1000;
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const C = require(path.join(ROOT, "functions/core.js")), R = "envs/test/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [], out = { delay: DELAY }, calls = [];
  let slow = false;
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  /* RACE=1: the server's answer comes 600 ms AFTER the database change reaches the game (the wallet listener first) - nothing may be counted twice */
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { if (slow) { calls.push(fn); await sleep(DELAY); } const r = await call(fn, d, a); if (slow && process.env.RACE) await sleep(600); return r; });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  store[R + "config/events"] = { events: C.normalizeEvents([{ name: "Power Push", goal: "power", schedule: { type: "newplayer", days: 30 }, milestones: [{ target: 1, items: { gems: 50 } }] }]) };
  const shop = C.normalizeShop({ topups: [{ name: "Top", period: "lifetime", tiers: [{ points: 100, items: { gems: 200 } }] }] }, []); store[R + "config/shop"] = shop;
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "claims" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  const uid = await P.evaluate(() => PLAYER_ID), wk = R + "players/" + uid + "/wallet/main", W = () => store[wk] || {}, notify = async () => { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); };
  out.build = await P.evaluate(() => KS_BUILD);
  const cleared = await P.evaluate(() => { const st = game.state.idle; return (st.chapter - 1) * 20 + st.levelNum - 1; });
  store[wk] = Object.assign({}, W(), { gems: 10000, topup: { life: 500, l: { top: { k: "life", n: 500, c: [] } } }, sgLife: 1e9, sgMs: [], lvl: cleared, lvlAt: Date.now() - 3600e3 });
  for (let i = 1; i <= 4; i++) store[R + "players/" + uid + "/mail/g" + i] = C.makeMail("Gems " + i, "test", { gems: 25 }, "system", Date.now() - i * 1000, "system");
  const akey = C.arenaKeys(Date.now()).d - 1; store[R + "arenalb/d" + akey + "/p/" + uid] = { pts: 1500, name: "Harley" };
  await notify(); await P.evaluate((s) => { KSS.shop = Object.assign({}, KSS.shop || {}, { topups: s.topups }); }, shop);
  /* time one claim: trigger in the page, then poll the page (shown) and the fake database (paid) */
  const time = async (name, trigger, shown, paid, want) => { calls.length = 0; slow = true; const w0 = W().gems || 0;
    await P.evaluate((t) => { window.__g0 = typeof gemsShown === "function" ? gemsShown() : (game.state.gems || 0); window.__t0 = performance.now(); new Function(t)(); }, trigger);
    const t0 = Date.now(); let a = null, z = null, twice = false;
    while (Date.now() - t0 < 15000 && (a == null || z == null)) {
      const st = await P.evaluate(([f, want]) => { const g = typeof gemsShown === "function" ? gemsShown() : (game.state.gems || 0); if (window.__fbNotify) window.__fbNotify();
        let s = false; try { s = !!new Function("return (" + f + ");")(); } catch (e) {} return { s: s || (want > 0 && g >= window.__g0 + want), over: want > 0 && g > window.__g0 + want, ms: performance.now() - window.__t0 }; }, [shown, want]);
      if (st.over) twice = true; if (a == null && st.s) a = Math.round(st.ms); if (z == null && paid()) z = Date.now() - t0; await sleep(15); }
    await sleep(DELAY + 500); slow = false; await notify();
    out[name] = { shown: a, paid: z, gemsPaid: (W().gems || 0) - w0, countedTwice: twice, calls: calls.filter((c) => !/touch|rcpt|ack/i.test(c)) }; };
  /* 1. admin-console event milestone (50 gems) */
  const evId = store[R + "config/events"].events[0].id;
  await P.evaluate((id) => evWinOpen("x:" + id), evId); await sleep(900);
  await time("eventMilestone", "ksEvClaim('" + evId + "', 0)", "false", () => !!(W().events && W().events[evId]), 50);
  await P.evaluate(() => { try { evWinClose(); } catch (e) {} });
  /* 2. in-game event milestone (Arena daily milestone, gems via claimEv) */
  await P.evaluate(() => { const E = game.evSync(); E.ad.pts = Math.max(E.ad.pts || 0, 100000); try { evWinOpen("arena"); } catch (e) {} }); await sleep(800);
  const ams = await P.evaluate(() => { const ms = (LIVEOPS.arena && LIVEOPS.arena.ms) || []; for (let i = 0; i < ms.length; i++) if (ms[i].items && ms[i].items.gems) return { i, g: ms[i].items.gems }; return null; });
  if (ams) await time("gameEventMilestone", "var b = document.createElement('button'); b.setAttribute('data-eams', '" + ams.i + "'); document.getElementById('evWin').appendChild(b); b.click();", "false",
    () => Object.keys(store).some((k) => k.indexOf("players/" + uid + "/evclaims/arena_") >= 0), ams.g);
  else out.gameEventMilestone = "no Arena milestone with gems in this config";
  /* 3. Arena daily rank reward (goes to mail) */
  await time("arenaRank", "var b = document.createElement('button'); b.setAttribute('data-earank', 'd'); b.setAttribute('data-eakey', '" + akey + "'); document.getElementById('evWin').appendChild(b); b.click();",
    "/Claimed|Rank #/.test(EVW.note)", () => !!(store[R + "arenalb/d" + akey + "/p/" + uid] || {}).claimed, 0);
  /* 4. siege lifetime milestone (goes to mail) */
  await time("siegeMilestone", "var b = document.createElement('button'); b.setAttribute('data-sgms', '0'); document.getElementById('evWin').appendChild(b); b.click();",
    "/[Mm]ilestone/.test(EVW.note)", () => (W().sgMs || []).length > 0, 0);
  await P.evaluate(() => { try { evWinClose(); } catch (e) {} });
  /* 5. mail: one with 25 gems, then Claim All (3 x 25) */
  await P.evaluate(() => { document.getElementById("mapMailBtn").click(); }); await sleep(800); await P.evaluate(() => { KSM.tab = "system"; ksMailRender(); });
  await time("mailGems", "ksMailClaim('g1')", "false", () => !!(store[R + "players/" + uid + "/mail/g1"] || {}).claimedAt, 25);
  const allG = await P.evaluate(() => ksMailShown().filter((m) => !m.claimedAt && !m.rep).reduce((a, m) => a + (+((m.items || {}).gems) || 0), 0)); /* g2-g4 + the welcome mail */
  await time("mailClaimAllGems", "ksMailClaimAll()", "false", () => ["g2", "g3", "g4"].every((id) => !!(store[R + "players/" + uid + "/mail/" + id] || {}).claimedAt), allG);
  await P.evaluate(() => { document.body.classList.remove("mail-open"); });
  /* 6. top-up ladder (200 gems) */
  await time("topupLadder", "ksTopClaim('top', 0)", "false", () => ((((W().topup || {}).l || {}).top || {}).c || []).length > 0, 200);
  /* 7. activity gems (a monster win) */
  await time("activityGems", "gemAct('monster')", "false", () => ((W().ga || {}).c || {}).monster >= 1, 20);
  /* 8. a Conquest level cleared (50 gems) */
  await time("conquestClear", "game.state.idle.levelNum++; ksClaimLoop();", "false", () => (W().lvl || 0) > cleared, 50);
  out.errors = errs.slice(0, 6); console.log(JSON.stringify(out, null, 1)); await b.close();
})();
