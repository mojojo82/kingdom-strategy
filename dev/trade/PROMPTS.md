# Trade Route art prompts (ChatGPT) - word for word

## River background v1 (2 Dec 2026, Harley: "use chatgpt to create new seamless graphics for the side of the land. in our case it should not be snow")
Fresh chat. Attached: 1) art/originals/ground/ref_current_land.png (our land colours) 2) art/originals/nodes/breadmill/gpt_style3.png (art style)
3) dev/plans/refs/trade_ships/hsh_my_ships_empty_slots.png (High Seas Hero's river - layout / camera only).
Result: art/originals/trade/river_gpt_v1.webp (1024x1536, taken from the chat as WebP q92). Game copy: dev/trade/make_river_tile.py (bottom 160 rows
cross-faded into the top -> 1024x1376, tiles from bottom to top).

```
Create a background picture for the "Trade Route" screen of a mobile strategy game: a wide RIVER seen from high above, flowing straight up the screen, with land banks on both sides. Portrait, 1024x1536. Merchant ships will be drawn on top of it later, so leave the water completely empty.

LAYOUT (like image 3, but NOT snow and with NO interface): the river fills the middle ~72% of the width and runs the full height of the picture; the left and right ~14% are land. The banks wiggle gently, but the river keeps roughly the same width all the way down. Image 3 is only for the layout and the camera angle - ignore its snow, ice, trees, buttons, text and ship slots.

SEAMLESS: the picture must tile VERTICALLY - the top edge must continue perfectly into the bottom edge (same bank positions, same land and water at both edges), because it will scroll forever as the ships sail. No vignette, no edge darkening, no light gradient from top to bottom.

LAND: warm green grass with exactly the olive tint of the grass in image 1 (about #8D9C3E), with a few patches of the warm orange-brown dirt from image 1. Natural river edges: a strip of light sand and smooth grey rocks along the water, a few clumps of reeds, small bushes, a few small round trees, a couple of tiny wooden posts or a small wooden jetty. Keep the details small and spread out, nothing tall that would hang over the water.

WATER: clear blue-teal water, a little lighter and greener near the banks and deeper blue in the middle, with soft painted ripples and a few faint current streaks running up the river. No boats, no ice, no foam blobs, no text.

STYLE: hand-painted, soft and polished like image 2 (the soft painted mobile-game style of our map pieces), seen from high above with a slight angle like image 3. Gentle light from the upper left.
```
