// The sibling frames run the two real games. Mirror only visible game
// controls, with one frame clock and no access to an actual campaign.
const $ = (selector) => document.querySelector(selector);
const frames = Array.from(document.querySelectorAll("iframe"));
const names = ["Colossal", "Attack", "Female", "Armored", "Jaw", "Cart", "Beast", "War Hammer"];
const menu = $("#form"),
  spell = $("#spell"),
  stage = $("#stage");
const modes = ["stance", "walk", "attack", "fight"];
for (const [n, name] of names.entries()) menu.add(new Option(name + " Titan", n));
for (const [n, name] of [
  "Spire field",
  "Snare",
  "Bulwark",
  "Forge crash",
  "Bridge",
  "Root crown",
].entries())
  spell.add(new Option(name, n));
const args = new URLSearchParams(location.hash.slice(1));

let mode,
  paused = false,
  speed = 1,
  spinning = false,
  close = false;
let demo = null,
  repaint = true;
let stamp = 0,
  clock = 20000,
  ready = false,
  drag = null;
const details = [
  ["Fixed jaw and curled fingers", "Breathing jaw and opening hands"],
  ["Fixed grin during the strike", "Moving jaw, swept hair and pointed ears"],
  ["Fixed mouth during the call", "Parted fringe and a moving jaw"],
  ["Original plates and hair", "Layered armor, swept hair and plated shins"],
  ["Short talons and a flatter mask", "Individual claws, fangs and swept mane"],
  ["Short face and supply boxes", "Long jaw, black hair and six barrels"],
  ["Fixed mouth during the throw", "Moving jaw and a continuous throw"],
  ["Separate bands around the face", "Ribbed mask and striped throat"],
];
function describe() {
  const fight = mode === "fight";
  const copy = fight
    ? demo?.dodge
      ? demo.bonus
        ? ["Regular passes after dodging", "1.5× on each scout’s first return"]
        : ["Watch for the incoming swing", "Watch for the gold dodge window"]
      : demo && menu.value === "5"
        ? demo.triggered
          ? ["The entire rack disappears", "Q releases all six barrels"]
          : ["Watch the cargo boxes", "Watch the barrel rack"]
        : ["Scouts deal continuous damage", "Scouts deal damage on contact"]
    : details[menu.value];
  frames.forEach((f, j) => (f.parentElement.querySelector("small").textContent = copy[j]));
}
const divider = $("#divider");
let wiping = false,
  fraction = 50;
