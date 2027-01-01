/* How much do weapons decide an Arena fight? Lv80 5* heroes skills 5, full fortress research both sides. EXCL=hanzo,ironlily (default). Run: PW_PATH=playwright CHROME_PATH=... node dev/balance/weapons_impact.js */
const fs = require("fs"), path = require("path");
const ROOT = require("path").join("/home/claude/kingdom-strategy"), OUTD = __dirname + "/results";
const { chromium } = require("playwright");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), GAME = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(GAME));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 120000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "sc" + Date.now() + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "PipTest"); await P.click("#ksGo"); await P.waitForTimeout(5000);
  await P.evaluate(() => { const st = game.state; ["caelum", "kessa", "lyra"].forEach((k) => { st.heroes[k].owned = true; st.heroes[k].level = 40; st.heroes[k].skillLevels = { conquest: [3, 5, 3], expedition: [1, 1, 1] }; }); st.conquestRoster = ["caelum", "kessa", "lyra"]; document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("more", "arena"); });
  await P.waitForTimeout(3000);
  if (process.env.SKIPR) await P.evaluate(() => { ARENA_MELEE_BASIC_SKIPS_RANGED = true; });
  await P.evaluate((ex) => { window.__EXCL = ex; }, process.env.EXCL || "hanzo,ironlily"); if (process.env.OLDARENA) await P.evaluate(() => { ARENA_BASIC_MULT_ON = false; });
  if (process.env.MULT) await P.evaluate((m) => { ARENA_MELEE_ATK_MULT = m; }, +process.env.MULT);
  await P.waitForTimeout(3000);
  await P.screenshot({path:"/tmp/mechw/sh0.png"}); for (const [nm, a, e, cap] of [["mecha_now","mecha","mecha",0],["normal","blacktide","blackwatch2",0],["mix","blackwatch2","mecha",0]].filter(x=>x[0]===process.argv[2])) {
   await P.evaluate(([a,e,cap,opt]) => { window.__OPT = opt; const st = game.state, R = ["gareth","kessa","torvald"]; R.forEach(k => { st.heroes[k].owned = true; st.heroes[k].level = 38; });
    hexShieldCfg.shape = "sphere"; st.equippedWeapons = ["hex_shield"]; st.weaponLevels.hex_shield = 50; ARENA_HP_MULT = 50; const S = id => FORTRESS_SKINS.find(s => s.id === id);
    window.__opt = window.__OPT; if (!window.__d0) window.__d0 = drawDefFx;
  const el = (c,x,y,rx,ry,a0,a1) => { c.beginPath(); c.ellipse(x,y,rx,ry,0,a0,a1); };
  drawDefFx = (c,k,b,s,n,d,v) => { const on = k === "aA" || k === "aP", O = window.__OPT; __d0(c,k,b,Object.assign({}, s, { dome: on && !O }),n,d,v); if (!on || !O || !b) return;
    const cx = b.x + b.sw/2, base = b.y + b.sh*.97, D = b.dir, R = 104, cy = b.y + b.sh*.5; c.save();
    if (O === "A") { /* same-size gold dome */ const ry = 92; el(c,cx,base,R,ry,Math.PI,2*Math.PI); c.closePath(); let g = c.createRadialGradient(cx,base-ry*.3,8,cx,base-ry*.2,R); g.addColorStop(0,"rgba(255,190,90,.02)"); g.addColorStop(.75,"rgba(255,170,60,.10)"); g.addColorStop(1,"rgba(255,205,110,.34)"); c.fillStyle = g; c.fill(); c.globalCompositeOperation = "lighter"; c.strokeStyle = "rgba(255,190,80,.9)"; c.lineWidth = 2.2; el(c,cx,base,R,ry,Math.PI,2*Math.PI); c.stroke(); }
    if (O === "B") { /* curved front shield: only the side facing the enemy */ const mid = D > 0 ? 0 : Math.PI, sp = .95, r0 = 100, r1 = 112; c.beginPath(); c.arc(cx,cy,r1,mid-sp,mid+sp); c.arc(cx,cy,r0,mid+sp,mid-sp,true); c.closePath(); c.fillStyle = "rgba(255,170,50,.38)"; c.fill(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; [[r1,2.6,"rgba(255,205,110,.95)"],[r0,1.2,"rgba(255,225,160,.6)"]].forEach(q => { c.strokeStyle = q[2]; c.lineWidth = q[1]; c.beginPath(); c.arc(cx,cy,q[0],mid-sp,mid+sp); c.stroke(); }); c.strokeStyle = "rgba(255,215,130,.55)"; c.lineWidth = 1.2; for (let i=-4;i<=4;i++) { const a = mid+i*sp/4.6; c.beginPath(); c.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0); c.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1); c.stroke(); } }
    if (O === "C") { /* floating gold plates */ const mid = D > 0 ? 0 : Math.PI, N = 5; for (let i=0;i<N;i++) { const a = mid+(i-(N-1)/2)*.42, r = 110+Math.sin(n*2+i)*1.5, x = cx+Math.cos(a)*r, y = cy+Math.sin(a)*r; c.save(); c.translate(x,y); c.rotate(a); c.beginPath(); for (let q=0;q<6;q++) { const t = Math.PI/6+q*Math.PI/3; c.lineTo(Math.cos(t)*9,Math.sin(t)*23); } c.closePath(); const g = c.createLinearGradient(-9,0,9,0); g.addColorStop(0,"rgba(255,170,50,.30)"); g.addColorStop(1,"rgba(255,215,120,.70)"); c.fillStyle = g; c.fill(); c.strokeStyle = "rgba(255,225,150,.95)"; c.lineWidth = 1.8; c.lineJoin = "round"; c.stroke(); c.restore(); } }
    c.restore(); };
  fortressSkin = () => S(a); arenaOpponentFortressSkin = () => S(e); const h = {}; R.forEach(k => h[k] = { owned: true, level: 38, stars: 5, skillLevels: { conquest: [3,3,3], expedition: [3,3,3] } });
    arenaOpponent = { name: "Test", townhallLevel: 16, roster: R, heroes: h, fortressTech: {}, bonus: { atk:0,hp:0,def:0,skill:0 }, weapons: { hex_shield: 50 }, esper: null, points: 100 }; setScreen("more","arena"); document.querySelectorAll(".ks-update,#ksUpdate").forEach(x=>x.remove()); renderArenaBattleScreen(); document.getElementById("arenaAttackBtn").click(); }, [a,e,cap,process.argv[3]]);
   await P.waitForTimeout(4500); console.log(nm, JSON.stringify(await P.evaluate(() => Object.entries(hexShieldSets).map(([k,s]) => [k, s.live, s.R])))); await P.screenshot({ path: "/tmp/mechw/g_" + process.argv[3] + "_" + nm + ".png", clip: await P.evaluate(() => { const r = document.querySelector(".arena-stage").getBoundingClientRect(); return { x: 0, y: r.top, width: 430, height: r.height }; }) }); }
  console.log(errs.slice(0,4)); await b.close(); })();