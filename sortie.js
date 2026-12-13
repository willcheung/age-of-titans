import * as T from "three";
import { activeTeam } from "./squads.mjs";
import { keyOf, at, outer } from "./frontier.mjs";

const smooth = T.MathUtils.smootherstep;
const mix = T.MathUtils.lerp;
export function altitude(s, q) {
  const edge = Math.max(Math.abs(q.x), Math.abs(q.z));
  const clearing = outer(q) ? 4.26 : s.era === 2 ? 18 : 12.4;
  const height = mix(14.9, clearing, smooth(edge - 27, 3.9, 12));
  const inTown = mix(clearing, height, smooth(edge, 17, 24));
  return mix(1.08, inTown, q.air ?? (q.mode === "guard" ? 0 : 1));
}
// Stationary scouts stand in ranks. Look for a clear patch around a rally
// point, including the streets beside a building or a path behind a wall.
export function station(s, q, index, count) {
  const cols = Math.min(count, Math.max(4, Math.ceil(Math.sqrt(count * 1.9))));
  const col = index % cols,
    row = Math.floor(index / cols);
  const slots = Math.min(cols, count - row * cols);
  const side = (col - (slots - 1) * 0.5) * 1.47;
  const offset = 1.44 * row;
  const yaw = q.mode === "guard" ? Math.PI : q.dir || 0;
  const dx = Math.cos(yaw) * side - Math.sin(yaw) * offset;
  const dz = -Math.sin(yaw) * side - Math.cos(yaw) * offset;
  let x = q.x + dx,
    z = q.z + dz;
  if (s.wing && Math.hypot(s.squad.x - s.wing.x, s.squad.z - s.wing.z) < 2) {
    x += q === s.wing ? 2.68 : -2.68;
  }
  const empty = (x, z) => {
    const edge = Math.max(Math.abs(x), Math.abs(z));
    if (edge > 24.65 && edge < 29.35) return false;
    if (Math.abs(x - 6 * Math.round(x / 6)) > 2.77 || Math.abs(z - 6 * Math.round(z / 6)) > 2.77)
      return true;
    return !at(s, keyOf(x, z));
  };
  if (!empty(x, z)) {
    for (let n = 1; n < 61; n++) {
      const a = n * 2.39996 + index * 0.718;
      const u = x + 0.73 * Math.sqrt(n) * Math.cos(a),
        v = z + 0.73 * Math.sqrt(n) * Math.sin(a);
      if (empty(u, v) && outer(q) === outer({ x: u, z: v })) {
        x = u;
        z = v;
        break;
      }
    }
  }
  return { x, z, yaw };
}
export function formUp(s, q, index, count, phase, height, scale) {
  const air = q.air ?? (q.mode === "guard" ? 0 : 1);
  const spot = air < 1 ? station(s, q, index, count) : null;
  const side = (index % 2 ? 1 : -1) * (1.32 + 0.761 * (index % 3));
  const back = Math.floor(index / 2) * 1.19;
  const facing = q.dir || 0;
  const x = q.x + side * Math.cos(facing) - back * Math.sin(facing) + Math.sin(phase) * 0.39;
  const z = q.z - side * Math.sin(facing) - back * Math.cos(facing) + Math.cos(phase) * 0.4;
  return new T.Vector3(
    mix(spot?.x ?? x, x, air),
    height + air * (0.22 + 0.45 * Math.cos(phase * 1.3)) + (1 - air) * (scale * 1.1 - 0.945),
    mix(spot?.z ?? z, z, air),
  );
}

// Bend the part of a low orbit that would run through the stone upward.
// For a Titan in the gateway, let the scout's crossing arc take over.
function bankFromWall(v, root) {
  const axis = Math.abs(root.x) > Math.abs(root.z) ? "x" : "z";
  const radius = Math.abs(root[axis]);
  if (radius > 44 || radius < 10 || v.y > 15) return;
  const outside = radius >= 27;
  const sign = Math.sign(root[axis]) * (outside ? 1 : -1);
  const room = sign * v[axis] - (outside ? 30.24 : -22.26);
  if (room > 1) return;
  const turn = room < -1 ? -room : (1 - room) ** 2 / 4;
  const shift = turn * smooth(Math.abs(radius - 27), 0.75, 2.38) * (1 - smooth(v.y, 10, 15));
  v[axis] += shift * sign;
  v.y += shift * 0.86;
}

