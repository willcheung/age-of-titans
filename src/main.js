import { setHazards, incident, incidentName, burning, response } from "./hazards.mjs";
import { skinReady } from "./anatomy.js";
import { blaze } from "./blaze.js";
import { Flame } from "lucide";
import { cycle as attackCycle, timely } from "./strikes.mjs";
import { retaliation } from "./retaliation.js";
import { sweepPath } from "./sortie.js";
import { flightPlan, counterTiming } from "./maneuver.js";
import { collapse } from "./collapse.js";
import { flightTime, wallAim, fling, stroke } from "./weight.mjs";
import { atmosphere } from "./vapor.js";
import { CloseUp, cutsWall } from "./closeup.js";
import { siegeDistance, siegeView } from "./framing.mjs";
import { altitude, formUp, glide, faceFlight, viewHeight, bearing, inclination } from "./sortie.js";
import { teams, code, headcount, caught, divide, reunite, activeTeam, interceptor } from "./squads.mjs";
import { Split, Merge } from "lucide";
import { escortTeam } from "./expedition.mjs";
import { renderWorld } from "./atmosphere.js";
import { coverage } from "./coverage.js";
import { favored, forecast, towerText } from "./siting.mjs";
import { contacts, damageMarks } from "./grounding.js";
import { repairZone, repairSize, contact } from "./rampart.mjs";
import { workLines } from "./worklines.js";
import { Soundscape } from "./soundscape.js";
import { impacts } from "./impact.js";
import { production, goods, lotSize, quote, market, swap } from "./economy.mjs";
import { strain, drillSize, drillPacks } from "./swarm.mjs";
import { practice, drillHint, drillStars, swarmPractice } from "./drill.mjs";
import { weatherTime, sightDepth } from "./weather.js";
import { crowd } from "./crowd.js";
import { ride, riderOrder, supporting, unitCount, stableAt } from "./expedition.mjs";
import { mountedScout } from "./rider.js";
import { ChessKnight, Radio, ArrowRightLeft, Droplets, ShoppingCart } from "lucide";
import { largeRock } from "./sculpt.js";
import { formations } from "./formations.js";
import { castIndex, nextCast, bridgeSide, landingLot, openBridgeSite } from "./hardening.mjs";
import { blockedStrike } from "./campaign.mjs";
import { fieldGuide } from "./folio.js";
import {
  jobs,
  idle,
  at,
  route,
  land,
  gates,
  position,
  wallLine,
  outer,
  blocked,
  giants,
  inside,
  reach,
  boss,
  liftFor,
  maps,
  pack,
  territory,
} from "./frontier.mjs";
import {
  stockVillage,
  available,
  chore,
  workCrews,
  nearestSite,
  direct,
  resourceNames,
  source,
  natural,
  yields,
  beaconOrder,
  sectors,
  sector,
} from "./village.mjs";
import {
  campaigns,
  fieldNotes,
  options,
  promote,
  ranks,
  veteranPerks,
  opportunity,
  allowTactic,
  formFor,
} from "./campaign.mjs";
import { evade, squadHP, tactic, approachPower } from "./sim.mjs";
import forest from "../assets/map0.jpg";
import frost from "../assets/map1.jpg";
import amber from "../assets/map2.jpg";
import { toggleGate } from "./routes.mjs";
import { streets } from "./streets.js";
import { updateMasonry, distanceDetail, wild, doors, clearLand, cone, batch, biome, scaffold } from "./world.js";
import {
  Lock,
  LockOpen,
  Scan,
  RotateCw,
  Layers,
  Trees,
  Mountain,
  Snowflake,
  Castle,
  Navigation,
  Wrench,
  ChevronRight,
  Route,
  Anvil,
  Map as Atlas,
} from "lucide";
import * as T from "three";
import {
  Coins,
  Users,
  Wheat,
  Pause,
  Play,
  FastForward,
  Hammer,
  Swords,
  Shield,
  ShieldAlert,
  Plus,
  Minus,
  Focus,
  Video,
  Settings,
  BookOpen,
  Skull,
  Flag,
  FlaskConical,
  BrickWall,
  Axe,
  ArrowUp,
  Volume2,
  VolumeX,
} from "lucide";
import {
  loaded,
  walls,
  scene,
  camera,
  r,
  V,
  group,
  box,
  orb,
  building,
  thumbs,
  remove,
} from "./world.js";
import { artisan, titan, scout, names, pureTitan } from "./actors.js";

import {
  eras,
  dwellings,
  nextHit,
  fresh,
  rates,
  plans,
  tick,
  act,
  cost,
  builds,
  learn,
  newFront,
  command,
  rush,
  cancel,
} from "./sim.mjs";
const $ = (q) => document.querySelector(q),
  html = (q, v) => {
    const node = $(q);
    if (node.lastMarkup !== v) {
      node.innerHTML = v;
      node.lastMarkup = v;
    }
  };
const icon = (data, c = "currentColor") =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="' +
  c +
  '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
  data
    .map(
      ([tag, attr]) =>
        "<" +
        tag +
        " " +
        Object.entries(attr)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ") +
        "/>",
    )
    .join("") +
  "</svg>";

const timber =
  '<svg viewBox="0 0 32 28" fill="#ac6136" stroke="#392318" stroke-width="1"><path d="M4 16 17 10a5 5 0 0 1 5 9L9 25z"/><path d="m13 17 12-6a5 5 0 0 1 4 9l-12 6z"/><path d="M8 8 20 2a5 5 0 1 1 5 9l-12 6z"/><path d="m14 9 10-5m-4 14 9-5" stroke="#eda96b" stroke-width="2"/>' +
  [
    [6, 20],
    [16, 21],
    [10, 12],
  ]
    .map(
      ([x, y]) =>
        '<g transform="translate(' +
        x +
        " " +
        y +
        ')"><circle r="5" fill="#ffd698"/><circle r="2.5" fill="#dc9254" stroke="#965125"/></g>',
    )
    .join("") +
  "</svg>";
const symbols = [
  icon(Coins, "#ffce65"),
  timber,
  icon(Wheat, "#f1d182"),
  icon(FlaskConical, "#98d6ed"),
  icon(Users, "#a6dfbe"),
];
const canvas = r.domElement,
  dialog = $("dialog"),
  // Keep the original keys so every local campaign survives the title change.
  slot = "last-wall-rts-",
  focusKey = slot + "map";
function loadMap(n) {
  try {
    const data = JSON.parse(localStorage.getItem(slot + n));
    if (!data) return fresh(n);
    if (!data.gates)
      Object.assign(data, newFront(), { nextSiege: data.time + 150, nextPack: data.time + 80 });
    return stockVillage(data);
  } catch {
    return fresh(n);
  }
}
const prefs = { lighting: innerWidth >= 780, nature: true, shake: true, edge: false };
const viewOptions = {
  lighting: ["Soft lighting", "Contact shadows and film color"],
  nature: ["Forest detail", "Grass, snowflakes and drifting seeds"],
  shake: ["Camera shake", "React to impacts on the wall"],
  edge: ["Edge scrolling", "Move the pointer to the screen edge to pan"],
};
const prefsKey = slot + "view";
try {
  const saved = JSON.parse(localStorage.getItem(prefsKey));
  for (const key in prefs) if (typeof saved?.[key] === "boolean") prefs[key] = saved[key];
} catch {}
wild.visible(prefs.nature);
let cinematic = false,
  returnView = null,
  lowerView = false;
function film(active) {
  cinematic = active;
  document.body.classList.toggle("cinematic", active);
  if (active) clear();
}
let follow = false,
  choosing = true,
  anchor = "",
  hoverPoint = null,
  overviewRestore = null;
let active = 0;
try {
  active = Number(localStorage.getItem(focusKey)) || 0;
} catch {}
let s = loadMap(maps[active] ? active : 0),
  speed = 0,
  savedSpeed = 1,
  lens = null,
  tab = "",
  selection = "",
  timer,
  enemy,
  wave = -1,
  level = -1,
  sound = false,
  dirty = true,
  combatCam = false,
  bridgeView = 0,
  previousStrikes = 0,
  shake = 0,
  inspected = "",
  pinned = "",
  multi = false,
  ghost = null,
  hoverKey = "",
  images = {},
  lastEra = -1;
function save() {
  if (choosing || s.drill) return;
  try {
    localStorage.setItem(slot + s.map, JSON.stringify(s));
    localStorage.setItem(focusKey, s.map);
  } catch {}
}
const score = new Soundscape();
function tone(f = 270) {
  score.tone(f);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) score.listen(false);
});

function touchControls() {
  return innerWidth < 700 || matchMedia("(pointer: coarse)").matches;
}
function resumeHint() {
  return touchControls() ? "Tap ▶ to resume" : "Space to resume";
}
function notify(m) {
  clearTimeout(timer);
  html("#notice", m);
  timer = setTimeout(() => html("#notice", ""), 3400);
  tone();
}

const buttons = [
  ["Scouts", Navigation],
  ["Build", Hammer],
  ["Train", Users],
  ["Research", FlaskConical],
  ["Gates", Castle],
  ["Villagers", Users],
];
const ic = {
  Rider: ChessKnight,
  Handcarts: ShoppingCart,
  Irrigation: Droplets,
  Recruit: Swords,
  Worker: Users,
  Advance: ArrowUp,
  Research: Anvil,
  Masonry: BrickWall,
  Logistics: Route,
  Repair: Hammer,
  Restore: Hammer,
  Douse: Droplets,
  Salvage: Axe,
};
const btn = (id, i, title) =>
  '<button data-id="' +
  id +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(i) +
  "</button>";
const price = (t) =>
  cost(s, t)
    .slice(0, 4)
    .map((v, i) => (v ? symbols[i] + v : ""))
    .join(" ");
const label = (t) =>
  ({
    Homes: dwellings[s.era],
    Research: "ODM " + Math.min(4, s.tier + 2),
    Recruit: "Scout",
    Worker: "Villager",
    Ore: "Gold vein",
    Advance: eras[s.era + 1] || "Max age",
    Salvage: "Demolish",
    Restore: "Rebuild",
    Douse: "Fire crew",
  })[t] || t;
function card(t) {
  const done = s.projects[t] || (t === "Advance" && s.era === 2) || (t === "Research" && s.tier === 3);
  return (
    '<button data-t="' +
    t +
    '" ' +
    (done ? "disabled" : "") +
    ">" +
    (images[t] ? '<img draggable="false" src="' + images[t] + '">' : icon(ic[t])) +
    "<span><b>" +
    label(t) +
    "</b><small>" +
    (done ? "Complete" : t === "Salvage" ? "Refund" : price(t)) +
    "</small></span></button>"
  );
}
const task = (k) => s.tasks.find((a) => a.key === k || a.line?.includes(k));
const remaining = (j) =>
  j.travel
    ? "En route"
    : j.contested
      ? "Blocked"
      : Math.ceil(j.left / (1 + 0.64 * Math.max(0, (j.labor || 1) - 1))) + "s";
function riderCard() {
  if (s.rider) return '<button data-tab="Rider">' + icon(ChessKnight) + "Command rider [2]</button>";
  if (s.tasks.some((j) => j.type === "Rider")) return "<span>Rider training</span>";
  return card("Rider");
}
function info(k) {
  let t = s.plots[k],
    j = jobs.findIndex((v) => v.site === t);
  if (burning(s, k))
    return (
      "<strong>" +
      incidentName(incident(s)) +
      " · " +
      label(t) +
      "</strong>" +
      (response(s)
        ? "Crew dispatched"
        : '<button data-id="sendCrew">' + icon(Droplets) + " Send crew · 8s</button>")
    );
  if (s.broken[k])
    return "<strong>" + t + " ruins</strong>" + (task(k) ? "Rebuilding" : card("Restore"));
  return (
    "<strong>" +
    label(t) +
    "</strong>" +
    (builds.includes(t) || t === "Keep" ? '<button data-folio="' + t + '">Details</button>' : "") +
    (t === "Keep"
      ? card("Worker") + "<span>Right-click a resource to rally new villagers</span>"
      : t === "Market"
        ? exchangeButton()
        : t === "Stable"
          ? riderCard()
          : t === "Barracks"
            ? card("Recruit")
            : t === "Academy"
              ? '<button data-tab="Research">Research</button>'
              : t === "Outpost"
                ? sector(k) + " · Drop-off · +6 per frontier site within " + reach.Outpost + " m"
                : t === "Tower"
                  ? (s.bramble?.key === k
                      ? "Bound for " + Math.ceil(s.bramble.end - s.time) + "s · "
                      : "") + towerText
                  : t === "Homes"
                    ? "+" + [2, 3, 5][s.era] + " unit capacity"
                    : t === "Grove"
                      ? "Nearby mills +5 timber"
                      : "") +
    (j >= 0 ? "+" + production(s, k, t) + " / day " : "") +
    (yields[t]
      ? '<button data-harvest="' + k + '">' + forKind(yields[t]) + " Assign villager</button>"
      : "") +
    (!["Keep", "Outpost", ...natural].includes(t) ? card("Salvage") : "")
  );
}
const kinds = ["gold", "wood", "food", "science"];
const workTrails = workLines(scene);
let picked = [],
  builderIDs = [],
  cycle = 0;
const forKind = (k) => symbols[kinds.indexOf(k)];
function pickPeople(ids, add = false) {
  const old = picked;
  clear("Villagers");
  picked = add
    ? [...old.filter((id) => !ids.includes(id)), ...ids.filter((id) => !old.includes(id))]
    : ids;
  update();
}
function nextIdle(all = false) {
  const free = available(s);
  if (!free.length) {
    clear("Villagers");
    update();
    return notify("Everyone is busy · Choose a villager or train another");
  }
  pickPeople(all ? free.map((w) => w.id) : [free[cycle++ % free.length].id]);
}
let lastGroup = "",
  groupTime = 0;
