# Alliance UI - image prompts (word for word)

## Mock player avatars (3 Dec 2026, ChatGPT in the built-in browser, fresh chat)
Harley: "for the mockup can you put some random pics there even if you have to get gpt to gen them". Mockup only (stand-in player profile pictures), not game art.
```
Make one square image (1536x1536): a 4 x 4 grid of 16 separate square profile pictures, like the random avatars players pick in a mobile strategy game. Each tile is its own small square picture with no text, no borders and no gaps (tiles touch edge to edge, exactly equal size). Make them varied and fun, a real mix like real players use: a grumpy orange cat, a howling grey wolf, a dark-red sci-fi eye, a bearded viking warrior, a cute shiba dog, a black panther, a pirate captain with an eye patch, a neon cyberpunk girl in a visor, a lion with a big mane, a snowy mountain peak at sunset, a smiling astronaut, a red sports car, a dragon head, a samurai helmet, a skull with roses, a fluffy white owl. Mixed styles (some photo-like, some painted, some cartoony, some 3D render). No real people, no famous characters, no logos, no text.
```

Result: dev/ui/alliance/avatars_grid_gpt.webp (1254 px, re-saved as webp q90 from the ChatGPT image - the browser download didn't land, so it was copied out of the page in pieces). Cut into 16 pictures (144 px) in dev/ui/alliance/avatars/ - used only by dev/tests/ally_members_e2e.js for the mockup.

## R5 leader pip ideas (3 Dec 2026, ChatGPT in the built-in browser, fresh chat)
Harley: "instead of a crown come up with ideas for an r5 member pip. Use gpt. Potentially the the pip will be displayed under their avatar". Attached: a crop of dev/ui/alliance/v2019_members.png (the leader card and the first rows).
```
The attached image is the alliance member list from my mobile strategy game (fantasy kingdom with heavy steampunk / engine tech, bright polished mobile-game art). The gold card at the top is the R5 alliance leader. I want to replace the crown and "LEADER" plate on the right with a small R5 rank PIP: a little badge that sits directly UNDER the leader's square avatar picture, centred, about as wide as the avatar and roughly a third of its height (a wide, short badge or a small round medal).

Design 9 different ideas for this R5 leader pip, laid out in a 3 x 3 grid on ONE square image, on a flat pure magenta (#FF00FF) background, each badge well separated with lots of magenta around it, nothing touching. Make them varied: for example a stack of five gold chevrons, a winged gold shield with "R5", a small royal crest with a red gem, a laurel wreath badge, a five-star rank bar, a gear-and-crown engine badge, a ribbon banner tab, a crowned hexagon plate, a glowing gold rank bar with five pips. Polished game UI icon style matching the attached screenshot: gold and royal colours, clean bold silhouette, soft shading, a thin dark outline so it reads at small size on a phone (40-60 px tall). The only text allowed is "R5" where it is part of the design; no labels, no numbers under the badges, no other text, no shadows on the background.
```
