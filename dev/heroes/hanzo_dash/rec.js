/* record a real Arena fight with Hanzo on my team; his own skill switched off in this copy, and he is hidden from REC_HIDE_AT for 2.4 s so a mockup effect can be drawn there */
const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy", OUT = __dirname;
const { chromium } = require("/opt/npm-tools/node_modules/playwright");
let G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
G = G.replace("function drawArenaFrame(ctx, w, h) {", "function drawArenaFrame(ctx, w, h) { drawArenaFrame0(ctx, w, h); try { window.__hzFx && window.__hzFx(ctx, w, h); } catch (e) { console.warn('hzfx', e.message); } }\nfunction drawArenaFrame0(ctx, w, h) {");
G = G.replace("function drawHeroAnim(ctx, key, x, feetY, state, scale, flip, phase, spd, tint) {", "function drawHeroAnim(ctx, key, x, feetY, state, scale, flip, phase, spd, tint) { if (window.__hideHz && key && key.indexOf('hanzo') === 0) return;");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript({ content: fs.readFileSync(path.join(OUT, "fx.js"), "utf8") }); const VAR = process.argv[2] || "A";
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (/hzfx/.test(m.text())) errs.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "hz" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Rec"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => {
    const mine = ["gareth", "hanzo", "lyra", "kessa", "sera"];
    mine.forEach((k) => { const h = game.state.heroes[k]; h.owned = true; h.level = 40; h.stars = 10; h.skillLevels = { conquest: [3, 3, 3], expedition: [1, 1, 1] }; });
    HERO_DEFS.hanzo.conquestSkills[0].cooldown = 999; HERO_DEFS.hanzo.conquestSkills[0].cdByLevel = [999, 999, 999, 999, 999];
    game.state.conquestRoster = mine.slice(); game.state.equippedWeapons = []; document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("more", "arena"); });
  await P.waitForTimeout(1500);
  await P.evaluate(() => { arenaView = "battle"; renderArena(); renderArenaSkillbar();
    const ro = ["torvald", "bram", "pip", "juno", "roran"], hs = {};
    ro.forEach((k) => { hs[k] = { owned: true, level: 40, stars: 10, skillLevels: { conquest: [3, 3, 3], expedition: [1, 1, 1] } }; });
    arenaOpponent.roster = ro; arenaOpponent.heroes = hs; arenaOpponent.weapons = {}; arenaOpponent.esper = null; renderArena(); });
  await P.waitForTimeout(1500);
  await P.evaluate((v) => __hzFxInit(v), VAR);
  const res = await P.evaluate(() => new Promise((done) => { const bt = document.getElementById("arenaAttackBtn"); if (bt) bt.click();
    const c = document.getElementById("arenaCanvas"), frames = [], t0 = performance.now(); let last = -1e9, hideAt = 6500, hzAt = null, started = false;
    function step(t) { const e = t - t0;
      if (e >= hideAt && !started) { started = true; window.__hz.start(); hzAt = JSON.parse(JSON.stringify(arenaAnim.heroScreen || {})); }
      if (e >= hideAt - 800 && e - last >= 33) { last = e; frames.push({ t: Math.round(e), img: c.toDataURL("image/jpeg", 0.9), hs: JSON.parse(JSON.stringify(arenaAnim.heroScreen || {})), hide: !!window.__hideHz }); }
      if (e < hideAt + 4300) requestAnimationFrame(step); else done({ frames, hzAt, cw: c.width, ch: c.height, cssW: c.clientWidth, hvs: heroSpriteVisualScale, dpr: devicePixelRatio, anim: HERO_ANIMS.hanzo_skill }); }
    requestAnimationFrame(step); }));
  const FD = path.join(OUT, "frames_" + VAR); fs.rmSync(FD, { recursive: true, force: true }); fs.mkdirSync(FD, { recursive: true });
  const meta = { cw: res.cw, ch: res.ch, cssW: res.cssW, hvs: res.hvs, dpr: res.dpr, hzAt: res.hzAt, anim: res.anim, frames: [] };
  res.frames.forEach((f, i) => { const fn = String(i).padStart(4, "0") + ".jpg"; fs.writeFileSync(path.join(FD, fn), Buffer.from(f.img.split(",")[1], "base64")); meta.frames.push({ fn, t: f.t, hs: f.hs, hide: f.hide }); });
  fs.writeFileSync(path.join(OUT, "meta_" + VAR + ".json"), JSON.stringify(meta, null, 0));
  console.log("wh", await P.evaluate(() => [window.__hz.w, window.__hz.h])); console.log("frames", res.frames.length, "canvas", res.cw, res.ch, "hvs", res.hvs, "hz", JSON.stringify(res.hzAt && res.hzAt.p_hanzo), "errors", errs.length ? errs.slice(0, 4) : "none");
  await b.close();
})();
