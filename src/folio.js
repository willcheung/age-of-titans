import * as T from "three";
import { swarmView } from "./swarm-view.js";
import { strains, castMember } from "./swarm.mjs";
import { strideLength } from "./stride.mjs";
import { renderWorld } from "./atmosphere.js";
import { mountedScout } from "./rider.js";
import { weatherTime } from "./weather.js";
import { building, remove, group, V } from "./world.js";
import { titan, scout, artisan, pureTitan } from "./actors.js";
import { giants, at } from "./frontier.mjs";
import { constructs, fieldNotes, names, formFor, strength } from "./campaign.mjs";
import { builds, plans, eras, cost, dwellings, rates } from "./sim.mjs";
import faces from "../assets/portraits.jpg";

const roster = ["Worker", "Recruit", "Rider", "Pure"];
const city = ["Keep", ...builds];
const roles = {
  Keep: [
    "Command",
    "Select the keep and right-click a resource. New villagers march to that site after training.",
    "Takes all four resources. A safe place to drop off a load when an outpost falls.",
  ],
  Stable: [
    "Mounted unit",
    "A stable trains one mounted scout for your expedition. The horse stays with its rider even if the building is lost.",
    "Select the stable or open Train to recruit the rider. Production pauses when no stable is standing.",
  ],
  Rider: [
    "Mounted scout",
    "Press 2 to select, then click ground to ride. Shift adds waypoints. Patrol repeats the route. Escort boosts nearby scouts by 20%.",
    "X drops a decoy that draws Pure Titans within 22 m for 10 seconds. Ride away after placing it. Recall to heal at the keep.",
  ],
  Worker: [
    "Economy",
    "Collect food, mine gold, fell trees, study at academies or build. Resources enter your stockpile when a worker returns.",
    "Press V to choose a crew by chore. Click a villager on the map to select just that person. Right-click ground or a resource to give orders. Period selects an idle villager.",
  ],
  Recruit: [
    "Scout regiment",
    "Grapple over walls and protect workers. Split four or more scouts with Z. Press 1 for A, Z for B or Shift + Z to regroup.",
    "Click a skull to hunt. C follows the squad. E evades and Q counters a special ability. G guards headquarters.",
  ],
  Pure: [
    "Roaming threat",
    "Follows people to open gates, chases workers and swipes at scouts. Eats residents and ruins buildings inside the city.",
    "Seal your gates. Only special Titans can harm the rampart. Clear packs before sending villagers outside.",
  ],
  Homes: [
    "Housing",
    "Provides space for more people. Housing develops into apartments and high-rises when you advance.",
    "Markets and academies work better next to homes. Each shared edge counts.",
  ],
  Farm: [
    "Food",
    "Villagers can gather here indefinitely. Fields also supply a small daily harvest.",
    "Group farms together for +4 food per adjoining farm each day. Build an outpost near distant fields.",
  ],
  Mill: [
    "Wood",
    "Produces wood, employs loggers and shortens hauling routes from nearby groves.",
    "Build beside trees for +5 wood per neighboring grove each day. Multiple groves stack.",
  ],
  Market: [
    "Gold",
    "Trade 40 surplus goods for another resource with Y. Miners can deposit gold here.",
    "Each neighboring home adds 6 gold per day. An open gate improves prices and risks a breach.",
  ],
  Wall: [
    "Defense",
    "Blocks the path of roaming Titans. A single worker can build an entire straight line.",
    "Drag from end to end. Leave room for your own supply routes. The main rampart has its own repair command.",
  ],
  Tower: [
    "Defense",
    "Automatically protects the nearby frontier and damages special Titans within range after they reach the wall.",
    "Cover a crossroads or a valuable deposit. Armored plates reduce tower damage until scouts break them.",
  ],
  Barracks: [
    "Training",
    "Trains reinforcements for the selected squad. More barracks increase recruitment capacity and speed.",
    "Replace casualties between battles. Build homes if the whole population is at capacity.",
  ],
  Academy: [
    "Research",
    "Generates knowledge. Improve scout gear and defenses, unlock handcarts and irrigation, train faster builders and advance the city.",
    "Place beside homes for +2 knowledge per neighbor per day. An active academy is required for all research.",
  ],
  Outpost: [
    "Expansion",
    "A frontier drop-off point for every resource. Boosts nearby production and secures one of four compass directions.",
    "Build beyond the wall. Three working outposts unlock the final siege. Hold three different sides for beacon victory.",
  ],
};
const labels = { Rider: "Mounted scout", Recruit: "ODM Scout", Worker: "Villager", Pure: "Pure Titan" };
const tag = (k, v) => "<div><small>" + k + "</small><b>" + v + "</b></div>";
const paragraph = (title, text) =>
  '<div class="sentence"><small>' + title + "</small><p>" + text + "</p></div>";
