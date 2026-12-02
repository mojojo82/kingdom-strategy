/* UI mockup pass - page-side part (see rp_skin.css). Runs inside the real game page (headless), uses the game's own functions and data:
   mkSample()      sample progress like Harley's ChatGPT mockups (640 medals, 1,250 tokens, 60 Activity ...) - display only, nothing is saved
   mkEvents(tab)   opens the real Events window on that tab and dresses it in the City > Research look
   mkArena()       More > Arena ladder rebuilt with the same parts (real title bar, podium, rows, real New Ladder / Challenge / points buttons) */
(function () {
  window.mkSample = function () {
    var oE = game.evSync; game.evSync = function () { var E = oE.apply(game, arguments); return Object.assign({}, E, { pts: 640, ms: [0, 1], tok: 1250, buys: { halo7: 1, roran: 5 } }); };
    game.evDayCount = function () { return 3; };
    game.dailyPoints = function () { return 60; };
    var oC = game.dailyChests; game.dailyChests = function () { return oC.apply(game, arguments).map(function (c) { return Object.assign({}, c, { claimed: c.idx < 2, ready: c.idx === 2 }); }); };
    var prog = { login: [1, 1], chest: [3, 0], arena: [1, 0], monster: [2, 0], gather: [1, 0], recon: [1, 1], train: [0, 0], build: [0, 0] };
    var oL = game.dailyList; game.dailyList = function () { return oL.apply(game, arguments).map(function (t) { var p = prog[t.id]; if (!p) return t; var have = Math.min(t.need, p[0]);
      return Object.assign({}, t, { have: have, done: have >= t.need, claimed: !!p[1] && have >= t.need }); }); };
  };
  /* The title bar exactly as a full screen shows it (More > Skins): wide end caps running off both edges, Back button 100 px in. ksBarEl() alone gives the
     narrow in-panel version, so copy the screen bar's computed look once. */
  window.mkBarSnap = function () {
    setScreen("more", "skins"); var k = document.querySelector("#screenBar .ksbar"), S = {}; if (!k) return;
    var pick = function (el, props) { var cs = getComputedStyle(el), o = {}; props.forEach(function (p) { o[p] = cs.getPropertyValue(p); }); return o; };
    var bg = ["width", "background-image", "background-size", "background-position", "background-repeat"];
    S.bar = pick(k, ["margin-left", "margin-right", "height"]); S.l = pick(k.querySelector(".l"), bg); S.m = pick(k.querySelector(".m"), bg); S.r = pick(k.querySelector(".r"), bg);
    S.t = pick(k.querySelector(".t"), ["left", "right", "font-size", "top", "transform"]); S.bk = pick(k.querySelector(".bk"), ["left"]);
    window.__mkBar = S; setScreen("world");
  };
  window.mkBar = function (title, onBack) { var k = ksBarEl(title, "", onBack || function () {}), S = window.__mkBar; if (!S) return k;
    var put = function (el, o) { Object.keys(o).forEach(function (p) { el.style.setProperty(p, o[p], "important"); }); };
    put(k, S.bar); put(k.querySelector(".l"), S.l); put(k.querySelector(".m"), S.m); put(k.querySelector(".r"), S.r); put(k.querySelector(".t"), S.t); put(k.querySelector(".bk"), S.bk); return k; };
  function rib(text, war, cap) { var d = document.createElement("div"); d.className = "mk-rib" + (war ? " war" : ""); d.textContent = text; var f = document.createDocumentFragment(); f.appendChild(d);
    if (cap) { var c = document.createElement("div"); c.className = "mk-cap"; c.textContent = cap; f.appendChild(c); } return f; }
  function dress(ov) { /* the Events window as the game renders it -> City > Research look (runs again after every real re-render) */
    var tab = EVW.tab, body = ov.querySelector(".evw-body"); if (!body || body.hasAttribute("data-mk")) return; body.setAttribute("data-mk", "1");
    ov.insertBefore(mkBar("EVENTS", function () { evWinClose(); }), ov.firstChild);
    var tabs = ov.querySelector(".evw-tabs"), on = ov.querySelector(".evw-tab.on"); if (tabs && on) tabs.scrollLeft = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;
    body.querySelectorAll(".evw-sec").forEach(function (s) { var sm = s.querySelector("small"), cap = sm ? sm.textContent : ""; if (sm) sm.remove();
      var t = s.textContent.trim(); s.textContent = t === "Today" ? "Today's Tasks" : t === "Gems today" ? "Gems Today" : t === "Hero shards" ? "Hero Shards" : t; s.style.marginTop = "";
      if (cap) s.parentNode.insertBefore(rib("", false, cap).lastChild, s.nextSibling); });
    if (tab === "fhw") { var pts = body.querySelector(".evw-pts"); if (pts) pts.parentNode.insertBefore(rib("Medal Milestones"), pts); }
    if (tab === "shop") { var tt = body.querySelector(".evw-hd2 .tt"); if (tt) tt.insertAdjacentHTML("afterbegin", '<span class="k">EVENT TOKENS</span>'); }
    if (tab === "daily") { var tt2 = body.querySelector(".evw-hd2 .tt"); if (tt2) tt2.insertAdjacentHTML("afterbegin", '<span class="k">DAILY EVENT</span>');
      var act = body.querySelector(".evw-act"); if (act) act.parentNode.insertBefore(rib("Daily Activity"), act);
      var wk = body.querySelector(".evw-wk"), wt = wk && wk.querySelector(".t span"), m = wt && /(\d+ \/ \d+ days)/.exec(wt.textContent); if (m) wt.textContent = "Weekly hero reward";
      if (wk) wk.parentNode.insertBefore(rib("Weekly Chest", true, m ? m[1] : ""), wk); }
    var n = 0; body.querySelectorAll(".mk-rib, .evw-sec").forEach(function (r) { if (!r.textContent) return; r.classList.toggle("war", n++ % 2 === 1); }); /* cyan first, then coral, alternating (Research: Economy / Warfare) */
    body.querySelectorAll(".go, .buy, .info, .evw-wkbtn").forEach(function (b) { b.classList.add("ks-btn"); }); /* every button = the standard blue button */
    body.querySelectorAll(".go.done").forEach(function (b) { b.textContent = "Done"; });
  }
  window.mkEvents = function (tab) {
    if (!window.__mkHook) { var o = window.evWinRender; window.evWinRender = function () { o.apply(this, arguments); var ov = document.getElementById("evWin"); if (ov && ov.classList.contains("mk")) dress(ov); }; window.__mkHook = 1; }
    evWinOpen(tab); clearInterval(EVW.timer); var ov = document.getElementById("evWin"); ov.classList.add("mk"); dress(ov);
  };
  function badge(rank) { /* the ladder's own rank shields (renderArenaLeaderboard lbBadge) */
    var c = rank === 1 ? ["#f2d13a", "#b8860b"] : rank === 2 ? ["#3b8be0", "#1c4f8f"] : ["#d2493a", "#8a2418"];
    return '<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M20 2 L37 8 V24 C37 34 29 41 20 44 C11 41 3 34 3 24 V8 Z" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="2.5"/><path d="M20 6 L33 10.5 V24 C33 32 27 37.5 20 40 C13 37.5 7 32 7 24 V10.5 Z" fill="none" stroke="#ffffff88" stroke-width="1.2"/><rect x="2" y="1" width="36" height="6" rx="2" fill="' + c[1] + '"/><text x="20" y="31" text-anchor="middle" font-size="19" font-weight="800" fill="#fff" stroke="' + c[1] + '" stroke-width=".6">' + rank + '</text></svg>';
  }
  window.mkArena = function () {
    setScreen("more", "arena"); arenaView = "leaderboard"; renderArena();
    var el = document.getElementById("arenaCard"), ban = el.querySelector(".lb2-banner"), bg = ban ? getComputedStyle(ban).backgroundImage : "", u = /url\([^)]*\)/.exec(bg);
    var fort = el.querySelector(".lb2-fort"), fortHtml = fort ? fort.innerHTML : "";
    var E = ensureArenaLeaderboard(), me = E.filter(function (e) { return e.isPlayer; })[0], rec = game.state.arena.record;
    var av = function (e) { return e.isPlayer ? (e.avatar ? '<img alt="" src="' + e.avatar + '">' : "👑") : e.icon; };
    var nm = function (e) { return e.isPlayer ? escapeHtml(e.name) : escapeHtml((e.tag ? "[" + e.tag + "] " : "") + e.name); };
    var pod = function (e) { if (!e) return "<div></div>"; return '<div class="mka-pc p' + e.rank + '" data-lb-rank="' + e.rank + '"><div class="av">' + av(e) + '<span class="bd">' + badge(e.rank) + '</span></div><div class="tg">' + (e.tag ? "[" + escapeHtml(e.tag) + "]" : "&nbsp;") + '</div><div class="nm">' + escapeHtml(e.name) + '</div><div class="pw">' + POWER_ICON_HTML + " " + fmtShort(e.power) + '</div><span class="mka-pts"><span class="star">★</span>' + fmt(e.points) + "</span></div>"; };
    var top = function (r) { return E.filter(function (e) { return e.rank === r && !e.isPlayer; })[0]; };
    var rows = E.filter(function (e) { return e.rank > 3 && !e.isPlayer; }).map(function (e) {
      return '<div class="mka-row" data-lb-rank="' + e.rank + '"><span class="mka-rk">' + e.rank + '</span><span class="mka-av">' + av(e) + '</span><div class="mka-in"><div class="nm">' + nm(e) + '</div><div class="pw">' + POWER_ICON_HTML + " " + fmtShort(e.power) + '<span class="srv"># ' + e.server + '</span></div></div><span class="mka-pts"><span class="star">★</span>' + fmt(e.points) + "</span></div>"; }).join("");
    el.innerHTML = '<div class="mka"><div class="mka-page">'
      + '<div class="mka-ban"><div class="tt"><div><h1>Arena Standings</h1><div class="rec">Your record ' + rec.wins + "W – " + rec.losses + "L" + (rec.draws ? " – " + rec.draws + "D" : "") + '</div></div><div class="fort">🏰 ' + fortHtml.replace(/^\s*🏰\s*Fortress\s*/, "") + "</div></div></div>"
      + '<div class="mka-pod">' + pod(top(2)) + pod(top(1)) + pod(top(3)) + "</div>"
      + '<div class="mka-head"><span>Ranking</span><span>Lord</span><span>Arena Points</span></div>'
      + '<div class="mka-list">' + rows + "</div>"
      + '<div class="mka-foot">' + (me ? '<div class="mka-me"><span class="mka-rk">' + me.rank + '</span><span class="mka-av">' + av(me) + '</span><div class="mka-in"><div class="nm">' + nm(me) + '<small>Your standing</small></div><div class="pw">' + POWER_ICON_HTML + " " + fmtShort(me.power) + "</div></div>"
        + '<span class="mka-pts"><span class="star">★</span>' + fmt(me.points) + "</span></div>" : "")
      + '<div class="mka-bar"><button type="button" class="mka-side" id="arenaNewLadderBtn"><span class="ic">🎲</span>New Ladder</button><button type="button" class="ks-btn" id="arenaQuickMatchBtn">Challenge</button><div class="mka-side"><span class="ic">🏅</span>' + fmt(game.state.arena.points) + "</div></div></div>"
      + "</div></div>";
    el.querySelector(".mka").insertBefore(mkBar("ARENA LADDER"), el.querySelector(".mka-page")); if (u) el.querySelector(".mka-ban").style.backgroundImage = u[0];
    document.body.classList.add("mk-arena");
  };
})();