// A change of target can carry a scout from the gatehouse to a second
// grapple before the first orbit has finished. Clear the parapet and turrets
// throughout that transition, even when the squad marker is already outside.
function clearRampart(v, s) {
  const x = Math.abs(v.x),
    z = Math.abs(v.z);
  const d = Math.max(x, z);
  if (d >= 30.24 || d <= 20.4 || v.y > 17) return;
  const lane = Math.min(x, z);
  const turret = (1 - smooth(Math.abs(lane - 5), 1.35, 3.3)) * (1 - smooth(d, 25.7, 27.6));
  const side = x > z ? (v.x < 0 ? 1 : 3) : v.z < 0 ? 0 : 2;
  const under = s.gates?.[side] && lane < 2.78 && v.y < 6.86;
  if (under) return;
  const top = 13.28 + 3.36 * turret;
  // Low passes outside the arch remain at neck height. A switch across the
  // wall crests early enough to keep the scout's trailing legs clear too.
  const inner = smooth(d, 20.4, 23.27);
  const outer = 1 - smooth(d, 28.92, 30.24);
  v.y = Math.max(v.y, top * inner * outer);
}

// Blend into and out of a grapple along an arc. A first frame from a save
// starts in the appropriate pose without flying in from the model origin.
export function glide(g, s, q, target, dest, dt, index) {
  const m = g.userData;
  const id = target ? q.target : 0;
  const airborne = q.air || 0;
  if (m.owner !== q || m.now > s.time) {
    m.owner = q;
    m.target = id;
    m.takeoff = null;
    g.position.copy(dest);
  } else if (m.target !== id) {
    m.target = id;
    m.takeoff = {
      start: id && q.run?.id === id ? q.run.began : s.time,
      p: g.position.clone(),
      q: g.quaternion.clone(),
      duration:
        id && q.run?.id === id
          ? q.run.lead - 0.142 + 0.026 * (index % 4)
          : 0.181 + Math.min(0.61, g.position.distanceTo(dest) * 0.018) + 0.035 * (index % 4),
    };
  }
  m.now = s.time;
  let f = 1;
  if (m.takeoff) {
    const shot = m.takeoff;
    f = smooth(s.time - shot.start, 0, shot.duration);
    if (f === 1) m.takeoff = null;
    else {
      const lift = Math.min(5.4, shot.p.distanceTo(dest) * 0.173);
      g.position.lerpVectors(shot.p, dest, f);
      g.position.y += lift * 4 * f * (1 - f);
    }
  }
  if (!m.takeoff) {
    if (id || !dt || !airborne || g.position.distanceToSquared(dest) > 300) g.position.copy(dest);
    else g.position.lerp(dest, 1 - Math.exp(-dt * 14));
  }
  if (id > 0 || (id === 0 && airborne > 0.2)) clearRampart(g.position, s);
  return f;
}
export function faceFlight(g, q, target, aim, phase, side, evade, f) {
  const air = q.air ?? 0;
  if (target) {
    g.lookAt(aim);
    const knocked = q.recoil / 0.44 || 0;
    g.rotateX(0.918 + 0.249 * Math.cos(phase) + 0.764 * knocked);
    g.rotateZ(side * (0.194 + 0.636 * Math.sin(phase - 0.491) + evade * 1.428 - 0.793 * knocked));
  } else {
    const yaw = q.mode === "guard" && air < 0.06 ? Math.PI : q.dir || 0;
    g.rotation.set(
      0.047 + air * 0.862,
      yaw + Math.sin(phase) * 0.06,
      air * Math.sin(phase) * 0.28,
      "YXZ",
    );
  }
  if (g.userData.takeoff) g.quaternion.slerp(g.userData.takeoff.q, 1 - f);
}
export function bearing(q) {
  const edge = Math.max(Math.abs(q.x), Math.abs(q.z));
  return Math.atan2(q.x, q.z) + mix(3.44, 0.34, smooth(edge, 19, 40));
}
export function inclination(s) {
  const q = activeTeam(s);
  const high = outer(q) ? 0.68 : s.era === 2 ? 1.114 : 0.942;
  return mix(high, 0.53, q.air ?? (q.target ? 1 : 0));
}
export function viewHeight(s) {
  const q = activeTeam(s);
  return Math.max(2.37, altitude(s, q) + 0.157);
}

