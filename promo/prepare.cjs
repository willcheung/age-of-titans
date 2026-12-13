// Prepare the four in-engine takes for the editable 8:5 homepage cut.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const sharp = require("sharp");
const folder = process.env.LAST_WALL_MEDIA || "/private/tmp/tlw-cut";
const src = process.env.PREVIEW_DIR || path.join(folder, "capture");
const out = path.join(__dirname, "assets");
fs.mkdirSync(out, { recursive: true });
for (const [name, start, count] of [
  ["siege", 36, 42],
  ["kick", 6, 30],
  ["wings", 15, 30],
  ["charge", 9, 42],
]) {
  const input = path.join(
    name === "siege" ? src : path.join(folder, "wide"),
    name + ".mp4",
  );
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-i",
      input,
      "-an",
      "-vf",
      "trim=start_frame=" +
        start +
        ":end_frame=" +
        (start + count) +
        ",setpts=PTS-STARTPTS,crop=ih*8/5:ih,scale=1600:1000:flags=lanczos,setsar=1",
      "-c:v",
      "libx264",
      "-crf",
      "16",
      "-preset",
      "medium",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      path.join(out, name + ".mp4"),
    ],
    { stdio: "inherit" },
  );
}
sharp(path.join(src, "frame36.jpg"))
  .resize(1200, 750)
  .webp({ quality: 91, smartSubsample: true })
  .toFile(path.join(__dirname, "..", "cover.webp"))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
