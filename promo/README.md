# North gate preview

The 7.2-second [gameplay GIF](../public/age-of-titans.gif) opens with the Armored Titan striking the north gate, then cuts to a swarm advancing toward the closed gate. The player places a watchtower, villagers finish construction and the scouts fly out to meet the attack. The [still image](../public/cover.webp) is a separate sunset shot for sharing and reduced motion.

## Edit or export

The five trimmed takes are included. From this folder, open the editable timeline with `npx --yes hyperframes@0.10.36 preview`. You can also open the folder in the HyperFrames desktop app. To render with FFmpeg available, run

```sh
npx --yes hyperframes@0.10.36 check
npx --yes hyperframes@0.10.36 render --quality high --fps 30 --output renders/master.mp4
node export.cjs
```

The export writes the GIF to `../public/age-of-titans.gif` and the silent video to `renders/age-of-titans.mp4`. The game build publishes the GIF at `/age-of-titans.gif`. The portfolio uses the lighter MP4 for inline playback and hosts a matching GIF.

## Capture new footage

From the game root, install dependencies with `npm ci`. Chrome, FFmpeg and a recent Node.js are required. Use the same `LAST_WALL_MEDIA` directory for all commands. Intermediate footage stays outside the repo.

```sh
export LAST_WALL_MEDIA="$(mktemp -d)"
node teaser/capture.cjs charge order build wings
node teaser/capture.cjs --swarm approach
node promo/prepare.cjs
```

To review the city and siege takes quickly, run `node teaser/capture.cjs --proof charge order build wings`. To preview the swarm shot, run `node teaser/capture.cjs --swarm --proof approach`. The separate `node promo/capture.cjs --proof` command previews the Colossal Titan camera angles for the still.