function controlGroup(e) {
  const digit = e.code.slice(-1);
  e.preventDefault();
  if (e.ctrlKey) {
    if (!picked.length) return notify("Select villagers first · Shift-drag a box around them");
    s.groups[digit] = picked.slice();
    update();
    return notify(
      "Group " + digit + " saved · " + picked.length + " villagers · Double-tap " + digit + " to find",
    );
  }
  const all = s.people.filter((w) => s.groups[digit]?.includes(w.id));
  if (!all.length) return notify("Select villagers, then Ctrl + " + digit + " to save group " + digit);
  const free = all.filter((w) => w.state !== "build");
  if (free.length)
    pickPeople(
      free.map((w) => w.id),
      e.shiftKey,
    );
  const now = performance.now();
  if (!free.length || (lastGroup === digit && now - groupTime < 500)) {
    const people = free.length ? free : all;
    const sum = (key) => people.reduce((n, w) => n + w[key], 0) / people.length;
    focus(sum("x"), sum("z"));
  }
  if (all.length !== free.length)
    notify("Group " + digit + " · " + (all.length - free.length) + " busy building");
  lastGroup = digit;
  groupTime = now;
}
function directOrder(target, rally = false, append = false) {
  const site = typeof target === "string" ? target : null;
  if (site && rally) {
    s.rally = s.rally === site ? null : site;
    notify(
      s.rally
        ? "New villagers will gather " + resourceNames[yields[s.plots[site]]]
        : "Rally point cleared",
    );
    return update();
  }
  const ids = picked.length
    ? picked
    : available(s)
        .slice(0, 1)
        .map((w) => w.id);
  const route = append && ids.some((id) => s.people.find((w) => w.id === id)?.destination);
  const err = direct(s, ids, target, append);
  if (err) {
    if (!ids.length) {
      clear("Villagers");
      update();
    }
    return notify(err);
  }
  workTrails.acknowledge(s, ids);
  if (site && !route) {
    const p = position(site);
    if (Math.hypot(p.x - center.x, p.z - center.z) > dist * 0.32) focus(p.x, p.z);
    clear("Villagers");
    notify(
      ids.length +
        " assigned · " +
        resourceNames[yields[s.plots[site]]] +
        (s.veins[site] ? " · " + s.veins[site] + " remaining" : ""),
    );
  } else if (route)
    notify(site ? resourceNames[yields[s.plots[site]]] + " · Gather after moving" : "Waypoint added");
  start();
  update();
}
function harvest(kind) {
  const k = nearestSite(s, kind);
  if (!k)
    return select(
      kind === "science" ? "Academy" : kind === "wood" ? "Mill" : kind === "gold" ? "Market" : "Farm",
    );
  directOrder(k);
}
const chores = {
  idle: ["Idle", icon(Users, "#a6dfbe")],
  wood: [resourceNames.wood, forKind("wood")],
  food: [resourceNames.food, forKind("food")],
  gold: [resourceNames.gold, forKind("gold")],
  science: [resourceNames.science, forKind("science")],
  build: ["Building", icon(Hammer, "#edc38b")],
  repair: ["Repair", icon(Wrench, "#edc38b")],
  fire: ["Fire crew", icon(Droplets, "#8fd0ef")],
  move: ["Moving", icon(Route, "#a6dfbe")],
  flee: ["Fleeing", icon(Navigation, "#fa8e6c")],
};
function locateBuilder(w) {
  const job = s.tasks.find((t) => t.id === w.task);
  if (!job) return;
  const p = job.key ? position(job.key) : job.zone || { x: 0, z: -21 };
  focus(p.x, p.z);
  notify("Builder " + w.id + " · " + label(job.type) + " · " + remaining(job));
}
function selectCrew(key, add) {
  const ids = workCrews(s)[key];
  if (!ids) return;
  const first = s.people.find((w) => w.id === ids[0]);
  if (first.state === "build") return locateBuilder(first);
  // Shift fills a partially selected crew, then removes it as a unit.
  const missing = ids.filter((id) => !picked.includes(id));
  if (add) return pickPeople(missing.length ? missing : ids, true);
  pickPeople(!missing.length && picked.length === ids.length ? [] : ids);
}
function crewControls(crews) {
  const groups = Object.entries(chores)
    .filter(([key]) => crews[key])
    .map(([key, [name, badge]]) => {
      const ids = crews[key],
        total = ids.length,
        selected = ids.filter((id) => picked.includes(id)).length,
        busy = s.people.find((w) => w.id === ids[0]).state === "build",
        pressed = !selected ? "false" : selected === total ? "true" : "mixed";
      const count = pressed === "mixed" ? selected + "/" + total : "×" + total;
      const title = busy
        ? "Locate worksite · Busy until the job finishes"
        : "Select crew · Shift-click to add or remove · Right-click ground or a resource to give orders";
      return `<button id="crew-${key}" data-chore="${key}" ${busy ? "" : `aria-pressed="${pressed}"`}
        aria-label="${busy ? "Locate" : "Select"} ${name} · ${total} villager${total === 1 ? "" : "s"}${selected ? " · " + selected + " selected" : ""}"
        title="${title}">${badge}${name} <span>${count}</span></button>`;
    })
    .join("");
  return `<div class="chores" role="group" aria-label="Villagers by chore">${groups || "No villagers"}</div>
    <div class="crewOrders">
      <button data-id="stop" ${picked.length ? "" : "disabled"} title="Stop selected villagers after unloading">Stop</button>
      <button data-t="Worker" title="Train a villager">${icon(Plus)}Villager ${price("Worker")}</button>
    </div>`;
}
function goalStep() {
  if (s.drill) return [drillHint(s), "drillAction"];
  for (const [k, name] of [
    ["wood", "Chop wood"],
    ["gold", "Mine gold"],
    ["food", "Gather food"],
  ]) {
    if (!s.delivered[k] && !s.people.some((w) => source(s, w) === k)) return [name, k];
  }
  if (!s.kills) return ["Hunt a Titan", "hunt"];
  if (!Object.keys(s.plots).some((k) => at(s, k) === "Academy")) return ["Build an academy", "Academy"];
  if (!territory(s)) return ["Build an outpost", "Outpost"];
  if (!s.era) return ["Reach Industrial", "Research"];
  if (territory(s) < 3) return ["Expand · " + territory(s) + " / 3 outposts", "Outpost"];
  return ["Choose your victory", "goals"];
}
function goals() {
  if (s.drill) return drillReport();
  const sides = [...sectors(s)];
  const progress = ["wood", "gold", "food"]
    .map(
      (k) =>
        "<div>" +
        forKind(k) +
        " " +
        resourceNames[k] +
        " delivered <strong>" +
        s.delivered[k] +
        "</strong></div>",
    )
    .join("");
  modal(
    "Campaign objectives",
    '<div class="report"><small>Supply lines</small><p>Click a resource to assign an idle villager. They work until reassigned and carry each load to storage.</p>' +
      progress +
      "<small>Siege victory</small><p>Build three outposts to unlock the final siege. Defeat all eight special Titans.</p><div>Outposts <strong>" +
      territory(s) +
      " / 3</strong></div><div>Sieges repelled <strong>" +
      s.wave +
      " / 8</strong></div><small>Beacon victory</small><p>Reach Industrial and repel two sieges. Hold working outposts on three different sides of the city for two minutes after lighting the beacons. More Titans will come.</p><div>" +
      (sides.join(" · ") || "Sides held") +
      "<strong>" +
      sides.length +
      ' / 3</strong></div><button data-id="beacons" ' +
      (s.beacons !== null || s.wave < 2 || !s.era || sides.length < 3 ? "disabled" : "") +
      ">" +
      (s.beacons !== null ? Math.ceil(s.beacons) + "s left" : "Light beacons") +
      "</button></div>",
  );
}
function battleOrders() {
  if (s.peace) return;
  const wind = nextHit(s),
    window = opportunity(s, wind),
    tip = fieldNotes[wave],
    btn = $("#tactic");
  const err = allowTactic(s, wind);
  const t = s.tactic;
  btn.className = window && !err ? "ready" : t.exposed > 0 ? "exposed" : "";
  btn.title = wave === 7 ? nextCast(s).hint + " " + tip.tip : tip.tip;
  html(
    "#tactic",
    t.exposed > 0
      ? "Exposed · " + Math.ceil(t.exposed) + "s"
      : window
        ? (err ? (interceptor(s).gas < 8 ? "Need 8 gas" : "Intercept [Q]") : window.label + " [Q]") +
          " · " +
          Math.ceil(window.left) +
          "s"
        : t.cooldown > 0
          ? "Counter · " + Math.ceil(t.cooldown) + "s"
          : tip.skill + " · Q",
  );
}
function counterOrder() {
  if (s.peace) return;
  if (interceptor(s).target !== -1 && !activeTeam(s).rest) {
    order("boss");
    return notify("Scouts intercepting · Press Q when the opening turns green");
  }
  const err = tactic(s);
  if (err) return notify(err === "Wait for an opening" ? fieldNotes[wave].counter : err);
  notify(s.tactic.result + " · Exposed for 6s");
  tone(725);
  update();
}
function campaignReport() {
  if (s.drill) return drillReport();
  const picks = options(s);
  const records = s.sequence
    .map(
      (f, j) =>
        '<button data-folio="' +
        f +
        '" class="' +
        (j < s.wave ? "wonLevel" : j === s.wave ? "playing" : "") +
        '"><small>' +
        (j < s.wave ? "✓ " : "") +
        "LV " +
        (j + 1) +
        "</small>" +
        names[f] +
        "</button>",
    )
    .join("");
  const choices = picks
    ? '<small>Choose a permanent benefit for this campaign</small><div class="offers">' +
      picks
        .map(
          (key) =>
            '<button data-promotion="' +
            key +
            '"><b>' +
            veteranPerks[key][0] +
            "</b><span>" +
            veteranPerks[key][1] +
            "</span></button>",
        )
        .join("") +
      "</div>"
    : "";
  modal(
    campaigns[s.map].title,
    '<div class="campaign"><small>Tour ' +
      (s.tour + 1) +
      " · Level " +
      Math.min(8, s.wave + 1) +
      " · " +
      ranks[s.wave] +
      "</small><p>" +
      campaigns[s.map].brief +
      "</p>" +
      choices +
      (s.perks.length
        ? '<p class="bonuses">' + s.perks.map((k) => veteranPerks[k][0]).join(" · ") + "</p>"
        : "") +
      '<small>Siege record · Inspect any form</small><div class="levels">' +
      records +
      '</div><p>Each victory raises your rank. Choose benefits after levels 1, 3 and 5. Win to unlock a harder tour.</p><button data-id="goals">Victory objectives</button></div>',
  );
}
function goalHud() {
  const [task, action] = goalStep();
  html(
    "#agenda",
    s.drill
      ? '<button data-id="drillReport"><small>' +
          (s.drill.swarm ? "Wave " + s.drill.wave + "/" + drillPacks + " · " : "Drill · ") +
          Math.max(0, Math.ceil(s.drill.limit - s.time)) +
          "s</small>" +
          icon(ChevronRight) +
          '</button><button data-step="drillAction">' +
          task +
          '</button><button data-id="drillExit"><small>Leave drill</small>' +
          icon(ChevronRight) +
          "</button>"
      : '<button data-id="goals"><small>Objectives</small>' +
          icon(ChevronRight) +
          '</button><button data-step="' +
          (s.beacons !== null ? "goals" : action) +
          '">' +
          (s.beacons !== null ? "Hold beacons · " + Math.ceil(s.beacons) + "s" : task) +
          '</button><button data-id="campaign" class="' +
          (options(s) ? "promote" : "") +
          '"><small>Lv ' +
          Math.min(8, s.wave + 1) +
          " · " +
          (options(s) ? "Promote ↑" : ranks[s.wave]) +
          "</small>" +
          icon(ChevronRight) +
          "</button>",
  );
  $("#agenda").style.top = $("#status").getBoundingClientRect().bottom + 6 + "px";
  duelHud();
}
function duelHud() {
  const riskFor = (q) =>
    Math.min(
      q.target === -1 ? q.counter : Infinity,
      ...s.pures
        .filter((p) => p.dueling && (!s.wing || p.duelTeam === code(s, q)))
        .map((p) => p.attack),
    );
  const lead = activeTeam(s);
  const q =
    teams(s).find((unit) => riskFor(unit) <= 1.15 && unit.target && !unit.dodgeCD) ||
    (lead.target
      ? lead
      : teams(s).find((unit) => unit.target || unit.rest || s.time - unit.flash < 1.2) || lead);
  const alert = riskFor(q) <= 1.15 && q.target;
  const recent = s.time - q.flash < 1.2;
  const returnCut = q.riposte?.id === q.target && q.riposte.until > s.time;
  const perfectNow = alert && riskFor(q) <= timely && !q.dodgeCD;
  $("#duel").hidden = !(q.target || q.rest || recent || (lens && s.peace));
  $("#duel").classList.toggle("warn", !!alert);
  if (alert)
    $("#duel").style.setProperty(
      "--safe",
      (100 - 100 * T.MathUtils.clamp(riskFor(q) / 1.15, 0, 1)).toFixed(2) + "%",
    );
  else $("#duel").style.removeProperty("--safe");
  $("#duel").classList.toggle("parry", !!(perfectNow || returnCut));
  // Keep the same two button nodes under a held pointer through countdown
  // and gas changes. Replacing either one loses clicks in the dodge window.
  const lensButton = $("#duel [data-id=lens]"),
    dodgeButton = $("#duel [data-id=evade]");
  lensButton.hidden = !(s.peace && (q.target || lens));
  if (!lensButton.firstChild) lensButton.innerHTML = icon(Video);
  if (!lensButton.hidden) lensButton.setAttribute("aria-pressed", String(!!lens));
  const stats = $("#duel span");
  const readout =
    (s.wing ? code(s, q) + " · " : "") +
    headcount(s, q) +
    (supporting(s, q) ? " scouts +20% · " : " scouts · ") +
    Math.ceil(squadHP(s, q)) +
    " HP · " +
    Math.ceil(q.gas) +
    "% gas";
  if (stats.textContent !== readout) stats.textContent = readout;
  const action = caught(s, q)
    ? "Trapped · " + Math.ceil(s.tactic.snare) + "s"
    : returnCut
      ? "Riposte ×1.5"
      : perfectNow
        ? "Evade now [E]"
        : q.evade
          ? "Evading"
          : recent
            ? q.result
            : q.rest
              ? "Retreating"
              : q.dodgeCD
                ? "Evade " + Math.ceil(q.dodgeCD) + "s"
                : alert
                  ? "Incoming! Evade [E]"
                  : "Evade [E]";
  if (dodgeButton.textContent !== action) dodgeButton.textContent = action;
}
function dodge() {
  const err = evade(s);
  if (err) notify(err);
  else tone(640);
  update();
}
function exchangeButton() {
  return (
    '<button data-id="trade" title="Swap gold, wood or food at the market · Y">' +
    icon(ArrowRightLeft) +
    "Trade [Y]</button>"
  );
}
function openTrade() {
  if (!market(s)) return notify("Build or repair a market to trade");
  clear("Trade");
  update();
}
function exchangePanel() {
  if (!market(s)) return "Market lost · Rebuild to trade";
  const value = quote(s);
  html(
    "#instructions",
    "Trade " +
      lotSize +
      " for " +
      value +
      (s.gates.some(Boolean) ? " · Open gate bonus +5" : " · Opening a gate improves prices"),
  );
  return goods
    .flatMap((give) =>
      goods
        .filter((get) => give !== get)
        .map((get) => {
          const name =
            "Give " + lotSize + " " + resourceNames[give] + " for " + value + " " + resourceNames[get];
          return (
            '<button data-give="' +
            give +
            '" data-get="' +
            get +
            '" aria-label="' +
            name +
            '" title="' +
            name +
            '" class="' +
            (s[give] < lotSize ? "short" : "") +
            '">' +
            forKind(give) +
            lotSize +
            " → " +
            forKind(get) +
            value +
            "</button>"
          );
        }),
    )
    .join("");
}
function chooseSquad(which) {
  if (!s.wing && which === "B") return troopOrder("divide");
  clear("Scouts");
  if (s.wing) s.lead = which;
  ordersHelp();
  update();
}
function troopOrder(which) {
  const err = which === "divide" ? divide(s) : reunite(s);
  if (err) return notify(err);
  chooseSquad(which === "divide" ? "B" : "A");
  notify(which === "divide" ? "Squad B selected · 1 for A · Z for B" : "Squad B is flying to A");
}
function teamPanel() {
  if (s.drill) return "";
  if (!s.wing)
    return (
      '<button data-formation="divide" title="Divide four or more scouts and direct each group separately">' +
      icon(Split) +
      "Split [Z]</button>"
    );
  return (
    teams(s)
      .map((q) => {
        const id = code(s, q);
        return (
          '<button data-squad="' +
          id +
          '" aria-pressed="' +
          (q === activeTeam(s)) +
          '"><span><b>' +
          id +
          " · " +
          headcount(s, q) +
          " scouts</b><small>" +
          Math.ceil(squadHP(s, q)) +
          " HP · " +
          Math.ceil(q.gas) +
          "% gas</small></span></button>"
        );
      })
      .join("") +
    '<button data-formation="merge" title="Fly B to A and reform one squad · Shift + Z">' +
    icon(Merge) +
    (s.wing.mode === "join" ? "Joining" : "Regroup") +
    "</button>"
  );
}
function menu(crews = workCrews(s)) {
  if (tab === "Scouts") ordersHelp();
  if (s.era !== lastEra) {
    lastEra = s.era;
    images = thumbs(builds, s.era);
  }
  html(
    "nav",
    (s.rider ? [...buttons, ["Rider", ChessKnight]] : buttons)
      .map(
        ([t, i], j) =>
          '<button class="' +
          (tab === t ? "active" : "") +
          '" data-tab="' +
          t +
          '" title="' +
          [
            "Command squad (1, C to follow)",
            "Build (B)",
            "Train and assign workers (T)",
            "Research (R)",
            "Gates (F)",
            "Villagers (V) · Period selects idle",
            "Mounted scout (2) · Decoy (X)",
          ][j] +
          '">' +
          icon(i) +
          t +
          (j === 0
            ? (s.wing ? " " + code(s, activeTeam(s)) : "") + " · " + headcount(s)
            : j === 5
              ? " · " + idle(s) + " idle"
              : "") +
          "</button>",
      )
      .join(""),
  );
  let o = "";
  if (!selection) {
    if (tab === "Build") o = builds.map(card).join("");
    if (tab === "Trade") o = exchangePanel();
    if (tab === "Train")
      o =
        card("Recruit") +
        card("Worker") +
        (s.rider || stableAt(s)
          ? riderCard()
          : '<button data-t="Stable">' + icon(ChessKnight) + "Build stable</button>") +
        '<button data-tab="Villagers">' +
        idle(s) +
        " idle villagers</button>" +
        (market(s) ? exchangeButton() : "");
    if (tab === "Villagers") o = crewControls(crews);
    if (tab === "Rider" && s.rider) {
      const a = s.rider;
      o =
        "<strong>" +
        Math.ceil(a.hp) +
        " HP · " +
        (a.mode === "retreat" ? "Recovering" : supporting(s) ? "Escort +20%" : a.mode) +
        "</strong>" +
        '<button data-horse="locate" title="Center on rider">' +
        icon(Focus) +
        "Find</button>" +
        '<button data-horse="lure" title="Draw nearby Pure Titans to this spot for 10 seconds">' +
        icon(Radio) +
        (a.cooldown ? "Decoy " + Math.ceil(a.cooldown) + "s" : "Decoy [X]") +
        "</button>" +
        '<button data-horse="escort" title="Follow scouts and increase their damage by 20% within 14 m">Escort</button>' +
        '<button data-horse="patrol" title="Repeat the current route">' +
        (a.mode === "patrol" ? "End patrol" : "Patrol") +
        "</button>" +
        '<button data-horse="recall" title="Recover at the keep">Recall</button><button data-folio="Rider">Details</button>';
    }
    if (tab === "Research") o = "<strong>" + eras[s.era] + "</strong>" + learn.map(card).join("");
    if (tab === "Gates")
      o =
        gateNames
          .map(
            (name, j) =>
              '<button data-gate="' +
              j +
              '">' +
              icon(s.gates[j] ? LockOpen : Lock, s.gates[j] ? "#fa8963" : "#91e4ca") +
              "<span><b>" +
              name +
              "</b><small>" +
              (s.gates[j] ? "Open" : "Sealed") +
              "</small></span></button>",
          )
          .join("") + '<button data-id="seal">Seal all</button>';
    if (tab === "Scouts")
      o =
        (!s.wing
          ? "<strong>" +
            (s.squad.rest
              ? "Refuel " + Math.ceil(s.squad.rest) + "s"
              : Math.round(s.squad.gas) + "% gas") +
            "</strong>"
          : "") +
        teamPanel() +
        '<button data-id="find">' +
        icon(Focus) +
        (follow ? "Stop following" : "Follow") +
        '</button><button data-id="guard">' +
        icon(Shield) +
        "Guard HQ</button>" +
        (s.peace ? "" : '<button data-id="intercept">Intercept</button>') +
        '<button data-id="order">' +
        icon(Swords) +
        (s.cooldown ? Math.ceil(s.cooldown) + "s" : "ODM rush") +
        "</button>" +
        '<button data-id="sweep">' +
        icon(Skull) +
        "Hunt nearest</button>";
    if (inspected && s.plots[inspected]) o = info(inspected);
  }
  if (o) o += '<button data-id="cancel" class=close aria-label="Close">×</button>';
  if ($("#items").lastMarkup === o) return;
  // Retain keyboard focus when the selected crew's count changes.
  const focusID = document.activeElement?.closest("#items") && document.activeElement.id;
  html("#items", o);
  if (focusID) document.getElementById(focusID)?.focus({ preventScroll: true });
}
window.addEventListener("resize", () => {
  dirty = true;
});
function wallPanel() {
  const panel = $("#wall");
  const job = s.tasks.find((j) => j.type === "Repair");
  const health = s.wall <= 25 ? "critical" : s.wall <= 60 ? "damaged" : "sound";
  if (panel.dataset.health !== health) panel.dataset.health = health;
  const gain = repairSize(s);
  let action = "";
  if (job) {
    const status = !speed ? "Resume" : s.stun ? "Stun " + Math.ceil(s.stun) + "s" : remaining(job);
    const title = (speed ? "Locate repair crew" : "Resume game to continue repairs") +
      " · " + (job.zone || repairZone(s)).name + " · +" + gain + "%";
    action = `<button data-id="repairSite" title="${title}" aria-label="${title}">${icon(speed ? Hammer : Play)}${status}</button>`;
  } else if (gain && !s.end) {
    const wood = cost(s, "Repair")[1],
      count = Math.min(4, picked.length) || 1,
      title = `Repair ${repairZone(s).name} · +${gain}% for ${wood} wood · Send ${count} villager${count === 1 ? "" : "s"}`;
    action = `<button data-id="repair" class="${s.wood < wood ? "short" : ""}" title="${title}" aria-label="${title}">Repair ${timber}${wood}</button>`;
  }
  const preview = job ? `<span style="left:${s.wall}%;width:${gain}%"></span>` : "";
  const symbol = health === "critical" ? ShieldAlert : Shield;
  html("#wall", `${icon(symbol)}<div>Wall &nbsp;${s.wall}%<div class="track"><i style="width:${s.wall}%"></i>${preview}</div></div>${action}`);
  if (job) {
    const done = job.travel ? 0 : 1 - job.left / (job.assembly || job.total);
    panel.style.setProperty("--finished", Math.round(100 * done) + "%");
  }
}
function dispatchRepair() {
  const missing = cost(s, "Repair")[1] - s.wood;
  if (missing > 0) return notify("Need " + missing + " wood · Send villagers to a grove");
  const err = act(s, "Repair", undefined, undefined, picked.slice(0, 4));
  if (err) return notify(err);
  const job = s.tasks.find((j) => j.type === "Repair");
  if (picked.length) clear("Villagers");
  update();
  const crew = job.builders.length + (job.builders.length === 1 ? " builder" : " builders");
  notify(`${job.zone.name} · ${crew} · ${s.wall}% → ${s.wall + repairSize(s)}%${speed ? "" : " · " + resumeHint()}`);
}
function hud() {
  const crews = workCrews(s),
    a = rates(s),
    q = activeTeam(s),
    g = giants[wave];
  html("#region", maps[s.map].name);
  html(
    "#resources",
    ["gold", "wood", "food", "science", "units"]
      .map(
        (k, i) =>
          '<button class="stat" data-resource="' +
          k +
          '" title="' +
          (i < 4
            ? "Assign to " + resourceNames[k] + " · +" + a[k] + " base per day"
            : "Select idle villagers") +
          '">' +
          symbols[i] +
          "<span><small>" +
          (i < 4 ? resourceNames[k] : "Units") +
          "</small>" +
          (i < 4 ? s[k] : unitCount(s) + "/" + a.cap) +
          "</span>" +
          (i < 4
            ? "<em>" +
              (crews[k]?.length || 0) +
              icon(Users) +
              "</em>"
            : "") +
          "</button>",
      )
      .join(""),
  );
  html(
    "#clock",
    "<b>Day " +
      (1 + Math.floor(s.time / 10)) +
      "</b>" +
      [0, 0.25, 1, 3]
        .map(
          (v, i) =>
            '<button data-id="' +
            v +
            '" title="' +
            ["Pause", "Quarter speed (K)", "Play", "Triple speed"][i] +
            '" class="' +
            (v === speed ? "active" : "") +
            '">' +
            (v === 0.25 ? "¼×" : icon([Pause, null, Play, FastForward][i])) +
            "</button>",
        )
        .join(""),
  );
  html(
    "#tools",
    btn("folio", Atlas, "3D field guide (I)") +
      btn("guide", BookOpen, "Field manual (?)") +
      btn("sound", sound ? Volume2 : VolumeX, sound ? "Mute sound" : "Enable sound") +
      btn("settings", Settings, "Campaign options"),
  );
  html(
    "#zoom",
    btn("overview", Scan, "Whole map (M)") +
      btn("view", Layers, "Change perspective") +
      btn("rotate", RotateCw, "Rotate view") +
      btn("in", Plus, "Zoom in") +
      btn("reset", Focus, "Return to HQ") +
      btn("out", Minus, "Zoom out"),
  );
  $("aside").hidden = s.peace;
  html(
    "#wave",
    (s.drill ? "<span>PRACTICE</span>" : "<span>LEVEL " + Math.min(8, s.wave + 1) + " / 8</span>") +
      Math.max(0, Math.ceil(s.hp)) +
      " HP",
  );
  html("#foe", names[wave] + " Titan " + icon(ChevronRight));
  battleOrders();
  $("#foe").title = g.power;
  $("#enemyHP").hidden = s.peace;
  html("#enemyHP", '<i style="width:' + Math.max(0, (100 * s.hp) / s.max) + '%"></i>');
  html(
    "#objective",
    s.peace
      ? ""
      : s.until > 0
        ? "Approach · " + Math.ceil(s.until) + "s"
        : s.steam
          ? "Steam · " + Math.ceil(s.steam) + "s"
          : (wave === 7
              ? nextCast(s).name
              : inside(s) || wave === 5
                ? "Raid " + s.raids + "/8"
                : g.climb
                  ? "Breaching"
                  : "Strike") +
            " · " +
            Math.max(0, Math.ceil(nextHit(s))) +
            "s",
  );
  $("#objective").title =
    approachPower(s) < 1
      ? "Difficult angle · Scouts deal " +
        Math.round(100 * approachPower(s)) +
        "% damage until the Titan settles"
      : "Scouts have a clear approach";
  html("#battle", icon(combatCam && !lens ? Castle : Focus));
  $("#battle").title = combatCam && !lens ? "Previous view" : "Wide battle view";
  html("#lens", icon(Video));
  $("#lens").setAttribute("aria-pressed", String(!!lens));
  $("#lens").title = lens ? "Previous view · J" : "Close combat · J";
  html(
    "#launch",
    s.peace
      ? ""
      : q.mode !== "guard" && q.mode !== "boss"
        ? "Intercept"
        : s.cooldown
          ? (s.boost ? "Rush · " + Math.ceil(s.boost) : "Regroup · " + Math.ceil(s.cooldown)) + "s"
          : !q.target
            ? "Intercept"
            : "ODM rush",
  );
  wallPanel();
  const invaders = s.pures.filter((p) => !outer(p)).length;
  $("#wall").style.top =
    ($("aside").hidden
      ? $("#title").getBoundingClientRect().bottom
      : $("aside").getBoundingClientRect().bottom) +
    7 +
    "px";
  html(
    "#status",
    '<button data-tab="Gates">' +
      icon(s.gates.some(Boolean) ? LockOpen : Lock) +
      " " +
      (s.gates.some(Boolean) ? "Gate open" : "Sealed") +
      '</button><span title="Residents">' +
      icon(Users) +
      " " +
      s.civilians +
      "</span>",
  );
  $("#status").style.top = $("#wall").getBoundingClientRect().bottom + 4 + "px";
  goalHud();
  $("#status").classList.toggle("danger", s.gates.some(Boolean) || !!invaders);
  const hint =
    s.drill?.swarm && !s.pures.length
      ? [s.kills + " / " + drillSize * drillPacks + " down", "Regroup at HQ"]
      : invaders
        ? [invaders + " inside the city", "Defend residents"]
        : !s.peace
          ? [g.power, ["guard", "boss"].includes(q.mode) ? "View battle" : "Recall scouts"]
          : incident(s)
            ? [
                incidentName(incident(s)) +
                  " · " +
                  Math.max(0, Math.ceil(incident(s).end - s.time)) +
                  "s",
                response(s) ? "Follow fire crew" : "Locate fire",
              ]
            : q.rest
              ? ["Refueling", "Locate scouts"]
              : q.target
                ? [
                    "Scouts engaged",
                    s.cooldown ? (follow ? "Stop following" : "Follow squad") : "ODM rush",
                  ]
                : s.wave === 7 && territory(s) < 3
                  ? ["Final goal · " + territory(s) + " / 3", "Place outpost"]
                  : s.pures.length
                    ? [s.pures.length + " Pure Titans", "Hunt nearest"]
                    : territory(s) < 3
                      ? ["Outposts · " + territory(s) + " / 3", "Place outpost"]
                      : ["Outposts secure", "Train forces"];
  html(
    "#coach",
    icon(incident(s) && s.peace && !invaders ? Flame : Flag) +
      "<span><small>" +
      hint[0] +
      "</small>" +
      hint[1] +
      "</span>" +
      icon(ChevronRight),
  );
  html(
    "#queue",
    s.tasks
      .slice(0, 4)
      .map(
        (j) =>
          '<button data-cancel="' +
          j.id +
          '" title="Cancel and refund">' +
          label(j.type) +
          " · " +
          remaining(j) +
          ' ×<i style="width:' +
          100 * (1 - j.left / j.total) +
          '%"></i></button>',
      )
      .join(""),
  );
  menu(crews);
}
function hunt() {
  const p = s.pures
    .slice()
    .sort(
      (a, b) =>
        Math.hypot(a.x - activeTeam(s).x, a.z - activeTeam(s).z) -
        Math.hypot(b.x - activeTeam(s).x, b.z - activeTeam(s).z),
    )[0];
  if (!p) return notify("No targets in sight");
  clear("Scouts");
  ordersHelp();
  order("focus", p.id);
}
function clear(next = "") {
  if (next === "Build" && picked.length) builderIDs = [...picked];
  if (next !== "Build") builderIDs = [];
  picked = [];
  if (next === "Build" && (follow || combatCam)) stopTracking();
  if (ghost) remove(ghost);
  ghost = null;
  anchor = "";
  hoverPoint = null;
  selection = inspected = pinned = hoverKey = "";
  tab = next;
  document.body.classList.remove("placing");
  html("#instructions", "");
  html("#tip", "");
  html("#notice", "");
  dirty = true;
}
function start() {
  if (!speed) notify("Orders queued · " + resumeHint());
}
function update() {
  sync();
  save();
}
function action(t, k, end) {
  const err = act(s, t, k, end, builderIDs);
  if (err && t === "Wall") {
    anchor = "";
    hoverKey = "";
    sync();
  }
  if (err) return notify(err);
  const repeat = multi && builds.includes(t);
  anchor = "";
  hoverKey = "";
  if (!repeat && !["Recruit", "Worker", "Rider"].includes(t) && !learn.includes(t)) clear();
  start();
  update();
  tone(380);
}
function select(t = "") {
  if (t && (follow || combatCam)) stopTracking();
  const crew = builderIDs;
  clear();
  if (t) builderIDs = crew;
  if (!t) return update();
  selection = t;
  ghost = building(scene, t, 0, 0, s.era, false, { irrigated: !!s.projects.Irrigation });
  ghost.visible = false;
  ghost.traverse((m) => {
    if (m.isMesh) {
      m.material = m.material.clone();
      m.material.transparent = true;
      m.material.opacity = 0.68;
      m.castShadow = false;
      m.userData.preview = true;
    }
  });
  document.body.classList.add("placing");
  html(
    "#instructions",
    '<span id="placement">' + placement("") + '</span><button data-id="cancel">Cancel ×</button>',
  );
  update();
}
function placement(k) {
  if (!selection) return "";
  if (selection === "Wall") {
    if (!k || !anchor) return "Wall · Drag a line or click both ends · 10 timber each";
    const line = wallLine(anchor, k);
    return (
      line.map((part) => blocked(s, part, "Wall")).find(Boolean) ||
      line.length + " wall segments · " + line.length * 10 + " timber"
    );
  }
  if (k && blocked(s, k, selection)) return blocked(s, k, selection);
  if (k) return label(selection) + " · " + forecast(s, k, selection);
  let hint = "Choose a plot · Shift to repeat";
  if (selection === "Outpost") hint = "Outside the wall · Gold marks new beacon sides";
  else if (selection === "Tower") hint = towerText;
  else if (selection === "Homes" || jobs.some((j) => j.site === selection))
    hint = "Gold plots boost production · Shift to repeat";
  return label(selection) + " · " + hint;
}
function hover(k, force = false) {
  if (!selection || (!force && hoverKey === k)) return;
  hoverKey = k;
  const valid = land.has(k);
  if (selection === "Wall" && anchor) {
    const line = wallLine(anchor, k);
    const invalid = line.some((part) => blocked(s, part, "Wall"));
    for (let [key, pad] of Object.entries(pads)) {
      pad.visible = line.includes(key);
      if (pad.visible) pad.material.color.setHex(invalid ? 0xf25638 : 0x7effaf);
    }
    k = line.at(-1);
  }
  ghost.visible = !!k && valid && !blocked(s, k, selection);
  if (ghost.visible) ghost.position.copy(pads[k].position);
  html("#placement", placement(hoverKey));
}
function sendFireCrew() {
  const fire = incident(s);
  if (!fire) return;
  if (response(s)) return locateFire();
  const ids = picked.slice(0, 4);
  clear();
  builderIDs = ids;
  action("Douse", fire.key);
}
function locateFire() {
  const fire = incident(s);
  if (!fire) return;
  const { x, z } = position(fire.key);
  focus(x, z);
  dist = 36;
  tilt = 0.72;
  center.y = 1.84;
}
function focus(x, z) {
  releaseView();
  center.set(x, 0, z + 2);
  dist = 57;
  angle = 0;
  tilt = 0.9;
}
const gateNames = ["North", "West", "South", "East"];
function changeGate(i) {
  toggleGate(s, i);
  notify(
    gateNames[i] + (s.gates[i] ? " gate open · Trade bonus active · Titans can enter" : " gate sealed"),
  );
  update();
}
function selectRider() {
  if (!s.rider) {
    clear("Train");
    update();
    return notify(stableAt(s) ? "Train a rider" : "Build a stable to train a rider");
  }
  if (combatCam || follow) stopTracking();
  clear("Rider");
  html("#instructions", "Click ground to ride · Shift adds stops · X lures nearby Pure Titans");
  update();
}
function sendRider(point, shift) {
  const err = ride(s, point.x, point.z, shift);
  if (err) return notify(err);
  tone(418);
  start();
  update();
}
function mountedOrder(mode) {
  const a = s.rider;
  if (!a) return selectRider();
  if (mode === "locate") {
    focus(a.x, a.z);
    dist = 22;
    tilt = 0.476;
    update();
    return;
  }
  const err = riderOrder(s, mode);
  if (err) return notify(err);
  if (mode === "lure") notify("Decoy active · Ride away from the pack");
  else if (mode === "escort") notify("Escort · Scouts deal 20% more damage within 14 m");
  else start();
  update();
}
function ordersHelp() {
  html(
    "#instructions",
    s.wing
      ? "1 for A · Z for B · Shift + Z to regroup"
      : "Click to move or attack · Shift queues a route",
  );
}
function order(mode, x, z, append) {
  const err = command(s, mode, x, z, append);
  if (err) return notify(err);
  start();
  update();
  tone(510);
}
function modal(title, content) {
  film(false);
  dialog.classList.remove("atlas");
  dialog.innerHTML =
    "<small>AGE OF TITANS</small><h2>" +
    title +
    "</h2>" +
    content +
    (s.end ? "" : '<button data-id="close">Return</button>');
  if (!dialog.open) dialog.showModal();
}
const drillKey = slot + "drills";
const medals = () => {
  try {
    const a = JSON.parse(localStorage.getItem(drillKey));
    if (Array.isArray(a)) return a.map((v) => (Number.isInteger(v) ? Math.min(3, Math.max(v, 0)) : 0));
  } catch {}
  return [];
};
function drillReport() {
  const best = medals(),
    stars = drillStars(s),
    { form, counters, dodges } = s.drill;
  if (stars > (best[form] || 0)) {
    best[form] = stars;
    try {
      localStorage.setItem(drillKey, JSON.stringify(best));
    } catch {}
  }
  if (s.drill.swarm) {
    const rating = s.end
      ? '<div class="rating" aria-label="' +
        stars +
        ' of 3 stars">' +
        "★".repeat(stars) +
        "☆".repeat(3 - stars) +
        "</div>"
      : "";
    return modal(
      s.end || "Defend the north gate",
      '<div class="drilling"><small>Swarm · Best ' +
        (best[form] || 0) +
        " / 3</small>" +
        rating +
        "<p>" +
        s.kills +
        " / " +
        drillSize * drillPacks +
        " Titans down · " +
        s.breaches +
        " inside · " +
        Math.ceil(s.time) +
        "s</p>" +
        '<p>Nine scouts. Two waves of nine. Seal the north gate, then click a skull to send the scouts. Evade with E and use ODM rush when the swarm closes in.</p><p>Clear both waves for a star. Earn a second for keeping them outside and a third for finishing within 70 seconds. Practice leaves your campaigns unchanged.</p></div><button data-id="drillAgain">Retry</button><button data-id="drillRoster">View swarm</button><button data-id="drillExit">Leave drill</button>',
    );
  }
  const f = fieldNotes[form];
  const caption = s.end
    ? '<div class="rating" aria-label="' +
      stars +
      ' of 3 stars">' +
      ("★".repeat(stars) + "☆".repeat(3 - stars)) +
      "</div><p>" +
      Math.ceil(s.time) +
      "s · " +
      s.wall +
      "% wall · " +
      s.squad.lost +
      " lost · " +
      counters +
      (counters === 1 ? " counter" : " counters") +
      " · " +
      dodges +
      (dodges === 1 ? " dodge" : " dodges") +
      "</p>"
    : "";
  modal(
    s.end || "Practice siege",
    '<div class="drilling"><small>' +
      names[form] +
      " Titan · Best " +
      (best[form] || 0) +
      " / 3</small>" +
      caption +
      "<p>" +
      f.tip +
      '</p><p>Earn a star for defeating the Titan. Earn another with a successful Q counter, and a third by dodging a hit with E and keeping every scout alive.</p><p>Training leaves all campaigns unchanged.</p></div><button data-id="drillAgain">Retry</button><button data-id="drillRoster">Pick a Titan</button><button data-id="drillExit">Leave drill</button>',
  );
}
function beginDrill(form, opener = 0) {
  if (form === "swarm") {
    switchMap(swarmPractice(s.map));
    focus(0, -39);
    angle = 0.37;
    tilt = 0.869;
    dist = 57;
    notify("Two waves of nine · Seal the north gate, then click a skull to hunt");
    return;
  }
  switchMap(practice(form, s.map, opener));
  battleCam();
  notify("Practice · Q to counter · E to dodge a hit");
}
function showGuide(key, parent) {
  return fieldGuide(dialog, s, key, parent, beginDrill, medals(), prefs.lighting);
}
function mapsDialog() {
  film(false);
  dialog.classList.add("atlas");
  dialog.innerHTML =
    '<div class="intro"><div class="crest">' +
    $("#title svg").outerHTML +
    '</div><div class="eyebrow">Real-time strategy</div><h1>Age <span>of</span> Titans</h1><div class="ribbon">Choose your battlefield</div><div class="maps">' +
    maps
      .map((v, i) => {
        let existing = loadMap(i);
        let action = existing.end
          ? "View result"
          : existing.time > 0
            ? "Resume · Lv " +
              Math.min(8, existing.wave + 1) +
              " · Day " +
              (Math.floor(existing.time / 10) + 1)
            : "Start campaign";
        return (
          '<button data-map="' +
          i +
          '" style="--art:url(' +
          [forest, frost, amber][i] +
          ')"><span class="sceneArt"></span><span class="risk">' +
          icon([Trees, Snowflake, Mountain][i]) +
          ["Standard", "Veteran", "Brutal"][i] +
          '</span><span class="mapinfo"><small>' +
          ["I", "II", "III"][i] +
          " &nbsp; / &nbsp; " +
          v.theme +
          "</small><b>" +
          v.name +
          "</b><span>" +
          [
            "Forest trails · Smaller packs",
            "Mountain passes · Extra timber",
            "Fast Titans · Double trade",
          ][i] +
          '</span><span class="opening">' +
          (existing.tour ? "Tour " + (existing.tour + 1) + " · " : "") +
          (existing.end
            ? ranks[existing.wave]
            : names[formFor(existing)] + " Titan · " + giants[formFor(existing)].height + " m") +
          "</span><strong>" +
          action +
          icon(ChevronRight) +
          "</strong></span></button>"
        );
      })
      .join("") +
    '</div><div class="foot"><button class="openGuide" data-id="folio">' +
    icon(BookOpen) +
    '3D field guide</button><button class="openGuide packLink" data-folio="swarm">' +
    icon(Skull) +
    "Swarm</button>" +
    (choosing
      ? '<p class="autosave">Campaigns save separately on this device</p>'
      : '<button data-id="close">Back to campaign</button>') +
    "</div></div>";
  if (!dialog.open) dialog.showModal();
}
function switchMap(next) {
  save();
  choosing = false;
  clear();
  dialog.close();
  dialog.classList.remove("atlas");
  for (let v of fading) remove(v.root);
  fading.length = 0;
  s = next;
  savedSpeed = 1;
  speed = s.time || s.end ? 0 : 1;
  wave = level = -1;
  bridgeView = 0;
  reset();
  biome(s.map);
  update();
  if (s.end) finish();
  else if (!s.drill)
    notify(speed
      ? (touchControls() ? "Tap" : "Click") + " Gold, Wood or Food to send an idle villager"
      : "Paused · " + resumeHint());
}
function finish() {
  if (s.drill) return drillReport();
  modal(
    s.end,
    "<p>" +
      s.wave +
      " sieges repelled · " +
      s.kills +
      " Pure Titans defeated</p>" +
      (s.hazards?.count
        ? "<p>Fires extinguished · " +
          s.hazards.saved +
          " &nbsp; Buildings lost to fire · " +
          s.hazards.lost +
          "</p>"
        : "") +
      (s.end.toLowerCase().includes("victory")
        ? '<p>Next tour · New siege order · +22% base Titan health</p><button class="primary" data-id="tour">Start tour ' +
          (s.tour + 2) +
          "</button>"
        : "") +
      '<button data-id="new">Restart this map</button><button data-id="maps">Choose map</button>',
  );
}
function followScouts() {
  if (follow) {
    stopTracking();
    hud();
    return;
  }
  track("follow");
  tilt = inclination(s);
  dist = chaseDistance = 25;
  const q = activeTeam(s);
  center.set(q.x, viewHeight(s), q.z);
  angle = bearing(q);
  hud();
}
function battleCam() {
  if (s.peace) return;
  clear();
  if (combatCam && !lens) stopTracking();
  else {
    track("combat");
    dist = siegeDistance(wave);
  }
  update();
}
function combatLens() {
  if (lens) {
    const previous = lens.before;
    restoreView(previous);
    if (!combatCam && !follow) returnView = null;
  } else {
    const target = activeTeam(s).target || (!s.peace ? -1 : teams(s).find((q) => q.target)?.target);
    if (!target) return notify("Engage a Titan to use the close camera");
    if (overviewRestore) overview();
    clear();
    const prev = snapshot();
    track("combat");
    lens = new CloseUp(target, prev);
    if (!cinematic)
      notify(
        matchMedia("(pointer:coarse)").matches
          ? "Tap the camera again to return"
          : "J returns · K slows time · Alt + drag to orbit",
      );
  }
  hud();
}
function change(v) {
  if (v) savedSpeed = v;
  speed = v;
  if (v) html("#notice", "");
  update();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { id, t, tab: next, gate, map: index, cancel: refund } = b.dataset;
  if (id === "folio" || id === "profile" || b.dataset.folio !== undefined) {
    const parent = dialog.classList.contains("atlas")
      ? mapsDialog
      : dialog.querySelector(".campaign")
        ? campaignReport
        : () => {};
    return showGuide(id === "profile" ? String(wave) : b.dataset.folio || "all", parent);
  }
  if (id === "drillReport" && s.drill) return drillReport();
  if (id === "drillRoster" && s.drill)
    return showGuide(s.drill.swarm ? "swarm" : String(s.drill.form), drillReport);
  if (id === "drillAgain" && s.drill)
    return beginDrill(s.drill.swarm ? "swarm" : s.drill.form, s.drill.opener);
  if (id === "drillExit" && s.drill) {
    choosing = true;
    speed = 0;
    return mapsDialog();
  }
  if (index !== undefined) return switchMap(loadMap(+index));
  if (b.dataset.formation) return troopOrder(b.dataset.formation);
  if (b.dataset.squad) return chooseSquad(b.dataset.squad);
  if (refund) return (cancel(s, +refund), update());
  const { harvest: site, resource, step } = b.dataset;
  if (b.dataset.chore) return selectCrew(b.dataset.chore, e.shiftKey);
  if (site) return directOrder(site);
  if (id === "trade") return openTrade();
  if (b.dataset.give) {
    const { give, get } = b.dataset;
    const msg = swap(s, give, get);
    if (msg) return notify(msg);
    notify(
      "Market · −" + lotSize + " " + resourceNames[give] + " · +" + quote(s) + " " + resourceNames[get],
    );
    update();
    return;
  }
  if (resource) return resource === "units" ? nextIdle(true) : harvest(resource);
  if (id === "stop") return directOrder(null);
  if (id === "goals" || step === "goals") return goals();
  if (id === "beacons") {
    const err = beaconOrder(s);
    if (err) return notify(err);
    dialog.close();
    update();
    return notify("Beacons lit · Hold three sides");
  }
  if (step === "drillAction" && s.drill) {
    const q = s.squad,
      tip = drillHint(s);
    if (tip.includes(" · E")) return dodge();
    if (tip.includes("ODM")) {
      const msg = rush(s);
      if (msg) notify(msg);
      return update();
    }
    if (s.drill.swarm && s.gates[0]) return changeGate(0);
    if (q.rest) return notify("Squad returning to HQ");
    if (s.drill.swarm) {
      if (!s.pures.length) return order("guard");
      return hunt();
    }
    return counterOrder();
  }
  if (step) {
    if (kinds.includes(step)) return harvest(step);
    if (step === "hunt") return hunt();
    if (step === "Research") {
      clear("Research");
      return update();
    }
    return select(step);
  }
  if (b.dataset.horse) return mountedOrder(b.dataset.horse);
  if (next === "Rider" && tab !== "Rider") return selectRider();
  if (id === "evade") return dodge();
  if (next) {
    clear(tab === next ? "" : next);
    if (tab === "Scouts") ordersHelp();
    if (tab === "Gates") html("#instructions", "Crews use small doors · Trade gates let Titans in");
    return update();
  }
  if (gate !== undefined) return changeGate(+gate);
  if (id === "seal") {
    gates.forEach((_, i) => {
      if (s.gates[i]) toggleGate(s, i);
    });
    notify("All gates sealed");
    return update();
  }
  if (id === "overview") return overview();
  if (t) {
    if (t === "Wall" && pinned) {
      const first = pinned;
      select(t);
      anchor = first;
      return hover(first, true);
    }
    if (builds.includes(t) && !pinned) return select(t);
    action(t, pinned || inspected || undefined);
    return;
  }
  if (!id && !b.dataset.promotion) return;
  if (["0", "0.25", "1", "3"].includes(id)) return change(+id);
  if (id === "close") {
    dialog.close();
    dialog.classList.remove("atlas");
    if (s.end) finish();
    return;
  }
  if (id === "maps") {
    save();
    return mapsDialog();
  }
  if (id === "tour" && s.end.toLowerCase().includes("victory"))
    return switchMap(fresh(s.map, s.tour + 1));
  if (id === "campaign") return campaignReport();
  if (b.dataset.promotion) {
    const err = promote(s, b.dataset.promotion);
    if (err) return notify(err);
    dialog.close();
    update();
    return notify(veteranPerks[b.dataset.promotion][0] + " active");
  }
  if (id === "tactic") return counterOrder();
  if (id === "new") return switchMap(fresh(s.map, s.tour));
  if (id === "restart")
    return modal(
      "Restart " + maps[s.map].name + "?",
      '<p>Only this campaign will be replaced.</p><button data-id="new">Start over</button>',
    );
  if (id === "sendCrew") return sendFireCrew();
  if (id === "hazards" && !s.drill && !s.end) {
    setHazards(s, !s.hazards?.enabled);
    b.setAttribute("aria-pressed", String(s.hazards.enabled));
    b.querySelector("strong").textContent = s.hazards.enabled ? "On" : "Off";
    return update();
  }
  if (b.dataset.option && Object.hasOwn(prefs, b.dataset.option)) {
    const key = b.dataset.option;
    prefs[key] = !prefs[key];
    wild.visible(prefs.nature);
    try {
      localStorage.setItem(prefsKey, JSON.stringify(prefs));
    } catch {}
    b.setAttribute("aria-pressed", String(prefs[key]));
    b.querySelector("strong").textContent = prefs[key] ? "On" : "Off";
    return;
  }
  if (id === "film") {
    dialog.close();
    return film(true);
  }
  if (id === "settings") {
    const choices = Object.entries(viewOptions)
      .map(
        ([key, [name, hint]]) =>
          '<button data-id="option" data-option="' +
          key +
          '" aria-pressed="' +
          prefs[key] +
          '"><span>' +
          name +
          "<small>" +
          hint +
          "</small></span><strong>" +
          (prefs[key] ? "On" : "Off") +
          "</strong></button>",
      )
      .join("");
    return modal(
      s.drill ? "Practice siege" : eras[s.era] + " age",
      (s.drill
        ? ""
        : "<p>" +
          s.kills +
          " Pure Titans defeated · " +
          territory(s) +
          "/3 outposts · ODM level " +
          (s.tier + 1) +
          "</p>") +
        '<div class="viewOptions">' +
        choices +
        (s.drill || s.end
          ? ""
          : '<button data-id="hazards" aria-pressed="' +
            !!s.hazards?.enabled +
            '"><span>Storms &amp; fires<small>Optional for this campaign · Send crews between sieges</small></span><strong>' +
            (s.hazards?.enabled ? "On" : "Off") +
            "</strong></button>") +
        '</div><p>Hide controls for a clear view with <kbd>H</kbd>. Press it again or click the scene to return.</p><button data-id="film">Hide controls</button>' +
        (s.drill
          ? '<button data-id="drillReport">Practice options</button>'
          : '<button data-id="maps">Choose map</button><button data-id="restart">Restart</button>'),
    );
  }
  if (id === "guide")
    return modal(
      "Field manual",
      `
    <div class="manual">
    <details open><summary>Start a settlement</summary>
      <p>Click <b>Wood</b> twice, then <b>Gold</b> and <b>Food</b>. Each click sends an idle villager. The first load arrives when someone carries it to storage.</p>
      <p>Press <kbd>B</kbd> and place a mill beside a grove. Build an academy near homes to earn knowledge. Press <kbd>T</kbd> to train scouts and villagers, <kbd>Y</kbd> to trade at the market.</p>
    </details>
    <details><summary>Command villagers</summary>
      <p>Press <kbd>V</kbd> to group villagers by chore. Click <b>Wood ×3</b> to select all three woodcutters. Click a resource to reassign them or click the same crew again to deselect it. Shift-click to combine crews.</p>
      <p>Click a villager or their number on the map to select them. <b>Wood 1/3</b> means one of three woodcutters is selected. Shift-click to add people or Shift-drag a box. Period selects one idle worker. Ctrl + Period selects all idle workers.</p>
      <p>Right-click ground to move or a resource to gather. Shift queues stops and a final gathering job. Follow the turquoise trail to work and the gold trail to storage. Select the keep and right-click a resource to rally new workers.</p>
      <p>Ctrl + 3–9 saves the selection. Tap the number to recall the group, twice to center the camera.</p>
    </details>
    <details><summary>Split your scouts</summary>
      <p>With at least four scouts press <kbd>Z</kbd> to split and select squad B. Use <kbd>1</kbd> for A or <kbd>Z</kbd> for B. Each squad can follow a separate route, fight or guard the city. New scouts join the squad selected when training starts.</p>
      <p>Press <kbd>Q</kbd> to counter with an engaged squad. <kbd>E</kbd> dodges with each engaged squad that has gas and a ready dodge. Shift + Z sends B to rejoin A.</p>
    </details>
    <details><summary>Build, repair and expand</summary>
      <p>Choose up to four workers for faster construction. Open <kbd>B</kbd> and click a free plot. Hold Shift as you place buildings to keep building. Drag a line for a wall.</p>
      <p>Gold plots boost production or mark a new beacon side. Hover to see total extra income. The solid tower ring covers Pure Titans, the dashed ring covers special Titans.</p>
      <p>Click a red skull to clear land outside. Build outposts to drop off cargo nearby and press <kbd>R</kbd> to research or advance. Each age upgrades existing homes.</p>
      <p>Right-click a damaged rampart or ruined lot with a crew selected. Click <b>Repair</b> to send up to four selected villagers or one available builder for 25 wood. The striped bar shows how much the crew can restore. If paused, press Space to resume. Opening gates with <kbd>F</kbd> improves trade and lets roaming Titans in.</p>
    </details>
    <details><summary>Scouts and special Titans</summary>
      <p>Enable Storms &amp; fires in Settings for this campaign. Click the flame marker to send a crew. A selected group of up to four villagers can put the fire out faster. After 40 seconds the building becomes a ruin.</p>
      <p>Press <kbd>1</kbd> and click to move or attack. Shift adds waypoints. Use <kbd>C</kbd> to follow, <kbd>G</kbd> to recover at HQ. Build a stable and train a rider. <kbd>2</kbd> commands the rider and <kbd>X</kbd> drops a decoy.</p>
      <p>Press <kbd>Q</kbd> to intercept an approaching Titan. Wait for the green cue, then press <kbd>Q</kbd> to interrupt the special attack. Use ODM rush during the six seconds of exposure. Press <kbd>E</kbd> just before a hit to dodge.</p>
      <p>Press <kbd>L</kbd> to see your rank and claim promotions. The 3D field guide <kbd>I</kbd> lets you practice each fight separately.</p>
    </details>
    <details><summary>Camera and time</summary>
      <p>Drag or use WASD to pan. Scroll or pinch to zoom. Alt + drag rotates or tilts the view. Click the minimap to jump, right-click to order. <kbd>M</kbd> toggles the whole map. Home centers the city. Toggle follow with <kbd>C</kbd> or the battle camera button to return to your previous spot. <kbd>J</kbd> frames the Titan up close. Scroll to zoom or Alt + drag to orbit. <kbd>K</kbd> toggles quarter speed. <kbd>H</kbd> hides the controls.</p>
      <p>Space pauses and resumes. Give orders while paused. Every map saves independently in this browser.</p>
    </details>
    </div><button data-id="goals">Campaign objectives</button><button data-id="folio">3D field guide</button>`,
    );
  if (id === "sound") {
    sound = score.toggle();
    if (!score.ctx) notify("Sound is unavailable in this browser");
  }
  if (id === "cancel") return select();
  if (id === "goal") {
    if (s.drill?.swarm && !s.pures.length) return order("guard");
    if (s.pures.some((p) => !outer(p))) {
      const invader = s.pures.find((p) => !outer(p));
      order("focus", invader.id);
      focus(invader.x, invader.z);
      return;
    }
    if (!s.peace) {
      if (["guard", "boss"].includes(activeTeam(s).mode)) return battleCam();
      return order("boss");
    }
    if (incident(s)) return locateFire();
    if (activeTeam(s).target && !s.cooldown) {
      rush(s);
      return update();
    }
    if (activeTeam(s).rest || activeTeam(s).target) return followScouts();
    if (s.wave === 7 && territory(s) < 3) return select("Outpost");
    if (s.pures.length) return hunt();
    if (territory(s) < 3) return select("Outpost");
    clear("Train");
    return update();
  }
  if (id === "sweep") return hunt();
  if (id === "guard") return order("guard");
  if (id === "intercept") return order("boss");
  if (id === "find") followScouts();
  if (id === "repair") return dispatchRepair();
  if (id === "repairSite") {
    if (!speed && !s.end) return change(savedSpeed);
    const job = s.tasks.find((j) => j.type === "Repair");
    const worker = job && s.people.find((w) => w.task === job.id);
    if (worker) locateBuilder(worker);
    return;
  }
  if (
    id === "launch" &&
    (!["guard", "boss"].includes(activeTeam(s).mode) || (!activeTeam(s).target && !s.cooldown))
  )
    return order("boss");
  else if (id === "launch" || id === "order") {
    let err = rush(s);
    if (err) notify(err);
  }
  if (id === "battle") return battleCam();
  if (id === "lens") return combatLens();
  if (id === "reset") {
    clear();
    reset();
  }
  if (id === "rotate") {
    releaseView();
    angle += Math.PI / 4;
  }
  if (id === "view") {
    releaseView();
    if (tilt > 0.99) {
      tilt = 0.78;
      center.y = 1;
      dist = 68;
    } else if (tilt > 0.45) {
      tilt = 0.28;
      center.y = 9;
      dist = 74;
    } else {
      tilt = 1.44;
      center.y = 0;
      dist = 80;
    }
  }
  if (id === "in" || id === "out") zoom(id === "in" ? 0.79 : 1.26);
  update();
});
$("#items").onpointerover = (e) => {
  const t = e.target.closest("button")?.dataset.t;
  html("#tip", t ? plans[t][5] + " · " + Math.ceil(cost(s, t)[4]) + "s" : "");
};
$("#items").onpointerleave = () => html("#tip", "");
dialog.oncancel = (e) => {
  if (s.end || choosing) e.preventDefault();
  else dialog.classList.remove("atlas");
};

