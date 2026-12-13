import { code, activeTeam } from "./squads.mjs";
import { navigate } from "./routes.mjs";
import { outer, position, at } from "./frontier.mjs";

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const keep = { x: 0, z: 3 };
export const unitCount = (s) => s.workers + s.scouts + Number(!!s.rider);
export const isMounted = (s) => !!s.rider && s.rider.mode !== "retreat" && !s.rider.rest;
export const escortTeam = (s) => (s.rider?.escort === "B" && s.wing ? s.wing : s.squad);
export const supporting = (s, q = escortTeam(s)) =>
  isMounted(s) && outer(q) === outer(s.rider) && distance(q, s.rider) < 14;
export const stableAt = (s) => Object.keys(s.plots).find((k) => at(s, k) === "Stable");
export function mount(s, key) {
  const p = position(at(s, key) === "Stable" ? key : stableAt(s));
  s.rider = {
    x: p.x,
    z: p.z + 3,
    dir: 0,
    hp: 48,
    mode: "hold",
    waypoints: [],
    step: 0,
    walk: 0,
    cooldown: 0,
    invincible: 0,
    rest: 0,
  };
}
export function ride(s, x, z, append = false) {
  const a = s.rider;
  if (!a) return "Train a rider at the stable";
  if (s.end || !isMounted(s)) return "Rider is recovering";
  if (!Number.isFinite(x + z) || Math.abs(x) > 69 || z < -72 || z > 66) return "Beyond riding range";
  const p = { x, z };
  if (append && ["move", "patrol"].includes(a.mode)) {
    if (a.waypoints.length >= 12) return "Route full";
    a.waypoints.push(p);
    return;
  }
  a.origin = { x: a.x, z: a.z };
  a.waypoints = [p];
  a.mode = "move";
  a.stuck = 0;
}
export function riderOrder(s, order) {
  const a = s.rider;
  if (!a) return "Train a rider at the stable";
  if (!isMounted(s) || s.end) return "Rider is recovering";
  if (order === "lure") {
    if (a.cooldown) return "Decoy ready in " + Math.ceil(a.cooldown) + "s";
    s.decoy = { x: a.x, z: a.z, left: 10 };
    a.cooldown = 26;
    return;
  }
  if (order === "patrol") {
    if (a.mode === "patrol") {
      a.waypoints = [];
      a.mode = "hold";
      return;
    }
    if (a.mode !== "move" || !a.waypoints.length) return "Choose a destination first";
    a.waypoints.push(a.origin);
  } else if (!["recall", "hold", "escort"].includes(order)) return "Unknown order";
  else a.waypoints = [];
  if (order === "escort") a.escort = code(s, activeTeam(s));
  a.stuck = 0;
  a.mode = order;
}
function step(a, b, amount) {
  const d = distance(a, b);
  if (!d) return 0;
  const length = Math.min(d, amount);
  const angle = Math.atan2(b.x - a.x, b.z - a.z) - a.dir;
  a.dir += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, amount * 1.43);
  a.x += ((b.x - a.x) / d) * length;
  a.z += ((b.z - a.z) / d) * length;
  return length;
}
export function rideTick(s, dt, note) {
  if (s.decoy && (s.decoy.left -= dt) <= 0) s.decoy = null;
  const a = s.rider;
  if (!a) return;
  for (const k of ["cooldown", "invincible", "rest"]) a[k] = Math.max(0, a[k] - dt);
  a.walk = 0;
  if (distance(a, keep) < 4) {
    a.hp = Math.min(48, a.hp + dt * 5);
    if (a.mode === "recall") a.mode = "hold";
    if (a.mode === "retreat") {
      if (a.hp >= 47.999) {
        a.mode = "hold";
        note("Rider ready · Press 2");
      }
      return;
    }
  }
  let target =
    a.mode === "recall" || a.mode === "retreat"
      ? keep
      : a.mode === "escort"
        ? escortTeam(s)
        : a.waypoints[0];
  if (!target) return;
  if (a.mode === "escort") {
    if (distance(a, target) <= 7) return;
    target = { x: Math.max(-69, Math.min(69, target.x)), z: Math.max(-72, Math.min(66, target.z)) };
  }
  a.walk = navigate(s, a, target, dt * (a.mode === "retreat" ? 12 : 9.6), step, true);
  a.step += a.walk;
  const length = distance(a, target);
  if (!a.walk && length > 3.5) a.stuck = (a.stuck || 0) + dt;
  else a.stuck = 0;
  if (a.stuck > 1.36) {
    a.waypoints = [];
    a.mode = "hold";
    a.stuck = 0;
    note("Rider blocked · Check your walls");
    return;
  }
  if (["move", "patrol"].includes(a.mode) && (length < 0.25 || (!a.walk && length < 3.51))) {
    const dest = a.waypoints.shift();
    if (a.mode === "patrol") a.waypoints.push(dest);
    if (!a.waypoints.length) a.mode = "hold";
  }
}
export function hitRider(s, note) {
  const a = s.rider;
  if (!a || a.invincible || a.mode === "retreat") return;
  a.hp = Math.max(0, a.hp - 16);
  a.invincible = 1.35;
  if (a.hp <= 16) {
    a.waypoints = [];
    a.mode = "retreat";
    note("Rider wounded · Returning to the keep");
  } else note("Rider hit · Drop a decoy with X or ride away");
}
