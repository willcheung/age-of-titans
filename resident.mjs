// Rectangular routes run along the streets between the six-meter lots.
// A corner is rounded over the last half-meter, including the closing turn.
export function streetRoute(id) {
  const lane = (((id * 11) % 7) - 3) * 0.077;
  const left = -21 + 6 * (id % 5) + lane;
  const front = -21 + 6 * (Math.floor(id / 5) % 5) - lane;
  const width = 6 * (2 + ((7 * id + 3) % (6 - (id % 5))));
  const depth = 6 * (2 + ((11 * id + 4) % (6 - (Math.floor(id / 5) % 5))));
  return { left, front, width, depth, lap: (width + depth) * 2 };
}
function edge(path, d) {
  const { left, front, width, depth, lap } = path;
  const s = ((d % lap) + lap) % lap;
  if (s < width) return [left + s, front];
  if (s < width + depth) return [left + width, front + s - width];
  if (s < width * 2 + depth) return [left + width * 2 + depth - s, front + depth];
  return [left, front + lap - s];
}
export function followStreet(path, d, sign) {
  const [x1, z1] = edge(path, d - 0.43 * sign),
    [x2, z2] = edge(path, d + 0.43 * sign);
  return { x: (x1 + x2) * 0.5, z: (z1 + z2) * 0.5, heading: Math.atan2(x2 - x1, z2 - z1) };
}
export function patrol(id, time) {
  const speed = 0.83 + 0.087 * (id % 8);
  const path = streetRoute(id);
  const sign = id % 5 < 2 ? 1 : -1;
  const d = id * 29.6 + time * speed * sign;
  return { speed, path, d, sign, stride: time * speed, turn: -10, ...followStreet(path, d, sign) };
}
export function walkResident(a, dt, threats) {
  let danger = null,
    distance = Infinity;
  for (const p of threats) {
    const d = Math.hypot(p.x - a.x, p.z - a.z);
    if (d < (p.radius || 9) && d < distance) {
      distance = d;
      danger = p;
    }
  }
  if (dt > 0) {
    if (danger && a.turn <= 0) {
      const ahead = (danger.x - a.x) * Math.sin(a.heading) + (danger.z - a.z) * Math.cos(a.heading);
      if (ahead > 0.54) {
        a.sign *= -1;
        a.turn = 1.88;
      }
    }
    a.turn = Math.max(0, a.turn - dt);
    const step = dt * (a.speed + (danger ? 2.56 : 0));
    a.d += a.sign * step;
    a.stride += step;
    const { x, z, heading } = followStreet(a.path, a.d, a.sign);
    const turn = heading - a.heading;
    a.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 19));
    a.x = x;
    a.z = z;
  }
  return !!danger;
}
