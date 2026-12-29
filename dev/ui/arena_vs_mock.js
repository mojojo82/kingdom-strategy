/* PROTOTYPE 2 (Harley, 29 Dec 2026: "The lord rush version looks a bit more animated. Please check theirs and make improvements"). Read off their recording frame by frame (60 fps):
   letters fly in over ~0.1 s, meet, drop and hop; golden dust rolls outwards; light keeps running over the gold the whole time, small sparkles drift; a beam comes in from the upper right,
   white-out burst, torn light ring, the letters slide apart ALONG the beam, red embers and sparks hang on after the fight has begun.
   Only drawImage / fillRect + alpha + "lighter" (no clip): works on Unity's canvas too. */
var AVS = { t0: 0, im: {} }, AVS_IN = 115, AVS_CUT = 1000, AVS_END = 1270, AVS_TAIL = 1800;
["v", "s", "burst", "smoke", "fire", "top", "bot", "shine", "glow", "beam", "star"].forEach(function (n) { var i = new Image(); i.src = "../art/ui/arena_vs_" + n + ".webp"; AVS.im[n] = i; });
function avsR(j, k) { var x = Math.sin(j * 91.7 + k * 37.3) * 43758.5453; return x - Math.floor(x); }
/* smoke = many separate 3D puffs (dev/ui/build_arena_vs_smoke.py: 4 puffs x 6 stages, dense -> torn). Each is thrown out in 3D with its own speed, turn, size and life, slows down in the air,
   and comes closer (bigger, over the letters) or goes away (smaller, behind them). q = ms since the hit; kind 0 = the slam, 1 = the cut (thrown along the beam); front = which ones to draw now. */
function avsSmoke(ctx, q, kind, front) { var im = AVS.im.smoke; if (!im.naturalWidth || q <= 0) return; var c = im.naturalWidth / 6, N = kind ? 18 : 34;
  for (var j = 0; j < N; j++) { var s = j + kind * 100, z = avsR(s, 21) * 2 - 1; /* 1 = towards us */ if ((z > 0.42) !== front) continue; var t = q - avsR(s, 22) * 45, L = (kind ? 380 : 430) + 420 * avsR(s, 23), u = t / L; if (u <= 0 || u >= 1) continue;
    var a = (j + 0.8 * avsR(s, 24)) / N * 6.283 * (kind ? 1 : 3) + 0.4, sp = (kind ? 90 : 78) + 135 * avsR(s, 25), fly = 1 - Math.exp(-t / 95), dx = Math.cos(a) * sp * 1.12, dy = Math.sin(a) * sp * 0.86; if (kind) { var al = dx * 0.5 - dy * 0.866; dx += al * 0.5 * 0.45; dy -= al * 0.866 * 0.45; }
    var pz = 1 / (1 - z * 0.42 * (0.35 + 0.65 * fly)), x = dx * fly * pz + Math.sin(t / 210 + j) * 5 * u, y = (dy * fly + 18 * fly - 14 * u * u) * pz, W = (62 + 66 * avsR(s, 26)) * (0.42 + 0.78 * fly + 0.45 * u) * pz, op = Math.min(1, t / 28) * Math.pow(1 - u, 1.25) * (front ? 0.5 : 0.92);
    var st = Math.min(4.999, u * 6), n = Math.floor(st), m = st - n, row = (j % 4) * c, rot = avsR(s, 27) * 6.283 * 0.35 + (avsR(s, 28) - 0.5) * 1.9 * (fly * 0.6 + u);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (avsR(s, 29) > 0.5) ctx.scale(-1, 1); ctx.globalAlpha = op * (1 - m); ctx.drawImage(im, n * c, row, c, c, -W / 2, -W / 2, W, W); ctx.globalAlpha = op * m; ctx.drawImage(im, (n + 1) * c, row, c, c, -W / 2, -W / 2, W, W);
    { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = op * (0.2 + 0.4 * Math.max(0, 1 - t / 150)); ctx.drawImage(im, n * c, row, c, c, -W / 2, -W / 2, W, W); } /* lit up by the flash at first */
    ctx.restore(); } }
/* fire = burning 3D puffs (dev/ui/build_arena_vs_fire.py, 4 flames x 6 stages, flying to the right in the picture). kind 0 = flames bursting off the beam along its whole length, as it passes
   (upper right first); kind 1 = a ring of flames blown outwards by the flash. Each has its own way, speed, size and life; long ones stretch along the way they fly. */
