# Hero card portraits v2 (ChatGPT, built-in browser) - 4 Dec 2026

Harley: "while we are here we should do a run of potential hero card replacements. main goal will be consistentcy. in the default avatars how they are
all standing and facing is good. very consistent. the hero cards pics are all over the place. get gpt to run through all the cards to make new images.
try to capture the same amount of the hero ie their head and a little bit of their upper torso. just image the avatars you just made but slightly
zoomed out a bit"

One fresh chat per hero. Attached, in this order: 1) art/originals/heroes/cards_v1_current/<hero>.png (the hero's card now), 2) art/originals/ui/avatars/A/a03.webp,
3) art/originals/ui/avatars/A/a08.webp (two of the v2022 default avatars = framing + style). BG = "magenta (#FF00FF)", or "green (#00FF00)" for the
purple / pink heroes (sera, seraphine, baelgor, tom). The prompt, word for word (only BG changes):
```
Image 1 is a hero from my mobile strategy game. Keep the hero's exact design: face, age, hair, skin, armour or clothes, colours, helmet or headwear, and any weapon or prop that shows near the shoulders.
Images 2 and 3 are the framing and art-style reference (two default avatars from the same game).
Redraw the hero from image 1 as a new card portrait in exactly the framing, pose and painted style of images 2 and 3: head and shoulders, body turned slightly, face toward the viewer, eyes on the viewer, face large and centred, soft even light. Zoom out a little compared with images 2 and 3: show the whole head with a small gap above it, the shoulders and the top of the chest, cut off at the bottom edge of the picture.
Square picture, 1024x1024, like images 2 and 3. Flat pure BG background with nothing else on it - no gradient, no glow, no shadow, no floor. No text, no frame, no border.
```

Run notes:
- First try (gareth, lyra) asked for a "Portrait picture, 1024x1536" and "and the top of the chest": ChatGPT filled the tall picture with body down to the belt
  (art/originals/heroes/cards_v2_gpt/gareth_v1.webp). Changed to the square wording above (the avatars are square, so ChatGPT copies their framing);
  the game card (3:4) is cut from the middle of the square. Every picture after that used the prompt above.

## Follow-up in the same chat: taller picture (4 Dec)
Harley circled "New - a bit further out" after "i need to see them higher up. there seems to be alot of space above their head" = that size, heads higher.
The square pictures have no body below the chest to fill the card when the head moves up, so each hero's chat gets this follow-up (BG as before):
```
Now make the same picture taller: a portrait picture, 1024x1536. Keep the hero exactly the same - same size, same pose, same position near the top of the picture - and continue the body downward so the extra space at the bottom shows more of the chest and upper body. Same flat pure BG background, nothing else.
```

## Candidate 2 - "a version of the hero cards that looks like the avatars but zoomed out" (Harley, 4 Dec)
Candidate 1 = the "further out, heads higher" cards above (art/originals/heroes/cards_v2_card/out_high). For candidate 2 a fresh chat per hero, same
three attachments (hero card, a03, a08). BGCOL = the hero's rarity colour ("deep purple" epic, "deep blue" rare, "warm gold" legendary). Step 1:
```
Image 1 is a hero from my mobile strategy game. Keep who the hero is: face shape, age, hair colour and style, skin, outfit and armour design and colours, helmet or headwear, and their signature weapon or prop.
Images 2 and 3 are the style and framing reference - default avatars from the same game. Redraw the hero from image 1 so it looks like it belongs in that same avatar set: the same painted art style and level of realism (natural proportions, not chibi or toy-like), painted texture on metal, cloth and hair, light from the upper left with soft shadow on the other side of the face, a coloured rim light along the edges, rich but slightly muted colours, a detailed face with natural features and a natural expression. Head and shoulders, head turned three-quarters like images 2 and 3, eyes toward the viewer.
Background: a soft painted gradient in BGCOL with a darker vignette at the edges, like the backgrounds of images 2 and 3. Square picture, 1024x1024, framed exactly like images 2 and 3. No text, no frame, no border.
```
Step 2 (same chat):
```
Now make the same picture taller: a portrait picture, 1024x1536. Keep everything exactly the same - the hero the same size, same pose, same position near the top - and continue the body and the painted background downward so the extra space at the bottom shows more of the chest and upper body.
```
Gareth only (step 1 opened his visor and showed a face; his closed helmet is his look) - step 2 for him was, word for word:
```
Two fixes. 1) Keep his helmet exactly like image 1: the visor is closed and his face is completely hidden - only the dark slits of the visor show, no face, no eyes, no hair. 2) Make the picture taller: a portrait picture, 1024x1536. Keep everything else exactly the same - same style, same size, same pose, same position near the top - and continue the body and the painted background downward so the extra space at the bottom shows more of the chest and upper body.
```

