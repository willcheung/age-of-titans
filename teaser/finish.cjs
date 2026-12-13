// Conform the edit and burn the original motion titles over game footage.
// The scratch drive holds compressed takes, never a directory of raw frames.
const { chromium } = require("playwright");
const { spawn, execFileSync } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const swarm = process.argv.includes("--swarm");
const { list } = swarm ? require("./swarm.cjs") : require("./slate.cjs");
const titles = require("./art.cjs");
const dest = path.resolve(__dirname, "..");
process.chdir(dest);
const scratch = path.resolve(process.env.LAST_WALL_MEDIA || "/private/tmp/tlw-cut");
const args = process.argv.slice(2);
const proof = args.includes("--test");
const tall = args.includes("--phone");
const root = path.join(scratch, swarm ? "swarm" : tall ? "phone" : "wide");
const target = swarm ? "swarm" : tall ? "teaser-vertical" : "teaser";
const clips = list(tall);
const end = clips.at(-1).first + clips.at(-1).n;

const key = Object.fromEntries(clips.map((c) => [c.name, c.first]));
const frames = swarm
  ? [...clips.map((c) => c.first + Math.round(0.47 * c.n)), key.title + 61]
  : [
      key.omen + 19,
      key.kick + 27,
      key.town + 27,
      key.order + 22,
      key.rider + 17,
      key.doors + 27,
      key.wings + 21,
      key.charge + 32,
      key.scream + 26,
      key.leap + 30,
      key.duel + 24,
      key.return + 26,
      key.verdict + 19,
      key.title + 12,
      key.title + 34,
      key.title + 58,
    ].sort((a, b) => a - b);
const titleIndex = key.title + 55;
const fonts = {};
for (const [name, family, w] of [
  ["C", "cinzel", 700],
  ["B", "barlow-condensed", 600],
])
  fonts[name] =
    "data:font/woff2;base64," +
    fs
      .readFileSync(
        "node_modules/@fontsource/" + family + "/files/" + family + "-latin-" + w + "-normal.woff2",
      )
      .toString("base64");
