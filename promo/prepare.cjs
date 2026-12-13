// Prepare the five in-engine takes for the editable 8:5 homepage cut.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const folder = process.env.LAST_WALL_MEDIA || "/private/tmp/tlw-cut";
const out = path.join(__dirname, "assets");
fs.mkdirSync(out, { recursive: true });
// Frame ranges use the same 30 fps clock as the recorder. The tighter crop
// on placement keeps the selected plot visible without clipping HUD labels.
const shots = [
  { name: "charge", start: 18, count: 42 },
  { name: "swarm", source: "swarm/approach.mp4", start: 0, count: 48 },
  { name: "order", start: 15, count: 51, crop: "1184:740:340:142" },
  { name: "build", start: 0, count: 45 },
  { name: "wings", start: 15, count: 30 },
];
const selected = process.argv.slice(2);
for (const { name, source = "wide/" + name + ".mp4", start, count, crop = "1728:1080" } of shots) {
  if (selected.length && !selected.includes(name)) continue;
  const input = path.join(folder, source);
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
      `trim=start_frame=${start}:end_frame=${start + count},setpts=PTS-STARTPTS,crop=${crop},scale=1600:1000:flags=lanczos,setsar=1`,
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
