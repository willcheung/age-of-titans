const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1240, height: 820 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.addInitScript(() => {
      window.traces = [];
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (target, ...rest) {
        if (target === this.context.destination && !this.tap) {
          this.tap = this.context.createAnalyser();
          this.tap.fftSize = 2048;
          window.traces.push(this.tap);
          connect.call(this, this.tap);
        }
        return connect.call(this, target, ...rest);
      };
      window.level = () => {
        const a = window.traces[0];
        if (!a) return 0;
        const data = new Float32Array(a.fftSize);
        a.getFloatTimeDomainData(data);
        return Math.max(...data.map(Math.abs));
      };
    });
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await p.click('[data-map="0"]');
    const toggle = () => p.click('[data-id="sound"]');
    const playing = () => p.waitForFunction(() => window.level() > 0.001);
    const silent = () => p.waitForFunction(() => window.level() < 0.00003);
    assert.equal(await p.evaluate(() => traces.length), 0);
    await toggle();
    await playing();
    await p.keyboard.press("Space");
    await silent();
    await p.keyboard.press("Space");
    await playing();
    await p.keyboard.press("i");
    await p.waitForSelector("dialog.folio");
    await silent();
    await p.keyboard.press("Escape");
    await playing();
    await toggle();
    await silent();
    await toggle();
    await playing();
    assert.equal(await p.evaluate(() => traces.length), 1);
    await p.click("#title");
    await silent();
    await p.click(".openGuide");
    await p.click('[data-entry="7"]');
    await p.click('[data-drill="7"]');
    await playing();
    await p.click('[data-id="3"]');
    await p.waitForSelector("#tactic.ready");
    await p.keyboard.press("q");
    await p.waitForSelector("#tactic.exposed");
    await playing();
    await toggle();
    await silent();
    assert.deepEqual(errors, []);
    console.log(
      "Local synthesis active during play, silent by default, on pause, in both menus and when muted. One audio context across drills.",
    );
  } finally {
    await b.close();
  }
})();
