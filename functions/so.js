/* v2118 (Harley 28 Dec 2026): STRONGEST OVERLORD - a six-day solo event (Kingshot's Hall of Governors / Strongest Governor format). Rules only, no I/O.
   Each day is a block { id, name, tasks, mul, chests } that other events can reuse. Settings: <root>config/so { cfg, start } (admin console); a missing part
   = the numbers below. Plan + tests: claude/strongest-overlord-*.md. Version 1 = new kingdoms (no Overlord Gear points), version 2 adds Arcsteel.
   Points for a task = floor(amount today / per) x pts. src "s" = the server counts it itself; the rest the game reports (daily limits: max). */
const DAY = 86400000;
const TASKS = {
  su_b: { per: 1, pts: 30, max: 2e5 },      /* minutes of construction / research speedups used */
  sp_fw: { per: 1000, pts: 1, max: 5e10 }, sp_st: { per: 200, pts: 1, max: 1e10 }, sp_go: { per: 50, pts: 1, max: 2.5e9 }, /* spent on building upgrades */
  g_fw: { per: 1000, pts: 8, max: 3e8 }, g_st: { per: 200, pts: 8, max: 6e7 }, g_go: { per: 50, pts: 8, max: 1.5e7 }, /* gathered on the map today */
  mon: { per: 1, pts: 3000, max: 400 },
  ship: { per: 1, pts: 5000, cap: 4, src: "s" }, raid: { per: 1, pts: 5000, cap: 4, src: "s" }, arena: { per: 1, pts: 3000, cap: 5, src: "s" },
  sh_r: { per: 1, pts: 200, max: 2e4 }, sh_e: { per: 1, pts: 600, max: 2e4 }, sh_l: { per: 1, pts: 1500, max: 2e4 }, /* hero shards used on stars */
  book: { per: 1, pts: 50, max: 2e5 }, valor: { per: 10, pts: 1, max: 1e10 },
  tick: { per: 1, pts: 80, max: 1e5 }, ess: { per: 1, pts: 150, max: 1e6 }, forge: { per: 1, pts: 4, max: 1e6 },
  troop: { per: 1, pts: 1, max: 1e9 },      /* already points: count x tier value */
  su_t: { per: 1, pts: 30, max: 2e5 },
  su_hc: { per: 1, pts: 10, max: 2e5 }, su_hr: { per: 1, pts: 10, max: 2e5 }, su_ht: { per: 1, pts: 10, max: 2e5 }, /* v2153 Hero Day only, a third of City / Troop Day: minutes of construction, research, training speedups, a row each */
  arc: { per: 1, pts: 10, src: "s", v2: 1 }, top: { per: 1, pts: 10, src: "s" }
};
const TIERS = [9, 12, 15, 24, 36, 54, 75, 105, 135, 180];
const ALL = ["su_b", "sp_fw", "sp_st", "sp_go", "g_fw", "g_st", "g_go", "mon", "ship", "raid", "sh_r", "sh_e", "sh_l", "book", "valor", "tick", "ess", "forge", "troop", "su_t", "arena", "arc", "top"];
const HERO0 = ["sh_r", "sh_e", "sh_l", "book", "valor", "top"], HERO = ["sh_r", "sh_e", "sh_l", "book", "valor", "su_hc", "su_hr", "su_ht", "top"];
const DEFAULT = {
  on: true, auto: false, repeat: true, hero: "zarek", every1: 14, until: 70, every2: 28, frame: "coronation", frameDays: 30, tiers: TIERS, pts: {},
  days: [
    { id: "city", name: "City Day", mul: 1, tasks: ["su_b", "sp_fw", "sp_st", "sp_go", "top"] },
    { id: "gather", name: "Gathering Day", mul: 1, tasks: ["g_fw", "g_st", "g_go", "mon", "ship", "raid", "top"] },
    { id: "hero", name: "Hero Day", mul: 1, tasks: HERO },
    { id: "arsenal", name: "Arsenal Day", mul: 1, tasks: ["tick", "ess", "forge", "top"] },
    { id: "troop", name: "Troop Day", mul: 1, tasks: ["troop", "su_t", "top"] },
    { id: "power", name: "Power Day", mul: 3, tasks: ALL }],
  chests: [
    { at: 10000, items: { food: 100000, wood: 100000, event_tokens: 10 } },
    { at: 30000, medal: 1, items: { speedup_construction_5m: 10, speedup_research_5m: 10, speedup_training_5m: 10, speedup_healing_5m: 10 } }, /* v2166: + Healing */
    { at: 75000, items: { gems: 500, conquest_books: 10 } },
    { at: 150000, medal: 1, items: { gems: 1000, weapon_tickets: 2, item_ufrag_epic: 1 } },
    { at: 250000, items: { speedup_general_1h: 3, essence: 50, item_ufrag_legendary: 1 } }],
  medals: [{ at: 3, items: { gems: 500 } }, { at: 6, items: { so_shards: 10 } }, { at: 9, items: { essence: 200 } }, { at: 12, items: { so_shards: 20 }, arc2: 500 }],
  rankD: [[1, 5000, 10], [2, 4000, 8], [3, 3000, 7], [5, 2000, 5], [10, 1500, 4], [20, 1000, 3], [50, 600, 2], [100, 400, 1], [200, 200, 1], [0, 100, 0]].map((r) => ({ to: r[0], items: r[2] ? { gems: r[1], speedup_general_1h: r[2] } : { gems: r[1] } })),
  rankW: [[1, 20000, 40], [2, 15000, 30], [3, 10000, 25], [5, 7000, 20], [10, 5000, 15], [20, 3000, 10], [50, 2000, 7], [100, 1200, 5], [200, 800, 3], [0, 300, 1]].map((r) => ({ to: r[0], items: { gems: r[1], so_shards: r[2] } }))
};
const clone = (x) => JSON.parse(JSON.stringify(x)), day = (t) => Math.floor(t / DAY);
const num = (v, lo, hi, def) => { const n = Math.trunc(+v); return isFinite(n) && v !== null && v !== "" && n >= lo && n <= hi ? n : def; };
/* settings from the admin console -> clean settings. okItem(id) = can this item be given */
function normalize(c, okItem, bad) {
  const D = clone(DEFAULT); if (!c || typeof c !== "object") return D; const E = (m) => { throw bad ? bad(m) : new Error(m); };
  const items = (o, what) => { const out = {}; Object.keys(o || {}).forEach((id) => { const q = num(o[id], 0, 1e9, -1); if (id !== "so_shards" && okItem && !okItem(id)) E("can't use " + id + " in " + what); if (q < 0) E("bad amount of " + id + " in " + what); if (q) out[id] = q; }); if (!Object.keys(out).length) E(what + " needs at least one item"); if (Object.keys(out).length > 6) E("max 6 items in " + what); return out; };
  const hero = String(c.hero || D.hero).toLowerCase(); if (!/^[a-z0-9_]{1,24}$/.test(hero) || (okItem && !okItem("shards_" + hero))) E("no shards item for hero " + hero);
  const out = { on: c.on !== false, auto: c.auto === true, repeat: c.repeat !== false, hero, every1: num(c.every1, 7, 365, D.every1), until: num(c.until, 0, 1000, D.until), every2: num(c.every2, 7, 365, D.every2), frame: D.frame, frameDays: num(c.frameDays, 0, 365, D.frameDays), tiers: TIERS.map((v, i) => num((c.tiers || [])[i], 0, 1e5, v)), pts: {} };
  Object.keys(TASKS).forEach((k) => { const v = num((c.pts || {})[k], 0, 1e6, -1); if (v >= 0 && v !== TASKS[k].pts) out.pts[k] = v; });
  out.days = D.days.map((d, i) => { const x = (c.days || [])[i] || {}, t = (Array.isArray(x.tasks) && !(d.id === "hero" && String(x.tasks) === String(HERO0)) /* saved before v2153, never changed: the new list */ ? x.tasks : d.tasks).filter((k, j, a) => TASKS[k] && a.indexOf(k) === j); return { id: d.id, name: String(x.name || d.name).slice(0, 24), mul: num(x.mul, 1, 100, d.mul), tasks: t.length ? t : d.tasks }; });
  const list = (a, d, what, f) => (Array.isArray(a) && a.length ? a.slice(0, 12).map((x, i) => Object.assign(f(x || {}, i), { items: items((x || {}).items, what + " " + (i + 1)) })) : d);
  out.chests = list(c.chests, D.chests, "chest", (x, i) => { const at = num(x.at, 1, 1e9, 0); if (!at) E("chest " + (i + 1) + " needs points"); return x.medal ? { at, medal: 1 } : { at }; }).slice(0, 5).sort((a, b) => a.at - b.at);
  out.medals = list(c.medals, D.medals, "medal reward", (x) => { const m = { at: num(x.at, 1, 100, 1) }, a = num(x.arc2, 1, 1e6, 0); if (a) m.arc2 = a; return m; }).sort((a, b) => a.at - b.at);
  ["rankD", "rankW"].forEach((k) => { out[k] = list(c[k], D[k], k === "rankD" ? "daily rank" : "overall rank", (x) => ({ to: num(x.to, 0, 1e6, 0) })).sort((a, b) => (a.to || 1e9) - (b.to || 1e9)); });
  return out;
}
const dayTasks = (cfg, v, i) => ((cfg.days[i] || {}).tasks || []).filter((k) => TASKS[k] && (v === 2 || !TASKS[k].v2));
const taskPts = (cfg, k) => (cfg.pts && cfg.pts[k] != null ? cfg.pts[k] : TASKS[k].pts);
/* n = reported by the game, s = counted by the server */
function points(cfg, v, i, n, s) {
  let p = 0; dayTasks(cfg, v, i).forEach((k) => { const T = TASKS[k], a = Math.max(0, +(((T.src === "s" ? s : n) || {})[k]) || 0); p += Math.floor(Math.min(a, T.cap || T.max || 1e12) / T.per) * taskPts(cfg, k); }); return p;
}
function cleanCounts(n) { const o = {}; Object.keys(TASKS).forEach((k) => { if (TASKS[k].src === "s") return; const x = Math.floor(+((n || {})[k]) || 0); if (x > 0) o[k] = Math.min(x, TASKS[k].max); }); return o; }
const chestAt = (cfg, i, j) => { const c = cfg.chests[j], d = cfg.days[i]; return c && d ? c.at * d.mul : Infinity; };
const medalChest = (cfg, ref) => { const m = /^c:\d:(\d)$/.exec(ref); return !!(m && cfg.chests[+m[1]] && cfg.chests[+m[1]].medal); };
function medalCount(cfg, refs) { return (refs || []).filter((r) => medalChest(cfg, r)).length; }
function realItems(cfg, items) { const o = {}; Object.keys(items || {}).forEach((k) => { const id = k === "so_shards" ? "shards_" + cfg.hero : k; o[id] = (o[id] || 0) + items[k]; }); return o; }
/* which event runs now. start = a hand-made start { day (utc day of day 1), v } or { off: true }; made = when the kingdom opened.
   -> null or { key (= utc day of day 1), v, i (0-5 = the day, 6 = results day) } */
