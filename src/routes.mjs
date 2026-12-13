import { shoulderSpace } from "./swarm.mjs";
import { maps, position, gates, outer } from "./frontier.mjs";
// The center tile at each gate is the narrow wicket. Only the open
// trade gate clears all three lanes for a Pure Titan.
// Routes and obstacles are derived data and never stored in the save.
const spacing = 3,
  edge = 26,
  N = edge * 2 + 1;
const cell = (x, z) => (edge + Math.round(z / spacing)) * N + edge + Math.round(x / spacing);
const point = (k) => ({ x: ((k % N) - edge) * spacing, z: (Math.floor(k / N) - edge) * spacing });
const distances = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const villages = new WeakMap();
const navCache = new WeakMap(),
  paths = new WeakMap();
export function nav(s, worker = false) {
  const cache = worker ? villages : navCache;
  let saved = cache.get(s);
  if (saved && saved.revision === s.navRevision) return saved;
  const blocked = new Uint8Array(N * N);
  for (let i = 0; i < blocked.length; i++) {
    const { x, z } = point(i),
      d = Math.max(Math.abs(x), Math.abs(z));
    blocked[i] =
      d === 78 ||
      (d === 27 &&
        !gates.some((g, j) =>
          worker ? g.x === x && g.z === z : s.gates[j] && Math.hypot(x - g.x, z - g.z) < 4,
        ))
        ? 1
        : 0;
  }
  for (let k of [...maps[s.map].blocks, ...Object.keys(s.plots).filter((k) => s.plots[k] === "Wall")]) {
    const { x, z } = position(k);
    for (let u = -3; u <= 3; u += 3) for (let v = -3; v <= 3; v += 3) blocked[cell(x + u, z + v)] = 1;
  }
  // At street scale, foundations are blocked but roads along lot edges are open.
  if (worker)
    for (const k in s.plots) {
      const p = position(k);
      blocked[cell(p.x, p.z)] = 1;
    }
  saved = { blocked, revision: s.navRevision };
  cache.set(s, saved);
  return saved;
}
export const openPoint = (grid, p) => grid.blocked[cell(p.x, p.z)] === 0;
function path(grid, start, goal) {
  const first = cell(start.x, start.z),
    last = cell(goal.x, goal.z);
  const queue = new Int16Array(N * N),
    prev = new Int16Array(N * N);
  let head = 0,
    tail = 1,
    best = first,
    score = Infinity;
  queue[0] = first;
  prev[first] = -1;
  while (head < tail) {
    const i = queue[head++],
      p = point(i);
    const d = (p.x - goal.x) ** 2 + (p.z - goal.z) ** 2;
    if (d < score) {
      best = i;
      score = d;
    }
    if (i === last) break;
    for (const k of [i + 1, i - 1, i + N, i - N]) {
      if (!prev[k] && !grid.blocked[k]) {
        prev[k] = i;
        queue[tail++] = k;
      }
    }
  }
  const route = [];
  for (let i = best; i !== first; i = prev[i]) route.push(point(i));
  return route;
}
function routeFor(s, p, goal, worker) {
  const grid = nav(s, worker);
  let state = paths.get(p);
  const target = cell(goal.x, goal.z);
  if (!state || state.grid !== grid || state.target !== target) {
    state = { grid, target, route: path(grid, p, goal) };
    paths.set(p, state);
  }
  return state;
}
export function showRoute(s, p, goal, worker = true) {
  const { route, grid, target } = routeFor(s, p, goal, worker);
  const dest = route[0] || p;
  const reached = !grid.blocked[target] && distances(dest, goal) < 4.4;
  return { reached, points: [p, ...route.toReversed(), ...(reached ? [goal] : [])] };
}
export function navigate(s, p, goal, step, move, worker = false) {
  const { route, grid, target } = routeFor(s, p, goal, worker);
  while (route.length && distances(p, route.at(-1)) < 0.16) route.pop();
  if (!route.length) {
    if (grid.blocked[target] || distances(p, goal) > 4.4) return 0;
    return move(p, goal, step);
  }
  // Round a clear corner but never cut diagonally across a barrier.
  if (route.length > 1) {
    const a = route.at(-2);
    if (distances(a, p) < 4.4 && !grid.blocked[cell(a.x, p.z)] && !grid.blocked[cell(p.x, a.z)])
      route.pop();
  }
  return move(p, route.at(-1), step);
}
export function separate(s, first = null) {
  const { blocked } = nav(s);
  const radii = s.pures.map(shoulderSpace);
  for (let i = 0; i < s.pures.length; i++)
    for (let j = 0; j < i; j++) {
      const a = s.pures[i],
        b = s.pures[j],
        d = distances(a, b),
        gap = Math.min(3.06, radii[i] + radii[j]);
      if (a.crossing != null || b.crossing != null || d >= gap || outer(a) !== outer(b)) continue;
      const angle = Math.atan2(a.z - b.z, a.x - b.x),
        step = (gap - d) * 0.38;
      for (let [p, h] of [
        [a, step],
        [b, -step],
      ]) {
        // One Titan can line up with the narrow bridge entrance. All others
        // yield to it, without pushing it back off the central path.
        if (p === first) continue;
        if (first === a || first === b) h *= 2;
        const x = p.x + h * Math.cos(angle),
          z = p.z + h * Math.sin(angle);
        if (!blocked[cell(x, z)] && outer(p) === outer({ x, z })) {
          p.x = x;
          p.z = z;
        }
      }
    }
}
export function toggleGate(s, i) {
  if (!gates[i] || s.end) return;
  s.gates[i] = !s.gates[i];
  s.navRevision++;
  if (!s.gates[i])
    for (let p of s.pures) {
      if (distances(p, gates[i]) < 4.6) {
        const a = i % 2 ? "x" : "z";
        p[a] = Math.sign(gates[i][a]) * (outer(p) ? 30 : 24);
      }
    }
}

// Find an accessible work edge before reserving a worker. Compare real road
// distances to avoid sending them around the city for the visually nearest side.
export function access(s, origin, center) {
  const grid = nav(s, true);
  let closest = null,
    score = Infinity;
  for (const [x, z] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const goal = { x: center.x + 3 * x, z: center.z + 3 * z };
    if (grid.blocked[cell(goal.x, goal.z)] || outer(goal) !== outer(center)) continue;
    const route = path(grid, origin, goal);
    const reached = route[0] || point(cell(origin.x, origin.z));
    if (distances(reached, goal) > 0.1) continue;
    const rank = route.length + Math.hypot(x, z) * 0.37 + distances(origin, goal) / 120;
    if (rank < score) {
      closest = goal;
      score = rank;
    }
  }
  return closest;
}
