# Kingdom Strategy — start here

Before doing anything else, read **HANDOVER.md** (the full handover). Version history is in **dev/NOTES.md** (newest at the bottom).

Rules that matter most (details in HANDOVER.md):
- Work on `test/index.html` (the TEST game). Copy to the root `index.html` (LIVE) **only when Harley says so** — "test first, then live".
- Harley is not a programmer: short, plain-language reports. Ask before anything expensive or irreversible; when he says stop or wait, stop.
- Reproduce a bug before fixing it, and measure before and after. Testing is headless Chromium only — never claim it was tested on his phone.
- New UI: the SIMPLE STYLE, cocoa (Harley ticked it 30 Dec 2026; in TEST since v2160 on Backpack, Mail + reports (v2161), Shop (v2163), Events + Strongest Overlord (v2165), VIP + Choose a Hero (v2168), all pop-up windows + Alliance (v2169; no painted title banner any more except the Arena), Troops, Formations, Research, Infirmary and the City tabs; Members (v2170), Skins (v2171), Weapons (v2172), the alliance banner maker (v2173)): flat colours, rounded blocks, one darker lip, no banners, no gold frames. Colours (`--kc-*`), classes (`kc-card`, `kc-btn`, `kc-sl`, `kc-n`, `simpleHead`) and the saved blue / sand options: dev/mockups/SIMPLE_STYLE.md. Item icons and the grey bottom bar are never altered. **Do NOT change the blue UI on Conquest or the Arena** (Harley, 30 Dec) - `OLD=... node dev/tests/simple_style.js` compares them. Screens not moved yet keep their old look until he asks.
- The old square cyan / tan button = the **classic button style**, saved in dev/mockups/CLASSIC_BUTTONS.md (Harley, 30 Dec: big chance he switches all buttons back - never delete that file, classic_buttons.css or its pictures).
- Each version: bump the number, add a dev/NOTES.md entry, commit and push. Publish to the claude.ai artifact only now and then, not every version.
- Anti-cheat revert (`AC_REVERT`) stays off until Harley asks. No player tracking or analytics.
- Mobile first: don't touch the mobile layout unless asked (PC is only for Harley's testing).
- Heroes/skills work the same in Conquest and Arena; combat has no dice; bots get the same kit as players; don't add new stats. Check balance changes with `node dev/balance/run.js`.
- Save every ChatGPT / Atlas art prompt word for word in that art type's PROMPTS.md (dev/icons, dev/frames, dev/fx, dev/bosses, dev/levels, dev/skins ...).
- New avatar frames: follow "START HERE" at the top of dev/frames/PROMPTS.md (thin ~3 px line, flat matte shapes; Harley, 31 Dec) - the older glossy prompts there are retired.
- Art: keep the full-size original in `art/originals/` plus a phone-size copy; show a mockup before new art goes in.
  - **Shop pages and events: make illustrated pictures with GPT freely, no need to ask or mock up first** (Harley, 30 Dec: "for shop pages and events you are free to make illustrative images with gpt. Kingshot uses them everywhere"). Save the prompts, show him the result in the report.
- The meta build (strongest overall weapon build) must stay on top: after any combat/weapon change run `node dev/balance/run.js --only meta`.
- Hero animation frames: always keep a keyed LARGE set (>= 3x on-screen size, ~510 px+ tall) in `art/originals/heroes/<hero>/large/` as a buffer for sizing heroes up later (see HANDOVER.md).
- Atlas clips cost real money (Harley, 18 Nov 2026 - see HANDOVER.md "Atlas canvas and spending rules"):
  - The start frame must leave room for the WHOLE move (raised weapon, forward swing, cape) on every side. Atlas only returns ~1152x768, so a bigger canvas means a smaller hero; never pad just one side.
  - One test run before any batch: check its output size and edges first, never queue several runs of an untested setup.
  - Edge check = hero AND weapon at least 20 px from every edge in every frame (measure, don't eyeball). Previews must never crop the clip.
  - When Harley gives feedback ("bigger canvas"), fix the actual clip, not just the preview. If it could mean either, ask.
  - Clips that depend on each other (plunge -> rise): one at a time, wait for Harley's "looks ok" before the next.
  - Say the cost and remaining Atlas balance before a run; if a fix might not work, ask before spending.
- Glows and drop shadows (Harley, 29 Dec 2026): whenever a version adds or changes a glow or drop shadow - above all on the World map, Conquest or the Arena - TELL HIM in the report and add a line to **dev/GLOWS.md** (it lists all the ones there now). Prefer glows painted into the picture.