## Full-run style (test: Sera) - candidate 2 look, no background, no rim light (4 Dec 07:20)
Harley: "having the edge of their pics tinted the same as their background is good. can you do that manually? so the edge tint doesnt affect the
animations later. if so lets just do a test run first ... start with sera then when you get him back to a manual edge glow tint in the bg colour of his card".
Fresh chat, same three attachments. BG = "green (#00FF00)" for purple / pink heroes, else "magenta (#FF00FF)". Step 1:
```
Image 1 is a hero from my mobile strategy game. Keep who the hero is: face shape, age, hair colour and style, skin, outfit and armour design and colours, helmet or headwear, and their signature weapon or prop.
Images 2 and 3 are the style and framing reference - default avatars from the same game. Redraw the hero from image 1 so it looks like it belongs in that same avatar set: the same painted art style and level of realism (natural proportions, not chibi or toy-like), painted texture on metal, cloth and hair, light from the upper left with soft shadow on the other side of the face, rich but slightly muted colours, a detailed face with natural features and a natural expression. Head and shoulders, head turned three-quarters like images 2 and 3, eyes toward the viewer.
No rim light and no coloured glow around the edges - the edges should be lit only by the main light. Background: flat pure BG with nothing else on it - no gradient, no vignette, no glow, no shadow. Square picture, 1024x1024, framed exactly like images 2 and 3. No text, no frame, no border.
```
Step 2 (same chat):
```
Now make the same picture taller: a portrait picture, 1024x1536. Keep everything exactly the same - the hero the same size, same pose, same position near the top, no rim light - and continue the body downward so the extra space at the bottom shows more of the chest and upper body. Same flat pure BG background, nothing else.
```
The edge glow in the card's colour is then added by code (dev/heroes/cards_v2/rim_glow.py) on the card copy only; the keyed full-size picture stays clean.
Sera's step 1 drew the hood touching the top edge, so his step 2 was, word for word:
```
Now make the same picture taller: a portrait picture, 1024x1536. Keep everything exactly the same - the hero the same size, same pose, no rim light - with a small gap of green above the top of the hood so nothing touches the top edge, and continue the body downward so the extra space at the bottom shows more of the chest and upper body. Same flat pure green (#00FF00) background, nothing else.
```

