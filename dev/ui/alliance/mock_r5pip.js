/* v2020 mockup (Harley 3 Dec: "instead of a crown come up with ideas for an r5 member pip. Use gpt. Potentially the pip will be displayed under their
   avatar"): the 9 ChatGPT ideas (art/originals/ui/r5pip/cut/pip1..9.png) drawn under the leader's picture on the real Members window, crown removed.
   MOCKUP ONLY. Headless 430x932 @3x, NOT a phone.  node dev/ui/alliance/mock_r5pip.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/r5pip";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PIPS = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => "data:image/png;base64," + fs.readFileSync(path.join(ROOT, "art/originals/ui/r5pip/cut/pip" + i + ".png")).toString("base64"));
const AVD = path.join(ROOT, "dev/ui/alliance/avatars"), avs = fs.readdirSync(AVD).filter((f) => /\.webp$/.test(f)).sort().map((f) => "data:image/webp;base64," + fs.readFileSync(path.join(AVD, f)).toString("base64"));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(100); return call(fn, d, a); });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage();
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "pip" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1200);
  await P.evaluate(async () => {
    const aid = "stwd_test", names = ["Mateo", "Lucky_King3", "Yuki07", "Missy", "Anaxo"], ranks = [5, 4, 4, 3, 3];
    await cloudDb.doc(allyPath("alliances/" + aid)).set({ name: "Stormwind", tag: "STWD", leader: "bot_pp_0", joinMode: "approval", minPower: 200000, minTH: 3, memberCount: names.length, createdAt: Date.now() });
    for (let i = 0; i < names.length; i++) { await cloudDb.doc(allyPath("alliances/" + aid + "/members/bot_pp_" + i)).set({ rank: ranks[i], name: names[i], power: Math.round(416000 - i * 22000), th: 7 - (i % 3) });
      await cloudDb.doc(allyPath("alliances/" + aid + "/seen/bot_pp_" + i)).set({ t: Date.now() - [3, 30, 200, 1500, 4][i] * 60000 }); }
  });
  for (let i = 0; i < 6; i++) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(250); }
  await P.evaluate((avs) => { const fr = Object.keys(AVATAR_FRAME_ART); for (let i = 0; i < 5; i++) ownerProfileCache["bot_pp_" + i] = { name: null, avatar: avs[(i * 5) % avs.length], frame: i === 0 ? fr[0] : null, at: Date.now() + 1e9 }; }, avs);
  await P.evaluate(() => amOpen("stwd_test")); await P.waitForTimeout(2500);
  fs.mkdirSync(OUT, { recursive: true });
  await P.addStyleTag({ content: "html body #amWin .am-m.lead .am-crown{display:none!important} html body #amWin .am-m.lead .am-avz{height:100px} html body #amWin .am-m.lead .am-av{top:16px}"
    + " html body #amWin .mk-pip{position:absolute;left:50%;top:62px;transform:translateX(-50%);width:66px;height:34px;object-fit:contain;z-index:3;filter:drop-shadow(0 1.5px 1px rgba(60,30,0,.45))}"
    + " html body #amWin .am-m.lead{padding-right:14px}" });
  for (let i = 0; i < PIPS.length; i++) {
    await P.evaluate((src) => { clearInterval(AMW.t); const z = document.querySelector("#amWin .am-m.lead .am-avz"); let im = z.querySelector(".mk-pip"); if (!im) { im = document.createElement("img"); im.className = "mk-pip"; z.appendChild(im); } im.src = src; }, PIPS[i]);
    await sleep(300); await (await P.$("#amWin .am-m.lead")).screenshot({ path: path.join(OUT, "lead_pip" + (i + 1) + ".png") });
  }
  await P.screenshot({ path: path.join(OUT, "members_pip9.png") });
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
