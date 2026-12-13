# Age of Titans · Local playtest notes

Run these commands from the game root. A local copy of Chrome is used for the browser and rendering checks. The simulation tests need only Node. The game itself can run offline from `index.html`.

```sh
npm ci
npm run build
npm test
node before/rebuild.cjs --test
npm run compare
```

Leave the local servers running. From the same directory in a second terminal, run the browser checks in new, disposable Chrome profiles.

```sh
export GAME_URL=http://127.0.0.1:4173
npm run test:browser
npm run test:compare
# After rendering the longer trailers locally
npm run test:teaser
STATS=1 node tests/rig-check.cjs
node scripts/profile.cjs
```

The local build was tested on macOS 27.2.1, Chrome 159.0.8154.58, Apple M4 with ANGLE Metal, Node 26.7.0 and npm 11.19.0. The browser suite exercises both file and HTTP launches. The model measurements use a separate test page built from the same source modules. Profiles are isolated from the player's saves.

## Edition checks

The [Before rebuild](../before/rebuild.cjs) extracts the archived source in a temporary directory. It reuses the shared art, fonts and locked dependencies, then checks both the rebuilt file and the saved copy against the original SHA-256 value before applying the Solo Siege changes. It leaves an existing Before file alone. The saved HTML works independently of the source archive.

| Edition | Local port | SHA-256 of the HTML |
|---|---:|---|
| After (`index.html`) | 4173 | `4091bfd287e0cd0a24267cb88ed08231984661f28466a93dd47960c5f3cf09d9` |
| Before (`before/index.html`) | 4174 | `505581466697c4760e29c97e1c6d93ad80c791a7d2ae951f10483a6028cbf410` |
| Solo Siege (`solo/index.html`) | 4175 | `e0f93111cafe4d55ddc27d9a214bd02a081665ae2eb7854bc552c08648cb6992` |

