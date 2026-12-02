(async () => {
  const H = await require("./harness")({ who: "pb" }), P = H.P;
  const dump = (sel) => P.evaluate((sel) => { const el = document.querySelector(sel); if (!el) return sel + ": NONE"; const out = []; const walk = (e, d) => { if (out.length > 70 || d > 6) return; out.push("  ".repeat(d) + e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).join(".") : "") + (e.children.length ? "" : " '" + (e.textContent || "").trim().slice(0, 30) + "'")); Array.from(e.children).forEach((c) => walk(c, d + 1)); }; walk(el, 0); return out.join("\n"); }, sel);
  await P.evaluate(() => { setScreen("conquest"); var b = document.getElementById("idleStageBtn"); if (b) b.click(); }); await P.waitForTimeout(1000); console.log(await dump("#lsPop"));
  await P.evaluate(() => { document.getElementById("lsPop").style.display = "none"; setScreen("world"); window.__wb.openBucket(false); }); await P.waitForTimeout(800); console.log(await dump("#wbPop"));
  await P.evaluate(() => { document.getElementById("wbPop").style.display = "none"; setScreen("city", "buildings"); setBldView("list"); }); await P.waitForTimeout(1200); console.log(await dump("#buildingsModeContent"));
  await P.evaluate(() => { setBldView("rig"); }); await P.waitForTimeout(1500); await P.evaluate(() => { var r = document.querySelector("#rigView .rig-room[data-rk]"); if (r) r.click(); }); await P.waitForTimeout(800);
  console.log(await dump("#rigCard")); console.log(await dump("#rigView .rig-q")); console.log(await dump("#bldViewTabs"));
  await P.evaluate(() => { setScreen("city", "formations"); openHeroPick(0, 0); }); await P.waitForTimeout(1000); console.log(await dump("#heroPickSheet"));
  await P.evaluate(() => { document.getElementById("heroPickSheet").style.display = "none"; openPresetSheet(0); }); await P.waitForTimeout(800); console.log(await dump("#presetSheet"));
  await P.evaluate(() => { document.getElementById("presetSheet").style.display = "none"; setScreen("world"); openMonsterSearch(); }); await P.waitForTimeout(800); console.log(await dump("#monSearchSheet"));
  await P.evaluate(() => { document.getElementById("monSearchSheet").style.display = "none"; var id = Object.keys(monVisible)[0]; if (id) openMonsterCard(id); }); await P.waitForTimeout(800); console.log(await dump("#monCardOverlay"));
  await P.evaluate(() => { closeMonsterCard(); setScreen("more", "skins"); }); await P.waitForTimeout(1200); console.log(await dump("#skinsPanel"));
  console.log("ERRORS", H.errs.slice(0, 3)); await H.close();
})();
