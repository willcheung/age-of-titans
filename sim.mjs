import { strains, strain, fillWall, wallGoal, checkSwarm } from "./swarm.mjs";
import { burning, extinguish, hazardTick } from "./hazards.mjs";
import { headcount, teams, activeTeam, code, meet, caught } from "./squads.mjs";
import {
  castIndex,
  planConstruct,
  nextCast,
  castAtImpact,
  crossBridge,
  footFor,
  fadeConstructs,
  landingLot,
  boundTower,
} from "./hardening.mjs";
import { repairZone, recordImpact, restoreWall } from "./rampart.mjs";
import { production } from "./economy.mjs";
import { mount, rideTick, unitCount, stableAt, hitRider, supporting } from "./expedition.mjs";
import {
  formFor,
  prepareCampaign,
  blockedStrike,
  trained,
  strength,
  vulnerability,
  intercept,
} from "./campaign.mjs";
import {
  jobs,
  reach,
  route,
  idle,
  territory,
  at,
  blocked,
  maps,
  boss,
  giants,
  inside,
  pack,
  land,
  valleys,
  position,
  outer,
  wallLine,
} from "./frontier.mjs";
import {
  construction,
  siteCenter,
  stockVillage,
  addPerson,
  reserve,
  release,
  villagers,
  available,
  sectors,
  natural,
} from "./village.mjs";
import { access, navigate, separate } from "./routes.mjs";
export const eras = ["Frontier", "Industrial", "Metropolis"],
  dwellings = ["Homes", "Apartments", "High-rise"];
