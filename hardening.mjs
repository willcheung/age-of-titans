import { at, position, outer, reach } from "./frontier.mjs";
import { constructs } from "./campaign.mjs";
import { navigate } from "./routes.mjs";

// A construct is committed as soon as the previous one resolves. Changing
// targets during the counter window would let an attack lie to the player.
export const bridgeFoot = { x: 18, z: -39 };
const westFoot = { x: -bridgeFoot.x, z: bridgeFoot.z };
export const bridgeSide = (s) =>
  s.bridge?.side ?? (s.tactic.plan?.index === 4 ? s.tactic.plan.side : 1) ?? 1;
export const footFor = (s) => (bridgeSide(s) < 0 ? westFoot : bridgeFoot);
export const bridgeSpan = 5.25;
export const bridgeRun = 12;
export const bindDuration = 12;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const nearBridge = (p, foot) => outer(p) && distance(p, foot) < 31 && p.crossing == null;
export const landingLot = (s) => [3 * bridgeSide(s), -3].join();
function streetLanding(s) {
  const key = landingLot(s);
  return s.plots[key] || s.tasks.some((j) => j.key === key || j.line?.includes(key)) ? -22.93 : -19.92;
}
export function openBridgeSite(s, side = bridgeSide(s)) {
  return ![-7, -6, -3].some((row) => at(s, [side * 3, row].join()) === "Wall");
}
// Rally a pack at the nearer end of the northern rampart. A sealed approach
// or a decoy can deny that flank without moving an already growing bridge.
function chooseFlank(s) {
  let best = 0,
    flank = 0;
  for (const side of [1, -1]) {
    const foot = side > 0 ? bridgeFoot : westFoot;
    if (!openBridgeSite(s, side)) continue;
    let score = 0;
    for (const p of s.pures) {
      if (p.lured || p.riderTarget || p.feeding || !nearBridge(p, foot)) continue;
      if (side * p.x < 0) continue;
      score += 1 + (31 - distance(p, foot)) / 31;
    }
    if (score > best) {
      flank = side;
      best = score;
    }
  }
  return flank;
}
export const boundTower = (s, k) => s.bramble?.key === k && s.bramble.end > s.time;
export const castIndex = (s) =>
  s.tactic.plan?.turn === s.strikes ? s.tactic.plan.index : s.strikes % 4;
export const nextCast = (s) => constructs[castIndex(s)];
export function planConstruct(s, forced) {
  let index = forced ?? s.strikes % 4,
    key = null;
  let side = forced === 4 ? 1 : undefined;
  if (!s.drill && index === 1 && !s.gates[0]) {
    side = chooseFlank(s) || undefined;
    if (side) index = 4;
  }
  if (forced === 5 || (!s.drill && index === 2)) {
    let best = reach.siege;
    for (const k of Object.keys(s.plots)) {
      if (at(s, k) !== "Tower" || boundTower(s, k)) continue;
      const d = distance(position(k), { x: 11, z: -34 });
      if (d < best) {
        key = k;
        best = d;
      }
    }
    if (key) index = 5;
  }
  s.tactic.plan = { turn: s.strikes, index, key, side };
}
// A single arc describes the visible deck, travel, feet and shadow height.
export function onSpan(t, side = 1) {
  const a = t * Math.PI;
  return {
    x: side * (bridgeFoot.x + 1.8 * Math.sin(a)),
    y: 14.14 * Math.sin(a),
    z: bridgeFoot.z + 18 * t + 3 * Math.sin(a),
  };
}
// After the summit there is too little road to walk down. The last
// portion of the crossing is a ballistic drop into the open gate lane.
export const launchPoint = 0.566;
const summit = onSpan(launchPoint);
const flightSeconds = bridgeSpan * (1 - launchPoint);
export function bridgeMotion(t, side = 1, landing = -19.92) {
  if (t <= launchPoint) return onSpan(t, side);
  const f = (t - launchPoint) / (1 - launchPoint);
  return {
    x: side * (summit.x + (bridgeFoot.x - summit.x) * f),
    z: summit.z + (landing - summit.z) * f,
    y: (1 - f) * (summit.y + 0.5 * 9.81 * flightSeconds * flightSeconds * f),
  };
}
export function castAtImpact(s, phase, note) {
  if (phase === 4) {
    const side = s.tactic.plan?.side ?? 1;
    // A wall completed during the warning blocks the committed landing.
    if (!openBridgeSite(s, side)) return note("Crystal bridge blocked by your wall");
    const landing = streetLanding(s);
    s.bridge = { start: s.time, end: s.time + bridgeRun, side, landing };
    note("Crystal bridge · Guard the " + (side === 1 ? "northeast" : "northwest") + " corner");
  } else if (phase === 5) {
    const key = s.tactic.plan?.key;
    if (key && at(s, key) === "Tower") {
      s.bramble = { key, start: s.time, end: s.time + bindDuration };
      note("Root crown · Tower silenced for 12s");
    }
  }
}
export function fadeConstructs(s, note) {
  const bridge = s.bridge,
    b = s.bramble;
  if (b && (at(s, b.key) !== "Tower" || s.time >= b.end)) s.bramble = null;
  if (!bridge) return;
  if (bridge.end > s.time && (s.peace || !openBridgeSite(s))) {
    bridge.end = s.time;
    if (!s.peace) note("Bridge sealed · No more Titans can cross");
  }
  // A new wall stops the queue. Creatures on the deck can still leap
  // into the street behind it. Keep each target fixed once airborne.
  bridge.landing = streetLanding(s);
  if (s.time >= bridge.end && !s.pures.some((p) => p.crossing != null)) s.bridge = null;
}
export function crossBridge(s, p, dt, move, note) {
  if (!s.bridge) return false;
  const foot = footFor(s);
  if (p.crossing == null) {
    if (s.time >= s.bridge.end || !nearBridge(p, foot) || p.feeding || p.lured || p.riderTarget)
      return false;
    // Keep a moving line between Titans on the arch. Do not cut through
    // player-built walls on the way to the foot of the bridge.
    p.step = navigate(s, p, foot, dt * 4.7, move);
    p.walk += p.step;
    p.press = false;
    if (
      distance(p, foot) < 0.39 &&
      !s.pures.some((v) => v !== p && v.crossing != null && v.crossing < 0.175)
    ) {
      p.crossing = 0;
      p.dir = 0;
    }
    return true;
  }
  const next = Math.min(1, p.crossing + dt / bridgeSpan);
  if (next > launchPoint) p.touchdown ??= s.bridge.landing;
  const pt = bridgeMotion(next, bridgeSide(s), p.touchdown ?? s.bridge.landing),
    dx = pt.x - p.x,
    dz = pt.z - p.z,
    dy = pt.y - (p.y || 0);
  const advance = Math.hypot(dx, dz);
  p.step = next <= launchPoint ? Math.hypot(advance, dy) : 0;
  p.walk += p.step;
  if (advance) p.dir = Math.atan2(dx, dz);
  p.pitch = next <= launchPoint ? Math.atan2(dy, advance) : 0;
  Object.assign(p, pt);
  p.crossing = next;
  if (next >= 1) {
    delete p.crossing;
    delete p.touchdown;
    delete p.y;
    delete p.pitch;
    p.attack = 2.6;
    p.landed = s.time;
    s.breaches++;
    note("Bridge breach · Guard the city with G");
  }
  return true;
}
