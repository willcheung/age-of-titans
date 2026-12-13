import { ruinedMasonry, stoneChips } from "./stonework.js";
import { resourceKit } from "./resources.js";
import { foothills, horizonShader } from "./foothills.js";
import { branchCrown, wilds } from "./wilds.js";
import { oakBoards, livingMeadow, swayTrees, pennant, weatherTime } from "./weather.js";
import { townKit } from "./architecture.js";
import grassURL from "../assets/meadow.png";
import { maps, land, keyOf, gates } from "./frontier.mjs";
import modernURL from "../assets/modern.png";
import treeURL from "../assets/tree.png";
import skyURL from "../assets/sky.png";
import atlasURL from "../assets/atlas.png";
import * as T from "three";
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, 1, 0.2, 450),
  r = new T.WebGLRenderer({ antialias: true, alpha: true });
r.domElement.id = "world";
document.body.prepend(r.domElement);
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFSoftShadowMap;
r.setPixelRatio(Math.min(devicePixelRatio, 1.65));
export function size() {
  r.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.far = Math.max(450, (236 * 0.83) / camera.aspect + 200);
  camera.updateProjectionMatrix();
}
size();
onresize = size;
let seed = 143;
export function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const pick = (a) => a[Math.floor(rand() * a.length)];
export const V = T.Vector3,
  group = (p, x = 0, y = 0, z = 0) => {
    let g = new T.Group();
    p.add(g);
    g.position.set(x, y, z);
    return g;
  };
const oval = new T.SphereGeometry(1, 16, 12);
oval.userData.surface = new T.MeshStandardMaterial({ roughness: 0.83 });
const farSphere = new T.SphereGeometry(1, 8, 6);
const worldAnchor = new V();
// The original shape returns before a hand or a face is large enough to see.
// This only touches the game camera. The gallery keeps full detail.
export function distanceDetail() {
  const threshold = innerHeight * r.getPixelRatio() * 0.046;
  scene.traverseVisible((m) => {
    if (m.geometry !== oval && m.geometry !== farSphere) return;
    worldAnchor.setFromMatrixPosition(m.matrixWorld);
    const d = worldAnchor.distanceToSquared(camera.position);
    const boundary = threshold * (m.geometry === farSphere ? 0.93 : 1.06);
    m.geometry = d > boundary * boundary ? farSphere : oval;
  });
}
export const rounded = (g, ...args) => shape(g, oval, ...args);
const cube = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(1, 1),
  rock = new T.DodecahedronGeometry(),
  spire = new T.ConeGeometry(1, 1, 7),
  post = new T.CylinderGeometry(1, 1, 1, 10),
  roof = new T.CylinderGeometry(0, 0.805, 1, 4).rotateY(Math.PI / 4);
const mats = new Map();
function shape(g, geo, color, x, y, z, w, h, d, angle = 0) {
  if (!mats.has(color))
    mats.set(color, new T.MeshStandardMaterial({ color, flatShading: true, roughness: 1 }));
  let m = new T.Mesh(geo, mats.get(color));
  g.add(m);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.rotation.z = angle;
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (g, ...a) => shape(g, cube, ...a),
  orb = (g, ...a) => shape(g, ball, ...a),
  cone = (g, ...a) => shape(g, spire, ...a);
export function batch(root) {
  root.updateWorldMatrix(true, true);
  let sets = new Map(),
    inv = root.matrixWorld.clone().invert();
  root.traverse((m) => {
    if (!m.isMesh) return;
    let k = m.geometry;
    if (!sets.has(k)) sets.set(k, []);
    sets.get(k).push(m);
  });
  root.clear();
  for (let [geo, list] of sets) {
    let m = new T.InstancedMesh(geo, geo.userData.surface || white, list.length);
    list.forEach((o, i) => {
      m.setMatrixAt(i, inv.clone().multiply(o.matrixWorld));
      m.setColorAt(i, o.material.color);
    });
    m.castShadow = m.receiveShadow = true;
    root.add(m);
  }
  return root;
}
const white = new T.MeshStandardMaterial({ flatShading: true });
let loader = new T.TextureLoader(),
  atlas = loader.load(atlasURL);
atlas.colorSpace = T.SRGBColorSpace;
atlas.anisotropy = 8;
const modern = loader.load(modernURL);
modern.colorSpace = T.SRGBColorSpace;
modern.anisotropy = 8;
const tile = (u, v, roof = false, surface = atlas) => {
  let geo = new T.BoxGeometry(),
    attr = geo.attributes.uv;
  for (let i = 0; i < attr.count; i++) {
    let x = attr.getX(i),
      y = attr.getY(i);
    attr.setXY(i, u * 0.5 + 0.007 + 0.486 * (roof ? y : x), v * 0.5 + 0.007 + 0.486 * (roof ? x : y));
  }
  geo.userData.surface = new T.MeshStandardMaterial({
    map: surface,
    roughness: 0.94,
    bumpMap: surface,
    bumpScale: 0.035,
  });
  return geo;
};
const masonry = tile(0, 1),
  tiles = tile(1, 1, true),
  facade = tile(0, 0),
  road = tile(1, 0);
const glass = tile(0, 1, false, modern),
  brick = tile(1, 1, false, modern),
  balcony = tile(0, 0, false, modern);
const slate = roof.clone();
slate.userData = {};
slate.userData.surface = tile(1, 0, false, modern).userData.surface;
let uv = slate.attributes.uv;
for (let j = 0; j < uv.count; j++) uv.setXY(j, 0.508 + 0.48 * uv.getX(j), 0.008 + 0.48 * uv.getY(j));
const stoneBox = (p, ...a) => shape(p, masonry, ...a);
export const loaded = new Promise((resolve) => {
  if (atlas.image) resolve();
  else {
    let check = () =>
      atlas.image && modern.image && trees.image ? resolve() : requestAnimationFrame(check);
    check();
  }
});

export function remove(g) {
  g.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
    if (m.isSkinnedMesh) m.skeleton.dispose();
    if (m.userData.preview) m.material.dispose();
    if (m.userData.unique) {
      m.geometry.dispose();
      m.material.dispose();
    }
  });
  g.removeFromParent();
}
function light(s) {
  s.add(new T.HemisphereLight(0xfff9f1, 0xb3c6df, 1.51));
  let sun = new T.DirectionalLight(0xffd598, 3.55);
  sun.position.set(-100, 96, 36);
  const rim = new T.DirectionalLight(0xa8ceee, 0.694);
  rim.position.set(31, 58, -69);
  s.add(rim);
  s.add(sun);
  return sun;
}
let sun = light(scene);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { top: 79, bottom: -79, left: -85, right: 85, far: 242 });
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.00016;
scene.fog = new T.FogExp2(0xead5be, 0.0046);
const pano = loader.load(skyURL);
pano.wrapS = T.MirroredRepeatWrapping;
const sky = new T.Mesh(
  new T.SphereGeometry(310, 48, 36),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { pano: { value: pano }, tint: { value: new T.Color(0xffffff) } },
    vertexShader:
      "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      horizonShader +
      `varying vec3 dir;void main(){
       gl_FragColor=linearToOutputTexel(vec4(beyond(dir),1.));
    }`,
  }),
);
sky.onBeforeRender = (_, __, cam) => {
  sky.position.copy(cam.position);
  sky.updateMatrixWorld();
};
sky.frustumCulled = false;
sky.renderOrder = -1000;
scene.add(sky);
let terrain = group(scene);
let grass = loader.load(grassURL);
grass.wrapS = grass.wrapT = T.RepeatWrapping;
grass.colorSpace = T.SRGBColorSpace;
grass.repeat.set(16, 16);
grass.anisotropy = 6;
let meadow = new T.Mesh(
  new T.PlaneGeometry(320, 320),
  new T.MeshStandardMaterial({ map: grass, color: 0xb4a79d }),
);
meadow.rotation.x = -Math.PI / 2;
meadow.position.y = -0.014;
meadow.receiveShadow = true;
scene.add(meadow);
const stone = 0xf0eee6,
  dark = 0x564638,
  trim = 0x694332,
  ink = 0x303b40,
  blue = 0x34404c,
  gold = 0xfac260;
