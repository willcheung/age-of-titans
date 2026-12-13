import * as T from "three";

export const smooth = T.MathUtils.smoothstep;
export const bell = (x, y, x0, y0, w, h) => Math.exp(-(((x - x0) / w) ** 2 + ((y - y0) / h) ** 2));
export function section(rows, f) {
  const k = Math.min(rows.length - 2, Math.floor(f * (rows.length - 1))),
    t = f * (rows.length - 1) - k;
  const a = rows[Math.max(0, k - 1)],
    b = rows[k],
    c = rows[k + 1],
    d = rows[Math.min(rows.length - 1, k + 2)];
  return b.map(
    (v, j) =>
      v +
      0.5 *
        t *
        (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j]))),
  );
}
// Closed latitudes, shared seam. Geometry and shading are baked once per type, not per frame.
export function surface(n, h, point) {
  const pos = [],
    uv = [],
    rgb = [],
    index = [];
  for (let j = 0; j <= h; j++) {
    for (let k = 0; k < n; k++) {
      const a = (k / n - 0.5) * 2 * Math.PI,
        [x, y, z, c, u = 0, v = 0] = point(j / h, Math.sin(a), Math.cos(a), a);
      pos.push(x, y, z);
      rgb.push(...c);
      uv.push(u, v);
      if (j) {
        const b = j * n + k,
          d = j * n + ((k + 1) % n);
        index.push(b - n, b, d, d, d - n, b - n);
      }
    }
  }
  for (let j = 1; j < n - 1; j++) index.push(0, j, j + 1, h * n, h * n + j + 1, h * n + j);
  const g = new T.BufferGeometry();
  for (const [name, values, size] of [
    ["position", pos, 3],
    ["uv", uv, 2],
    ["color", rgb, 3],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(values, size));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export const skinTones = [
  0xc58b69, 0xe0a37e, 0xc28a68, 0xd58d69, 0xc18b6a, 0xe1a478, 0xc48665, 0xd99e79, 0xd19871,
];
// Directional, baked ambient colour, cool half-tones at bones and warm joint folds.
export const coat = (color, light, flush = 0) => [
  color.r * light * (1 + 0.11 * flush),
  color.g * light * (1 - 0.15 * flush),
  color.b * light * (1 - 0.18 * flush),
];
// A seamless, fine surface broken up with wider soft mottling. Authored in the bone's space.
const grain = () => {
  const n = 256,
    pixels = new Uint8Array(n * n),
    layers = [];
  let s = 1273;
  for (let size = 4; size <= n; size *= 2) {
    const data = Float32Array.from(
      { length: size * size },
      () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5,
    );
    const at = (x, y) => data[(y % size) * size + (x % size)];
    layers.push((x, y) => {
      const f = (x * size) / n,
        g = (y * size) / n,
        i = f | 0,
        j = g | 0,
        tx = smooth(f - i, 0, 1),
        ty = smooth(g - j, 0, 1);
      return T.MathUtils.lerp(
        T.MathUtils.lerp(at(i, j), at(i + 1, j), tx),
        T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), tx),
        ty,
      );
    });
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      pixels[n * y + x] = T.MathUtils.clamp(
        Math.round(
          128 + layers.reduce((t, fn, i) => t + fn(x, y) * [42, 27, 28, 19, 13, 21, 34][i], 0),
        ),
        0,
        255,
      );
    }
  const tex = new T.DataTexture(pixels, n, n, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
};
const pores = grain();
export const hide = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.731,
  bumpMap: pores,
  bumpScale: 0.009,
});
hide.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <color_fragment>",
    `
    #include <color_fragment>
    float tone=texture2D(bumpMap,vBumpMapUv).r-.5;
    float fleck=texture2D(bumpMap,vBumpMapUv*3.75).r-.5;
    float tangle=texture2D(bumpMap,vBumpMapUv*.344+vec2(.41,.23)+.056*tone).r-.5;
    float vessels=(1.-smoothstep(.005,.025,abs(tangle-.066)))*smoothstep(-.035,.079,tone+fleck);
    diffuseColor.rgb*=1.+vec3(.58,.76,.853)*tone+vec3(.31,.44,.477)*fleck-vec3(.104,.08,.06)*vessels;
  `,
  );
};
