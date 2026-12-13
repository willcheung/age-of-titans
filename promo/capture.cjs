// Single-shot site preview. This in-memory camera never enters the game bundle.
// Capture the real city, characters and combat effects on a fixed simulation clock.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { save } = require("../teaser/slate.cjs");
const { tick } = require("../src/sim.mjs");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const sharp = require("sharp");
process.chdir(path.join(__dirname, ".."));
const folder =
  process.env.PREVIEW_DIR ||
  path.join(process.env.LAST_WALL_MEDIA || "/private/tmp/tlw-cut", "capture");
fs.mkdirSync(folder, { recursive: true });
const read = (name) => fs.readFileSync(name, "utf8");
const poses = [
  [28, 20, 20, -2, 27, -34, 59],
  [33, 21, 24, -4, 28, -32, 54],
  [28, 16, 22, 1, 27, -34, 58],
  [24, 13, 27, 2, 28, -34, 55],
  [40, 25, 24, 0, 27, -32, 52],
  [33, 24, 18, -3, 25, -32, 62],
  [22, 18, 26, -7, 26, -33, 56],
  [31, 18, 22, -6, 27, -34, 57],
  [22, 14, 17, 1, 27, -34, 61],
  [-12, 12, 26, 0, 27, -34, 58],
  [-32, 28, 15, 5, 27, -35, 63],
  [-25, 13, 3, 3, 30, -37, 64],
  [-11, 8, 4, -2, 30, -40, 63],
  [16, 15, 8, -4, 32, -37, 59],
  [31, 32, 18, -4, 28, -30, 64],
  [18, 10, 20, -2, 28, -38, 61],
];
const proof = process.argv.includes("--proof");
const w = proof ? 800 : 1600,
  h = (w * 5) / 8;
const fps = 30,
  frames = 144;
const pose = poses[Number(process.env.VIEW || 2)];
const chosen = process.env.POSE ? JSON.parse(process.env.POSE) : pose;
const seed = () => {
  let n = 918631;
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
};
function scenario() {
  Math.random = seed();
  const s = save({
    name: "siege",
    form: 0,
    until: Number(process.env.UNTIL || -8.67),
    turn: 1,
  });
  Object.assign(s.plots, {
    "-3,-2": "Homes",
    "-3,-3": "Homes",
    "-2,-3": "Homes",
    "-1,-3": "Homes",
    "1,-3": "Homes",
    "2,-3": "Homes",
    "3,-3": "Tower",
    "3,-2": "Homes",
    "-1,-1": "Homes",
    "1,-2": "Academy",
    "2,0": "Mill",
    "-1,1": "Tower",
    "1,1": "Homes",
    "-3,1": "Farm",
    "-1,2": "Homes",
    "3,-1": "Homes",
  });
  s.scouts = 8;
  s.wall = 86;
  s.scars = [{ x: -2.31, y: 5.13, gate: true, damage: 14, time: s.time - 3 }];
  s.nextPack = 300;
  for (let i = 0; i < 12; i++) tick(s, 1 / fps);
  return s;
}
function locationFor(frame) {
  const a = (2 * Math.PI * frame) / frames;
  const push = 0.5 - 0.5 * Math.cos(a);
  const [x, y, z, tx, ty, tz, fov] = chosen;
  return [
    x + 1.95 * Math.sin(a),
    y + 0.9 * push,
    z - 2.15 * push,
    tx,
    ty,
    tz,
    fov,
  ];
}
function sceneDocument() {
  const hook = "  distanceDetail();";
  const main = read("src/main.js");
  assert.ok(main.includes(hook));
  const src =
    main
      .replaceAll("requestAnimationFrame(frame);", "void 0;")
      .replace(
        hook,
        [
          "  const [px,py,pz,tx,ty,tz,fov] = window.view;",
          "  camera.fov=fov; camera.updateProjectionMatrix();",
          "  camera.position.set(px,py+shake*0.09*Math.sin(now*0.078),pz);",
          "  center.set(tx,ty,tz);camera.lookAt(center);camera.updateMatrixWorld();",
          "  walls.forEach((w,i)=>w.visible=i!==2);scene.fog.density=0.00355;",
          hook,
        ].join("\n"),
      ) +
    [
      "window.readyForCapture = Promise.all([loaded, skinReady]);",
      "window.capture = (view, advance) => {",
      "  window.view=view;speed=advance?1:0;frame(last+(advance?1000/30:0));",
      "  return [s.strikes, s.time,s.wall,r.domElement.toDataURL('image/jpeg',.988).split(',')[1]];",
      "};",
    ].join("\n");
  const js = require("esbuild").buildSync({
    stdin: { resolveDir: path.resolve("src"), contents: src },
    bundle: true,
    write: false,
    minify: true,
    loader: { ".png": "dataurl", ".jpg": "dataurl" },
  }).outputFiles[0].text;
  return read("src/shell.html")
    .replace("/*CSS*/", () => read("src/style.css"))
    .replace("/*JS*/", () => js);
}
async function run() {
  const html = sceneDocument(),
    state = scenario();
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  let writer;
  try {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message.slice(0, 160));
    });
    await p.route("**/*", (r) =>
      r.request().isNavigationRequest()
        ? r.fulfill({ status: 200, contentType: "text/html", body: html })
        : r.fulfill({ status: 204 }),
    );
    await p.addInitScript((s) => {
      let n = 918631;
      Math.random = () =>
        (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
      localStorage.setItem("last-wall-rts-0", JSON.stringify(s));
    }, state);
    await p.goto("http://game-preview.localhost/");
    await p.evaluate(() => window.readyForCapture);
    await p.click('[data-map="0"]', { timeout: 12000 });
    await p.keyboard.press("h");
    const take = async (view, advance) => {
      const [strikes, time, wall, data] = await p.evaluate(
        ([v, a]) => window.capture(v, a),
        [view, advance],
      );
      return { strikes, time, wall, frame: Buffer.from(data, "base64") };
    };
    await take(chosen, false);
    if (proof) {
      for (const [index, v] of poses.entries()) {
        const { frame } = await take(v, false);
        fs.writeFileSync(path.join(folder, "pose" + index + ".jpg"), frame);
      }
      return console.log("Rendered", poses.length, "camera options");
    }
    writer = spawn(
      "ffmpeg",
      [
        "-v",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-framerate",
        String(fps),
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "14",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(folder, "siege.mp4"),
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    const exit = once(writer, "close");
    let result;
    for (let i = 0; i < frames; i++) {
      result = await take(locationFor(i), true);
      if (!writer.stdin.write(result.frame)) await once(writer.stdin, "drain");
      if (i % 12 === 0 || i === frames - 1) {
        console.log(i, result.time.toFixed(2), result.strikes, result.wall);
        fs.writeFileSync(path.join(folder, "frame" + i + ".jpg"), result.frame);
      }
      if (i === Number(process.env.POSTER_FRAME || 0)) {
        await sharp(result.frame)
          .resize(1200, 750)
          .webp({ quality: 93, smartSubsample: true })
          .toFile(path.join(folder, "cover.webp"));
      }
    }
    writer.stdin.end();
    assert.equal((await exit)[0], 0);
    assert.ok(Math.abs(result.time - state.time - frames / fps) < 0.002);
    assert.ok(result.wall < state.wall);
    assert.deepEqual(errors, []);
  } finally {
    if (writer && !writer.stdin.writableEnded) writer.stdin.end();
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
