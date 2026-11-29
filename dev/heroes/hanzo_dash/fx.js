/* injected into the page: Hanzo "dash storm" mockup, drawn at the end of drawArenaFrame in the game's own arena coordinates */
window.__hzFxInit = function (variant) {
  const S = window.__hz = { variant, t0: null, sheet: new Image(), ghost: null, streaks: [], ghosts: [], marks: [], path: null };
  S.sheet.src = "../art/heroes/hanzo/hanzo_skill_anim_v2.webp";
  const A = { wrap: 13, cw: 190, ch: 278, ax: 87.2, ay: 255.35, dispH: 74.13 };
  function frameDraw(ctx, n, x, feet, alpha, tint) {
    if (!S.sheet.complete) return; const sc = A.dispH / A.ch, col = n % A.wrap, row = Math.floor(n / A.wrap);
    ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (tint) { if (!S.tc) { S.tc = document.createElement("canvas"); S.tc.width = A.cw; S.tc.height = A.ch; } const g = S.tc.getContext("2d"); g.clearRect(0, 0, A.cw, A.ch); g.globalCompositeOperation = "source-over"; g.drawImage(S.sheet, col * A.cw, row * A.ch, A.cw, A.ch, 0, 0, A.cw, A.ch); g.globalCompositeOperation = "source-atop"; g.fillStyle = tint; g.fillRect(0, 0, A.cw, A.ch); ctx.drawImage(S.tc, x - A.ax * sc, feet - A.ay * sc, A.cw * sc, A.ch * sc); }
    else ctx.drawImage(S.sheet, col * A.cw, row * A.ch, A.cw, A.ch, x - A.ax * sc, feet - A.ay * sc, A.cw * sc, A.ch * sc);
    ctx.restore(); }
  S.start = function () { S.t0 = performance.now(); window.__hideHz = true; const hs = arenaAnim.heroScreen || {}, me = hs.p_hanzo || { x: 40, y: 164 }; S.home = { x: me.x, feet: me.y + 13 }; S.path = null; };
  function buildPath(w) {
    const hs = arenaAnim.heroScreen || {}, hp = arenaAnim.heroHp || {}, en = Object.keys(hs).filter((k) => k.indexOf("a_") === 0 && !(hp[k] && hp[k].ko));
    const pts = [], rnd = (a, b) => a + Math.random() * (b - a), H = S.h || 200, top = H * 0.30, bot = H * 0.93;
    const peak = { x: S.home.x + 6, y: S.home.feet - 62 };
    en.sort(() => Math.random() - 0.5);
    const fort = { x: w * 0.83, y: 128, key: "fort" };
    const tg = en.map((k) => ({ key: k })).concat([fort]);
    /* ~26 legs: every enemy (and the fortress) is hit twice, with wild legs criss-crossing the whole battle band in between - edge to edge, top to bottom */
    const order = tg.concat(tg.slice().sort(() => Math.random() - 0.5));
    order.forEach((t, i) => { const side = i % 2; pts.push({ x: side ? rnd(w * 0.05, w * 0.35) : rnd(w * 0.6, w * 0.98), y: rnd(top, bot) }); if (i % 3 === 0) pts.push({ x: rnd(w * 0.1, w * 0.9), y: i % 2 ? top + rnd(0, 15) : bot - rnd(0, 15) }); pts.push(t); });
    pts.push({ x: S.home.x + 6, y: S.home.feet - 62 });   /* back above home */
    return [peak].concat(pts);
  }
  function ptOf(p) { if (p.key === "fort") return { x: p.x, y: p.y }; if (p.key) { const q = (arenaAnim.heroScreen || {})[p.key]; return q ? { x: q.x, y: q.y - 8 } : { x: 300, y: 150 }; } return p; }
  const LEAP = 35 / 24 * 1000, DASH = 1600, FALL = 17 / 24 * 1000;
  window.__hzFx = function (ctx, w, h) {
    S.w = w; S.h = h; if (S.t0 == null) return; const now = performance.now(), e = now - S.t0;
    const V = S.variant;
    ctx.save();
    if (e < LEAP) frameDraw(ctx, 1 + Math.min(34, Math.floor(e / 1000 * 24)), S.home.x, S.home.feet);
    else if (e < LEAP + DASH) {
      if (!S.path) { S.path = buildPath(w); S.seg = 0; S.flashAt = now; }
      const P = S.path, nSeg = P.length - 1, u = (e - LEAP) / DASH, segF = u * nSeg, si = Math.min(nSeg - 1, Math.floor(segF)), f = segF - si;
      const a = ptOf(P[si]), b = ptOf(P[si + 1]), head = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      if (S.lastHead) S.streaks.push({ x0: S.lastHead.x, y0: S.lastHead.y, x1: head.x, y1: head.y, t: now });
      if (si !== S.seg) { const hit = P[si]; if (hit.key) S.marks.push({ x: ptOf(hit).x, y: ptOf(hit).y, t: now, r: Math.random() * Math.PI }); S.seg = si; }
      if (V === "C" && (!S.lastGhost || now - S.lastGhost > 28)) { S.ghosts.push({ x: head.x, feet: head.y + 30, t: now, flip: b.x < a.x }); S.lastGhost = now; }
      S.lastHead = head;
      if (V === "B") { ctx.fillStyle = "rgba(0,0,20," + (0.35 * Math.min(1, (e - LEAP) / 120) * Math.min(1, (LEAP + DASH - e) / 200)) + ")"; ctx.fillRect(0, 0, w, h); }
      /* the head: a bright glint */
      const gr = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 14); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(160,250,255,0.8)"); gr.addColorStop(1, "rgba(95,240,255,0)");
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(head.x, head.y, 14, 0, 7); ctx.fill(); ctx.globalCompositeOperation = "source-over";
    } else if (e < LEAP + DASH + FALL) { if (!S.landFlash) S.landFlash = now; frameDraw(ctx, 36 + Math.min(16, Math.floor((e - LEAP - DASH) / 1000 * 24)), S.home.x, S.home.feet); S.lastHead = null; }
    else { window.__hideHz = false; S.lastHead = null; }
    /* peak vanish flash + reappear flash */
    [S.flashAt, S.landFlash].forEach((ft, i) => { if (!ft) return; const q = (now - ft) / 260; if (q > 1) return; const x = S.home.x + 6, y = i ? S.home.feet - 62 : S.home.feet - 62; const r = 10 + 30 * q; ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "rgba(170,250,255," + (1 - q) + ")"; ctx.lineWidth = 3 * (1 - q) + 0.5; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.globalCompositeOperation = "source-over"; });
    /* streaks */
    const life = V === "B" ? 1700 : V === "C" ? 420 : 950;
    S.streaks = S.streaks.filter((s) => now - s.t < life);
    ctx.lineCap = "round";
    S.streaks.forEach((s) => { const q = (now - s.t) / life, al = Math.pow(1 - q, 1.3);
      if (V === "A") { ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "rgba(60,220,255," + 0.55 * al + ")"; ctx.lineWidth = 11 * (1 - q * 0.7); ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke();
        ctx.strokeStyle = "rgba(235,255,255," + al + ")"; ctx.lineWidth = 3.2 * (1 - q * 0.6); ctx.stroke(); ctx.globalCompositeOperation = "source-over"; }
      else if (V === "B") { const fl = (e > LEAP + DASH && e < LEAP + DASH + 140) ? 1 : 0; ctx.strokeStyle = "rgba(255,255,255," + Math.min(1, al * 1.2) + ")"; ctx.lineWidth = 1.4 + fl * 2.2; ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke(); if (fl) { ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "rgba(120,240,255,0.6)"; ctx.lineWidth = 7; ctx.stroke(); ctx.globalCompositeOperation = "source-over"; } }
      else { ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "rgba(120,235,255," + 0.6 * al + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke(); ctx.globalCompositeOperation = "source-over"; } });
    /* after-images (C) */
    S.ghosts = S.ghosts.filter((g) => now - g.t < 420);
    S.ghosts.forEach((g) => { const q = (now - g.t) / 420; ctx.save(); if (g.flip) { ctx.translate(g.x * 2, 0); ctx.scale(-1, 1); } frameDraw(ctx, 35, g.x, g.feet, 0.75 * (1 - q), "rgba(150,240,255,0.85)"); ctx.restore(); });
    /* slash marks on every target he passes */
    const ml = V === "B" ? 1500 : 650;
    S.marks = S.marks.filter((m) => now - m.t < ml);
    S.marks.forEach((m) => { const q = (now - m.t) / ml, al = 1 - q, L = V === "B" ? 26 : 16;
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.r); ctx.globalCompositeOperation = "lighter";
      if (V === "B") { ctx.strokeStyle = "rgba(255,255,255," + al + ")"; ctx.lineWidth = 3 * al + 0.6; ctx.beginPath(); ctx.arc(0, 0, L, -0.9, 0.9); ctx.stroke(); ctx.strokeStyle = "rgba(100,235,255," + 0.7 * al + ")"; ctx.lineWidth = 7 * al; ctx.stroke(); }
      else { for (let k = 0; k < 2; k++) { ctx.rotate(Math.PI / 2 * k + 0.3); ctx.strokeStyle = "rgba(230,255,255," + al + ")"; ctx.lineWidth = 2.5 * al + 0.5; ctx.beginPath(); ctx.moveTo(-L * (0.4 + q), 0); ctx.lineTo(L * (0.4 + q), 0); ctx.stroke(); } }
      ctx.restore(); });
    ctx.restore();
  };
};
