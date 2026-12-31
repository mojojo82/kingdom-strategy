/* v2184+ (Harley 31 Dec 2026: "its not clear if its targetting anyone ... the targets have something more noticeable"): looks for a stunned hero, drawn over everything in a real recorded Arena fight.
   LOOK=hands | eye | chains | aura (AURA=sheet from dev/fx/fear_aura_loop.py); the rest = battle_showcase_rec.js (same env).  LOOK=eye node dev/tests/fear_look_mock.js OUT_DIR   Page only, nothing in the game changes. */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), LOOK = process.env.LOOK || "eye";
const real = fs.readFileSync, once = (g, a, b) => { if (g.split(a).length !== 2) throw new Error("hook: " + a.slice(0, 70)); return g.replace(a, () => b); };
function patch(G) {
  const i = G.indexOf("function drawStunMarks("), j = G.indexOf("\n", G.indexOf("ctx.restore(); }", i)); /* the old marks */
  G = G.slice(0, i) + LIB + G.slice(j + 1);
  G = once(G, "  var now = heroAnimNow || performance.now(), id = key +", "  if (heroStunTint) tint = tint || heroStunTint; var now = heroAnimNow || performance.now(), id = key +");
  G = once(G, "try { if (stF && !inLeap) heroAnimNow = stM[fkW]; drawOneHero(key, i);", "try { if (stF && !inLeap) heroAnimNow = stM[fkW]; stunWho = fkW; if (FEAR_LOOK === 'aura') auraDraw(ctx, fkW, i, 0); if (stF && FEAR_LOOK !== 'hands') heroStunTint = stunTintNow(stM[fkW]); drawOneHero(key, i); heroStunTint = null;");
  const k = G.indexOf("fearDrawPulse(ctx, arenaAnim"); if (k < 0) throw new Error("pulse"); const e = G.indexOf(";", k); G = G.slice(0, e + 1) + " stunLooksDraw(ctx);" + G.slice(e + 1); return G; }