function grade() {
  // Gentle toe, amber sun and blue shade. Keep stretched highlights and
  // dark game controls legible without pushing saturated skin or grass.
  const size = 33;
  const lines = ['TITLE "Vespers"', "LUT_3D_SIZE " + size];
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const map = (x) => 0.011 + 0.977 * (x + 0.125 * x * (1 - x) * (4 * x - 1.28));
  for (let b = 0; b < size; b++)
    for (let g = 0; g < size; g++)
      for (let r = 0; r < size; r++) {
        const c = [r, g, b].map((v) => v / (size - 1));
        const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
        const h = clamp((y - 0.425) * 1.86),
          l = 1 - clamp(y * 2.35);
        const v = 4 * y * (1 - y),
          sat = 1.054 - 0.031 * l;
        const z = c.map((x, i) => {
          const delta =
            l * [-0.028, 0.006, 0.049][i] +
            h * [0.023, 0.004, -0.017][i] +
            v * [0.012, 0.002, -0.006][i];
          return clamp(map(y) + 1.025 * sat * (x - y) + delta).toFixed(6);
        });
        lines.push(z.join(" "));
      }
  fs.writeFileSync(root + "/light.cube", lines.join("\n") + "\n");
}
const shotlist = clips.map((c) => {
  const shot = JSON.parse(fs.readFileSync(root + "/" + c.name + ".json"));
  assert.equal(shot.clip.n, c.n);
  const f = c.name + ".mp4";
  const result = JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "stream=nb_frames,width,height,r_frame_rate",
      "-select_streams",
      "v",
      "-of",
      "json",
      root + "/" + f,
    ]),
  ).streams[0];
  assert.equal(+result.nb_frames, c.n);
  assert.equal(result.r_frame_rate, "30/1");
  assert.equal(result.width, tall ? 1080 : 1920);
  assert.equal(result.height, tall ? 1920 : 1080);
  return "file '" + f + "'";
});
fs.writeFileSync(root + "/takes.txt", shotlist.join("\n") + "\n");
const ff = async () => {
  grade();
  const video = path.join("media", target + ".mp4");
  const t = path.join(root, "master.mp4");
  const inputs = [
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    "takes.txt",
    "-f",
    "image2pipe",
    "-vcodec",
    "png",
    "-framerate",
    "30",
    "-i",
    "pipe:0",
  ];
  const compile = proof ? "select='" + frames.map((f) => "eq(n," + f + ")").join("+") + "'," : "";
  const graph =
    "[0:v]" +
    compile +
    "settb=expr=1/30,setpts=N,scale=in_range=tv:out_range=full:in_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=gbrp,lut3d=file=light.cube:interp=tetrahedral,format=rgb24[plate];" +
    "[1:v]settb=expr=1/30,setpts=N,format=rgba[art];" +
    "[plate][art]overlay=x=0:y=0:format=rgb:alpha=straight:shortest=1," +
    (proof
      ? "scale=iw/2:ih/2:in_range=full:out_range=full:out_color_matrix=bt601:flags=lanczos,format=yuvj444p"
      : "scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p") +
    "[out]";
  const encode = proof
    ? ["-q:v", "1", "-start_number", "0", "proof-%02d.jpg"]
    : [
        "-map",
        "2:a:0",
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-crf",
        swarm ? "19" : "16",
        "-profile:v",
        "high",
        "-level",
        "4.2",
        "-threads",
        "6",
        "-g",
        "60",
        "-colorspace",
        "bt709",
        "-color_trc",
        "bt709",
        "-color_primaries",
        "bt709",
        "-force_key_frames",
        clips.map((c) => (c.first / 30).toFixed(6)).join(","),
        "-af",
        swarm ? "volume=-2.75dB" : tall ? "volume=-0.66dB" : "volume=-0.15dB",
        "-c:a",
        "aac",
        "-b:a",
        "256k",
        "-ar",
        "48000",
        "-movflags",
        "+faststart",
        "-metadata",
        "title=Age of Titans | " +
          (swarm ? "The North Gate" : tall ? "Vertical gameplay teaser" : "Gameplay teaser"),
        "-metadata",
        "comment=In-engine footage from staged gameplay with cinematic cameras, live orders, and an original score.",
        "-metadata",
        "genre=Game trailer",
        t,
      ];
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  try {
    const blank = Buffer.from(await page.evaluate(titles, { phone: tall, clips, fonts }), "base64");
    if (!proof) inputs.push("-f", "f32le", "-ar", "48000", "-ac", "2", "-i", "score.f32");
    const p = spawn(
      "ffmpeg",
      [
        "-hide_banner",
        "-v",
        "error",
        "-xerror",
        "-y",
        ...inputs,
        "-filter_complex_threads",
        "5",
        "-filter_complex",
        graph,
        "-map",
        "[out]",
        "-fps_mode",
        "cfr",
        "-r",
        "30",
        ...encode,
      ],
      { cwd: root, stdio: ["pipe", "ignore", "inherit"] },
    );
    const done = once(p, "close");
    let stopped;
    p.stdin.on("error", (e) => (stopped = e));
    const indices = proof ? frames : Array.from({ length: end }, (_, i) => i);
    for (const f of indices) {
      if (stopped) throw stopped;
      const result = await page.evaluate((f) => window.art(f), f);
      const data = result === "clear" ? blank : Buffer.from(result, "base64");
      if (!p.stdin.write(data)) await once(p.stdin, "drain");
      if (!proof && f % 240 === 0) console.log(target, "frame", f, "/", end);
    }
    p.stdin.end();
    const code = (await done)[0];
    assert.equal(code, 0, "Compositing failed");
    if (proof) {
      console.log(target, "proof frames", frames);
      return;
    }
    require("./tag.cjs")(t);
    const meta = JSON.parse(
      execFileSync("ffprobe", [
        "-v",
        "error",
        "-show_entries",
        "stream=width,height,nb_frames,codec_name,color_space,duration",
        "-of",
        "json",
        t,
      ]),
    ).streams;
    assert.equal(+meta[0].nb_frames, end);
    assert.equal(meta[0].color_space, "bt709");
    assert.equal(meta[1].codec_name, "aac");
    assert.ok(Math.abs(+meta[1].duration - end / 30) < 0.025);
    execFileSync("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-ss",
      String(titleIndex / 30),
      "-i",
      t,
      "-frames:v",
      "1",
      "-vf",
      "scale=in_color_matrix=bt709:out_color_matrix=bt601:in_range=tv:out_range=full",
      "-q:v",
      "1",
      path.join("media", target + ".jpg"),
    ]);
    try {
      fs.renameSync(t, video);
    } catch (e) {
      if (e.code !== "EXDEV") throw e;
      fs.copyFileSync(t, video);
    }
    console.log(target, end + " frames", meta, Math.round(fs.statSync(video).size / 1e6) + " MB");
  } finally {
    await browser.close();
  }
};
ff().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