function divide(percent) {
  fraction = Math.min(100, Math.max(0, percent));
  stage.style.setProperty("--pos", fraction + "%");
  divider.setAttribute("aria-valuenow", String(Math.round(fraction)));
  divider.setAttribute(
    "aria-valuetext",
    Math.round(fraction) + "% Before, " + Math.round(100 - fraction) + "% After",
  );
}
function applyLayout() {
  const visible = mode !== "fight" && wiping;
  divider.hidden = !visible;
  stage.classList.toggle("wipe", visible);
  push($("#wipe"), visible);
  if (mode !== "fight")
    $("#help").textContent = visible
      ? "Slide the divider to reveal either model. Drag elsewhere to rotate. Space pauses both."
      : "Drag to rotate both models. Scroll to zoom. Press Space to pause.";
  repaint = true;
}
$("#wipe").onclick = () => {
  wiping = !wiping;
  if (wiping) divide(50);
  applyLayout();
  writeLink();
};
function slide(e) {
  const r = stage.getBoundingClientRect();
  divide(((e.clientX - r.left) * 100) / r.width);
}
divider.onpointerdown = (e) => {
  e.stopPropagation();
  divider.setPointerCapture(e.pointerId);
  slide(e);
};
divider.onpointermove = (e) => {
  if (divider.hasPointerCapture(e.pointerId)) slide(e);
};
divider.ondblclick = () => divide(50);
divider.onkeydown = (e) => {
  const value = {
    Home: 0,
    End: 100,
    ArrowRight: fraction + 5,
    ArrowLeft: fraction - 5,
    ArrowUp: fraction + 5,
    ArrowDown: fraction - 5,
  }[e.key];
  if (value == null) return;
  e.preventDefault();
  e.stopPropagation();
  divide(value);
};
function writeLink() {
  if (!ready || !mode) return;
  const url = new URLSearchParams({ titan: menu.value, mode });
  if (menu.value === "7" && (mode === "fight" || mode === "attack")) url.set("spell", spell.value);
  if (mode !== "fight" && close) url.set("face", "1");
  if (mode !== "fight" && wiping) url.set("slide", "1");
  if (demo) url.set("watch", demo.dodge ? "dodge" : "1");
  history.replaceState(null, "", "#" + url);
}
function each(fn) {
  for (const f of frames)
    fn(f.contentDocument, (sel) => f.contentDocument.querySelector(sel), f.contentWindow);
}
function click(selector) {
  each((doc, find) => find(selector)?.click());
}
function push(button, state) {
  button.setAttribute("aria-pressed", String(state));
}
function rate(x) {
  speed = x;
  for (const button of document.querySelectorAll("[data-rate]"))
    push(button, speed === +button.dataset.rate);
}
function pause(active) {
  if (!active && demo?.finished) takeControl();
  paused = active;
  $("#play").textContent = paused ? "Play" : "Pause";
}
function view(which) {
  if (mode === "fight") return;
  if (which === "spin") spinning = !spinning;
  else {
    if (which === "home") spinning = false;
    close = which === "closeup";
  }
  click('[data-view="' + which + '"]');
  push($("#spin"), spinning);
  push($("#full"), !close);
  push($("#closeup"), close);
  writeLink();
}
function setMode(next, changed = false, watch = false) {
  if (!ready) return;
  const fight = next === "fight";
  demo = watch && fight ? { triggered: false, dodge: watch === "dodge" } : null;
  if (demo) rate(1);
  push($("#demonstrate"), !!demo && !demo.dodge);
  push($("#late"), !!demo?.dodge);
  $("#late").textContent = demo?.dodge ? "Replay dodge" : "Watch dodge";
  $("#demonstrate").textContent = demo && !demo.dodge ? "Replay counter" : "Watch counter";
  const replacing = mode === "fight";
  const reset = !mode || changed || replacing;
  if (!modes.includes(next)) next = "stance";
  if (replacing) click('[data-id="drillExit"]');
  if (!mode || replacing) click(".openGuide");
  if (reset) click('[data-entry="' + menu.value + '"]');
  mode = next;
  $("#drill").hidden = !fight;
  $("#inspect").hidden = fight;
  spell.hidden = menu.value !== "7" || (!fight && mode !== "attack");
  stage.classList.toggle("fight", fight);
  $("#help").textContent = fight
    ? "One command goes to both squads. Space pauses both fights. Practice leaves campaigns untouched."
    : "Drag to rotate both models. Scroll to zoom. Press Space to pause.";
  applyLayout();
  if (demo)
    $("#help").textContent = demo.dodge
      ? "Fast approach · Both squads will dodge just before the incoming hit."
      : "Fast approach · Both squads will counter on the first opening.";
  for (const k of modes) push($("#" + k), mode === k);
  if (reset && !fight) view("home");
  if (menu.value === "7" && (fight || mode === "attack")) click('[data-forge="' + spell.value + '"]');
  if (fight) {
    click('[data-drill="' + menu.value + '"]');
    each((d, find, w) => {
      w.dispatchEvent(new w.KeyboardEvent("keydown", { code: "KeyH", key: "h" }));
      // Allow room behind the Cart for the barrels it sheds. Zoom both
      // games by exactly the same amount using the normal player control.
      if (demo && !demo.dodge && menu.value === "5") {
        const c = find("#world");
        const ratio = Math.max(0.83, c.clientWidth / c.clientHeight);
        const scale = Math.max(1, 1.62 / ratio);
        if (scale > 1)
          c.dispatchEvent(
            new w.WheelEvent("wheel", {
              deltaY: Math.log(scale) / 0.0012,
              clientX: c.clientWidth / 2,
              clientY: c.clientHeight / 2,
              cancelable: true,
            }),
          );
      }
    });
    pause(false);
  } else
    click(
      '[data-demo="' +
        next +
        '"]' +
        (next === "attack" && menu.value === "7" ? '[data-forge="' + spell.value + '"]' : ""),
    );
  frames.forEach((f) => {
    f.parentElement.querySelector("output").textContent = "";
    f.parentElement.querySelector("em").textContent = "";
  });
  // Both games open their own modal guide. Bring keyboard focus back to
  // the shared controls even when a modal has claimed it during a replay.
  if (frames.includes(document.activeElement)) $("#" + next).focus({ preventScroll: true });
  describe();
  writeLink();
  stamp = 0;
}
function takeControl() {
  if (!demo) return;
  demo = null;
  push($("#demonstrate"), false);
  push($("#late"), false);
  $("#late").textContent = "Watch dodge";
  $("#demonstrate").textContent = "Watch counter";
  $("#help").textContent =
    "One command goes to both squads. Space pauses both fights. Practice leaves campaigns untouched.";
  describe();
  writeLink();
}
function act(id, automatic = false) {
  if (mode !== "fight") return;
  if (!automatic) takeControl();
  const q = { counter: "#tactic", rush: "#launch", dodge: '[data-id="evade"]' }[id];
  each((d, find) => {
    if (!find("dialog[open]")) find(q)?.click();
  });
}
function syncFight() {
  const valid = { counter: false, dodge: false, rush: false };
  let done = 0;
  for (const frame of frames) {
    const d = frame.contentDocument,
      find = (sel) => d.querySelector(sel);
    const output = frame.parentElement.querySelector("output"),
      hint = frame.parentElement.querySelector("em");
    const ended = find("dialog[open] h2");
    if (ended) {
      done++;
      output.textContent = ended.textContent;
      hint.textContent =
        (find(".rating")?.textContent || "") + "  " + (find(".drilling p")?.textContent || "");
      hint.className = "";
      continue;
    }
    const open = find("#tactic.ready"),
      defend = find("#duel.warn");
    const ready = !!open || !!defend;
    const squad = find("#duel");
    const hp = find("#wave").lastChild?.textContent || "";
    const info =
      "Titan " +
      hp +
      (squad && !squad.hidden
        ? " · Scouts " +
          squad
            .querySelector("span")
            .textContent.split(" · ")
            .find((line) => line.includes("HP"))
        : "");
    if (info !== output.textContent) output.textContent = info;
    const text = defend
      ? find('#duel button[data-id="evade"]')?.textContent
      : open
        ? open.textContent
        : find("#notice").textContent || find("#objective").textContent;
    if (text !== hint.textContent) hint.textContent = text;
    hint.classList.toggle("cue", ready);
    valid.counter ||= !!open;
    valid.dodge ||= !!defend;
    valid.rush ||= find("#launch").textContent === "ODM rush";
  }
  for (const id in valid) $("#" + id).classList.toggle("ready", valid[id]);
  if (done === 2) pause(true);
  if (demo?.dodge) {
    const now = frames.map((f) =>
      parseFloat(f.contentDocument.querySelector("#wave").lastChild.textContent),
    );
    const after = frames[1].contentDocument;
    if (!demo.triggered) {
      if (
        after.querySelector("#duel.parry.warn") &&
        frames[0].contentDocument.querySelector("#duel.warn")
      ) {
        demo.hp = now;
        act("dodge", true);
        demo.triggered = true;
        demo.contact = clock;
        demo.credit = 0;
        $("#help").textContent = "Both squads used E · Watch the scouts swing back around.";
      } else if (done || clock - demo.started > 35000) takeControl();
      return;
    }
    if (!demo.bonus && after.querySelector("#duel [data-id=evade]")?.textContent.includes("Riposte")) {
      demo.bonus = true;
      describe();
    }
    if (demo.bonus && !done) {
      frames.forEach((f, j) => {
        const label = f.parentElement.querySelector("em");
        const delta = demo.hp[j] - now[j];
        label.textContent = delta + " Titan HP lost since E";
        label.classList.toggle("cue", j === 1);
      });
    }
    if (!demo.finished && (done || clock - demo.contact >= 4099.9)) {
      demo.finished = true;
      pause(true);
      repaint = true;
      $("#help").textContent = demo.bonus
        ? "Same dodge timing · The gold window gives each scout one stronger pass. HP totals include all damage."
        : "The bonus window closed. Replay the dodge to try again.";
    }
  } else if (demo && !demo.triggered) {
    // The cue belongs to each game. Issue one shared input only once
    // both editions show the opening. No writes to either simulation.
    if (frames.every((f) => f.contentDocument.querySelector("#tactic.ready"))) {
      act("counter", true);
      demo.triggered = true;
      demo.contact = clock;
      demo.credit = 0;
      describe();
      $("#help").textContent = "Both squads used Q · Playing the result at half speed.";
    } else if (done || clock - demo.started > 35000) {
      takeControl();
    }
  } else if (
    demo &&
    demo.triggered &&
    !demo.finished &&
    clock - demo.contact >= (menu.value === "5" ? 2200 : 1040)
  ) {
    demo.finished = true;
    pause(true);
    repaint = true;
    $("#help").textContent =
      menu.value === "5"
        ? "Both recovered 30 food. The six barrels have landed. Press Play to keep fighting."
        : "Both squads used Q. Step through the response or press Play to continue fighting.";
  }
}
function paint(delta) {
  if (demo && !demo.started) demo.started = clock;
  clock += delta;
  each((d, find, w) => w.pairedFrame(clock));
  if (mode === "fight") syncFight();
}
function loop(now) {
  let dt = stamp ? Math.min(60, (now - stamp) * speed) : 0;
  // Repeated automatic demonstrations issue the same input on the same
  // simulation frame, including when the GPU renders below 60 fps.
  if (demo && !demo.finished && stamp && !paused && !document.hidden) {
    const step = demo.triggered ? 1000 / 30 : 200;
    demo.credit = (demo.credit || 0) + Math.min(now - stamp, 90) * (demo.triggered ? 0.5 : 5);
    if (demo.credit >= step) {
      demo.credit = Math.min(step, demo.credit - step);
      dt = step;
    } else dt = 0;
  }
  stamp = now;
  if (!document.hidden && ((!paused && (!demo || dt > 0)) || repaint)) {
    repaint = false;
    paint(paused ? 0 : dt);
  }
  requestAnimationFrame(loop);
}
for (const type of [
  "pointermove",
  "wheel",
  "resize",
  "change",
  "keydown",
  "click",
  "hashchange",
  "visibilitychange",
])
  window.addEventListener(
    type,
    () => {
      repaint = true;
    },
    { capture: true, passive: true },
  );
