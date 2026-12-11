// Builds the PUBLIC copy of the game: strips comments + whitespace from every JavaScript <script> block and shortens
// names INSIDE functions (esbuild leaves global/top-level names alone, so HTML onclick= and the Unity bridge still work).
// The commented working file is never touched - this writes a separate output. Base64 data blocks (music, images) are left as-is.
//   node tools/build-public.js [in=test/index.html] [out=dist/public.html] [--ws]   (--ws = whitespace+comments only, no name shortening)
// Proven behaviourally identical to the source (dev/tests/public_build.js: forge RNG hash + parse; and the balance meta sim matches to the digit).
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
function loadEsbuild() { for (const p of ["/opt/npm-tools/node_modules/esbuild", process.env.ESBUILD, path.join(ROOT, "node_modules/esbuild"), "esbuild"]) { if (!p) continue; try { return require(p); } catch (e) {} } throw new Error("esbuild not found"); }
const esbuild = loadEsbuild();

// which <script type> values hold JavaScript (bare = no type attr counts as JS); anything else (octet-stream music, json, importmap) is left untouched
const JS_TYPES = ["", "text/javascript", "application/javascript", "module"];
function scriptType(attrs) { const m = /type\s*=\s*["']?([^"'\s>]+)/i.exec(attrs || ""); return m ? m[1].toLowerCase() : ""; }

async function buildPublic(inFile, outFile, wsOnly) {
  const html = fs.readFileSync(inFile, "utf8");
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m, out = "", last = 0, srcBytes = 0, outBytes = 0, blocks = 0, skipped = 0;
  const jobs = [];
  while ((m = re.exec(html))) { const type = scriptType(m[1]); const isModule = type === "module";
    jobs.push({ index: m.index, end: re.lastIndex, attrs: m[1], body: m[2], js: JS_TYPES.indexOf(type) >= 0, isModule }); }
  for (const j of jobs) {
    out += html.slice(last, j.index); last = j.end;
    if (!j.js || j.body.trim().length < 2) { out += "<script" + j.attrs + ">" + j.body + "</script>"; if (j.js) ; else skipped++; out; continue; }
    let code;
    try { const r = await esbuild.transform(j.body, { minifyWhitespace: true, minifyIdentifiers: !wsOnly, minifySyntax: !wsOnly, legalComments: "none", loader: "js" }); code = r.code; }
    catch (e) { console.error("  ! block at " + j.index + " not minified (" + e.message + ") - left as-is"); out += "<script" + j.attrs + ">" + j.body + "</script>"; skipped++; continue; }
    if (/<\/script/i.test(code)) code = code.replace(/<\/script/gi, "<\\/script");
    srcBytes += j.body.length; outBytes += code.length; blocks++;
    out += "<script" + j.attrs + ">" + code + "</script>";
  }
  out += html.slice(last);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, out);
  return { blocks, skipped, srcBytes, outBytes, fileBefore: html.length, fileAfter: out.length };
}
module.exports = { buildPublic };

if (require.main === module) {
  const a = process.argv.slice(2).filter((x) => x !== "--ws"), wsOnly = process.argv.includes("--ws");
  const inFile = a[0] || path.join(ROOT, "test/index.html"), outFile = a[1] || path.join(ROOT, "dist/public.html");
  buildPublic(inFile, outFile, wsOnly).then((r) => {
    console.log((wsOnly ? "ws+comments" : "full") + "  scripts:" + r.blocks + " skipped:" + r.skipped);
    console.log("  script bytes " + r.srcBytes + " -> " + r.outBytes + " (" + (100 * (1 - r.outBytes / r.srcBytes)).toFixed(1) + "% smaller)");
    console.log("  whole file  " + r.fileBefore + " -> " + r.fileAfter + " bytes -> " + path.relative(ROOT, outFile));
  }).catch((e) => { console.error(e); process.exit(1); });
}