const packs = new Map(),
  sites = new Map(),
  fading = [];
const flag = document.createElement("button");
flag.id = "flag";
flag.dataset.squad = "A";
const wingFlag = marker("wingFlag");
wingFlag.dataset.squad = "B";
flag.innerHTML = icon(Navigation) + " Scouts";
$("#markers").append(flag);
function marker(className, click) {
  const el = document.createElement("button");
  el.className = className;
  if (click) el.onclick = click;
  $("#markers").append(el);
  return el;
}
function project(el, x, y, z, show = true) {
  el.hidden = !show;
  if (!show) return;
  const p = new V(x, y, z).project(camera);
  el.hidden = p.z > 1 || Math.abs(p.x) > 0.99 || Math.abs(p.y) > 0.99;
  if (!el.hidden) {
    const left = ((p.x + 1) * innerWidth) / 2,
      top = ((1 - p.y) * innerHeight) / 2;
    el.style.transform = "translate(" + left + "px," + top + "px) translate(-50%,-50%)";
    return p.set(left, top, p.z);
  }
}
function syncField() {
  for (const [id, v] of packs)
    if (!s.pures.includes(v.p)) {
      if (v.p.hp <= 0) {
        fading.push(collapse(v.g, -1, v.p.h));
        tone(155);
      } else remove(v.g.root);
      v.el.remove();
      packs.delete(id);
    }
  for (const p of s.pures)
    if (!packs.has(p.id)) {
      let el = marker("pack", () => {
        clear("Scouts");
        ordersHelp();
        order("focus", p.id);
      });
      el.oncontextmenu = (e) => {
        e.preventDefault();
        if (selection) return select();
        if (tab === "Rider") return sendRider(p, e.shiftKey);
        el.click();
      };
      el.dataset.pure = p.id;
      const type = strain(p);
      el.title = type.name + " · " + p.h + " m · " + type.gait + " · Hunt this pack";
      el.setAttribute("aria-label", "Hunt " + type.name + " " + p.id);
      el.innerHTML = icon(Skull) + "<i><b></b></i>";
      const far =
        !combatCam &&
        !follow &&
        Math.hypot(camera.position.x - p.x, camera.position.y - (p.y || 0), camera.position.z - p.z) >
          Math.max(53, p.h * 8.6);
      packs.set(p.id, { p, el, g: pureTitan(p, far) });
    }
  for (const [id, v] of sites)
    if (!s.tasks.includes(v.j)) {
      remove(v.g);
      v.crew.forEach((a) => remove(a.root));
      v.pieces.forEach(remove);
      v.el.remove();
      sites.delete(id);
    }
  for (const j of s.tasks)
    if (j.crew && !sites.has(j.id)) {
      const pos = j.key ? pads[j.key].position : { x: j.zone?.x || 0, z: -22 };
      const g = j.type === "Douse" ? group(scene, pos.x, 0, pos.z) : scaffold(pos.x, pos.z, !j.key);
      const pieces = (j.line || []).map((k) => building(scene, "Wall", position(k).x, position(k).z));
      const crew = (j.builders || [j.builder]).map(() => artisan());
      sites.set(j.id, {
        pieces,
        crew,
        j,
        g,
        el: marker("task", () =>
          notify(crew.length + " builder" + (crew.length === 1 ? "" : "s") + " · " + remaining(j)),
        ),
      });
    }
}
let falling = null;
const shadowField = contacts(scene);
const crackField = damageMarks(walls[0], doors[0]);
let plots = {},
  pads = {},
  scouts = [],
  particles = [];
