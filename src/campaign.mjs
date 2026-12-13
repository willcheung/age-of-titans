import { flightTime } from "./weight.mjs";
import { interceptor, code } from "./squads.mjs";
// Campaign level and Titan form are independent. Stored decks preserve old saves.
export const names = ["Colossal", "Attack", "Female", "Armored", "Jaw", "Cart", "Beast", "War Hammer"];
export const campaigns = [
  {
    order: [0, 1, 2, 3, 4, 5, 6, 7],
    title: "Defense of Maria",
    focus: "Build a foothold",
    brief:
      "Open farmland and plentiful groves. Start with wood, then train scouts before the first breach.",
  },
  {
    order: [3, 5, 4, 1, 7, 2, 0, 6],
    title: "Cold front",
    focus: "Secure the passes",
    brief:
      "Timber loads yield 45% more. Fortify the mountain passes and watch for attacks from a distance.",
  },
  {
    order: [4, 2, 6, 5, 1, 7, 3, 0],
    title: "The last crossing",
    focus: "Outrun the packs",
    brief:
      "Faster packs move through open country. Double gold yields help you recruit a mounted escort early.",
  },
];
export const formFor = (s, level = s.wave) => (s.sequence || campaigns[0].order)[Math.min(level, 7)];
export const strength = (s, level = s.wave) =>
  Math.round(
    [200, 495, 810, 1150, 1520, 1890, 2250, 2730][Math.min(level, 7)] * (1 + 0.22 * (s.tour || 0)),
  );
