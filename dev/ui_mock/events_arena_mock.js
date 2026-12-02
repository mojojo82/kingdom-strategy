/* UI mockup pass (Harley, 2 Dec 2026): his four ChatGPT mockups (Arena ladder, Event Shop, Daily Missions, Featured Hero Week) rebuilt in the REAL game
   page with the game's own parts (dev/ui_mock/rp_skin.css + rp_skin.js, injected at runtime - test/index.html is not changed). Sample progress like his
   mockups. Headless phone 430x932 @2x (= the mockups' 860 px width), Blue UI - NOT a phone.
   Writes OUTDIR/mine_<screen>.png (phone screen), mine_<screen>_full.png (whole page), cmp_<screen>.png (ChatGPT | mine) and cmp_all.png.
   node dev/ui_mock/events_arena_mock.js OUTDIR [CHATGPT_DIR with arena.png shop.png daily.png fhw.png] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || ".", GPT = process.argv[3]; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const CSS = fs.readFileSync(path.join(__dirname, "rp_skin.css"), "utf8"), JS = fs.readFileSync(path.join(__dirname, "rp_skin.js"), "utf8");
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "mk" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setUiSkin("blue"); });
  await P.waitForTimeout(1500);
  await P.addStyleTag({ content: CSS }); await P.evaluate(JS); await P.evaluate(() => { mkSample(); mkBarSnap(); }); await P.waitForTimeout(800);
  const shots = [];
  const full = async (name, sel) => { /* the whole page: grow the window to the content's height */
    const h = await P.evaluate((sel) => { const s = document.querySelector(sel); return Math.ceil(932 + s.scrollHeight - s.clientHeight); }, sel);
    await P.setViewportSize({ width: 430, height: Math.min(4000, h) }); await P.waitForTimeout(600); await P.screenshot({ path: path.join(OUT, "mine_" + name + "_full.png") }); await P.setViewportSize({ width: 430, height: 932 }); await P.waitForTimeout(300); };
  for (const [name, tab] of [["fhw", "fhw"], ["shop", "shop"], ["daily", "daily"]]) {
    await P.evaluate((t) => { evWinClose(); mkEvents(t); }, tab); await P.waitForTimeout(1800);
    await P.screenshot({ path: path.join(OUT, "mine_" + name + ".png") }); shots.push(name); await full(name, "#evWin .evw-body");
  }
  await P.evaluate(() => evWinClose());
  await P.evaluate(() => mkArena()); await P.waitForTimeout(2500); await P.screenshot({ path: path.join(OUT, "mine_arena.png") }); shots.push("arena");
  console.log("ERRORS", errs.length, errs.slice(0, 5)); await b.close();
  if (GPT) { /* side by side: ChatGPT | mine */
    const { execFileSync } = require("child_process");
    execFileSync("python3", ["-c", `
import sys
from PIL import Image, ImageDraw, ImageFont
G, O = sys.argv[1], sys.argv[2]
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
cols = []
for k in ['arena', 'shop', 'daily', 'fhw']:
    a = Image.open(f'{G}/{k}.png').convert('RGB').resize((860, 1864)); m = Image.open(f'{O}/mine_{k}.png').convert('RGB').resize((860, 1864))
    c = Image.new('RGB', (860 * 2 + 30, 1864 + 60), (14, 26, 51)); d = ImageDraw.Draw(c)
    d.text((300, 12), 'ChatGPT mockup', fill=(255, 220, 150), font=F); d.text((860 + 30 + 250, 12), 'Real game parts', fill=(150, 230, 255), font=F)
    c.paste(a, (0, 60)); c.paste(m, (890, 60)); c.save(f'{O}/cmp_{k}.png'); cols.append(c)
`, GPT, OUT]);
  }
})().catch((e) => { console.error(e); process.exit(1); });