for (const [key, { x, z }] of land) {
  let pad = box(scene, 0x8ae8a5, x * 6, 0.126, z * 6, 5.22, 0.05, 5.22);
  pad.material = new T.MeshBasicMaterial({
    color: 0x7effaf,
    transparent: true,
    opacity: 0.39,
    depthWrite: false,
  });
  pad.castShadow = false;
  pads[key] = pad;
}
const drawStreets = streets(scene);
const rangeView = coverage(scene);
function sync() {
  let cityChanged = false;
  clearLand(new Set([...Object.keys(s.plots), ...s.tasks.flatMap((j) => j.line || [j.key])]));
  for (let [k, m] of Object.entries(pads)) {
    let t = s.plots[k],
      p = plots[k];

    m.visible = k === pinned || (!!selection && !blocked(s, k, selection));
    if (m.visible) {
      m.userData.favored = !!selection && favored(s, k, selection);
      m.material.color.setHex(m.userData.favored ? 0xffc05a : 0x7effaf);
      m.material.opacity = m.userData.favored ? 0.56 : 0.39;
    }
    const level = s.era,
      richness =
        t === "Ore" ? Math.ceil((5 * (s.veins[k] || 0)) / (outer(m.position) ? 1200 : 480)) / 5 : 1,
      irrigated = t === "Farm" && !!s.projects.Irrigation,
      state = level + ":" + !!s.broken[k] + ":" + richness + ":" + irrigated;
    if ((!t && !p) || (p?.t === t && state === p.state)) continue;
    cityChanged = true;
    if (p) {
      p.signal?.remove();
      remove(p.g);
      delete plots[k];
    }
    if (t)
      plots[k] = {
        t,
        state,
        signal: t === "Outpost" && !s.broken[k] ? marker("signal", () => inspect(k)) : null,
        g: building(scene, t, m.position.x, m.position.z, level, s.broken[k], { richness, irrigated }),
      };
  }
  if (cityChanged) drawStreets(plots);
  if (selection) hover(hoverKey, true);
  if (wave !== formFor(s) || s.wave !== level) {
    if (falling) {
      remove(falling.root);
      falling = null;
    }
    if (enemy) {
      if (wave >= 0 && s.wave === level + 1) {
        falling = collapse(enemy, wave, giants[wave].height);
        let banner = document.createElement("div");
        banner.className = "won panel";
        banner.innerHTML =
          "<small>LEVEL " +
          s.wave +
          " SECURED</small><h2>" +
          names[wave] +
          " Titan defeated</h2>+105 gold · +45 timber · +10 knowledge";
        document.body.append(banner);
        setTimeout(() => banner.remove(), 3100);
        tone(530);
      } else remove(enemy.root);
    }
    wave = formFor(s);
    level = s.wave;
    previousStrikes = s.strikes;
    enemy = titan(wave, route[wave], -32);
  }

  syncField();
  while (scouts.length < s.scouts) scouts.push(scout());
  hud();
  dirty = false;
  drawMap();
}
const wisps = atmosphere(scene);
const mist = document.createElement("canvas");
mist.width = mist.height = 96;
let mc = mist.getContext("2d"),
  grad = mc.createRadialGradient(48, 48, 0, 48, 48, 48);
