const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.setDefaultTimeout(18000);
    page.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.error(m.text());
        errors.push(m.text());
      }
    });
    const shot = async (name) => {
      await page.waitForTimeout(275);
      await page.screenshot({ path: "/private/tmp/" + name + ".jpg", quality: 92 });
    };
    await page.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await page.click('[data-map="0"]');
    await page.click('[data-id="0"]');
    await shot("townWide");
    await page.keyboard.press("b");
    for (const width of [
      1600, 1440, 1401, 1366, 1280, 1080, 991, 925, 840, 768, 701, 600, 430, 390, 360, 320,
    ]) {
      await page.setViewportSize({ width, height: Math.max(740, Math.round(width * 0.625)) });
      await page.waitForTimeout(108);
      let report = await page.evaluate(() => {
        const box = (q) => document.querySelector(q).getBoundingClientRect();
        const failures = [];
        for (let q of ["#items", "#map", "#resources", "#zoom", "nav"]) {
          let n = document.querySelector(q);
          if (n.scrollWidth - n.clientWidth > 2)
            failures.push(q + " overflow " + (n.scrollWidth - n.clientWidth));
        }
        const collide = (a, b) =>
          a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        for (let A of ["#items", "nav"])
          for (let B of ["#map", "#zoom"]) {
            if (collide(box(A), box(B))) failures.push(A + " overlaps " + B);
          }
        for (let button of document.querySelectorAll("#items [data-t]")) {
          let b = button.getBoundingClientRect();
          if (!button.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)))
            failures.push(button.dataset.t + " unreachable");
        }
        return failures;
      });
      if (report.length) errors.push({ width, report });
      if ([1440, 1280, 925, 390, 320].includes(width)) await shot("toolbar" + width);
    }
    assert.deepEqual(errors, []);
    console.log(
      "Build commands fit beside the minimap and camera controls at 16 widths from 320 to 1600.",
    );
  } finally {
    await browser.close();
  }
})();
