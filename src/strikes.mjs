import { code, headcount, caught } from "./squads.mjs";

// One contact clock per scout. The renderer, damage, audio and hit reaction
// all read the same slots. The first approach is spent gaining altitude.
export const timely = 0.36;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function counterTiming(s) {
  const { flash, untilHit } = s.tactic;
  if (!Number.isFinite(flash)) return null;
  const age = s.time - flash;
  const dive = clamp(((untilHit ?? flash + 1) - flash) * 0.7, 0.178, 0.592);
  return { age, dive, since: age - dive };
}
export function period(height) {
  return clamp(1.439 + Math.sqrt(height) * 0.124, 1.68, 2.38);
}
export function sortie(s, q, height, dt, power) {
  if (!q.target || q.rest) {
    delete q.run;
    return 0;
  }
  const count = headcount(s, q);
  if (!q.run || q.run.id !== q.target) {
    const lead = 0.628 + clamp(0.014 * height, 0.085, 0.42) + (s.wing === q ? 0.157 : 0);
    q.run = { id: q.target, began: s.time - dt, lead, period: period(height), slots: [] };
  }
  const run = q.run,
    slots = run.slots;
  if (slots.length > count) slots.length = count;
  while (slots.length < count) {
    const i = slots.length;
    // Existing passes keep their dates when a new recruit joins the team.
    let next = run.began + run.lead + (run.period * i) / count;
    if (next < s.time - dt - 0.000001)
      next += Math.ceil((s.time - dt - next + 0.427) / run.period) * run.period;
    slots.push({ next, seq: 0 });
  }
  const ready = !q.recoil && !q.evade && !caught(s, q) && q.gas > 0;
  const timing = q.target === -1 && code(s, q) === (s.tactic.actor || "A") && counterTiming(s);
  let damage = 0;
  for (let j = 0; j < slots.length; j++) {
    const m = slots[j];
    // The front pair divert to the selected part for a tactical counter.
    // Hold the next ordinary pass until they have returned from that arc.
    if (timing && timing.age >= 0 && j < 2 && timing.since < 1.246 && m.diverted !== s.tactic.flash) {
      m.diverted = s.tactic.flash;
      const rejoin = s.time - timing.since + 0.923 + 0.206 * j;
      if (m.next < rejoin) {
        // Ease the phase adjustment under the diversion. A changed contact
        // date must not teleport the scout to another point on its orbit.
        const d = (rejoin - m.next) / run.period;
        m.retime = {
          start: s.tactic.flash,
          duration: timing.dive + 0.137,
          turn: (d - Math.round(d)) * 2 * Math.PI,
        };
        m.next = rejoin;
      }
    }
    while (dt > 0 && m.next <= s.time + 1e-9) {
      const at = m.next;
      m.next += run.period;
      m.seq++;
      if (!ready || at < s.time - dt - 0.00001) continue;
      const perfect = q.riposte?.id === q.target && at <= q.riposte.until && m.returned !== q.riposte.at;
      if (perfect) m.returned = q.riposte.at;
      const dealt = run.period * power * (perfect ? 1.5 : 1);
      damage += dealt;
      m.hit = at;
      m.perfect = perfect;
      q.impact = { at, target: q.target, index: j, amount: dealt, perfect };
    }
  }
  return damage;
}
// Phase zero is physical contact. Negative time is the inbound arc.
export function cycle(s, q, index, height) {
  const slot = q.run?.id === q.target ? q.run.slots[index] : null;
  const duration = q.run?.period || period(height);
  const turns = 0.48 + 0.142 * index - s.time / duration;
  const next = slot ? slot.next - s.time : duration * (turns - Math.floor(turns));
  const w = (2 * Math.PI) / duration;
  const since = s.time - (slot?.hit ?? -Infinity);
  const curve = slot?.retime;
  const u = curve ? clamp((s.time - curve.start) / curve.duration, 0, 1) : 1;
  const phase = -next * w + (curve?.turn || 0) * (1 - u * u * (3 - 2 * u));
  return { phase, w, next, since, perfect: slot?.perfect && since < 0.278 };
}
// Both wings can defend themselves. A late dodge earns a counterattack
// against this target only, once per surviving scout.
export function parry(s, q) {
  if (!q.target || !Number.isFinite(q.evadedAt) || s.time - q.evadedAt > timely + 1e-9) return false;
  q.riposte = { id: q.target, at: s.time, until: s.time + q.evade + (q.run?.period ?? 2.3) + 0.062 };
  return true;
}