// gold, timber, food, knowledge, seconds, purpose
export const plans = {
  Farm: [30, 15, 0, 0, 4, "Harvest food. Group fields for a bonus."],
  Mill: [45, 0, 0, 0, 5, "Harvest timber. Build beside trees."],
  Market: [55, 25, 0, 0, 6, "Trade surpluses for supplies. Build beside housing for more gold."],
  Homes: [25, 20, 0, 0, 4, "Increase unit capacity with each age."],
  Tower: [80, 50, 0, 0, 8, "Guards nearby land and the northern wall."],
  Barracks: [75, 35, 0, 0, 7, "Unlock four more scout slots and faster training."],
  Academy: [80, 40, 0, 0, 8, "Gather knowledge. Build beside housing."],
  Outpost: [100, 55, 0, 0, 8, "Advance the age and boost nearby production outside the city."],
  Wall: [0, 10, 0, 0, 2, "Drag a line to block Pure Titans. Cost per segment."],
  Stable: [
    60,
    35,
    0,
    0,
    7,
    "Train a mounted scout. Riders escort your squad or lure Pure Titans away.",
  ],
  Rider: [55, 0, 55, 0, 7, "One mounted scout. Press 2 to command and X to drop a decoy."],
  Worker: [0, 0, 35, 0, 4, "Train a builder or gatherer."],
  Recruit: [35, 0, 40, 0, 5, "Reinforce the active scout squad."],
  Repair: [0, 25, 0, 0, 12, "Send a builder to restore up to 30 wall points."],
  Douse: [0, 0, 0, 0, 8, "Send villagers to put out the fire."],
  Restore: [0, 15, 0, 0, 6, "Rebuild a ruined structure."],
  Advance: [125, 70, 0, 30, 10, "Advance an age and upgrade economy buildings."],
  Research: [120, 30, 0, 15, 9, "Improve ODM speed and scout strength."],
  Masonry: [90, 55, 0, 25, 8, "Reduce wall damage by 35%."],
  Logistics: [65, 35, 0, 20, 7, "Cut construction and repair times by 35%."],
  Handcarts: [
    85,
    45,
    0,
    18,
    9,
    "Carry 6 more food, wood or gold per delivery. Carts travel faster when loaded.",
  ],
  Irrigation: [75, 50, 0, 18, 8, "Each working farm produces 6 additional food per day."],
  Salvage: [0, 0, 0, 0, 0, "Remove structure for half its gold and timber."],
};
export const builds = [
  "Homes",
  "Farm",
  "Mill",
  "Market",
  "Wall",
  "Tower",
  "Barracks",
  "Academy",
  "Outpost",
  "Stable",
];
export const learn = ["Advance", "Research", "Masonry", "Logistics", "Handcarts", "Irrigation"];
import { sortie, parry } from "./strikes.mjs";
export const tactic = (s) => intercept(s, nextHit(s));
export function newFront() {
  return {
    gates: [false, false, false, false],
    navRevision: 0,
    civilians: 48,
    rider: null,
    decoy: null,
    breaches: 0,
    nextSiege: 120 + Math.random() * 60,
    nextPack: 65 + Math.random() * 25,
  };
}
export function fresh(map = 0, tour = 0) {
  const s = {
    map,
    ...newFront(),
    plots: {
      "0,0": "Keep",
      "0,-2": "Barracks",
      "-2,1": "Farm",
      "2,-1": "Market",
      "-3,-1": "Grove",
      "2,2": "Grove",
    },
    broken: {},
    projects: {},
    tasks: [],
    workers: 6,

    scouts: 4,
    era: 0,
    tier: 0,
    gold: 330,
    food: 190,
    wood: 165,
    science: 0,
    time: 0,
    nextId: 1,
    nextKind: 0,
    peace: true,
    until: 0,
    wave: 0,
    strikes: 0,

    wall: 100,
    end: "",
    boost: 0,
    cooldown: 0,
    steam: 0,
    stun: 0,
    called: false,
    kills: 0,
    pures: [],
    squad: { x: 0, z: -19, mode: "guard", zone: -1, focus: 0, queue: [], gas: 100, rest: 0, target: 0 },
  };
  for (const [x, z] of [
    [-2, -2],
    [1, -1],
    [-2, 2],
    [3, 0],
    [2, 1],
    [-2, 0],
    [-1, -2],
  ])
    s.plots[[x, z]] = "Homes";
  maps[map].packs.forEach((n, i) => spawn(s, i, n));
  prepareCampaign(s, tour);
  s.until = giants[formFor(s)].walk;
  return stockVillage(s);
}
export function cost(s, t) {
  const p = [...plans[t]];
  if (t === "Advance" && s.era === 1) p.splice(0, 4, 240, 120, 0, 75);
  if (t === "Research") {
    p[0] += 65 * s.tier;
    p[3] += 20 * s.tier;
  }
  if (t === "Repair" || t === "Restore" || builds.includes(t)) {
    if (s.projects.Logistics) p[4] *= 0.65;
  }
  if (t === "Recruit") p[4] /= Math.max(1, Math.sqrt(count(s, "Barracks")));
  return p;
}
function count(s, t) {
  return Object.keys(s.plots).filter((k) => at(s, k) === t).length;
}
export function rates(s) {
  const a = {
    army: 4 + 4 * count(s, "Barracks"),
    cap: 8 + count(s, "Homes") * [2, 3, 5][s.era],
    food: 2,
    wood: 0,
    gold: 1,
    science: 0,
  };
  const m = maps[s.map];
  for (const k in s.plots) {
    const t = at(s, k),
      j = jobs.findIndex((i) => i.site === t);
    if (j >= 0) a[jobs[j].resource] += production(s, k, t);
    if (t === "Outpost") a.gold += 10;
  }
  a.wood = Math.round(a.wood * m.income);
  if (s.gates.some(Boolean)) a.gold += 8 + count(s, "Outpost") * 8;
  if (s.map === 2) a.gold *= 2;
  return a;
}
export function act(s, t, key, to = key, selected = []) {
  if (s.end || !plans[t]) return "Order unavailable";
  if (t === "Douse") {
    if (!burning(s, key)) return "No fire here";
    if (s.tasks.some((j) => j.type === "Douse")) return "Crew already dispatched";
  }
  if (t === "Salvage") {
    if (burning(s, key)) return "Put out the fire first";
    const old = s.plots[key];
    if (!old || ["Outpost", "Keep", ...natural].includes(old) || s.tasks.some((a) => a.key === key))
      return "Cannot remove";
    if (old === "Stable" && count(s, "Stable") <= 1 && s.tasks.some((j) => j.type === "Rider"))
      return "Finish training the rider first";
    if (old === "Barracks" && (count(s, "Barracks") <= 1 || rates(s).army - 4 < s.scouts))
      return "Your scouts need these barracks";
    s.gold += Math.floor(plans[old][0] / 2);
    s.wood += Math.floor(plans[old][1] / 2);
    s.navRevision++;
    delete s.plots[key];
    delete s.broken[key];
    return;
  }
  const line = t === "Wall" ? wallLine(key, to) : undefined;
  let [g, w, f, k, seconds] = cost(s, t);
  if (line) {
    if (!line.length) return "Choose clear ground";
    for (const part of line) {
      const reason = blocked(s, part, t);
      if (reason) return reason;
    }
    w *= line.length;
    seconds *= line.length;
  }
  const crew = builds.includes(t) || ["Repair", "Restore", "Douse"].includes(t);
  const queued = (a) => s.tasks.filter((j) => j.type === a).length;
  if (builds.includes(t) && blocked(s, key, t)) return blocked(s, key, t);
  if (t === "Repair" && (s.wall >= 100 || queued(t)))
    return s.wall >= 100 ? "Wall intact" : "Repairs underway";
  if (t === "Restore" && (!s.broken[key] || s.tasks.some((a) => a.key === key)))
    return "No ruins available";
  const zone = t === "Repair" ? repairZone(s) : undefined;
  let crewPlan = [];
  if (crew) {
    const center = zone || siteCenter(key);
    const chosen = s.people.filter((w) => w.state !== "build" && selected.includes(w.id));
    const ready = available(s).sort((a, b) => distance(a, center) - distance(b, center));
    const pool = chosen.length
      ? chosen
      : ready.length
        ? ready
        : s.people.filter((w) => w.site && w.state !== "build");
    if (!pool.length) return "No free builder · Stop a moving villager or train another";
    for (const w of pool) {
      const path = access(s, w, center);
      if (path) crewPlan.push({ w, path });
      if (crewPlan.length >= (chosen.length ? 4 : 1)) break;
    }
    if (!crewPlan.length) return "No route to site · Leave a gap in your walls";
  }
  if (learn.includes(t)) {
    if (!count(s, "Academy")) return "Build an academy first";
    if (s.projects[t] || queued(t)) return "Already researched or queued";
    if ((t === "Advance" && s.era >= 2) || (t === "Research" && s.tier >= 3)) return "Maximum level";
    if (t === "Advance" && territory(s) <= s.era) return "Claim " + (s.era + 1) + " outposts first";
    if (t === "Research" && s.tier > s.era) return "Advance an age first";
  }
  if (t === "Recruit" || t === "Worker" || t === "Rider") {
    if (t === "Rider") {
      if (!stableAt(s)) return "Build a stable first";
      if (s.rider || queued(t)) return "One rider per expedition";
    }
    const a = rates(s);
    if (t === "Recruit" && (!count(s, "Barracks") || s.scouts + queued(t) >= a.army))
      return "Build another barracks";
    if (unitCount(s) + queued("Rider") + queued("Worker") + queued("Recruit") >= a.cap)
      return "Build homes to raise the unit limit";
  }
  if (s.gold < g || s.wood < w || s.food < f || s.science < k)
    return (
      "Need " +
      [g - s.gold, w - s.wood, f - s.food, k - s.science]
        .map((n, i) => (n > 0 ? n + " " + ["gold", "timber", "food", "knowledge"][i] : ""))
        .filter(Boolean)
        .join(", ")
    );
  s.gold -= g;
  s.wood -= w;
  s.food -= f;
  s.science -= k;
  s.tasks.push({
    type: t,
    team: t === "Recruit" && s.wing ? code(s, activeTeam(s)) : undefined,
    line,
    crew,
    key,
    zone,
    total: seconds,
    left: seconds,
    id: s.nextId++,
    paid: [g, w, f, k],
  });
  for (const { w, path } of crewPlan) reserve(s, w, s.tasks.at(-1), path);
}
export function cancel(s, id) {
  const j = s.tasks.find((a) => a.id === id);
  if (!j || s.end) return;
  ["gold", "wood", "food", "science"].forEach((a, i) => (s[a] += j.paid[i]));
  release(s, j);
  s.tasks.splice(s.tasks.indexOf(j), 1);
}
function work(s, dt, note) {
  const busy = new Set();
  for (let j of [...s.tasks]) {
    let t = j.type;
    const lane = learn.includes(t) ? "research" : t;
    if (!j.crew && busy.has(lane)) continue;
    busy.add(lane);
    if (
      (s.stun && j.crew) ||
      (t === "Rider" && !stableAt(s)) ||
      (t === "Recruit" && !count(s, "Barracks")) ||
      (learn.includes(t) && !count(s, "Academy"))
    )
      continue;
    j.contested =
      !!j.line &&
      s.pures.some((p) =>
        j.line.some(
          (k) => distance(position(k), p) < 4.5 || (p.touchdown > -21 && k === landingLot(s)),
        ),
      );
    if (j.crew) {
      if (!construction(s, j, dt)) {
        cancel(s, j.id);
        note("Route lost · Construction refunded");
        continue;
      }
    } else j.left -= dt;
    if (j.left > 0) continue;
    if (j.line) {
      for (const k of j.line) s.plots[k] = "Wall";
      s.navRevision++;
    } else if (builds.includes(t)) {
      s.plots[j.key] = t;
      s.navRevision++;
    }
    release(s, j);
    if (t === "Advance") s.era++;
    if (t === "Research") s.tier++;
    if (learn.includes(t) && t !== "Research" && t !== "Advance") s.projects[t] = true;
    if (t === "Worker") {
      s.workers++;
      addPerson(s);
    }
    if (t === "Recruit") {
      s.scouts++;
      if (s.wing && j.team === "B") s.wing.count++;
    }
    if (t === "Rider") mount(s, j.key);
    if (t === "Repair") restoreWall(s, j.zone);
    if (t === "Restore") delete s.broken[j.key];
    s.tasks.splice(s.tasks.indexOf(j), 1);
    if (t === "Douse") {
      extinguish(s, j.key, note);
      continue;
    }
    note(
      t === "Outpost"
        ? "Outpost established · Nearby production increased"
        : t === "Advance"
          ? eras[s.era] + " age"
          : t === "Repair"
            ? "Wall restored to " + s.wall + "%"
            : t === "Rider"
              ? "Mounted scout ready · 2 to command · X to lure"
              : t + " complete",
    );
  }
}
function spawn(s, i, n) {
  const v = valleys[i];
  for (let j = 0; j < n; j++) {
    let id = s.nextId++,
      kind = s.nextKind ?? (id - 1) % strains.length,
      h = strains[kind].h,
      hp = 18 + Math.round(h * 2) + s.wave * 3;
    s.nextKind = (kind + 1) % strains.length;
    let a = ((j + 0.2) * 6.28) / n;
    let x = v.x * 6 + Math.cos(a) * (v.x ? 8 : 12),
      z = v.z * 6 + Math.sin(a) * (v.x ? 12 : 8);
    // Do not materialize inside a player-built settlement.
    if (Object.keys(s.plots).some((k) => Math.hypot(x - position(k).x, z - position(k).z) < 5)) {
      if (v.x) x = Math.sign(v.x) * 69;
      else z = 65;
    }
    s.pures.push({
      id,
      zone: i,
      kind,
      h,
      hp,
      max: hp,
      x,
      z,
      x0: x,
      z0: z,
      dir: Math.PI,
      walk: 0,
      attack: 4 + j * 0.6,
    });
  }
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const home = { x: 0, z: -19 };

function move(a, b, step) {
  const d = distance(a, b);
  if (!d) return 0;
  const f = Math.min(d, step) / d;
  a.dir = Math.atan2(b.x - a.x, b.z - a.z);
  a.x += (b.x - a.x) * f;
  a.z += (b.z - a.z) * f;
  return d * f;
}
export function command(s, mode, x = 0, z = 0, append = false, q = activeTeam(s)) {
  if (s.end || q.rest) return "Squad refueling at HQ";
  if (mode === "hunt" && (!valleys[x] || !pack(s, x).length)) return "Area clear";
  if (mode === "focus" && !s.pures.some((p) => p.id === x)) return "Target lost";
  if (mode === "boss" && s.peace) return "No special Titan in sight";
  if (mode === "move" && (!Number.isFinite(x + z) || Math.abs(x) > 69 || z < -76 || z > 66))
    return "Beyond patrol range";
  if (append && mode === "move" && q.mode === "move") {
    q.queue.push({ x, z });
    return;
  }
  q.queue = [];
  q.mode = mode;
  q.focus = 0;
  q.target = 0;
  q.zone = -1;
  if (mode === "move") q.point = { x, z };
  if (mode === "hunt") q.zone = x;
  if (mode === "focus") {
    q.focus = x;
    q.zone = s.pures.find((p) => p.id === x).zone;
  }
}
export function rush(s) {
  if (s.cooldown) return "Rush recharging";
  if (!teams(s).some((q) => !q.rest && q.target)) return "Engage a Titan first";
  s.boost = 5;
  s.cooldown = trained(s, "Resolve") ? 13 : 20;
}
export function startWave(s) {
  if (s.end || !s.peace) return;
  if (s.wave === 7 && territory(s) < 3) return "Build three outposts beyond the wall";

  s.peace = false;
  s.tactic = { spent: -1, cooldown: 0, exposed: 0 };
  for (const q of teams(s)) {
    q.counter = 3;
    delete q.counterHand;
    delete q.swat;
  }
  s.until = giants[formFor(s)].walk;
  s.strikes = 0;
  s.raids = 0;
  s.prevented = 0;
  s.incursion = null;
  s.called = false;
  s.steam = 0;
  s.stun = 0;
  if (s.wave % 2 === 1 && s.pures.length < 18) spawn(s, s.wave % 3, 2);
}
export const nextHit = (s) => {
  let g = giants[formFor(s)];
  if (formFor(s) === 1)
    return s.until + g.period * (1 + Math.floor(s.strikes / 2)) + 0.92 * Math.ceil(s.strikes / 2);
  return !g
    ? Infinity
    : s.until + (g.climb ?? (formFor(s) === 3 ? 0.2 : g.period)) + s.strikes * g.period;
};
export const damage = (s) =>
  Math.round(
    [14, 10, 0, s.strikes ? 12 : 25, 0, 0, 19, nextCast(s).wall][formFor(s)] *
      (s.projects.Masonry ? 0.65 : 1),
  );
function raidSite(s, d) {
  return (
    Object.keys(s.plots)
      .filter(
        (k) => at(s, k) && !["Keep", ...natural, "Wall"].includes(s.plots[k]) && !land.get(k).exterior,
      )
      .sort((a, b) => distance(position(a), d) - distance(position(b), d))[0] || null
  );
}
// A climber picks a visible target and crosses the streets between raids.
// A saved encounter preserves the target, foot phase, and direction of travel.
function advanceRaid(s, dt) {
  const form = formFor(s);
  if (!giants[form].climb || s.until > 0) return;
  if (!s.incursion) {
    const p = { x: route[form], z: form === 4 ? -23.2 : -22 };
    const site = raidSite(s, p);
    let dir = 0;
    if (site) {
      const goal = position(site);
      dir = Math.atan2(goal.x - p.x, goal.z - p.z);
      const travel = Math.max(0, distance(p, goal) - (form === 4 ? 5.85 : 3.75));
      p.x += Math.sin(dir) * travel;
      p.z += Math.cos(dir) * travel;
    }
    s.incursion = { ...p, site, dir, step: 0, pace: 0 };
  }
  if (!inside(s)) return;
  const a = s.incursion;
  if (!a.site || !at(s, a.site)) a.site = raidSite(s, a);
  if (!a.site) {
    a.pace = 0;
    return;
  }
  const goal = position(a.site),
    jaw = formFor(s) === 4;
  const dx = goal.x - a.x,
    dz = goal.z - a.z;
  const delta = Math.atan2(dx, dz) - a.dir;
  a.dir += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 7);
  const stride = jaw ? 7.8 : 5.99;
  const step = Math.max(0, Math.min(dt * stride, Math.hypot(dx, dz) - (jaw ? 5.85 : 3.75)));
  a.pace += ((step > 0.001 ? 1 : 0) - a.pace) * Math.min(1, dt * 7);
  if (step > 0) {
    const len = Math.hypot(dx, dz);
    a.x += (dx / len) * step;
    a.z += (dz / len) * step;
    a.step += step;
  }
}
function wreck(s, note) {
  const d = boss(s);
  const k = inside(s) ? s.incursion?.site : raidSite(s, { x: d.x, z: -22 });
  if (k && at(s, k)) {
    if (inside(s) && distance(d, position(k)) > (formFor(s) === 4 ? 7.45 : 6)) return;
    s.broken[k] = true;
    s.lastWreck = { at: s.time, key: k };
    note(s.plots[k] + " disabled · Send a builder");
  }
}
export const squadHP = (s, q = activeTeam(s)) => headcount(s, q) * 36 - q.wounds;
export function evade(s) {
  if (s.end) return "Evade unavailable";
  // One key dodges with every engaged squad that still has gas.
  const engaged = teams(s).filter((q) => q.target);
  let dodged = false,
    trapped = false;
  for (const q of engaged.length ? engaged : [activeTeam(s)]) {
    if (caught(s, q)) {
      trapped = true;
      continue;
    }
    if (q.rest || q.dodgeCD || q.gas < 6) continue;
    q.evadedAt = s.time;
    q.evade = 1.55;
    q.dodgeCD = 6;
    q.gas -= 6;
    dodged = true;
  }
  if (!dodged) return trapped ? "Caught in crystal · Evade just before the hit" : "Evade unavailable";
}
function hitScouts(s, q, damage, note, attacker = -1) {
  if (q.rest || q.recoil > 0) return;
  q.swat = {
    at: s.time,
    attacker,
    dodged: !!q.evade,
    hand: attacker > 0 ? attacker % 2 : q.counterHand,
  };
  if (q.evade) {
    if (s.drill) s.drill.dodges++;
    parry(s, q);
    q.result = "Dodged";
    q.flash = s.time;
    return;
  }
  q.gas = Math.max(0, q.gas - 7);
  damage = Math.round(damage * (trained(s, "Rescue") ? 0.75 : 1));
  q.wounds += damage;
  q.recoil = 0.44;
  q.flash = s.time;
  q.result = "−" + damage + " HP";
  if (q.wounds >= 36) {
    if (headcount(s, q) > 1) {
      q.wounds = s.wing ? Math.min(35, q.wounds - 36) : 0;
      s.scouts--;
      if (q === s.wing) q.count--;
      q.lost++;
      q.result = "Scout lost";
      note("Scout lost · Train a replacement at the barracks");
    } else {
      q.wounds = 0;
      q.gas = 0;
      q.result = "Wounded · Retreat";
    }
  }
}
// Scouts only have a clean angle on a braced Titan. The Colossal is
// wreathed in steam until it raises its foot for the first kick.
export function approachPower(s) {
  if (s.drill) return s.until > 0 ? 0.38 : 1;
  if (s.until > 0) return 0.1;
  if (formFor(s) === 0 && !s.strikes && nextHit(s) > 0.66) return 0.34;
  return 1;
}
function engage(s, q, b, dt, note) {
  const d = distance(q, b),
    startX = q.x,
    startZ = q.z;
  const homePoint = q === s.wing ? { x: 6, z: -19 } : home;
  for (let key of ["evade", "dodgeCD", "recoil"]) q[key] = Math.max(0, q[key] - dt);
  const engaging = !s.peace && (s.until <= 0 || q.mode === "boss");
  const defending = q.mode === "guard" && !s.peace;
  let foes = s.pures
    .filter((p) => p.zone === q.zone || distance(p, q) < 12 || (q.mode === "guard" && !outer(p)))
    .sort((a, b) => distance(a, q) - distance(b, q));
  let prey =
    foes.find((p) => p.id === q.focus) || (q.mode === "guard" ? foes.find((p) => !outer(p)) : foes[0]);
  q.target = 0;
  if (q.zone >= 0 && !pack(s, q.zone).length) {
    q.mode = "hold";
    q.zone = -1;
  }
  if (q.rest) {
    q.rest = Math.max(0, q.rest - dt);
    move(q, homePoint, 17 * dt);
    if (!q.rest) {
      q.gas = 100;
      q.wounds = 0;
      q.mode = "guard";
      note("Scouts refueled");
    }
  } else {
    let duel = q.mode === "boss" || (defending && engaging);
    let point = duel
      ? b
      : q.mode === "join"
        ? s.squad
        : q.mode === "guard"
          ? foes.find((p) => !outer(p)) || homePoint
          : q.mode === "move"
            ? q.point
            : prey;
    if (caught(s, q)) point = null;
    if (duel && s.steam) move(q, home, dt * 13);
    else if (point) move(q, point, dt * (10 + s.tier * 1.7 + (q.mode === "join" ? 4 : 0)));
    if (q.mode === "move" && distance(q, q.point) < 0.1) {
      if (q.queue.length) q.point = q.queue.shift();
      else q.mode = "hold";
    }
    if (
      (duel || (!s.peace && q.mode === "hold" && d < 10)) &&
      distance(q, b) < (formFor(s) === 0 ? 14 : 9) &&
      !s.steam
    )
      q.target = -1;
    else if (prey && !duel && distance(q, prey) < 6) q.target = prey.id;
    if (q.mode === "guard" && !q.target && distance(q, homePoint) < 5) {
      q.gas = Math.min(100, q.gas + dt * 15);
      q.wounds = Math.max(0, q.wounds - dt * 6);
    }
    if (q.target === -1) {
      q.counter -= dt;
      // Commit the free arm before drawing back. The other arm may already be
      // delivering a blow to the rampart, even as the strike counter rolls over.
      if (q.counter <= 0.966 && q.counterHand == null) {
        const i = formFor(s),
          previous = i === 1 && s.strikes % 2 ? 0.92 : giants[i].period;
        const winding = s.strikes && nextHit(s) > previous - 0.534;
        q.counterHand = i === 1 || i === 3 || i === 6 ? (s.strikes + (winding ? 0 : 1)) % 2 : 1;
      }
      if (q.counter <= 0) {
        hitScouts(s, q, [11, 13, 10, 14, 10, 7, 13, 15][formFor(s)], note);
        q.counter = [6, 4, 4.5, 6, 3.5, 5, 5.5, 6][formFor(s)];
        delete q.counterHand;
      }
    } else {
      q.counter = 3;
      delete q.counterHand;
    }
  }
  const power = (2.91 + s.tier * 1.545) * (s.boost ? 2.2 : 1) * (supporting(s, q) ? 1.2 : 1);
  const special = q.target === -1;
  const height = special ? giants[formFor(s)].height : prey?.h || 6;
  const amount = sortie(
    s,
    q,
    height,
    dt,
    special ? power * vulnerability(s) * approachPower(s) : power,
  );
  if (special) s.hp -= amount;
  else if (q.target && prey) prey.hp -= amount;
  const flying = q.target || Math.hypot(q.x - startX, q.z - startZ) > 0.0001;
  q.air = Math.max(0, Math.min(1, (q.air || 0) + dt * (flying ? 3.5 : -1.52)));
}
function fight(s, dt, note) {
  const b = boss(s);
  fadeConstructs(s, note);
  const units = teams(s);
  for (const q of units) engage(s, q, b, dt, note);
  const towers = Object.keys(s.plots)
    .filter((k) => at(s, k) === "Tower" && !boundTower(s, k))
    .map((k) => ({ x: land.get(k).x * 6, z: land.get(k).z * 6 }));
  if (!s.peace && s.until <= 0)
    s.hp -=
      towers.filter((p) => distance(p, b) < reach.siege).length *
      dt *
      (formFor(s) === 3 && !s.tactic.cracked ? 2 : 5 + s.era) *
      (s.tactic.shield > 0 ? 0.5 : 1);
  // Recompute right-of-way each step so a lured, defeated or blocked
  // Titan immediately yields its spot. Equal distances use stable IDs.
  if (!s.gates.some(Boolean)) fillWall(s);
  let first = null,
    gap = 7;
  for (let p of [...s.pures]) {
    let nearest = s.squad;
    if (
      s.wing &&
      !s.wing.rest &&
      outer(p) === outer(s.wing) &&
      (nearest.rest || outer(p) !== outer(nearest) || distance(s.wing, p) < distance(nearest, p))
    )
      nearest = s.wing;
    if (pursue(s, p, nearest, dt, note)) {
      const d = distance(p, footFor(s));
      if ((p.step > 0 || d < 0.39) && (d < gap || (d === gap && p.id < first?.id))) {
        first = p;
        gap = d;
      }
    }
    if (towers.some((t) => distance(t, p) < reach.Tower)) p.hp -= dt * 6;
    if (p.hp <= 0) {
      s.pures.splice(s.pures.indexOf(p), 1);
      s.gold += trained(s, "Bounty") ? 30 : 15;
      s.wood += 8;
      s.kills++;
      for (const q of units) if (q.target === p.id) q.target = 0;
      if (!pack(s, p.zone).length) {
        for (const q of units)
          if (q.zone === p.zone) {
            q.mode = "hold";
            q.zone = -1;
            q.focus = 0;
          }
        note("Pack eliminated · +" + (trained(s, "Bounty") ? 30 : 15) + " gold · +8 timber");
      } else note("Titan down · +" + (trained(s, "Bounty") ? 30 : 15) + " gold · +8 timber");
    }
  }
  separate(s, first);
  for (const q of units)
    if (!q.gas && !q.rest) {
      q.rest = 12;
      q.target = 0;
      q.mode = "guard";
      q.queue = [];
      q.zone = -1;
      note("Out of gas · Returning to headquarters");
    }
  meet(s, note);
}
export function tick(s, dt, note = () => {}) {
  if (s.end) return;
  let day = Math.floor(s.time / 10);
  s.time += dt;
  for (let k of ["cooldown", "boost", "steam", "stun"]) s[k] = Math.max(0, s[k] - dt);
  for (const key of ["cooldown", "exposed", "shield", "snare"])
    s.tactic[key] = Math.max(0, (s.tactic[key] || 0) - dt);
  work(s, dt, note);
  villagers(s, dt, note);
  rideTick(s, dt, note);
  if (s.peace && s.time >= s.nextSiege) startWave(s);
  if (s.time >= s.nextPack) {
    // Send a coherent group down one approach, then leave a longer interval to build.
    // Beacon defense keeps smaller reinforcements on its shorter clock.
    const alarm = s.beacons !== null,
      zone = Math.floor(Math.random() * 3);
    const room = 18 + 2 * s.map - s.pures.length;
    if (room > 0) {
      const n = Math.min(room, alarm ? 2 + s.map : 6 + s.map);
      spawn(s, zone, n);
      if (n >= 5)
        note("Swarm · " + n + " Pure Titans on the " + ["east", "west", "south"][zone] + " flank");
    }
    s.nextPack = s.time + (alarm ? 28 : 95 + Math.random() * 42);
  }
  if (!s.peace) {
    s.until -= dt;
    advanceRaid(s, dt);
  }
  fight(s, dt, note);
  // If the last resident falls on the final blow the town has still been lost.
  if (s.end) return;
  hazardTick(s, note);
  if (!s.peace) {
    if (s.hp <= 0) {
      if (s.drill) {
        s.hp = 0;
        s.end = "Drill cleared";
        return;
      }
      s.gold += 105;
      s.wood += 45;
      s.science += 10;
      for (const q of teams(s))
        if (q.mode === "boss" || q.target === -1) command(s, "guard", 0, 0, false, q);
      if (++s.wave === 8) {
        s.end = "Victory";
        return;
      }
      s.peace = true;
      s.incursion = null;
      s.nextSiege = s.time + 85 + Math.random() * 55;
      s.hp = s.max = strength(s);
      s.until = giants[formFor(s)].walk;
      s.strikes = 0;
      s.steam = 0;
      s.stun = 0;
      s.tactic = { spent: -1, cooldown: 0, exposed: 0 };
    } else {
      const form = formFor(s);
      if (form === 2 && s.until <= 0 && !s.called) {
        s.called = true;
        spawn(s, 1, 2);
        note("Scream · Reinforcements from the west");
      }
      if (nextHit(s) <= 0) {
        const prevented = blockedStrike(s);
        const phase = castIndex(s),
          construct = nextCast(s);
        if (form === 7) s.tactic.previous = phase;
        const loss = prevented
          ? [0, 1, 3].includes(form)
            ? Math.floor(damage(s) * 0.25)
            : 0
          : damage(s);
        s.strikes++;
        s.lastHit = loss;
        if (prevented) {
          s.prevented = s.strikes;
          note("Counter successful · " + s.tactic.result);
        } else {
          if (form === 0 && s.strikes % 2 === 0) s.steam = 3;
          if (form === 6) s.stun = 3;
          if (form === 7) {
            castAtImpact(s, phase, note);
            s.stun = construct.stun;
            if (phase === 1) {
              const trapped = [];
              for (const q of teams(s))
                if (q.target === -1) {
                  if (q.evade) {
                    q.result = "Escaped";
                    q.flash = s.time;
                  } else trapped.push(code(s, q));
                }
              if (trapped.length) {
                s.tactic.snare = 2;
                s.tactic.bound = trapped;
              }
            }
            if (phase === 2) s.tactic.shield = 4;
          }
          if (inside(s) || (form === 7 && (phase === 1 || phase === 3))) wreck(s, note);
          if (form === 5) {
            if (s.strikes % 2 === 1) spawn(s, 0, 2);
            s.food = Math.max(0, s.food - 30);
            note("Cart support · −30 food");
          } else if (loss) note((form === 7 ? construct.name + " · " : "") + "Wall −" + loss + "%");
        }
        if (form === 7) planConstruct(s);
        if ((inside(s) || form === 5) && !prevented) s.raids++;
        if (loss > 0) recordImpact(s, loss);
        s.wall = Math.max(0, s.wall - loss);
        if (!s.wall) s.end = "The wall fell";
        if ((inside(s) || form === 5) && s.raids >= 8) s.end = "Headquarters overrun";
      }
    }
  }
  checkSwarm(s, note);
  if (s.drill && !s.end && s.time >= s.drill.limit) s.end = "Time ran out";
  if (s.beacons !== null && !s.end) {
    if (sectors(s).size < 3) {
      s.beacons = null;
      note("Signal lost · Rebuild and light the beacons again");
    } else if ((s.beacons -= dt) <= 0) {
      s.beacons = 0;
      s.end = "Beacon victory";
    }
  }
  if (Math.floor(s.time / 10) > day) {
    const r = rates(s);
    for (let k of ["food", "wood", "gold", "science"]) s[k] += r[k];
  }
}