function eventAt(cfg, start, made, now) {
  if (!cfg || !cfg.on) return null; const d = day(now), at = (k, v) => (d >= k && d <= k + 6 ? { key: k, v: v === 2 ? 2 : 1, i: d - k } : null);
  if (start && start.off) return null; if (start && start.day) { const e = at(start.day, start.v); if (e) return e;
    if (cfg.repeat && !cfg.auto && d > start.day) { const n = cfg.every1; return at(start.day + Math.floor((d - start.day) / n) * n, start.v); } } /* v2188 (Harley: every 2 weeks): a hand-made start comes back every every1 days */
  if (!cfg.auto || !(made > 0)) return null;
  const c = day(made); let k = c + 1; while ((k + 4) % 7 !== 1) k++; let v = 1; /* the first Monday after the opening day */
  for (let g = 0; g < 2000 && k <= d; g++) { const e = at(k, v); if (e) return e; const nx = k + cfg.every1; if (v === 1 && nx - c <= cfg.until) k = nx; else { v = 2; k += cfg.every2; } } return null;
}
/* v2187 Events > Calendar: the next event that hasn't started yet (within `ahead` days) -> { key, v } or null */
function nextAt(cfg, start, made, now, ahead) {
  if (!cfg || !cfg.on || (start && start.off)) return null; const d = day(now); if (start && start.day > d && start.day <= d + (ahead || 21)) return { key: start.day, v: start.v === 2 ? 2 : 1 };
  for (let i = 1; i <= (ahead || 21); i++) { const e = eventAt(cfg, start, made, (d + i) * DAY); if (e && e.key > d) return { key: e.key, v: e.v }; } return null;
}
/* equal scores: whoever got there first ranks higher */
function sortKey(pts, from, len, now) { const x = Math.min(1, Math.max(0, (now / DAY - from) / len)); return pts + Math.round((1 - x) * 9e5) / 1e6; }
/* bots: modest scores worked out from their name, never enough for the second chest, growing through the day. Not stored anywhere. */
function botDayPts(cfg, hash, o, tier, key, i, now) {
  const d = key + i, f = Math.min(1, Math.max(0, now / DAY - d)); if (f <= 0 || hash(o + "|so|" + key) > 0.6) return 0;
  const at = hash(o + "|sa|" + d) * 0.85; if (f <= at) return 0; const lim = chestAt(cfg, i, Math.min(1, cfg.chests.length - 1)) * 0.93, top = lim * (0.12 + 0.2 * (tier || 0) + 0.28 * hash(o + "|sp|" + d));
  const steps = 3 + Math.floor(hash(o + "|sn|" + d) * 9), got = Math.ceil(steps * (f - at) / (1 - at)) / steps; return Math.round(Math.min(lim, top) * got / 10) * 10 + Math.floor(hash(o + "|sr|" + d) * 10);
}
function botWeekPts(cfg, hash, o, tier, key, now) { let p = 0; for (let i = 0; i < 6; i++) p += botDayPts(cfg, hash, o, tier, key, i, now); return p; }
/* prize for a place among the players (bots never take one). Below the first chest = no prize; the last row ("everyone else") needs the second chest / six medals. */
function dayPrize(cfg, i, rank, pts) { if (pts < chestAt(cfg, i, 0)) return null; const r = cfg.rankD.find((x) => x.to && rank <= x.to); if (r) return r.items; const e = cfg.rankD.find((x) => !x.to); return e && pts >= chestAt(cfg, i, Math.min(1, cfg.chests.length - 1)) ? e.items : null; }
function weekPrize(cfg, rank, pts, medals) { if (pts < chestAt(cfg, 0, Math.min(1, cfg.chests.length - 1))) return null; const r = cfg.rankW.find((x) => x.to && rank <= x.to); if (r) return r.items; const e = cfg.rankW.find((x) => !x.to); return e && medals >= 6 ? e.items : null; }
module.exports = { TASKS, TIERS, DEFAULT, normalize, dayTasks, taskPts, points, cleanCounts, chestAt, medalCount, realItems, eventAt, nextAt, sortKey, botDayPts, botWeekPts, dayPrize, weekPrize, day };
