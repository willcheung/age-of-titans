// Capture actual WebGL frames of campaign encounters in a disposable profile.
// No recorder, alternate renderer or test API runs in the shipped game.
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const track = require("./track.cjs");
const fps = 30;
const proof = process.argv.includes("--proof");
const stills = proof || !process.argv.includes("--no-stills");
const root = process.env.REEL_PATH || "/private/tmp/last-wall-motion";
const selected = process.argv.slice(2).filter((s) => !s.startsWith("--"));
const counters = [
  { name: "flank", form: 0, until: -9.36, turn: 1 },
  { name: "feint", form: 1, until: -1.12 },
  { name: "silence", form: 2, until: 2.86 },
  { name: "plates", form: 3, until: 3.37 },
  { name: "trip", form: 4, until: -1.36 },
  { name: "harness", form: 5, until: -2.8 },
  { name: "intercept", form: 6, until: -2.71 },
  { name: "sever", form: 7, until: -17.44, turn: 3, spell: 3 },
].map((s) => ({ ...s, length: 2.7, counter: true }));
const shots = (
  process.argv.includes("--counters")
    ? counters
    : [
        { name: "approach", form: 0, until: 8.72, close: true, length: 2.5 },
        { name: "sortie", length: 2.75 },
        { name: "advance", form: 3, until: 1.83, length: 2.92 },
        { name: "double", form: 1, until: -2.35, length: 2.91 },
        { name: "reversal", form: 1, until: 3.34, length: 3.6, close: true, evade: true },
        { name: "call", form: 2, until: 0.941, length: 2.4, close: true },
        { name: "climb", form: 2, until: -1.28, length: 5.23 },
        { name: "bounds", form: 4, until: 3.6, length: 2.7, close: true },
        { name: "jaw", form: 4, until: 0.29, length: 4.38 },
        { name: "cart", form: 5, until: 3.35, length: 2.75, close: true },
        counters.find((shot) => shot.name === "harness"),
        { name: "windup", form: 6, until: -1.171, length: 2.067, close: true },
        { name: "pitch", form: 6, until: -3.18, length: 3.61 },
        { name: "steam", form: 0, until: -9.85, turn: 1, length: 3.54 },
        { name: "form", form: 7, until: 2.761, close: true, spell: 0, length: 2.74 },
        { name: "spires", form: 7, until: -2.89, spell: 0, length: 2.86 },
        { name: "cage", form: 7, until: -8.72, turn: 1, spell: 1, length: 2.46 },
        { name: "shield", form: 7, until: -13.5, turn: 2, spell: 2, length: 2.25 },
        { name: "roots", form: 7, until: -13.31, turn: 2, spell: 5, length: 2.62 },
        { name: "bridge", form: 7, until: -9.13, turn: 1, spell: 4, length: 8.27 },
        counters.at(-1),
        { name: "forging", form: 7, until: -17.64, turn: 3, spell: 3, length: 5.72, health: 29.6 },
      ]
).filter((shot) => !selected.length || selected.includes(shot.name));
// Mark the actual frame of every cut so a viewer can jump to any Titan.
function chapters() {
  const names = {
    approach: "Colossal Titan · Approach",
    reversal: "Attack Titan · Perfect evade and return pass",
    call: "Female Titan · Call",
    bounds: "Jaw Titan · Pursuit",
    windup: "Beast Titan · Windup",
    form: "War Hammer · Mask",
    sortie: "Scouts above the north wall",
    advance: "Armored Titan · Charge",
    double: "Attack Titan · Double strike",
    climb: "Female Titan · Wall climb",
    jaw: "Jaw Titan · Vault",
    cart: "Cart Titan · Supply run",
    pitch: "Beast Titan · Boulder throw",
    steam: "Colossal Titan · Steam",
    spires: "War Hammer · Spire field",
    cage: "War Hammer · Crystal snare",
    shield: "War Hammer · Bulwark",
    roots: "War Hammer · Root crown",
    bridge: "War Hammer · Crystal bridge",
    sever: "War Hammer · Sever tether",
    forging: "War Hammer · Forge crash",
    flank: "Colossal · Flank",
    feint: "Attack · Feint",
    silence: "Female · Silence",
    plates: "Armored · Crack plates",
    trip: "Jaw · Trip",
    harness: "Cart · Cut harness",
    intercept: "Beast · Intercept",
  };
  const lines = [";FFMETADATA1", "title=Age of Titans"];
  let end = 0;
  for (const shot of shots) {
    const start = end;
    end += Math.round(shot.length * fps);
    assert.ok(names[shot.name]);
    lines.push(
      "[CHAPTER]",
      "TIMEBASE=1/" + fps,
      "START=" + start,
      "END=" + end,
      "title=" + names[shot.name],
    );
  }
  return lines.join("\n") + "\n";
}
async function record() {
  assert.ok(shots.length);
  fs.mkdirSync(root, { recursive: true });
  const { fresh, startWave, command, tick } = await import("../src/sim.mjs");
  const { boss } = await import("../src/frontier.mjs");
  const { planConstruct } = await import("../src/hardening.mjs");
  const { direct } = await import("../src/village.mjs");
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  let frames = 0,
    movie,
    done;
  const errors = [];
  const mix = new Float32Array(
    shots.reduce((sum, shot) => sum + Math.round(shot.length * fps), 0) * 3200,
  );
  if (!proof) {
    movie = spawn(
      "ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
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
        "-an",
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
        "4",
        "-preset",
        "medium",
        "-crf",
        "20",
        "-maxrate",
        "9M",
        "-bufsize",
        "15M",
        "-movflags",
        "+faststart",
        root + "/picture.mp4",
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    done = once(movie, "close");
  }
  try {
    for (const { name, form, until, turn = 0, spell, length, health, counter, close, evade } of shots) {
      // Keep enough scratch space for the audio mix and the final mux.
      if (!proof) {
        const space = fs.statfsSync(root);
        assert.ok(space.bavail * space.bsize > 168 * 1024 ** 2, "Low space in " + root);
      }
      const state = fresh();
      state.time = 53;
      const pack = state.pures;
      state.pures = [];
      if (form == null) {
        for (const [i, k] of ["-3,-1", "-2,1", "2,-1", "2,2", "-3,-1", "-2,1"].entries())
          direct(state, [i + 1], k);
        command(state, "move", 1, -55);
      } else {
        state.sequence = [form, ...state.sequence.filter((v) => v !== form)];
        startWave(state);
        state.until = until;
        state.strikes = turn;
        state.max = 540;
        state.hp = health || state.max;
        if (spell === 4) {
          state.pures = pack.slice(0, 3);
          for (const [j, t] of state.pures.entries())
            Object.assign(t, { x: 18 + 3 * j, z: -41 - j * 2 });
        }
        if (spell === 5) state.plots["3,-7"] = "Tower";
        if (spell != null) {
          planConstruct(state);
          assert.equal(state.tactic.plan.index, spell);
        }
        command(state, "boss");
        tick(state, 0);
        const pos = boss(state);
        Object.assign(state.squad, { x: pos.x, z: pos.z, air: 1 });
        tick(state, 0.001);
        if (evade) state.squad.counter = 0.56;
      }
      const start = frames * 3200;
      const page = await b.newPage({
        viewport: proof ? { width: 960, height: 540 } : { width: 1600, height: 900 },
      });
      const failed = (err) => {
        errors.push(String(err));
        console.error(String(err).slice(0, 320));
      };
      page.on("pageerror", failed);
      page.on("console", (m) => {
        if (m.type() === "error") failed(m.text());
      });
      await page.addInitScript((s) => {
        localStorage.setItem("last-wall-rts-0", JSON.stringify(s));
      }, state);
      if (!proof) await page.addInitScript(track.audioClock, Math.round(length * fps));
      await page.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
      await page.click('[data-map="0"]');
      if (form == null) await page.keyboard.press("c");
      else if (close) await page.keyboard.press("j");
      else await page.click("#battle");
      if (!proof) await page.click('[data-id="sound"]');
      await page.keyboard.press("h");
      await page.waitForTimeout(520);
      // Step the browser's own animation loop at 30 Hz. Time spent encoding
      // leaves the simulation and all pose, lighting and camera clocks intact.
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            const raf = window.requestAnimationFrame.bind(window);
            let handlers = [];
            const canvas = document.querySelector("#world");
            raf(() => {
              window.requestAnimationFrame = (fn) => handlers.push(fn);
              raf((now) => {
                let t = now;
                window.soundStart?.();
                window.grab = (count) => {
                  let last;
                  for (let k = 0; k < count; k++) {
                    const todo = handlers;
                    handlers = [];
                    t += 1000 / 30;
                    for (const callback of todo) callback(t);
                    if (window.getMusic) window.frameTime += 1 / 30;
                    last = todo.length;
                  }
                  if (!last) throw Error("Game stopped drawing");
                  return canvas.toDataURL("image/jpeg", 0.963).split(",")[1];
                };
                resolve();
              });
            });
          }),
      );
      await page.keyboard.press("Space");
      const total = Math.round(length * fps);
      const picks = counter
        ? [0, 29, 39, total - 1]
        : [0, Math.floor(total * 0.42), Math.floor(total * 0.73), total - 1];
      let pending = 0;
      for (let k = 0; k < total; k++) {
        pending++;
        if (proof && !picks.includes(k) && !((counter || evade) && k === 8)) continue;
        const data = Buffer.from(await page.evaluate((n) => window.grab(n), pending), "base64");
        pending = 0;
        assert.ok(data.length > 16000, "Unexpected blank frame in " + name);
        if (stills && picks.includes(k))
          fs.writeFileSync(root + "/" + name + picks.indexOf(k) + ".jpg", data);
        if (movie && !movie.stdin.write(data)) await once(movie.stdin, "drain");
        if (movie) frames++;
        if (counter && k === 8) await page.keyboard.press("q");
        if (evade && k === 8) await page.keyboard.press("e");
      }
      if (!proof) track.add(mix, await page.evaluate(() => window.getMusic()), start);
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("last-wall-rts-0")));
      assert.ok(
        Math.abs(saved.time - state.time - total / fps) < 0.32,
        "Simulation did not advance in " + name,
      );
      if (name === "bridge")
        assert.ok(
          saved.bridge && saved.pures.some((p) => p.crossing != null || p.z > -27),
          "Bridge must be in use",
        );
      if (name === "bridge") assert.ok(saved.breaches > 0, "The first Titan must reach the landing");
      if (counter)
        assert.ok(saved.tactic.exposed > 3 && saved.tactic.cooldown > 7, "Counter failed in " + name);
      if (evade)
        assert.ok(
          saved.squad.run?.slots.some((x) => x.returned),
          "Perfect evade and return failed",
        );
      if (name === "roots") assert.equal(saved.bramble.key, "3,-7");
      if (name === "cage") assert.ok(saved.tactic.snare > 0);
      if (name === "shield") assert.ok(saved.tactic.shield > 0);
      if (name === "forging") assert.equal(saved.wave, 1);
      console.log(name, total, "frames", saved.time.toFixed(2), "game seconds");
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await b.close();
    if (movie) {
      movie.stdin.end();
      const [status] = await done;
      assert.equal(status, 0);
      if (frames * 3200 === mix.length) {
        track.mux(root, mix, chapters());
        console.log(frames, "frames", frames / fps, "s", root + "/motion.mp4");
      }
    }
  }
}
if (process.argv.includes("--chapters")) process.stdout.write(chapters());
else
  record().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
