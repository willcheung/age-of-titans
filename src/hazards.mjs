import { at, land, outer, position } from "./frontier.mjs";
import { release } from "./village.mjs";
import { access } from "./routes.mjs";

// An optional rule of a single campaign. All timers use the saved game clock.
// Reserve a quiet period so an incident never starts amid a siege or a beacon defense.
export const fireWindow = 40;
const quietTime = 55;
const betweenIncidents = 240;
export const incident = (s) => s.hazards?.active || null;
export const burning = (s, key) => !!key && incident(s)?.key === key;
export const incidentName = (a) => (a.storm ? "Lightning strike" : "Lantern fire");
export const response = (s) => s.tasks.find((j) => j.type === "Douse");
function standDown(s) {
  const job = response(s);
  if (!job) return;
  release(s, job);
  s.tasks.splice(s.tasks.indexOf(job), 1);
}
export function setHazards(s, enabled) {
  if (s.drill || s.end) return;
  const h = (s.hazards ??= { enabled: false, active: null, count: 0, saved: 0, lost: 0 });
  if (h.enabled === enabled) return;
  h.enabled = enabled;
  if (enabled) {
    h.next = s.time + 28;
  } else {
    standDown(s);
    h.active = null;
  }
}
const settlement = ["Market", "Homes", "Stable", "Barracks", "Academy"];
const countryside = ["Mill", "Tower", "Farm", "Outpost"];
function target(s, storm) {
  const choices = storm ? [...countryside, ...settlement] : settlement;
  // Household accidents take place inside the wall. Storms favor exposed buildings.
  const candidates = Object.keys(s.plots).filter((k) => {
    const lot = land.get(k);
    return (
      lot &&
      (storm || !lot.exterior) &&
      choices.includes(at(s, k)) &&
      !s.tasks.some((j) => j.key === k) &&
      !s.pures.some((p) => Math.hypot(p.x - lot.x * 6, p.z - lot.z * 6) < 9)
    );
  });
  const risk = (k) => (land.get(k).exterior ? 0 : 16) + choices.indexOf(s.plots[k]);
  candidates.sort((a, b) => risk(a) - risk(b));
  // Stable ordering across save and restore. No change to normal siege or pack rolls.
  for (const key of candidates) {
    if (key === s.hazards.previous && candidates.length > 1) continue;
    if (s.people.some((person) => access(s, person, position(key)))) return key;
  }
  return null;
}
function finish(s, saved, note) {
  const h = s.hazards,
    { key } = h.active;
  if (saved) {
    h.saved++;
    note("Fire out · " + s.plots[key] + " saved");
  } else {
    h.lost++;
    s.broken[key] = true;
    s.lastWreck = { key, at: s.time };
    note(s.plots[key] + " lost · Rebuild for 15 timber");
  }
  h.previous = key;
  h.active = null;
  h.next = s.time + betweenIncidents;
}
export function extinguish(s, key, note) {
  if (burning(s, key)) finish(s, true, note);
}
export function hazardTick(s, note) {
  const h = s.hazards;
  if (!h?.enabled || s.drill || s.end) return;
  if (h.active) {
    if (!at(s, h.active.key) || s.time >= h.active.end) {
      standDown(s);
      finish(s, false, note);
    }
    return;
  }
  if (
    s.time < h.next ||
    !s.peace ||
    s.beacons != null ||
    s.nextSiege - s.time < quietTime ||
    s.pures.some((p) => !outer(p))
  )
    return;
  const storm = (h.count + s.map) % 2 === 1;
  const key = target(s, storm);
  if (!key) {
    h.next = s.time + 15;
    return;
  }
  h.count++;
  h.active = { key, storm, start: s.time, end: s.time + fireWindow };
  note(incidentName(h.active) + " · Send villagers to the " + s.plots[key].toLowerCase());
}