function avsFire(ctx, v, kind) { var im = AVS.im.fire; if (!im.naturalWidth || v <= 0) return; var c = im.naturalWidth / 6, N = kind ? 26 : 60, C = 0.5, S = 0.8660254;
  for (var j = 0; j < N; j++) { var s = 300 + j + kind * 100, x0, y0, vx, vy, t, L, W, st, tau = 110;
    if (!kind) { var l = ((j + avsR(s, 1)) / N - 0.5) * 720, ed = 1 - Math.pow(Math.abs(l) / 375, 2) * 0.72, sd = j % 2 ? 1 : -1, sp = (4 + 46 * Math.pow(avsR(s, 2), 1.6)) * ed, up = 40 + 150 * avsR(s, 3); /* l = place on the beam, + = upper right */
      t = v - (0.5 - l / 720) * 42 - avsR(s, 4) * 60; L = 130 + 210 * avsR(s, 5) * ed; x0 = C * l + S * sd * 4; y0 = -S * l + C * sd * 4; vx = S * sd * sp + C * up; vy = C * sd * sp - S * up; W = (22 + 36 * avsR(s, 6)) * (0.4 + 0.6 * ed); st = 1.6 + 1.1 * avsR(s, 7); }
    else { var a = (j + 0.9 * avsR(s, 1)) / N * 6.283, sp2 = 150 + 130 * avsR(s, 2), sw = (avsR(s, 3) - 0.5) * 90; t = v - 10 - avsR(s, 4) * 30; L = 190 + 230 * avsR(s, 5); x0 = Math.cos(a) * 34; y0 = Math.sin(a) * 30; vx = Math.cos(a) * sp2 * 1.1 - Math.sin(a) * sw; vy = Math.sin(a) * sp2 * 0.92 + Math.cos(a) * sw; W = 22 + 30 * avsR(s, 6); st = 1.6 + 0.8 * avsR(s, 7); tau = 130; }
    var u = t / L; if (u <= 0 || u >= 1) continue; var fly = 1 - Math.exp(-t / tau), x = x0 + vx * fly, y = y0 + vy * fly - 30 * u * u, g = (0.55 + 0.75 * Math.min(1, t / 90) - 0.25 * u), wl = W * g * (1 + (st - 1) * (1 - u * 0.6)), wh = W * g * (kind ? 0.8 : 0.92), op = Math.min(1, t / 18) * Math.pow(1 - u, 0.75);
    var sf = Math.min(4.999, u * 6), n = Math.floor(sf), m = sf - n, row = (j % 4) * c, rot = Math.atan2(vy - 40 * u, vx) + (avsR(s, 8) - 0.5) * 0.7 + Math.sin(t / 70 + j) * 0.12;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (avsR(s, 9) > 0.5) ctx.scale(1, -1); [[n, 1 - m], [n + 1, m]].forEach(function (z) { ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = op * z[1] * 0.7; ctx.drawImage(im, z[0] * c, row, c, c, -wl / 2, -wh / 2, wl, wh); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = op * z[1] * 0.6; ctx.drawImage(im, z[0] * c, row, c, c, -wl / 2, -wh / 2, wl, wh); });
    ctx.restore(); } }
