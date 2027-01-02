# Glows and drop shadows on the World map, Conquest and the Arena

Rule (Harley, 29 Dec 2026): "If you ever add glow effects or drop shadows, especially on something seen on world map, conquest or arena make a note somewhere that you need to inform me."

So, every time a version adds or changes one:
1. Say so in the report to Harley (which thing, which screen, soft blur or cheap).
2. Add a line under "Added since the list" below.

Why it matters: a blurred glow is re-blurred by the phone's graphics chip every time the thing moves or the screen redraws. "Baked" (part of the picture) or a plain gradient costs almost nothing. Prefer those.
Cost words: **live** = blurred again every frame while it shows; **once** = blurred when it is made, then reused; **still** = blurred only when the box redraws.

## List on 30 Dec 2026 (v2142)

### World map
| What | Where in the code | Cost |
|---|---|---|
| Flash of light on a base that lands after a teleport | `.city-drop-glow` | live, ~1 s |
| Crest above a landing base | `.tpx-crest` | live, ~1 s |
| Arrows of the target lock when a march is sent (+ ring glow) | `.mtl-a`, `.mtl-r` | live, 0.7 s |
| Gold "you" pin over my base | `#myPin svg` | live while it bobs |
| Badge above a march | `.march-badge` | live while it moves |
| Shadow under map decorations | `.map-decor` | still |
| Shadow under the Alliance Siege boss | `.sg-map img` | still (live when hit) |
| Shadow of the round / square map buttons' icons | `img.mapimg` | still |
| Red "you are under attack" button pulse | `warAlertPulse` | live while an attack is coming |
| Selected ship / base picture outline | `shadowBlur` in `baseArtPic` | once |
Monsters, resource nodes and recon targets have none (plain gradient shadow). v2199: the 3D Turtle and Toad have the same soft round ground shadow as the Lobster, wider; none at sea. Unity: the 3D monsters got it the same day (they had none before).

### Conquest
| What | Where | Cost |
|---|---|---|
| Lightning (storm weapon) | `drawLightningStroke` | live, short |
| Fireballs | `drawFireballShot` | live |
| Pip's flare shell, Lyra's arrow head, Roran's lance | `drawPipSpotShot`, `drawLyraArrow`, throws | live, short |
| Thrown / spinning hero skill pieces (`F.glow`) | `drawHeroSkyFx`, `drawHeroThrows` | live, short |
| Coloured outline glow around some heroes (`O.glow`) | `tinted` | live |
| Hologram hero flicker | `heroHoloBlit` | live, short |
| Limit bar when it is full | `drawLimitBar` | live while full |
| Ice / frost burst, big bolt flash | `drawIdleAnim` | live, short |
| Arrows and cannon shells | `getArrowSprite`, `getCannonBulletSprite` | once |
| Forge button pulse when there is something to collect | `fgPulse`, `fgGlow` | live |
| Ready skill portrait ring | `ibrPulse` | live |

### Arena
Everything in the Conquest list that belongs to heroes or weapons, plus:
| What | Where | Cost |
|---|---|---|
| Weapon shots: small glow, bigger on big shots | `drawFormation` (`p.color`) | live |
| Arena lightning | `aBolt`, `drawFormation` | live, short |
| Zarek / Tom / Baelgor skill pieces | `drawHeroThrows` | live |
| Fear's red cracks (`fearCarve`): only with the spare hand effect since v2185, no skill uses it. Fear's souls (`soulDraw`) have a painted red rim, no glow or shadow | Arena | none in normal play |
| Back button on the Arena bar | `#screenBar .bk` | still |

(Pages such as Events, Bag, Research and the Sword of Power window also use small shadows; they are not listed because nothing moves behind them. v2140 added a glow inside the Sword of Power window.)

## Added since the list
| Version | What | Screen | Cost |
|---|---|---|---|
| v2159 | Backpack window: a soft drop shadow under the window (0 8px 26px, black 50%), small solid shadows under tiles and tabs | Opened over the World map | Static, only while it is open; replaces the old Backpack's shadows |
| v2160 | Simple style: flat solid lips (no blur) under cards and buttons; a soft drop shadow under the Backpack (0 14px 30px, black 40%) and the research popup (same) | City pages, Backpack over any screen; nothing on the World map, Conquest or Arena | Static; replaces the older frames and shadows there |
| v2161 | Mail window: a soft drop shadow under it (0 14px 30px, black 40%), flat lips under cards; replaces the old Mail shadows | Opened over the World map | Static, only while it is open |
| v2168 | VIP buy pop-up and Choose a Hero: a soft drop shadow under each (0 14px 30px, black 40%), flat lips under cards and buttons | VIP window over any screen, Choose a Hero over City > Formations; nothing on the World map, Conquest or Arena | Static, only while open |
| v2169 | Rally troop picker, member pop-up, Alliance Store buy pop-up, Hero Draw rates and Forge item pop-ups: a soft drop shadow under each (black 35-40%); flat lips under cards and buttons. The gold glow round the R5 card on the Members list is gone | Windows over any screen; the troop picker opens over the World map | Static, only while open |
| v2170 | Member list: flat lips in the rank colour under each card, a solid white + rank-colour ring round the online dot. No blur or glow | Members window and Alliance page > Members | Static |
| v2171 | Skins page: flat lips under cards, tabs and buttons (no blur, no glow) | More > Skins | Static |
| v2172 | Weapons page and Weapon Info: flat lips under cards and buttons (no blur, no glow) | More > Weapons; Weapon Info can open over Conquest / Arena | Static, the window only while open |
| v2173 | Alliance banner maker: flat lips (no blur, no glow). The old flags' drop shadow under the badge is gone; the new flags' shading is painted in | Alliance page, Members window, alliance list, banner maker | Static |
| v2187 | Events > Calendar: flat lips under cards and buttons (no blur, no glow; the ring in the banner is painted) | Events | Static |
| v2197 (web and Unity) | Alliance Siege boss warp-in: blue ground ring, light column, sparks, flash and a shock ring (~3 s, once per hunt); a solid cast shadow under him (black 30%, 18% on sea, no blur); faint foam rings round his feet at sea. The old picture's drop shadow is gone | World map, only while a siege is on | Live, but in his own small canvas (max 1200 px wide, 30 fps, only while he is on screen) |
| v2210 | World map cards (monster, node, city), Bookmarks, Idle Chest: a soft drop shadow under each (0 10px 26px, black 35%; the old cards had a darker one) and flat lips under cards and buttons | World map | Static, only while a card is open |
| v2211 | City rig: room card and the "what it needs" window have the same soft drop shadow as the map cards (0 10px 26px, black 35%); flat lips under room labels, cards and buttons. The yellow glow inside a picked room is gone (plain blue outline) | City > Buildings; Presets over Formations | Static |

- **World map, Peace Shield ball (v2203, 2 Jan 2027):** a glowing see-through ball with waves running down it, over shielded bases. Drawn by code (one quad a base in the 3D layer), no blur, no shadow.
- **Arena + Conquest, Deflector Dome (v2205, 2 Jan 2027):** gold shell in front of the ship; its front glows when a shot hits it. Drawn by code (filled shapes, no blur). Replaces the old amber dome (which used additive lines).
