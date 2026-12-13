// Two passes keep the phone cut under 10 MB, with the same stereo mix.
const fs = require("node:fs"),
  path = require("node:path");
const { execFileSync: exec } = require("node:child_process");
const assert = require("node:assert/strict");
const root = path.resolve(process.env.LAST_WALL_MEDIA || "/private/tmp/tlw-cut", "share");
fs.mkdirSync(root, { recursive: true });
process.chdir(path.resolve(__dirname, "..", "media"));
const dest = "teaser-share.mp4";
const options = [
  "-v",
  "error",
  "-xerror",
  "-y",
  "-i",
  "teaser-vertical.mp4",
  "-vf",
  "scale=720:1280:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt709,format=yuv420p",
  "-c:v",
  "libx264",
  "-threads",
  "5",
  "-preset",
  "slow",
  "-pix_fmt",
  "yuv420p",
  "-g",
  "60",
  "-b:v",
  "2260k",
  "-color_trc",
  "bt709",
  "-colorspace",
  "bt709",
  "-color_primaries",
  "bt709",
  "-passlogfile",
  root + "/stats",
];
exec("ffmpeg", [...options, "-pass", "1", "-an", "-f", "null", "-"]);
exec("ffmpeg", [...options, "-pass", "2", "-c:a", "copy", "-movflags", "+faststart", dest]);
const parts = JSON.parse(
  exec("ffprobe", ["-v", "error", "-show_streams", "-of", "json", dest]),
).streams;
const [v, a] = parts;
assert.equal(v.width, 720);
assert.equal(v.height, 1280);
assert.equal(v.nb_frames, "900");
assert.equal(+v.duration, 30);
assert.equal(+a.duration, 30);
assert.equal(v.color_primaries, "bt709");
const bytes = fs.statSync(dest).size;
assert.ok(bytes < 10e6);
const audio = (file) =>
  exec("ffmpeg", [
    "-v",
    "error",
    "-xerror",
    "-i",
    file,
    "-vn",
    "-c:a",
    "copy",
    "-f",
    "hash",
    "-hash",
    "sha256",
    "-",
  ]).toString();
assert.equal(audio(dest), audio("teaser-vertical.mp4"));
exec("ffmpeg", ["-v", "error", "-xerror", "-i", dest, "-f", "null", "-"]);
console.log(dest, bytes, "bytes. 30 seconds, 720x1280, identical audio and successful decode.");
