// Offline playback test in isolated Chrome tabs. No real player profiles or saves.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");
const path = require("node:path");
const start = pathToFileURL(path.resolve(__dirname, "../teaser.html")).href;
const root = path.resolve(process.env.LAST_WALL_MEDIA || "/private/tmp/tlw-cut", "screening");
fs.mkdirSync(root, { recursive: true });
async function test(b, phone) {
  const width = phone ? 390 : 1366,
    height = phone ? 844 : 846;
  const page = await b.newPage({
    viewport: { width, height },
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("request", (req) => {
    if (!/^(file:|blob:|data:)/.test(req.url())) errors.push("External request");
  });
  const prefix = phone ? "mobile" : "desktop";
  const shot = (name) =>
    page.screenshot({ path: path.join(root, prefix + "-" + name + ".jpg"), quality: 87 });
  const info = async (v) => {
    v = Number(v);
    await page.waitForFunction((v) => {
      const m = document.querySelector("video");
      return (
        m.readyState >= 1 &&
        m.videoWidth === (v === 1 ? 1080 : 1920) &&
        m.duration === [41.5, 30, 18.5][v]
      );
    }, v);
    const status = await page.evaluate(() => {
      const m = document.querySelector("video");
      const captions = m.textTracks[0];
      const mode = captions.mode;
      captions.mode = "hidden";
      const n = captions.cues.length;
      const times = Array.from(captions.cues, (c) => [c.startTime, c.endTime]);
      captions.mode = mode;
      return {
        href: document.querySelector(".launch").getAttribute("href"),
        width: m.videoWidth,
        height: m.videoHeight,
        duration: m.duration,
        src: m.getAttribute("src"),
        active: document.querySelector("button[aria-pressed=true]").dataset.file,
        overflow: Math.max(
          document.documentElement.scrollWidth - innerWidth,
          document.documentElement.scrollHeight - innerHeight,
        ),
        n,
        valid: times.every(([a, b], j) => b > a && b <= m.duration && (!j || times[j - 1][1] <= a)),
        status: document.querySelector("[role=status]").hidden,
      };
    });
    console.log(prefix, status);
    assert.equal(status.active, ["teaser", "teaser-vertical", "swarm"][v]);
    assert.equal(status.href, v === 2 ? "index.html#swarm" : "index.html");
    assert.equal(status.src, "media/" + status.active + ".mp4");
    assert.equal(status.overflow, 0);
    assert.ok(status.status && status.valid && status.n >= 12);
    assert.deepEqual(errors, []);
  };
  const playing = () =>
    page.waitForFunction(() => {
      const m = document.querySelector("video");
      return (
        !m.paused &&
        m.currentTime > 0.35 &&
        m.controls &&
        m.getVideoPlaybackQuality().totalVideoFrames > 1
      );
    });
  await page.goto(start);
  assert.match(await page.title(), /^Age of Titans/);
  await info(phone);
  await shot("poster");
  await page.getByRole("button", { name: "Watch teaser" }).click();
  await playing();
  await shot("playing");
  await page.getByRole("button", { name: phone ? /Widescreen/ : /Vertical/ }).click();
  await info(!phone);
  await playing();
  await page.evaluate(() => {
    const m = document.querySelector("video");
    m.currentTime = m.duration - 0.503;
  });
  await page.waitForSelector(".start:visible");
  await page.getByRole("button", { name: "Replay teaser" }).click();
  await playing();
  await page.getByRole("button", { name: /Swarm/ }).click();
  await info(2);
  await playing();
  await page.evaluate(() => document.querySelector("video").pause());
  await page.getByRole("button", { name: phone ? /Vertical/ : /Widescreen/ }).click();
  await info(phone);
  if (!phone) {
    await page.getByRole("button", { name: "Watch teaser" }).focus();
    await page.keyboard.press("Enter");
    await playing();
  }
  await page.getByRole("link", { name: "Play the game" }).click();
  await page.waitForSelector('[data-map="0"]:visible', { timeout: 17000 });
  assert.equal(page.url(), new URL("index.html", start).href);
  assert.equal(await page.locator("[data-map]").count(), 3);
  console.log(prefix, "map selector ready, console errors", errors.length);
  assert.deepEqual(errors, []);
  await page.goto(start + "#swarm");
  await info(2);
  await shot("gate");
  for (const [w, h] of phone
    ? [
        [320, 568],
        [568, 320],
        [390, 844],
      ]
    : [
        [800, 550],
        [1366, 846],
      ]) {
    await page.setViewportSize({ width: w, height: h });
    await info(2);
  }
  await page.getByRole("link", { name: "Fight the swarm" }).click();
  await page.waitForSelector("dialog.packView[open] canvas", { timeout: 17000 });
  assert.equal(page.url(), new URL("index.html#swarm", start).href);
  assert.deepEqual(errors, []);
  await page.close();
}
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    await test(b, false);
    await test(b, true);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
