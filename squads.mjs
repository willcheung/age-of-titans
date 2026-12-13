// Keep one roster and one population cost. The second squad borrows a count
// from it, so existing campaigns still have exactly the same total strength.
export const teams = (s) => (s.wing ? [s.squad, s.wing] : [s.squad]);
export const activeTeam = (s) => (s.lead === "B" && s.wing ? s.wing : s.squad);
export const code = (s, q) => (q === s.wing ? "B" : "A");
export const headcount = (s, q = activeTeam(s)) =>
  q === s.wing ? q.count : s.scouts - (s.wing?.count || 0);
export const caught = (s, q) =>
  s.tactic.snare > 0 && (!s.tactic.bound || s.tactic.bound.includes(code(s, q)));
export function interceptor(s) {
  const ready = (q) => q.target === -1 && !q.rest && q.gas >= 8;
  const lead = activeTeam(s);
  return ready(lead) ? lead : teams(s).find(ready) || teams(s).find((q) => q.target === -1) || lead;
}
export function divide(s) {
  if (s.drill || s.end || s.wing) return "Split unavailable";
  if (s.scouts < 4) return "Train at least four scouts to split";
  const q = s.squad;
  if (q.rest || q.recoil || caught(s, q)) return "Wait until the scouts recover";
  s.wing = {
    ...q,
    count: Math.floor(s.scouts / 2),
    queue: [],
    wounds: 0,
    lost: 0,
    point: null,
    zone: -1,
    mode: "hold",
    focus: 0,
    target: 0,
    flash: null,
    run: null,
    swat: null,
    impact: null,
    riposte: null,
    result: "",
  };
  s.lead = "B";
}
export function reunite(s) {
  if (!s.wing || s.end) return "Already together";
  if (s.wing.rest || s.squad.rest) return "Wait until both squads refuel";
  Object.assign(s.wing, { mode: "join", zone: -1, queue: [], focus: 0, target: 0 });
  s.lead = "A";
}
export function meet(s, note) {
  const q = s.squad,
    b = s.wing;
  if (
    !b ||
    b.mode !== "join" ||
    caught(s, b) ||
    caught(s, q) ||
    b.rest ||
    q.rest ||
    Math.hypot(b.x - q.x, b.z - q.z) > 2.25
  )
    return;
  // Conserve gas, health, losses and cooldowns across repeated split/join orders.
  q.gas = (headcount(s, q) * q.gas + b.count * b.gas) / s.scouts;
  q.lost += b.lost;
  q.wounds += b.wounds;
  for (const k of ["recoil", "dodgeCD", "evade"]) q[k] = Math.max(q[k], b[k]);
  q.counter = Math.min(q.counter, b.counter);
  if (s.rider) s.rider.escort = "A";
  delete s.wing;
  delete s.lead;
  for (const j of s.tasks) if (j.team) delete j.team;
  note("Scouts regrouped · " + s.scouts + " ready");
}
