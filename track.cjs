// Capture the existing Web Audio graph on the same frame clock as WebGL.
// Install only on the recorder's disposable page, never in the browser game.
function audioClock(frames) {
  const rate = 48000,
    spf = 1600;
  // Discard the setup click and let impacts decay into the next shot.
  const pre = 0.622,
    tail = 0.6;
  window.frameTime = 0;
  let graph;
  window.AudioContext = class {
    constructor() {
      graph = new OfflineAudioContext(2, (pre + tail) * rate + frames * spf, rate);
      return new Proxy(graph, {
        get(target, key) {
          if (key === "currentTime") return window.frameTime;
          if (key === "state") return "running";
          const prop = Reflect.get(target, key, target);
          return typeof prop === "function" ? prop.bind(target) : prop;
        },
      });
    }
  };
  window.soundStart = () => {
    window.frameTime = pre;
  };
  window.getMusic = async () => {
    const buffer = await graph.startRendering();
    const offset = Math.round(pre * rate);
    const left = buffer.getChannelData(0),
      right = buffer.getChannelData(1);
    const samples = frames * spf,
      extra = Math.round(tail * rate);
    const pcm = new Float32Array((samples + extra) * 2);
    for (let n = 0; n < samples + extra; n++) {
      const fade = Math.min(1, n / (rate * 0.014)) * Math.max(0, 1 - Math.max(0, n - samples) / extra);
      pcm[2 * n] = left[n + offset] * fade;
      pcm[2 * n + 1] = right[n + offset] * fade;
    }
    const packed = new Uint8Array(pcm.buffer);
    const parts = [];
    for (let n = 0; n < packed.length; n += 8192)
      parts.push(String.fromCharCode(...packed.subarray(n, n + 8192)));
    return btoa(parts.join(""));
  };
}

function add(mix, encoded, start) {
  const raw = Buffer.from(encoded, "base64");
  const pcm = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  let peak = 0;
  for (let i = 0; i < pcm.length && i + start < mix.length; i++) {
    mix[i + start] += pcm[i];
    peak = Math.max(peak, Math.abs(pcm[i]));
  }
  if (!(peak > 0.007)) throw Error("Missing Web Audio in a captured scene");
}

function mux(dir, mix, chapters) {
  const fs = require("node:fs");
  const { execFileSync } = require("node:child_process");
  let max = 0;
  const fade = 2 * 48000 * 1.186;
  for (let i = 0; i < mix.length; i++) {
    mix[i] *= Math.min(1, (mix.length - i) / fade);
    max = Math.max(max, Math.abs(mix[i]));
  }
  const gain = Math.min(4, 0.874 / max);
  for (let i = 0; i < mix.length; i++) mix[i] *= gain;
  const metadata = dir + "/chapters.ffmeta";
  fs.writeFileSync(metadata, chapters);
  const soundtrack = dir + "/mix.f32le";
  fs.writeFileSync(soundtrack, Buffer.from(mix.buffer));
  execFileSync("ffmpeg", [
    "-y",
    "-v",
    "error",
    "-i",
    dir + "/picture.mp4",
    "-f",
    "f32le",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-i",
    soundtrack,
    "-f",
    "ffmetadata",
    "-i",
    metadata,
    "-map_metadata",
    "2",
    "-map_chapters",
    "2",
    "-map",
    "0:v",
    "-map",
    "1:a",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    "-shortest",
    dir + "/motion.mp4",
  ]);
}
module.exports = { audioClock, add, mux };