// The first four constructs form the basic rotation. The last two respond to the battlefield.
export const constructs = [
  {
    name: "Spire field",
    wall: 22,
    stun: 3,
    hint: "Ground spikes strike the rampart and stop building crews for three seconds.",
  },
  {
    name: "Crystal snare",
    wall: 12,
    stun: 0,
    hint: "A cage disables a building and traps engaged scouts for two seconds. Evade to escape.",
  },
  { name: "Bulwark", wall: 8, stun: 0, hint: "A barrier halves incoming damage for four seconds." },
  {
    name: "Forge crash",
    wall: 29,
    stun: 4,
    hint: "A huge hardened hammer hits the wall, disables a building and stops construction for four seconds.",
  },
  {
    name: "Crystal bridge",
    wall: 0,
    stun: 0,
    hint: "Pure Titans cross the chosen flank for 12 seconds. Lure them away or wall off the landing to stop new crossings.",
  },
  {
    name: "Root crown",
    wall: 8,
    stun: 0,
    hint: "Hardened branches wrap the nearest firing tower. It stops defending the city for 12 seconds.",
  },
];
export const constructFor = (strikes) => constructs[strikes % constructs.length];
export const fieldNotes = [
  {
    role: "Siege giant",
    skill: "Steam vent",
    move: "A slow approach ends in a gate kick. Every second kick vents steam, forcing scouts back for three seconds.",
    response: "Vent flank",
    tip: "Intercept early. Fly around the vent before the second kick to cancel the steam and reduce the impact.",
    opening: "Side exposed",
    result: "Vent suppressed",
    counter: "Flank before a steam burst",
  },
  {
    role: "Close combat",
    skill: "Future memory",
    move: "Its visions inspire a fighting guard. Hardening protects its fists during paired blows, less than a second apart.",
    response: "Feint",
    tip: "Feint before the first punch to break its guard, soften both hits and expose it to the squad.",
    opening: "Guard rising",
    result: "Guard broken",
    counter: "Feint before a double strike",
  },
  {
    role: "Climber",
    skill: "Titan call",
    move: "A scream draws Pure Titans from the west. It hardens its nape, scales the wall, then raids buildings.",
    response: "Silence",
    tip: "Intercept during the approach and break the call before it reaches the wall. After the climb, interrupt a raid.",
    opening: "Drawing breath",
    result: "Call interrupted",
    counter: "Silence the call or foil a raid",
  },
  {
    role: "Vanguard",
    skill: "Armored charge",
    move: "Its overlapping plates blunt tower attacks. It gathers speed for a crushing shoulder strike, then batters the rampart.",
    response: "Split plates",
    tip: "Intercept the charge or a later swing to crack the plates. Towers then deal full damage for the rest of the siege.",
    opening: "Plates opening",
    result: "Plates cracked",
    counter: "Crack the plates during the charge",
  },
  {
    role: "Raider",
    skill: "Raking vault",
    move: "A low sprint becomes a vault over the rampart. Hardened jaws and claws tear through structures in quick succession.",
    response: "Trip",
    tip: "Catch it in the air or cut off a raid. The interruption saves a building and briefly leaves it exposed.",
    opening: "Leap committed",
    result: "Pounce stopped",
    counter: "Intercept the vault or a raid",
  },
  {
    role: "Logistics",
    skill: "Endurance run",
    move: "Stays on four limbs and runs across the front. Its supply train draws fresh packs and disrupts food stores.",
    response: "Cut cargo",
    tip: "Cut the harness during a supply run. Recover food and deny that run's reinforcements.",
    opening: "Cargo exposed",
    result: "Supplies recovered",
    counter: "Disrupt the supply run",
  },
  {
    role: "Long range",
    skill: "Boulder volley",
    move: "Long arms launch boulders from beyond the rampart. Each impact stuns all active builders for three seconds.",
    response: "Disrupt throw",
    tip: "Send scouts out before the windup. Disrupt a throw before release to spare the wall and keep crews working.",
    opening: "Winding up",
    result: "Throw disrupted",
    counter: "Interrupt before release",
  },
  {
    role: "Hardened construct",
    skill: "Living hardening",
    move: "A buried crystal directs the Titan through a tether. It shapes spires, a snare, a barrier and a hammer. Nearby packs invite a bridge. Towers draw a root crown.",
    response: "Sever tether",
    tip: "Break the glowing link during a windup to cancel the next construct and expose the Titan. Evade the cage with E.",
    opening: "Tether exposed",
    result: "Tether severed",
    counter: "Sever the glowing link",
  },
];
export const veteranPerks = {
  Harvest: ["Full granaries", "Gatherers carry three extra units per trip."],
  Rescue: ["Field medicine", "Scouts take 25% less damage from every hit."],
  Bounty: ["Hunt rewards", "Each Pure Titan defeated earns 15 extra gold."],
  Relay: ["Relay stations", "Workers travel 30% faster, even with a load."],
  Resolve: ["Second wind", "ODM rush recharges in 13 seconds instead of 20."],
  Stone: ["Master masons", "Repair crews restore up to 45 wall points instead of 30."],
};
export const promotions = [
  ["Harvest", "Rescue"],
  ["Bounty", "Relay"],
  ["Resolve", "Stone"],
];
export const ranks = [
  "Cadet",
  "Corporal",
  "Sergeant",
  "Lieutenant",
  "Captain",
  "Major",
  "Colonel",
  "Commander",
  "Marshal",
];
export function options(s) {
  const earned = [1, 3, 5].filter((n) => s.wave >= n).length;
  const taken = (s.perks || []).length;
  return taken < earned ? promotions[taken] : null;
}
export function promote(s, key) {
  if (s.end || !options(s)?.includes(key)) return "Promotion unavailable";
  s.perks.push(key);
}
export const trained = (s, key) => s.perks?.includes(key);
export function restoreCampaign(s) {
  if (!s.sequence) s.sequence = campaigns[0].order.slice();
  s.perks ??= [];
  s.tour ??= 0;
  s.tactic ??= { spent: -1, cooldown: 0, exposed: 0 };
  return s;
}
export function prepareCampaign(s, tour = 0) {
  const sequence = campaigns[s.map].order.slice();
  // Each completed expedition opens a harder tour with a different opening opponent.
  const rotation = tour % 8;
  s.sequence = sequence.slice(rotation).concat(sequence.slice(0, rotation));
  s.tour = tour;
  s.max = s.hp = strength(s);
  return restoreCampaign(s);
}
// Player-visible windows use simulation time so pause and speed controls are consistent.
export function opportunity(s, wind) {
  if (s.peace || s.end) return null;
  const i = formFor(s),
    t = s.tactic;
  if (!t || t.cooldown > 0) return null;
  if (i === 2 && !s.called && s.until > 0 && s.until <= 6)
    return { event: -2, label: "Silence", left: s.until };
  if (t.spent === s.strikes || wind <= 0) return null;
  if ((i === 0 && s.strikes % 2 === 0) || (i === 1 && s.strikes % 2 === 1)) return null;
  const limit = [4, 3, 3, 4.5, 3, 3, 4.5, 4][i],
    end = i === 6 ? flightTime : 0;
  if (wind > limit || wind <= end) return null;
  return {
    event: s.strikes,
    label: i === 2 ? "Foil raid" : i === 3 && t.cracked ? "Deflect" : fieldNotes[i].response,
    left: wind - end,
  };
}
export function allowTactic(s, wind) {
  const o = opportunity(s, wind);
  if (!o) return "Wait for an opening";
  const q = interceptor(s);
  if (q.target !== -1 || q.rest) return "Send scouts to intercept";
  if (q.gas < 8) return "Need 8 gas";
  return "";
}
export function intercept(s, wind) {
  const err = allowTactic(s, wind);
  if (err) return err;
  const t = s.tactic,
    i = formFor(s),
    { event } = opportunity(s, wind);
  if (s.drill) s.drill.counters++;
  t.spent = event;
  t.exposed = 6;
  t.cooldown = 10;
  t.flash = s.time;
  t.untilHit = s.time + wind;
  t.result = fieldNotes[i].result;
  const q = interceptor(s);
  t.actor = code(s, q);
  q.gas -= 8;
  if (i === 1) t.pair = s.strikes + 1;
  if (i === 2) {
    if (event === -2) s.called = true;
    else t.result = "Raid foiled";
  }
  if (i === 3) t.cracked = true;
  if (i === 5) s.food += 30;
  if (i === 7) {
    t.shield = 0;
    t.snare = 0;
  }
}
export function blockedStrike(s) {
  const t = s.tactic;
  return t.spent === s.strikes || t.pair === s.strikes;
}
export function vulnerability(s) {
  const i = formFor(s);
  if (s.tactic?.exposed > 0) return i === 7 ? 2.1 : 1.6;
  if (i === 7 && s.tactic?.shield > 0) return 0.5;
  if (i === 2) return 0.8;
  if (i === 1 && s.until <= 0 && s.strikes % 2 === 1) return 0.5;
  return 1;
}
