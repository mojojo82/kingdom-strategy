/* Frost Gate V portal ideas - performance with 10 gates on screen (Harley 3 Dec: "Do any of these hit performance harder than the others?
   A good measure for me would be 10 of these on screen at once"). Headless Chromium, 430x932 @3x, NOT a phone: the gates at map zoom 1.0 (127 css px),
   each idea played the way the game plays the Royal Castle II flags (a flip-book strip moved with a CSS steps() translate = compositor only).
   Measures, per idea, over 8 s: frames drawn, main-thread busy time, and the whole browser's CPU time (all its processes, from /proc).
   node dev/skins/portal_bench.js BOOKS_DIR (from portal_flipbooks.py) */
const fs = require("fs"), path = require("path"), os = require("os");
const { chromium } = require(process.env.PW_PATH || "playwright");
const DIR = path.resolve(process.argv[2]), J = JSON.parse(fs.readFileSync(path.join(DIR, "portal-flipbooks.json"), "utf8"));
const PIC = path.resolve(__dirname, "../../test/assets/city-skins-frostgate5-53104d32.webp"), ZOOM = +(process.env.ZOOM || 1.0), N = +(process.env.N || 10);
const b64 = (f) => "data:image/webp;base64," + fs.readFileSync(f).toString("base64");
function page(idea) {
  const W = J.pic[0], H = J.pic[1], cw = W / 3 * ZOOM / 2.5, ch = cw * H / W, I = idea && J.ideas[idea];
  let h = '<!doctype html><meta name=viewport content="width=device-width"><style>body{margin:0;background:#8c9b3e;overflow:hidden}.b{position:absolute}.b>img{width:100%;display:block}.p{position:absolute;overflow:hidden}.p>img{position:absolute;left:0;top:0;height:100%;max-width:none;animation:w ' + (I ? I.dur : 3) + 's steps(' + (I ? I.n : 1) + ') infinite}@keyframes w{from{transform:translateX(0)}to{transform:translateX(-100%)}}</style>';
  const pic = b64(PIC), strip = I ? b64(path.join(DIR, I.file)) : "";
  for (let i = 0; i < N; i++) {
    const x = 6 + (i % 3) * (cw + 8) + ((i / 3 | 0) % 2) * cw * 0.3, y = 10 + (i / 3 | 0) * (ch * 0.78);
    h += '<div class=b style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + cw.toFixed(1) + 'px"><img src="' + pic + '">';
    if (I) h += '<span class=p style="left:' + (I.x / W * 100).toFixed(3) + '%;top:' + (I.y / H * 100).toFixed(3) + '%;width:' + (I.w / W * 100).toFixed(3) + '%;height:' + (I.h / H * 100).toFixed(3) + '%"><img src="' + strip + '" style="width:' + (I.n * 100) + '%;animation-delay:-' + ((i * 0.37) % 1 * I.dur).toFixed(2) + 's"></span>';
    h += "</div>";
  }
  return h + "<script>window.__f=0;(function t(){window.__f++;requestAnimationFrame(t)})()</script>";
}
function cpu(tag) { /* total CPU seconds of this browser: the process whose command line carries our profile dir + all its descendants */
  const procs = {}; for (const p of fs.readdirSync("/proc")) { if (!/^\d+$/.test(p)) continue; try { const st = fs.readFileSync("/proc/" + p + "/stat", "utf8").split(") ")[1].split(" ");
    procs[p] = { ppid: st[1], t: (+st[11] + +st[12]) / 100, cmd: fs.readFileSync("/proc/" + p + "/cmdline", "utf8") }; } catch (e) {} }
  const roots = new Set(Object.keys(procs).filter((p) => procs[p].cmd.indexOf(tag) >= 0)); let grew = true;
  while (grew) { grew = false; for (const p in procs) if (!roots.has(p) && roots.has(procs[p].ppid)) { roots.add(p); grew = true; } }
  let s = 0; roots.forEach((p) => { s += procs[p].t; }); return s;
}
(async () => {
  const out = [];
  for (const idea of [null, "vortex", "ripples", "liquid", "crackle"]) {
    const tag = fs.mkdtempSync(path.join(os.tmpdir(), "pbench-"));
    const ctx = await chromium.launchPersistentContext(tag, { args: ["--no-sandbox"], viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
    const P = ctx.pages()[0] || await ctx.newPage(); const cdp = await ctx.newCDPSession(P); await cdp.send("Performance.enable");
    await P.setContent(page(idea)); await P.waitForTimeout(2500);
    const m0 = (await cdp.send("Performance.getMetrics")).metrics, f0 = await P.evaluate(() => window.__f), c0 = cpu(tag), t0 = Date.now();
    await P.waitForTimeout(8000);
    const m1 = (await cdp.send("Performance.getMetrics")).metrics, f1 = await P.evaluate(() => window.__f), c1 = cpu(tag), dt = (Date.now() - t0) / 1000;
    const g = (m, k) => (m.find((x) => x.name === k) || {}).value || 0;
    out.push({ idea: idea || "still (no animation)", fps: +((f1 - f0) / dt).toFixed(1), mainThreadBusyPct: +((g(m1, "TaskDuration") - g(m0, "TaskDuration")) / dt * 100).toFixed(1), browserCpuPct: +((c1 - c0) / dt * 100).toFixed(1),
      stripKB: idea ? J.ideas[idea].kb : 0, stripMemMB: idea ? J.ideas[idea].decodedMB : 0 });
    await ctx.close(); fs.rmSync(tag, { recursive: true, force: true });
    if (process.env.SHOT && idea) { /* nothing */ }
  }
  console.table(out); console.log(JSON.stringify({ zoom: ZOOM, gates: N, results: out }));
})().catch((e) => { console.error(e); process.exit(1); });
