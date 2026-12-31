/* 31 Dec 2026 (Harley: "capture an interesting dynamic battle ... 2 teams with infinite hero health and at least 3 melee heroes per side"): a showcase Arena battle recorded frame by frame on a virtual clock
   (exactly FPS frames a second, however slow the machine). Page-only changes, nothing in the game changes. Heroes can't be knocked out; the fortresses are FORT x tougher so the battle lasts.
   MINE / OPP = heroes, SKIN_A / SKIN_B = fortress skin ids, SECS, FPS, FORT, FULL=1 (whole phone screen).   node dev/tests/battle_showcase_rec.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "/opt/npm-tools/node_modules/playwright");
const OUT = process.argv[2], SIDE = process.argv[3] || "ai"; fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });
let G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");

{ const a = "o.list.forEach(function (e) { o.by[e.id] = e; }); return o; }"; if (G.split(a).length !== 2) throw new Error("mkHeroHp changed"); G = G.replace(a, "o.list.forEach(function (e) { o.by[e.id] = e; var v = e.hp; Object.defineProperty(e, 'hp', { enumerable: true, get: function () { return v; }, set: function (x) { v = Math.max(x, e.max * 0.0001 > x ? e.max : x); } }); }); return o; }"); }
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
  await ctx.addInitScript(() => { const pn = performance.now.bind(performance), dn = Date.now.bind(Date), st = window.setTimeout.bind(window), si = window.setInterval.bind(window), ct = window.clearTimeout.bind(window), ci = window.clearInterval.bind(window), ra = window.requestAnimationFrame.bind(window), cr = window.cancelAnimationFrame.bind(window);
    let on = false, now = 0, d0 = 0, p0 = 0, id = 1e9, T = new Map(), R = new Map();
    window.__virt = () => { now = p0 = pn(); d0 = dn(); on = true; };
    performance.now = () => on ? now : pn(); Date.now = () => on ? Math.round(d0 + now - p0) : dn();
    window.setTimeout = (f, t, ...a) => { if (!on) return st(f, t, ...a); T.set(++id, { f, at: now + (+t || 0), a }); return id; }; window.setInterval = (f, t, ...a) => { if (!on) return si(f, t, ...a); T.set(++id, { f, at: now + (+t || 1), ev: Math.max(1, +t || 1), a }); return id; };
    window.clearTimeout = window.clearInterval = (i) => { T.delete(i); if (i < 1e9) { ct(i); ci(i); } }; window.requestAnimationFrame = (f) => { if (!on) return ra(f); R.set(++id, f); return id; }; window.cancelAnimationFrame = (i) => { R.delete(i); if (i < 1e9) cr(i); };
    window.__step = (ms) => { const end = now + ms; for (let g = 0; g < 5000; g++) { let k = null, b = null; T.forEach((x, i) => { if (x.at <= end && (!b || x.at < b.at)) { b = x; k = i; } }); if (!b) break; now = Math.max(now, b.at); if (b.ev) b.at += b.ev; else T.delete(k); try { typeof b.f === "function" && b.f(...b.a); } catch (e) { console.error(e); } } now = end; const q = [...R.values()]; R.clear(); q.forEach((f) => { try { f(now); } catch (e) { console.error(e); } }); }; });
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "bar" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Rec"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const E = process.env, cfg = { mine: (E.MINE || "tom,halo7,ironlily,kessa,roran").split(","), opp: (E.OPP || "aurek,caelum,bram,lyra,seraphine").split(","), a: E.SKIN_A || "blackwatch2", b: E.SKIN_B || "sanctum", fort: +(E.FORT || 3), weap: E.WEAP || "", weapB: E.WEAPB || "", name: E.NAME || "Valerius", fear: +(E.FEAR || 5) }; /* FEAR = Baelgor's skill level */
  await P.evaluate((c) => { c.mine.forEach((k) => { const h = game.state.heroes[k]; h.owned = true; h.level = 80; h.stars = 25; h.skillLevels = { conquest: [k === "baelgor" ? c.fear : 5, 5, 5], expedition: [1, 1, 1] }; });
    ecubeCfg.on = false; const sk = (id) => fsEnsure(FORTRESS_SKINS.find((x) => x.id === id)) || FORTRESS_SKINS.find((x) => x.id === id); sk(c.a); sk(c.b); fortressSkin = () => sk(c.a); arenaOpponentFortressSkin = () => sk(c.b);
    const ass = arenaSideStats; arenaSideStats = function () { const r = ass.apply(this, arguments); r.maxHp = Math.round(r.maxHp * c.fort); return r; };
    game.state.conquestRoster = c.mine.slice(); const wL = c.weap ? c.weap.split(",") : []; wL.forEach((w) => { game.state.weaponLevels[w] = 20; }); game.state.equippedWeapons = wL; setScreen("more", "arena"); }, cfg);
  await P.waitForTimeout(1500);
  const setup = () => P.evaluate((c) => { arenaView = "battle"; renderArena(); renderArenaSkillbar(); const hs = {}; c.opp.forEach((k) => { hs[k] = { owned: true, level: 80, stars: 25, skillLevels: { conquest: [5, 5, 5], expedition: [1, 1, 1] } }; });
    arenaOpponent.roster = c.opp; arenaOpponent.heroes = hs; const wO = {}; (c.weapB ? c.weapB.split(",") : []).forEach((w) => { wO[w] = 20; }); arenaOpponent.weapons = wO; arenaOpponent.esper = null; arenaOpponent.name = c.name; renderArena(); }, cfg);
  await setup(); await P.waitForTimeout(6000);
  await P.addStyleTag({ content: "#ksUpdate,.ks-update,#arenaCanvas ~ button,#arenaBack,[class*=backBtn],#arenaNewOpponentBtn,#arenaAttackBtn{visibility:hidden !important}" }); await P.evaluate(() => { [...document.querySelectorAll("body *")].forEach((e) => { if (e.children.length < 4 && /^(PERF|✨ New version)/.test((e.textContent || "").trim()) && getComputedStyle(e).position !== "static") e.style.display = "none"; }); });
  const box = await P.evaluate(() => { const r = document.getElementById("arenaCanvas").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); console.log("canvas box", JSON.stringify(box));
  await P.screenshot({ path: path.join(OUT, "before.png") });
  await P.evaluate(() => { __virt(); }); await P.evaluate((sd) => { __step(16); arenaNextSeed = "show|" + sd; document.getElementById("arenaAttackBtn").click(); }, E.SEED || "1");
  const FPS = +(E.FPS || 30), N = Math.round(+(E.SECS || 60) * FPS), log = [], t0 = Date.now(); let n = 0, endAt = -1;
  for (let t = 0; t < N; t++) {
    const st = await P.evaluate((ms) => { __step(ms); const H = arenaAnim.heroHp || {}, o = {}; Object.keys(H).forEach((k) => { o[k] = [Math.round(H[k].hp), H[k].ko ? 1 : 0]; }); return { h: o, run: typeof arenaBattleRunning !== "undefined" && !!arenaBattleRunning, f: [...document.querySelectorAll("#arenaPlayerHpText,#arenaAiHpText,.arena-hp-text")].map((x) => x.textContent).join(" ") }; }, 1000 / FPS);
    if (E.NOSHOT) n++; else await P.screenshot({ path: path.join(OUT, "frames", String(n++).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 92, clip: E.FULL ? undefined : E.CROP ? { x: box.x, y: box.y + 192, width: 430, height: 242 } : box });
    log.push(st); if (!st.run && t > FPS * 2 && endAt < 0) endAt = t; if (endAt >= 0 && t > endAt + FPS * 3) break;
  }
  fs.writeFileSync(path.join(OUT, "log.json"), JSON.stringify(log)); console.log("frames", n, "end", endAt / FPS, "sec real", Math.round((Date.now() - t0) / 1000), "kos", log.reduce((a, x) => a + Object.values(x.h).filter((v) => v[1]).length, 0), "log", (await P.evaluate(() => (document.getElementById("arenaLog") || {}).textContent || "")).slice(0, 120), "errors", errs.filter((x) => !/net::ERR/.test(x)).slice(0, 5));
  console.log(JSON.stringify(log[Math.min(log.length - 1, 600)].h));
  await b.close();
})();
