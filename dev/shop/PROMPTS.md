# Shop art prompts (ChatGPT)

Harley, 30 Dec 2026: "for shop pages and events you are free to make illustrative images with gpt. Kingshot uses them everywhere".

## Gems page (v2164)
ChatGPT: https://chatgpt.com/c/6b34f1e1-57e8-83ec-bb22-5f3313ba80d9
Attached: `art/originals/items/style_row1_backpack_items.png`, `art/originals/items/ks/cut/gems.png`, `art/originals/events/style_ref_banner.png`.

**1. Header** -> `art/originals/shop/gems/banner_gpt.webp`
> Illustration for a mobile strategy game's shop page: the header picture of the "Gems" tab. Match the painting style of the third attached image (rich, polished, warm fantasy game art) and use exactly the same blue cut gem as the second image. The first image is only for the item style.
>
> Scene: a royal treasure vault. On the RIGHT half, a huge glittering mountain of blue cut gems pours out of an open gold-and-royal-blue treasure chest and tumbles towards the viewer, a few big hero gems in front catching the light, gold coins scattered between them, soft blue light glowing up from the pile, tiny sparkles. The LEFT 45% is calm: the dim vault wall with a navy-and-gold hanging banner and stone columns, softly out of focus and darker, because game text will be placed there. No people.
>
> Very wide composition: everything important must sit in the middle horizontal band of the picture (the top quarter and the bottom quarter will be cropped off), the pile reaching the right edge. No text, no letters, no logo, no frame, no user interface. Landscape 1536x1024.

**2. The six packs** (same chat) -> `art/originals/shop/gems/sheet_gpt.webp`, cut by `dev/shop/cut_gems.py`
> Now a sprite sheet of the six gem packs sold on that page, in the same painting style and with exactly the same blue cut gem, with the clean dark outline of the item icons in the first image. A strict grid of 3 columns x 2 rows, six separate objects, each centred in its own cell with generous empty space around it, nothing touching or crossing into another cell, front three-quarter view, each clearly richer than the one before:
> 1) two loose gems
> 2) a small handful of five gems
> 3) a neat pile of about twelve gems
> 4) a brown leather sack, open at the top, brimming with gems, a few on the ground
> 5) an open royal-blue and silver treasure chest overflowing with gems
> 6) a huge open gold and purple royal treasure chest overflowing with a mountain of gems, gems spilling all around it
> Background: one completely flat solid magenta #FF00FF everywhere, no shadows on the background, no glow, no sparkles, no floor. No text, no numbers, no frames. Landscape 1536x1024.

`code_v1_*.png` = the first version (v2163), built in code from our gem icon.