grad.addColorStop(0, "#fff");
grad.addColorStop(0.48, "#ffffff60");
grad.addColorStop(1, "#fff0");
mc.fillStyle = grad;
mc.fillRect(0, 0, 96, 96);
const vapor = new T.CanvasTexture(mist);
for (let i = 0; i < 52; i++) {
  let p = new T.Sprite(
    new T.SpriteMaterial({ map: vapor, color: i < 30 ? 0xfff7e5 : i % 2 ? 0xff8e22 : 0x3b3431 }),
  );
  scene.add(p);
  p.castShadow = false;
  p.material = p.material.clone();
  p.material.transparent = true;
  p.material.depthWrite = false;
  particles.push(p);
}
const center = new V(),
  pointer = new T.Vector2(),
  ray = new T.Raycaster(),
  keys = {};
let angle,
  tilt,
  dist,
  drag,
  chaseDistance = 25;
function snapshot() {
  return { center: center.clone(), tilt, dist, angle, follow, combatCam, lowerView, lens };
}
function restoreView(prev) {
  center.copy(prev.center);
  ({ tilt, dist, angle, follow, combatCam, lowerView, lens } = prev);
}
function releaseView() {
  lowerView = lowerView || follow || combatCam;
  overviewRestore = returnView = null;
  follow = combatCam = false;
  lens = null;
}
function track(mode) {
  if (overviewRestore) overview();
  if (!follow && !combatCam) returnView = snapshot();
  lowerView = false;
  follow = mode === "follow";
  combatCam = mode === "combat";
  lens = null;
}
function stopTracking() {
  if (returnView) restoreView(returnView);
  else reset();
  returnView = null;
}
function reset() {
  releaseView();
  lowerView = false;
  center.set(0, 0, 0);
  angle = 0;
  tilt = 0.965;
  dist = 116;
}
function overview() {
  if (overviewRestore) {
    restoreView(overviewRestore);
    overviewRestore = null;
    if (combatCam && s.peace && !lens) stopTracking();
  } else {
    overviewRestore = snapshot();
    lowerView = follow = combatCam = false;
    lens = null;
    center.set(0, 0, -3);
    angle = 0;
    tilt = 1.41;
    dist = 232;
  }
  drawMap();
  hud();
}
reset();
const floorPlane = new T.Plane(new V(0, 1, 0), -0.15);
function floorAt(x, y) {
  pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
  ray.setFromCamera(pointer, camera);
  return ray.ray.intersectPlane(floorPlane, new V());
}
function keyAt(x, y) {
  let p = floorAt(x, y);
  return p ? [Math.round(p.x / 6), Math.round(p.z / 6)].join() : "";
}
function constrain() {
  center.x = T.MathUtils.clamp(center.x, -68, 68);
  center.z = T.MathUtils.clamp(center.z, -76, 66);
}
function zoom(v) {
  if (overviewRestore) releaseView();
  if (lens) {
    lens.zoom = T.MathUtils.clamp(lens.zoom * v, 0.427, 2.67);
    return;
  }
  if (follow) chaseDistance = T.MathUtils.clamp(chaseDistance * v, 15, 236);
  dist = T.MathUtils.clamp(dist * v, 15, 236);
}
function zoomAt(factor, x, y) {
  const a = floorAt(x, y),
    d = dist;
  zoom(factor);
  if (a && a.length() < 130 && !combatCam && !follow) {
    let h = center.y;
    center.lerp(a, 1 - dist / d);
    center.y = h;
    constrain();
  }
  drawMap();
}
canvas.onwheel = (e) => {
  e.preventDefault();
  const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
  zoomAt(Math.exp(delta * (e.ctrlKey ? 0.009 : 0.0012)), e.clientX, e.clientY);
};