function arenaVsShake(t) { var q = t - AVS_IN, v = t - AVS_CUT, a = (q > 0 ? Math.exp(-q / 75) * 5 : 0) + (v > 0 ? Math.exp(-v / 80) * 7 : 0); return a < 0.15 ? null : [Math.sin(t * 0.11) * a, Math.cos(t * 0.137) * a]; }
function arenaVsDraw(ctx, w, h, t) {
  if (t < 0 || t > AVS_TAIL) return; var I = AVS.im, k = Math.min(w / 430, 1.15) * 1.14, cx = w / 2, cy = h * 0.35, cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, q = t - AVS_IN, v = t - AVS_CUT, C60 = 0.5, S60 = 0.8660254;
  var img = function (n, x, y, W, a, add, rot, H) { var im = I[n]; if (!im.naturalWidth || a <= 0.004) return; H = H || W * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.globalAlpha = Math.min(1, a); if (add) ctx.globalCompositeOperation = "lighter"; ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(im, -W / 2, -H / 2, W, H); ctx.restore(); };
  var shine = function (ox, oy, a) { var sh = I.shine; if (!sh.naturalWidth) return; var f = (t / 820 * 16) % 16, n0 = Math.floor(f), m = f - n0, cw = sh.naturalWidth / 4, ch = sh.naturalHeight / 4; [[n0, 1 - m], [(n0 + 1) % 16, m]].forEach(function (z) { ctx.save(); ctx.globalAlpha = a * z[1]; ctx.globalCompositeOperation = "lighter"; ctx.drawImage(sh, cw * (z[0] % 4), ch * (z[0] >> 2), cw, ch, ox - 165, oy - 120, 330, 240); ctx.restore(); }); };
  ctx.save(); var dim = 0.45 * cl(t / 120) * (1 - cl((v - 40) / 230)); if (dim > 0) { ctx.fillStyle = "rgba(8,10,24," + dim.toFixed(3) + ")"; ctx.fillRect(0, -1200, w, h + 1400); }
  var hx = 0, hy = 0; if (q > 0 && q < 200) { hy = q < 34 ? q / 34 * 9 : q < 84 ? 9 - (q - 34) / 50 * 20 : -11 * Math.pow(1 - (q - 84) / 116, 2) * (q < 200 ? 1 : 0); } /* drop, hop, settle */
  ctx.translate(cx + hx, cy); ctx.scale(k, k);
  if (q > 0 && q < 900) { img("glow", 0, 0, 330, 0.5 * (1 - cl(q / 220)), true); avsSmoke(ctx, q, 0, false); }
  if (v < 34) {
    var e = Math.pow(cl(t / AVS_IN), 1.7), off = (1 - e) * 215, sq = q > 0 ? Math.exp(-q / 60) : 0, sc = 1 + (1 - e) * 0.25 + sq * 0.09 + Math.max(0, q) / 885 * 0.045 + (q > 200 ? Math.sin((q - 200) / 150) * 0.006 : 0), al = cl(t / 75);
    if (t < AVS_IN) for (var g = 4; g > 0; g--) { img("v", -47 - off - g * 21, -21 - off * 0.1, 150 * sc, 0.15 * al); img("s", 48 + off + g * 21, 22 + off * 0.1, 150 * sc, 0.15 * al); }
    if (q > 0 && q < 260) img("burst", 0, 0, 210 + 260 * (1 - Math.exp(-q / 55)), 1 - cl((q - 40) / 220), true, q / 1500);
    ctx.save(); ctx.translate(0, hy); ctx.scale(sc * (1 + sq * 0.05), sc * (1 - sq * 0.07)); var b = q > 0 ? Math.exp(-q / 45) * -7 : 0; img("v", -47 - off - b, -21 - off * 0.1, 150, al); img("s", 48 + off + b, 22 + off * 0.1, 150, al);
    if (q > 0 && q < 100) { img("v", -47 - b, -21, 150, (1 - q / 100) * 0.9, true); img("s", 48 + b, 22, 150, (1 - q / 100) * 0.9, true); }
    if (q > -30) shine(0, 0, 0.95 * cl((q + 30) / 60));
    [[-116, -78, 120], [104, -44, 330], [-46, 62, 520], [92, 78, 700]].forEach(function (z) { var u = (q - z[2]) / 260; if (u > 0 && u < 1) img("star", z[0], z[1], 58 * Math.sin(u * Math.PI), Math.sin(u * Math.PI), true, u * 1.2); }); /* glints on the corners */
    ctx.restore(); if (v < 0) avsSmoke(ctx, q, 0, true);
    if (v > -60) { var bg = cl((v + 60) / 60); img("beam", 200 * C60 * 2 * (1 - bg), -200 * S60 * 2 * (1 - bg), 900, 0.55 * bg, true, -Math.PI / 3, 30); } /* the beam arrives from the upper right */
  }
  if (q > 20 && v < 60) for (var j = 0; j < 26; j++) { var t1 = q - 20 - avsR(j, 1) * 380, L = 380 + 420 * avsR(j, 2), u1 = t1 / L; if (u1 <= 0 || u1 >= 1) continue; var an = avsR(j, 3) * 6.283, rr = 85 + 60 * avsR(j, 4) + 55 * Math.sqrt(u1), tw = 0.55 + 0.45 * Math.sin(t / 45 + j * 2); img("star", Math.cos(an) * rr * 1.12, Math.sin(an) * rr * 0.92 - 16 * u1, 9 + 12 * avsR(j, 5), Math.sin(u1 * Math.PI) * tw, true); } /* sparkles drifting off */
  if (v > 0) {
    avsSmoke(ctx, v - 25, 1, false); avsFire(ctx, v, 1);
    if (v >= 34 && v < 330) { var u = cl((v - 34) / 236), mv = 1 - Math.pow(1 - u, 1.8), a = 1 - cl((u - 0.35) / 0.65), sl = 62 * mv, sp = 13 * mv, wh = 0.7 * (1 - cl(v / 130)); /* the halves slide along the cut */
      var tx = C60 * sl - S60 * sp, ty = -S60 * sl - C60 * sp; img("top", tx, ty, 346, a); img("bot", -tx, -ty, 346, a); if (wh > 0) { img("top", tx, ty, 346, wh * a, true); img("bot", -tx, -ty, 346, wh * a, true); } }
    if (v < 300) { var bw = 1 - cl((v - 30) / 270); img("beam", 0, 0, 1250, bw, true, -Math.PI / 3, 12 + 62 * bw); img("beam", 0, 0, 1250, bw, false, -Math.PI / 3, 6 + 34 * bw); }
    avsFire(ctx, v, 0);
    if (v < 170) { var fl = v < 20 ? 1 : 1 - (v - 20) / 150; img("burst", 0, 0, 320 + v * 1.2, fl * 0.9, true, 0.7); img("glow", 0, 0, 300 + 130 * fl, fl * fl * 0.95, false); img("glow", 0, 0, 560, Math.pow(fl, 3) * 0.6, true); }
    avsSmoke(ctx, v - 25, 1, true);
    for (var m = 0; m < 7; m++) { var u2 = (v - 40 - m * 18) / (430 + 200 * avsR(m, 9)); if (u2 <= 0 || u2 >= 1) continue; var a2 = avsR(m, 6) * 6.283, r2 = 70 + 110 * avsR(m, 7) + 40 * u2, gx = Math.cos(a2) * r2 * 1.15, gy = Math.sin(a2) * r2 * 0.8 - 24 * u2, gs = 26 + 30 * avsR(m, 8), rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gs / 2); rg.addColorStop(0, "rgba(255,110,50," + (0.6 * Math.sin(u2 * Math.PI)).toFixed(3) + ")"); rg.addColorStop(1, "rgba(255,60,20,0)"); ctx.fillStyle = rg; ctx.fillRect(gx - gs / 2, gy - gs / 2, gs, gs); } /* red embers */
    for (var i = 0; i < 46; i++) { var lf = 300 + 480 * avsR(i, 11), u3 = v / lf; if (u3 >= 1) continue; var a3 = avsR(i, 12) * 6.283, sp3 = 90 + 210 * avsR(i, 13), ez = 1 - Math.pow(1 - u3, 2.4), x3 = Math.cos(a3) * sp3 * ez, y3 = Math.sin(a3) * sp3 * ez * 0.95 + 70 * u3 * u3, ln = (16 * (1 - u3) + 3) * (0.6 + avsR(i, 14)), th = 1.1 + 1.3 * avsR(i, 15);
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.translate(x3, y3); ctx.rotate(Math.atan2(Math.sin(a3) * (1 - u3) + 0.75 * u3, Math.cos(a3) * (1 - u3))); ctx.fillStyle = "rgba(255," + (150 + 90 * avsR(i, 16) | 0) + ",70," + (1 - u3).toFixed(2) + ")"; ctx.fillRect(-ln / 2, -th / 2, ln, th); ctx.restore(); } /* sparks */
  }
  ctx.restore();
  if (v > 0 && v < 150) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,225,160," + (0.34 * (1 - v / 150)).toFixed(3) + ")"; ctx.fillRect(0, -1200, w, h + 1400); ctx.restore(); }
}
(function () { var d0 = drawArenaFrame; drawArenaFrame = function (ctx, w, h) { var t = AVS.t0 ? performance.now() - AVS.t0 : -1, s = t >= 0 && t < AVS_TAIL ? arenaVsShake(t) : null; if (s) { ctx.save(); ctx.translate(w / 2 + s[0], h + s[1]); ctx.scale(1.02, 1.02); ctx.translate(-w / 2, -h); } d0(ctx, w, h); if (s) ctx.restore(); if (t >= 0) arenaVsDraw(ctx, w, h, t); };
  var a0 = arenaSettleAsk; arenaSettleAsk = function (x) { return Promise.all([a0(x), new Promise(function (r) { setTimeout(r, Math.max(0, AVS.t0 + AVS_END - 60 - performance.now())); })]).then(function (q) { return q[0]; }); };
  var s0 = arenaSettleStart; arenaSettleStart = function () { AVS.t0 = performance.now(); var st = document.createElement("style"); st.textContent = "#arenaTimerSub{visibility:hidden}"; document.head.appendChild(st); setTimeout(function () { st.remove(); }, AVS_END - 60); var s2 = document.createElement("style"); s2.textContent = ".arena-actions{visibility:hidden}"; document.head.appendChild(s2); s0(); }; })();
