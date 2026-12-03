/* Alliance hub redesign + member page mockup (Harley 3 Dec 2026: "mockup how the member page actually looks along with a redesign of the main alliance
   hub", reference: another game's guild hub + members popup). MOCKUP ONLY - static HTML drawn inside the real TEST page (its fonts, title bar, tabs,
   buttons, the v2015 Members window styles) in the Research look. Headless 430x932 @3x, NOT a phone.  node dev/ui/alliance/mock_alliance.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/ally_mock";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const CSS = `
#amWin .vw-tabs { flex:none; display:flex; gap:5px; padding:8px 8px 0; } #amWin .vw-tabs .sk-tab { flex:1 1 0; min-width:0; padding:9px 4px 7px; font-size:15px; position:relative; }
#amWin .vw-tabs .sk-tab .mk-dot { position:absolute; top:3px; right:4px; min-width:18px; height:18px; border-radius:9px; background:#e2462f; color:#fff; font:900 11px/18px system-ui,sans-serif; box-shadow:0 0 0 1.5px #fff; }
#amWin .mk-lead { display:flex; align-items:center; gap:6px; margin-top:4px; font-size:13px; font-weight:800; color:#4a2a10; } #amWin .mk-lead b { font-weight:900; }
#amWin .mk-chat { width:26px; height:22px; border-radius:7px; border:0; background:#2f7fbf; color:#fff; font-size:12px; box-shadow:0 0 0 1.5px #10466e, inset 0 1px 0 #7cc4ff; }
#amWin .mk-ann { padding:9px 11px; } #amWin .mk-ann .h { display:flex; align-items:center; justify-content:space-between; font-family:'KS Title','Lilita One',sans-serif; font-size:15px; color:#7a4a18; }
#amWin .mk-ann .h span { font-size:13px; color:#2f7fbf; font-family:var(--bodyfont,system-ui); font-weight:900; } #amWin .mk-ann p { margin:4px 0 0; font-size:13px; font-weight:700; line-height:1.35; color:#4a2a10; }
#amWin .mk-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:8px; margin:0 2px 6px; }
#amWin .mk-t { position:relative; display:flex; align-items:center; gap:9px; min-width:0; background:#eecea7; border:2.5px solid #e3a43a; border-radius:12px; box-shadow:0 0 0 1.5px #7a4a18, inset 0 0 0 1.5px #fff6dc; padding:8px 8px; }
#amWin .mk-t .ic { flex:none; width:46px; height:46px; border-radius:50%; background:radial-gradient(circle at 50% 35%, #3d62b8, #14295a 70%); box-shadow:0 0 0 2.5px #e3a43a, 0 0 0 4px #7a4a18; display:flex; align-items:center; justify-content:center; font-size:25px; }
#amWin .mk-t .ic img { width:40px; height:40px; object-fit:contain; }
#amWin .mk-t .tx { min-width:0; } #amWin .mk-t .tx b { display:block; font-family:'KS Title','Lilita One',sans-serif; font-weight:400; font-size:16px; line-height:1.05; color:#4a2a10; }
#amWin .mk-t .tx small { display:block; margin-top:3px; font-size:11.5px; font-weight:900; color:#7a5530; } #amWin .mk-t .tx small.live { color:#c0392b; } #amWin .mk-t .tx small.ok { color:#2f6a1e; }
#amWin .mk-t .bd { position:absolute; top:-7px; right:-5px; min-width:20px; height:20px; border-radius:10px; background:#e2462f; color:#fff; font:900 12px/20px system-ui,sans-serif; text-align:center; box-shadow:0 0 0 1.5px #fff; }
#amWin .mk-t.r4 { border-style:dashed; } #amWin .mk-r4 { font-size:10px; font-weight:900; color:#9a6418; }
#amWin .mk-leave { display:block; margin:12px auto 4px; padding:7px 22px; border-radius:10px; border:2px solid #b5503a; background:#f4d5a7; color:#a3381f; font-weight:900; font-size:13px; }
#amWin .mk-shead { display:flex; justify-content:space-between; align-items:center; gap:8px; margin:2px 2px 8px; padding:7px 10px; border-radius:10px; background:#eecea7; border:2px solid #e3a43a; box-shadow:0 0 0 1px #7a4a18; font-size:13px; font-weight:800; color:#4a2a10; }
#amWin .mk-shead .on { color:#2f6a1e; } #amWin .mk-shead .pw-ico { width:15px; height:15px; vertical-align:-2px; }
#amWin .am-av { position:relative; } #amWin .am-av img { object-position:50% 12%; }
#amWin .mk-st { display:block; font-size:11px; font-weight:800; color:#8a6a45; } #amWin .mk-st.on { color:#2f6a1e; }
#amWin .mk-st.on::before { content:""; display:inline-block; width:8px; height:8px; border-radius:50%; background:#3ccf4e; box-shadow:0 0 0 1.5px #fff; margin-right:4px; vertical-align:0; }
#amWin .am-m .mk-rk { position:absolute; left:-4px; bottom:-5px; font:900 10px/14px system-ui,sans-serif; color:#fff; background:#7a4a18; border-radius:5px; padding:0 4px; box-shadow:0 0 0 1px #ffe08a; }
#amWin .am-m.lead .am-av img.mk-fr { position:absolute; max-width:none; object-fit:fill; border-radius:0; pointer-events:none; z-index:2; }
#amWin .mk-note { margin:10px 4px 2px; padding:7px 9px; border-radius:9px; border:1.5px dashed #2f7fbf; background:#e6f1fb; font-size:11.5px; font-weight:800; color:#1f4f7a; line-height:1.35; }
#mkSheet { position:absolute; inset:0; z-index:5; display:flex; align-items:center; justify-content:center; background:rgba(4,10,22,.62); padding:16px; box-sizing:border-box; }
#mkSheet .vb-card { width:100%; max-width:340px; background:#f4d5a7; border:3px solid #e3a43a; border-radius:14px; box-shadow:0 0 0 2px #7a4a18, inset 0 0 0 1.5px #fff6dc; color:#4a2a10; padding:12px; box-sizing:border-box; }
#mkSheet .mk-who { display:flex; align-items:center; gap:10px; } #mkSheet .mk-who .am-av { width:64px; height:64px; border-radius:12px; overflow:hidden; box-shadow:0 0 0 2.5px #e3a43a, 0 0 0 4px #7a4a18; flex:none; }
#mkSheet .mk-who img { width:100%; height:100%; object-fit:cover; object-position:50% 12%; } #mkSheet .mk-who b { font-family:'KS Title','Lilita One',sans-serif; font-weight:400; font-size:21px; display:block; }
#mkSheet .mk-who small { display:block; font-size:12.5px; font-weight:800; color:#7a5530; margin-top:2px; } #mkSheet .pw-ico { width:15px; height:15px; vertical-align:-2px; }
#mkSheet .mk-acts { display:grid; grid-template-columns:1fr 1fr; gap:7px; margin-top:12px; } #mkSheet .mk-acts .ks-btn { padding:9px 4px; font-size:14px; }
#mkSheet .mk-acts .ks-btn.dz { grid-column:1 / -1; background:linear-gradient(#ef8a6a,#c9553a) !important; border-color:#8a2f1c !important; box-shadow:0 0 0 2px #6e2414, inset 0 1px 0 #ffc2ad !important; }
#mkSheet .mk-sub { margin-top:8px; font-size:11px; font-weight:800; color:#7a5530; text-align:center; }
`;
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
  await P.fill("#ksE", "mk" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1200);
  fs.mkdirSync(OUT, { recursive: true });
  const shot = async (name, html, opts) => {
    await P.evaluate(({ css, html, opts }) => {
      let st = document.getElementById("mkCss"); if (!st) { st = document.createElement("style"); st.id = "mkCss"; st.textContent = css; document.head.appendChild(st); }
      let w = document.getElementById("amWin"); if (w) w.remove(); w = document.createElement("div"); w.id = "amWin"; document.body.appendChild(w); w.style.display = "flex";
      w.appendChild(ksBarEl("Alliance", "", function () {}));
      const t = document.createElement("div"); t.className = "vw-tabs"; t.innerHTML = [["Alliance", 0], ["Members", 0], ["Requests", 3], ["Settings", 0]].map((x, i) => '<button type="button" class="sk-tab' + (i === opts.tab ? " on" : "") + '"><span>' + x[0] + "</span>" + (x[1] ? '<i class="mk-dot">' + x[1] + "</i>" : "") + "</button>").join(""); w.appendChild(t);
      const pg = document.createElement("div"); pg.className = "vw-page"; pg.innerHTML = html; w.appendChild(pg);
      if (opts.sheet) { const s = document.createElement("div"); s.id = "mkSheet"; s.innerHTML = opts.sheet; w.appendChild(s); }
    }, { css: CSS, html, opts: opts || {} });
    await P.waitForTimeout(700); await P.screenshot({ path: path.join(OUT, name) });
  };
  const art = await P.evaluate(() => { const k = ["kessa", "gareth", "lyra", "sera", "roran", "torvald", "bram", "pip", "caelum", "baelgor", "halo7", "ironlily"].filter((x) => HERO_CARD_ART2[x]); const o = {}; k.forEach((x) => o[x] = HERO_CARD_ART2[x]); return o; });
  const pics = Object.values(art), FR = await P.evaluate(() => { const f = AVATAR_FRAME_ART.coronation; return f ? { src: f.src, hx: f.hx, hy: f.hy, hw: f.hw, hh: f.hh } : null; });
  const frameImg = (box) => { if (!FR) return ""; const w = box / FR.hw, h = box / FR.hh; return '<img class="mk-fr" src="' + FR.src + '" alt="" style="width:' + w.toFixed(1) + "px;height:" + h.toFixed(1) + "px;left:" + (-FR.hx * w).toFixed(1) + "px;top:" + (-FR.hy * h).toFixed(1) + 'px">'; };
  const icon = (n) => '<img src="../art/ui/mapicons/icon_' + n + '.webp" alt="">';
  const PW = '<i class="pw-ico"></i>';
  const tile = (ic, t, sub, cls, bd, r4) => '<div class="mk-t' + (r4 ? " r4" : "") + '"><div class="ic">' + ic + '</div><div class="tx"><b>' + t + '</b><small class="' + (cls || "") + '">' + sub + "</small>" + (r4 ? '<span class="mk-r4">R4 / R5</span>' : "") + "</div>" + (bd ? '<span class="bd">' + bd + "</span>" : "") + "</div>";
  const head = '<div class="vw-top am-top"><div class="vw-emb"><b>STWD</b><i>🛡️</i></div><div class="am-hd"><div class="am-nm">Stormwind</div><div class="mk-lead">Leader <b>Mateo</b><button class="mk-chat">💬</button></div>'
    + "<small>👥 23 / 100 · " + PW + "4.4B · Join by request</small></div></div>";
  // 1. the hub
  const hub = head + '<div class="vw-card mk-ann"><div class="h">📜 Announcement <span>✏️ Edit</span></div><p>Rally on Frostgate at 20:00 UTC tonight. Donate to Alliance Tech every day - Growth row 3 is nearly done!</p></div>'
    + '<div class="vw-rib war">Battle</div><div class="mk-grid">' + tile("📣", "Rallies", "2 active · 1 garrison", "", 2) + tile("🦏", "Alliance Siege", "LIVE NOW", "live") + "</div>"
    + '<div class="vw-rib">Growth</div><div class="mk-grid">' + tile("🔬", "Alliance Tech", "Researching · 1h 12m", "ok") + tile(icon("shop"), "Alliance Store", "💰 1,240 coins") + "</div>"
    + '<div class="vw-rib">Alliance</div><div class="mk-grid">' + tile(icon("alliance"), "Members", "23 / 100 · 2 online") + tile(icon("mail"), "Alliance Chat", "3 new messages", "", 3)
    + tile("📨", "Join Requests", "3 waiting", "", 3, true) + tile("⚙️", "Settings", "Join by request", "", 0, true) + "</div>"
    + '<button class="mk-leave">Leave alliance</button><div class="mk-note">MOCKUP - new here: the Announcement (R4 / R5 write it), the 4 tabs, tiles instead of a list, unread / waiting badges, "2 online". Tiles marked R4 / R5 only show for officers.</div>';
  await shot("mock1_alliance_hub.png", hub, { tab: 0 });
  // 2. members
  const N = [["Lucky_King3", 4, 393900, "Online"], ["Yuki07", 4, 371800, "12m ago"], ["Missy", 3, 349700, "Online"], ["Anaxo", 3, 327600, "3h ago"], ["Brutus", 3, 305600, "5h ago"], ["Kestrel", 2, 283500, "1d ago"], ["Ravenna", 2, 261400, "2h ago"], ["Old Tom", 2, 239300, "4d ago"], ["Sable", 1, 217200, "6h ago"], ["Wrenfield", 1, 195100, "1d ago"]];
  const card = (n, i, you) => '<div class="am-m' + (you ? " you" : "") + '"><div class="am-av">' + (pics[(i + 1) % pics.length] ? '<img src="' + pics[(i + 1) % pics.length] + '" alt="">' : "<span>" + n[0][0] + "</span>") + '</div><div class="am-tx"><b>' + n[0] + (you ? " <em>YOU</em>" : "") + '</b><span class="mk-st' + (n[3] === "Online" ? " on" : "") + '">' + n[3] + "</span><span>" + PW + (n[2] / 1000).toFixed(1) + 'K<em class="am-th">TH ' + (4 + i % 4) + "</em></span></div></div>";
  const grp = (r, label) => { const l = N.filter((x) => x[1] === r); return '<div class="vw-rib am-rib">' + label + "<b>" + l.length + "</b><i>▾</i></div>" + '<div class="am-grid">' + l.map((x) => card(x, N.indexOf(x), x[0] === "Missy")).join("") + "</div>"; };
  const lead = '<div class="am-m lead" style="padding-left:18px"><div class="am-av" style="overflow:visible;margin-right:10px"><img src="' + pics[0] + '" alt="" style="border-radius:11px">' + frameImg(60) + '</div><div class="am-tx"><b>Mateo</b><small>R5 · Leader</small><span class="mk-st on">Online</span><span>' + PW + '416.0K<em class="am-th">TH 7</em></span></div></div>';
  const mem = '<div class="mk-shead"><span class="on">🟢 2 online</span><span>👥 23 / 100</span><span>' + PW + " 4.4B</span></div>" + lead + grp(4, "R4 · Officers") + grp(3, "R3") + grp(2, "R2") + grp(1, "R1")
    + '<div class="mk-note">MOCKUP - the Members window from v2015 as a tab, plus "Online / 3h ago" on every card and "2 online" (both need a new "last seen" time saved for each player - not stored today). Tap a member for their actions.</div>';
  await shot("mock2_members.png", mem, { tab: 1 });
  // 3. tapping a member (an officer's view)
  const sheet = '<div class="vb-card"><div class="mk-who"><div class="am-av"><img src="' + pics[4 % pics.length] + '" alt=""></div><div><b>Anaxo</b><small>R3 · ' + PW + ' 327.6K · TH 5</small><small>Last online 3h ago · joined 12 days ago</small></div></div>'
    + '<div class="mk-acts"><button class="ks-btn">📍 View base</button><button class="ks-btn">💬 Message</button><button class="ks-btn">▲ Promote to R4</button><button class="ks-btn">▼ Demote to R2</button><button class="ks-btn dz">Remove from alliance</button></div>'
    + '<div class="mk-sub">Officers see Promote / Demote / Remove for members below them; the leader also gets "Make leader". Everyone else sees View base + Message.</div></div>';
  await shot("mock3_member_actions.png", mem, { tab: 1, sheet });
  console.log("done", fs.readdirSync(OUT).join(", ")); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
