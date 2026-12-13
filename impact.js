import * as T from "three";
import { boundTower } from "./hardening.mjs";
import { caught } from "./squads.mjs";
import { contact, looseStones } from "./rampart.mjs";
import { gravity } from "./weight.mjs";
import { position, reach } from "./frontier.mjs";

const axis = new T.Vector3(0, 1, 0);
const white = 0xffefcc;
function flecks(scene, geo, kind, max) {
  const body = new T.InstancedMesh(geo, kind, max);
  const dummy = new T.Object3D(),
    color = new T.Color();
  body.frustumCulled = false;
  body.instanceMatrix.setUsage(T.DynamicDrawUsage);
  body.count = 0;
  scene.add(body);
  return {
    add(x, y, z, w, h, d, tint, vx, vy, vz) {
      if (body.count >= max) return;
      dummy.position.set(x, y, z);
      if (vx === undefined) dummy.rotation.set(x * 0.79, 3.12 * y, z);
      else dummy.quaternion.setFromUnitVectors(axis, new T.Vector3(vx, vy, vz).normalize());
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      body.setMatrixAt(body.count, dummy.matrix);
      body.setColorAt(body.count++, color.set(tint));
    },
    reset() {
      body.count = 0;
    },
    flush() {
      body.visible = !!body.count;
      if (body.visible) {
        body.instanceColor.needsUpdate = true;
        body.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
export function impacts(scene) {
  const glints = flecks(
    scene,
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.947,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    164,
  );
  const grit = flecks(
    scene,
    new T.DodecahedronGeometry(),
    new T.MeshStandardMaterial({ flatShading: true, roughness: 0.91 }),
    78,
  );
  const scratch = new T.Vector3();
  return {
    start() {
      grit.reset();
      glints.reset();
    },
    pass(s, action, side, id, q) {
      const counterTime = action.special ? action.offset : null;
      const neck = action.point;
      const t = counterTime ?? action.hit;
      if (t < 0 || t > 0.26 || q.recoil || q.evade || caught(s, q)) return;
      for (let n = 0; n < (counterTime != null || action.perfect ? 30 : 14); n++) {
        const k = id * 31 + n * 7.31,
          r = (1 - t / 0.26) * (0.022 + 0.023 * Math.sin(n * 2.5) ** 2) * (s.boost ? 1.57 : 1);
        const vx = Math.cos(k) * 5.36 + side * 3.7,
          vy = Math.sin(k * 3.1) * 6.15,
          vz = Math.sin(k) * 6.1;
        glints.add(
          neck.x + vx * t,
          neck.y + vy * t - 0.5 * gravity * t * t,
          neck.z + vz * t,
          r,
          r * (n % 3 ? 4.5 : 8.35),
          r,
          n % 2 ? white : counterTime != null ? 0x5bffff : action.perfect ? 0xffdb6b : 0xfa974a,
          vx,
          vy - gravity * t,
          vz,
        );
      }
    },
    finish(s, wave, enemy, elapsed, city) {
      const E = enemy.root,
        now = s.time;
      const broken = s.lastWreck ? now - s.lastWreck.at : 1000;
      const rubble = broken < 1.81 ? position(s.lastWreck.key) : null;
      const landed =
        E.visible &&
        s.strikes &&
        s.prevented !== s.strikes &&
        s.lastHit &&
        elapsed < 2.214 &&
        elapsed >= 0;
      if (landed || rubble) {
        const origin = contact(s);
        const base = rubble || { x: origin.x, z: origin.gate ? -27.55 : -28.26 };
        const f = rubble ? broken : elapsed;
        for (let i = 0; i < 53; i++) {
          const k = i * 12.821 + 0.12,
            dx = Math.cos(k) * (0.91 + (i % 7)),
            dy = -0.973 + Math.abs(Math.cos(i * 46.6)) * 5.424,
            dz = rubble ? Math.sin(k) * 4 + 1 : -Math.abs(Math.sin(k)) * 4.6;
          const x = base.x + dx * (f + 0.117),
            z = base.z + dz * (f + 0.21);
          const y = (rubble ? 1.6 : origin.y) + f * (dy - 0.5 * gravity * f);
          if (y <= 0.16) continue;
          const w =
            (0.073 + 0.296 * Math.sin(i * 5.31) ** 4) *
            (1 - T.MathUtils.smoothstep(f, rubble ? 1.443 : 1.87, rubble ? 1.81 : 2.214));
          grit.add(
            x,
            y,
            z,
            w,
            0.79 * w,
            0.816 * w,
            wave === 7 && i % 2 ? 0xabccd3 : i % 3 ? 0x9b8970 : 0x62534b,
          );
          if (f < 0.42) glints.add(x, y + 0.14, z, 0.036, 0.363, 0.043, 0xf39742, dx, dy, dz);
        }
      }
      if (s.wall <= 25)
        looseStones(s, (x, top, age) => {
          for (let i = 0; i < 9; i++) {
            const t = age - 0.052 * i;
            const y = top - 0.5 * gravity * t * t;
            if (t < 0 || y < 0.39) continue;
            const r = 0.065 + (i % 4) * 0.064;
            grit.add(x + Math.sin(i * 11) * (0.36 + 0.53 * t), y, -25.58 + t * (1.05 + 0.32 * Math.cos(i)),
              r, r * 0.83, r * 1.19, i % 3 ? 0x796855 : 0x55453b);
          }
        });
      // Show the direction and range of a tower's automatic defense.
      for (const [key, { t, g, state }] of Object.entries(city)) {
        if (t !== "Tower" || state.endsWith("true") || boundTower(s, key)) continue;
        const p = g.position;
        const inRange = (o, r) => Math.hypot(o.x - p.x, o.z - p.z) < r;
        const target = s.pures.find((a) => inRange(a, reach.Tower));
        const boss = E.visible && s.until <= 0 && inRange(E.position, reach.siege);
        if (!target && !boss) continue;
        const from = new T.Vector3(p.x, 6.1, p.z);
        const to = target
          ? new T.Vector3(target.x, (target.y || 0) + target.h * 0.68, target.z)
          : enemy.nape();
        const f = (now * 1.132 + Math.abs(0.347 * p.x + 0.229 * p.z)) % 1;
        scratch.lerpVectors(from, to, f);
        const off = to.sub(from);
        glints.add(
          scratch.x,
          scratch.y + 4 * f * (1 - f),
          scratch.z,
          0.077,
          0.791,
          0.075,
          0xfbb84a,
          off.x,
          off.y + 4 - 8 * f,
          off.z,
        );
      }
      glints.flush();
      grit.flush();
    },
  };
}
