import { formFor } from "./campaign.mjs";
// Lots are six world units wide. The two rings along the original rampart stay clear.
export const plotSize = 6;
export const reach = { Tower: 20, siege: 40, Outpost: 21 };
export const land = new Map();
export const gates = [
  { x: 0, z: -27 },
  { x: -27, z: 0 },
  { x: 0, z: 27 },
  { x: 27, z: 0 },
];
export const position = (k) => {
  const { x, z } = land.get(k);
  return { x: x * plotSize, z: z * plotSize };
};
export const keyOf = (x, z) => [Math.round(x / plotSize), Math.round(z / plotSize)].join();
export const outer = (p) => Math.max(Math.abs(p.x), Math.abs(p.z)) > 27;
for (let x = -10; x <= 10; x++)
  for (let z = -11; z <= 10; z++) {
    const d = Math.max(Math.abs(x), Math.abs(z));
    if (d === 4 || d === 5 || Math.hypot(x, z) > 12.6) continue;
    land.set([x, z].join(), { x, z, exterior: d > 5 });
  }
export function wallLine(from, to) {
  const a = land.get(from),
    b = land.get(to);
  if (!a || !b) return [];
  let dx = b.x - a.x,
    dz = b.z - a.z;
  if (Math.abs(dx) >= Math.abs(dz)) dz = 0;
  else dx = 0;
  return Array.from({ length: Math.abs(dx + dz) + 1 }, (_, i) =>
    [a.x + i * Math.sign(dx), a.z + i * Math.sign(dz)].join(),
  );
}
export const valleys = [
  { x: 8, z: 0 },
  { x: -8, z: 0 },
  { x: 0, z: 8 },
];
export const hub = (v) => [v.x, v.z].join();
export const neighbors = (k) => {
  const [x, z] = k.split(",").map(Number);
  return [
    [x - 1, z],
    [x + 1, z],
    [x, z - 1],
    [x, z + 1],
  ].map((a) => a.join());
};
export function bonus(s, k, t) {
  const lot = land.get(k);
  let extra = lot?.exterior && jobs.some((j) => j.site === t) ? 6 : 0;
  if (
    lot?.exterior &&
    Object.keys(s.plots).some(
      (key) =>
        at(s, key) === "Outpost" &&
        Math.hypot(land.get(key).x - lot.x, land.get(key).z - lot.z) <= reach.Outpost / plotSize,
    )
  )
    extra += 6;
  const count = (type) => neighbors(k).filter((n) => s.plots[n] === type && !s.broken[n]).length;
  if (t === "Market") extra += 6 * count("Homes");
  if (t === "Mill") extra += 5 * count("Grove");
  if (t === "Farm") extra += 4 * count("Farm");
  if (t === "Academy") extra += 2 * count("Homes");
  return extra;
}

