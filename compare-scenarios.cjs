// Exercise every automatic presentation with the real game frames and HUD.
// Step the outer animation clock only. No writes to either game's state.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 968, height: 602 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.addInitScript(() => {
      if (parent !== window) return;
      let callbacks = [],
        t = 20;
      window.requestAnimationFrame = (fn) => callbacks.push(fn);
      window.pulse = () => {
        const list = callbacks;
        callbacks = [];
        t += 68;
        for (const fn of list) fn(t);
        if (!list.length) throw Error("No paired clock");
      };
    });
    await p.goto("http://127.0.0.1:4176/#titan=5&mode=fight&watch=1");
    await p.waitForFunction(() => document.getElementById("loading").hidden, null, {
      polling: 100,
      timeout: 30000,
    });
    const cases = [5, 1, 4, 6, 0, 2, 3, 7].flatMap((i) => [
      [i, 0, "1"],
      [i, 0, "dodge"],
    ]);
    for (let j = 1; j < 6; j++) cases.push([7, j, "1"]);
    const failed = [];
    for (const [i, spell, kind] of cases) {
      const result = await p.evaluate(
        async ([i, spell, kind]) => {
          location.hash = "titan=" + i + "&mode=fight&spell=" + spell + "&watch=" + kind;
          await new Promise((res) => setTimeout(res, 90));
          const el = (s) => document.querySelector(s);
          const foot = el("#help");
          const dodge = kind === "dodge",
            words = dodge ? "Same dodge timing" : i === 5 ? "30 food" : "Both squads used Q";
          let seen = [false, false];
          for (let j = 0; j < 290; j++) {
            window.pulse();
            document.querySelectorAll("iframe").forEach((frame, n) => {
              const item = frame.contentDocument.querySelector(
                dodge ? "#duel [data-id=evade]" : "#tactic",
              );
              if (item && (dodge ? /evading|dodged|riposte/i : /exposed/i).test(item.textContent))
                seen[n] = true;
            });
            if (el("#play").textContent === "Play") break;
            if (j % 12 === 11) await new Promise((res) => setTimeout(res, 0));
          }
          return {
            ok:
              seen.every(Boolean) &&
              Number(el("#form").value) === i &&
              foot.textContent.includes(words) &&
              el("#play").textContent === "Play",
            cue: foot.textContent,
            seen,
            delta: Array.from(document.querySelectorAll("article em"), (n) => n.textContent),
          };
        },
        [i, spell, kind],
      );
      const tag = [i, spell, kind].join("/");
      console.log(tag, result.ok ? "PASS" : "FAIL", result.delta.join(" | "));
      if (!result.ok) failed.push([tag, result]);
    }
    assert.deepEqual(failed, []);
    assert.deepEqual(errors, []);
    console.log("21 paired demonstrations, 8 Titans, 6 constructs and mirrored dodges passed.");
  } finally {
    await b.close();
  }
})();
