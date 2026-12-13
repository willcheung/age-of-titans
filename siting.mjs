import { bonus, jobs, land, neighbors, at, reach } from "./frontier.mjs";
import { sector, sectors, resourceNames } from "./village.mjs";
import { rates } from "./sim.mjs";

// Show the net effect across the settlement, including neighboring producers,
// map multipliers and rounding. This intentionally excludes villager hauls.
export function gain(s, k, t) {
  const before = rates(s);
  const after = rates({ ...s, plots: { ...s.plots, [k]: t } });
  const diff = {};
  for (const key in before) if (after[key] !== before[key]) diff[key] = after[key] - before[key];
  return diff;
}
export function favored(s, k, t) {
  if (t === "Homes") return neighbors(k).some((n) => ["Market", "Academy"].includes(at(s, n)));
  if (t === "Outpost") return !sectors(s).has(sector(k));
  return jobs.some((j) => j.site === t) && bonus(s, k, t) > (land.get(k).exterior ? 6 : 0);
}
export const towerText = "Pure Titans " + reach.Tower + " m · Siege " + reach.siege + " m";
export function forecast(s, k, t) {
  if (t === "Tower") return towerText;
  if (t === "Stable") return "Enables mounted scouts";
  const delta = gain(s, k, t),
    summary = [];
  if (t === "Outpost")
    summary.push(
      sector(k) + (sectors(s).has(sector(k)) ? " · Held" : " · New beacon"),
      reach.Outpost + " m",
    );
  if (delta.army) summary.push("+" + delta.army + " scout slots");
  if (delta.cap) summary.push("+" + delta.cap + " unit capacity");
  const income = [];
  for (const [key, label] of Object.entries(resourceNames))
    if (delta[key]) income.push("+" + delta[key] + " " + label);
  if (income.length) summary.push(income.join(" ") + " / day");
  return summary.join(" · ");
}
