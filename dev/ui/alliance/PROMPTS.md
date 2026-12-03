# Alliance UI - image prompts (word for word)

## Mock player avatars (3 Dec 2026, ChatGPT in the built-in browser, fresh chat)
Harley: "for the mockup can you put some random pics there even if you have to get gpt to gen them". Mockup only (stand-in player profile pictures), not game art.
```
Make one square image (1536x1536): a 4 x 4 grid of 16 separate square profile pictures, like the random avatars players pick in a mobile strategy game. Each tile is its own small square picture with no text, no borders and no gaps (tiles touch edge to edge, exactly equal size). Make them varied and fun, a real mix like real players use: a grumpy orange cat, a howling grey wolf, a dark-red sci-fi eye, a bearded viking warrior, a cute shiba dog, a black panther, a pirate captain with an eye patch, a neon cyberpunk girl in a visor, a lion with a big mane, a snowy mountain peak at sunset, a smiling astronaut, a red sports car, a dragon head, a samurai helmet, a skull with roses, a fluffy white owl. Mixed styles (some photo-like, some painted, some cartoony, some 3D render). No real people, no famous characters, no logos, no text.
```

Result: dev/ui/alliance/avatars_grid_gpt.webp (1254 px, re-saved as webp q90 from the ChatGPT image - the browser download didn't land, so it was copied out of the page in pieces). Cut into 16 pictures (144 px) in dev/ui/alliance/avatars/ - used only by dev/tests/ally_members_e2e.js for the mockup.