canvas.oncontextmenu = (e) => {
  e.preventDefault();
  if (cinematic) return;
  if (selection) {
    select();
    return;
  }
  issueAt(e);
};
function plotHit(hit) {
  let mesh = hit?.object;
  while (mesh && mesh.parent !== scene) mesh = mesh.parent;
  return mesh && Object.keys(plots).find((key) => plots[key].g === mesh);
}
function siteAt(p) {
  const k = [Math.round(p.x / 6), Math.round(p.z / 6)].join();
  const hits = ray.intersectObjects(Object.values(plots).map((item) => item.g));
  const first = hits[0] && plotHit(hits[0]);
  return yields[at(s, first || k)] ? first || k : null;
}
function issueAt(e) {
  const point = floorAt(e.clientX, e.clientY);
  if (!point) return;
  if (tab === "Rider" && s.rider) return sendRider(point, e.shiftKey);
  const site = siteAt(point);
  if (inspected === "0,0" && site) return directOrder(site, true);
  if (picked.length) {
    const key = keyAt(e.clientX, e.clientY);
    const onWall =
      Math.abs(Math.max(Math.abs(point.x), Math.abs(point.z)) - 27) < 2.1 ||
      ray.intersectObjects(walls.filter((o) => o.visible)).length;
    if (incident(s)) {
      const hit = ray.intersectObjects(Object.values(plots).map((item) => item.g))[0];
      if (burning(s, hit ? plotHit(hit) : key)) return sendFireCrew();
    }
    if (onWall && s.wall < 100 && !s.broken[key]) return dispatchRepair();
    if (s.broken[key]) {
      const ids = [...picked];
      clear();
      builderIDs = ids;
      return action("Restore", key);
    }
    return directOrder(site || { x: point.x, z: point.z }, false, e.shiftKey);
  }
  const targets = [...packs.values()]
    .map(({ g, p }) => ({ p, d: ray.intersectObject(g.root)[0]?.distance ?? Infinity }))
    .sort((a, b) => a.d - b.d);
  if (Number.isFinite(targets[0]?.d)) return order("focus", targets[0].p.id);
  if (!s.peace && ray.intersectObject(enemy.root).length) return order("boss");
  order("move", point.x, point.z, e.shiftKey);
}
const marquee = document.createElement("div");
marquee.id = "marquee";
marquee.hidden = true;
document.body.append(marquee);
const touches = new Map();
const separation = () => {
  const [a, b] = touches.values();
  return Math.max(2, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
};
let pinch = 0,
  edge = null;
document.addEventListener("pointermove", (e) => {
  edge =
    e.pointerType === "mouse" && !e.buttons && e.target === canvas
      ? { x: e.clientX, y: e.clientY }
      : null;
});
document.addEventListener("pointerout", (e) => {
  if (!e.relatedTarget) edge = null;
});
canvas.onpointerdown = (e) => {
  if (e.button !== 0 && e.button !== 1) return;
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === "touch") {
    touches.set(e.pointerId, e);
    if (touches.size > 1) {
      pinch = separation();
      drag = null;
      marquee.hidden = true;
      return;
    }
  }
  const line = e.button === 0 && !e.altKey && selection === "Wall";
  drag = {
    x: e.clientX,
    y: e.clientY,
    active: false,
    boxSelect: !cinematic && e.shiftKey && e.button === 0 && !e.altKey && !selection,
    rotate: e.altKey,
    pan: e.button === 1,
    line,
    from: anchor || keyAt(e.clientX, e.clientY),
  };
};
window.addEventListener("pointerup", () => (multi = false));
canvas.onpointercancel = () => {
  touches.clear();
  pinch = 0;
  edge = null;
  drag = null;
  marquee.hidden = true;
};
canvas.onpointermove = (e) => {
  if (touches.has(e.pointerId)) {
    touches.set(e.pointerId, e);
    if (pinch && touches.size === 2) {
      const [a, b] = touches.values(),
        length = separation();
      zoomAt(pinch / length, (a.clientX + b.clientX) * 0.5, (a.clientY + b.clientY) * 0.5);
      pinch = length;
      return;
    }
  }
  hoverPoint = [e.clientX, e.clientY];
  if (!drag) {
    if (selection) hover(keyAt(e.clientX, e.clientY));
    return;
  }
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!drag.active && Math.hypot(dx, dy) < 4) return;
  drag.active = true;
  if (drag.boxSelect) {
    marquee.hidden = false;
    Object.assign(marquee.style, {
      left: Math.min(drag.x, e.clientX) + "px",
      top: Math.min(drag.y, e.clientY) + "px",
      width: Math.abs(dx) + "px",
      height: Math.abs(dy) + "px",
    });
    return;
  }
  if (drag.line) {
    anchor = drag.from;
    return hover(keyAt(e.clientX, e.clientY), true);
  }
  if (drag.rotate && lens) {
    lens.orbit -= dx * 0.006;
    lens.tilt = T.MathUtils.clamp(lens.tilt + dy * 0.005, -0.596, 1.372);
    drag.x = e.clientX;
    drag.y = e.clientY;
    return;
  }
  releaseView();
  if (drag.rotate) {
    lowerView = false;
    angle -= dx * 0.006;
    tilt = T.MathUtils.clamp(tilt + dy * 0.005, 0.22, 1.5);
    drag.x = e.clientX;
    drag.y = e.clientY;
    return;
  }
  let a = floorAt(drag.x, drag.y),
    b = floorAt(e.clientX, e.clientY);
  if (a && b && tilt > 0.2 && Math.max(a.length(), b.length()) < 180) center.add(a.sub(b));
  else {
    let speed = dist * 0.0012;
    center.x -= speed * (dx * Math.cos(angle) + dy * Math.sin(angle));
    center.z -= speed * (dy * Math.cos(angle) - dx * Math.sin(angle));
  }
  drag.x = e.clientX;
  drag.y = e.clientY;
  constrain();
  drawMap();
};
canvas.onpointerup = (e) => {
  if (touches.delete(e.pointerId) && pinch) {
    if (touches.size === 0) pinch = 0;
    return;
  }
  if (!drag) return;
  let click = !drag.active && !drag.pan && !drag.rotate;
  if (drag.boxSelect && drag.active) {
    const r = marquee.getBoundingClientRect();
    marquee.hidden = true;
    drag = null;
    const ids = s.people
      .filter((w) => {
        if (w.state === "build") return false;
        const n = new V(w.x, 1, w.z).project(camera);
        const x = ((n.x + 1) * innerWidth) / 2,
          y = ((1 - n.y) * innerHeight) / 2;
        return n.z <= 1 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      })
      .map((w) => w.id);
    if (ids.length) return pickPeople(ids);
    return notify("Drag around villagers to select them");
  }
  const line = drag.line && drag.active;
  drag = null;
  if (line) {
    multi = e.shiftKey;
    return action("Wall", anchor, keyAt(e.clientX, e.clientY));
  }
  if (!click) {
    hud();
    return;
  }
  if (cinematic) return film(false);
  multi = e.shiftKey;
  let k = keyAt(e.clientX, e.clientY);

  if (tab === "Rider" || tab === "Scouts") return issueAt(e);
  if (!selection) {
    const point = floorAt(e.clientX, e.clientY);
    if (point) {
      if (s.rider && ray.intersectObject(rider.root).length) return selectRider();
      const w = s.people.find(
        (w, i) => w.state !== "build" && laborers[i] && ray.intersectObject(laborers[i].root).length,
      );
      if (w) return pickPeople([w.id], e.shiftKey);
      const site = siteAt(point);
      if (site && (picked.length || natural.includes(s.plots[site])))
        return directOrder(site, false, e.shiftKey);
      if (picked.length) return directOrder({ x: point.x, z: point.z }, false, e.shiftKey);
    }
  }
  if (!selection) {
    let hits = ray.intersectObjects(Object.values(plots).map((p) => p.g));
    if (hits.length) k = plotHit(hits[0]) || k;
    if (!hits.length) {
      for (let v of packs.values())
        if (ray.intersectObject(v.g.root).length) return order("focus", v.p.id);
      if (!s.peace && ray.intersectObject(enemy.root).length) return order("boss");
    }
  }
  inspect(k);
};
function inspect(k) {
  const lot = land.get(k);
  if (selection) {
    if (!lot) return notify("Choose clear ground");
    if (selection === "Wall") {
      if (!anchor) {
        anchor = k;
        return hover(k, true);
      }
      return action("Wall", anchor, k);
    }
    return action(selection, k);
  }
  clear();
  if (!lot) return update();
  if (s.plots[k]) inspected = k;
  else if (!blocked(s, k, "Farm")) {
    pinned = k;
    tab = "Build";
    html("#instructions", "Choose a building for this plot");
  }
  update();
}
onkeydown = (e) => {
  if (dialog.open) return;
  if (!e.repeat && !cinematic && /^Digit[3-9]$/.test(e.code) && !e.altKey && !e.metaKey)
    return controlGroup(e);
  if ((e.ctrlKey || e.metaKey) && e.code !== "Period") return;
  keys[e.code] = 1;
  if (e.repeat) return;
  if (e.code === "KeyH" || (cinematic && e.code === "Escape")) return film(!cinematic);
  if (cinematic && !["KeyM", "Space", "Home", "KeyC", "KeyQ", "KeyE", "KeyJ", "KeyK"].includes(e.code))
    return;
  if (e.code === "Digit1") return chooseSquad("A");
  if (e.code === "KeyZ" && !s.drill) return e.shiftKey ? troopOrder("merge") : chooseSquad("B");
  const shortcut = {
    KeyB: "Build",
    KeyT: "Train",
    KeyR: "Research",
    KeyF: "Gates",
    KeyV: "Villagers",
  }[e.code];
  if (shortcut) $("nav [data-tab=" + shortcut + "]").click();
  if (e.code === "Space") {
    e.preventDefault();
    change(speed ? 0 : savedSpeed);
  }
  if (e.code === "Period") {
    e.preventDefault();
    nextIdle(e.ctrlKey || e.metaKey);
  }
  if (e.code === "Slash" && e.shiftKey) {
    e.preventDefault();
    return $('[data-id="guide"]').click();
  }
  if (e.code === "KeyI") return showGuide(s.peace ? "all" : String(wave), () => {});
  if (e.code === "Digit2") return selectRider();
  if (e.code === "KeyY" && !e.metaKey && !e.ctrlKey) return openTrade();
  if (e.code === "KeyX") return mountedOrder("lure");
  if (e.code === "KeyQ") counterOrder();
  if (e.code === "KeyL") campaignReport();
  if (e.code === "KeyE") dodge();
  if (e.code === "KeyC") return followScouts();
  if (e.code === "KeyJ") return combatLens();
  if (e.code === "KeyK") {
    if (speed) return change(speed === 0.25 ? 1 : 0.25);
    savedSpeed = savedSpeed === 0.25 ? 1 : 0.25;
    notify(savedSpeed === 0.25 ? "Paused · Resume at ¼ speed" : "Paused · Resume at normal speed");
    return;
  }
  if (e.code === "KeyM") overview();
  if (e.code === "Home") reset();
  if (e.code === "KeyG") order("guard");
  if (e.code === "Escape") {
    marquee.hidden = true;
    drag = null;
    select();
  }
};
onkeyup = (e) => (keys[e.code] = 0);
onblur = () => {
  canvas.onpointercancel();
  for (let k in keys) keys[k] = 0;
  save();
};
onpagehide = save;
let map = $("#map canvas"),
  ctx = map.getContext("2d");

const coords = (e) => ({
  x: (e.offsetX / map.clientWidth - 0.5) * 164,
  z: (e.offsetY / map.clientHeight - 0.5) * 164,
});
function travel(e) {
  const { x, z } = coords(e);
  if (overviewRestore) overview();
  if (combatCam || follow) stopTracking();
  center.set(x, 0, z);
  constrain();
  drawMap();
}
map.onpointerdown = (e) => {
  if (e.button === 0) {
    map.setPointerCapture(e.pointerId);
    travel(e);
  }
};
map.onpointermove = (e) => {
  if (map.hasPointerCapture(e.pointerId)) travel(e);
};
map.oncontextmenu = (e) => {
  e.preventDefault();
  const p = coords(e);
  if (picked.length) return directOrder(p, false, e.shiftKey);
  if (tab === "Rider" && s.rider) return sendRider(p, e.shiftKey);
  order("move", p.x, p.z, e.shiftKey);
};
function drawMap() {
  ctx.fillStyle = ["#2e443b", "#718187", "#60442c"][s.map];
  ctx.fillRect(0, 0, 240, 240);
  ctx.save();
  ctx.translate(120, 120);
  ctx.scale(240 / 164, 240 / 164);
  function dot(x, z, color, size = 3) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, z, size, 0, 7);
    ctx.fill();
  }
  for (let k of land.keys()) {
    const p = position(k);
    ctx.fillStyle = "#fff1be19";
    ctx.fillRect(p.x - 3, p.z - 3, 6, 6);
  }
  ctx.strokeStyle = "#f3dfba";
  ctx.lineWidth = 2;
  ctx.strokeRect(-27, -27, 54, 54);
  gates.forEach((g, i) => dot(g.x, g.z, s.gates[i] ? "#ff632a" : "#85dfbd", 3));
  for (let k in s.plots) {
    const { x, z } = land.get(k);
    ctx.fillStyle = s.broken[k]
      ? "red"
      : s.plots[k] === "Wall"
        ? "#fff"
        : s.plots[k] === "Tower"
          ? "#8ae9d3"
          : "#d7ba8c";
    ctx.fillRect(x * 6 - 2, z * 6 - 2, 4, 4);
    if (at(s, k) === "Outpost")
      dot(
        x * 6,
        z * 6,
        s.beacons === null ? "#8ae9d3" : "#ffec7d",
        s.beacons === null ? 3 : 4 + Math.sin(s.time * 6),
      );
  }
  for (let k of maps[s.map].blocks) {
    let { x, z } = land.get(k);
    dot(x * 6, z * 6, "#282621");
  }
  for (const [key, type] of Object.entries(s.plots)) {
    if (!natural.includes(type)) continue;
    const p = position(key);
    dot(p.x, p.z, { Grove: "#85c76b", Ore: "#ffca48", Berries: "#fc9691" }[type], 2.5);
  }
  rangeView.map(ctx);
  workTrails.map(s, picked, ctx);
  for (const w of s.people)
    if (w.state !== "build" || w.approach)
      dot(w.x, w.z, picked.includes(w.id) ? "#fff" : "#81d6ff", picked.includes(w.id) ? 2.7 : 1.6);
  if (incident(s)) {
    const p = position(incident(s).key);
    dot(p.x, p.z, "#d84813", 6 + Math.sin(s.time * 5));
    dot(p.x, p.z, "#ffe680", 3.5);
  }
  if (
    s.bridge ||
    (!s.peace && formFor(s) === 7 && castIndex(s) === 4 && !blockedStrike(s) && openBridgeSite(s))
  ) {
    const x = bridgeSide(s) * 18;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#bef6ff";
    ctx.beginPath();
    ctx.moveTo(x, -39);
    ctx.lineTo(x, -21);
    ctx.stroke();
  }
  if (s.bramble) {
    const v = position(s.bramble.key);
    dot(v.x, v.z, "#a7d8ff", 4);
  }
  for (let p of s.pures) dot(p.x, p.z, "#ff8064", 2.7);
  let b = boss(s);
  if (!s.peace) dot(b.x, b.z, "#ff6045", 4);
  for (const q of teams(s))
    if (q.mode === "move" || q.mode === "join") {
      ctx.strokeStyle = q === s.wing ? "#c3afff" : "#7affc4";
      ctx.beginPath();
      ctx.moveTo(q.x, q.z);
      for (let p of q.mode === "join" ? [s.squad] : [q.point, ...q.queue]) ctx.lineTo(p.x, p.z);
      ctx.stroke();
    }
  if (s.rider) {
    const a = s.rider;
    if (a.waypoints.length) {
      ctx.strokeStyle = "#ffe598";
      ctx.beginPath();
      ctx.moveTo(a.x, a.z);
      for (let w of a.waypoints) ctx.lineTo(w.x, w.z);
      ctx.stroke();
    }
    dot(a.x, a.z, "#ffd67c", 3.67);
    dot(a.x, a.z, "#493a20", 1.6);
  }
  if (s.decoy) dot(s.decoy.x, s.decoy.z, "#ffd36e", 3 + Math.sin(s.time * 6));
  for (const q of teams(s)) {
    dot(q.x, q.z, q === s.wing ? "#c3afff" : "#00efac", 4);
    dot(q.x, q.z, q === activeTeam(s) ? "#edfff4" : "#302841", 2);
  }
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "white";
  ctx.beginPath();
  for (let [i, [x, y]] of [
    [0, 0],
    [innerWidth, 0],
    [innerWidth, innerHeight],
    [0, innerHeight],
  ].entries()) {
    const p = floorAt(x, y) || { x: x ? 500 : -500, z: -500 };
    if (!i) ctx.moveTo(p.x, p.z);
    else ctx.lineTo(p.x, p.z);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}
const laborers = [];
const townfolk = crowd(scene);
const displayBlaze = blaze(scene, vapor);
const fireCall = marker("fireCall");
fireCall.hidden = true;
fireCall.dataset.id = "sendCrew";
fireCall.oncontextmenu = (e) => {
  e.preventDefault();
  sendFireCrew();
};
function showFire() {
  const h = displayBlaze(s, plots);
  if (!h) {
    fireCall.hidden = true;
    return;
  }
  const a = incident(s),
    job = response(s);
  const p = position(a.key);
  project(fireCall, p.x, h + 3.43, p.z, !selection && !combatCam && !follow);
  if (fireCall.hidden) return;
  const seconds = Math.max(0, Math.ceil(a.end - s.time));
  const message = job ? (job.travel ? "Crew en route" : "Dousing · " + remaining(job)) : "Send crew";
  const str = message + seconds + a.key;
  if (str === fireCall.mark) return;
  fireCall.mark = str;
  fireCall.innerHTML =
    icon(job ? Droplets : Flame) +
    "<span>" +
    message +
    (job && !job.travel ? "" : " · " + seconds + "s") +
    "</span>";
  fireCall.title =
    incidentName(a) +
    " at " +
    s.plots[a.key] +
    (job ? " · " + seconds + "s to save it" : " · Up to four villagers · No cost");
  fireCall.classList.toggle("responding", !!job);
}
const effects = impacts(scene);
const crystalStructures = formations(scene);
const markerList = Object.entries(pads).map(([key, pad]) => {
  let button = document.createElement("button");
  button.onclick = (e) => {
    multi = e.shiftKey;
    inspect(key);
    multi = false;
  };
  button.oncontextmenu = (e) => {
    e.preventDefault();
    if (selection) return select();
    if (!s.broken[key]) return;
    const crew = picked.slice(0, 4);
    clear();
    builderIDs = crew;
    action("Restore", key);
  };
  button.onpointerenter = () => {
    hoverPoint = null;
    hover(key);
  };
  button.onpointerleave = () => hover("");
  button.dataset.plot = key;
  $("#markers").append(button);
  return { key, pad, button };
});
const gateIcons = gates.map((g, i) => {
  const el = marker("lock");
  el.dataset.gate = i;
  return el;
});
function markers() {
  gates.forEach((gate, i) => {
    const el = gateIcons[i],
      open = s.gates[i];
    if (el.state !== open) {
      el.state = open;
      el.innerHTML = icon(open ? LockOpen : Lock);
      el.classList.toggle("open", open);
      el.title = (open ? "Close " : "Open ") + gateNames[i] + " gate";
      el.setAttribute("aria-label", el.title);
    }
    project(el, gate.x, 11.8, gate.z, !selection && !combatCam && dist < 175 && walls[i].visible);
  });
  for (let { key, pad, button } of markerList) {
    let broken = s.broken[key] && !task(key);
    const show = selection
      ? selection !== "Wall" &&
        pad.visible &&
        dist < 130 &&
        Math.hypot(center.x - pad.position.x, center.z - pad.position.z) < 19
      : broken;
    if (!show) {
      button.hidden = true;
      continue;
    }
    project(button, pad.position.x, 0.7, pad.position.z);
    const text = broken ? "Fix" : "+";
    if (button.textContent !== text) button.textContent = text;
    button.className = broken ? "danger" : pad.userData.favored ? "lot favored" : "lot";
    button.title = broken ? "Repair " + s.plots[key] : "Place " + label(selection);
  }
}
const highlight = group(scene);
for (let side of [-1, 1]) {
  box(highlight, 0xffcd6d, side * 2.67, 0.06, 0, 0.12, 0.13, 5.44);
  box(highlight, 0xffcd6d, 0, 0.06, side * 2.67, 5.44, 0.13, 0.12);
}

