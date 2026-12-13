import * as T from "three";

// Smooth, repeatable value noise in world coordinates. The view can look out
// along a ravine at ground level or straight down from the strategic camera.
const random2 = (x, y) => {
  let n = Math.imul(6151, x) ^ Math.imul(15277, y);
  n = Math.imul(n ^ (n >>> 15), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 14), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const fade = (t) => t * t * (3 - 2 * t);
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    a = fade(x - i),
    b = fade(y - j);
  const u = random2(i, j) * (1 - a) + random2(i + 1, j) * a;
  const v = random2(i, j + 1) * (1 - a) + random2(i + 1, j + 1) * a;
  return (u * (1 - b) + v * b) * 2 - 1;
}
const { smoothstep, lerp } = T.MathUtils;
function sample(x, z, map) {
  const d = Math.hypot(x, z);
  const erode = noise(x * 0.068 + 11, z * 0.069 + 31);
  const pass = noise(x * 0.041, z * 0.043);
  const inland = smoothstep(d + 2.3 * erode, 82, 117);
  const plateau = smoothstep(d, 123, 227);
  const bend = pass * 4.1 + erode * 1.38;
  const u = x + bend,
    v = z + bend;
  const spine =
    (1 - Math.abs(noise(u * 0.047, v * 0.057))) * 0.66 +
    0.34 * (1 - Math.abs(noise(v * 0.101 + 92, u * 0.116)));
  const talus = noise((u + v) * 0.171, (u - v) * 0.126) + noise(u * 0.312, v * 0.327) * 0.57;
  const basin = noise(x * 0.018 + 34, z * 0.019 + 12) * 0.316 + 0.6;
  let h = basin * (0.77 * spine + 0.377) + talus * 0.067;
  if (map === 2) h = Math.min(0.724 + 0.071 * pass, 0.092 + Math.pow(h, 2) * 1.53) + talus * 0.027;
  if (!map) h = h * 0.738 + 0.221 + 0.12 * pass;
  const ridge = inland * [14.9, 37.5, 27][map] * (1 - 0.701 * plateau);
  const y = ridge * h + 4.5 * plateau * pass - 1.2;
  return { y, h, plateau, talus, erode, pass };
}

// Use the same viewing ray on the sky and the last few rows of terrain.
// The panorama continues through the mountain haze even at a grazing angle.
export const horizonShader = `
  uniform sampler2D pano;
  uniform vec3 tint;
  vec3 beyond(vec3 ray) {
    vec3 n=normalize(ray);
    // Use the sunless end for the return horizon and feather the wrap.
    float x=mod(atan(n.x,-n.z)/3.14159265+.50,2.)-.08;
    // The panorama ends above the cloud deck. Ease the last rows into the
    // zenith so low camera angles don't stretch a single row up the sky.
    float elevation=asin(clamp(n.y,-1.,1.));
    float v=.298+elevation*1.385;
    float y=max(.006,v<.79?v:.79+.204*(1.-exp(-4.9*(v-.79))));
    float adjacent=1.-(x>1.?x-1.:x+1.)*.76;
    float u=x<=1.?max(0.,x):adjacent;
    vec3 rgb=texture2D(pano,vec2(u,y)).rgb;
    if(x<.04)rgb=mix(texture2D(pano,vec2(adjacent,y)).rgb,rgb,smoothstep(-.06,.04,x));
    vec3 zenith=mix(vec3(.176,.319,.475),vec3(.064,.146,.255),smoothstep(.34,1.45,elevation));
    rgb=mix(rgb,zenith,smoothstep(.36,.635,elevation));
    vec3 color=sRGBTransferEOTF(vec4(rgb,1.)).rgb;
    float haze=1.-smoothstep(-.14,.116,n.y);
    return mix(color,vec3(.89,.727,.536),.187*haze)*tint;
  }
`;