export const maps = [
  {
    name: "Shiganshina",
    theme: "Heartland",
    info: "Gentle start · Rich forests",
    packs: [2, 3, 4],
    income: 1,
    blocks: ["10,-3", "10,-2", "-10,3", "-3,10", "3,10"],
  },
  {
    name: "Frost Pass",
    theme: "Highlands",
    info: "Narrow passes · Extra timber",
    packs: [4, 3, 5],
    income: 1.45,
    blocks: [
      "6,-3",
      "6,-2",
      "7,-3",
      "10,2",
      "10,3",
      "-10,-3",
      "-10,-2",
      "-6,3",
      "-6,2",
      "-7,3",
      "-3,6",
      "-3,7",
      "-2,6",
      "3,6",
      "3,7",
      "2,6",
      "3,10",
    ],
  },
  {
    name: "Amber Reach",
    theme: "Badlands",
    info: "Fast packs · Double trade",
    packs: [5, 5, 5],
    income: 1,
    blocks: [
      "8,2",
      "8,3",
      "7,-2",
      "7,-3",
      "-9,2",
      "-9,3",
      "-7,-2",
      "-7,-3",
      "-1,9",
      "-1,10",
      "1,6",
      "1,7",
    ],
  },
];
export const giants = [
  { height: 60, walk: 22, period: 6, reach: 13, power: "Gate kick · Steam repels scouts" },
  { height: 15, walk: 12, period: 3.6, reach: 5.8, power: "Hardened fists · Double strikes" },
  { height: 14, walk: 13, period: 5, reach: 4.03, power: "Scream calls a pack · Wall climb", climb: 9 },
  { height: 15, walk: 12, period: 5, reach: 4.35, power: "Gate charge · Resists towers" },
  {
    height: 5,
    walk: 8,
    period: 3.5,
    reach: 7.3,
    power: "Vault · Claws tear through buildings",
    climb: 3.6,
  },
  { height: 4, walk: 10, period: 5, reach: 10, power: "Mobile support · Reinforcements" },
  { height: 17, walk: 16, period: 6, reach: 18, power: "Ranged boulders · Stuns repairs" },
  { height: 15, walk: 14, period: 5, reach: 7, power: "Hardening · Six crystal constructs" },
];
export const route = [0, -10, 13, 0, -13, 9, -11, 11];
export const inside = (s) => !!giants[formFor(s)]?.climb && -s.until >= giants[formFor(s)].climb;
export const jobs = [
  { name: "Farmers", site: "Farm", rate: 9, resource: "food" },
  { name: "Loggers", site: "Mill", rate: 8, resource: "wood" },
  { name: "Traders", site: "Market", rate: 9, resource: "gold" },
  { name: "Scholars", site: "Academy", rate: 4, resource: "science" },
];
export const idle = (s) => s.people.filter((w) => w.state === "idle").length;
export const pack = (s, i) => s.pures.filter((p) => p.zone === i);
export const territory = (s) => Object.keys(s.plots).filter((k) => at(s, k) === "Outpost").length;
export const at = (s, k) => (s.plots[k] && !s.broken[k] ? s.plots[k] : null);
export function blocked(s, k, t) {
  const lot = land.get(k);
  if (!lot || maps[s.map].blocks.includes(k)) return "Outside buildable ground";
  if (s.plots[k] || s.tasks.some((a) => a.key === k || a.line?.includes(k))) return "Site occupied";
  if (t === "Outpost" && !lot.exterior) return "Place outposts outside the city";
  const p = position(k);
  if (
    s.pures.some(
      (v) => outer(v) === lot.exterior && Math.hypot(v.x - p.x, v.z - p.z) < (t === "Wall" ? 5 : 9),
    )
  )
    return "Too close to a Titan · Send scouts";
  return "";
}
// The hands need to stay within reach of the coping during a pull-up.
// Draw the body into the wall before rolling over the parapet.
export function liftFor(i, climb) {
  if (i === 4) return 4 * 14 * climb * (1 - climb);
  if (climb >= 0.53) return 11 * (1 - (Math.max(0, climb - 0.7) / 0.3) ** 2);
  const a = Math.max(0, (climb - 0.031) / 0.499);
  return 11 * a * a * a * (10 + a * (6 * a - 15));
}
export function boss(s) {
  const i = formFor(s),
    g = giants[i],
    a = 1 - Math.max(0, s.until) / g.walk;
  const travel = 34 * (i === 3 ? a * a : a);
  const climb = g.climb ? Math.max(0, Math.min(1, -s.until / g.climb)) : 0;
  if (climb === 1 && s.incursion) return { ...s.incursion, climb, travel };
  const vault = i === 4;
  const u = Math.min(1, Math.max(0, (climb - (vault ? 0.167 : 0.32)) / (vault ? 0.662 : 0.48)));
  const pull = vault ? 0 : Math.min(1, Math.max(0, (climb - 0.086) / 0.176));
  const inset = pull * pull * (3 - 2 * pull) * 1.427;
  const lateral = i === 5 ? Math.sin((Math.max(0, -s.until) * Math.PI) / 5) * 12 : 0;
  const landAt = climb > 0 ? s.incursion : null;
  const f = Math.max(0, Math.min(1, (climb - (vault ? 0.27 : 0.515)) / (vault ? 0.703 : 0.477)));
  const ease = f * f * (3 - 2 * f);
  return {
    x: route[i] + lateral + (landAt ? ease * (landAt.x - route[i]) : 0),
    z:
      -27 -
      g.reach -
      34 +
      travel +
      inset +
      (g.reach - inset + (vault ? 3.8 : 5)) * u * u * (3 - 2 * u) +
      (landAt ? ease * (landAt.z + (vault ? 23.2 : 22)) : 0),
    dir: landAt ? landAt.dir * ease : 0,
    travel,
    climb,
  };
}
