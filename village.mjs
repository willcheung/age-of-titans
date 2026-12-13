import { at, land, outer, position, maps, jobs } from "./frontier.mjs";
import { loadSize } from "./economy.mjs";
import { trained, restoreCampaign } from "./campaign.mjs";
import { access, navigate, showRoute, nav, openPoint } from "./routes.mjs";

export const yields = {
  Ore: "gold",
  Grove: "wood",
  Berries: "food",
  Farm: "food",
  Mill: "wood",
  Market: "gold",
  Academy: "science",
};
export const natural = ["Grove", "Ore", "Berries"];
export const resourceNames = { gold: "Gold", wood: "Wood", food: "Food", science: "Knowledge" };
const deposits = [
  "2,-2",
  "-3,2",
  "9,4",
  "-7,-5",
  "-4,7",
  "5,-9",
  "8,-6",
  "-9,5",
  "-7,6",
  "2,8",
  "-5,-8",
  "7,-5",
  "-9,1",
];
const types = [
  "Ore",
  "Berries",
  "Ore",
  "Ore",
  "Ore",
  "Ore",
  "Grove",
  "Grove",
  "Grove",
  "Grove",
  "Berries",
  "Berries",
  "Berries",
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function stockVillage(s) {
  restoreCampaign(s);
  s.raids ??= s.strikes;
  s.groups ??= {};
  if (s.people) return s;
  s.veins = {};
  s.people = [];
  s.personID = 1;
  s.delivered = { wood: 0, food: 0, gold: 0, science: 0 };
  s.beacons = null;
  s.rally = null;
  Object.assign(s.squad, { wounds: 0, evade: 0, dodgeCD: 0, recoil: 0, counter: 4, lost: 0 });
  deposits.forEach((k, i) => {
    if (
      !land.has(k) ||
      maps[s.map].blocks.includes(k) ||
      s.plots[k] ||
      s.tasks.some((j) => j.key === k || j.line?.includes(k))
    )
      return;
    s.plots[k] = types[i];
    if (types[i] === "Ore") s.veins[k] = land.get(k).exterior ? 1200 : 480;
  });
  for (let i = 0; i < s.workers; i++) addPerson(s);
  let i = 0;
  for (const task of s.tasks.filter((j) => j.crew)) {
    const w = s.people[i++];
    if (w) reserve(s, w, task);
  }
  for (const [j, n] of (s.jobs || []).entries()) {
    const k = Object.keys(s.plots).find((k) => at(s, k) === jobs[j].site);
    if (k) for (let a = 0; a < n && i < s.people.length; a++) direct(s, [s.people[i++].id], k);
  }
  delete s.jobs;
  return s;
}
export function addPerson(s) {
  const id = s.personID++,
    n = (id - 1) % 6;
  const w = {
    id,
    x: ((n % 3) - 1) * 3,
    z: 3 + 6 * Math.floor(n / 3),
    dir: 0,
    state: "idle",
    load: 0,
    step: 0,
    progress: 0,
  };
  // Spread newly trained villagers onto the unoccupied streets around the keep.
  if (id > 6 && s.people.some((p) => dist(p, w) < 0.883)) {
    const free = [
      [-3, 3],
      [0, 3],
      [3, 3],
      [-3, -3],
      [0, -3],
      [3, -3],
      [-3, 0],
      [3, 0],
      [-3, 9],
      [0, 9],
      [3, 9],
      [-6, 3],
      [6, 3],
      [-6, -3],
      [6, -3],
    ];
    const grid = nav(s, true);
    const spawn = free
      .map(([x, z]) => ({ x, z }))
      .find((p) => openPoint(grid, p) && !s.people.some((a) => dist(p, a) < 0.883));
    if (spawn) Object.assign(w, spawn);
  }
  s.people.push(w);
  if (s.rally && yields[at(s, s.rally)]) direct(s, [id], s.rally);
}
export const source = (s, w) => w.site && yields[at(s, w.site)];
export const available = (s) => s.people.filter((w) => w.state === "idle");
// Count the assignment through travel, work and delivery. Builders retain a
// previous site so they can return to it, but only belong to their current job.
export function chore(s, w) {
  if (w.state === "build") {
    const task = s.tasks.find((j) => j.id === w.task)?.type;
    if (task === "Douse") return "fire";
    if (task === "Repair" || task === "Restore") return "repair";
    return "build";
  }
  if (w.state === "idle" || w.state === "flee" || w.state === "move") return w.state;
  if (w.destination) return "move";
  // A new assignment takes priority over old cargo. On the last trip from a
  // depleted mine the site is gone, but the gold is still on its way home.
  return source(s, w) || (w.load && w.kind) || "idle";
}
export function workCrews(s) {
  const crews = {};
  for (const w of s.people) (crews[chore(s, w)] ??= []).push(w.id);
  return crews;
}
export function nearestSite(s, kind, origin = { x: 0, z: 0 }) {
  const rank = (k) => dist(position(k), origin) + (["Market", "Mill"].includes(at(s, k)) ? 10 : 0);
  return Object.keys(s.plots)
    .filter((k) => yields[at(s, k)] === kind)
    .sort((a, b) => rank(a) - rank(b))[0];
}
export function direct(s, ids, target, append = false) {
  if (s.end) return "Campaign ended";
  const crew = s.people.filter((w) => ids.includes(w.id) && w.state !== "build");
  if (!crew.length) return "Select a free villager";
  const site = typeof target === "string" ? target : null;
  if (site && !yields[at(s, site)]) return "Choose a gathering site";
  if (
    target &&
    !site &&
    (!Number.isFinite(target.x + target.z) || Math.abs(target.x) > 66 || Math.abs(target.z) > 69)
  )
    return "Outside the settlement";
  // Shift orders chain movement with an optional final gathering assignment.
  // Villagers still unload any goods already in their hands.
  const canQueue = (w) => append && target && w.destination && ["move", "return"].includes(w.state);
  if (crew.some((w) => canQueue(w) && w.orders?.length >= 12)) return "Route full";
  const spread = Math.min(4, Math.ceil(Math.sqrt(crew.length)));
  crew.forEach((w, i) => {
    const destination =
      target && !site
        ? {
            x: Math.min(66, Math.max(-66, target.x + ((i % spread) - (spread - 1) / 2) * 1.16)),
            z: Math.min(69, Math.max(-69, target.z + Math.floor(i / spread) * 1.16)),
          }
        : null;
    if (canQueue(w)) {
      w.orders ??= [];
      // Gathering repeats forever, so it must stay at the end of a route.
      if (w.orders.at(-1)?.site) w.orders.pop();
      w.orders.push({ destination, site });
      return;
    }
    w.orders = [];
    w.site = site;
    w.destination = destination;
    w.progress = 0;
    w.state = w.load ? "return" : site ? "out" : target ? "move" : "idle";
    w.stuck = 0;
  });
}
export const siteCenter = (key) => (key ? position(key) : { x: 0, z: -21 });
export function reserve(s, w, job, approach = access(s, w, job.zone || siteCenter(job.key))) {
  w.orders = [];
  w.state = "build";
  w.task = job.id;
  w.progress = 0;
  w.destination = null;
  w.walking = false;
  w.approach = approach;
  w.stuck = 0;
  job.builder ??= w.id;
  job.builders ??= [];
  job.builders.push(w.id);
  job.travel = true;
}
export function release(s, job, lost = false) {
  const builders = s.people.filter((w) => w.task === job.id);
  for (const w of builders) {
    if (lost && w.id === job.builder) {
      s.people.splice(s.people.indexOf(w), 1);
      continue;
    }
    delete w.task;
    delete w.approach;
    w.walking = false;
    if (job.left <= 0 && job.line?.length) {
      const last = position(job.line.at(-1)),
        first = position(job.line[0]);
      // Leave the finished line on a street beside its last section.
      const options =
        last.z === first.z
          ? [
              [0, 6],
              [0, -6],
              [6, 0],
              [-6, 0],
            ]
          : [
              [6, 0],
              [-6, 0],
              [0, 6],
              [0, -6],
            ];
      const exit = options
        .map(([x, z]) => ({ x: last.x + x, z: last.z + z }))
        .filter(
          (p) =>
            Math.abs(p.x) <= 69 &&
            Math.abs(p.z) <= 72 &&
            outer(p) === outer(last) &&
            !s.plots[[p.x / 6, p.z / 6]],
        )
        .sort((a, b) => dist(w, a) - dist(w, b))[0];
      if (exit) Object.assign(w, exit);
    }
    w.state = w.load ? "return" : source(s, w) ? "out" : "idle";
  }
}
// The first part of the quoted build time includes dispatch and preparation.
// Long marches delay assembly. Only workers who have arrived contribute labor.
export function construction(s, job, dt) {
  const crew = s.people.filter((w) => w.task === job.id);
  let arrived = 0;
  for (const w of crew) {
    w.walking = false;
    if (w.approach) {
      const d = navigate(s, w, w.approach, dt * 7.5 * (trained(s, "Relay") ? 1.3 : 1), walk, true);
      w.walking = d > 0;
      w.step += d;
      if (dist(w, w.approach) > 0.34) {
        w.stuck = d ? 0 : (w.stuck || 0) + dt;
        if (w.stuck > 1) {
          const next = access(s, w, job.zone || siteCenter(job.key));
          if (!next) return false;
          w.approach = next;
          w.stuck = 0;
        }
        continue;
      }
      w.walking = false;
      w.approach = null;
    }
    arrived++;
  }
  job.travel = arrived === 0;
  job.labor = arrived;
  if (job.travel) {
    if (job.type !== "Douse") job.left = Math.max(job.left - dt, job.total * 0.457);
  } else if (!job.contested) {
    job.assembly ??= job.left;
    job.left -= dt * (1 + (arrived - 1) * 0.64);
  }
  return true;
}
const workStops = new WeakMap();
const stations = [
  [0, 3],
  [0.96, 3],
  [-0.96, 3],
  [1.95, 3],
  [-1.95, 3],
];
for (const d of [1, -1]) for (const z of [1.94, 0.97, 0, -0.97, -1.94]) stations.push([3 * d, z]);
for (const x of [0, 0.96, -0.96, 1.95, -1.95]) stations.push([x, -3]);
// A gathering crew keeps its positions over return trips, save and reload.
// A new wall can force an individual worker to a different edge of the lot.
function stopAt(s, w, k) {
  if (w.site === k) {
    const available = stations.map((_, i) => i);
    const occupied = new Set(
      s.people.filter((p) => p !== w && p.site === k && p.station?.key === k).map((p) => p.station.slot),
    );
    const center = position(k);
    for (const slot of new Set([w.station?.key === k ? w.station.slot : w.id % 3, ...available])) {
      if (occupied.has(slot)) continue;
      const [x, z] = stations[slot] || stations[0];
      const goal = { x: center.x + x, z: center.z + z };
      if (!showRoute(s, w, goal).reached) continue;
      w.station = { key: k, slot };
      return goal;
    }
  }
  const front = frontage(k, w);
  return showRoute(s, w, front).reached ? front : access(s, w, position(k));
}
function storeFor(s, w) {
  const valid = (k) => {
    const type = at(s, k);
    return (
      type === "Keep" ||
      type === "Outpost" ||
      (type === "Mill" && w.kind === "wood") ||
      (type === "Market" && w.kind === "gold")
    );
  };
  const stores = Object.keys(s.plots)
    .filter(valid)
    .sort((a, b) => dist(w, position(a)) - dist(w, position(b)));
  for (const key of stores) {
    const point = stopAt(s, w, key);
    if (point) return { point, key };
  }
  return {};
}
export function walkingTo(s, w) {
  if (w.state === "build") return w.approach;
  if (w.state === "idle" || w.state === "work") return null;
  const loaded = w.state === "return";
  const id = loaded ? "drop-" + w.kind : w.site;
  if (!id) return w.destination;
  // A lot can be entered from several streets. Choose another accessible
  // edge or store if a new wall, demolition or raid closes the preferred one.
  const previous = workStops.get(w);
  if (previous && previous.gen === s.navRevision && previous.id === id && at(s, previous.key))
    return previous.point;
  const stop = loaded
    ? storeFor(s, w)
    : { point: source(s, w) ? stopAt(s, w, w.site) : null, key: w.site };
  workStops.set(w, { ...stop, gen: s.navRevision, id });
  return stop.point;
}
export function workRoute(s, w) {
  const goal = walkingTo(s, w);
  if (!goal) return null;
  const leg = showRoute(s, w, goal);
  const orders = w.orders || [];
  if (leg.reached && orders.length && ["move", "return"].includes(w.state)) {
    if (w.state === "return" && w.destination) leg.points.push(w.destination);
    for (const next of orders) leg.points.push(next.site ? position(next.site) : next.destination);
  }
  return leg;
}
function nextOrder(s, w) {
  const next = w.orders?.shift();
  w.progress = w.stuck = 0;
  w.destination = next?.destination || null;
  w.site = next?.site && yields[at(s, next.site)] ? next.site : null;
  w.state = w.site ? "out" : w.destination ? "move" : "idle";
}
function walk(w, p, step) {
  const d = dist(w, p);
  if (!d) return 0;
  const a = Math.min(1, step / d);
  w.dir = Math.atan2(p.x - w.x, p.z - w.z);
  w.x += (p.x - w.x) * a;
  w.z += (p.z - w.z) * a;
  return d * a;
}
function frontage(k, w) {
  const p = position(k);
  return { x: p.x + ((w.id % 3) - 1) * 0.85, z: p.z + 3 };
}
export function villagers(s, dt, note = () => {}) {
  for (let w of s.people) {
    if (w.state === "build") continue;
    w.walking = false;
    if (outer(w) && w.state !== "flee" && s.pures.some((p) => outer(p) && dist(w, p) < 9)) {
      w.orders = [];
      w.state = "flee";
      w.site = null;
      w.destination = { x: 0, z: 3 };
      w.progress = w.stuck = 0;
      note("Villager " + w.id + " fleeing · Clear the route with scouts");
    }
    if (w.state === "idle") continue;
    if (!w.load && w.site && !source(s, w)) {
      w.state = "idle";
      w.site = null;
      continue;
    }
    if (w.state === "work") {
      w.progress += dt;
      if (w.progress < 3.6 - 0.4 * s.era) continue;
      const k = w.site,
        kind = source(s, w);
      let amount = loadSize(s, kind, k);
      if (s.veins[k] != null) {
        amount = Math.min(amount, s.veins[k]);
        s.veins[k] -= amount;
        if (!s.veins[k]) {
          delete s.plots[k];
          delete s.veins[k];
          s.navRevision++;
          if (s.rally === k) s.rally = null;
        }
      }
      w.load = amount;
      w.kind = kind;
      w.state = "return";
      w.progress = 0;
      continue;
    }
    const returning = w.state === "return";
    const goal = walkingTo(s, w);
    if (!goal) {
      note("Villager " + w.id + " · No route to " + (returning ? "storage" : "site"));
      w.site = null;
      w.orders = [];
      w.destination = null;
      w.state = "idle";
      continue;
    }
    const moved = navigate(
      s,
      w,
      goal,
      dt *
        (trained(s, "Relay") ? 1.3 : 1) *
        (w.state === "flee"
          ? 6.8
          : w.load
            ? s.projects.Handcarts && w.kind !== "science"
              ? 4.34
              : 3.85
            : 4.65),
      walk,
      true,
    );
    w.walking = moved > 0;
    w.step += moved;
    if (dist(w, goal) > (w.site && !returning ? 0.094 : 0.45)) {
      w.stuck = moved ? 0 : (w.stuck || 0) + dt;
      if (w.stuck > 2) {
        note("Villager " + w.id + " · Route blocked");
        w.orders = [];
        w.state = "idle";
        w.site = null;
        w.destination = null;
      }
      continue;
    }
    if (returning || (w.state === "flee" && w.load)) {
      if (!returning) w.destination = null;
      s[w.kind] += w.load;
      s.delivered[w.kind] += w.load;
      w.receipt = { kind: w.kind, n: w.load, time: s.time };
      w.load = 0;
      w.state = source(s, w) ? "out" : w.destination ? "move" : "idle";
    } else if (w.site) {
      w.state = "work";
      w.walking = false;
      const p = position(w.site);
      w.dir = Math.atan2(p.x - w.x, p.z - w.z);
    } else {
      nextOrder(s, w);
    }
  }
}
export function sector(k) {
  const { x, z } = position(k);
  return Math.abs(x) > Math.abs(z) ? (x < 0 ? "West" : "East") : z < 0 ? "North" : "South";
}
export function sectors(s) {
  return new Set(
    Object.keys(s.plots)
      .filter((k) => at(s, k) === "Outpost")
      .map(sector),
  );
}
export function beaconOrder(s) {
  if (s.end || s.beacons !== null) return "Signal already sent";
  if (!s.era || s.wave < 2 || sectors(s).size < 3)
    return "Reach Industrial, defeat two special Titans and hold outposts on three sides";
  s.beacons = 120;
  s.nextPack = s.time + 1;
}
