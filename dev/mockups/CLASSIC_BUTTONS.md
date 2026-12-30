# The classic button style (saved 30 Dec 2026)

Harley: "lets record the surviving buttons in forge as 'classic button style' then change them over to the new style. There is a big chance i might switch all the buttons back to that style at some point so i need a recorded entry of it somewhere as a backup".

**What it looks like:** almost square corners, a dark edge, a thin light line just inside it, a flat fill, white title-font text with a dark outline, a small dark lip underneath.
Pictures: `art/originals/ui/classic_buttons/` - `forge_classic.webp` (the Forge as it was in v2161), `forge_piece_classic.webp`, and the cocoa pages wearing it: `pages_classic_own_colours.webp`, `pages_classic_page_colours.webp`.

## The recipe
```css
background:BG; border:2px solid EDGE; border-radius:10px;
box-shadow:inset 0 0 0 2px BG, inset 0 0 0 3px RING, 0 2px 0 EDGE;
color:#fff; font:400 15px 'KS Title','Lilita One',sans-serif; letter-spacing:.3px;
-webkit-text-stroke:.12em INK; paint-order:stroke fill; text-shadow:0 1px 1px rgba(0,40,60,.35);
/* disabled: opacity .5 */
```
| Colour | BG | EDGE | RING | INK | Used for |
|---|---|---|---|---|---|
| Cyan (default) | #2bc8e2 | #136a80 | #a8eef6 | #0d4a5c | main buttons, the picked choice |
| Tan | #c9ab68 | #6f5c38 | #f0dea8 | #4a3410 | a choice that is not picked, quiet buttons |
| Orange-red | #d9774f | #7a2f14 | #f6c3ad | #5a1f0c | Dismantle (warning) |
| Red | #ef6b52 | #7a2a1c | #ffc2b3 | #4a1208 | dangerous Yes in the "are you sure?" box |
| Slate | #3a6280 | #16304a | #8fb3cc | #0b1a26 | spare |

Sizes in the Forge: normal 15px text, padding 6px 12px; small 13px, 3px 9px; FORGE 24px, 8px (cost line 13px); Auto 16px, 100px wide.
In the game: class `ks-btn` (+ `ks-tan` / `ks-slate`), or the `--ksb-bg / -edge / -ring / -ink` variables. It is still used by every window that has not moved to the simple style.

## How to switch back
- **Forge:** delete the CSS block "v2162 Forge buttons in the simple style" in `test/index.html`; the classic rules are still underneath.
- **Cocoa pages** (Troops, Infirmary, Formations, Research, Backpack, Mail): paste `classic_buttons.css` before the last `</style>`. Part 1 = cyan and tan; add Part 2 to keep green / blue / orange / brown.
- See it first: `node dev/mockups/forge_buttons.js OUT` puts that exact file on the real pages.
- The last version with classic buttons in the Forge is v2161 (commit 8891a2d4).
