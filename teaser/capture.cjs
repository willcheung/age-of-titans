// Render the local game to individual, reusable video takes. No server is
// required. Chromium receives the current source and fonts entirely in memory.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { chromium } = require("playwright");
const gateCut = process.argv.includes("--swarm");
const { list, save } = gateCut ? require("./swarm.cjs") : require("./slate.cjs");
const eye = require("./camera.cjs");
const { audioClock } = require("../scripts/track.cjs");
const tmp = process.env.LAST_WALL_MEDIA || "/private/tmp/tlw-cut";
const base = path.resolve(__dirname, "..");
process.chdir(base);
const args = process.argv.slice(2);
const proof = args.includes("--proof"),
  phone = args.includes("--phone");
const selected = args.filter((s) => !s.startsWith("--"));
const out = path.join(tmp, (gateCut ? "swarm" : phone ? "phone" : "wide") + (proof ? "-proof" : ""));
const fps = 30;
const read = (f) => fs.readFileSync(f, "utf8");
function nursery() {
  const main = read("src/main.js");
  const render = "renderWorld(r, scene, camera, prefs.lighting, false, lens ? sightDepth.value : 0);";
  assert.ok(main.includes(render) && main.includes("  distanceDetail();"));
  const src =
    main
      .replace(
        "  distanceDetail();",
        `
    if (window.take) window.toCamera({camera,center,s,enemy,E,H,scouts,packs,walls,scene,shake,V,sightDepth,cutsWall,boulder});
    distanceDetail();`,
      )
      .replace(
        render,
        "renderWorld(r, scene, camera, prefs.lighting, false, window.take?.focus ?? (lens ? sightDepth.value : 0));",
      ) +
    `
    // Disable the looping music only. Retain live footfalls, hits and chimes.
    score.score=function(){};
    window.inspectTake=()=>({s,speed});
    window.toCamera=${eye.toString()};
    window.gateLens=${require("./swarm.cjs").lens.toString()};
    window.setOpening=(type)=>{
      if(type==="tower"){
        center.set(-2,1,1); dist=innerHeight>innerWidth?42:58; tilt=.848; angle=.12;
        picked=[1,2,3,4]; builderIDs=picked.slice();
      } else if(type==="hunt"){
        center.set(0,2,-32); dist=49; tilt=.87;angle=.33;
      } else if(type==="trade"){
        center.set(0,5,-22); dist=44; tilt=.751; angle=.065;
      }
    };
    window.clockIn=(t)=>{last=t;};
    window.gameReady=Promise.all([loaded,skinReady]).then(()=>true);
  `;
  const js = require("esbuild").buildSync({
    stdin: { resolveDir: path.join(base, "src"), contents: src },
    bundle: true,
    loader: { ".png": "dataurl", ".jpg": "dataurl" },
    write: false,
    minify: true,
  }).outputFiles[0].text;
  let page = read("src/shell.html")
    .replace("/*CSS*/", () => read("src/style.css"))
    .replace("/*JS*/", () => js);
  for (const [family, w] of [
    ["cinzel", 700],
    ["barlow-condensed", 600],
  ])
    page = page.replace(
      family + ".woff2",
      "data:font/woff2;base64," +
        fs
          .readFileSync(
            "node_modules/@fontsource/" + family + "/files/" + family + "-latin-" + w + "-normal.woff2",
          )
          .toString("base64"),
    );
  return Buffer.from(page);
}
function init({ state }) {
  let seed = 918631;
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  localStorage.setItem("last-wall-rts-0", JSON.stringify(state));
}
function clock(clip) {
  return new Promise((resolve) => {
    const raf = window.requestAnimationFrame.bind(window);
    let pending = [];
    const game = document.querySelector("#world");
    const cvs = document.createElement("canvas");
    cvs.width = clip.w;
    cvs.height = clip.h;
    const ctx = cvs.getContext("2d", { alpha: false });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    raf(() => {
      window.requestAnimationFrame = (fn) => pending.push(fn);
      raf((t) => {
        window.clockIn(t);
        window.take = { clip, frame: -1 };
        window.soundStart?.();
        window.grab = (draw) => {
          const f = ++window.take.frame;
          const q = pending;
          pending = [];
          t += 1000 / 30;
          if (!q.length) throw Error("Game animation stopped");
          q.forEach((cb) => cb(t));
          if (window.getMusic) window.frameTime += 1 / 30;
          if (!draw) return;
          if (!clip.ui) {
            ctx.drawImage(game, 0, 0, clip.w, clip.h);
            return cvs.toDataURL("image/jpeg", 0.985).split(",")[1];
          }
        };
        resolve();
      });
    });
  });
}
function writer(filename) {
  const movie = spawn(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      "30",
      "-vcodec",
      "mjpeg",
      "-i",
      "pipe:0",
      "-an",
      "-vf",
      "scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv444p",
      "-colorspace",
      "bt709",
      "-color_trc",
      "bt709",
      "-color_primaries",
      "bt709",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      gateCut ? "17" : "15",
      "-threads",
      "4",
      filename,
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const done = once(movie, "close");
  return {
    frame: async (b) => {
      if (!movie.stdin.write(b)) await once(movie.stdin, "drain");
    },
    close: async () => {
      movie.stdin.end();
      assert.equal((await done)[0], 0);
    },
  };
}
// Draw only a visible pointer trail at actual input coordinates. The HUD,
// mouseover preview, cost, click response and map pins all belong to the game.
async function pointer(page, clip) {
  if (!clip.ui || clip.ui === "evade") return async () => {};
  const tower = clip.ui === "tower";
  const clicks =
    clip.ui === "hunt"
      ? [[28, "[data-step=drillAction]"]]
      : tower
        ? [
            [clip.phone ? 9 : 16, '[data-t="Tower"]'],
            [clip.phone ? 29 : 45, '#markers [data-plot="-1,1"]'],
          ]
        : [[44, '#items [data-gate="0"]']];
  await page.evaluate(() => {
    const el = document.createElement("div");
    el.style.cssText =
      "position:fixed;left:0;top:0;z-index:10000;pointer-events:none;filter:drop-shadow(0px 1px 2px #0009)";
    el.innerHTML =
      '<svg style="overflow:visible" width="32" height="40" viewBox="0 0 32 40"><circle fill="none" stroke="#ffd174" stroke-width="2.25"/><path d="M1 1 L3 31 L10 23 L17 37 L22 34 L15 21 L26 20 Z" stroke-linejoin="round" fill="#ffe7b7" stroke="#161812" stroke-width="2.3"/></svg>';
    document.body.append(el);
    window.pointerAt = ([x, y, w]) => {
      el.style.transform = "translate(" + x + "px," + y + "px)";
      el.querySelector("circle").setAttribute("r", w * 38);
      el.querySelector("circle").setAttribute("opacity", 1 - w);
    };
  });
  let x = clip.phone ? 336 : 830,
    y = clip.phone ? 1100 : tower ? 665 : 500,
    since = -100,
    from = [x, y],
    start = 0,
    end;
  return async (f) => {
    const next = clicks[0];
    if (next && f >= start) {
      if (!end) {
        const b = await page.locator(next[1]).first().boundingBox({ timeout: 1600 });
        assert.ok(b, "Missing " + next[1]);
        end = [b.x + b.width * 0.5, b.y + b.height * 0.5];
      }
      const u = Math.min(1, (f - start) / Math.max(1, next[0] - start - 4)),
        k = u * u * (3 - 2 * u);
      x = from[0] + (end[0] - from[0]) * k;
      y = from[1] + (end[1] - from[1]) * k - Math.sin(Math.PI * u) * 21;
      await page.mouse.move(x, y);
      if (f === next[0]) {
        await page.mouse.click(x, y);
        since = f;
        from = [x, y];
        start = f + 4;
        end = null;
        clicks.shift();
      }
    }
    await page.evaluate((a) => window.pointerAt(a), [x, y, Math.min(1, (f - since) / 13)]);
  };
}
async function run() {
  fs.mkdirSync(out, { recursive: true });
  const html = nursery();
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--disable-background-timer-throttling"],
  });
  try {
    const cuts = list(phone, selected).filter((c) => !selected.length || selected.includes(c.name));
    assert.ok(cuts.length);
    for (const c of cuts) {
      const state = save(c),
        file = path.join(out, c.name);
      if (
        args.includes("--resume") &&
        fs.existsSync(file + ".mp4") &&
        fs.existsSync(file + ".json") &&
        fs.existsSync(file + ".f32")
      )
        continue;
      const space = fs.statfsSync(out);
      assert.ok(space.bavail * space.bsize > 180e6, "Not enough space for another take");
      const scale = proof ? 0.5 : 1;
      const w = (phone ? 1080 : 1920) * scale,
        h = (phone ? 1920 : 1080) * scale;
      const clip = { ...c, w, h };
      const ratio = proof ? 1 : 1.5;
      const page = await browser.newPage({
        viewport: c.ui
          ? phone
            ? { width: 720, height: 1280 }
            : { width: 1280, height: 720 }
          : { width: w, height: h },
        deviceScaleFactor: ratio,
      });
      page.setDefaultTimeout(14000);
      const errors = [];
      page.on("pageerror", (e) => {
        errors.push(e.message);
        console.error(e.message.slice(0, 130));
      });
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 160));
      });
      await page.route("**/*", (r) =>
        r.request().isNavigationRequest()
          ? r.fulfill({ status: 200, contentType: "text/html", body: html })
          : r.fulfill({ status: 204 }),
      );
      await page.addInitScript(init, { state });
      if (!proof) await page.addInitScript(audioClock, c.n);
      await page.goto("http://take.localhost/");
      await page.evaluate(() => Promise.all([document.fonts.ready, window.gameReady]));
      await page.click('[data-map="0"]');
      if (!proof) await page.click('[data-id="sound"]');
      if (c.ui) {
        if (c.ui === "tower") await page.keyboard.press("b");
        else if (c.ui === "evade") await page.keyboard.press("j");
        else if (c.ui !== "hunt") await page.keyboard.press("f");
        await page.evaluate((type) => window.setOpening(type), c.ui);
      } else await page.keyboard.press("h");
      await page.waitForTimeout(285);
      await page.evaluate(clock, clip);
      const mouse = await pointer(page, c);
      await page.keyboard.press("Space");
      const takes = new Set([0, ...[0.24, 0.493, 0.73, 0.99].map((u) => Math.floor(u * c.n))]);
      const marks = {};
      const writerStream = proof ? null : writer(file + ".mp4");
      try {
        for (let f = 0; f < c.n; f++) {
          const want = !proof || takes.has(f);
          await mouse(f);
          const encoded = await page.evaluate((draw) => window.grab(draw), want);
          if (c.key && f === 8) await page.keyboard.press(c.key);
          if (c.name === "escape" && f === 6) await page.keyboard.press("e");
          if ((c.name === "shutter" && f === 38) || (c.name === "doors" && f === (phone ? 5 : 0)))
            await page.evaluate(() => document.querySelector('#markers [data-gate="0"]').click());
          if (!want) continue;
          const data = c.ui
            ? await page.screenshot({ type: "jpeg", quality: 98, timeout: 3000 })
            : Buffer.from(encoded, "base64");
          assert.ok(data.length > 7000, "Empty shot " + c.name);
          if (takes.has(f)) {
            if (proof) fs.writeFileSync(file + "-" + Object.keys(marks).length + ".jpg", data);
            marks[f] = await page.evaluate(() => window.take.pose || {});
          }
          if (writerStream) await writerStream.frame(data);
        }
      } finally {
        if (writerStream) await writerStream.close();
      }
      if (!proof)
        fs.writeFileSync(
          file + ".f32",
          Buffer.from(await page.evaluate(() => window.getMusic()), "base64"),
        );
      const { s, speed } = await page.evaluate(() => window.inspectTake());
      const status = {
        speed,
        t: s.time,
        wall: s.wall,
        breach: s.breaches,
        gate: s.gates[0],
        tower: s.plots["-1,1"],
        job: s.tasks[0]?.type,
        rider: s.rider?.z,
        bridge: !!s.bridge,
        cut: s.tactic?.exposed,
        returned: s.squad.run?.slots?.some((x) => x.returned),
        hero: s.hp,
      };
      fs.writeFileSync(file + ".json", JSON.stringify({ clip, status, marks }, null, 2));
      console.log(c.name, c.n, JSON.stringify(status));
      assert.ok(
        Math.abs(s.time - state.time - c.n / fps) < 0.004,
        "Game did not advance at the expected rate",
      );
      if (c.swarm) {
        assert.ok(s.drill.swarm);
        if (c.name === "shutter" || c.name === "approach")
          assert.ok(!status.gate && !status.breach);
        if (c.name === "call") assert.ok(s.squad.mode === "focus", "Hunt order missed");
        if (c.name === "pass") assert.ok(s.kills > state.kills);
        if (c.name === "escape") assert.ok(s.squad.evadedAt >= state.time);
      }
      if (c.name === "order") assert.equal(status.job, "Tower");
      if (c.name === "build") assert.equal(status.tower, "Tower");
      if (c.name === "trade" || c.name === "doors") assert.ok(status.gate);
      if (c.name === "rush") assert.ok(status.breach);
      if (c.name === "cut") assert.ok(status.cut > 4);
      if (c.name === "span")
        assert.ok(status.bridge && status.breach > 0 && s.pures.some((p) => p.crossing != null));
      if (c.name === "duel") assert.ok(s.squad.riposte);
      if (c.name === "return") assert.ok(status.returned && s.hp < state.hp);
      if (["kick", "charge", "hit"].includes(c.name)) assert.ok(status.wall < 100);
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