// The tree line is sampled from the same relief as the rocks. Far ridges
// borrow their tint from the sky. Haze conceals the transition on wide screens.
export function foothills(map, grass, atmosphere, tree, sky) {
  const columns = 420,
    rows = 80,
    geo = new T.PlaneGeometry(1, 1, columns, rows);
  const pts = geo.attributes.position,
    colors = [],
    mist = [];
  const earth = new T.Color([0x616840, 0x6c7f94, 0x994829][map]);
  const forest = new T.Color([0x45562e, 0x667d86, 0x934328][map]);
  const high = new T.Color([0x918265, 0xe5eff8, 0xd48552][map]);
  const cliff = new T.Color([0x645c4f, 0x57606c, 0x8b422b][map]);
  const foot = new T.Color([0x495422, 0x9baec2, 0x795233][map]);
  const c = new T.Color();
  for (let j = 0; j <= rows; j++) {
    const r = j < 57 ? 78 + j * 1.3 : 152 + 2 * (j - 57) + 0.56 * (j - 57) ** 2;
    for (let k = 0; k <= columns; k++) {
      const a = (k / columns) * Math.PI * 2;
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      let { y, h, plateau, talus, erode, pass } = sample(x, z, map);
      if (j === rows) y = -66;
      pts.setXYZ(j * (columns + 1) + k, x, y, z);
      c.copy(earth).lerp(forest, smoothstep(pass, -0.73, 0.46));
      const n = talus * 0.118 + erode * 0.13;
      const rock = smoothstep(h + n, 0.47, 0.86);
      c.lerp(cliff, rock * 0.81);
      const frosting =
        map === 1
          ? smoothstep(y + talus * 3 + pass * 2.3, 12, 25)
          : smoothstep(h + n, 0.53, 0.88) * 0.65;
      c.lerp(high, frosting);
      c.lerp(foot, 1 - smoothstep(r + erode * 6, 89, 108));
      c.multiplyScalar(0.817 + 0.145 * talus + 0.201 * erode - 0.26 * plateau);
      colors.push(c.r, c.g, c.b);
      mist.push(0.74 * smoothstep(r + erode * 7, 112, 218) + 0.26 * smoothstep(r, 217, 316));
    }
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("mist", new T.Float32BufferAttribute(mist, 1));
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, map: grass });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.pano = sky.pano;
    shader.uniforms.tint = sky.tint;
    shader.uniforms.horizon = { value: atmosphere.clone().multiplyScalar(0.433) };
    shader.vertexShader =
      "attribute float mist; varying vec3 skyRay; varying float vMist; varying float slope;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
       vMapUv=vec2(position.x+position.y*.42,position.z+position.y*.617)*.067;
       vMist=mist;
       skyRay=position-cameraPosition;
       slope=abs(normal.y);`,
      );
    shader.fragmentShader =
      horizonShader +
      "uniform vec3 horizon; varying vec3 skyRay; varying float vMist; varying float slope;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
        float fine=texture2D(map, vMapUv*3.34).g;
        float rough=texture2D(map, vMapUv*.672).g;
        float talus=texture2D(map, vMapUv*.16).r;
        diffuseColor.rgb*=clamp(.484+fine*1.3+rough*1.3+talus*1.37,.53,1.45);
        diffuseColor.rgb*=.764+.316*slope;
      `,
        )
        .replace(
          "#include <opaque_fragment>",
          "outgoingLight=mix(outgoingLight,horizon,vMist*.61);\n#include <opaque_fragment>",
        )
        .replace(
          "#include <fog_fragment>",
          `#include <fog_fragment>
          float f=smoothstep(.11,.823,vMist)*smoothstep(-.666,-.29,normalize(skyRay).y);
          if(f>.001) gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(beyond(skyRay),1.)).rgb,f);`,
        );
  };
  let seed = 6823;
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let j = 0; j < 2420; j++) {
    const a = rng() * Math.PI * 2,
      r = 81 + 49 * rng();
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    const { y, h, erode } = sample(x, z, map);
    if (y < 0.05 || y > 14 || h + 0.19 * erode > 0.76 || rng() < [0.11, 0.36, 0.74][map]) continue;
    tree(x, z, 0.94 + rng() * 1.94, y - 0.48);
  }
  const m = new T.Mesh(geo, mat);
  m.userData.unique = m.receiveShadow = true;
  return m;
}