const ring = new T.Mesh(
  new T.RingGeometry(2.5, 2.68, 48),
  new T.MeshBasicMaterial({ color: 0x77ffe6, side: T.DoubleSide, transparent: true, opacity: 0.9 }),
);
ring.rotation.x = -Math.PI / 2;
scene.add(ring);
const pathGeometry = new T.BufferGeometry();
const path = new T.Line(
  pathGeometry,
  new T.LineDashedMaterial({ color: 0x99ffdb, dashSize: 1, gapSize: 0.65 }),
);
scene.add(path);
path.frustumCulled = false;
const crown = new V();
function field(dt) {
  for (let i = fading.length - 1; i >= 0; i--) {
    const v = fading[i],
      a = (v.progress = v.update(s.end ? dt : speed && !dialog.open ? dt * speed : 0));
    if (a >= 1) {
      remove(v.root);
      fading.splice(i, 1);
    }
  }
  riderField();
  for (const { g, p, el } of packs.values()) {
    const distance = camera.position.distanceTo(g.root.position);
    g.detail(!combatCam && !follow && distance > Math.max(53, p.h * 8.6));
    g.animate(s.time, p, s.gates);
    retaliation(s, g, -1, p);
    el.classList.toggle("lured", p.lured);
    g.head.localToWorld(crown.set(0, 1.24, 0.04));
    project(el, crown.x, crown.y + 0.84, crown.z, !selection && !combatCam);
    el.classList.toggle("mini", p.hp === p.max && !p.dueling);
    el.querySelector("b").style.width = (100 * p.hp) / p.max + "%";
  }
  let repairTag;
  for (const { el, j, g, pieces, crew } of sites.values()) {
    if (j.type === "Douse") {
      el.hidden = true;
      crew.forEach((actor, i) => {
        const w = s.people.find((w) => w.id === j.builders[i]);
        actor.root.visible = !!w && !w.approach;
        if (!actor.root.visible) return;
        const angle = Math.atan2(g.position.x - w.x, g.position.z - w.z);
        const offset = (i - (crew.length - 1) * 0.5) * 0.888;
        actor.root.position.set(w.x + Math.cos(angle) * offset, 0.114, w.z - Math.sin(angle) * offset);
        actor.root.rotation.y = Math.atan2(
          g.position.x - actor.root.position.x,
          g.position.z - actor.root.position.z,
        );
        actor.douse(s.time, w.id, s.stun > 0);
      });
      continue;
    }
    const pct = j.travel ? 0 : T.MathUtils.clamp(1 - j.left / (j.assembly || j.total), 0, 1);
    if (pieces.length) {
      pieces.forEach(
        (part, i) => (part.scale.y = T.MathUtils.clamp(pct * pieces.length - i, 0.016, 1)),
      );
      const segment = pct * (pieces.length - 1);
      const a = pieces[Math.floor(segment)],
        b = pieces[Math.ceil(segment)];
      g.position.x = T.MathUtils.lerp(a.position.x, b.position.x, segment % 1);
      g.position.z = T.MathUtils.lerp(a.position.z, b.position.z, segment % 1);
    }
    const h = j.key ? 3 : 9;
    g.scale.y = j.travel ? 0.063 : 0.118 + 0.882 * pct;
    crew.forEach((actor, i) => {
      const w = s.people.find((w) => w.id === (j.builders || [j.builder])[i]);
      actor.root.visible = !!w && !w.approach;
      if (!actor.root.visible) return;
      const x = crew.length === 1 ? 0.46 : i % 2 ? 1.15 : -1.15;
      const z = i > 1 ? -0.756 : 0.766;
      actor.root.position.set(
        g.position.x + x,
        g.position.y + (h - 0.234) * g.scale.y,
        g.position.z + z,
      );
      actor.root.rotation.y = Math.atan2(-x, -z);
      actor.work(s.time, w.id, s.stun > 0 || j.contested);
    });
    el.textContent = j.contested
      ? "Blocked · Send scouts"
      : j.type + (crew.length > 1 ? " ×" + crew.length : "") + " · " + remaining(j);
    const anchor = project(el, g.position.x, h * g.scale.y + 1.7, g.position.z, !follow && !combatCam);
    if (j.type === "Repair" && anchor) repairTag = { el, x: anchor.x, y: anchor.y };
  }
  wingFlag.hidden = !s.wing;
  const selected = activeTeam(s);
  const startB = headcount(s, s.squad);
  const counter = counterTiming(s);
  for (const q of teams(s)) {
    const secondary = q === s.wing;
    const selectedHere = selected === q;
    const subFlag = secondary ? wingFlag : flag;
    const prey = packs.get(q.target)?.p;
    const target = q.target === -1 ? enemy.root.position : prey;
    const actor = target && (q.target === -1 ? enemy : packs.get(q.target).g);
    const neck = actor?.nape();
    const height = prey?.h || giants[wave].height;
    let ground = altitude(s, q);
    if (target) ground = height * 0.77 + (target.y || 0);
    const sideOffset =
      s.wing && Math.hypot(s.squad.x - s.wing.x, s.squad.z - s.wing.z) < 8
        ? secondary
          ? 2.54
          : -2.54
        : 0;
    if (subFlag.label !== !!s.wing) {
      subFlag.innerHTML = icon(Navigation) + (s.wing ? (secondary ? " B" : " A") : " Scouts");
      subFlag.label = !!s.wing;
    }
    subFlag.title = s.wing
      ? "Squad " + code(s, q) + " · " + headcount(s, q) + " scouts"
      : "Command scouts [1]";
    subFlag.classList.toggle("chosen", !!s.wing && selectedHere);
    const badge = project(
      subFlag,
      q.x + sideOffset * Math.cos(angle),
      Math.max(ground + 2.6, outer(q) ? 4.2 : 8.1),
      q.z - sideOffset * Math.sin(angle),
      !selection && !combatCam && !follow && !target,
    );
    // Scouts often guard the same gate as a repair crew. Leave both labels clickable.
    if (badge && repairTag && Math.abs(badge.y - repairTag.y) < 30 && Math.abs(badge.x - repairTag.x) < 96) {
      const y = badge.y + 32;
      repairTag.el.style.transform += " translateY(" + (y - repairTag.y) + "px)";
      repairTag.y = y;
    }
    if (selectedHere) {
      const point =
        q.mode === "move"
          ? q.point
          : q.zone >= 0
            ? s.pures.find((p) => p.id === q.focus) || s.pures.find((p) => p.zone === q.zone)
            : q.mode === "boss"
              ? boss(s)
              : q.mode === "guard"
                ? { x: secondary ? 6 : 0, z: -19 }
                : q.mode === "join"
                  ? s.squad
                  : null;
      ring.material.color.set(secondary ? 0xc9b4ff : 0x77ffe6);
      path.material.color.set(secondary ? 0xc9b4ff : 0x99ffdb);
      ring.visible = !cinematic && (tab === "Scouts" || (!!point && q.mode === "move"));
      ring.position.set(point?.x ?? q.x, 0.23, point?.z ?? q.z);
      path.visible = ring.visible && !!point;
      if (path.visible) {
        const count = q.queue.length + 2;
        if (!pathGeometry.attributes.position || pathGeometry.attributes.position.count < count) {
          pathGeometry.dispose();
          const n = Math.max(count * 2, 16);
          pathGeometry.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
          pathGeometry.setAttribute("lineDistance", new T.BufferAttribute(new Float32Array(n), 1));
        }
        let length = 0,
          from = q;
        const attr = pathGeometry.attributes;
        [q, point, ...q.queue].forEach((p, i) => {
          length += Math.hypot(p.x - from.x, p.z - from.z);
          attr.position.setXYZ(i, p.x, 2, p.z);
          attr.lineDistance.setX(i, length);
          from = p;
        });
        pathGeometry.setDrawRange(0, count);
        attr.position.needsUpdate = attr.lineDistance.needsUpdate = true;
      }
    }
    scouts.forEach(({ g, line, trail, flutter, limbs }, i) => {
      if ((i >= startB && !!s.wing) !== secondary) return;
      g.visible = i < s.scouts;
      trail.visible = line.visible = g.visible && !!target;
      if (!g.visible) return;
      const index = i - (secondary ? startB : 0);
      const size = 0.84 + s.tier * 0.052,
        side = i % 2 ? 1 : -1;
      const evasive = q.evade ? Math.sin((Math.PI * q.evade) / 1.55) : 0;
      const clock = target && attackCycle(s, q, index, height);
      const a = target ? clock.phase : s.time * 0.47 + i * 2.399;
      const maneuver = flightPlan(s, q, enemy, wave, index, counter, size);
      const arc = target && sweepPath(actor, neck, height, index, side, clock, q, size, maneuver);
      const pass = arc?.pass;
      const dest = target ? pass(a) : formUp(s, q, index, headcount(s, q), a, ground, size);
      if (target && caught(s, q)) {
        dest.set(
          target.x + Math.sin(i * 2.4) * 1.64,
          6.4 + 0.24 * Math.sin(s.time * 6 + i),
          target.z - 1.5 + Math.cos(i * 2.4) * 1.68,
        );
      }
      const approach = glide(g, s, q, target, dest, dt * speed, index);
      g.scale.setScalar(size);
      g.children.forEach((m) => {
        if (m.userData.tier) m.visible = m.userData.tier <= s.tier;
      });
      const bound = !!(target && caught(s, q));
      faceFlight(g, q, target, target && (bound ? neck : pass(a + 0.082)), a, side, evasive, approach);
      const swinging = target && !bound && !q.evade && !q.recoil && approach > 0.87;
      flutter(
        s.time + i,
        !!target,
        a,
        evasive,
        q.air ?? 0,
        swinging ? arc.action : target ? { offset: 10, recoil: q.recoil / 0.44 } : null,
      );
      if (!target) return;
      trail.visible = !bound && approach > 0.861;
      line.visible = !bound;
      const hand = limbs[arc.action.side === 1 ? 1 : 0].wrist;
      trail.userData.draw(
        s.time,
        g,
        camera,
        q,
        clock,
        pass,
        hand,
        arc.action,
        secondary,
        s.boost,
        swinging,
      );
      if (swinging) effects.pass(s, arc.action, side, i, q);
      if (!bound) line.userData.update(g, actor, s.boost, q.evade, dist);
    });
  }
  drawMap();
}

let last = performance.now(),
  prev = -1;
function frame(now) {
  let dt = T.MathUtils.clamp((now - last) / 1000, 0, 0.25);
  if (dialog.open && dialog.classList.contains("folio")) {
    score.listen(false);
    last = now;
    requestAnimationFrame(frame);
    return;
  }
  if (dialog.open && dialog.classList.contains("atlas") && now - last < 130) {
    requestAnimationFrame(frame);
    return;
  }
  last = now;

  if (speed && !dialog.open && !s.end) {
    for (let left = dt * speed; left > 0; left -= 1 / 30) tick(s, Math.min(1 / 30, left), notify);
    if (s.end) {
      speed = 0;
      save();
      finish();
    }
  }
  score.update(s, !!speed && !dialog.open && !s.end);
  if (
    prev !== Math.floor(s.time * 4) ||
    dirty ||
    formFor(s) !== wave ||
    s.wave !== level ||
    (s.end && !dialog.open)
  ) {
    prev = Math.floor(s.time * 4);
    sync();
    save();
  } else if (!dialog.open && speed && teams(s).some((q) => q.target)) duelHud();
  let dx = (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0),
    dz = (keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0);
  if (
    prefs.edge &&
    edge &&
    !drag &&
    !dialog.open &&
    !cinematic &&
    document.hasFocus() &&
    !follow &&
    !combatCam &&
    !overviewRestore
  ) {
    dx ||= (edge.x > innerWidth - 10) - (edge.x < 10);
    dz ||= (edge.y > innerHeight - 10) - (edge.y < 10);
  }
  if (!dialog.open && (dx || dz)) {
    if (overviewRestore || combatCam || follow) {
      releaseView();
      hud();
    }
    let d =
      (dt * Math.max(19, dist * 0.49) * (keys.ShiftLeft || keys.ShiftRight ? 1.8 : 1)) /
      Math.hypot(dx, dz);
    center.x += d * (dx * Math.cos(angle) + dz * Math.sin(angle));
    center.z += d * (dz * Math.cos(angle) - dx * Math.sin(angle));
    constrain();
  }
  if (lowerView) {
    center.y *= Math.exp(-dt * 5);
    if (center.y < 0.03) {
      lowerView = false;
      center.y = 0;
    }
  }
  if (follow) {
    const q = activeTeam(s),
      p = s.pures.find((p) => p.id === q.target);
    const loc = p || q;
    const height = p
      ? (p.y || 0) + p.h * 0.66
      : q.target === -1
        ? giants[wave].height * 0.7
        : viewHeight(s);
    center.lerp(new V(loc.x, height, loc.z), 1 - Math.exp(-dt * 6));
    const facing = bearing(loc);
    tilt = T.MathUtils.damp(tilt, inclination(s), 5.1, dt);
    angle += Math.atan2(Math.sin(facing - angle), Math.cos(facing - angle)) * (1 - Math.exp(-dt * 2.4));
    dist = T.MathUtils.damp(
      dist,
      q.target === -1 ? Math.max(chaseDistance, giants[wave].height * 1.3) : chaseDistance,
      5.8,
      dt,
    );
  }
  if (combatCam && !falling && !lens) {
    const bridgeShot = wave === 7 && (s.bridge || (castIndex(s) === 4 && !blockedStrike(s)));
    bridgeView = T.MathUtils.damp(bridgeView, bridgeShot ? bridgeSide(s) : 0, 2.63, dt);
    const view = siegeView(wave, enemy.root.position, bridgeView);
    angle = view.yaw;
    tilt = view.pitch;
    center.set(view.x, view.y, view.z);
    drawMap();
  }

  scene.fog.density = Math.min(0.00425, 0.175 / dist) * Math.min(1, camera.aspect);
  camera.position
    .setFromSphericalCoords(dist * Math.max(1, 0.83 / camera.aspect), Math.PI / 2 - tilt, angle)
    .add(center);
  if (shake > 0) {
    if (prefs.shake) camera.position.y += Math.sin(now * 0.11) * shake * 0.55;
    shake = Math.max(0, shake - dt * 2);
  }
  camera.lookAt(center);
  camera.updateMatrixWorld();
  walls.forEach((w, i) => {
    const a = (i * Math.PI) / 2;
    let near = Math.cos(angle - a) < -0.65;
    let along = center.x * Math.sin(a) + center.z * Math.cos(a);
    w.visible =
      tilt > 0.56 || !near || along < -25 || (combatCam && (i === 0 || wave === 0 || wave === 6));
  });
  for (const door of doors) door.userData.update(s, dt);
  if (selection && hoverPoint && !drag) hover(keyAt(...hoverPoint));
  if (selection) rangeView.show(ghost.visible ? hoverKey : "", selection);
  else rangeView.show(cinematic ? "" : inspected, at(s, inspected));
  weatherTime.value = s.time;
  for (const { g } of Object.values(plots)) {
    if (g.userData.sails) g.userData.sails.rotation.z = 0.661 + g.position.x * 0.076 + s.time * 0.392;
  }
  townfolk(s, speed && !dialog.open ? dt * speed : 0);
  showFire();
  drawPeople();
  highlight.visible = !!inspected;
  if (inspected) highlight.position.copy(pads[inspected].position);
  const E = enemy.root,
    spec = giants[wave],
    H = spec.height,
    battle = !s.peace && s.until <= 0,
    wind = nextHit(s);
  const elapsed = (wave === 1 && s.strikes % 2 === 1 ? 0.92 : spec.period) - wind;
  const motion = stroke(wave, wind, elapsed, s.strikes);
  // The first shoulder strike lands a fifth of a second after the
  // approach. Begin its windup in the last metre of the charge.
  const activeBlow =
    (battle && !(spec.climb && !s.strikes)) || (!s.peace && wave === 3 && !s.strikes && wind < 0.984);
  const hit = activeBlow ? motion.hit : 0,
    windup = activeBlow ? motion.draw : 0;

  const { x, z, travel, climb, dir } = boss(s);
  E.position.x = x;
  E.position.z = z;
  E.position.y = liftFor(wave, climb);
  E.rotation.y =
    wave === 5
      ? Math.tanh(4 * Math.cos((Math.max(0, -s.until) * Math.PI) / 5)) *
        T.MathUtils.smoothstep(-s.until, 0, 0.527) *
        1.49
      : dir || 0;
  E.visible = !s.peace && s.end !== "Victory" && !falling;
  if (falling) {
    const f = (falling.progress = falling.update(s.end ? dt : speed && !dialog.open ? dt * speed : 0));
    if (f === 1) {
      if (combatCam) {
        stopTracking();
        hud();
      }
      remove(falling.root);
      falling = null;
    }
  }
  updateMasonry(s);
  crackField(s);

  const throwTime = wind - flightTime;
  const toss = wave === 6 && battle;
  const canceled = blockedStrike(s);
  const deflected = s.strikes > 0 && s.prevented === s.strikes && elapsed >= 0 && elapsed < 0.57;
  const release = canceled || deflected ? 0 : toss ? Math.max(0, 1 - Math.abs(throwTime) / 0.46) : hit;
  const draw = canceled ? 0 : toss ? Math.max(0, 1 - Math.abs(throwTime - 0.51) / 0.54) : windup;
  const counterPhase = counterTiming(s);
  const sinceCut = counterPhase?.since ?? Infinity;
  const struck = sinceCut >= 0;

  enemy.splitArmor(
    s.tactic.cracked && struck ? 0.681 + 0.319 * T.MathUtils.smoothstep(s.tactic.exposed, 0, 1.257) : 0,
  );
  crystalStructures.field(s, wind);
  if (wave === 7)
    enemy.cast({
      t: s.time,
      index: s.strikes,
      phase: castIndex(s),
      previous: s.tactic.previous,
      wind,
      elapsed,
      casting: battle,
      broken: struck && s.tactic.exposed > 0 && (canceled || wind > 3.48),
      severTime: sinceCut,
      blocked: canceled,
      prevented: s.prevented === s.strikes,
      snare: s.tactic.snare,
      shield: s.tactic.shield,
    });
  enemy.animate(
    s.time,
    release,
    toss ? s.strikes % 2 : motion.side,
    travel,
    climb,
    draw,
    s.until,
    s.strikes,
    0,
    false,
    inside(s) ? s.incursion : null,
    s.gates[0],
  );
  if (E.visible && s.tactic.exposed > 0 && struck && Number.isFinite(sinceCut)) {
    const stagger = Math.exp(-2.75 * sinceCut) * Math.sin(9 * sinceCut);
    enemy.body.rotation.x -= 0.175 * stagger;
    enemy.head.rotation.z = stagger * 0.12;
  }
  if (wave === 5) enemy.showCargo(sinceCut, s.tactic.exposed, s.tactic.flash, s.time);
  powers(wave, E, wind, elapsed, battle);
  if (E.visible) retaliation(s, enemy, wave);
  if (previousStrikes !== s.strikes && s.strikes > 0) {
    previousStrikes = s.strikes;
    shake = s.prevented === s.strikes ? 0.12 : 0.72;
    score.impact(wave, s.prevented === s.strikes);
    const raid = inside(s) && s.incursion?.site ? position(s.incursion.site) : null;
    const hitPoint = contact(s);
    let pt = new V(
      raid?.x ?? (wave === 5 ? E.position.x : hitPoint.x),
      inside(s) ? H * 0.65 : hitPoint.y + 2,
      raid?.z ?? -27,
    ).project(camera);
    let tag = document.createElement("strong");
    tag.className = "hit";
    tag.textContent =
      s.prevented === s.strikes
        ? "COUNTERED"
        : inside(s)
          ? s.protectedRaid
            ? "PROTECTED"
            : "RAID"
          : s.lastHit
            ? "−" + s.lastHit + "% WALL"
            : "SUPPORT";
    tag.style.left = T.MathUtils.clamp((pt.x + 1) * 50, 28, 80) + "%";
    tag.style.top = T.MathUtils.clamp((1 - pt.y) * 50, 24, 65) + "%";
    document.body.append(tag);
    setTimeout(() => tag.remove(), 1300);
    if (s.prevented !== s.strikes)
      $("#impact").animate([{ opacity: 0.82 }, { opacity: 0 }], { duration: 520 });
  }
  markers();

  effects.start();
  field(dt);
  if (lens && !falling) {
    const subject = lens.id === -1 ? (E.visible ? enemy : null) : packs.get(lens.id)?.g;
    if (!subject) {
      stopTracking();
      hud();
    } else {
      const shot = lens.view(
        subject,
        lens.id === -1 ? wave : -1,
        lens.id === -1 ? H : packs.get(lens.id).p.h,
        s.time,
      );
      center.copy(shot.center);
      dist = shot.dist;
      angle = shot.angle;
      tilt = shot.tilt;
      const d = dist * Math.max(1, 0.973 / camera.aspect);
      const lift = Math.max(0.7 - center.y, d * Math.sin(tilt));
      camera.position.setFromSphericalCoords(d, Math.acos(lift / d), angle).add(center);
      if (prefs.shake && shake > 0)
        camera.position.y += Math.sin(s.time * 94) * Math.min(0.184, 0.011 * d) * shake;
      camera.lookAt(center);
      camera.updateMatrixWorld();
      walls.forEach((w, i) => (w.visible = !cutsWall(i, camera.position, center)));
      drawMap();
    }
  }
  document.body.classList.toggle("tracking", !!lens);
  effects.finish(s, wave, enemy, elapsed, plots);
  shadowField(s, plots, enemy, wave, scouts);
  wisps(s, enemy, wave, elapsed, score, camera);
  particles.forEach((p, i) => {
    const steamCloud = falling || (i >= 30 && fading.length ? fading[i % fading.length] : null);
    p.visible = !!steamCloud;
    if (steamCloud) {
      const last = steamCloud,
        alpha = last.progress,
        size = last.h;
      const p0 = last.root.position;
      const rise = alpha * (0.46 + 0.221 * (i % 5));
      const spread = 0.055 + 0.224 * alpha;
      p.material.color.setHex(i % 4 ? 0xfff8e4 : 0xd9dee2);
      p.material.opacity =
        (falling ? 0.134 : 0.25) *
        T.MathUtils.smoothstep(alpha, 0.174, 0.78) *
        (1 - T.MathUtils.smoothstep(alpha, 0.81, 1));
      p.position.set(
        p0.x + size * (Math.sin(i * 3) * spread + 0.047 * alpha),
        p0.y + size * (0.052 + rise * 0.621),
        p0.z + Math.cos(i * 8) * size * spread,
      );
      p.scale.setScalar(size * (0.172 + alpha * 0.303));
      return;
    }
  });
  distanceDetail();
  sightDepth.value = follow || combatCam || dist < 54 ? camera.position.distanceTo(center) : 0;
  renderWorld(r, scene, camera, prefs.lighting, false, lens ? sightDepth.value : 0);
  sightDepth.value = 0;
  requestAnimationFrame(frame);
}

