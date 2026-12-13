// The same cast drives the campaign, the isolated gate exercise and the 3D guide.
// "kind" is serialized. Old saves retain their original height, health and position.
export const strains = [
  // Name, gait, height, pace, shoulders, waist, hips, girth, leg length, skull, stride, knee lift.
  ["Crooked", "Lurch", 6.2, 1.02, 0.86, 0.62, 0.69, 0.85, 1.04, 1.01, 3.15, 0.61],
  ["Grinning", "Sway", 7.5, 0.98, 0.94, 0.55, 0.74, 0.86, 1.11, 0.98, 3.57, 0.46],
  ["Sprinter", "Sprint", 6.8, 1.24, 1.15, 0.73, 0.78, 1.07, 1, 1.07, 3.9, 0.89],
  ["Heavy", "Prance", 8.1, 0.89, 1.28, 1.23, 1.09, 1.24, 0.92, 1.06, 2.9, 0.93],
  ["Hollow", "Trudge", 8.6, 0.85, 1.2, 0.92, 0.88, 1.06, 1.05, 1.14, 3.02, 0.42],
  ["Clenched", "Bound", 5.1, 1.09, 1.14, 0.99, 0.95, 1.29, 0.82, 1.32, 2.96, 0.83],
  ["Whistler", "Skitter", 5.6, 1.21, 0.81, 0.49, 0.54, 0.67, 1.09, 1.14, 3.45, 0.94],
  ["Howling", "Flail", 7.1, 0.97, 0.86, 0.55, 0.62, 0.77, 1.15, 1.04, 3.32, 0.77],
  ["Bald", "Shuffle", 6.6, 0.92, 0.95, 0.84, 0.78, 0.92, 0.98, 1.08, 2.61, 0.52],
].map(([name, gait, h, speed, span, waist, hip, thick, leg, head, stride, lift], kind) => ({
  kind,
  name: name + " Titan",
  gait,
  h,
  speed,
  span,
  waist,
  hip,
  thick,
  leg,
  head,
  stride,
  lift,
}));
export function strain(p) {
  return strains[p.kind] || strains[Math.abs((p.id || 1) - 1) % strains.length];
}
export const nativeHeight = (t) => 3.088 * t.leg + 0.138 + 2.728 + 1.17 * t.head;
export const shoulderSpace = (p) =>
  Math.max(
    1.05,
    Math.min(1.67, (p.h / nativeHeight(strain(p))) * (strain(p).span + 0.36 * strain(p).thick)),
  );

// Fan out across the wall in a loose queue, not nine walkers aiming at a single point.
export function wallGoal(p) {
  const offset = p.slot ?? 0;
  return Math.abs(p.x) > Math.abs(p.z)
    ? { x: Math.sign(p.x) * 30, z: offset }
    : { x: offset, z: Math.sign(p.z) * 30 };
}
// Keep lateral order as a crowd forms at any flank. Otherwise two neighbours
// with crossed destination slots can walk into one another forever.
export function fillWall(s) {
  const lanes = [[], [], [], []];
  for (const p of s.pures) {
    if (p.crossing != null || Math.max(Math.abs(p.x), Math.abs(p.z)) <= 27) continue;
    const side = Math.abs(p.x) > Math.abs(p.z) ? (p.x < 0 ? 1 : 3) : p.z < 0 ? 0 : 2;
    lanes[side].push(p);
  }
  lanes.forEach((lane, side) => {
    const coord = side % 2 ? "z" : "x";
    lane.sort((a, b) => a[coord] - b[coord] || a.id - b.id);
    if (!lane.length) return;
    // Approach the closer half of a gate if a group came from one side.
    const spacing = Math.min(3.24, 43 / Math.max(lane.length - 1, 1));
    const mid = lane.reduce((n, p) => n + p[coord], 0) / lane.length;
    const bias = lane.length < 9 ? 6 * Math.max(-1, Math.min(1, Math.round(mid / 6))) : 0;
    for (const [i, p] of lane.entries()) p.slot = bias + (i - (lane.length - 1) / 2) * spacing;
  });
}
// In the gallery walk in formation. The selected member moves to the front.
export function castMember(i) {
  return { id: i + 1, kind: i, h: strains[i].h, x: 0, z: 0, dir: 0, step: 0, walk: 0, attack: 4 };
}
export const swarmLimit = 100;
export const drillSize = 9;
export const drillPacks = 2;
export function sendPack(s) {
  const wave = ++s.drill.wave;
  // A shallow wedge with a different leader in each of the two waves.
  const pos = [
    [0, 0],
    [-3.35, -0.98],
    [3.5, -1.32],
    [-7, -3.1],
    [7.3, -2.7],
    [-1.7, -4.76],
    [1.85, -5.2],
    [-5.03, -7.57],
    [5.16, -8.25],
  ];
  const order = wave === 1 ? [3, 5, 6, 1, 7, 2, 4, 0, 8] : [2, 8, 1, 4, 5, 7, 0, 6, 3];
  for (const [j, kind] of order.entries()) {
    const p = castMember(kind);
    const x = pos[j][0] * (wave === 1 ? 1 : -1),
      z = -40 + pos[j][1] - (wave === 1 ? 0 : 3);
    const hp = 16 + Math.round(p.h * 2) + 2 * (wave - 1);
    Object.assign(p, {
      id: s.nextId++,
      zone: 2,
      hp,
      max: hp,
      x,
      z,
      x0: x,
      z0: z,
      attack: 3 + j * 0.42,
    });
    s.pures.push(p);
  }
}
export function checkSwarm(s, note) {
  if (!s.drill?.swarm || s.end || s.pures.length) return;
  if (s.drill.wave === drillPacks) {
    s.end = "Drill cleared";
    return;
  }
  if (s.drill.due == null) {
    s.drill.due = s.time + 7;
    note("First swarm cleared · Regroup before the second wave");
  } else if (s.time >= s.drill.due) {
    delete s.drill.due;
    sendPack(s);
    note("Second swarm at the north gate");
  }
}
