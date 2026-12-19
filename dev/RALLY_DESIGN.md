# Rally design

Started 19 Nov 2026 with Harley. Built: square-root troop damage (v1724; siege + new siege rewards v1725); player rallies, garrisons and the hero line (v1988, 3 Dec 2026). See "How rallies are calculated".

## Today (v1988, 3 Dec 2026)
- **Player rallies and garrisons are built (TEST v1988).**
  - **Rally:** any alliance member taps an enemy city on the World map and picks Rally. They choose a formation (or Reserve troops) and a gather time (1, 5 or 10 min). Alliance members join from Alliance > Rallies & Garrisons, up to 15 players. The rally size is 2,000 + the leader's Command Center rally value + the leader's march size.
  - **March:** after the gather time it marches from the leader's city at the slowest troop's speed (12 / troop speed per tile, no bonuses), then the server fights it once (`rallyHit` -> referee `pvpRallyFight`).
  - **Outcome:** a win is one hit on the city (the same as a normal attack win). No battle rewards (Harley: "There are no rewards in worldpvp ... If there is a reward it is tied to build capture not battle outcomes"). Everyone's troops come home minus their share of the losses, and everyone gets a Reports entry.
  - **Garrison:** tap an ally's city and pick Reinforce. Your troops and that formation's heroes stay in their city until you recall them (or the owner sends them home) and fight every attack on it, solo marches included. Up to 5 garrisons per city, holding up to the owner's rally size in troops.
  - **Alliance Siege rallies** against the boss are unchanged (`sgRallyBattle`).