const sources = resourceKit({ shape, box, post, rand });
const town = townKit({ box, orb, group, shape, post, rock, slate, tiles, stoneBox, batch, rand });
const trees = loader.load(treeURL);
trees.colorSpace = T.SRGBColorSpace;
const leafMat = new T.MeshBasicMaterial({ map: trees, alphaTest: 0.45, side: T.DoubleSide });
const crown = branchCrown();
export const wild = wilds(scene);
swayTrees(leafMat);
const leaves = [
  [0, 0.408],
  [0.412, 0.606],
  [0.62, 1],
].map(([u, v]) => {
  let geo = new T.PlaneGeometry(),
    uv = geo.attributes.uv;
  for (let j = 0; j < 4; j++) uv.setX(j, u + (v - u) * uv.getX(j));
  geo.userData.surface = leafMat;
  return geo;
});
function tree(g, x, z, s = 1, pine = false, y = 0) {
  let type = pine ? 1 : rand() < 0.76 ? 0 : 2,
    h = s * (pine ? 4 : 3.4),
    w = h * (pine ? 0.38 : 0.69);
  let rot = rand() * 3;
  if (pine && Math.max(Math.abs(x), Math.abs(z)) < 74)
    shape(g, crown, 0xffffff, x, 0, z, w, h, w).rotation.y = rot;
  for (let i = 0; i < 2; i++) {
    const foliage = [0xb0c091, 0xd5d6a4, 0xede0ab, 0xb5d2a6, 0xb1bb9a, 0xdad6ae][Math.floor(rot * 2)];
    shape(g, leaves[type], foliage, x, y + h * 0.472, z, w, h, 1).rotation.y = rot + i * 1.57;
  }
  if (!pine) shape(g, leaves[type], 0xcccc9a, x, h * 0.66, z, w, w, 1).rotation.x = -1.56;
}
// Batch woodland but retain each tree's grid address so a new foundation clears it.
const woods = group(scene);
for (let i = 0; i < 3550; i++) {
  const x = rand() * 200 - 100,
    z = rand() * 200 - 100;
  if (Math.max(Math.abs(x), Math.abs(z)) < 33 || Math.abs(z - 70) < 7) continue;
  if (land.has(keyOf(x, z))) {
    const density = 0.11 + 0.09 * Math.sin(x * 0.24) * Math.sin(z * 0.22);
    if (rand() > density || Math.abs(x) < 5 || Math.abs(z) < 5 || (z < 0 && Math.abs(x) < 21)) continue;
  }
  tree(woods, x, z, 0.5 + rand() * 1.86, rand() < 0.86);
}
batch(woods);
const woodland = new Map();
for (let m of woods.children)
  for (let i = 0; i < m.count; i++) {
    const mat = new T.Matrix4();
    m.getMatrixAt(i, mat);
    const key = keyOf(mat.elements[12], mat.elements[14]);
    if (!woodland.has(key)) woodland.set(key, []);
    woodland.get(key).push({ m, i, mat });
  }
let cleared = new Set();
export function clearLand(used) {
  wild.clear(used);
  for (const k of new Set([...cleared, ...used])) {
    if (used.has(k) === cleared.has(k)) continue;
    for (const { m, i, mat } of woodland.get(k) || []) {
      m.setMatrixAt(i, used.has(k) ? new T.Matrix4().makeScale(0, 0, 0) : mat);
      m.instanceMatrix.needsUpdate = true;
    }
  }
  cleared = used;
}
for (let i = 0; i < 900; i++) {
  let x = rand() * 230 - 115,
    z = -84 - rand() * 47;
  tree(terrain, x, z, 1 + rand() * 3, true);
}
for (let i = 0; i < 95; i++) {
  let x = rand() * 44 - 22,
    z = rand() * 44 - 22;
  if (Math.abs(x) % 6 > 2.8 && Math.abs(x) % 6 < 3.2) continue;
  tree(terrain, Math.round(x / 6) * 6 + 2.35, z, 0.45 + rand() * 0.48);
}
for (let i = -4; i < 4; i++)
  for (let j = -9; j <= 9; j++)
    for (let k = 0; k < 2; k++)
      shape(
        terrain,
        road,
        0xd8c6b1,
        k ? j * 2.7 : i * 6 + 3,
        0.031 + k * 0.004,
        k ? i * 6 + 3 : j * 2.7,
        k ? 2.7 : 1.2,
        0.09,
        k ? 1.2 : 2.7,
      );