function step() {
  if (!ready) return;
  pause(true);
  paint(1000 / 30);
}
for (const m of modes) $("#" + m).onclick = () => setMode(m);
$("#replay").onclick = () => setMode("fight");
$("#demonstrate").onclick = () => setMode("fight", false, true);
$("#late").onclick = () => setMode("fight", false, "dodge");
$("#play").onclick = () => pause(!paused);
$("#step").onclick = step;
for (const id of ["counter", "rush", "dodge"]) $("#" + id).onclick = () => act(id);
for (const b of document.querySelectorAll("[data-rate]"))
  b.onclick = () => {
    takeControl();
    rate(+b.dataset.rate);
    pause(false);
  };
$("#full").onclick = () => view("home");
$("#closeup").onclick = () => view("closeup");
$("#spin").onclick = () => view("spin");
menu.onchange = () => {
  menu.blur();
  setMode(mode, true);
};
spell.onchange = () => {
  spell.blur();
  setMode(mode);
};
stage.onpointerdown = (e) => {
  if (!ready || mode === "fight") return;
  stage.setPointerCapture(e.pointerId);
  stage.classList.add("dragging");
  drag = e.pointerId;
  spinning = false;
  push($("#spin"), false);
  each((d, find) => {
    const canvas = find(".viewer canvas");
    // Pointer capture is on the common parent so a drag may cross the divider.
    const original = canvas.setPointerCapture;
    canvas.setPointerCapture = () => {};
    try {
      canvas.onpointerdown(e);
    } finally {
      canvas.setPointerCapture = original;
    }
  });
};
stage.onpointermove = (e) => {
  if (drag === e.pointerId) each((d, find) => find(".viewer canvas")?.onpointermove(e));
};
stage.onpointerup =
  stage.onpointercancel =
  stage.onlostpointercapture =
    (e) => {
      if (drag === null) return;
      stage.classList.remove("dragging");
      each((d, find) => find(".viewer canvas")?.onpointerup(e));
      drag = null;
    };
