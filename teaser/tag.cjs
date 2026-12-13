// Chromium may attach an ICC profile to its JPEGs. Some encoder builds
// propagate that profile and silently drop transfer and primary tags on MP4.
// Fix H.264 VUI + container tags losslessly, and compare both decoded streams.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const assert = require("node:assert/strict");
function probe(file) {
  return JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=color_transfer,color_primaries,color_space,color_range",
      "-of",
      "json",
      file,
    ]),
  ).streams[0];
}
function tagged(file) {
  const v = probe(file);
  return (
    v.color_range === "tv" &&
    ["color_transfer", "color_primaries", "color_space"].every((c) => v[c] === "bt709")
  );
}
function decoded(file) {
  return execFileSync("ffmpeg", [
    "-v",
    "error",
    "-xerror",
    "-i",
    file,
    "-map",
    "0:v",
    "-map",
    "0:a",
    "-f",
    "streamhash",
    "-hash",
    "sha256",
    "-",
  ]).toString();
}
function mark(file) {
  if (tagged(file)) return;
  const to = file + ".709.mp4";
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-xerror",
    "-y",
    "-i",
    file,
    "-map",
    "0",
    "-c",
    "copy",
    "-bsf:v",
    "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0",
    "-color_trc",
    "bt709",
    "-color_primaries",
    "bt709",
    "-colorspace",
    "bt709",
    "-movflags",
    "+faststart",
    to,
  ]);
  assert.ok(tagged(to), "Missing BT.709 tags");
  const sig = decoded(file);
  assert.ok(sig.includes("0,v,SHA256=") && sig.includes("1,a,SHA256="));
  assert.equal(decoded(to), sig);
  fs.renameSync(to, file);
  console.log(file, "BT.709 audio and image content preserved");
}
module.exports = mark;
if (require.main === module) process.argv.slice(2).forEach(mark);
