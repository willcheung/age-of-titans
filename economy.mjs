import { at, bonus, jobs, land, maps } from "./frontier.mjs";
import { trained } from "./campaign.mjs";

export const goods = ["gold", "wood", "food"];
export const lotSize = 40;
export const quote = (s) => 23 + s.era * 4 + (s.gates.some(Boolean) ? 5 : 0);
export const market = (s) => Object.keys(s.plots).find((k) => at(s, k) === "Market");

export function swap(s, give, get) {
  if (s.end) return "Orders closed";
  if (!market(s)) return "Build or repair a market first";
  if (give === get || !goods.includes(give) || !goods.includes(get)) return "Choose two different goods";
  if (s[give] < lotSize) return "Need " + (lotSize - s[give]) + " more " + give;
  s[give] -= lotSize;
  s[get] += quote(s);
  s.trades = (s.trades || 0) + 1;
}

// Used in the building inspector, the HUD and the simulation.
export function production(s, k, t) {
  const j = jobs.findIndex((job) => job.site === t);
  if (j < 0) return 0;
  const total = [4, 5, 4, 6][j] + bonus(s, k, t) + 4 * s.era;
  return total + (s.projects.Irrigation && t === "Farm" ? 6 : 0);
}
export function loadSize(s, kind, site) {
  const goods = kind !== "science";
  let amount = (goods ? 12 : 6) + (trained(s, "Harvest") ? 3 : 0) + s.era * 3;
  if (goods && s.projects.Handcarts) amount += 6;
  if (land.get(site)?.exterior) amount += 10;
  if (kind === "wood") amount = Math.round(amount * maps[s.map].income);
  if (kind === "gold" && s.map === 2) amount *= 2;
  return amount;
}