## Full-run style v2 - closer to the avatars' painted anime look, less 3D (test: Sera, 4 Dec 07:40)
Harley, 4 Dec 07:38: "some of the hero cards have a 3d look, where as the avatars looks closer to realistic anime. i would say the new versions youre
working on also lean more towards a 3d render than the anime look of the avatars". Fresh chat. Attachments: 1 = the hero's current card picture
(art/originals/heroes/cards_v1_current/<hero>.png, identity only), 2-4 = avatars a14, a02, a03 (art/originals/ui/avatars/A/ - the same three for
every hero). BG = "green (#00FF00)" for purple / pink heroes, else "magenta (#FF00FF)". Step 1:
```
Image 1 is a hero from my mobile strategy game. Use it ONLY for who the hero is: face shape, age, hair and beard, skin, outfit and armour design and colours, headwear, and their signature weapon or prop. Ignore how image 1 is rendered - it looks like a smooth 3D render and I don't want that.
Images 2, 3 and 4 are default avatars from the same game - they are the art style to match exactly. Redraw the hero from image 1 in that style: a semi-realistic anime-style digital painting, hand-painted with visible soft brush strokes, realistic facial anatomy (natural nose, cheekbones, wrinkles and skin texture), fine individual strands in hair and beard, matte cloth with painted folds, worn satin gold and steel rather than shiny polished metal, soft contrast, rich but slightly muted colours. It must NOT look like a 3D render: no plastic, clay, toy or figurine look, no glossy CG highlights, no smooth airbrushed surfaces, no chunky simplified shapes. Light from the upper left with soft shadow on the other side of the face. Head and shoulders, head turned three-quarters like images 2 to 4, eyes toward the viewer, natural expression.
No rim light and no coloured glow around the edges - the edges are lit only by the main light. Background: flat pure BG with nothing else on it - no gradient, no vignette, no glow, no shadow. Leave a small gap of background above the top of the head. Square picture, 1024x1024, framed like images 2 to 4. No text, no frame, no border.
```
Step 2 (same chat):
```
Now make the same picture taller: a portrait picture, 1024x1536. Keep everything exactly the same - same painted style, the hero the same size, same pose, no rim light - with a small gap of background above the top of the head so nothing touches the top edge, and continue the body downward so the extra space at the bottom shows more of the chest and upper body. Same flat pure BG background, nothing else.
```
Harley, 4 Dec 07:39: "just use the avatars as the guide. don't veer away from it. you can proceed with all the hero cards now" -> all 19 heroes run
with this v2 prompt (art/originals/heroes/cards_v4_gpt/<hero>.webp = the step 2 picture). Heroes whose face is hidden get one extra line at the end of
step 1, word for word:
- gareth: `Keep his helmet exactly like image 1: the visor is closed and his face is completely hidden - only the dark slits of the visor show, no face, no eyes, no hair.`
- hanzo: `Keep his face covered exactly like image 1: the hood and the full face mask with glowing cyan eyes - no human face showing.`
- aurek: `Keep his helmet exactly like image 1: closed, his face completely hidden - only the dark eye slit shows.`
- baelgor: `Keep his horned helmet exactly like image 1: closed, his face completely hidden - only the glowing red eyes show.`
- halo7: `This hero is a stone and bronze golem, not a human: keep him exactly that - no human face, keep the glowing core in his chest.`

## Full-run style v3 - "exact avatar match" sample (Roran, Sera; 4 Dec 08:30)
Side by side with the avatars, the v2 run came out a little more hand-painted / textured than the avatars (the "visible brush strokes" wording).
Harley: "just use the avatars as the guide. don't veer away from it". Same attachments as v2, step 2 unchanged. Step 1:
```
Image 1 is a hero from my mobile strategy game. Use it ONLY for who the hero is: face shape, age, hair and beard, skin, outfit and armour design and colours, headwear, and their signature weapon or prop. Ignore how image 1 is rendered.
Images 2, 3 and 4 are default avatars from the same game. Redraw the hero from image 1 so it matches images 2 to 4 exactly - the same rendering, shading, smoothness, level of detail, face proportions and colours - as if it was one more avatar from that same set. Do not make it more painterly, sketchy or textured than images 2 to 4, and do not make it more 3D, glossy or plastic than them either. Light from the upper left with soft shadow on the other side of the face. Head and shoulders, head turned three-quarters like images 2 to 4, eyes toward the viewer, natural expression.
No rim light and no coloured glow around the edges - the edges are lit only by the main light. Background: flat pure BG with nothing else on it - no gradient, no vignette, no glow, no shadow. Leave a small gap of background above the top of the head. Square picture, 1024x1024, framed like images 2 to 4. No text, no frame, no border.
```
All 19 heroes were then run with this v3 prompt (art/originals/heroes/cards_v5_gpt/), with the same extra lines as v2 for gareth, hanzo, aurek,
baelgor and halo7. Tom's first v3 picture dropped his sword, so he was redone with this extra line, word for word:
`He holds his sword exactly like image 1: the long straight blade raised in front of his shoulder, clearly visible in the picture.`
Harley, 4 Dec 08:58 (circled Caelum): "looks like his body is facing the wrong way" -> Caelum redone with this extra line, word for word:
`His head and body face the same way: his chest and shoulders are turned three-quarters toward the right side of the picture, the same direction as his face, with no twist at the neck. The hammer rests on his shoulder and his wings show behind him like image 1.`
