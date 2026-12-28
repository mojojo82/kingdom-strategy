/* PROTOTYPE (Harley, 29 Dec 2026: "a little 'Vs' thing like it does at the fight start"): the VS at the start of an Arena fight. Timing measured from Lord Rush.
   Everything is drawImage + alpha + "lighter" (no clip): works on Unity's canvas too. AVS.t0 = when it began, AVS.rel = when the fight is ready (the hold stretches until then). */
var AVS = { t0: 0, rel: 0, im: {} }, AVS_IN = 150, AVS_HOLD = 900, AVS_END = 1300;
["v", "s", "slash", "burst", "top", "bot", "shine"].forEach(function (n) { var i = new Image(); i.src = "../art/ui/arena_vs_" + n + ".webp"; AVS.im[n] = i; });
function arenaVsDraw(ctx, w, h, t) {
  if (t < 0 || t > AVS_END) return; var I = AVS.im, k = Math.min(w / 430, 1.15) * 1.12, cx = w / 2, cy = h * 0.36, cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var img = function (im, x, y, W, rot, a, add) { if (!im.naturalWidth || a <= 0) return; var H = W * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.globalAlpha = Math.min(1, a); if (add) ctx.globalCompositeOperation = "lighter"; ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(im, -W / 2, -H / 2, W, H); ctx.restore(); };
  ctx.save(); var dim = 0.42 * cl(t / 130) * (1 - cl((t - AVS_HOLD - 90) / 260)); ctx.fillStyle = "rgba(8,10,24," + dim.toFixed(3) + ")"; ctx.fillRect(0, -1200, w, h + 1400);
  var sk = t >= AVS_IN ? Math.exp(-(t - AVS_IN) / 70) * 7 : 0, k2 = t >= AVS_HOLD + 40 ? Math.exp(-(t - AVS_HOLD - 40) / 60) * 6 : 0; ctx.translate(cx + Math.sin(t * 0.09) * (sk + k2), cy + Math.cos(t * 0.11) * (sk + k2) * 0.7); ctx.scale(k, k);
  if (t < AVS_HOLD + 50) {
    var p = cl(t / AVS_IN), e = p * p, q = t - AVS_IN, b = q > 0 ? Math.exp(-q / 90) * Math.sin(q / 34) * 9 : 0, off = (1 - e) * 250, sc = 1 + (1 - e) * 0.35 + (q > 0 ? Math.exp(-q / 70) * 0.1 : 0) + (q > 0 ? q / 750 * 0.05 : 0); /* fly in, hit, small bounce, then creep closer */
    if (p < 1) for (var g = 3; g > 0; g--) { img(I.v, -52 - off - g * 26 * (1 - e * 0.5), -20 - off * 0.12, 150 * sc, 0, 0.16 * cl(t / 60)); img(I.s, 53 + off + g * 26 * (1 - e * 0.5), 22 + off * 0.12, 150 * sc, 0, 0.16 * cl(t / 60)); }
    if (q > 0 && q < 380) img(I.burst, 2, 0, 250 + 210 * (1 - Math.exp(-q / 70)), q / 1600, 1 - cl((q - 60) / 300));
    ctx.save(); ctx.scale(sc, sc); img(I.v, (-52 - off - b) , -20 - off * 0.12, 150, 0, cl(t / 70)); img(I.s, 53 + off + b, 22 + off * 0.12, 150, 0, cl(t / 70));
    if (q > 0 && q < 90) { img(I.v, -52 - b, -20, 150, 0, (1 - q / 90) * 0.8, true); img(I.s, 53 + b, 22, 150, 0, (1 - q / 90) * 0.8, true); }
    var s = (t - 330) / 420, sh = I.shine; if (s >= 0 && s < 1 && sh.naturalWidth) { var n = Math.min(7, Math.floor(s * 8)), cw = sh.naturalWidth / 4, ch = sh.naturalHeight / 2; ctx.save(); ctx.globalAlpha = 0.9; ctx.globalCompositeOperation = "lighter"; ctx.drawImage(sh, cw * (n % 4), ch * (n >> 2), cw, ch, -165, -120, 330, 240); ctx.restore(); }
    ctx.restore();
  } else {
    var u = (t - AVS_HOLD - 50) / (AVS_END - AVS_HOLD - 50), mv = 1 - Math.pow(1 - u, 2.2), dx = Math.sin(50 * Math.PI / 180), dy = Math.cos(50 * Math.PI / 180), a = 1 - cl((u - 0.3) / 0.6);
    img(I.top, -dx * mv * 62 + mv * 26, -dy * mv * 62 - mv * 30, 346, -mv * 0.07, a); img(I.bot, dx * mv * 62 - mv * 26, dy * mv * 62 + mv * 30, 346, mv * 0.07, a);
    for (var j = 0; j < 22; j++) { var r1 = Math.abs(Math.sin(j * 91.7) * 43758.5) % 1, r2 = Math.abs(Math.sin(j * 37.3) * 24634.6) % 1, l = (r1 - 0.5) * 330, sd = j % 2 ? 1 : -1, ds = sd * (10 + mv * (40 + 90 * r2)), x = l * dy + ds * dx, y = -l * dx + ds * dy + u * u * 40, z = (1.5 + 2.6 * r2) * (1 - u); ctx.fillStyle = "rgba(255," + (170 + 70 * r1 | 0) + ",80," + (1 - u).toFixed(2) + ")"; ctx.fillRect(x - z, y - z, z * 2, z * 2); }
  }
  var v = t - AVS_HOLD; if (v > 0 && v < 260) { var gr = cl(v / 55), fo = 1 - cl((v - 90) / 170), rot = -(50 - 37.7) * Math.PI / 180; img(I.slash, (1 - gr) * 120, -(1 - gr) * 143, 560 * (0.35 + 0.65 * gr), rot, fo); img(I.slash, (1 - gr) * 120, -(1 - gr) * 143, 560 * (0.35 + 0.65 * gr), rot, fo * 0.8, true); }
  ctx.restore();
  if (v > 25 && v < 150) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,225,150," + (0.7 * (1 - (v - 25) / 125)).toFixed(3) + ")"; ctx.fillRect(0, -1200, w, h + 1400); ctx.restore(); }
}
(function () { var d0 = drawArenaFrame; drawArenaFrame = function (ctx, w, h) { d0(ctx, w, h); if (AVS.t0) arenaVsDraw(ctx, w, h, performance.now() - AVS.t0); };
  var a0 = arenaSettleAsk; arenaSettleAsk = function (x) { return Promise.all([a0(x), new Promise(function (r) { setTimeout(r, Math.max(0, AVS.t0 + AVS_END - 60 - performance.now())); })]).then(function (q) { return q[0]; }); };
  var s0 = arenaSettleStart; arenaSettleStart = function () { AVS.t0 = performance.now(); var st = document.createElement("style"); st.textContent = "#arenaTimerSub,.arena-actions{visibility:hidden}"; document.head.appendChild(st); setTimeout(function () { st.remove(); }, AVS_END - 150); s0(); }; })();