The HTML hashes matched the responses from all three ports. The [viewer](http://127.0.0.1:4176/) served its current HTML and script. Its two frames use the compiled editions with a shared frame clock, a temporary save store for each and CSS to crop the native controls. The parent reads the game HUD and sends commands through the same buttons players use.

- [Edition startup](../tests/editions-check.cjs) checks four temporary loopback listeners, compressed responses, distinct builds, restricted file lists and closing the group.
- [Save compatibility](../before/compatibility.mjs) creates a mid-fight save in the archived simulation for each of the 24 map and Titan pairings. It loads the data using the current campaign loader, verifies the economy, both squads and the ongoing siege, advances through the first contacts and confirms a second reload matches an uninterrupted run.
- Solo Siege removes roaming spawns and replaces hunt-dependent progression. All eight practice sieges earned three stars in simulation. All three first tours and the second Shiganshina tour ended in victory. The test asserts zero roaming Titans at every step. Solo is a variant of Before, which already had roaming packs.
- [Viewer checks](../tests/compare-check.cjs) cover keyboard focus after switching editions, mobile layout, the draggable and keyboard-controlled comparison slider, linked rotation, the release of all six barrels, pause and frame advance, dual commands, spell choices, all eight forms and the Solo map screen. The comparison left browser campaign storage empty.
- [Paired scenarios](../tests/compare-scenarios.cjs) check 21 automatic presentations. Both squads triggered Q against each of eight forms and all five alternate War Hammer openings. Each of the eight mirrored E commands earned a return strike in After. In the Cart recording, the HUD dropped 10 Titan HP in Before and 15 in After in the 4.1 seconds following the shared input. That measures the whole exchange. The isolated [simulation comparison](../tests/strikes-test.mjs) also checks the 1.5× modifier on identical current-build states with and without the bonus.

## Campaign outcomes

The 15 simulation suites cover progression, navigation, gathering, trade, production, repairs, combat, abilities, civilian emergencies, drill scoring, saves and both victory conditions. [Endurance tests](../tests/endurance-test.mjs) start from ordinary stockpiles and siege timers. A scripted player issues orders, recruits replacements, uses counters, claims promotions and restores the campaign from JSON every 89.7 simulation seconds. These times show one successful route for each seed. Human play times and difficulty will vary.

| Siege campaign | Simulation time | Pure Titans defeated | Scouts lost | Restores | Result |
|---|---:|---:|---:|---:|---|
| Shiganshina | 19m 38s | 67 | 9 | 14 | Victory |
| Frost Pass | 20m 19s | 82 | 5 | 14 | Victory |
| Amber Reach | 18m 56s | 93 | 6 | 13 | Victory |
| Shiganshina, tour 2 | 19m 38s | 69 | 2 | 14 | Victory |

Each reached Metropolis, built three outposts, recruited a rider and completed the eight encounters in its own order. The alternate beacon routes finished in 400, 420 and 405 simulation seconds on the three maps. Separate tests interrupt a beacon defense, lose a city through an open gate, and complete each practice siege with three stars.

## Browser coverage

The 28 checks in [package.json](../package.json) run in sequence to keep timing and GPU load predictable. The first five use the standalone game directly. The others use `GAME_URL` where applicable.

| Checks | Behavior exercised |
|---|---|
| check, walk, frontier, combat, villagers | Map choice, saves, training, both research ages, drag placement, refunds, gate threats, repairs, rally points, movement, combat and deliveries |
| [crews](../tests/crews-check.cjs) | One button per chore, trips to storage, map selection by mouse and touch, reassigning workers, stopping, training and a 36-villager town at 12 viewport widths. The Rider tab remains accessible with two squads and a double-digit idle count at 320 px. |
| [wall](../tests/wall-check.cjs) | Single-click and right-click dispatch, automatic and selected builders, wood cost, paused orders, cancel and refund, reloading a repair, crew stun and visible damage. Four builders repair a 6% wall before a Colossal strike brings it back down from 36% to 22%. |
| vein | Six villagers delivering the entire 480 gold from a mine across a reload, then building homes on the cleared lot |
| campaign, drill, construct, fall | Promotion persistence, new tour, Q and E, scoring, retries, active crystal crossings, tower suppression and all eight defeat sequences |
| rider, orders, squad, flight | Stable placement, mounted patrol, lures, escorts, queued work, control groups, two separate objectives, rejoining and clearing the wall |
| guide, rig, lighting | Eight shapes, buildings, unit variants, heel and hand measurements, close camera poses, lighting switches and WebGL errors |
| economy, siting, sound | Trade quotes, hauling upgrades, adjacent lots, production previews, ranges, actual audio output and muting |
| hazards | Map-specific settings, lightning, lantern fires, grouped crews, active save recovery and extinguishing a fire |
| lens | Fight camera, orbit, speed, restoring a previous view, a held click through the dodge window, enhanced return damage, touch control positions and clean exit |
| swarm-rig, swarm | Nine rigs, foot contacts and clearance, scout orbits, the interactive gallery, portrait and landscape controls, a complete drill, scoring, retries and campaign isolation |
| layout, camera | 16 viewport sizes, drag without rotation, optional edge movement, pinch zoom during placement and returning to the prior view |

The phone layouts and touch gestures were emulated in Chrome. Some checks load a prepared campaign to reach a late-game condition quickly. The camera and input checks use the actual page controls. The endurance checks exercise the simulation directly.

### Checking wall damage

Both views show the north gate in Shiganshina at 31 seconds, with the same camera and the HUD hidden. The gate stays shut in both states.

**6% integrity**

![Collapsed upper stonework, exposed piers and loose blocks along the base](screenshots/north-6.png)

**100% integrity**

![Intact parapet, gate towers and banners](screenshots/north-100.png)

## Swarm drill

Run `npm run test:swarm` for an isolated check. The [simulation](../tests/swarm-test.mjs) tests different opening counts, timed reinforcements, a jammed approach, a sealed gate, an open gate, damage to scouts and pre-swarm saves. The scripted player reacts to the displayed cues every half second. All three maps earned three stars with 18 defeats and zero breaches. Shiganshina and Frost Pass took 50.8 seconds. Amber Reach took 46.8 seconds.

The [model checks](../tests/swarm-rig-check.cjs) sample two strides at 96 positions each and a 45-step passage through the gate for every type. For each model they also sample 96 points on an orbit at three headings outside each of the four walls. This guards against the scouts clipping through the wall when the target turns. The simulation holds the Titan's last heading when a grappling squad reaches its center.

The [browser check](../tests/swarm-check.cjs) starts in the swarm gallery and runs a complete two-wave battle using the gate prompt, individual skull markers and recommended orders. The [latest result](screenshots/swarm-result.jpg) shows 18 defeats, zero entries and three stars in 49 game seconds. The test verifies that the campaign save is byte-identical after the result and retry. Slow trackpad drags and a two-finger pinch both leave the group selected. Use `SWARM_SHOTS` to choose a directory for captures.

The North Gate (`media/swarm.mp4`) has 555 frames at 1920 × 1080 and 30 fps. The sound mix measured −15.1 LUFS and −4.2 dBTP. [Playback checks](../teaser/watch-check.cjs) open the local player, exercise the three cuts and their sound cues, then follow the map and swarm links. [Video checks](../teaser/verify.py) decode all four files, including the compact vertical copy.

## Regression cases

- A tight group could jam at the foot of the War Hammer bridge. [Bridge tests](../tests/hardening-test.mjs) send groups of 2, 3, 4 and 7 across all three maps and restore twice during the crossing. Landing height follows a continuous arc after the crest. The tests cover both flanks, pack density, occupied lots, the rider decoy, a wall ready before impact, and a wall completed during a crossing. The [browser test](../tests/construct-check.cjs) loads a western approach, follows Titans over the parapet and issues the wall order through the map marker.
- In the [seven-villager fixture](../tests/crews-check.cjs), two villagers gather wood, three gather food and one mines gold. The seventh is idle. The [crew bar](screenshots/crew-row.png) measures 502 × 43 pixels in the 1440 × 900 [town view](screenshots/villagers.jpg). The test selects two adjacent food gatherers separately on their way home, then checks that Shift-click selects the rest of their crew.
- A single click on Repair in the [wall fixture](../tests/wall-check.cjs) reserved one idle worker and spent 25 wood. Cancellation returned all 25. The second attempt used three woodcutters and survived a reload. Four jobs brought the wall from [6%](screenshots/wall-critical.jpg) through 36%, 66% and 96% to [100%](screenshots/wall-restored.jpg). The test compares renders of the northern wall with the same clock and camera. [Simulation tests](../tests/rampart-test.mjs) also check the geometry after each repair on all three maps.
- A crowd of miners could stack on a single approach. [Worker route tests](../tests/orders-test.mjs) check that 12 workers have distinct positions, the vein depletes, and the last loads reach storage after a reload. [The browser check](../tests/vein-check.cjs) also verifies the stockpile against carried and unmined gold.
- [Emergency tests](../tests/hazards-test.mjs) cover 48 continuous resident routes, the final resident dying on the same frame as the last boss, disabling events while a crew is on site, cancellation, reload, success and building loss.
- Only a friendly villager or rider can use the small center door while the main gate is sealed. [Route checks](../tests/rampart-test.mjs) cover all four openings. [Model checks](../tests/rig-check.cjs) measure a moving rider's clearance and test the Colossal and Armored impacts against the lintel when the trade gate opens.
- A camera angle used to hide the first punch, and some attack poses extended through the masonry. The contact checks now measure actual mesh vertices at the wall. They sample the Armored shoulder and hammer arc on both sides of the hit, then compare both fists against the wall and gate faces.
- The eight models were sampled at 40 walking poses each. Heel-to-crown measurements were within 0.03 m of the intended standing heights. Other checks test grounded claws, 50 climbing hand samples with fingertip contact errors below 0.001 m, Jaw closure, continuous elbow and knee surfaces, the Beast's release within 0.002 m of its trajectory, two moving waist seams and both hands on the War Hammer in 360 poses.
- The Jaw's trailing foot could pass through masonry as it crossed the wall. A regression check measures the head, hands and feet in 726 poses across a straight vault and five turns toward the first row of lots. They clear the modeled parapet and buttresses. Wrist orientation is measured in the Titan's own frame so turning doesn't push the claws underground. These samples cover the wall crossing. Characters can still intersect other buildings and each other.
- The [combat contact checks](../src/combat-rig.js) measure 192 nape passes and 128 commanded counters across all eight forms. Each sampled blade met its target within a millimeter. The rig also covers 918 poses during retaliation by the eight special forms and a Pure Titan. These are measurements at authored contact points. The game resolves damage on its simulation clock.
- The Cart checks count six casks on the rack, during release, in flight and after landing. Moving or turning the Cart after release leaves the supplies in place. The check also verifies disappearance and resupply. The Jaw and Cart keep their planted hand within 0.004 m of the ground while moving.
- The [weight and motion tests](../tests/weight-test.mjs) check approach speeds, the pause at a wall hit, and a continuous ballistic trajectory at 30, 60 and 144 Hz. Scout strikes and returns are tested at the same rates. A [real mouse press](../tests/lens-check.cjs) starts before the gold cue and releases after it appears to catch clicks lost during a HUD redraw.
- A successful counter has a separate contact animation and damage timer. The [recorder](../scripts/motion.cjs) can play all eight counter commands through the keyboard, checking state changes and rendering errors. A second cast can appear while the damage bonus from interrupting the first is still active.

## Reproduce the visual review

```sh
node scripts/study.cjs
node scripts/poses.cjs
CLOSE=1 CLEAR=1 node scripts/poses.cjs
node scripts/turntable.cjs
node scripts/compare-capture.cjs
node scripts/motion.cjs --proof
node scripts/motion.cjs --counters --proof
node scripts/motion.cjs --chapters
node scripts/motion.cjs --no-stills
```

The first four commands render guide portraits, wide and close battle frames and angle sheets under `/private/tmp`. The paired capture requires the local viewer on port 4176. It writes a 24-second silent comparison to `/private/tmp/wall-compare-film/cart-comparison.mp4` by default. Proof mode renders selected frames from each shot. Use `--no-stills` for a full recording without the extra JPEGs. Full capture uses FFmpeg with x264 and AAC support. The output defaults to `/private/tmp/last-wall-motion/motion.mp4`. Set `REEL_PATH` to change the output directory. The capture was made with FFmpeg 8.1.1.

The 22 shots in the local capture (`media/encounters.mp4`) begin at prepared encounter states with the HUD hidden. They use the actual game, including the battle camera, scouts, gate impacts, crystal effects and defeat animation. The recording steps the animation clock at 30 Hz and renders the same Web Audio graph offline with a short overlap between cuts. It is a staged montage. Use the live game to judge responsiveness and actual frame rates.

## Frame timing

[Profile script](../scripts/profile.cjs) recorded the live page at 1440 × 900 on the M4. After a 650 ms warm-up for each view it sampled 2.8 seconds of rendered frames in headless Chrome. These short samples establish a baseline on this machine. Device load, browser, GPU and window size can change the results.

| View | Mean FPS | Median frame | 95th percentile |
|---|---:|---:|---:|
| Shiganshina | 60.0 | 16.7 ms | 16.7 ms |
| Map overview | 60.0 | 16.7 ms | 16.7 ms |
| Beast drill | 60.0 | 16.7 ms | 16.7 ms |
| Beast drill, close camera | 60.0 | 16.7 ms | 16.8 ms |
| Swarm lineup | 60.0 | 16.7 ms | 16.8 ms |
| North gate, nine scouts and nine Pure Titans | 59.3 | 16.7 ms | 16.8 ms |
| Following the scouts during the drill | 59.6 | 16.7 ms | 16.7 ms |
| Amber Reach | 60.0 | 16.7 ms | 16.8 ms |
| [Metropolis with 136 occupied lots, 24 workers and 16 scouts](screenshots/cityOverview.jpg) | 60.0 | 16.7 ms | 16.7 ms |
| Battle camera in the same settlement | 60.0 | 16.7 ms | 16.7 ms |
| Close camera in the same settlement | 60.0 | 16.7 ms | 16.7 ms |

FFprobe reported 2,212 frames at 1600 × 900, H.264 at 30 frames per second and 48 kHz stereo AAC. Measured loudness was −24.6 LUFS and true peak was −1.2 dBFS. The Cart comparison has 720 frames at 1440 × 900 with three chapter marks. Both videos and the encounter soundtrack decoded without errors.
