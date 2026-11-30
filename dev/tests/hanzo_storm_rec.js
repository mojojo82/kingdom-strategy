/* v1926: Hanzo's Blade Storm (replaces Shuriken Storm) - records it in Conquest and Arena (headless, fake Firebase; not a phone).
   Captures the battle canvas in-page every 50 ms (rolling buffer) and keeps the frames around the first storm.
   node dev/tests/hanzo_storm_rec.js OUT_DIR [conquest|arena|arena_ai] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "/opt/npm-tools/node_modules/playwright");
const OUT = process.argv[2], MODE = process.argv[3] || "conquest"; fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });
let G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
if (process.env.NOGLOW) { /* comparison only (Harley 1 Dec: "with and without a glow"): drop the wide soft glow layer of each blade and the flares' soft halo */
  const n0 = G.length;
  G = G.replace("dashBlade(ctx, tl, hd, p.w * 1.9 * wm, DASH_COL.glow, 0.7 * al, 0, p.seed); ", "");
  G = G.replace("ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 0.55, 0, Math.PI * 2); ctx.fill();", "ctx.fillStyle = dashRgba(DASH_COL.core, al); ctx.beginPath(); ctx.arc(x, y, s * 0.07, 0, Math.PI * 2); ctx.fill();");
  if (G.length === n0) throw new Error("NOGLOW patch did not apply");
}
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "hz" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Rec"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const mine = MODE === "arena_ai" ? ["gareth", "lyra", "kessa", "sera", "torvald"] : ["gareth", "lyra", "kessa", "sera", "hanzo"];
  await P.evaluate((mine) => { mine.forEach((k) => { const h = game.state.heroes[k]; h.owned = true; h.level = 80; h.stars = 25; h.skillLevels = { conquest: [5, 5, 5], expedition: [1, 1, 1] }; });
    game.state.conquestRoster = mine.slice(); game.state.equippedWeapons = []; document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); }, mine);
  let canvasId = "idleCanvas", M = "idleAnim";
  if (MODE === "conquest") { await P.evaluate(() => setScreen("conquest")); await P.waitForTimeout(3000); }
  else {
    canvasId = "arenaCanvas"; M = "arenaAnim";
    await P.evaluate(() => setScreen("more", "arena")); await P.waitForTimeout(1500);
    await P.evaluate((ai) => { arenaView = "battle"; renderArena(); renderArenaSkillbar();
      const ro = ai ? ["gareth", "lyra", "kessa", "sera", "hanzo"] : ["gareth", "lyra", "roran", "sera", "torvald"], hs = {};
      ro.forEach((k) => { hs[k] = { owned: true, level: 80, stars: 25, skillLevels: { conquest: [5, 5, 5], expedition: [1, 1, 1] } }; });
      arenaOpponent.roster = ro; arenaOpponent.heroes = hs; arenaOpponent.weapons = {}; arenaOpponent.esper = null; renderArena(); }, MODE === "arena_ai");
    await P.waitForTimeout(1500); await P.evaluate(() => { const bt = document.getElementById("arenaAttackBtn"); if (bt) bt.click(); });
  }
  const res = await P.evaluate(({ canvasId, M }) => new Promise((done) => {
    const buf = [], c = document.getElementById(canvasId); window.__snd = []; const _sf = window.sfxHanzoDash; window.sfxHanzoDash = function (r, v) { window.__snd.push([buf.length, r, v]); }; let seen = 0, after = -1, n = 0, hidden = 0, maxStorm = 0;
    const iv = setInterval(() => {
      const A = window[M], L = (A && A.dashStorms) || []; if (L.length) { seen = 1; maxStorm = Math.max(maxStorm, L.length); }
      if (typeof heroDashHidden === "function" && heroDashHidden(A, "hanzo")) hidden++;
      if (seen || M === "idleAnim") { try { buf.push(c.toDataURL("image/jpeg", 0.85)); } catch (e) {} } if (!seen && buf.length > 40) buf.shift(); if (L.length && !window.__st) window.__st = { dur: L[0].dur, box: L[0].box, dir: L[0].dir };
      if (seen && !L.length && after < 0) after = 0; if (after >= 0) after++;
      if (after > 25 || ++n > 900) { clearInterval(iv); done({ snd: window.__snd, st: window.__st, frames: buf, seen, hidden, maxStorm, w: c.width, h: c.height }); }
    }, 50);
  }), { canvasId, M });
  fs.writeFileSync(path.join(OUT, "snd.json"), JSON.stringify(res.snd || []));
  res.frames.forEach((d, i) => fs.writeFileSync(path.join(OUT, "frames", String(i).padStart(4, "0") + ".jpg"), Buffer.from(d.split(",")[1], "base64")));
  const hl = await P.evaluate(() => { const e = document.getElementById("arenaHitLog"); return e ? e.children.length + (e.classList.contains("show") ? " shown" : " hidden") : "none"; }); console.log("hitlog", hl); console.log(MODE, JSON.stringify(res.st), "storm seen", res.seen, "hidden ticks", res.hidden, "frames", res.frames.length, "canvas", res.w + "x" + res.h, "errors", errs.length ? errs.slice(0, 6) : "none");
  await b.close();
})();
