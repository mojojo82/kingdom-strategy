(async () => {
  const gl = terrGL.gl, p = terrGL.prog; if (!gl) return "no terrGL";
  const load = (n) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(n); im.src = "../art/originals/ground/tex_" + n + ".png"; });
  const ims = await Promise.all(["grass", "sand", "dirt"].map(load));
  ims.forEach((im, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); });
  gl.activeTexture(gl.TEXTURE0); gl.useProgram(p);
  gl.uniform1i(gl.getUniformLocation(p, "uPG"), 2); gl.uniform1i(gl.getUniformLocation(p, "uPS"), 3); gl.uniform1i(gl.getUniformLocation(p, "uPD"), 4);
  gl.uniform1f(gl.getUniformLocation(p, "uPer"), +(window.__PER || 6)); gl.uniform1i(gl.getUniformLocation(p, "uPaint"), 1);
  terrGLRender(true); return "painted " + ims.map((i) => i.width).join(",");
})()
