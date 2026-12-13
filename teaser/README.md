# Age of Titans · Gameplay teaser

The long videos and offline game are generated locally. Build the game first with `npm run build`, then follow the recording steps below. The [short homepage animation](../public/age-of-titans.gif) is included in the repository.

[Watch all three edits and open the game](../teaser.html) in Chrome. The player reads its videos and posters from [media](../media/) and opens the offline game at `index.html`. Opening the game from a file uses a separate save from the loopback server.

| File | Length | Frame | Size |
| --- | ---: | ---: | ---: |
| The North Gate (`media/swarm.mp4`) | 18.5 s | 1920 × 1080 | 27.8 MB |
| Widescreen (`media/teaser.mp4`) | 41.5 s | 1920 × 1080 | 104.9 MB |
| Vertical (`media/teaser-vertical.mp4`) | 30 s | 1080 × 1920 | 74.9 MB |
| Small vertical copy (`media/teaser-share.mp4`) | 30 s | 720 × 1280 | 9.6 MB |

All edits use 30 fps H.264 video with stereo AAC audio. The offline player offers English captions for sound cues. The MP4s show the titles and game footage without those optional captions.

## How the shots work

[The North Gate](../teaser.html#swarm) follows the two-wave drill. The recorder sets up the three portraits and a wide charge, then closes the gate, orders the squad and evades in a live simulation. The scout passes follow the actual flight paths around the swarm. [The short edit](swarm.cjs) has 11 shots and its own music. Use **Fight the swarm** below the player to open the 3D lineup, then **Fight swarm** to begin.

In the longer edits, the gate opens for trade and a pack enters the city. The scouts respond, then the edit cuts between all eight special Titans. Each shot begins from a staged campaign state in [slate.cjs](slate.cjs). The game simulates movement and combat. The recorder runs a private copy in a fresh Chrome profile, sends game inputs and adds [camera paths](camera.cjs) in memory. The vertical edit has its own recording, framing and shot lengths. All takes leave the installed game and player saves alone.

[score.py](score.py) synthesizes the score and additional sound effects, then mixes the game's recorded effects. [finish.cjs](finish.cjs) grades the shots, adds [animated titles](art.cjs) and extracts the posters. [compact.cjs](compact.cjs) makes a two-pass encode with the vertical cut's audio.

## Rebuild locally

Run commands from the game root. Use modern Node.js with support for loading ES modules from CommonJS (tested on Node 26), Google Chrome, FFmpeg with libx264 and AAC, ffprobe, and Python 3 with NumPy. Install the locked JavaScript dependencies with `npm ci` if needed. Only the optional contact sheets need Pillow.

```sh
# Check the game states and show shot names and timing.
node teaser/slate.cjs

# Preview two camera moves at reduced resolution.
node teaser/capture.cjs --proof doors rush
python3 teaser/contact.py wide-proof doors rush

# Record The North Gate separately.
npm run teaser:swarm

# Record the widescreen and vertical cuts, make the smaller copy and test all outputs.
npm run teaser

# Check the existing files without recording again.
npm run test:teaser
```

Scratch files go in `/private/tmp/tlw-cut` by default. Set `LAST_WALL_MEDIA` to an absolute folder to use another volume. The preview sheet is `check.jpg` there. The full run keeps compressed takes, sound, render settings and test screenshots in that folder. Allow at least 1 GB of free space for the exports and scratch files.

To resume an interrupted recording, run `node teaser/capture.cjs --resume`, `node teaser/capture.cjs --swarm --resume` or `node teaser/capture.cjs --phone --resume` with the same scratch folder and source. To re-record a shot, replace `--resume` with its name. With a complete set of takes, rebuild the music and final edits in this order.

```sh
python3 teaser/score.py --swarm
node teaser/finish.cjs --swarm
python3 teaser/score.py
python3 teaser/score.py --phone
node teaser/finish.cjs
node teaser/finish.cjs --phone
node teaser/compact.cjs
npm run test:teaser
```

The tests decode all four MP4s and check frame timing, motion, dark frames, audio levels and color tags. They also compare the two vertical audio streams, exercise local playback, switching, captions and replay, and confirm that **Play the game** opens the three-map selector and **Fight the swarm** opens the group viewer in desktop and mobile Chrome layouts.