function flag(g, x, y, z, s = 1) {
  box(g, dark, x, y + s, z, 0.075, s * 2, 0.075);
  shape(g, pennant, 0xffffff, x + s * 0.556, y + 1.66 * s, z, 1.114 * s, 0.729 * s, s);
  orb(g, gold, x, y + 2.093 * s, z, 0.093 * s, 0.131 * s, 0.093 * s);
}
function curtain(w, damage = null) {
  let h = 10;
  for (let i = -9; i <= 9; i++) {
    let x = i * 3;
    if (damage?.section(x)) continue;
    if (Math.abs(i) < 2) {
      stoneBox(w, stone, x, h - 1, -27, 3, 2, 2.5);
      stoneBox(w, stone, x, h + 0.32, -27, 1, 0.75, 2.5);
      continue;
    }
    for (let row = 0; row < 2; row++)
      stoneBox(w, row ? 0xfff9ed : 0xccc4b9, x, h * (0.25 + 0.5 * row), -27, 3, h / 2, 2.5);
    stoneBox(w, 0xb3aa9b, x, 0.63, -27, 3, 1.26, 3.05);
    box(w, 0x918675, x, h - 0.7, -27, 3, 0.42, 3);
    for (let t of [-0.8, 0.8]) stoneBox(w, stone, x + t, h + 0.34, -27, 0.82, 0.8, 2.6);
    if (i % 3 === 0) {
      stoneBox(w, 0xbfb5a5, x, h * 0.5, -25.53, 1.34, h, 1.33);
      stoneBox(w, stone, x, h + 0.35, -26, 2.4, 1.44, 3.6);
      for (let k of [-0.9, 0, 0.9]) stoneBox(w, stone, x + k, h + 1.33, -24.44, 0.52, 0.6, 0.6);
      box(w, 0x8c312e, x, h - 1.1, -24.13, 1, 3, 0.09);
      box(w, gold, x, h - 1, -24.04, 0.49, 0.49, 0.07, 0.78);
      flag(w, x, h + 1, -26);
    }
  }
  // Outside views need a readable gatehouse as well as the colored inner standards.
  for (let d of [-1, 1]) {
    for (let n = 0; n < 4; n++) {
      let x = d * (5.374 + n * 5.97);
      if (damage) {
        const h = damage.height(Math.round(x / 3) * 3);
        if (h < 10) {
          stoneBox(w, 0xa89c8b, x, h * 0.43, -28.27, 1.293, h * 0.86, 1.279);
          stoneBox(w, 0x8a7d72, x, h * 0.86, -28.27, 1.46, 0.44, 1.39, d * 0.24);
          continue;
        }
      }
      stoneBox(w, 0xb9ae9a, x, 4.416, -28.27, 1.293, 8.87, 1.279);
      stoneBox(w, 0xddc6a1, x, 8.969, -28.25, 1.59, 0.412, 1.42);
      stoneBox(w, 0xbba987, x, 0.725, -28.37, 1.72, 1.428, 1.276);
      box(w, 0x7e2a28, x, 6.96, -28.943, 0.879, 3.42, 0.08);
      box(w, gold, x, 7.42, -29.005, 0.419, 0.419, 0.042, 0.785);
      for (let sign of [-1, 1]) box(w, gold, x + sign * 0.397, 6.962, -29.01, 0.047, 3.426, 0.042);
    }
    for (let n = 0; n < 4; n++) {
      const x = d * (7.464 + n * 5.98);
      box(w, 0x776756, x, 3.87, -28.231, 3.826, 0.126, 0.181);
    }
    box(w, ink, d * 2.237, 8.691, -28.346, 4.46, 0.43, 0.365);
    stoneBox(w, stone, d * 4.429, 4.212, -28.423, 0.61, 8.678, 1.38);
    box(w, 0x583022, d * 4.135, 4.154, -28.511, 0.154, 8.364, 0.309);
  }
  for (let j = -8; j <= 8; j++) {
    const x = j * 0.475;
    stoneBox(
      w,
      j % 2 ? 0xcac0ac : stone,
      x,
      8.081 + 0.974 * Math.cos(x * 0.413),
      -28.534,
      0.498,
      0.816,
      0.412,
      -x * 0.124,
    );
  }
  for (let x of [-27]) {
    if (damage?.tower(x, true)) continue;
    stoneBox(w, stone, x, 5.448, -27, 4.314, 10.973, 4.314);
    stoneBox(w, 0xe5d6bd, x, 10.947, -27, 4.838, 0.547, 4.838);
    for (let k = -1; k <= 1; k++) {
      for (let d of [-1, 1]) {
        stoneBox(w, stone, x + 1.54 * k, 11.54, -27 + 2.095 * d, 0.879, 0.948, 0.58);
        stoneBox(w, stone, x + 2.095 * d, 11.54, -27 + 1.54 * k, 0.58, 0.948, 0.879);
      }
    }
    flag(w, x, 11.48, -27, 1.779);
  }
  for (let x of [-5, 5]) {
    if (damage?.tower(x)) continue;
    stoneBox(w, stone, x, 6, -24.7, 3, 12, 3);
    for (let side of [-1, 1])
      for (let y of [4, 7, 10.5]) {
        box(w, ink, x + side * 0.6, y, -23.16, 0.22, 1.1, 0.1);
        box(w, stone, x + side * 0.6, y - 0.61, -23.12, 0.48, 0.13, 0.26);
      }
    shape(w, slate, 0xd5deef, x, 13.5, -24.7, 3.15, 3, 3.15);
    flag(w, x, 15, -24.7);
  }
}
export const walls = Array.from({ length: 4 }, (_, side) => {
  const w = group(scene);
  w.rotation.y = (side * Math.PI) / 2;
  curtain(w);
  return batch(w);
});
// Keep the intact batches for the field guide and full repairs. Gate leaves
// remain attached to the same parent so moving traffic is never reset.
const intact = walls.map((w) => w.children.slice());
const chips = stoneChips(masonry.userData.surface);
const broken = [];
let previousWall, previousGame, previousHit;
export function updateMasonry(s) {
  if (s === previousGame && s.wall === previousWall && s.lastImpact === previousHit) return;
  previousHit = s.lastImpact;
  previousGame = s;
  previousWall = s.wall;
  walls.forEach((w, side) => {
    const affected = side ? s.wall < 55 : s.wall < 100;
    if (!affected && !broken[side]) return;
    if (broken[side]) remove(broken[side]);
    broken[side] = null;
    if (!affected) return w.add(...intact[side]);
    if (intact[side][0].parent === w) w.remove(...intact[side]);
    const g = group(w);
    curtain(g, ruinedMasonry(g, s, side, { box, stoneBox, shape, rock: chips }));
    broken[side] = batch(g);
  });
}
const oak = oakBoards();
export const doors = walls.map((w, index) => {
  const gate = group(w, 0, 0, -27);
  const halves = [],
    height = 3.58;
  // Each half slides behind the stonework. A smaller wooden wicket
  // lifts between the iron runners on its lower edge for friendly traffic.
  for (const side of [-1, 1]) {
    const leaf = group(gate);
    const wicket = group(gate);
    const pitch = 0.551;
    for (let i = 0; i < 8; i++) {
      const x = side * (i + 0.5) * pitch,
        lower = i < 3 ? height : 0;
      shape(
        leaf,
        oak,
        i % 2 ? 0x79462a : 0x89532e,
        x,
        4 + lower / 2,
        0,
        pitch - 0.014,
        8 - lower,
        0.542,
      );
      if (lower)
        shape(wicket, oak, i % 2 ? 0x825133 : 0x965e39, x, height / 2, 0, pitch - 0.011, height, 0.511);
      for (const face of [-1, 1]) {
        box(leaf, 0x323028, x, 4 + lower / 2, 0.304 * face, 0.046, 8 - lower, 0.088);
        for (const y of [1.211, 3.982, 6.749]) {
          const parent = y < lower ? wicket : leaf;
          box(parent, 0x312d26, x, y, 0.351 * face, pitch, 0.231, 0.114);
          box(parent, 0xb99453, x, y, 0.423 * face, 0.118, 0.112, 0.061, 0.785);
        }
      }
    }
    for (const face of [-1, 1]) {
      box(leaf, 0x28241f, side * 1.734, height / 2, 0.329 * face, 0.173, height, 0.176);
      box(leaf, 0xac915d, side * 1.735, height + 0.037, 0.417 * face, 0.21, 0.491, 0.111);
      box(leaf, 0x2a2822, side * 0.818, height + 0.127, 0.329 * face, 1.654, 0.232, 0.142);
      box(wicket, 0x2d2923, side * 0.818, height - 0.277, 0.298 * face, 1.654, 0.194, 0.142);
      box(wicket, 0x2d2923, side * 0.818, 0.197, 0.298 * face, 1.654, 0.194, 0.142);
      box(wicket, 0x453527, side * 0.814, 2.341, 0.302 * face, 1.745, 0.168, 0.116, -side * 0.93);
      box(wicket, 0x303029, side * 0.082, 1.788, 0.316 * face, 0.152, 3.51, 0.111);
    }
    halves.push({ leaf: batch(leaf), wicket: batch(wicket), side });
  }
  const origin = gates[index];
  let state,
    trade = 0,
    pass = 0,
    prev = 0;
  const near = (p) => Math.hypot(p.x - origin.x, p.z - origin.z);
  gate.userData.update = (s, dt) => {
    const opened = Number(s.gates[index]);
    let d = s.rider ? near(s.rider) : 99;
    for (const p of s.people) d = Math.min(d, near(p));
    // A clearance based on distance also works at 3×, on pause and when
    // restoring a save with a rider in mid-crossing.
    const needed = 1 - T.MathUtils.smootherstep(d, 1.846, 5.7);
    const tick = Math.max(0, s.time - prev);
    const move = (a, b, step) => a + T.MathUtils.clamp(b - a, -step, step);
    if (state !== s) {
      trade = opened;
      pass = needed;
      state = s;
    } else {
      trade = move(trade, opened, Math.max(dt, tick) * 3.61);
      pass = Math.max(needed, pass - tick * 3.86);
    }
    prev = s.time;
    gate.userData.gap = trade;
    gate.userData.clearance = height * pass;
    for (const { leaf, wicket, side } of halves) {
      wicket.position.x = leaf.position.x = side * trade * 4.61;
      wicket.position.y = height * pass;
      wicket.visible = pass < 0.99 && trade < 0.99;
      leaf.visible = trade < 0.99;
    }
  };
  return gate;
});
batch(terrain);
function house(p, x, z, s, h, rc, angle = 0) {
  let g = group(p, x, 0, z);
  g.rotation.y = angle;
  g.scale.setScalar(s);
  let c = pick([0xf2d9ac, 0xe7cda3, 0xf3e4cd, 0xe1bd8a]);
  shape(g, facade, pick([0xffffff, 0xe8efed, 0xffecd9, 0xdfd6c7]), 0, h / 2, 0, 2.05, h, 2.65);
  for (let i of [-1, 1]) {
    shape(
      g,
      tiles,
      rc === blue ? 0x7295ad : rc === 0x763328 ? 0xa89b8f : pick([0xfff1e6, 0xf3ede8, 0xffded2]),
      i * 0.57,
      h + 0.59,
      0,
      1.78,
      0.16,
      3.03,
      -i * 0.83,
    );
    box(g, dark, i * 1.13, h - 0.02, 0, 0.1, 0.14, 3.03);
    box(g, trim, i * 0.57, h + 0.54, 1.38, 1.73, 0.1, 0.115, -i * 0.83);
    box(g, trim, i, h / 2, 1.32, 0.1, h, 0.1);
    box(g, trim, i, h / 2, -1.32, 0.1, h, 0.1);
  }
  for (let j = 0; j <= 3; j++) box(g, trim, 0, (j * h) / 3 + 0.025, 0, 2.13, 0.066, 2.72);
  for (let side of [-1, 1]) {
    for (let end of [-1, 1]) {
      box(g, trim, side * 0.51, h + 0.426, end * 1.36, 0.078, 1.153, 0.081, side * 0.79);
      box(g, trim, 0, h + 0.53, end * 1.37, 0.096, 1.133, 0.077);
    }
    box(g, trim, side * 0.46, h + 0.27, 1.38, 0.13, 0.54, 0.1);
    if (h > 2.6) {
      box(g, dark, side * 0.75, h + 0.48, 0.15, 0.58, 0.64, 0.66);
      box(g, 0x313538, side * 1.06, h + 0.51, 0.15, 0.045, 0.36, 0.38);
      box(g, 0xceb889, side * 1.09, h + 0.51, 0.15, 0.05, 0.37, 0.038);
      box(g, trim, side * 0.76, h + 0.83, 0.15, 0.84, 0.09, 0.82);
    }
  }
  box(g, trim, 0, h + 1.24, 0, 0.18, 0.16, 3.1);
  stoneBox(g, 0xc1b19f, 0, 0.16, 0, 2.17, 0.32, 2.78);
  box(g, trim, 0, 1.03, 1.53, 0.81, 0.08, 0.55).rotation.x = 0.18;
  stoneBox(g, stone, 0, 0.1, 1.56, 0.79, 0.18, 0.33);

  town.facade(g, h, c);
  for (let j = 0; j < 6; j++) box(g, c, 0, h + j * 0.19, 0, 2 - j * 0.32, 0.21, 2.66);
  box(g, trim, 0, h + 0.5, 1.35, 0.12, 1.1, 0.09);
  box(g, dark, 0, 0.51, 1.36, 0.46, 1, 0.08);
  stoneBox(g, stone, 0.65, h + 1, -0.66, 0.39, 1.39, 0.42);
  box(g, dark, 0.65, h + 1.7, -0.66, 0.47, 0.15, 0.48);
}
const red = () => pick([0x963727, 0xb34a30, 0xd26739, 0xa03922, 0x763328]);
export function building(
  p,
  type,
  x = 0,
  z = 0,
  level = 0,
  broken = false,
  { richness = 1, irrigated = false } = {},
) {
  seed = (x + 36) * 919 + (z + 36) * 109 + 23;
  let g = group(p, x, 0.07, z);
  if (type !== "Berries" && type !== "Grove")
    shape(g, road, type === "Farm" || type === "Ore" ? 0x985932 : 0xcac6b1, 0, 0.01, 0, 4.92, 0.1, 4.92);
  if (broken) {
    for (let i = 0; i < 40; i++)
      shape(
        g,
        rock,
        pick([0x403c36, 0x6b5846, 0x675f55]),
        rand() * 4 - 2,
        0.29,
        rand() * 4 - 2,
        0.6,
        rand() * 0.74,
        0.6,
      );
    for (let i of [-1, 1]) stoneBox(g, 0x584639, i * 1.6, 0.85, -1, 0.3, 1.7, 2.5);
    return batch(g);
  }
  if (type === "Wall") {
    for (let row = 0; row < 3; row++)
      stoneBox(g, row ? stone : 0xb6aa96, 0, 0.88 + 1.75 * row, 0, 6, 1.75, 5.95);
    stoneBox(g, 0xe4d3af, 0, 5.24, 0, 6.04, 0.48, 6.04);
    for (let side of [-1, 1])
      for (let k = -2; k <= 2; k++) {
        stoneBox(g, stone, side * 2.56, 5.85, k * 1.21, 0.72, 0.83, 0.63);
        stoneBox(g, stone, k * 1.21, 5.85, side * 2.56, 0.63, 0.83, 0.72);
      }
    flag(g, 0, 5.55, 0, 1.1);
    return batch(g);
  } else if (type === "Outpost") {
    for (let j of [-1, 1])
      for (let k of [-1, 1]) {
        stoneBox(g, stone, j * 1.81, 1.9, k * 1.81, 0.94, 3.8, 0.94);
        shape(g, slate, 0xefddc6, j * 1.81, 4.5, k * 1.81, 1.16, 1.55, 1.16);
        for (let a = -2; a <= 2; a++) {
          box(g, trim, j * 2, 0.77, a * 0.61, 0.25, 1.5, 0.6);
          if (a) box(g, trim, a * 0.61, 0.77, j * 2, 0.6, 1.5, 0.25);
        }
      }
    house(g, 0, 0, 1, 3.6, red());
    flag(g, 0, 4.8, 0, 1.75);
  } else if (level && (type === "Homes" || type === "Market" || type === "Academy")) {
    for (let j of [-1, 1]) {
      let floors = level === 1 ? 4 : 9 + Math.floor(rand() * 5),
        width = j < 0 ? 2.2 : 1.76,
        depth = j < 0 ? 3.4 : 2.5;
      if (j > 0) floors = Math.ceil(floors * 0.64);
      let b = group(g, j * 1.07, 0, j * 0.42),
        paint = type === "Market" ? 0xb79264 : level === 1 ? 0x966346 : 0xc4c5c1;
      let blocks = level === 1 ? 1 : Math.round(floors / 3.3);
      const surface = level === 1 ? brick : j === 1 && type === "Homes" ? balcony : glass;
      for (let k = 0; k < blocks; k++) {
        shape(b, surface, 0xffffff, 0, ((k + 0.5) * floors) / blocks, 0, width, floors / blocks, depth);
        box(b, 0x494748, 0, ((k + 1) * floors) / blocks, 0, width + 0.05, 0.085, depth + 0.05);
      }
      for (let f of [-1, 1])
        for (let t of [-1, 1])
          box(b, 0x565557, f * width * 0.5, floors / 2, t * depth * 0.5, 0.066, floors, 0.066);
      box(b, 0x676661, 0, 0.22, 0, width + 0.15, 0.45, depth + 0.15);
      box(b, 0x444f54, 0, 0.37, depth / 2 + 0.1, 0.68, 0.74, 0.13);
      box(b, 0x49494c, 0, 0.76, depth / 2 + 0.23, 0.81, 0.08, 0.54);
      box(b, 0x485152, 0, floors + 0.33, 0, width * 0.63, 0.6, depth * 0.65);
      if (level === 2) box(b, ink, 0, floors + 0.9, 0, 0.06, 1.8, 0.06);
    }
  } else if (type === "Academy") {
    house(g, 0, 0, 1.4, 2, blue, 1.57);
    shape(g, post, stone, 0, 2, 0, 1.2, 4, 1.2);
    orb(g, 0x477873, 0, 4, 0, 1.36, 1.17, 1.36);
    flag(g, 0, 5, 0);
    for (let i = -2; i <= 2; i++) shape(g, post, stone, i * 0.76, 1.3, 1.65, 0.14, 2.6, 0.14);
  } else if (type === "Homes" || type === "Market") {
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        if (type === "Market" && j > 0) {
          town.marketStand(g, i);
        } else if (type === "Homes" && j === 1 && i === 1 && rand() < 0.3) {
          tree(g, 1.47, 1.08, 0.94);
          for (let a = 0; a < 6; a++) {
            const z = 0.36 + a * 0.312;
            box(g, 0x694631, 1.119, 0.17, z, 1.801, 0.153, 0.261);
            for (let b = 0; b < 6; b++)
              orb(
                g,
                (a + b) % 2 ? 0x5e6c29 : 0x719034,
                0.412 + b * 0.294,
                0.274,
                z,
                0.146,
                0.116,
                0.162,
              );
          }
          for (let d of [-1, 1]) box(g, trim, 1.11 + d * 0.97, 0.23, 1.15, 0.076, 0.44, 2);
        } else
          house(
            g,
            i * 1.18,
            j * 1.16,
            0.685 + rand() * 0.084,
            2.3 + rand() * 1.68,
            red(),
            j > 0 ? 0 : rand() < 0.594 ? (i * Math.PI) / 2 : Math.PI,
          );
      }
  } else if (type === "Farm") {
    sources.rows(g, irrigated);
    house(g, -1.1, -0.9, 0.82, 1, red());
    for (let j of [-1, 1]) {
      box(g, trim, 0, 0.5, j * 2.32, 4.9, 0.14, 0.12);
      for (let i = -2; i <= 2; i++) box(g, trim, i, 0.34, j * 2.32, 0.11, 0.78, 0.12);
    }
  } else if (type === "Ore") {
    sources.mine(g, richness);
  } else if (type === "Berries") {
    sources.berries(g);
  } else if (type === "Grove") {
    for (let i = 0; i < 12; i++) tree(g, rand() * 4 - 2, rand() * 4 - 2, 0.75 + rand() * 0.6, i % 2);
  } else if (type === "Stable") {
    // Timber stable with open stalls, a high loft and a turnout yard.
    const beam = 0x513620,
      oak = 0x986535,
      wheat = 0xdca955;
    stoneBox(g, 0xad9679, 0, 0.207, -0.89, 4.57, 0.393, 2.71);
    shape(g, facade, 0xd0bda5, 0, 1.371, -1.78, 4.332, 2.241, 1.207);
    for (const d of [-1, 1]) {
      for (let n = -3; n <= 3; n++)
        box(g, n % 2 ? 0xa8734a : 0x905c39, d * 2.13, 1.28, -0.931 + n * 0.349, 0.137, 2.32, 0.342);
      const roof = shape(
        g,
        tiles,
        level ? 0x93a3af : 0xeec6a9,
        0,
        3.074,
        -0.986 + 0.881 * d,
        5.027,
        0.156,
        2.417,
      );
      roof.rotation.x = 0.694 * d;
      for (const k of [-2.2, -1.163, 0.193]) box(g, beam, d * 2.178, 1.31, k, 0.156, 2.428, 0.197);
      for (let n = 0; n < 5; n++) {
        const z = 0.344 + n * 0.49;
        box(g, oak, d * 2.162, 0.502, z, 0.116, 0.964, 0.116);
      }
      for (const y of [0.36, 0.766]) box(g, oak, d * 2.162, y, 1.313, 0.095, 0.087, 2.126);
      for (let n = 0; n < 3; n++) box(g, oak, d * (1.907 - n * 0.384), 0.49, 2.298, 0.092, 0.985, 0.098);
      for (const y of [0.36, 0.766]) box(g, oak, d * 1.611, y, 2.297, 1.162, 0.089, 0.104);
    }
    for (const d of [-1, 1]) {
      for (let j = -7; j <= 7; j++) {
        const h = 1.391 - 0.18 * Math.abs(j);
        box(
          g,
          j % 2 ? 0xd8b583 : 0xd8c399,
          d * 2.153,
          2.272 + h / 2,
          -0.979 + j * 0.207,
          0.108,
          h,
          0.218,
        );
      }
      for (const e of [-1, 1])
        box(g, beam, d * 2.232, 3.006, -0.974 + e * 0.883, 0.133, 0.158, 2.384).rotation.x = e * 0.694;
    }
    box(g, beam, 0, 2.578, -0.899, 4.396, 0.338, 2.262);
    box(g, beam, 0, 3.814, -0.992, 5.05, 0.16, 0.153);
    box(g, beam, 0, 2.376, 0.55, 4.81, 0.199, 0.187);
    for (let i = 0; i <= 3; i++) {
      const x = 1.426 * (i - 1.5);
      box(g, beam, x, 1.286, 0.42, 0.152, 2.482, 0.173);
      if (i < 3) {
        const mid = x + 0.713;
        box(g, 0x201d19, mid, 1.37, -0.21, 1.338, 2.119, 0.574);
        for (let j = 0; j < 8; j++)
          box(
            g,
            j % 2 ? 0x845533 : 0x97633d,
            mid + (j - 3.5) * 0.158,
            0.734,
            0.501,
            0.151,
            0.971,
            0.104,
          );
        for (let d of [-1, 1]) box(g, beam, mid, 0.718, 0.574, 0.081, 1.354, 0.07, d * 0.95);
        box(g, beam, mid, 1.203, 0.536, 1.285, 0.111, 0.17);
        const head = group(g, mid, 1.943, 0.384);
        head.rotation.y = i * 0.287 - 0.396;
        head.scale.setScalar(1.046);
        horseHead(head, [0x97482a, 0x7c553d, 0xe3d6bd][i]);
        box(g, 0x8e2922, mid, 2.363, 0.669, 0.569, 0.236, 0.055);
        orb(g, gold, mid, 2.384, 0.706, 0.061, 0.061, 0.041);
      }
    }
    for (let n = 0; n < 4; n++) {
      const x = -1.732 + (n % 2) * 0.426,
        z = 1.303 + Math.floor(n / 2) * 0.506;
      box(g, wheat, x, 0.337, z, 0.384, 0.528, 0.461);
      box(g, beam, x, 0.343, z, 0.039, 0.545, 0.481);
    }
    for (let n = 0; n < 2; n++) {
      const x = 1.855 - 0.537 * n;
      shape(g, post, oak, x, 0.413, 1.39, 0.251, 0.717, 0.251);
      for (let y of [0.191, 0.657]) shape(g, post, ink, x, y, 1.39, 0.264, 0.063, 0.264);
    }
    flag(g, 1.86, 3.74, -1, 0.72);
  } else if (type === "Mill") {
    house(g, 0, 0, 1.46, 1, red(), 1.57);
    town.millBase(g, level);
  } else {
    let keep = type === "Keep",
      b = type === "Barracks";
    house(g, 0, 0, 1.54, 2, b ? red() : blue, 1.57);
    for (let i of keep ? [-1, 1, 0] : [1]) {
      let h = keep ? (i ? 5 : 8) : b ? 3 : 5.5,
        xx = i * 1.51,
        zz = i ? 1 : -0.55;
      stoneBox(g, 0xffefdc, xx, h / 2, zz, 1.62, h, 1.62);
      box(g, stone, xx, h - 0.35, zz, 1.88, 0.42, 1.88);
      for (let k of [-0.32, 0.32]) {
        box(g, ink, xx + k, h - 1.25, zz + 0.82, 0.25, 0.93, 0.05);
        box(g, ink, xx + 0.82, h - 1.25, zz + k, 0.05, 0.93, 0.25);
      }
      shape(g, slate, b ? 0xb99786 : 0xd5deef, xx, h + 1.7, zz, 1.85, 3.5, 1.85);
      flag(g, xx, h + 3.2, zz, 0.87);
      if (keep && !i) {
        // Recessed lancets and a hanging crimson standard on the central tower.
        for (let a = 0; a < 4; a++) {
          const face = group(g, 0, 0, zz);
          face.rotation.y = a * Math.PI * 0.5;
          for (let x of [-0.32, 0.32]) {
            box(face, 0x272026, x, 6.72, 0.84, 0.225, 1.09, 0.055);
            orb(face, 0x302526, x, 7.26, 0.84, 0.114, 0.154, 0.031);
            box(face, stone, x, 6.16, 0.91, 0.33, 0.115, 0.19);
          }
          box(face, 0x968371, 0, 5.98, 0.85, 1.76, 0.15, 0.19);
          box(face, trim, 0, 5.78, 0.97, 1.46, 0.108, 0.116);
          box(face, 0x8e2223, 0, 4.79, 1, 0.91, 1.94, 0.065);
          for (let d of [-1, 1]) box(face, gold, 0.354 * d, 4.79, 1.041, 0.047, 1.94, 0.032);
          box(face, gold, 0, 5.02, 1.063, 0.344, 0.344, 0.04, Math.PI * 0.25);
        }
      }
    }
  }
  if (level && type === "Farm")
    for (let i of [-1, 0, 1]) {
      box(g, 0x6e9696, i * 1.5, 0.69, 0, 1.36, 1.25, 4.2);
      for (let k = -2; k <= 2; k++) box(g, 0xd4c8ad, i * 1.5, 1.32, k * 0.9, 1.4, 0.09, 0.08);
    }
  if (type === "Keep") {
    for (const d of [-1, 1]) {
      stoneBox(g, stone, d * 0.86, 1.12, 1.93, 0.38, 2.22, 0.68);
      box(g, 0x5c3925, d * 0.348, 0.984, 2.115, 0.673, 1.96, 0.21);
      for (const h of [0.55, 1.36]) box(g, ink, d * 0.34, h, 2.26, 0.655, 0.096, 0.07);
    }
    for (let j = 0; j <= 10; j++) {
      const a = (Math.PI * j) / 10;
      stoneBox(g, stone, 0.874 * Math.cos(a), 1.9 + 0.83 * Math.sin(a), 2.13, 0.337, 0.28, 0.27, a);
    }
  }
  if (!["Grove", "Berries", "Ore", "Keep"].includes(type)) tree(g, -2.12, 1.86, 0.69);
  batch(g);
  if (type === "Mill") town.windmill(g);
  return g;
}
export function thumbs(types, era = 0) {
  let sc = new T.Scene(),
    cam = new T.OrthographicCamera(-4.45, 4.45, 4.1, -3.5, 0.1, 60);
  light(sc);
  cam.position.set(7, 7, 13);
  cam.lookAt(0, 2, 0);
  r.setSize(180, 150);
  let out = {};
  for (let t of types) {
    let g = building(sc, t, 0, 0, era);
    if (era && ["Homes", "Market", "Academy"].includes(t)) g.scale.setScalar(era === 1 ? 0.88 : 0.43);
    if (t === "Mill") g.scale.setScalar(0.855);
    if (["Tower", "Barracks"].includes(t)) g.scale.setScalar(0.75);
    r.render(sc, cam);
    out[t] = r.domElement.toDataURL();
    remove(g);
  }
  size();
  return out;
}