const AURA = LOOK === "aura" ? "data:image/webp;base64," + real(process.env.AURA || "dev/fx/fear_aura_loop.webp").toString("base64") : "";
const LIB = `var auraIm = new Image(); auraIm.src = ${JSON.stringify(AURA)}; var auraS = {};
function auraDraw(ctx, id, i, L, at) { /* L 0 = behind him, 1 = in front; grows in 0.2 s, fades 0.35 s after the stun */
  var T = performance.now(), on = arenaStunned(id), S = auraS[id]; if (on && !S) S = auraS[id] = { t0: T, off: 0 }; if (!S) return; if (on) S.off = 0; else if (!S.off) S.off = T; if (S.off && T - S.off > 350) { delete auraS[id]; return; }
  var p = at || S.at; if (at) S.at = at; if (!p || !auraIm.width) return; var u = Math.min(1, (T - S.t0) / 200), al = S.off ? 1 - (T - S.off) / 350 : u, k = p.H * 1.62 / 250 * (0.7 + 0.3 * u) * (S.off ? 1 + 0.25 * (1 - al) : 1), f = Math.floor((T / 1000 * 26 + id.length * 7 + id.charCodeAt(2) * 3) % 40);
  ctx.save(); ctx.globalAlpha *= al; ctx.imageSmoothingQuality = "high"; ctx.drawImage(auraIm, (f % 8) * 220, (Math.floor(f / 8) + L * 5) * 250, 220, 250, p.x - 110 * k, p.feet + 5 - 226 * k, 220 * k, 250 * k); ctx.restore(); }
var FEAR_LOOK = ${JSON.stringify(LOOK)}, stunWho = null, heroStunTint = null;
function stunTintNow(t0) { var t = (performance.now() - t0) / 1000, b = 0.5 + 0.5 * Math.sin(t * 7); return FEAR_LOOK === "aura" ? "rgba(50,0,10,0.42)" : FEAR_LOOK === "chains" ? "rgba(40,6,14,0.55)" : "rgba(" + Math.round(40 + 90 * b) + ",0," + Math.round(10 + 12 * b) + ",0.86)"; }
function drawStunMarks(ctx, x, y, hs) { (arenaAnim.stunL || (arenaAnim.stunL = [])).push({ x: x, y: y, hs: hs, id: stunWho }); }
function stunEye(ctx, x, y, w, open, look) { var h = w * 0.62 * open; ctx.save(); ctx.translate(x, y); ctx.lineJoin = "round";
  var lid = function (k) { ctx.beginPath(); ctx.moveTo(-w / 2 * k, 0); ctx.quadraticCurveTo(0, -h * k, w / 2 * k, 0); ctx.quadraticCurveTo(0, h * k, -w / 2 * k, 0); ctx.closePath(); };
  lid(1.22); ctx.fillStyle = "#14040a"; ctx.fill(); lid(1.08); ctx.fillStyle = "#ff2d3f"; ctx.fill(); lid(0.9); ctx.fillStyle = "#ffe3a8"; ctx.fill();
  ctx.save(); lid(0.9); ctx.clip(); ctx.beginPath(); ctx.arc(look, 0, w * 0.2, 0, 6.283); ctx.fillStyle = "#d3122a"; ctx.fill(); ctx.beginPath(); ctx.ellipse(look, 0, w * 0.055, w * 0.19, 0, 0, 6.283); ctx.fillStyle = "#14040a"; ctx.fill(); ctx.restore(); ctx.restore(); }
function stunChain(ctx, x0, y0, x1, y1, hs, p) { var L = Math.hypot(x1 - x0, y1 - y0), st = 4.6 * hs, n = Math.max(1, Math.floor(L / st * p)), a = Math.atan2(y1 - y0, x1 - x0); ctx.save(); ctx.translate(x0, y0); ctx.rotate(a);
  for (var pass = 0; pass < 2; pass++) for (var i = 0; i < n; i++) { ctx.beginPath(); ctx.ellipse(i * st + st / 2, 0, st * 0.68, (i % 2 ? 0.8 : 2) * hs, 0, 0, 6.283); ctx.lineWidth = (pass ? 1.3 : 3) * hs; ctx.strokeStyle = pass ? (i % 2 ? "#ff5a4a" : "#e0283a") : "#14040a"; ctx.stroke(); } ctx.restore(); }
function stunLooksDraw(ctx) { var L = arenaAnim.stunL || []; arenaAnim.stunL = []; var T = performance.now(), big = (arenaAnim.fearFx || []).map(function (F) { return F.tgt; });
  if (FEAR_LOOK === 'aura') Object.keys(auraS).forEach(function (id) { if (!arenaStunned(id)) auraDraw(ctx, id, 0, 1); });
  L.forEach(function (q) { var t0 = (arenaAnim.stunAt || {})[q.id] || T, t = (T - t0) / 1000, e = arenaAnim.heroHp[q.id] || {}, key = q.id.slice(2), A = HERO_ANIMS[key], H = (A ? Math.min(46, A.dispH * (A.sizeMul || 1) * 0.92) : 34) * q.hs, feet = q.y + H + 3 * q.hs, pop = Math.min(1, t / 0.18), over = pop < 1 ? pop * 1.25 : 1 + 0.25 * Math.max(0, 1 - (t - 0.18) / 0.12), rider = HERO_DEFS[key] && HERO_DEFS[key].class !== "infantry", left = Math.max(0, e.st || 0);
    if (FEAR_LOOK === "aura") { auraDraw(ctx, q.id, 0, 1, { x: q.x, feet: feet, H: Math.max(H, 30 * q.hs) }); q.a = 1; return; }
    if (FEAR_LOOK === "hands") { if (big.indexOf(q.id) >= 0) return; var F = { x: q.x, feet: feet, f: Math.max(0.2, H / 150) }, fr = (t - 0.12) * 36; if (fr < 0) return; if (left < 0.45 && left > 0) fearFrame(ctx, "desc", Math.floor(fearDescIdx(0.45 - left) / FEAR_FX.step), F, 1); else fearFrame(ctx, "grab", Math.floor(fr / FEAR_FX.step * 1.6), F, 1); return; }
    if (FEAR_LOOK === "eye") { var w = (rider ? 19 : 26) * q.hs * over, bl = (t % 1.3) > 1.18 ? 0.15 : 1, op = Math.min(1, t / 0.25) * bl; stunEye(ctx, q.x, q.y - 7 * q.hs, w, Math.max(0.08, op), Math.sin(t * 2.2) * w * 0.1); return; }
    var hw = Math.max(9 * q.hs, H * 0.34), p = Math.min(1, t / 0.25); stunChain(ctx, q.x - hw, feet, q.x + hw, feet - H * 0.8, q.hs, p); stunChain(ctx, q.x + hw, feet, q.x - hw, feet - H * 0.8, q.hs, p);
    if (!q.max) { var M = arenaAnim.stunMax || (arenaAnim.stunMax = {}); if (!(M[q.id] >= left)) M[q.id] = left; if (t < 0.1) M[q.id] = left; q.max = M[q.id] || 3; }
    var r = 6.2 * q.hs * over, cy = q.y - 7 * q.hs, sm = Math.max(0, q.max - t); ctx.save(); ctx.beginPath(); ctx.arc(q.x, cy, r + 1.6 * q.hs, 0, 6.283); ctx.fillStyle = "#14040a"; ctx.fill(); ctx.beginPath(); ctx.moveTo(q.x, cy); ctx.arc(q.x, cy, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * sm / q.max); ctx.closePath(); ctx.fillStyle = "#ff2d3f"; ctx.fill(); ctx.beginPath(); ctx.arc(q.x, cy, r * 0.62, 0, 6.283); ctx.fillStyle = "#14040a"; ctx.fill(); ctx.font = "900 " + (8.5 * q.hs) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText(String(Math.max(1, Math.ceil(sm))), q.x, cy + 0.4 * q.hs); ctx.restore(); }); }
`;
fs.readFileSync = function (f) { const r = real.apply(fs, arguments); return typeof r === "string" && String(f) === path.join(ROOT, "test/index.html") ? patch(r) : r; };
require("./battle_showcase_rec.js");
