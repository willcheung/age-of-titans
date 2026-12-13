import { trained, formFor } from "./campaign.mjs";
import { route } from "./frontier.mjs";
import { gravity } from "./weight.mjs";

// Track permanent marks by impact, keeping the original single wall health pool.
// x is along the north curtain. Repairs start behind the worst remaining damage.
const fallback = { x: 0, y: 9.8, gate: false };
export function contact(s, strike = s.strikes) {
  const form = formFor(s);
  const sign = strike % 2 ? -1 : 1;
  if (form === 0 || form === 3) {
    const gate = !s.gates[0];
    return { x: sign * (form ? 0.92 : 2.31), y: gate ? (form ? 6.36 : 5.13) : 9.19, gate };
  }
  const x = route[form] + (form === 1 ? sign * 2.32 : 0);
  return { x, y: form === 6 ? 10.13 : form === 7 ? 9.47 : 8.63, gate: false };
}
export function recordImpact(s, loss) {
  const point = contact(s);
  s.scars ??= [];
  const previous = s.scars.find((hit) => hit.x === point.x && hit.gate === point.gate);
  if (previous) {
    previous.damage += loss;
    previous.time = s.time;
  } else s.scars.push({ ...point, damage: loss, time: s.time });
  s.lastImpact = { ...point, time: s.time };
}
export function worst(s) {
  let result;
  for (const hit of s.scars || []) if (!result || hit.damage > result.damage) result = hit;
  return result || fallback;
}
export function repairZone(s) {
  const x = worst(s).x;
  return {
    x: Math.round(x / 3) * 3,
    z: -21,
    name: Math.abs(x) < 4 ? "North gate" : x < 0 ? "Northwest wall" : "Northeast wall",
  };
}
export const repairSize = (s) => Math.min(100 - s.wall, trained(s, "Stone") ? 45 : 30);
export function restoreWall(s, zone) {
  let left = repairSize(s);
  s.wall += left;
  if (!s.scars) return;
  const origin = zone?.x || 0;
  const order = s.scars.slice().sort((a, b) => Math.abs(a.x - origin) - Math.abs(b.x - origin));
  for (const hit of order) {
    const fix = Math.min(left, hit.damage);
    hit.damage -= fix;
    left -= fix;
  }
  s.scars = s.scars.filter((hit) => hit.damage > 0 && s.wall < 100);
}

// North takes direct strikes. Only severe structural damage reaches the
// flanks. Location-dependent weak spots must stay fixed between hits.
export function wearAt(s, side, x) {
  const loss = Math.max(0, Math.min(1, 1 - s.wall / 100));
  if (!loss) return 0;
  const weak = Math.sin(x * 0.274 + 0.57 + side * 1.81) ** 2;
  if (side) return Math.max(0, (loss - 0.45) / 0.55) * (0.23 + 0.55 * weak);
  const stress = loss * (0.37 + 0.51 * weak);
  let local = 0;
  for (const hit of s.scars || [])
    local += (hit.damage / 65) * Math.max(0, 1 - Math.abs(x - hit.x) / 13);
  // Old saves can have wall damage without individual impact coordinates.
  if (!s.scars?.length) local = loss * Math.max(0, 1 - Math.abs(x) / 16);
  return Math.min(1, stress + local);
}
// Leave the narrow piers where fists, rocks and the hammer make contact.
// Even in a ruined curtain the next strike needs a surface to land on.
export function curtainHeight(s, side, x) {
  const wear = wearAt(s, side, x);
  if (wear < 0.42) return 10;
  const pier = side !== 0 ? 0 : Math.abs(x) === 12 ? 9.74 : x === -9 ? 8.82 : 0;
  return Math.max(pier, 9 - (4.92 * (wear - 0.42)) / 0.58);
}

// Loose stones fall intermittently on the town side. Geometry, dust and
// debris use the same fixed sections and simulation clock, including on pause.
export function looseStones(s, callback) {
  if (s.wall > 25) return;
  for (let i = 0; i < 3; i++) {
    const t = s.time + 2.12 * i;
    const wave = Math.floor(t / 6.36);
    const age = t - wave * 6.36;
    const x = (i + wave) % 2 ? -9 - 3 * i : 12 + 3 * i;
    const top = curtainHeight(s, 0, x);
    if (top >= 10) continue;
    const duration = Math.sqrt(2 * (top - 0.4) / gravity);
    if (age < duration + 2.45) callback(x, top, age, duration);
  }
}
