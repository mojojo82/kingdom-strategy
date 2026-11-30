/* Flag wave flip-book builder (Harley 1 Dec 2026, Royal Castle II). Same code as cityFlagBuild() in test/index.html - kept here so
   dev/skins/flagwave_preview.js can run it on its own.
   img = sprite of the flag cloths, cfg = { n, amp, wl, shade, flags: [[sx, sy, w, h, dx, dy, pole]] }.
   Every 1 px column of a cloth is moved up/down by a wave that is 0 at the pole and grows towards the free end, travelling away
   from the pole; slopes get a little light/dark. Returns one canvas per flag: n frames side by side, each (w, h + 2 * pad). */
function cityFlagBuild(img, cfg) {
  var n = cfg.n, amp = cfg.amp, pad = Math.ceil(amp) + 2, out = [];
  cfg.flags.forEach(function (f, fi) {
    var sx = f[0], sy = f[1], w = f[2], h = f[3], pole = f[6], len = Math.max(8, pole), k = 2 * Math.PI / (cfg.wl * len), H = h + pad * 2;
    var cv = document.createElement("canvas"); cv.width = w * n; cv.height = H; var x = cv.getContext("2d");
    for (var i = 0; i < n; i++) {
      var ph = 2 * Math.PI * i / n, ox = i * w;
      x.globalCompositeOperation = "source-over";
      for (var c = 0; c < w; c++) {
        var u = Math.max(0, pole - c - 0.5), t = u / len, e = Math.pow(t, cfg.pow || 1.15), dy = amp * e * Math.sin(ph - k * u);
        x.drawImage(img, sx + c, sy, 1, h, ox + c, pad + dy, 1, h);
      }
      x.globalCompositeOperation = "source-atop";
      for (c = 0; c < w; c++) {
        var u2 = Math.max(0, pole - c - 0.5), t2 = u2 / len, e2 = Math.pow(t2, cfg.pow || 1.15);
        var sl = -amp * e2 * k * Math.cos(ph - k * u2), s = Math.max(-1, Math.min(1, sl)) * cfg.shade; /* slope of the cloth along its length */
        if (Math.abs(s) < 0.005) continue;
        x.fillStyle = s > 0 ? "rgba(255,246,225," + s.toFixed(3) + ")" : "rgba(10,14,40," + (-s).toFixed(3) + ")";
        x.fillRect(ox + c, 0, 1, H);
      }
    }
    out.push({ canvas: cv, w: w, h: H, pad: pad, dx: f[4], dy: f[5] - pad });
  });
  return out;
}
if (typeof module !== "undefined") module.exports = { cityFlagBuild: cityFlagBuild };