// People beyond the rampart attract nearby stragglers. Unopposed Titans follow
// the crowd to an open gate, or press against the nearest closed flank.
function pursue(s, p, q, dt, note) {
  const outside = outer(p);
  const lure = s.decoy && outside === outer(s.decoy) && distance(s.decoy, p) < 22;
  const mounted =
    !lure &&
    s.rider &&
    outside === outer(s.rider) &&
    distance(s.rider, p) < 12 &&
    (outside !== outer(q) || q.rest || distance(s.rider, p) < distance(q, p));
  const chasing = !lure && !mounted && distance(p, q) < 10 && !q.rest && outside === outer(q);
  p.lured = !!lure;
  p.riderTarget = !!mounted;
  if (!chasing) p.dueling = false;
  if (
    ((q.target !== p.id && s.squad.target !== p.id && s.wing?.target !== p.id) || p.crossing != null) &&
    crossBridge(s, p, dt, move, note)
  ) {
    p.dueling = false;
    return p.crossing == null && outer(p);
  }
  let site,
    goal,
    work,
    near = outside ? 21 : Infinity;
  if (!chasing && !mounted && !lure) {
    for (const key of Object.keys(s.plots)) {
      if (
        land.get(key).exterior !== outside ||
        !at(s, key) ||
        ["Wall", ...natural, "Keep"].includes(s.plots[key])
      )
        continue;
      const pt = position(key),
        d = distance(p, pt);
      if (d < near) {
        near = d;
        site = key;
        goal = pt;
      }
    }
    if (outside)
      for (const w of s.people) {
        if (w.state === "build" || !outer(w)) continue;
        const d = distance(p, w);
        if (d < Math.min(near, 13)) {
          near = d;
          goal = w;
          site = null;
        }
      }
    for (const j of s.tasks) {
      if (!j.crew || !j.key || land.get(j.key).exterior !== outside) continue;
      const pt = position(j.key),
        d = distance(p, pt);
      if (d < near) {
        near = d;
        work = j;
        site = null;
        goal = pt;
      }
    }
  }
  if (!chasing) p.dueling = false;
  const waiting = outside && !chasing && !mounted && !lure && !goal && !s.gates.some(Boolean);
  if (lure) goal = s.decoy;
  else if (mounted) goal = s.rider;
  else if (chasing) goal = q;
  else if (waiting) goal = wallGoal(p);
  else goal ??= { x: 0, z: 0 };
  p.feeding = Math.max(0, (p.feeding || 0) - dt);
  const stop = waiting ? 0.22 : 3.25;
  p.step =
    distance(p, goal) > stop && !p.feeding
      ? navigate(
          s,
          p,
          goal,
          dt *
            (lure ? 4.3 : (chasing || mounted ? 3.2 : waiting ? 1.72 : 2.68) * strain(p).speed) *
            (s.map === 2 ? 1.32 : 1),
          move,
        )
      : 0;
  p.walk += p.step;
  p.press = waiting && !p.step;
  // A grappling squad converges on the Titan's own origin. Once it is
  // inside the torso, tiny separation corrections no longer give a heading.
  if (!p.step && waiting) p.dir = Math.atan2(-p.x, -p.z);
  else if (!p.step && (!chasing || distance(p, goal) > 0.86))
    p.dir = Math.atan2(goal.x - p.x, goal.z - p.z);
  if (outside && !outer(p)) {
    s.breaches++;
    note("Breach · Close gates and recall scouts with G");
  }
  if (
    lure ||
    waiting ||
    work?.travel ||
    goal?.state ||
    distance(p, goal) > 3.85 ||
    outside !== outer(goal)
  ) {
    p.dueling = false;
    p.duelTeam = undefined;
    return;
  }
  if (mounted) {
    if (!p.chasingRider) p.attack = Math.min(p.attack, 1.16);
    p.chasingRider = true;
    p.attack -= dt;
    if (p.attack <= 0) {
      hitRider(s, note);
      p.attack = 3.5;
    }
    return;
  }
  p.chasingRider = false;
  if (chasing && !p.dueling) p.attack = Math.min(p.attack, 1.15);
  p.dueling = chasing;
  p.duelTeam = chasing ? code(s, q) : undefined;
  p.attack -= dt;
  if (p.attack > 0) return;
  p.attack = chasing ? 4 : 6;
  if (chasing) {
    hitScouts(s, q, 10, note, p.id);
    return;
  }
  if (work) {
    s.tasks.splice(s.tasks.indexOf(work), 1);
    release(s, work, true);
    s.workers--;
    p.feeding = 1.5;
    note("Builder lost · Worksite destroyed");
  } else {
    if (site) s.broken[site] = true;
    if (outside) {
      note("Outlying " + s.plots[site] + " destroyed");
      return;
    }
    s.civilians = Math.max(0, s.civilians - 2);
    p.feeding = 1.5;
    note((site ? s.plots[site] + " destroyed · " : "") + "2 residents eaten");
    if (!s.civilians) s.end = "The city was devoured";
  }
}