stage.onwheel = (e) => {
  if (!ready) return;
  e.preventDefault();
  each((d, find, w) => {
    const c = find(mode === "fight" ? "#world" : ".viewer canvas");
    c?.dispatchEvent(
      new w.WheelEvent("wheel", {
        deltaY: e.deltaY,
        clientX: c.clientWidth / 2,
        clientY: c.clientHeight / 2,
        cancelable: true,
      }),
    );
  });
};
window.onkeydown = (e) => {
  if (!ready || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.matches("select")) return;
  if (e.code === "Space") {
    e.preventDefault();
    pause(!paused);
  }
  if (e.code === "KeyQ") act("counter");
  if (e.code === "KeyE") act("dodge");
  if (e.code === "KeyR") act("rush");
  if (e.code === "Period") step();
  if (e.code === "ArrowRight" || e.code === "ArrowLeft") {
    menu.value = (+menu.value + (e.code === "ArrowRight" ? 1 : 7)) % 8;
    setMode(mode, true);
  }
};
Promise.all(
  frames.map(
    (f, i) =>
      new Promise((resolve, reject) => {
        f.onload = () => {
          if (f.contentWindow.pairedFrame && f.contentDocument.querySelector(".openGuide")) resolve();
          else reject(Error("Game " + (i + 1) + " could not open"));
        };
        f.src = i ? "/after" : "/before";
      }),
  ),
)
  .then(() => {
    ready = true;
    rate(1);
    const init = (params) => {
      menu.value = /^[0-7]$/.test(params.get("titan")) ? params.get("titan") : "5";
      spell.value = /^[0-5]$/.test(params.get("spell")) ? params.get("spell") : "3";
      wiping = params.has("slide");
      divide(50);
      setMode(
        modes.includes(params.get("mode")) ? params.get("mode") : "walk",
        true,
        params.get("watch"),
      );
      if (params.has("face") || (!params.has("mode") && !params.has("titan"))) view("closeup");
      pause(false);
    };
    init(args);
    window.onhashchange = () => init(new URLSearchParams(location.hash.slice(1)));
    paint(0);
    $("#loading").hidden = true;
    requestAnimationFrame(loop);
  })
  .catch((e) => {
    $("#loading").textContent = e.message + " · Reload to retry";
    console.error(e);
  });
