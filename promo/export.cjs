// Encode both the downloadable animation and the portfolio's lighter inline preview.
const path = require("node:path");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const dir = path.join(__dirname, "renders");
fs.mkdirSync(dir, { recursive: true });
const input = process.argv[2] || path.join(dir, "master.mp4");
const encode = (...args) =>
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", input, "-an", ...args], {
    stdio: "inherit",
  });
encode(
  "-vf",
  "fps=25,scale=800:500:flags=lanczos",
  "-c:v",
  "libx264",
  "-preset",
  "slow",
  "-crf",
  "25",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
  path.join(dir, "age-of-titans.mp4"),
);
encode(
  "-filter_complex",
  "fps=25/2,scale=480:300:flags=lanczos,split[a][b];[a]palettegen=max_colors=144:reserve_transparent=1[pal];[b][pal]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle",
  "-loop",
  "0",
  path.join(__dirname, "..", "public", "age-of-titans.gif"),
);
