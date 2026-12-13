import * as T from "three";
import { outer, position } from "./frontier.mjs";
import { patrol, walkResident } from "./resident.mjs";

// Residents are an instanced crowd. Individual limbs still move, but the entire
// population takes one draw call, even when the camera is at street level.
const count = 48;
const wool = [0x78533f, 0x284357, 0x776747, 0xa54d37, 0x677882, 0x4b6749, 0xa77a44, 0x59483d];
const hair = [0x32231f, 0x613e26, 0x211b18, 0x6b442a, 0x49403e, 0x402918, 0xae7b45];
const complexions = [0xd89066, 0xad7958, 0xebbb91, 0xc9815a, 0xd09a75];

export function crowd(scene) {
  const puppet = new T.Object3D(),
    part = new T.Object3D(),
    bone = new T.Object3D(),
    pose = new T.Matrix4(),
    world = new T.Matrix4(),
    color = new T.Color();
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 7),
    new T.MeshStandardMaterial({ roughness: 0.91 }),
    count * 26,
  );
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  let idx = 0,
    once = true;
  const attach = (x, y, z, bend = 0, tilt = 0) => {
    bone.position.set(x, y, z);
    bone.rotation.set(bend, 0, tilt);
    bone.updateMatrix();
    world.multiplyMatrices(puppet.matrix, bone.matrix);
  };
  const piece = (tint, x, y, z, w, h, d, tilt = 0) => {
    part.position.set(x, y, z);
    part.rotation.set(tilt, 0, 0);
    part.scale.set(w, h, d);
    part.updateMatrix();
    pose.multiplyMatrices(world, part.matrix);
    mesh.setMatrixAt(idx, pose);
    if (once) mesh.setColorAt(idx, color.set(tint));
    idx++;
  };
  const actors = Array.from({ length: count }, (_, id) => ({
    id,
    coat: wool[id % 8],
    skin: complexions[id % 5],
    locks: hair[id % 7],
    size: 0.82 + 0.055 * (id % 5),
  }));
  let previous,
    population = count;
  return (s, dt) => {
    const inside = s.pures.filter((p) => !outer(p));
    if (previous !== s) {
      previous = s;
      actors.sort((a, b) => a.id - b.id);
      for (const a of actors) Object.assign(a, patrol(a.id, s.time));
      once = true;
      population = s.civilians;
      dt = 0;
    }
    if (s.civilians < population) {
      // A breach removes the residents nearest the attack from the street scene.
      const attackers = inside.filter((p) => p.feeding > 0);
      while (population > s.civilians) {
        let closest = population - 1,
          distance = Infinity;
        for (const p of attackers)
          for (let n = 0; n < population; n++) {
            const a = actors[n],
              d = Math.hypot(p.x - a.x, p.z - a.z);
            if (d < distance) {
              distance = d;
              closest = n;
            }
          }
        population--;
        [actors[closest], actors[population]] = [actors[population], actors[closest]];
      }
      once = true;
    }
    const fire = s.hazards?.active;
    if (fire) inside.push({ ...position(fire.key), radius: 6.43 });
    idx = 0;
    for (const a of actors.slice(0, population)) {
      const { id: i, coat, skin, locks, size } = a;
      const danger = walkResident(a, dt, inside);
      const gait = a.stride * 5.31 + i * 31;
      const swing = Math.sin(gait) * (danger ? 0.836 : 0.524);
      const roll = 0.028 * Math.cos(gait * 2),
        walkingDress = i % 3 === 1;
      puppet.position.set(a.x, 0.104 + roll, a.z);
      puppet.rotation.set(0, a.heading, 0);
      puppet.scale.setScalar(size);
      puppet.updateMatrix();
      attach(0, 0.546, 0, danger ? 0.21 : 0.047);
      piece(coat, 0, 0.196, 0, 0.211, 0.302, 0.149);
      piece(
        walkingDress ? coat : 0x4a4036,
        0,
        walkingDress ? -0.104 : 0,
        0,
        walkingDress ? 0.24 : 0.174,
        walkingDress ? 0.294 : 0.119,
        0.152,
      );
      piece(0x3e2c22, 0, 0.084, 0, 0.208, 0.037, 0.162);
      piece(i % 2 ? 0x67533e : 0xc4bd9c, 0, 0.404, 0, 0.194, 0.061, 0.161);
      piece(skin, 0, 0.552, 0.023, 0.126, 0.154, 0.126);
      piece(locks, 0, 0.621, -0.015, 0.147, 0.102, 0.139);
      piece(locks, 0, 0.567, -0.074, 0.138, walkingDress ? 0.165 : 0.099, 0.072);
      if (walkingDress) piece(locks, 0, 0.61, -0.138, 0.095, 0.098, 0.097);
      for (let d of [-1, 1]) {
        piece(0x251f1a, d * 0.048, 0.555, 0.142, 0.013, 0.015, 0.011);
      }
      for (let d of [-1, 1]) {
        attach(d * 0.196, 0.893, 0, d * swing * 0.78 - (danger ? 0.64 : 0.096), d * 0.126);
        piece(coat, 0, -0.1, 0, 0.073, 0.165, 0.079);
        piece(0xb19c80, 0, -0.282, 0.046, 0.059, 0.126, 0.057, -0.451);
        piece(skin, 0, -0.396, 0.098, 0.047, 0.074, 0.057);
        attach(d * 0.086, 0.57, 0, -d * swing);
        piece(0x4d4139, 0, -0.139, 0, 0.079, 0.18, 0.092);
        piece(0x3f2a21, 0, -0.389, -0.036, 0.068, 0.176, 0.081, 0.215);
        piece(0x201c19, 0, -0.525, 0.018, 0.073, 0.057, 0.119);
      }
    }
    if (once && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.count = idx;
    mesh.instanceMatrix.needsUpdate = true;
    once = false;
  };
}
