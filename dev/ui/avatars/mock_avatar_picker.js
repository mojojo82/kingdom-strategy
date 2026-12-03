/* Mockup (Harley 4 Dec: "we need to make up some blank/default avatars that people can choose from"): a "Choose avatar" window on the real game,
   Research look, with one set of default pictures (art/originals/ui/avatars/<SET>/*.webp) + "Upload your own photo". MOCKUP ONLY - nothing is in
   the game. Headless 430x932 @3x, NOT a phone.   node dev/ui/avatars/mock_avatar_picker.js OUT.png SET [PICK]   (SET = A or B, PICK = 1..16) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/avpick.png", SET = process.argv[3] || "B", PICK = +(process.argv[4] || 3);
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const DIR = path.join(ROOT, "art/originals/ui/avatars", SET), pics = fs.readdirSync(DIR).filter((f) => /\.webp$/.test(f)).sort().map((f) => "data:image/webp;base64," + fs.readFileSync(path.join(DIR, f)).toString("base64"));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage();
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "avp" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner").forEach((e) => e.remove()); openGovProfile(); }); await P.waitForTimeout(1500);
  await P.evaluate(({ pics, PICK }) => {
    const st = document.createElement("style"); st.textContent = `
#avPick { position:fixed; inset:0; z-index:2147483000; display:flex; flex-direction:column; background:#0e1a33; font-family:var(--bodyfont,system-ui); color:#4a2a10; }
#avPick .pg { flex:1; min-height:0; overflow:auto; margin:8px 6px calc(env(safe-area-inset-bottom,0px) + 8px); background:#f4d5a7; border:3px solid #e3a43a; border-radius:12px; box-shadow:0 0 0 2px #7a4a18, inset 0 0 0 1.5px #fff6dc; padding:12px 12px 16px; }
#avPick .top { display:flex; align-items:center; gap:14px; background:#fff6e6; border:2.5px solid #e3a43a; border-radius:12px; box-shadow:0 0 0 1.5px #7a4a18, inset 0 0 0 1.5px #fff6dc; padding:10px 12px; }
#avPick .cur { position:relative; width:84px; height:84px; flex:none; }
#avPick .cur img.p { position:absolute; inset:12px; width:60px; height:60px; object-fit:cover; border-radius:9px; }
#avPick .cur .fr { position:absolute; inset:0; width:84px; height:84px; object-fit:contain; pointer-events:none; }
#avPick .top b { display:block; font-family:'KS Title','Lilita One',sans-serif; font-weight:400; font-size:20px; color:#4a2a10; }
#avPick .top small { display:block; margin-top:3px; font-size:12.5px; font-weight:800; color:#7a5530; }
#avPick .rib { position:relative; margin:14px auto 10px; width:78%; text-align:center; font-family:'KS Title','Lilita One',sans-serif; font-size:17px; color:#fff; text-shadow:0 1.5px 0 #0b3a44, 0 0 3px #0b3a44; background:#5bcfe0; padding:4px 0 5px; clip-path:polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%); }
#avPick .grid { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:9px; }
#avPick .grid button { position:relative; padding:0; aspect-ratio:1; border-radius:12px; border:2.5px solid #e3a43a; box-shadow:0 0 0 1.5px #7a4a18; overflow:hidden; background:#fff6e6; cursor:pointer; }
#avPick .grid button img { width:100%; height:100%; object-fit:cover; display:block; }
#avPick .grid button.on { border-color:#1f8fbf; box-shadow:0 0 0 3px #0f5a80, 0 0 12px rgba(31,143,191,.6); }
#avPick .grid button.on::after { content:"✓"; position:absolute; right:4px; bottom:4px; width:22px; height:22px; border-radius:50%; background:#1f8fbf; color:#fff; font:900 14px/22px system-ui; text-align:center; box-shadow:0 0 0 2px #fff; }
#avPick .up { display:flex; align-items:center; gap:10px; background:#fff6e6; border:2.5px dashed #b08a5a; border-radius:12px; padding:10px 12px; font-weight:900; font-size:15px; color:#4a2a10; }
#avPick .up i { font-style:normal; font-size:26px; } #avPick .up small { display:block; font-size:12px; font-weight:800; color:#7a5530; }
#avPick .btns { display:flex; justify-content:center; margin-top:14px; } #avPick .btns .ks-btn { min-width:52%; }
`; document.head.appendChild(st);
    const w = document.createElement("div"); w.id = "avPick";
    const fr = Object.keys(AVATAR_FRAME_ART)[0];
    w.appendChild(ksBarEl("Avatar", "", () => {}));
    const pg = document.createElement("div"); pg.className = "pg";
    pg.innerHTML = '<div class="top"><div class="cur"><img class="p" src="' + pics[PICK - 1] + '">' + "</div><div><b>Harley</b><small>Pick a picture, or use your own photo.</small></div></div>"
      + '<div class="rib">Default avatars</div><div class="grid">' + pics.map((s, i) => '<button class="' + (i === PICK - 1 ? "on" : "") + '"><img src="' + s + '"></button>').join("") + "</div>"
      + '<div class="rib">Your own picture</div><div class="up"><i>📷</i><div>Upload a photo<small>Zoom and move it to fit, like now</small></div></div>'
      + '<div class="btns"><button class="ks-btn">Save</button></div>';
    w.appendChild(pg); document.body.appendChild(w);
  }, { pics, PICK });
  await P.waitForTimeout(1200); await P.screenshot({ path: OUT }); await b.close(); console.log("saved", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
