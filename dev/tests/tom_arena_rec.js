/* v2179: Tom (copy of baelgor_arena_rec.js) in a real Arena fight (headless, fake Firebase), both on the ENEMY side (movement check: run frames while moving, attack frames only
   at his target, the Fear sheet on one spot) and on the player side. Records the canvas every 60 ms to OUT/frames + logs his screen position and
   drawn animation per frame.  node dev/tests/baelgor_arena_rec.js OUT_DIR [side=ai|player]   (not a phone - headless Chromium) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "/opt/npm-tools/node_modules/playwright");
const OUT = process.argv[2], SIDE = process.argv[3] || "ai"; fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });
let G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
/* log what drawHeroAnim draws for baelgor (state + frame) */
G = G.replace("function drawHeroAnim(ctx, key, x, feetY, state, scale, flip, phase, spd, tint) {", "function drawHeroAnim(ctx, key, x, feetY, state, scale, flip, phase, spd, tint) { if (key && key.indexOf('tom') === 0 && window.__bl) window.__bl.push([key, state, Math.round(x), Math.round(feetY), !!flip]);");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const K = +(process.env.SLOW || 0.2); /* game clock runs at this speed once window.__slow is set, so the frames make a smooth clip */
  await ctx.addInitScript((K) => { const pn = performance.now.bind(performance), dn = Date.now.bind(Date), st = window.setTimeout.bind(window), si = window.setInterval.bind(window); let on = 0, p0 = 0, d0 = 0; Object.defineProperty(window, "__slow", { set(v) { if (v && !on) { p0 = pn(); d0 = dn(); on = 1; } }, get() { return on; } });
    performance.now = () => on ? p0 + (pn() - p0) * K : pn(); Date.now = () => on ? Math.round(d0 + (dn() - d0) * K) : dn(); window.setTimeout = (f, t, ...a) => st(f, on ? (t || 0) / K : t, ...a); window.setInterval = (f, t, ...a) => si(f, on ? (t || 0) / K : t, ...a); }, K);
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "bar" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Rec"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate((o) => { window.__olv = o.lv; window.__opp = o.opp; window.__mlv = o.mlv; }, { lv: +(process.env.OPPLV || 0), mlv: +(process.env.MATELV || 0), opp: process.env.OPP ? process.env.OPP.split(",") : null });
  await P.evaluate((side) => {
    const mine = side === "player" ? ["tom", "sera", "vesper", "seraphine", "juno"] : ["gareth", "lyra", "kessa", "sera", "aurek"];
    mine.forEach((k) => { const h = game.state.heroes[k]; h.owned = true; h.level = k !== "tom" && window.__mlv ? window.__mlv : 80; h.stars = 25; h.skillLevels = { conquest: [5, 5, 5], expedition: [1, 1, 1] }; });
    game.state.conquestRoster = mine.slice(); game.state.equippedWeapons = []; document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("more", "arena"); }, SIDE);
  await P.waitForTimeout(1500);
  await P.evaluate((side) => { arenaView = "battle"; renderArena(); renderArenaSkillbar();
    const ro = side === "player" ? ((window.__opp || ["gareth", "bram", "torvald", "aurek", "sera"])) : ["tom", "lyra", "kessa", "sera", "pip"], hs = {};
    ro.forEach((k) => { hs[k] = { owned: true, level: window.__olv || 80, stars: window.__olv ? 10 : 25, skillLevels: { conquest: [5, 5, 5], expedition: [1, 1, 1] } }; });
    arenaOpponent.roster = ro; arenaOpponent.heroes = hs; arenaOpponent.weapons = {}; arenaOpponent.esper = null; renderArena(); }, SIDE);
  await P.waitForTimeout(3000); await P.evaluate(() => { window.__bl = []; window.__slow = 1; window.__sl = []; const hT = heroThrowFx; heroThrowFx = function (M, key) { const r = hT.apply(this, arguments); if (key === "tom" && M.hzStars && M.hzStars.length) { const q = M.hzStars[M.hzStars.length - 1]; window.__sl.push({ t: Math.round(performance.now()), pts: q.pts.p.map((a) => a.map(Math.round)) }); } return r; }; const bt = document.getElementById("arenaAttackBtn"); if (bt) bt.click(); });
  const box = await P.evaluate(() => { const c = document.getElementById("arenaCanvas"); const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  await P.addStyleTag({ content: "#ksUpdate,.ks-update,[id*=Update],[class*=update],[id*=perf],[class*=perf]{display:none !important}" }); await P.evaluate(() => { [...document.querySelectorAll("body *")].forEach((e) => { if (e.children.length < 4 && /^(PERF|✨ New version)/.test((e.textContent || "").trim()) && getComputedStyle(e).position !== "static") e.style.display = "none"; }); });
  if (process.env.CROP) { box.y += box.height * 0.42; box.height *= 0.5; }
  const log = []; let n = 0;
  for (let t = 0; t < +(process.env.N || 700); t++) {
    await P.screenshot({ path: path.join(OUT, "frames", String(n++).padStart(4, "0") + ".jpg"), type: "jpeg", quality: 88, clip: box });
    const st = await P.evaluate(() => { const l = window.__bl.slice(-3); window.__bl = []; const e = arenaAnim.heroHp && (arenaAnim.heroHp.p_tom || arenaAnim.heroHp.a_tom); return { l, e: e ? [e.ch, e.bk, e.rl, e.kn, e.ko ? 1 : 0, e.reach ? 1 : 0, Math.round(e.hp)] : null, ms: Math.round(performance.now()), run: typeof arenaBattleRunning !== "undefined" && arenaBattleRunning }; });
    log.push([st.ms, st.e, st.l]); if (!st.run && t > 20) break;
  }
  console.log("slashes", JSON.stringify(await P.evaluate(() => window.__sl.map((q) => [q.t, q.pts, Math.max(...q.pts.slice(1, -1).map((b, i) => Math.round(Math.atan2(b[1] - q.pts[i][1], Math.abs(b[0] - q.pts[i][0])) * 57.3)))]))));
  fs.writeFileSync(path.join(OUT, "log.json"), JSON.stringify(log)); console.log("frames", n, "errors", errs.length ? errs.slice(0, 6) : "none");
  await b.close();
})();
