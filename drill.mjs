import { sendPack, swarmLimit, drillSize, drillPacks } from "./swarm.mjs";
import { toggleGate } from "./routes.mjs";
import { planConstruct } from "./hardening.mjs";
import { fresh, command, startWave } from "./sim.mjs";
import { names, fieldNotes, formFor } from "./campaign.mjs";

// Short, isolated practice encounters. Campaign ranks and stockpiles never cross over.
export const drillTime = 100;
export function practice(form, map = 0, opener = 0) {
  if (!Number.isInteger(opener) || opener < 0 || opener > 5) throw new Error("Unknown construct");
  if (!Number.isInteger(form) || form < 0 || form >= names.length)
    throw new Error("Unknown Titan form");
  const s = fresh(map);
  s.sequence = [form, ...s.sequence.filter((i) => i !== form)];
  s.drill = { form, limit: drillTime, counters: 0, dodges: 0 };
  s.hp = s.max = [272, 236, 245, 307, 254, 302, 313, 396][form];
  if (form === 7 && opener === 4) {
    s.pures = s.pures.slice(0, 2);
    s.pures.forEach((p, j) => Object.assign(p, { x: 22 + j * 3, z: -69 + j * 2 }));
  } else s.pures = [];
  if (form === 7 && opener === 5) s.plots["3,-7"] = "Tower";
  if (form === 7) s.drill.opener = opener;
  s.nextPack = drillTime + 50;
  s.wood = 105;
  s.gold = 135;
  s.food = 105;
  startWave(s);
  if (form === 7) planConstruct(s, opener);
  command(s, "boss");
  return s;
}
export function swarmPractice(map = 0) {
  const s = fresh(map);
  s.drill = { swarm: true, form: 8, limit: swarmLimit, dodges: 0, counters: 0, wave: 0 };
  s.pures = [];
  s.nextPack = s.nextSiege = swarmLimit + 100;
  s.scouts = drillSize;
  s.tier = 1;
  s.food = 185;
  s.wood = 190;
  s.gold = 265;
  toggleGate(s, 0);
  sendPack(s);
  return s;
}
export function drillStars(s) {
  if (!s.drill || s.end !== "Drill cleared") return 0;
  if (s.drill.swarm) return 1 + Number(!s.breaches) + Number(s.time <= 70);
  return 1 + Number(s.drill.counters > 0) + Number(s.drill.dodges > 0 && s.squad.lost === 0);
}
export function drillHint(s) {
  if (s.drill.swarm) {
    if (s.end) return s.end;
    if (s.gates[0]) return "Seal north gate";
    if (s.drill.due != null) return "Regroup · " + Math.ceil(s.drill.due - s.time) + "s";
    if (s.squad.rest) return "Refueling · " + Math.ceil(s.squad.rest) + "s";
    if (s.pures.some((p) => p.dueling && p.attack <= 0.83) && !s.squad.dodgeCD && !s.squad.evade)
      return "Dodge now · E";
    if (s.squad.target && !s.cooldown) return "ODM rush";
    if (s.squad.target || s.squad.mode === "focus")
      return "Wave " + s.drill.wave + " · " + s.kills + "/" + drillSize * drillPacks + " down";
    return "Hunt swarm · " + s.pures.length + " left";
  }
  const i = formFor(s),
    q = s.squad;
  if (q.rest) return "At HQ · Refueling";
  if (q.target !== -1) return q.mode === "boss" ? "Intercepting" : "Intercept · Q";
  if (q.counter <= 1.2 && !q.dodgeCD && !q.evade) return "Dodge now · E";
  return !s.drill.counters
    ? fieldNotes[i].response + " · Q"
    : !s.drill.dodges
      ? "Evade the next hit · E"
      : "Finish with ODM rush";
}
