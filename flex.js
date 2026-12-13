import * as T from "three";

// Keep the grip free to rotate without winding the whole arm around it.
// The middle bone follows the bend halfway. A row fully attached to this
// bone retains the joint's thickness even at the top of a climb.
export class Bend extends T.Bone {
  constructor(pivot, end, amount) {
    super();
    this.position.copy(pivot.position);
    this.pivot = pivot;
    this.rest = end.position.clone().normalize();
    this.direction = new T.Vector3();
    this.swing = new T.Quaternion();
    this.amount = amount;
  }
  updateMatrix() {
    this.direction.copy(this.rest).applyQuaternion(this.pivot.quaternion);
    this.swing.setFromUnitVectors(this.rest, this.direction);
    this.quaternion.identity().slerp(this.swing, this.amount);
    super.updateMatrix();
  }
}

// An elbow may join two different parts of an image. Crossfade the
// corresponding texels instead of sampling everything in between them.
function blendSurface(source) {
  const mat = source.clone();
  const compile = source.onBeforeCompile.bind(source),
    key = source.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.vertexShader =
      "attribute vec3 opposite; varying vec3 seamUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nseamUV=opposite;",
      );
    shader.fragmentShader =
      "varying vec3 seamUV;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        "diffuseColor *= mix(texture2D(map, vMapUv), texture2D(map,seamUV.xy),seamUV.z);",
      );
  };
  mat.customProgramCacheKey = () => key + "-joint";
  return mat;
}

// Arms use mirrored 64-sided contours. Legs have 32 sides and a common
// winding. The upper and lower texture islands meet along one shared contour.
export function connectJoint(base, pivot, end, upper, lower, side = 0) {
  const arm = side !== 0;
  const n = arm ? 65 : 33,
    span = arm ? 0.47 : 0.62;
  const points = [],
    uv = [],
    index = [],
    bone = [],
    weight = [],
    opposite = [];
  const p = new T.Vector3();
  const mid = new Bend(pivot, end, 0.5),
    distal = new Bend(pivot, end, 1);
  base.add(mid, distal);
  base.updateWorldMatrix(true, true);
  const inverse = base.matrixWorld.clone().invert();
  const section = (m, top) => {
    const mat = inverse.clone().multiply(m.matrixWorld);
    const { position, uv } = m.geometry.attributes;
    const rows = [];
    for (let row = 0; row < position.count; row += n) {
      p.fromBufferAttribute(position, row).applyMatrix4(mat);
      const dy = p.y - pivot.position.y;
      if (top ? dy > 0.103 : dy < -0.103) rows.push({ position, mat, uv, row, dy });
    }
    return rows;
  };
  const before = section(upper, true),
    after = section(lower, false);
  const read = (r, k, out) => out.fromBufferAttribute(r.position, r.row + k).applyMatrix4(r.mat);
  const a = before.at(-1),
    b = after[0],
    mix = a.dy / (a.dy - b.dy);
  const q = new T.Vector3();
  const append = (r, isSeam = false, join = true) => {
    for (let k = 0; k < n; k++) {
      if (isSeam) {
        read(a, k, p).lerp(read(b, k, q), mix);
        p.y = pivot.position.y;
        p.x = pivot.position.x + 0.955 * (p.x - pivot.position.x);
        p.z = pivot.position.z + 0.974 * (p.z - pivot.position.z);
      } else read(r, k, p);
      const dy = (p.y - pivot.position.y) / span;
      const w = T.MathUtils.smoothstep(Math.abs(dy), 0, 1);
      const j = points.length / 3;
      points.push(p.x, p.y, p.z);
      const own = r.row + k;
      const other = r.dy > 0 ? b : a;
      uv.push(r.uv.getX(own), r.uv.getY(own));
      opposite.push(
        other.uv.getX(other.row + k),
        other.uv.getY(other.row + k),
        0.5 * (1 - T.MathUtils.smoothstep(Math.abs(dy), 0, 1.275)),
      );
      bone.push(0, 1, 2, 0);
      weight.push(dy > 0 ? w : 0, 1 - w, dy < 0 ? w : 0, 0);
      if (join && k && j >= n) index.push(j - n - 1, j - 1, j, j - n - 1, j, j - n);
    }
  };
  for (const r of before) append(r);
  const seam = points.length / 3;
  append(a, true);
  append(b, true, false);
  for (const r of after) append(r);
  const last = points.length / 3 - n;
  for (let k = 1; k < n - 2; k++) index.push(0, k, k + 1, last, last + k + 1, last + k);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("opposite", new T.Float32BufferAttribute(opposite, 3));
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(bone, 4));
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(weight, 4));
  geo.setIndex(side === -1 ? index.reverse() : index);
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const smooth = (a, b) => {
    p.fromBufferAttribute(norm, a).add(q.fromBufferAttribute(norm, b)).normalize();
    for (const j of [a, b]) norm.setXYZ(j, p.x, p.y, p.z);
  };
  for (let k = 0; k < n; k++) smooth(seam + k, seam + n + k);
  for (let k = 0; k < norm.count; k += n) smooth(k, k + n - 1);
  const mesh = new T.SkinnedMesh(geo, blendSurface(upper.material));
  mesh.userData.unique = mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.seam = { row: seam, n };
  mesh.frustumCulled = false;
  base.add(mesh);
  mesh.bind(new T.Skeleton([base, mid, distal]));
  for (const old of [upper, lower]) {
    old.removeFromParent();
    old.geometry.dispose();
  }
  return mesh;
}

// The lower rings of the abdominal mesh follow the pelvic bone. Blending
// the two influences keeps the waist intact on deep bends and twists.
export function connectWaist(torso, body, pelvis) {
  const geometry = torso.geometry;
  const position = geometry.attributes.position;
  const bone = [],
    weights = [];
  for (let j = 0; j < position.count; j++) {
    const influence = T.MathUtils.smootherstep(position.getY(j), -0.183, 1.283);
    bone.push(0, 1, 0, 0);
    weights.push(influence, 1 - influence, 0, 0);
  }
  geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(bone, 4));
  geometry.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  const surface = new T.SkinnedMesh(geometry, torso.material);
  surface.userData.unique = surface.userData.waist = surface.castShadow = surface.receiveShadow = true;
  surface.frustumCulled = false;
  torso.removeFromParent();
  body.add(surface);
  pelvis.updateWorldMatrix(true, true);
  surface.bind(new T.Skeleton([body, pelvis]));
}