- Code: game `worldRallyBattle` / `lineSide` / `lineCloneKey` / `pvpRallyFight` / `rallyDefParts` and the line in `arenaMakeSim` (`opts.line`); UI `warOpen` / `warPickOpen` (WAR); server `rallyStart` / `rallyJoin` / `rallyCancel` / `rallyOrder` / `rallyHit` / `garrisonSend` / `garrisonRecall` / `garrisonOrder` (functions/index.js), rules in functions/core.js `RALLY`. Tests: dev/tests/rally_server_test.js, dev/tests/rally_e2e.js.
- **v1989: on the map + the defender's warning.** The rally sails across the World map from the leader's city (the leader's formation ship skin, green route for its alliance, red for the target), parks and fires while it fights, then sails home. The target gets a red banner on the World map ("Rally forming · marches in 3:12" / "Rally incoming · 0:45", tap = the ship / the Rallies window), an Incoming card in Alliance > Rallies & Garrisons (with their City Guard and garrison state), a warning + the result in their alliance's chat (so allies can reinforce), and a defence report afterwards. Server: <K>incoming/<owner> (only the owner can read it).
- Not done yet: defenders' troops still aren't reduced (world PvP never did - garrisons neither); bots don't rally or reinforce; the alliance tech Rally Expansion (+rally members) isn't built; other players (not the attackers or the target) don't see a rally on the map.

## How rallies are calculated (the rules - keep this up to date)
Harley, 19 Nov 2026. This is the agreed maths for rally fights (and world PvP). Built: troop damage (v1724), siege uses it + new siege rewards (v1725), the hero line + player rallies + garrisons (v1988).

1. **One fight per rally, using the Arena engine** (no dice, 0.45 s ticks). Time limit: **60 s, same as Arena** (Harley, 3 Dec) for rallies, garrisoned cities and plain 1-vs-1 world PvP fights (1-vs-1 was 120 s from v1723 to v2088; Harley, 19 Dec: "1 vs 1 is supposed to be same arena").
2. **Hero line:** every participant's heroes queue in join order (the leader can reorder). 5 are on the field; when one is knocked out, the next in line walks in. Defence works the same way (city owner + garrison, join order). *(built v1988)*
3. **From the leader only** (city owner / garrison leader on defence): fortress tech, research / troop tech, gear and stat bonuses (ATK, HP, DEF, skill %), Sword of Power and other items, weapons, cards. They apply to everyone's heroes and troops on that side.
4. **From every participant:** their heroes (own level, stars, skill levels) and their troops (count, tier, type mix). All troops on a side are pooled into one army.
5. **Troop damage is square-root (built in v1724, like Kingshot):** a side's troop damage is normal up to **3,000 troops** (`WORLD_PVP_TROOP_SQRT_REF`), then grows with the square root of the side's total troops: 4x the troops = 2x the damage (12,000 troops hit like 6,000; 48,000 like 12,000). Code: `worldPvpAddTroops(..., sqrtRef)`.
6. **Troop HP stays linear:** every troop still adds its full HP (and DEF to the side's armour). Big armies last longer, but don't win by headcount alone - quality (tier, bonuses, heroes) matters.
7. **Where it applies:** world PvP (attacker and defender), the Alliance Siege boss rally and the boss simulator (siege + simulator since v1725 - Harley: "we will just do the same on ours", like Kingshot Bear Trap). Player rallies will use it when they're built.
8. **Accepted side effect (Harley, 19 Nov: "kingshot must just live with it"):** the square root is on the whole rally, so a bigger rally does more TOTAL damage but each member's share is smaller (4x the troops = 2x the damage, split 4 ways). Smaller rallies give each player a bigger slice. A leader can rally the siege boss alone (no minimum).

### Alliance Siege rewards (v1725, Harley)
- **Hunt ranking:** after each hunt, your final place in your alliance's damage ranking for that hunt pays a reward (default #1, #2-3, #4-10, #11-20, everyone else who hit). Equal damage = equal place.
- **Lifetime damage milestones:** all siege damage you've ever done, never resets - an achievement list (default 1M ... 10B, 12 steps), each claimed once. Stored on the server (wallet.sgLife; claimed amounts in wallet.sgMs).
- **Alliance tiers** (the whole alliance's damage in one hunt) stay, lowered for the new damage: 1, 5M, 25M, 100M, 300M, 1B.
- All of it is editable in the admin console (Live events > Alliance Siege).
- Damage after the change (one hit, `dev/balance/siege_rally.js`): 15 players Lv40 T6 100k troops 5.2M -> 1.5M; Lv80 T10 900k troops 167M -> 9.7M.

Measured (v1724, `dev/balance/rally_power.js`, same numbers as the prototype): 15 players (Lv40, T3, 45,000 troops) vs one Lv80 T10 player with 9,000 troops - the rally won 79% with linear damage, 0% with square-root.

## Kingshot, for reference (checked 19 Nov 2026)
- **Leader:** their research, governor gear, charms, pets, buffs/consumables, hero gear and hero stats apply to EVERY troop in the rally, whoever sent it. All expedition skills of their 3 heroes apply (plus exclusive-gear skills). Rally capacity comes from the leader's Command Center.
- **Joiners count only for:** their troops (number, tier, type mix - tier sets the base stats the leader's buffs multiply) and ONE skill: the first expedition skill of their first-slot hero. 4 joiner skill slots in total, highest level first, ties by join order; stat skills stack, chance-based skills don't. 2nd/3rd heroes only raise the joiner's own march size.
- **Excluded for joiners:** research, governor gear, charms, pets, buffs/consumables, city buffs, hero stats and gear, and their 2nd/3rd heroes' skills.
- **Garrison (defence):** works like a rally; the garrisoned player with the highest stats becomes the rally leader automatically (stats + all 3 heroes' skills), others act as joiners.
- Sources: kingshotguides.com Advanced Rally Guide, kingshotguide.org rally guide, kingshot.net rally guide, kingshotguides.com joiner hero mechanics.

## Harley's direction: the hero line (reinforcement queue)
- Every participant's heroes are in the fight as a LINE: 5 on the field at a time; when one is knocked out, the next hero in line walks in (instead of the same hero reviving).
- Keeps the fight 5 vs 5, so positions, targeting, the fortress deck and skills work as now (15 Hanzos don't stack, only the ones on the field fire).
- **Order: join order, and the rally leader can reorder the line.**
- **The defending side uses the same logic:** the city owner's heroes plus garrison reinforcements form the defender's line, 5 on the field, next one in when one is knocked out.
- **Troops still count on both sides:** every participant's troops are pooled into each side's army and fight as in world PvP today (worldPvpAddTroops), alongside the hero line.

## Decided: what comes from the leader vs everyone (Harley, 19 Nov 2026)
- **From the leader only** (the rally leader on attack, the city owner / garrison leader on defence): all tech and stat bonuses - fortress tech (Fortress I/II/III tree), research (troop tech), gear / stat bonuses (ATK, HP, DEF, skill %), the Sword of Power and other equipped items, weapons and cards. These apply to everyone's heroes and troops in the fight.
- **From every participant:** their heroes (in the hero line, at their own level, stars and skill levels) and their troops (number, tier and type mix).
- Simple, like Kingshot (leader's stats apply to everything), but every participant's heroes actually fight instead of adding one skill.
- The prototype (`rally_line_proto.js` / `rally_power.js`) already works this way: leader's fortress, bonuses and troop tech for the whole side; each player's own hero levels and troops.

## Decided 3 Dec 2026 (Harley) - built in v1988
1. **Garrison order:** "the person who entered first" - the city owner (City Guard) first, then the garrisons in the order they arrived; the city owner can reorder (Alliance > Rallies & Garrisons). The rally line: join order, the leader can reorder.
2. **Fight length:** "Same as arena" - 60 s.
3. **A new arrival's skill:** ready, the same as at the start of a fight (heroes whose skill normally starts empty still start empty). Nobody revives in a line fight: a knocked-out hero leaves and the next walks in.
4. **Whose bonuses count:** "The rally leader or strongest player" - the rally leader's on attack; on defence the strongest player (power in their save) among the city owner and the garrisons.
5. **Damage credit / rewards:** none - "You are simply trying to kill the opponent. If there is a reward it is tied to build capture not battle outcomes." A win is one hit on the city.

## Next step
- Prototype in `dev/balance` only: 15x5 line vs a 5-hero defender, with and without a garrison line; report odds and fight length.

## Prototype results (19 Nov, `dev/balance/rally_line_proto.js`)
Lv80, random 5 heroes per player, 12 fights per row, hero line + pooled troops on both sides. Benched heroes deal no damage (checked).

| Troops per player | 15 v 15 | 15 v 10 | 15 v 5 | 15 v 1 | 15 v 15 fight length | Heroes used per side (15 v 15) |
|---|---|---|---|---|---|---|
| 3,000 | 63% | 100% | 100% | 100% | ~7 s | ~13 of 75 |
| 300 | 54% | 100% | 100% | 100% | ~31 s | ~29 of 75 |
| 0 | 46% | 25%* | 100% | 100% | hits the time limit | ~42 of 75 |

\* decided at the time limit (the prototype used the 60 s Arena limit; world PvP is 60 s too since v2089).

- With thousands of pooled troops, troops do ~97% of the damage, the fight is over in seconds, and most of the line never gets used: the side with more troops wins outright.
- The hero line matters when troops are small (or scaled down for rallies).
- Open questions from this: how much troops vs heroes should decide a rally (e.g. troop damage with diminishing returns as the rally grows, or a lower rally troop cap), and the time limit / tie-break for long hero-heavy fights.

## Power vs numbers (19 Nov, `dev/balance/rally_power.js`)
Harley: progress and power must matter - in Kingshot one strong player can solo a 15-person rally.
Rally = 15 players with Lv40 heroes and T3 troops (3,000 each, 45,000 total). Defender = 1 player with Lv80 heroes and T10 troops. Rally win %:

| Solo defender | Linear troop damage (now) | Square-root troop damage |
|---|---|---|
| T10, 3,000 troops | 100% | 92% |
| T10, 9,000 troops | 79% | **0%** |
| T10, 9,000 troops, +100% ATK/HP | 0% | 0% |
| T10, 30,000 troops, +100% ATK/HP | 0% | 0% |

- Power already matters (tiers, bonuses), but with linear troop damage headcount is very strong.
- Square-root troop damage (damage grows with the square root of troop count, like Kingshot-style games) makes quality beat headcount much sooner, and fights last longer (9-13 s instead of 4-5 s), so the hero line gets more turns.
- **Kingshot does scale troops this way (checked 19 Nov):** community-tested Kingshot formulas all use the square root of troop count (e.g. "Damage scales with the Square Root of your troop count, not linearly" - kingshotguide.org; "army = sqrt(remaining troops x ...)" - kingshotguides.com bear trap guide). Not official (the devs don't publish the maths), but every source agrees. Harley's rule: follow Kingshot, so square-root troop damage is the plan.
- Side finding: world PvP's old "Arena x 2" (120 s) limit was NaN in the code, so it ran at 60 s; v1723 made it 120 s, v2089 (19 Dec, Harley: "1 vs 1 is supposed to be same arena") set it back to 60 s. Nobody had ever decided on 120 s.
