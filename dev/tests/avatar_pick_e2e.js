/* v2022 (Harley: default avatars, set A): headless 430x932 @3x, NOT a phone. Profile -> tap the avatar -> the picker (16 pictures load) -> pick one
   -> Save -> it becomes the avatar (a 256 px picture, same as an upload), the picker closes, it is ticked next time; "Upload a photo" still opens
   the file chooser. Saves shots.  node dev/tests/avatar_pick_e2e.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/avatar_pick";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "avt" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const clean = () => P.evaluate(() => document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner").forEach((e) => e.remove()));
  fs.mkdirSync(OUT, { recursive: true });
  await P.evaluate(() => openGovProfile()); await P.waitForTimeout(1200);
  await P.click("#gpAvatar"); await P.waitForTimeout(2500); await clean();
  console.log("picker:", JSON.stringify(await P.evaluate(() => { const w = document.getElementById("avPick"); const im = [...w.querySelectorAll(".avp-grid img")]; return { open: !!w, pictures: im.length, loaded: im.filter((i) => i.complete && i.naturalWidth > 0).length, save: w.querySelector("[data-avp='save']").disabled ? "off" : "on" }; })));
  await P.screenshot({ path: path.join(OUT, "1_picker.png") });
  await P.click("#avPick .avp-grid button[data-i='4']"); await P.waitForTimeout(400); await P.screenshot({ path: path.join(OUT, "2_picked.png") });
  await P.click("#avPick [data-avp='save']"); await P.waitForTimeout(1500);
  console.log("saved:", JSON.stringify(await P.evaluate(() => { const a = getAvatar() || ""; return { closed: !document.getElementById("avPick"), avatar: a.slice(0, 22), kb: Math.round(a.length * 0.75 / 1024), header: (document.getElementById("avatarImg").src || "") === a, def: localStorage.getItem(AVATAR_KEY + "__def") }; })));
  await clean(); await P.screenshot({ path: path.join(OUT, "3_profile_after.png") });
  await P.click("#gpAvatar"); await P.waitForTimeout(800);
  console.log("ticked next time:", await P.evaluate(() => { const on = document.querySelector("#avPick .avp-grid button.on"); return on ? on.getAttribute("data-i") : "none"; }));
  const [fc] = await Promise.all([P.waitForEvent("filechooser", { timeout: 5000 }).catch(() => null), P.click("#avPick [data-avp='upload']")]);
  console.log("upload opens the file chooser:", !!fc);
  await P.evaluate(() => avpClose());
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
