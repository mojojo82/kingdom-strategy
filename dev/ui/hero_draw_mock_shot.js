/* Pictures of the Hero Draw mockup (dev/ui/hero_draw_mock.js). node dev/ui/hero_draw_mock_shot.js OUTDIR KEY.png HALL.jpg THRONE.jpg */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require("../tests/fnrunner.js")(store), today = Math.floor(Date.now() / 864e5), out = {}, ok = (n, c, x) => { out[n] = c ? "ok" : "FAIL " + JSON.stringify(x); if (!c) process.exitCode = 1; };
const start = (n, v) => { store["envs/test/config/so"] = { start: { "*": { day: today - n, v: v || 1 } } }; };
(async () => {
  store["envs/test/bots/config"] = { on: true, startAt: 1 }; store["envs/test/bots/index"] = { list: Array.from({ length: 90 }, (_, i) => ({ o: "bot_q" + i, n: ["Mika", "Rusty", "Nova", "Pine", "Bram"][i % 5] + "_" + i, t: i % 3 ? "TIDE" : "", tier: i % 4 })) }; start(0);
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], ctx = await b.newContext({ viewport: { width: 430, height: +(process.env.H || 932) }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); }); await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require("../tests/siteroute.js")(G)); await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" })); await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 }); await P.fill("#ksE", "so" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  const shot = (n) => P.screenshot({ path: path.join(OUT, "so_" + n + ".png") }), W = (ms) => P.waitForTimeout(ms), ev = (f, a) => P.evaluate(f, a);
  const d = (f, m) => "data:image/" + m + ";base64," + fs.readFileSync(f).toString("base64"); await P.addScriptTag({ content: "var __KEY=" + JSON.stringify(d(process.argv[3], "png")) + ",__HALL=" + JSON.stringify(d(process.argv[4], "jpeg")) + ",__THRONE=" + JSON.stringify(d(process.argv[5], "jpeg")) + ";" + fs.readFileSync(path.join(ROOT, "dev/ui/hero_draw_mock.js"), "utf8") });
  for (const v of ["main", "rates", "result"]) { await ev((v) => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); heroDrawMock(v); }, v); await W(1200); await shot("hd_" + v); }
  console.log(errs.slice(0, 4)); await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