biome(s.map);
Promise.all([loaded, skinReady]).then(() => {
  lastEra = -1;
  menu();
});
sync();
mapsDialog();
function swarmLink() {
  if (location.hash === "#swarm" && dialog.classList.contains("atlas")) showGuide("swarm", mapsDialog);
}
swarmLink();
window.addEventListener("hashchange", swarmLink);
requestAnimationFrame(frame);
const boulder = largeRock(scene);
boulder.scale.set(1.83, 1.62, 1.74);
const tacticalPin = marker("opening", counterOrder);
const threatened = marker("raidTarget", counterOrder);
threatened.title = "Interrupt this raid with scouts [Q]";
tacticalPin.title = "Counter the Titan special attack (Q)";
const pulse = ring.clone();
pulse.material = ring.material.clone();
pulse.material.color.set(0x97ffdf);
scene.add(pulse);

const scream = ring.clone();
scream.material = ring.material.clone();
scream.material.color.set(0xffeeac);
scene.add(scream);
const bridgeTag = marker("raidTarget bridgeTag", () => {
  const key = landingLot(s);
  if (!bridgeTag.dataset.response || blocked(s, key, "Wall")) return focus(18 * bridgeSide(s), -27);
  const crew = picked.slice(0, 4);
  clear();
  builderIDs = crew;
  action("Wall", key);
});
function bridgeResponse(visible) {
  if (visible && !blocked(s, landingLot(s), "Wall")) {
    const label = "Build wall · " + cost(s, "Wall")[1] + " wood";
    if (bridgeTag.dataset.response !== label) {
      bridgeTag.dataset.response = label;
      bridgeTag.title =
        "Send a builder to the landing. Once the wall stands, no more Titans can cross.";
    }
  } else if (bridgeTag.dataset.response) {
    delete bridgeTag.dataset.response;
    bridgeTag.title = "View the crossing";
  }
}
const boundTag = marker("raidTarget", () => {
  if (s.bramble) {
    const p = position(s.bramble.key);
    focus(p.x, p.z);
  }
});
function powers(i, E, wind, elapsed, battle) {
  const warning = i === 7 && battle && castIndex(s) === 4 && !blockedStrike(s);
  bridgeResponse(s.bridge ? s.time < s.bridge.end : warning && openBridgeSite(s));
  if (s.bridge) {
    bridgeTag.textContent =
      s.bridge.end <= s.time ? "Crossing" : "Bridge · " + Math.ceil(s.bridge.end - s.time) + "s";
    project(bridgeTag, 20 * bridgeSide(s), 16, -27, !selection);
  } else if (warning) {
    bridgeTag.textContent = openBridgeSite(s)
      ? (bridgeSide(s) < 0 ? "Northwest" : "Northeast") + " bridge · " + Math.ceil(wind) + "s"
      : "Bridge blocked";
    project(bridgeTag, 18 * bridgeSide(s), 12, -27, !selection);
  } else bridgeTag.hidden = true;
  if (s.bramble) {
    const p = position(s.bramble.key);
    boundTag.textContent = "Tower bound · " + Math.ceil(s.bramble.end - s.time) + "s";
    project(boundTag, p.x, 10, p.z, !selection);
  } else boundTag.hidden = true;
  const raid = s.incursion?.site;
  if (E.visible && raid && at(s, raid)) {
    const p = position(raid);
    threatened.textContent = s.plots[raid] + " · " + Math.ceil(wind) + "s";
    project(threatened, p.x, 7, p.z, !selection && wind <= 3.6 && !blockedStrike(s));
  } else threatened.hidden = true;
  const ready = E.visible && !allowTactic(s, wind);
  const show = ready && !selection && !lens;
  if (show) tacticalPin.textContent = opportunity(s, wind).label + " [Q]";
  project(
    tacticalPin,
    E.position.x + (i === 7 ? 5.3 : 0),
    E.position.y + (i === 7 ? 3.35 : giants[i].height * 1.102 + 1.3),
    E.position.z + (i === 7 ? -3.1 : 0),
    show,
  );
  pulse.visible = !cinematic && !lens && (ready || (E.visible && s.tactic.exposed > 0));
  if (pulse.visible) {
    const f = s.time % 1;
    pulse.position.copy(E.position);
    pulse.position.y += 0.25;
    pulse.scale.setScalar((0.8 + giants[i].height * 0.039) * (1 + f * 0.436));
    pulse.material.opacity = (1 - f) * 0.78;
  }
  scream.visible = battle && i === 2 && s.until > -2 && s.tactic.spent !== -2;
  if (scream.visible) {
    scream.position.copy(E.position);
    scream.position.y += 12;
    scream.scale.setScalar(0.3 - s.until * 4);
    scream.material.opacity = 1 + s.until / 2;
  }
  const throwing = battle && i === 6 && !blockedStrike(s);
  boulder.visible = throwing && wind <= 2.323;
  if (throwing && wind < 2.941) {
    const launch = enemy.pitch(wind, s.strikes % 2);
    const t = flightTime - wind,
      f = T.MathUtils.clamp(t / flightTime, 0, 1);
    const aim = new V(E.position.x, wallAim.y, E.position.z + wallAim.z);
    boulder.position.copy(fling(launch, aim, t));
    const size = T.MathUtils.smoothstep(2.324 - wind, 0, 0.284);
    boulder.scale.set(1.638, 1.45, 1.495).multiplyScalar(size);
    boulder.rotation.x = f * 6;
  }
}

const supplyMarkers = new Map();
// Two returning villagers can be less than a button-width apart. Separate
// their numbers on screen without moving the people or their selection rings.
function spaceWorkerPins(pins) {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (let i = 1; i < pins.length; i++) {
      const a = pins[i];
      for (let j = 0; j < i; j++) {
        const b = pins[j], gap = a.radius + b.radius;
        const dx = a.x - b.x, dy = a.y - b.y;
        if (Math.abs(dx) >= gap || Math.abs(dy) >= gap) continue;
        const dist = Math.hypot(dx, dy);
        if (dist >= gap) continue;
        const shift = (gap - dist) / 2;
        const sx = dist ? shift * dx / dist : shift;
        const sy = dist ? shift * dy / dist : 0;
        a.x += sx;
        a.y += sy;
        b.x -= sx;
        b.y -= sy;
        moved = true;
      }
    }
    if (!moved) break;
  }
  for (const { pin, origin, x, y } of pins) {
    const dx = x - origin.x, dy = y - origin.y;
    if (!dx && !dy) continue;
    // Keep labels close to the models even in a crowd around the keep.
    const scale = 18 / Math.max(18, Math.hypot(dx, dy));
    pin.style.transform += ` translate(${dx * scale}px, ${dy * scale}px)`;
  }
}
function drawPeople() {
  const show = !selection && !combatCam && !follow;
  const economy = tab === "Villagers" || inspected === "0,0";
  workTrails.draw(s, picked, show, dist);
  for (const [key, el] of supplyMarkers)
    if (!yields[at(s, key)]) {
      el.remove();
      supplyMarkers.delete(key);
    }
  for (const key in s.plots) {
    const type = at(s, key),
      kind = yields[type];
    if (type === "Outpost" && plots[key]?.signal) {
      const el = plots[key].signal,
        p = position(key);
      const lit = s.beacons !== null;
      if (lit !== el.lit) {
        el.lit = lit;
        el.classList.toggle("lit", lit);
        el.innerHTML = icon(Flag) + sector(key) + (lit ? " · Lit" : "");
      }
      project(
        el,
        p.x,
        8,
        p.z,
        !combatCam && !follow && !burning(s, key) && (!selection || selection === "Outpost"),
      );
      // Keep the roof visible even in the nearly vertical strategic view.
      if (!el.hidden) el.style.transform += " translateY(-22px)";
    }
    if (!kind) continue;
    const p = position(key);
    let el = supplyMarkers.get(key);
    if (!el) {
      el = marker("resourcePin", (e) =>
        tab === "Rider" ? sendRider(p, e.shiftKey) : directOrder(key, false, e.shiftKey),
      );
      el.dataset.site = key;
      el.oncontextmenu = (e) => {
        e.preventDefault();
        if (tab === "Rider") return sendRider(p, e.shiftKey);
        directOrder(key, inspected === "0,0", e.shiftKey);
      };
      supplyMarkers.set(key, el);
    }
    const open =
      show &&
      !burning(s, key) &&
      tab !== "Scouts" &&
      (economy || natural.includes(type) || type === "Farm") &&
      (!outer(p) || economy || dist > 150 || Math.hypot(p.x - center.x, p.z - center.z) < 29);
    const number = s.people.filter((w) => w.state !== "build" && w.site === key).length;
    const title = resourceNames[kind],
      full =
        dist < 135 &&
        !outer(p) &&
        (type === "Ore" || key === "-3,-1" || type === "Farm") &&
        innerWidth > 760;
    const str =
      forKind(kind) +
      (full ? title : "") +
      (number ? " · " + number : "") +
      (s.rally === key ? icon(Flag) : "");
    if (el.mark !== str) {
      el.mark = str;
      el.innerHTML = str;
    }
    el.title =
      "Gather " +
      title +
      " · " +
      type +
      (s.veins[key] ? " · " + s.veins[key] + " left" : "") +
      (inspected === "0,0" ? " · Right-click to rally" : "");
    project(el, p.x, type === "Grove" ? 6.2 : 4.4, p.z, open);
  }
  while (laborers.length < s.people.length) {
    const artisanModel = artisan(),
      pin = marker("workerPin"),
      receiptLabel = marker("receipt");
    const loop = ring.clone();
    loop.material = ring.material.clone();
    loop.material.color.setHex(0x98fff0);
    loop.scale.setScalar(0.36);
    scene.add(loop);
    pin.onclick = (e) => {
      const id = +pin.dataset.worker;
      const w = s.people.find((person) => person.id === id);
      if (w?.state === "build") return locateBuilder(w);
      pickPeople([id], e.shiftKey);
    };
    laborers.push({ ...artisanModel, loop, pin, label: receiptLabel });
  }
  const workerPins = [];
  laborers.forEach(({ root, loop, pin, label }, i) => {
    const person = s.people[i];
    root.visible = !!person && (person.state !== "build" || !!person.approach);
    if (!root.visible) {
      pin.hidden = label.hidden = true;
      loop.visible = false;
      return;
    }
    const { x, z, id, state, receipt } = person;
    root.position.set(x, 0.12, z);
    root.rotation.y = person.dir;
    laborers[i].walk(person, source(s, person), s.projects.Handcarts);
    const selected = picked.includes(id);
    loop.visible = selected;
    loop.position.set(x, 0.21, z);
    pin.dataset.worker = id;
    if (state === "build") {
      if (!pin.firstElementChild) pin.innerHTML = icon(Hammer);
      pin.setAttribute("aria-label", "Locate builder " + id);
      pin.removeAttribute("aria-pressed");
      pin.title = "Find construction site for villager " + id;
    } else {
      const name = "Villager " + id + " · " + chores[chore(s, person)][0];
      if (pin.textContent !== String(id)) pin.textContent = String(id);
      if (pin.ariaLabel !== name) pin.ariaLabel = name;
      if (pin.ariaPressed !== String(selected)) pin.ariaPressed = String(selected);
      pin.title = person.load ? name + " · Carrying " + person.load + " " + resourceNames[person.kind] : name;
    }
    pin.classList.toggle("chosen", selected);
    const origin = project(
      pin,
      x,
      2.65,
      z,
      show &&
        dist < 157 &&
        tab !== "Scouts" &&
        (selected ||
          economy ||
          state === "build" ||
          (state === "idle" && innerWidth > 700 && tab === "")),
    );
    if (origin) {
      const radius = state === "build" || id >= 10 ? 12 : 10;
      workerPins.push({ pin, origin, x: origin.x, y: origin.y, radius });
    }
    const age = receipt ? s.time - receipt.time : Infinity;
    if (age < 1.55 && show) {
      const mark = forKind(receipt.kind) + " +" + receipt.n;
      if (label.mark !== mark) {
        label.innerHTML = label.mark = mark;
      }
      label.style.opacity = Math.min(1, (1.55 - age) * 2);
      project(label, x, 3.8 + age * 2.5, z);
    } else label.hidden = true;
  });
  spaceWorkerPins(workerPins);
}

const rider = mountedScout();
const riderTag = marker("riderTag", selectRider);
riderTag.innerHTML = icon(ChessKnight) + "2";
riderTag.title = "Mounted scout · Select with 2";
const decoyTag = marker("decoyTag");
decoyTag.title = "Decoy attracts nearby Pure Titans for 10 seconds";
const lureSmoke = Array.from({ length: 11 }, () => {
  const p = new T.Sprite(
    new T.SpriteMaterial({ map: vapor, depthWrite: false, transparent: true, color: 0xf7b42b }),
  );
  scene.add(p);
  return p;
});
const riderRing = ring.clone(),
  lureRing = ring.clone(),
  riderPath = new T.Line(
    new T.BufferGeometry(),
    new T.LineDashedMaterial({ color: 0xffd883, dashSize: 0.63, gapSize: 0.52 }),
  );
for (const o of [riderRing, lureRing]) {
  o.material = o.material.clone();
  o.material.color.set(0xffd36b);
  scene.add(o);
}
const routePoints = new T.BufferAttribute(new Float32Array(42), 3);
riderPath.geometry.setAttribute("position", routePoints);
riderPath.frustumCulled = false;
scene.add(riderPath);
function riderField() {
  const a = s.rider,
    selected = tab === "Rider";
  const d = s.decoy;
  const clearView = !combatCam && !follow && !selection;
  rider.root.visible = !!a;
  riderTag.hidden = decoyTag.hidden = true;
  riderPath.visible = riderRing.visible = lureRing.visible = false;
  if (a) {
    rider.root.position.set(a.x, 0.13, a.z);
    rider.root.rotation.y = a.dir;
    rider.run(s.time, a.step, a.walk > 0);
    project(riderTag, a.x, 3.21, a.z, clearView);
    riderTag.classList.toggle("chosen", selected);
    riderTag.classList.toggle("hurt", a.hp <= 16);
    riderRing.visible = selected;
    riderRing.position.set(a.x, 0.217, a.z);
    riderRing.scale.setScalar(0.719);
    const points = [a, ...a.waypoints];
    if (a.mode === "escort") points.push(escortTeam(s));
    if (a.mode === "recall" || a.mode === "retreat") points.push({ x: 0, z: 3 });
    if (selected && points.length > 1) {
      riderPath.visible = true;
      points.forEach((v, j) => routePoints.setXYZ(j, v.x, 0.276, v.z));
      routePoints.needsUpdate = true;
      riderPath.geometry.setDrawRange(0, points.length);
      riderPath.computeLineDistances();
    }
  }
  if (d) {
    lureRing.visible = true;
    lureRing.position.set(d.x, 0.262, d.z);
    lureRing.scale.setScalar(0.411 + (s.time % 1));
    lureRing.material.opacity = 0.8 * (1 - (s.time % 1));
    decoyTag.textContent = "Decoy · " + Math.ceil(d.left) + "s";
    project(decoyTag, d.x, 6.4, d.z, clearView);
  }
  for (let j = 0; j < lureSmoke.length; j++) {
    const p = lureSmoke[j];
    p.visible = !!d;
    if (!d) continue;
    const f = (s.time * 0.736 + j / 11) % 1;
    p.position.set(
      d.x + f * 1.7 + 0.44 * Math.sin(f * 7 + j),
      0.35 + f * 6.5,
      d.z + 0.29 * Math.cos(f * 12 + j),
    );
    p.scale.setScalar(0.6 + f * 3);
    p.material.opacity = 0.71 * (1 - f);
  }
}