function record(key, s, age, tier) {
  if (key === "all")
    return {
      title: "The eight forms",
      type: "Titan index",
      stats: tag("Smallest", "4 m") + tag("Tallest", "60 m"),
      detail:
        paragraph(
          "Inspection",
          "Choose a portrait to study a Titan in motion. Toggle scale to compare all eight at their actual game heights.",
        ) +
        paragraph(
          "On the battlefield",
          "Order scouts to intercept during the approach. Press Q when the opening turns green. Evade with E when a Titan targets the squad.",
        ),
    };
  if (Number.isInteger(+key)) {
    const i = +key,
      f = fieldNotes[i],
      level = s.sequence.indexOf(i);
    return {
      title: names[i] + " Titan",
      type: f.role,
      stats:
        tag("Height", giants[i].height + " m") +
        tag("Level", level + 1) +
        tag("Health", strength(s, level)),
      detail: paragraph(f.skill, f.move) + paragraph(f.response + " · Q", f.tip),
    };
  }
  const [type, desc, advice] = roles[key],
    a = rates(s);
  const base = plans[key] ? cost(s, key) : null;
  const price = base
    ?.slice(0, 4)
    .map((n, j) => (n ? n + " " + ["gold", "wood", "food", "knowledge"][j] : ""))
    .filter(Boolean)
    .join(" · ");
  const stats = {
    Rider: tag("Train", "Stable") + tag("Health", "48 HP") + tag("Support", "14 m"),
    Keep: tag("Age", eras[age]) + tag("Training", "Villagers"),
    Worker:
      tag("Train", "Keep") +
      tag(
        "Load",
        12 + 3 * age + (s.perks.includes("Harvest") ? 3 : 0) + (s.projects.Handcarts ? 6 : 0),
      ) +
      tag("Time", "4s"),
    Recruit:
      tag("Train", "Barracks") +
      tag("Health", "36 HP") +
      tag("Power", (2.91 + tier * 1.545).toFixed(1) + "/s"),
    Pure: tag("Height", "5.1–8.6 m") + tag("Swipe", "10 HP") + tag("Reach", "3.85 m"),
    Homes: tag("Capacity", "+" + [2, 3, 5][age]) + tag("Current limit", a.cap),
    Barracks: tag("Scout slots", "+4") + tag("Current limit", a.army),
    Tower: tag("Patrol", "20 m") + tag("Siege", "40 m"),
    Wall: tag("Length", "6 m") + tag("Build", base?.[4] + "s"),
    Outpost: tag("Influence", "21 m") + tag("Income", "+10 gold"),
  };
  return {
    title: key === "Homes" ? dwellings[age] : labels[key] || key,
    type,
    stats:
      stats[key] ||
      tag("Build", base?.[4] + "s") +
        tag("Active", Object.keys(s.plots).filter((k) => at(s, k) === key).length),
    detail:
      paragraph(price ? "Cost · " + price + (key === "Wall" ? " per segment" : "") : "Role", desc) +
      paragraph("Commander's tip", advice),
  };
}
const figOrder = [0, 6, 1, 2, 3, 7, 4, 5];
// Only the offline build embeds the contact sheet. The web build supplies a
// cacheable image URL that CSS can use directly.
const portraitUrl = !faces.startsWith("data:") ? faces : URL.createObjectURL(
  new Blob([Uint8Array.from(atob(faces.split(",")[1]), (c) => c.charCodeAt(0))], {
    type: "image/jpeg",
  }),
);
// Rendered from the actual animated models by turntable.cjs.
const portraitCell = [0, 1, 2, 3, 4, 5, 6, 7];
// Shared, isolated stage. Nothing in the field guide advances the player's simulation.
let renderer;
function stage(host, lighting) {
  renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true });
  const r = renderer;
  r.setPixelRatio(Math.min(1.8, devicePixelRatio));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.setClearColor(0, 0);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 300);
  const canvas = r.domElement;
  host.append(canvas);
  const light = (color, power, x, y, z) => {
    const l = new T.DirectionalLight(color, power);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  scene.add(new T.HemisphereLight(0xffefe1, 0x94a6b8, 1.12));
  let sun = light(0xffdfbd, 2.65, -7, 11, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 12, bottom: -8, near: 0.1, far: 44 });
  sun.shadow.camera.updateProjectionMatrix();
  light(0xffc07a, 3.3, 3, 6, -6);
  light(0xa7dcff, 0.78, 7, 2, 5);
  const stage = group(scene);
  const disk = (radius, h, c, metalness) => {
    let o = new T.Mesh(
      new T.CylinderGeometry(radius, radius + 0.035, h, 96),
      new T.MeshStandardMaterial({ color: c, metalness, roughness: 0.78 }),
    );
    o.position.y = -h / 2;
    o.receiveShadow = true;
    stage.add(o);
    o.userData.unique = true;
    return o;
  };
  disk(5.4, 0.12, 0x394144, 0.08);
  disk(5.44, 0.08, 0xc09353, 0.5).position.y = -0.16;
  disk(5.53, 0.3, 0x151b1c, 0.1).position.y = -0.35;
  for (let j = 0; j < 3; j++) {
    let line = new T.Mesh(
      new T.RingGeometry(5.25 - j * 0.16, 5.27 - j * 0.16, 100),
      new T.MeshBasicMaterial({ color: 0xd3ac6e, transparent: true, opacity: j ? 0.22 : 0.55 }),
    );
    line.rotation.x = -Math.PI / 2;
    line.position.y = 0.01;
    line.userData.unique = true;
    stage.add(line);
  }
  let original = { yaw: 0, pitch: 0.24, shift: 0 };
  const target = new V(),
    framing = new V();
  let yaw = 0,
    pitch,
    zoom,
    shift = 0,
    actors = [],
    drag = null,
    width,
    height,
    frame,
    stamp,
    elapsed = 0,
    spinning = false;
  let active = true,
    paused = false,
    wide = false,
    mode = "stance",
    spell = 0;
  const dispose = () => {
    for (const actor of actors) {
      remove(actor.root);
      for (const o of actor.aux || []) remove(o);
    }
    actors = [];
  };
  const render = (now) => {
    if (!active) return;
    const w = host.clientWidth,
      h = host.clientHeight;
    if (w && h && (w !== width || h !== height)) {
      width = w;
      height = h;
      r.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const dt = Math.min(0.06, (now - (stamp || now)) * 0.001);
    stamp = now;
    if (!paused) elapsed += dt;
    if (!drag && spinning) yaw += dt * 0.38;
    if (width && height) {
      const d = zoom * (wide ? 21 : 17.3) * Math.max(1, (wide ? 1.35 : 0.82) / camera.aspect);
      weatherTime.value = elapsed;
      for (const a of actors) a.motion?.(elapsed);
      const focus = actors.length === 1 && actors[0].head;
      target.set(0, 3.5 + shift, 0);
      if (focus && zoom < 1) {
        focus.getWorldPosition(framing);
        framing.y += original.shift < -0.3 ? 0 : -0.38;
        target.lerp(framing, T.MathUtils.smoothstep(1 - zoom, 0, 0.53));
      }
      camera.position.setFromSphericalCoords(d, Math.PI / 2 - pitch, yaw).add(target);
      camera.lookAt(target);
      renderWorld(r, scene, camera, lighting, true);
    }
    frame = requestAnimationFrame(render);
  };
  const reset = () => {
    yaw = wide ? 0 : 0.24;
    pitch = wide ? 0.24 : 0.15;
    zoom = 1;
    shift = 0;
    spinning = false;
  };
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY];
    spinning = false;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    yaw -= (e.clientX - drag[0]) * 0.012;
    pitch = T.MathUtils.clamp(pitch + (e.clientY - drag[1]) * 0.009, -0.1, 1.1);
    drag = [e.clientX, e.clientY];
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = null;
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom = T.MathUtils.clamp(zoom * Math.exp(e.deltaY * 0.001), 0.42, 1.65);
    shift = original.shift + (1 - zoom) * (original.shift < -0.3 ? 0.66 : 2.32);
  };
  frame = requestAnimationFrame(render);
  return {
    demo(action, index = 0) {
      mode = action;
      spell = index;
      elapsed = 0;
      paused = false;
    },
    command(k) {
      if (k === "spin") spinning = !spinning;
      if (k === "pause") paused = !paused;
      if (k === "home") {
        reset();
        ({ pitch, yaw, shift } = original);
      }
      if (k === "closeup") {
        zoom = 0.47;
        shift = original.shift + (original.shift < -0.3 ? 0.941 : 2.15);
        pitch = 0.05;
      }
      return { spinning, paused };
    },
    display(key, age, tier, trueScale, variant) {
      dispose();
      elapsed = 0;
      mode = "stance";
      spell = 0;
      wide = key === "all";
      reset();
      paused = false;
      stage.scale.setScalar(wide ? 1.33 : 0.8);
      if (wide || Number.isInteger(+key)) {
        const quad = key === "4" || key === "5";
        if (quad) {
          shift = -1.2;
          pitch = 0.267;
          yaw = key === "4" ? 0.36 : 0.71;
          stage.scale.setScalar(1.16);
        }
        const list = wide ? figOrder : [+key];
        for (const i of list) {
          let a = titan(i, 0, 0);
          scene.add(a.root);
          const baseHeight = giants[i].height;
          if (wide) {
            const table = [
              [0, -2.8, 9.4],
              [-4.95, -0.32, 5.77],
              [-2.68, 0.76, 5.22],
              [2.78, 0.74, 5.43],
              [-2.12, 3.15, 1.78],
              [1.95, 3.15, 1.76],
              [5.19, -0.8, 5.65],
              [0, 2.32, 4.83],
            ];
            let [x, z, h] = table[i];
            a.root.position.set(x, 0, z);
            a.root.scale.multiplyScalar(trueScale ? 9.4 / 60 : h / baseHeight);
            a.root.rotation.y = i === 4 ? 0.57 : i === 5 ? -0.58 : i === 6 ? -0.3 : x * -0.032;
          } else
            a.root.scale.multiplyScalar(
              (i === 4 || i === 5 ? 3.27 : i === 7 ? 6.84 : 7.3) / baseHeight,
            );
          a.motion = (t) => {
            const attack = mode === "attack" && !wide;
            const loop = attack ? 3.94 : 6.1,
              pace = t % loop;
            const walking = mode === "walk";
            const pulse = (k, l) => Math.max(0, 1 - Math.abs(pace - k) / l) ** 2;
            const impact = attack ? 2.35 : 4.31,
              cast = pace <= impact;
            let hit = wide || walking ? 0 : pulse(impact, 0.514);
            let wind = wide || walking ? 0 : pulse(impact - 0.642, 0.729);
            if (attack && i === 1) {
              hit += pulse(impact + 0.915, 0.44);
              wind += pulse(impact + 0.511, 0.35);
            }
            const length = a.scale;
            const stride = strideLength(i);
            let travel = walking
              ? length *
                stride *
                (0.32 +
                  ((t * (i === 0 ? 0.389 : i === 4 ? 2.12 : i === 5 ? 1.51 : i === 3 ? 1.24 : 0.861)) %
                    1))
              : 0;
            if (i === 7)
              a.cast({
                t,
                index: spell + (cast ? 0 : 1),
                phase: spell,
                previous: spell,
                wind: cast ? impact - pace : 4 - (pace - impact),
                elapsed: Math.max(0, pace - impact),
                casting: attack,
                prevented: cast,
                preview: true,
              });
            a.animate(
              t,
              hit,
              i === 1 && pace > impact + 0.43 ? 1 : 0,
              travel,
              0,
              wind,
              4,
              0,
              0,
              walking,
            );
            if (!walking && !(attack && i === 1)) a.pose?.(t, wind, hit, true);
            a.root.position.y = 0;
            if (attack) a.demonstrate?.(pace, impact);
          };
          actors.push(a);
        }
      } else {
        let root,
          motion,
          aux = [];
        if (key === "Worker") {
          let person = artisan();
          root = person.root;
          motion = (t) => person.work(t, 1, false);
        } else if (key === "Recruit") {
          let a = scout();
          root = a.g;
          aux = [a.line, a.trail];
          for (const part of aux) {
            part.removeFromParent();
            part.userData.unique = true;
          }
          root.traverse((o) => {
            if (o.userData.tier) o.visible = o.userData.tier <= tier;
          });
          motion = (t) => a.flutter(t, false);
        } else if (key === "Rider") {
          const a = mountedScout();
          root = a.root;
          motion = (t) => a.run(t, t * 4.53, true);
        } else if (key === "Pure") {
          let p = castMember(variant);
          let a = pureTitan(p);
          root = a.root;
          motion = (t) => {
            p.step = 1;
            p.walk = t * 3.43 * strains[variant].speed;
            p.attack = 4 - (t % 4);
            a.animate(t, p);
          };
        } else {
          root = building(scene, key, 0, 0, age);
          if (root.userData.sails)
            motion = (t) => {
              root.userData.sails.rotation.z = 0.661 + t * 0.392;
            };
        }
        scene.add(root);
        motion?.(0);
        const bounds = new T.Box3().setFromObject(root),
          size = bounds.getSize(new V());
        const scale = Math.min(7.2 / size.y, 6.4 / Math.max(size.x, size.z));
        root.scale.multiplyScalar(scale);
        root.position.y = -bounds.min.y * scale;
        if (key === "Rider") {
          yaw = 0.922;
          shift = -0.837;
          pitch = 0.174;
        }
        if (!roster.includes(key)) {
          pitch = 0.47;
          yaw = 0.58;
          shift = Math.max(-1.45, Math.min(0, (size.y * scale - 7) * 0.43));
        }
        actors.push({ root, motion, aux });
      }
      original = { pitch, yaw, shift };
    },
    destroy() {
      active = false;
      cancelAnimationFrame(frame);
      dispose();
      remove(stage);
      sun.shadow.dispose();
      canvas.remove();
      canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
        canvas.onwheel =
          null;
    },
  };
}
export function fieldGuide(dialog, s, initial, back, practice = null, scores = [], lighting = true) {
  const showSwarm = (start = 3) => {
    renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true });
    swarmView({
      dialog,
      renderer,
      start,
      back,
      bosses: () => fieldGuide(dialog, s, "all", back, practice, scores, lighting),
      fight: () => practice("swarm"),
      enabled: lighting,
    });
  };
  if (initial === "swarm") return showSwarm();
  let key = String(initial),
    age = s.era,
    tier = s.tier,
    trueScale = false,
    variant = 3;
  dialog.className = "panel folio";
  dialog.innerHTML =
    '<div class="shelf"><div class="mast"><div><small>Garrison archives</small><h2>Field guide</h2></div><div class="parts"></div><button data-back aria-label="Close field guide">×</button></div><div class="library"><div class="picks"></div><div class="plinth"><div class="viewer"></div><div class="viewTools"></div></div><div class="entry"></div></div></div>';
  if (!dialog.open) dialog.showModal();
  const $ = (q) => dialog.querySelector(q),
    preview = stage($(".viewer"), lighting);
  const parts = ["Titans", "Units", "Buildings"];
  const tabs = [["all", ...names.map((v, j) => String(j))], roster, city];
  const section = () => tabs.findIndex((items) => items.includes(key));
  const tools = () => {
    $(".viewTools").innerHTML =
      '<button data-view="home">Reset</button><button data-view="spin">Rotate</button><button data-view="pause">Pause</button>' +
      (key === "all"
        ? "<button data-ratio>" + (trueScale ? "Display size" : "True scale") + "</button>"
        : '<button data-view="closeup">Zoom</button>');
  };
  const demoTools = () => {
    if (!Number.isInteger(+key)) return "";
    return (
      '<div class="moves variants"><button class="active" data-demo="stance">Stance</button><button data-demo="walk">Walk</button>' +
      (key === "7" ? "" : '<button data-demo="attack">Attack</button>') +
      "</div>" +
      (key === "7"
        ? '<div class="forgeList variants">' +
          constructs
            .map((c, j) => '<button data-demo="attack" data-forge="' + j + '">' + c.name + "</button>")
            .join("") +
          '</div><p class="forging" aria-live="polite">Choose a construct to see it form.</p>'
        : "")
    );
  };
  const render = () => {
    const tab = section(),
      data = record(key, s, age, tier);
    $(".parts").innerHTML =
      parts
        .map(
          (name, i) =>
            '<button data-part="' +
            i +
            '" class="' +
            (tab === i ? "active" : "") +
            '">' +
            name +
            "</button>",
        )
        .join("") + '<button class="openPack" data-pack-open>Swarm</button>';
    const scroll = $(".picks").scrollTop;
    $(".picks").innerHTML = tabs[tab]
      .map((k) => {
        const idx = portraitCell[+k],
          img =
            idx !== undefined
              ? '<i style="background-position:' +
                ((idx % 4) * 100) / 3 +
                "% " +
                (idx >= 4 ? 100 : 0) +
                '%"></i>'
              : "";
        return (
          '<button data-entry="' +
          k +
          '" class="' +
          (k === key ? "active" : "") +
          '">' +
          img +
          (names[k] || labels[k] || (k === "all" ? "All eight" : k)) +
          "</button>"
        );
      })
      .join("");
    $(".picks").style.setProperty("--portraits", "url(" + portraitUrl + ")");
    $(".picks").scrollTop = scroll;
    const toggle = tab === 2 || key === "Recruit" || key === "Pure";
    const choices =
      key === "Pure"
        ? strains.map((t) => t.name.split(" ")[0])
        : tab === 2
          ? eras
          : ["ODM I", "ODM II", "ODM III", "ODM IV"];
    const drill =
      practice && tab === 0 && key !== "all"
        ? '<button class="drillNow" data-drill="' +
          key +
          '">Practice siege' +
          (scores[+key] ? " · " + "★".repeat(scores[+key]) : "") +
          ' ›</button><p class="drillHint">Play this encounter with a training squad. Your campaigns stay saved.</p>'
        : "";
    $(".entry").scrollTop = 0;
    $(".entry").innerHTML =
      "<small>" +
      data.type +
      "</small><h2>" +
      (key === "Pure" ? strains[variant].name : data.title) +
      '</h2><div class="figures">' +
      (key === "Pure" ? data.stats.replace("5.1–8.6 m", strains[variant].h + " m") : data.stats) +
      "</div>" +
      (toggle
        ? '<div class="variants' +
          (key === "Pure" ? " pureList" : "") +
          '">' +
          choices
            .map(
              (v, j) =>
                '<button class="' +
                (j === (key === "Pure" ? variant : tab === 2 ? age : tier) ? "active" : "") +
                '" data-variant="' +
                j +
                '">' +
                v +
                "</button>",
            )
            .join("") +
          "</div>"
        : "") +
      (key === "Pure" ? '<button class="openPack" data-pack-open>See the whole swarm ›</button>' : "") +
      demoTools() +
      drill +
      data.detail +
      '<div class="manualHint">Drag to orbit · Scroll to zoom</div>';
    tools();
    preview.display(key, age, tier, trueScale, variant);
  };
  const close = (returnToParent = true) => {
    preview.destroy();
    dialog.className = "panel";
    dialog.removeEventListener("click", click);
    dialog.removeEventListener("cancel", esc);
    dialog.close();
    if (returnToParent) back();
  };
  function esc(e) {
    e.preventDefault();
    close();
  }
  function click(e) {
    const btn = e.target.closest("button");
    if (!btn) return;
    e.stopPropagation();
    const d = btn.dataset;
    if ("back" in d) return close();
    if ("packOpen" in d) {
      close(false);
      return showSwarm(key === "Pure" ? variant : 3);
    }
    if ("drill" in d && practice) {
      const opener = +dialog.querySelector("[data-forge].active")?.dataset.forge || 0;
      close(false);
      return practice(+d.drill, opener);
    }
    if (d.demo) {
      for (const item of dialog.querySelectorAll("[data-demo]"))
        item.classList.toggle("active", item === btn);
      preview.demo(d.demo, +d.forge || 0);
      if (key === "7" && $(".drillHint"))
        $(".drillHint").textContent = constructs[d.forge]
          ? "Practice starts with " + constructs[d.forge].name + ". Your campaigns stay saved."
          : "Play this encounter with a training squad. Your campaigns stay saved.";
      if ($(".forging"))
        $(".forging").textContent = constructs[d.forge]?.hint || "Choose a construct to see it form.";
      $('[data-view="pause"]').textContent = "Pause";
      return;
    }
    if ("part" in d) {
      key = tabs[+d.part][0];
      $(".picks").scrollTop = 0;
      $(".picks").scrollLeft = 0;
    } else if ("entry" in d) key = d.entry;
    else if ("variant" in d) {
      if (key === "Pure") variant = +d.variant;
      else if (section() === 2) age = +d.variant;
      else tier = +d.variant;
    } else if ("ratio" in d) trueScale = !trueScale;
    else if (d.view) {
      const res = preview.command(d.view);
      $('[data-view="pause"]').textContent = res.paused ? "Play" : "Pause";
      $('[data-view="spin"]').classList.toggle("active", res.spinning);
      return;
    } else return;
    render();
  }
  dialog.addEventListener("cancel", esc);
  dialog.addEventListener("click", click);
  render();
}
