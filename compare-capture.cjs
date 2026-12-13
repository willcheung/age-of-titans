// Local recording of the paired viewer. Capture the stock UI, actual game
// canvases and health readouts. The viewer is silent in both practice drills.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { spawn, execFileSync } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const root = process.env.REEL_PATH || "/private/tmp/wall-compare-film";
const fps = 30;
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  fs.mkdirSync(root, { recursive: true });
  const picture = path.join(root, "cart-picture.mp4"),
    meta = path.join(root, "chapters.ffmeta");
  const args = [
    "-v",
    "error",
    "-y",
    "-f",
    "image2pipe",
    "-vcodec",
    "mjpeg",
    "-framerate",
    String(fps),
    "-i",
    "pipe:0",
    "-vf",
    "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
    "-colorspace",
    "bt709",
    "-color_trc",
    "bt709",
    "-color_primaries",
    "bt709",
    "-c:v",
    "libx264",
    "-threads",
    "3",
    "-preset",
    "fast",
    "-crf",
    "18",
    "-maxrate",
    "10M",
    "-bufsize",
    "15M",
    picture,
  ];
  const ff = spawn("ffmpeg", args, { stdio: ["pipe", "ignore", "inherit"] }),
    done = once(ff, "close");
  const chapter = [";FFMETADATA1", "title=Age of Titans · Cart Titan before and after"];
  let frames = 0;
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.addInitScript(() => {
      if (parent !== window) return;
      let callbacks = [],
        t = 100;
      window.requestAnimationFrame = (fn) => callbacks.push(fn);
      window.nextView = () => {
        const list = callbacks;
        callbacks = [];
        t += 1000 / 30;
        for (const fn of list) fn(t);
        if (!list.length) throw Error("Lost comparison clock");
        return document.querySelector("#play").textContent === "Play";
      };
    });
    await p.goto("http://127.0.0.1:4176/#titan=5&mode=walk&face=1");
    await p.waitForFunction(() => document.getElementById("loading").hidden, null, {
      polling: 100,
      timeout: 30000,
    });
    await p.waitForTimeout(670);
    async function write(bytes, count = 1) {
      assert.ok(bytes.length > 45000);
      while (count--) {
        if (!ff.stdin.write(bytes)) await once(ff.stdin, "drain");
        frames++;
      }
    }
    // Use the same controls as a player and stop on the viewer's own pause.
    for (const [id, name, match] of [
      ["walk", "The head, hands and cargo", /Drag to rotate/],
      ["demonstrate", "Q · Cut harness", /30 food/],
      ["late", "E · Timed dodge", /Same dodge timing/],
    ]) {
      const start = frames;
      if (start) await p.evaluate((id) => document.getElementById(id).click(), id);
      for (let j = 0; j < 401; j++) {
        const paused = await p.evaluate(() => window.nextView());
        const bytes = await p.screenshot({ type: "jpeg", quality: 94, timeout: 15000 });
        if ((start === 0 && j === 99) || (start && paused)) {
          await write(bytes, start ? 60 : 12);
          fs.writeFileSync(path.join(root, id + ".jpg"), bytes);
          break;
        }
        await write(bytes);
      }
      const msg = await p.textContent("#help");
      assert.match(msg, match);
      console.log(id, start, frames, msg);
      chapter.push("[CHAPTER]", "TIMEBASE=1/30", "START=" + start, "END=" + frames, "title=" + name);
    }
    assert.deepEqual(errors, []);
  } finally {
    ff.stdin.end();
    await browser.close();
    assert.equal((await done)[0], 0);
  }
  fs.writeFileSync(meta, chapter.join("\n") + "\n");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-i",
    picture,
    "-i",
    meta,
    "-map",
    "0:v:0",
    "-map_metadata",
    "1",
    "-map_chapters",
    "1",
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    path.join(root, "cart-comparison.mp4"),
  ]);
  console.log(frames, "frames", frames / fps, "seconds");
})();
