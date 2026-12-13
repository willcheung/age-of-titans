# North gate preview

The 4.8-second [gameplay GIF](../age-of-titans.gif) uses four shots captured in the game with cinematic cameras. The opening frame is the [homepage still](../cover.webp). No footage or camera controls from this folder ship in the game bundle.

## Edit or export

The four trimmed takes are included. From this folder, open the editable timeline with `npx --yes hyperframes@0.10.36 preview`. You can also open the folder in the HyperFrames desktop app. To render with FFmpeg available, run

```sh
npx --yes hyperframes@0.10.36 check
npx --yes hyperframes@0.10.36 render --quality high --fps 30 --output renders/master.mp4
node export.cjs
```

The export writes the downloadable GIF to the game root and a silent, fast-start video to `renders/age-of-titans.mp4`. Only the small video and the still are needed on the portfolio.

## Capture new footage

From the game root, install dependencies with `npm ci`. Chrome, FFmpeg and a recent Node.js are required. Use the same `LAST_WALL_MEDIA` directory for all commands. Intermediate footage stays outside the repo.

```sh
export LAST_WALL_MEDIA="$(mktemp -d)"
node promo/capture.cjs
node teaser/capture.cjs kick wings charge
node promo/prepare.cjs
```

The first take uses a fixed simulation clock and an isolated campaign. It checks that the Colossal Titan actually damages the wall. Run `node promo/capture.cjs --proof` to compare camera angles before recording again.
