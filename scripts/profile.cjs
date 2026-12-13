// Measure the actual release build. Results depend on the local GPU and viewport.
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype,
        metrics = { calls: 0, tris: 0, byGeometry: {} };
      for (const method of [
        "drawElements",
        "drawElementsInstanced",
        "drawArrays",
        "drawArraysInstanced",
      ]) {
        const draw = gl[method];
        gl[method] = function (...args) {
          if (this.canvas.id === "world" || this.canvas.classList?.contains("profile-cast")) {
            metrics.calls++;
            const count = args[method.includes("Elements") ? 1 : 2];
            if (args[0] === 4) {
              const n = (count * (method.includes("Instanced") ? args.at(-1) : 1)) / 3;
              metrics.tris += n;
              metrics.byGeometry[count] = (metrics.byGeometry[count] || 0) + n;
            }
          }
          return draw.apply(this, args);
        };
      }
      window.sample = async (seconds) => {
        document.querySelector(".packView canvas")?.classList.add("profile-cast");
        const times = [],
          settled = performance.now() + 650,
          max = settled + seconds * 1000;
        let last;
        do {
          const t = await new Promise(requestAnimationFrame);
          if (last && t > settled && metrics.calls > 0) times.push({ dt: t - last, ...metrics });
          last = t;
          Object.assign(metrics, { tris: 0, calls: 0, byGeometry: {} });
        } while (last < max);
        const d = times.map((t) => t.dt).sort((a, b) => a - b);
        const q = (ratio) => d[Math.floor(d.length * ratio)];
        const mid = times[Math.floor(times.length / 2)];
        return {
          fps: ((d.length * 1000) / d.reduce((a, b) => a + b, 0)).toFixed(1),
          median: q(0.5).toFixed(1),
          p95: q(0.95).toFixed(1),
          calls: mid.calls,
          tris: Math.round(mid.tris),
          main: Object.entries(mid.byGeometry)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6),
        };
      };
    });
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    const { fresh, startWave, command } = await import("../src/sim.mjs");
    const { addPerson, direct } = await import("../src/village.mjs");
    const { land } = await import("../src/frontier.mjs");
    const s = fresh(0);
    Object.assign(s, {
      time: 907,
      era: 2,
      tier: 3,
      scouts: 16,
      workers: 24,
      wave: 7,
      max: 2730,
      hp: 2730,
      projects: { Handcarts: true, Irrigation: true, Logistics: true },
    });
    for (let j = 6; j < s.workers; j++) addPerson(s);
    for (const w of s.people)
      direct(s, [w.id], ["-3,-1", "-2,1", "2,-2", "2,-1", "2,2", "-3,2"][w.id % 6]);
    Object.assign(s.plots, {
      "-7,-6": "Outpost",
      "7,0": "Outpost",
      "6,6": "Outpost",
      "1,-2": "Barracks",
      "-1,2": "Barracks",
      "1,1": "Stable",
    });
    let n = 0;
    for (const [k, p] of land)
      if (
        !s.plots[k] &&
        (Math.max(Math.abs(p.x), Math.abs(p.z)) <= 3 ||
          (Math.abs(p.x) < 6 && p.z >= -9 && p.z <= 8 && p.exterior))
      ) {
        s.plots[k] = [
          "Homes",
          "Mill",
          "Farm",
          "Market",
          "Academy",
          "Homes",
          "Tower",
          "Homes",
          "Homes",
        ][n++ % 9];
      }
    startWave(s);
    s.until = -1;
    command(s, "boss");
    await p.click('[data-map="0"]');
    const renderer = await p.evaluate(() => {
      const gl = document.querySelector("#world").getContext("webgl2"),
        ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "not available";
    });
    console.log("Renderer", renderer);
    const sample = async (name) =>
      console.log(name, JSON.stringify(await p.evaluate(() => window.sample(2.8))));
    await sample("Start");
    await p.keyboard.press("m");
    await sample("Overview");
    await p.click("#title");
    await p.click(".openGuide");
    await p.click('[data-entry="6"]');
    await p.click('[data-drill="6"]');
    await sample("Beast");
    await p.keyboard.press("j");
    await sample("Beast close camera");
    await p.keyboard.press("j");
    await p.click('[data-id="drillExit"]');
    await p.click(".packLink");
    await p.waitForSelector(".packView canvas");
    await sample("Swarm lineup");
    await p.click("[data-pack=fight]");
    await p.click("[data-step=drillAction]");
    await p.waitForFunction(() => document.querySelector("#status").textContent.includes("Sealed"));
    await p.click("[data-step=drillAction]");
    await sample("Nine vs nine");
    await p.keyboard.press("c");
    await sample("Chase");
    await p.click('[data-id="drillExit"]');
    await p.click('[data-map="2"]');
    await sample("Amber");
    await p.reload();
    await p.evaluate((obj) => {
      localStorage["last-wall-rts-0"] = JSON.stringify(obj);
    }, s);
    await p.click('[data-map="0"]');
    await p.click('[data-id="1"]');
    console.log(Object.keys(s.plots).length, "lots", s.workers, "workers", s.scouts, "scouts");
    await sample("Metropolis");
    await p.screenshot({ path: "/private/tmp/dense.jpg", quality: 95 });
    await p.click("#battle");
    await sample("Siege");
    await p.keyboard.press("j");
    await sample("Siege close camera");
    if (errors.length) throw new Error(errors);
  } finally {
    await browser.close();
  }
})();