// Bank behind the target using its animated shoulder axis. For a crawling
// Titan the outward normal points upward, lifting the pass over its back.
export function sweepPath(actor, neck, h, index, side, clock, q, size, maneuver) {
  const V = T.Vector3,
    M = T.MathUtils;
  actor.body.updateWorldMatrix(true, false);
  const axis = new V(1, 0, 0).transformDirection(actor.body.matrixWorld);
  const outward = new V(0, 0, -1).transformDirection(actor.body.matrixWorld);
  const up = new V().crossVectors(axis, outward).normalize();
  const p = clock.phase;
  const reach = 1.956 + 0.507 * Math.sqrt(h);
  const stagger = 0.082 * Math.sin(index * 2.4);
  const clearance = size * (1.247 + stagger);
  const near = M.smootherstep(h, 14, 36);
  const center = neck.clone().addScaledVector(axis, 0.036 * Math.sin(index * 2.3));
  const bank = 1 + 0.293 * Math.sin(index * 2.316);
  function pass(phase) {
    const delta = (phase - p) / clock.w;
    const wave = Math.sin(phase),
      avoid = 1 - Math.cos(phase);
    const back = clearance + reach * (0.736 + 0.142 * (index % 3)) * avoid;
    const along = side * wave * reach * (1.376 + 0.114 * (index % 4));
    const rise =
      stagger + reach * bank * (0.207 * Math.sin(phase * 2.0 + 0.316 * avoid) + 0.264 * avoid);
    const dest = center
      .clone()
      .addScaledVector(axis, along)
      .addScaledVector(outward, back)
      .addScaledVector(up, rise);
    if (maneuver) maneuver.pass(dest, delta);
    const danger = actor.danger;
    if (!index && danger?.q === q) {
      const t = danger.t + delta;
      const caught = M.smootherstep(t, -0.417, -0.035) * (1 - M.smootherstep(t, 0.034, 0.329));
      const contact = danger.point.clone().addScaledVector(outward, 0.213 + 0.038 * h);
      // A lead scout with a real strike due gets to finish it. A glancing
      // collision must not pull a blade off the nape on its scoring frame.
      const remaining = Math.min(Math.abs(clock.next - delta), Math.abs(clock.since + delta));
      const contactTime = maneuver
        ? Math.min(remaining, Math.abs(maneuver.offset + delta))
        : remaining;
      const priority = M.smootherstep(contactTime, 0.018, 0.217);
      const away = q.evade ? 1 - M.smootherstep(1.55 - q.evade + delta, 0, 0.098) : 1;
      dest.lerp(contact, caught * away * (q.recoil ? 1 : priority));
    }
    // A dodge peels away from the neck before the hand closes. A struck
    // scout tumbles back, then swings around on taut lines to rejoin.
    if (q.evade || q.recoil) {
      const evade = Math.sin(Math.PI * M.clamp((q.evade - delta) / 1.55, 0, 1));
      const time = M.clamp(0.44 - q.recoil + delta, 0, 0.44);
      const push = q.recoil
        ? M.smootherstep(time, 0, 0.097) * (1 - M.smoothstep(time, 0.126, 0.44))
        : 0;
      const lift = evade * (3.739 + near * 3.3) + push * 1.98;
      dest.addScaledVector(axis, side * lift * (1.281 + stagger));
      dest.addScaledVector(outward, lift * 0.712);
      dest.y += lift * 0.963;
    }
    if (q.target > 0) bankFromWall(dest, actor.root.position);
    dest.y = Math.max(1.094, dest.y);
    return dest;
  }
  const cutting = maneuver && Math.abs(maneuver.offset) < 0.317;
  const offset = cutting ? maneuver.offset : clock.since < 0.296 ? clock.since : -clock.next;
  const action = {
    point: cutting ? maneuver.focus : center,
    side: -side,
    offset,
    recoil: q.recoil / 0.44 || 0,
    special: !!cutting,
    hit: clock.since,
    perfect: clock.perfect,
  };
  return { pass, action };
}
