/* Mockup: World map Search window in the simple cocoa style (2 Jan 2027). Run inside the page. */
(() => {
  const B = "html body:not(#s1):not(#s2):not(#s3):not(#s4):not(#s5) #monSearchSheet";
  let css = `
${B} { background:var(--kc-s1) !important; border:0 !important; border-radius:24px 24px 0 0 !important; box-shadow:0 -4px 0 var(--kc-s2), 0 -10px 26px rgba(0,0,0,.35) !important; padding:11px 8px calc(11px + env(safe-area-inset-bottom)) !important; color:var(--kc-sink) !important; font-family:'KS Title','Lilita One',sans-serif; }
${B} .mq-top { display:flex; align-items:center; gap:7px; padding:0 2px 11px; }
${B} .mq-tab { flex:1 1 0; height:42px; border:0; border-radius:15px; background:var(--kc-stb); color:#fff; font:400 18px 'KS Title','Lilita One',sans-serif; padding:0; margin:0; }
${B} .mq-tab.on { background:#fff; color:var(--kc-s2); box-shadow:0 4px 0 rgba(0,0,0,.18); }
${B} .sm-x { position:relative; right:auto; top:auto; flex:none; }
${B} .mq-pg { background:var(--kc-spg); border-radius:22px; padding:9px 9px 13px; }
${B} .mq-row { display:flex; gap:9px; }
${B} .mq-pk { flex:1 1 0; min-width:0; display:flex; flex-direction:column; align-items:center; gap:4px; margin:0; padding:6px 4px 8px; border:3px solid transparent; border-radius:18px; background:var(--kc-scd); box-shadow:0 4px 0 var(--kc-slip); color:var(--kc-sink); font:400 14.5px/1.1 'KS Title','Lilita One',sans-serif; white-space:nowrap; }
${B} .mq-pk.on { border-color:var(--kc-sbl); background:#e4f1fd; box-shadow:0 4px 0 var(--kc-sbld); }
${B} .mq-pk .im { height:52px; display:flex; align-items:center; justify-content:center; } ${B} .mq-pk .im img { max-width:100%; max-height:52px; } ${B} .mq-pk .im .ri { width:44px; height:44px; }
${B} .kc-card { margin-top:12px; padding:9px 12px 13px; } ${B} .mq-pk:hover:not(.on) { background:var(--kc-scd); }
${B} .mq-t { font-size:16px; margin-bottom:6px; } ${B} .mq-its { display:flex; gap:10px; }
${B} .mq-lv { display:flex; align-items:baseline; justify-content:space-between; margin:13px 0 6px; font-size:17px; } ${B} .mq-lv small { font-size:13.5px; color:var(--kc-ssub); font-weight:400; }
${B} .mq-sl { display:flex; align-items:center; gap:8px; } ${B} .mq-sl .kc-btn { flex:none; width:42px; height:34px; font-size:22px; padding:0; }
${B} .mq-ft { display:flex; align-items:center; gap:10px; padding:9px 4px 3px; } ${B} .mq-en { flex:1; color:#fff; font-size:16px; line-height:1.25; } ${B} .mq-en small { display:block; font-size:13px; color:#e3d3c2; font-weight:400; }
${B} .mq-ft .kc-btn { flex:none; width:160px; height:46px; font-size:23px; }
`;
  /* the Backpack item squares, copied from the Trade Route rules */
  for (const s of document.styleSheets) { let R; try { R = s.cssRules; } catch (e) { continue; } for (const r of R) if (r.selectorText && r.selectorText.includes("#trWin .evw-tile")) { const q = r.selectorText.split(/,(?![^(]*\))/).filter((x) => x.includes("#trWin .evw-tile")).map((x) => x.replace("#trWin", "#monSearchSheet")).join(","); css += q + "{" + r.style.cssText + "}\n"; } }
  css += `${B} .mq-its .evw-tile { margin:0 !important; width:52px !important; height:52px !important; }`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  window.mqDraw = function () {
    const sh = document.getElementById("monSearchSheet"), S = monSearch, U = Math.min(MONSTER_MAX_LEVEL, (game.state.monsters.maxBeat | 0) + 1), en = game.monsterEnergy(), tab = (k, n) => '<button class="mq-tab' + (S.tab === k ? " on" : "") + '">' + n + "</button>";
    let h = '<div class="mq-top">' + tab("mon", "Monsters") + tab("res", "Resources") + '<div class="sm-x"></div></div><div class="mq-pg">';
    if (S.tab === "mon") { const rw = monsterRewards(S.type, S.level), its = [["food", 0], ["wood", 0], ["stone", 0], ["gold", 0]].map((x) => [x[0], rw.res[x[0]] || rw.extra[x[0]]]).filter((x) => x[1]);
      h += '<div class="mq-row">' + MONSTER_ORDER.map((k) => '<button class="mq-pk' + (S.type === k ? " on" : "") + '"><div class="im"><img src="' + MONSTER_DEFS[k].img + '"></div>' + MONSTER_DEFS[k].name + "</button>").join("") + "</div>";
      h += '<div class="kc-card"><div class="mq-t">Possible rewards</div><div class="mq-its">' + its.map((x) => evTile(x[0], x[1])).join("") + evTile("valor", rw.valor) + '<div class="evw-tile r4"><span class="art">' + ico("fragment") + "</span><b>1-2</b></div></div>";
      h += '<div class="mq-lv">Level ' + S.level + "<small>" + (S.level > U ? "🔒 locked · " : "") + "Highest unlocked " + U + '</small></div><div class="mq-sl"><button class="kc-btn b">−</button><input type="range" class="kc-sl" min="1" max="' + MONSTER_MAX_LEVEL + '" value="' + S.level + '" style="--p:' + (S.level - 1) / (MONSTER_MAX_LEVEL - 1) * 100 + '%"><button class="kc-btn b">+</button></div></div>';
    } else h += '<div class="mq-row">' + ["food", "wood", "stone", "gold"].map((r) => '<button class="mq-pk' + (S.res === r ? " on" : "") + '"><div class="im">' + RES_ICON[r] + "</div>" + r[0].toUpperCase() + r.slice(1) + "</button>").join("") + "</div>";
    h += '</div><div class="mq-ft"><div class="mq-en">' + (S.tab === "mon" ? "⚡ Stamina " + en + "/" + MONSTER_ENERGY_MAX + "<small>" + MONSTER_ENERGY_COST + " per attack" + (en < MONSTER_ENERGY_MAX ? " · +1 in " + fmtTime(game.monsterEnergyNextSec()) : "") + "</small>" : "<small>Finds the nearest node to your city</small>") + '</div><button class="kc-btn">Search</button></div>';
    sh.innerHTML = h; };
})();