// Roadside details stay outside the construction grid.
const countryside = group(scene);
for (let i = -6; i <= 6; i++) {
  let x = i * 3;
  for (let sign of [-1, 1]) {
    let z = sign > 0 ? 75 : 64;
    for (let j = 0; j < 7; j++) {
      shape(
        countryside,
        rock,
        pick([0x776c55, 0x8a836b, 0x5a5549]),
        x + rand() * 3,
        0.13,
        z + rand() * 0.71,
        1,
        0.29 + rand() * 0.48,
        0.97,
      );
    }
  }
  if (i % 3 === 0) {
    for (let j = 0; j < 16; j++) box(countryside, trim, x, 0.65, 63.5 + j * 0.35, 2.1, 0.19, 0.32);
    for (let d of [-0.91, 0.91])
      for (let z of [64, 66, 68]) shape(countryside, post, dark, x + d, 0.55, z, 0.13, 1.55, 0.13);
  }
}
batch(countryside);
const waterGeo = new T.PlaneGeometry(208, 11.2, 84, 1);
const bank = waterGeo.attributes.position;
for (let i = 0; i < bank.count; i++) {
  let x = bank.getX(i);
  bank.setY(i, bank.getY(i) + Math.max(0, Math.abs(x) - 19) * (0.14 * Math.sin(x * 0.16) - 0.17));
}
let river = new T.Mesh(
  waterGeo,
  new T.ShaderMaterial({
    uniforms: { t: weatherTime },
    vertexShader:
      "varying vec2 v;void main(){v=vec2(position.x,uv.y*11.2-5.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 v;uniform float t;
 void main(){
  float y=v.y+sin(v.x*.53+t*.7)*.18+sin(v.x*1.73+t*.5)*.065;
  float a=sin(y*10.+sin(v.x+t*1.2)*2.+t*2.)*.48+sin(y*24.+cos(v.x*3.-t)*1.5-t)*.23;
  vec3 base=mix(vec3(.17,.33,.36),vec3(.36,.54,.49),smoothstep(2.,5.5,abs(v.y)));
  gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(vec4(base+a*.064+smoothstep(.56,.69,a)*vec3(.44,.4,.3),1.)));
 }`,
  }),
);
river.rotation.x = -Math.PI / 2;
river.position.set(0, 0.065, 69.8);
scene.add(river);
const highlands = new T.MeshStandardMaterial({ map: grass, color: 0xa4bdcc, roughness: 1 });
const loam = meadow.material;
livingMeadow(loam);
livingMeadow(highlands, true);
let obstacles;
export function biome(i) {
  wild.biome(i);
  if (obstacles) remove(obstacles);
  obstacles = group(scene);
  seed = 153 + i * 37;
  meadow.material = i === 1 ? highlands : loam;
  loam.color.setHex(i === 0 ? 0xabcab3 : 0xffb572);
  sun.color.setHex([0xffe5c1, 0xd4e6ff, 0xffb471][i]);
  sun.position.set(
    ...[
      [-100, 96, 36],
      [67, 85, 70],
      [-108, 63, 24],
    ][i],
  );
  scene.fog.color.setHex([0xf8dfbc, 0xb7d1ee, 0xe9b47e][i]);
  leafMat.color.setHex([0xffffff, 0x9aafc3, 0xf09a5d][i]);
  sky.material.uniforms.tint.value.setHex([0xffffff, 0x8abeff, 0xffcfb0][i]);
  for (let k of maps[i].blocks) {
    let [x, z] = k.split(",").map((n) => Number(n) * 6);
    if (!i) {
      for (let j = 0; j < 9; j++)
        tree(obstacles, x + rand() * 4 - 2, z + rand() * 4 - 2, 1.2 + rand() * 0.6, true);
    } else
      for (let j = 0; j < 9; j++) {
        let h = 1 + rand() * 5;
        shape(
          obstacles,
          rock,
          i === 1 ? 0x97acbe : 0x9f5434,
          x + rand() * 3 - 1.5,
          0.1,
          z + rand() * 3 - 1.5,
          1.5,
          h,
          1.5,
        );
      }
  }
  const hills = foothills(
    i,
    grass,
    scene.fog.color,
    (x, z, s, y) => tree(obstacles, x, z, s, true, y),
    sky.material.uniforms,
  );
  batch(obstacles);
  obstacles.add(hills);
}
export function scaffold(x, z, wall) {
  const g = group(scene, x, 0.18, z);
  let h = wall ? 9 : 3;
  for (let side of [-1, 1]) {
    for (let f of [-1, 1]) box(g, trim, side * 2, h / 2, f * 1.85, 0.2, h, 0.2);
    for (let y = 1; y <= h; y += 1.2) {
      box(g, 0xc2955d, 0, y, side * 1.85, 4.4, 0.15, 0.16);
      box(g, 0xb78d63, side * 2, y, 0, 0.16, 0.15, 4);
    }
  }
  box(g, 0xd7b378, 0, h - 0.35, 0, 4, 0.2, 3.7);
  flag(g, 1.5, h, 0);
  return batch(g);
}

// Local origin at the poll. The horse faces forward along +Z.
export function horseHead(parent, color) {
  const g = group(parent),
    hair = 0x291c18,
    hide = 0x45271e;
  rounded(g, color, 0, -0.107, 0.096, 0.172, 0.238, 0.198).rotation.x = -0.14;
  rounded(g, color, 0, -0.204, 0.278, 0.141, 0.156, 0.312).rotation.x = 0.666;
  rounded(g, 0x604239, 0, -0.367, 0.482, 0.139, 0.112, 0.143).rotation.x = 0.513;
  rounded(g, 0xe3c7a3, 0, -0.125, 0.342, 0.045, 0.043, 0.257).rotation.x = 0.706;
  rounded(g, hide, 0, -0.272, 0.389, 0.151, 0.159, 0.039).rotation.x = 0.72;
  rounded(g, hide, 0, -0.028, 0.166, 0.185, 0.036, 0.179).rotation.x = 0.127;
  for (const d of [-1, 1]) {
    rounded(g, color, d * 0.093, 0.145, 0.057, 0.052, 0.137, 0.061, d * -0.211).rotation.x = 0.195;
    rounded(g, hair, d * 0.098, 0.152, 0.089, 0.032, 0.094, 0.046, d * -0.211);
    rounded(g, 0x211713, d * 0.139, -0.075, 0.222, 0.036, 0.039, 0.048);
    rounded(g, 0xe9cda7, d * 0.157, -0.06, 0.251, 0.009, 0.009, 0.014);
    rounded(g, 0x241a1a, d * 0.085, -0.336, 0.579, 0.03, 0.025, 0.026);
    rounded(g, hide, d * 0.137, -0.125, 0.211, 0.018, 0.019, 0.234).rotation.x = 0.839;
    rounded(g, 0xd5a555, d * 0.132, -0.293, 0.401, 0.026, 0.037, 0.037);
  }
  for (let j = -3; j <= 3; j++)
    rounded(
      g,
      j % 2 ? hair : 0x372018,
      j * 0.033,
      0.084,
      0.187,
      0.041,
      0.042,
      0.142,
      j * 0.145,
    ).rotation.x = 0.544;
  return g;
}

// The field guide shares static buffers and lighting assets. A separate scene
// keeps the position of every gate, camera and tree in the player's game intact.
export function rampartStage(parent){
 const surround=group(parent);
 const horizon=new T.Mesh(sky.geometry,sky.material);
 horizon.frustumCulled=false;
 horizon.renderOrder=-1000;
 horizon.scale.setScalar(.61);
 horizon.onBeforeRender=(_,__,camera)=>{horizon.position.copy(camera.position);horizon.updateMatrixWorld();};
 parent.add(horizon);
 const apron=group(surround);
 for(let x=-7;x<=7;x++)for(let z=-8;z<=8;z++){
   shape(apron,road,[0xcbbba2,0xb2a290,0xc7bda6,0xbfb19e][(71+x*3+z)%4],x*3, -.12,z*3,3.003,.239,3.003);
 }
 batch(apron);
 const lawn=meadow.clone();lawn.position.y=-.175;surround.add(lawn);
 for(let d of [-1,1]){
   const side=group(surround,d*25,-.08,0);
   side.rotation.y=-d*Math.PI/2;
   for(const piece of intact[0])side.add(piece.clone());
   side.scale.setScalar(.655);
   side.position.x=d*6.9;
   const backdrop=group(surround,d*12.1,-1,d*37);
   backdrop.rotation.y=d>0?Math.PI-.19:-.24;
   for(const piece of intact[0])backdrop.add(piece.clone());
   backdrop.scale.setScalar(.674);
   backdrop.position.z=d*12.8;
 }
 const grove=group(surround);
 for(let j=0;j<168;j++){
   const a=j*2.4,dist=24+12*Math.abs(Math.sin(j*321));
   const x=Math.sin(a)*dist,z=Math.cos(a)*dist;
   const h=4.818+5*(.5+.5*Math.sin(j*321.596));
   for(let k=0;k<2;k++)
     shape(grove,leaves[j%3===2?0:1],0xcdcfaa,x,h*.45,z,h*.62,h,1).rotation.y=j+k*1.571;
 }
 batch(grove);
 return surround;
}
