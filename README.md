# Age of Titans

[Play in your browser](https://age-of-titans.vibecodingdad.com/) · [Practice a swarm](https://age-of-titans.vibecodingdad.com/#swarm) · [Download the animated GIF](https://age-of-titans.vibecodingdad.com/age-of-titans.gif)

Build a town, send scouts beyond the walls and survive eight Titan sieges. Or hold three outlying beacons long enough to call reinforcements.

[![The Colossal Titan above the north gate at sunset](public/cover.webp)](https://age-of-titans.vibecodingdad.com/)

Choose a map to start. Click **Wood**, **Food** or **Gold** to assign an idle villager. Press **B** and place a building on the terrain. Press **1** to select scouts and right-click to give an order. Each map saves separately in this browser on this device. Local and hosted saves are independent.

## Run locally

Use a recent Node.js version and a WebGL 2 browser. From a fresh checkout, run

```sh
npm ci
npm start
```

Open [the local game](http://127.0.0.1:4173/). The start command builds an offline `index.html` that also runs directly from disk. Return to the same address and browser profile to continue a campaign.

## Where to find things

- [Game code](src/) starts in [main.js](src/main.js). The original textures and map artwork live in [assets](assets/).
- [Build and local server scripts](scripts/) run through the npm commands below. See [tests](tests/) and the [playtest notes](docs/QA.md) for checks and [screenshots](docs/screenshots/).
- [Public media](public/) contains the shareable GIF and cover. [promo](promo/) holds the editable homepage cut. [teaser](teaser/) contains the recorder for the longer movies in [media](media/).

## Web release and media

- `npm run build:web` writes the deployable game to `dist/`. It preserves texture dimensions and serves hashed WebP files. Vercel builds this directory from source.
- `npm run test:web` checks a fresh web build in Chrome. Set `GAME_URL` and run `node tests/web-check.cjs` to test an existing deployment.
- [Edit the homepage animation](promo/README.md) or [record the longer teasers](teaser/README.md). The short cut is included. The long movies are local render outputs. Once rendered, open `teaser.html` to watch them.

## Hold the north gate

Open **Swarm** on the map screen or [go straight to the lineup](https://age-of-titans.vibecodingdad.com/#swarm). Select a Titan in the group or use **← / →**. Switch between **Full body**, **Face**, **Run** and **Group**. Drag to rotate, use the wheel or pinch to zoom and press **Space** to pause. **Bosses** takes you to the eight special Titans.

![Nine Pure Titans running toward the camera](docs/screenshots/swarm-lineup.jpg)

**Fight swarm** starts a 100-second practice battle with nine scouts. The north gate starts open. Use **Seal north gate** and click a red skull to commit the squad. **C** follows the scouts. Dodge with **E**, then use **ODM rush** as they swing back. There are seven seconds to regroup after the first wave. The second wave has a different leader.

Earn one star for clearing both waves of nine, another for keeping every Titan outside and another for finishing within 70 seconds. The drill records your best score separately from the campaign. The [North Gate recording guide](teaser/README.md) covers the opening move.

![The first wave meeting the scouts outside the sealed north gate](docs/screenshots/swarm-gate.jpg)

| Pure Titan | Height | Movement |
|---|---:|---|
| Crooked | 6.2 m | Lurch |
| Grinning | 7.5 m | Sway |
| Sprinter | 6.8 m | Sprint |
| Heavy | 8.1 m | Prance |
| Hollow | 8.6 m | Trudge |
| Clenched | 5.1 m | Bound |
| Whistler | 5.6 m | Skitter |
| Howling | 7.1 m | Flail |
| Bald | 6.6 m | Shuffle |

These are game-specific names and heights. Each type has its own face, build, stride length and pace. In a campaign they pursue workers, riders and scouts. A closed gate buys you time. A crowd along the wall can flood in as soon as you open it.

## Compare the builds

Run `npm run build:compare` once to reconstruct the saved editions. Then run `npm run compare` to start the local viewer and games together after a restart. If a game is already running on its usual port, the command leaves it in place.

| Edition | What to look for |
|---|---|
| [Before](http://127.0.0.1:4174/) | Saved build from before the combat and model changes. It already had roaming Pure Titans, scout evasion and Q counters. |
| [After](http://127.0.0.1:4173/) | Nine kinds of Pure Titan, larger swarms, a gate drill, individual scout passes, timed return hits and a close combat camera. The maps and starting town remain familiar. |
| [Solo Siege](http://127.0.0.1:4175/) | A reconstruction based on Before. Roaming packs are disabled, so you can settle the frontier freely. Only the special Titans arrive. There is no known saved edition predating packs. |

The live game is now called **Age of Titans**. It still uses the original save keys. The two historical builds keep the earlier title for comparison. The three local server addresses have separate saves. The [paired viewer](http://127.0.0.1:4176/) starts two fresh practice sessions in memory. Choose a Titan and see both editions from the same angle. Drag to turn the models. Use **Space** to pause, **.** to step one frame and **← / →** to change Titan. **Play both fights** sends the same Q, E and rush commands to both sessions.

- [Slide across the Attack Titan’s face](http://127.0.0.1:4176/#titan=1&mode=stance&face=1&slide=1). Drag the vertical divider or use its arrow keys. **Home** shows After and **End** shows Before. Double-click the handle to center it. Use **Compare slider** again to return to separate panels.
- [Compare the Cart's face](http://127.0.0.1:4176/#titan=5&mode=walk&face=1). The longer hinged jaw, black hair, splayed hands and wooden barrels follow the supplied cargo reference.
- [Watch the harness cut](http://127.0.0.1:4176/#titan=5&mode=fight&watch=1). Both sides recover 30 food. In Before, the rack vanishes. In After, the boards fold out and the six casks separate, bounce and roll.
- [Watch a timed dodge](http://127.0.0.1:4176/#titan=5&mode=fight&watch=dodge). The viewer issues E on the first gold cue. Each side reports the change in displayed Titan HP over the next 4.1 seconds. The totals include all damage sources, including any towers. They depend on the encounter.

![The two Cart models in the local viewer](docs/screenshots/compareCart.jpg)

[Compare the released cargo](docs/screenshots/compareCargo.jpg) · [Compare a late dodge](docs/screenshots/compareDodge.jpg)

![The three campaign maps](docs/screenshots/battlefields.jpg)

## See the Titans immediately

On the map screen, open **3D field guide → Titans**. Drag to rotate, scroll to zoom and select **True scale** in the group view to compare their sizes. Select one portrait to see movement, attacks and counters. The **Units** and **Buildings** tabs show the people, Pure Titan variants, production buildings, costs, benefits and housing upgrades.

To try a siege, select **War Hammer → Crystal bridge → Practice siege**. Watch the north wall. Let the first cast finish to see the bridge appear and the pack cross it. To prevent the crossing on a second attempt, press **Q** when **Sever tether** turns green. The scouts are already on their way in practice. In a campaign, press **Q** once to send them and again during the opening.

Boss practice lasts up to 100 seconds. Defeat the Titan for one star, counter successfully for a second, and dodge a hit while keeping all scouts alive for a third. Each Titan has a personal best on this device. Practice leaves campaign saves intact.

![The eight animated forms in display mode](docs/screenshots/lineup.jpg)

[True sizes](docs/screenshots/actualSize.jpg) · [Attack](docs/screenshots/fighter.jpg) · [Female](docs/screenshots/female.jpg) · [Jaw](docs/screenshots/jawMask.jpg) · [Cart](docs/screenshots/cart.jpg) · [Beast](docs/screenshots/beast.jpg) · [War Hammer](docs/screenshots/hammer.jpg)

Press **J** during an engagement to follow the target up close. **Alt + drag** orbits, the wheel changes distance and **J** returns to the previous camera. **K** toggles quarter speed. **H** hides the controls and leaves the combat shortcuts active.

| [Colossal](docs/screenshots/lens0.jpg) | [Attack](docs/screenshots/lens1.jpg) | [Female](docs/screenshots/lens2.jpg) | [Armored](docs/screenshots/lens3.jpg) |
|---|---|---|---|
| ![Steam](docs/screenshots/lens0.jpg) | ![Guard](docs/screenshots/lens1.jpg) | ![Climb](docs/screenshots/lens2.jpg) | ![Charge](docs/screenshots/lens3.jpg) |
| [Jaw](docs/screenshots/lens4.jpg) | [Cart](docs/screenshots/lens5.jpg) | [Beast](docs/screenshots/lens6.jpg) | [War Hammer](docs/screenshots/lens7.jpg) |
| ![Vault](docs/screenshots/lens4.jpg) | ![Supply run](docs/screenshots/lens5.jpg) | ![Throw](docs/screenshots/lens6.jpg) | ![Hardening](docs/screenshots/lens7.jpg) |

## Your first settlement

1. Pick **Shiganshina**. Click **Wood** twice, **Gold** once and **Food** twice in the top bar. Each click sends an idle villager. That leaves one of your six people free to build. You can press **Space** to pause while placing orders.
2. Press **V** to see your crews. Click **Wood ×2** to select both woodcutters. Right-click a grove to move them there, a vein to mine gold, or a farm or berry patch to gather food. A turquoise line leads to work and a gold line leads to storage. The floating **+12** marks an ordinary first delivery.
3. Press **B** and build a mill beside a grove. Cluster farms and build a market or academy beside housing. Hover over a site to see the change in daily income before paying. Gold highlights mark beneficial plots or a new beacon direction. Hold **Shift** as you place buildings to keep the tool active.
4. Select the keep and right-click a resource to rally new villagers to it. Right-click the same site to clear the rally. Train a villager for 35 food or recruit another ODM scout for 35 gold and 40 food. Homes add capacity. Barracks raise the scout limit and speed up recruiting.
5. Send scouts to a red skull outside the city, then press **C** to follow the hunt. Press **M** to see the full map. Clear a path and place an outpost directly in a clearing. You can build beyond the wall from the start. Expect larger deliveries and longer walks outside. Your villagers flee from nearby Pure Titans.
6. Assign a villager to an academy and open **R**. One working outpost unlocks the Industrial advance and two unlock Metropolis. Existing homes turn into apartments and then high-rises. Improve ODM performance, reduce wall damage with Masonry, or learn Logistics, Handcarts and Irrigation.
7. Drag a line with **Build → Wall** or click two endpoints. The preview totals 10 wood and two seconds per segment before upgrades and travel. Leave a route for your workers. Titans can walk around open ends. A tower's solid ring shows its 20 m reach against Pure Titans. The dashed ring shows 40 m against special Titans. Outposts boost nearby production within 21 m.

![Three food gatherers selected in the villager bar](docs/screenshots/villagers.jpg)

## Work crews, trade and defense

Each villager counts once. **Wood ×3** includes all three woodcutters, even if they work at different groves or are carrying logs home. Click a chore to select the whole crew. Shift-click another to combine them. Click the same crew again to clear the selection. The resource buttons at the top give orders to your selection, or send one idle villager if nobody is selected.

![Idle ×1, Wood ×2, Food ×3 and Gold ×1, with the food crew selected](docs/screenshots/crew-row.png)

Click a villager or their number on the map to select one person. **Food 1/3** means one of three food gatherers is selected. Shift-click **Food** to add the other two. Click a busy construction, repair or fire crew to find its worksite.

A day lasts ten simulation seconds. Working buildings give base daily production, and villagers add each load on arrival. The keep and outposts take any cargo. Mills accept timber and markets accept gold. A fresh gold vein holds 480 gold inside the wall and 1,200 outside. The outcrop shrinks in five stages. Once the ore runs out, you can build on that lot. Groves and farms renew. Handcarts increase food, wood and gold loads by six. Irrigation adds six food per working farm per day.

[Gold vein](docs/screenshots/fullMine.jpg) · [Partially mined vein](docs/screenshots/lowMine.jpg) · [Berry patch](docs/screenshots/berryPatch.jpg) · [Farm](docs/screenshots/farm.jpg) · [Irrigated farm](docs/screenshots/channels.jpg)

Press **Y** at a working market to exchange 40 units of gold, timber or food for another resource. Receive 23 units in Frontier, 27 in Industrial or 31 in Metropolis. Opening a gate adds five to the exchange and increases daily gold by eight plus eight per outpost before map bonuses. Extra open gates give no additional benefit.

Select up to four villagers before building or repairing. Without a selection, an available builder takes the order. Crews walk to their site. Long journeys delay completion, and each extra worker who reaches the site adds 64% to construction speed. Cancel a queued job with **×** for a refund. Gatherers return to their work afterward.

Click **Repair** beside the wall meter to spend **25 wood** and dispatch a builder to the worst damage. You can select up to four villagers first or right-click the rampart with them selected. When paused, click **Resume** beside the wall or press **Space**. The striped part of the meter shows the pending repair. Click the hammer during work to find the crew. The wall gains up to 30 points when the job finishes, or 45 with Master masons. A single builder needs 12 seconds before travel delays. Logistics cuts construction and repair time by 35%.

At 25% or less the meter turns red and loose stones fall from the broken parapet. Look for missing roof sections, cracks and piles of rubble. The gate stays sealed unless you open it. To rebuild a separate ruined building, clear the lot and spend 15 wood on **Rebuild**.

[Wall at 6%](docs/screenshots/wall-critical.jpg) · [Three villagers on the repair](docs/screenshots/repairs.jpg) · [Wall fully restored](docs/screenshots/wall-restored.jpg)

Pure Titans hunt exposed people, including scouts and the rider. Only special Titans damage the main wall. The small center door opens for workers and the rider. It keeps Titans out while the larger trade gate is sealed. ODM scouts fly over the parapet. Open a gate and the pack can reach the streets. Use **F → Seal all** to prevent further entry. Send scouts to deal with any Titans already inside.

![A mounted scout leaving through the small door](docs/screenshots/wicket.jpg)

![The two squads on independent orders](docs/screenshots/twoSquads.jpg)

### Storms and fires

Turn on **Settings → Storms & fires** if you want civilian emergencies in this campaign. The setting starts off on each map. A lantern accident can set a building alight in town. Lightning favors exposed buildings. Events start during quieter periods, at least four minutes after you resolve the previous one.

Click **Locate fire** to find the building, then **Send crew** on its flame marker. A villager brings a bucket and needs eight seconds on site. Select up to four villagers first to put it out faster. You have 40 seconds including travel. Saving a building costs no resources. Miss the deadline and it costs 15 wood to rebuild.

![Lightning over a farm in Frost Pass](docs/screenshots/storm.jpg)

[Villagers responding to a fire](docs/screenshots/rescue.jpg)

## Combat and campaigns

- Select **1** and click a location or Titan. With four or more scouts, press **Z** to split off squad B. Use **1** for A and **Z** for B. Send one to fight the siege while the other clears a worksite. **Shift + Z** flies B back to A. New recruits join the squad selected when training begins.
- Watch the individual passes. Damage lands at each scout's scheduled contact with the target. A stunned, trapped or evading scout skips that hit. Tower fire is continuous.
- Each scout has 36 HP. Press **E** just before a hit to evade with every ready, engaged squad. This costs six gas, covers 1.55 seconds and takes six seconds to recharge. Use **G** to guard headquarters and recover. The last 0.36 seconds before a hit turn the cue gold. Dodging in that window grants **1.5× damage** on each surviving scout's next eligible return pass against the same target. Watch for wounded scouts and train replacements after losses.
- Special Titans answer close attacks. The green **Q** cue spends eight gas from one engaged squad to counter. It takes ten seconds to recharge. Use **ODM rush** during the six seconds of exposure. Both squads share the rush.
- Build a stable and train one mounted scout. Press **2** and right-click for a destination. Shift queues stops. Start **Patrol** before the route ends or **Escort** a squad. The rider adds 20% damage to scouts within 14 m on the same side of the wall. Press **X** to leave a ten-second decoy, then ride away. The ability recharges in 26 seconds.
- The first special Titan arrives without a countdown after two to three minutes. Later sieges start 85–140 seconds after a victory. Roaming packs arrive between fights.
- Each Pure Titan defeated adds one kill to your record and earns 15 gold and 8 wood. The **Hunt rewards** perk raises the bounty to 30 gold. Each special Titan defeated raises your campaign rank and grants 105 gold, 45 wood and 10 Knowledge. Academies also produce Knowledge. Spend it on research and age advances. Press **L** to claim a permanent campaign perk after sieges one, three and five.

| Map | First siege on tour one | Starting packs east / west / south | Conditions |
|---|---|---|---|
| Shiganshina | Colossal | 2 / 3 / 4 | Open forest clearings and smaller packs |
| Frost Pass | Armored | 4 / 3 / 5 | Narrower approaches and 45% more timber |
| Amber Reach | Jaw | 5 / 5 / 5 | Faster packs and double gold production |

The first roaming reinforcements arrive 65–90 seconds into a new game. Later groups arrive 95–137 seconds apart. They approach one flank together, up to six on Shiganshina, seven on Frost Pass or eight on Amber Reach. Regular arrivals stop while 18, 20 or 22 Pure Titans are already on the respective map. Beacon defense uses smaller groups every 28 seconds. Special Titan summons are separate.

All maps use the central fortress and a six-unit placement grid. Terrain, buildings, the rampart, access and nearby enemies limit placement. Each map saves separately. A saved campaign opens paused. Use **Space** to resume, the crest to change maps or **Settings → Restart** to reset the current campaign.

### How to win

**Siege victory** requires defeating all eight special Titans. Have three working outposts to unlock the final siege. A win lets you start a harder tour on that map with a rotated opponent order and an extra 22% of base Titan health per tour.

**Beacon victory** requires reaching Industrial, winning two sieges and holding working outposts on three different sides of the city. The placement preview names the side. Click **Light beacons** in Objectives and defend for two minutes. If a side falls, recover it and light the beacons again.

The campaign ends in defeat if the main wall falls, the city loses all 48 residents, or a climber or the Cart completes eight raids during one siege.

## Control reference

| Input | Action |
|---|---|
| Drag with left or middle button, WASD or arrows | Move across the terrain |
| Alt + drag | Rotate and tilt |
| Wheel or pinch | Zoom toward the pointer or touch midpoint |
| M, Home | Toggle overview and previous view, center the city |
| Click or drag minimap | Move camera |
| Right-click map or minimap | Send selected units to a position |
| C, View battle | Follow the selected squad or the battle. Toggle again to return |
| J, K | Toggle the close combat camera, toggle quarter speed |
| V, Shift-click, Shift-drag | Show villagers by chore, combine crews, select a group on the map |
| Period, Ctrl + Period | Select one or all idle villagers |
| Ctrl + 3–9, then 3–9 | Store villagers in a group and recall them. Double-tap to center |
| Shift + right-click | Queue a route. End a villager route with a resource to keep gathering |
| B, T, R, F, Y | Build, Train, Research, Gates, Trade |
| 1, Z, Shift + Z | Squad A, split or select B, regroup |
| 2, X | Mounted scout, decoy |
| Q, E, G | Intercept or counter, evade, guard headquarters |
| L, I, ? | Promotions and campaign progress, 3D field guide, field manual |
| Space, Escape | Pause or resume, dismiss tool |
| H | Hide controls. Q, E, J and K stay available. Press again or click the scene to restore |

The gear menu controls soft lighting, vegetation detail, camera shake and edge scrolling. Audio starts muted. Use the speaker button to enable music, ambience and combat cues.

## Strategy and Titan references

The economy and army progression draw on the [Age of Empires IV overview](https://www.ageofempires.com/games/age-of-empires-iv/). The [Rus civilization overview](https://www.ageofempires.com/games/age-of-empires-iv/civilizations/rus/) inspired local production bonuses, mounted support and hunting rewards. The defense objectives, maps, timing and advancement choices are original to this campaign.

The supplied model sheets informed the proportions, masks, hair, body textures, silhouettes and poses. The eight nominal heights follow the [Titan height comparison](https://www.attackontitan.nl/en/titans/). The field guide's default lineup uses display sizes for readability. **True scale** uses a common multiplier for all eight models. The combat timing, economy effects, raids and counter moves below are gameplay adaptations.

| Form | In-game behavior | Best time to counter |
|---|---|---|
| [Colossal](https://www.attackontitan.nl/en/titans/colossal-titan/) · 60 m | A slow approach followed by alternating gate kicks. Every second kick vents steam. | Flank just before a steam burst. |
| [Attack](https://www.attackontitan.nl/en/titans/attack-titan/) · 15 m | A predictive guard and paired blows with hardened fists. | Feint before the first blow to soften both. |
| [Female](https://attackontitan.fandom.com/wiki/Female_Titan_%28Anime%29) · 14 m | A call draws a western pack. She climbs over the parapet and moves between structures. | Silence the call before contact or interrupt a later raid. |
| [Armored](https://www.attackontitan.nl/en/titans/armored-titan/) · 15 m | Accelerates into a shoulder charge. Plates reduce tower damage until they crack. | Split the plates during the charge to restore tower effectiveness. |
| [Jaw](https://www.attackontitan.nl/en/titans/jaw-titan/) · 5 m | Sprints on all fours, banks over the wall with claws spread and bites on landing. | Trip during a leap or stop an attack inside the city. |
| [Cart](https://www.attackontitan.nl/en/titans/cart-titan/) · 4 m | Carries six barrels, runs supply routes, draws in reinforcements and drains food. | Cut the harness during a run to recover 30 food. |
| [Beast](https://attackontitan.fandom.com/wiki/Perfect_Game_%28Episode%29) · 17 m | A long-arm pitch sends a boulder over the field. Impacts stun builders. | Interrupt the windup before the stone leaves the hand. |
| [War Hammer](https://attackontitan.fandom.com/wiki/War_Hammer_Titan_%28Anime%29) · 15 m | Shapes hardening into six constructs. | Sever the glowing link before the next cast. |

### The War Hammer

The [remote crystal and hardening](https://attackontitan.fandom.com/wiki/The_War_Hammer_Titan_%28Episode%29) inspired a battlefield puzzle. Watch the shape growing at the Titan's hands and the attack name above its health bar. Each cast commits to a target before the counter window. The six named patterns are game designs, including the bridge and roots.

| Construct | Effect | Response if you miss the counter |
|---|---|---|
| Spire field | Damages the rampart and stalls builders for three seconds | Protect your repair crew and let them resume |
| Crystal snare | Disables a building and traps engaged scouts for two seconds | Evade just before the cage closes |
| Bulwark | Halves damage for four seconds | Save your rush until it fades |
| Forge crash | Damages the wall, disables a structure and stalls work for four seconds | Send a crew to the damaged area and restore the ruined lot |
| Crystal bridge | Nearby Pure Titans can cross the sealed north wall for 12 seconds | Build a wall on the marked landing or lure the pack away with the rider |
| Root crown | Nearby tower stops firing for 12 seconds | Cover the tower's territory with scouts until the roots recede |

The first four form a cycle. A nearby working tower can draw a root crown in place of the bulwark. When a pack is near the sealed north wall, the bridge can replace the snare. The War Hammer favors the corner with more Titans close to the crossing. Wall off the landing or the approach in advance to deny that flank. In practice, choose any of the six as the opener.

**Blocking a bridge** costs 10 wood if the landing is clear. Click **Build wall** on the northeast or northwest bridge marker to dispatch a villager. Station a builder near the corner first to beat the warning. A wall finished later stops new crossings. Titans already on the arch can still jump down into the street, so post scouts nearby.

![The bridge bypasses the sealed north wall](docs/screenshots/bridge.jpg)

[See the northwest warning and wall order](docs/screenshots/bridgeOrder.jpg) · [See an active crossing](docs/screenshots/western.jpg) · [Inspect the Beast’s throwing pose](docs/screenshots/beast.jpg) · [The Female Titan’s grip](docs/screenshots/climbHand.jpg) · [The Jaw in flight](docs/screenshots/jaw.jpg) · [Claws ready to land](docs/screenshots/dive.jpg)

## Development and scope

Run `npm ci` in this directory to install the locked dependencies. Run `npm run build` after changing the source. It embeds Three.js, assets, styles, fonts and scripts in the single HTML file. `npm start` serves that file on the loopback interface. Use `npm run test:swarm` to check the new drill, nine animated models and player controls. Use `npm test` for the simulation suites and `npm run test:browser` for the browser checks. See [QA and reproduction notes](docs/QA.md) for the test environment, fixtures and results. License notices are in [LICENSES.txt](LICENSES.txt) and the HTML.

This is an unofficial single-player fan game. The 48 residents are simulated civilians. You control villagers individually, ODM soldiers in up to two squads, and one rider. The models are articulated, textured Three.js interpretations of the supplied references. Fast contact poses can still intersect nearby objects. Campaign progress stays in browser storage.
