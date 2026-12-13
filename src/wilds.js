import * as T from "three";
import { weatherTime, clearSight } from "./weather.js";
import { keyOf } from "./frontier.mjs";

let seed = 41154;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const season = { value: 0 };

// Under the pine cutouts, stepped rings of drooping green branches give an
// overhead view a continuous silhouette and a rounded crown against the sky.
export function branchCrown() {
  const geo = new T.BufferGeometry();
  const points = [],
    light = [];
  const dot = (a, r, y, c) => {
    points.push(Math.cos(a) * r, y, Math.sin(a) * r);
    light.push(c * 0.89, c, c * 0.73);
  };
  for (let j = 0; j < 8; j++) {
    const u = j / 8,
      length = (0.391 - u * 0.345) * (0.83 + 0.18 * rand()),
      b = 0.207 + 0.093 * j;
    for (let n = 0; n < 9; n++) {
      const angle = (Math.PI * 2 * n) / 9 + j;
      const r = length * (0.847 + rand() * 0.336);
      const shade = 0.34 + u * 0.51 + 0.26 * rand();
      const high = b + 0.195 - 0.084 * u;
      dot(angle, 0, high, shade * 0.76);
      dot(angle - 0.61, r * 0.621, b + 0.013, shade * 0.44);
      dot(angle + 0.13, r, b - rand() * 0.06, shade);
      dot(angle, 0, high, shade * 0.76);
      dot(angle + 0.13, r, b - rand() * 0.02, shade);
      dot(angle + 0.613, r * 0.693, b + 0.031, shade * 0.61);
    }
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(light, 3));
  geo.computeVertexNormals();
  const mat = (geo.userData.surface = new T.MeshLambertMaterial({
    color: 0x737d40,
    vertexColors: true,
    side: T.DoubleSide,
  }));
  mat.onBeforeCompile = (shader) => {
    clearSight(shader);
    shader.uniforms.season = season;
    shader.fragmentShader =
      "uniform float season;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    if(season==1.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.651,.74,.79),smoothstep(.24,.82,vColor.g));
    if(season==2.)diffuseColor.rgb*=vec3(1.39,.746,.561);`,
      );
  };
  return geo;
}

export function wilds(scene) {
  // Grass clusters use a shared set of tapered blades and one instanced draw.
  const meadow = new T.InstancedBufferGeometry(),
    verts = [];
  for (let j = 0; j < 12; j++) {
    const a = rand() * 6.283,
      r = rand() * 0.489;
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    const h = 0.12 + rand() * 0.311;
    const w = 0.016 + rand() * 0.037;
    const dx = w * Math.sin(a),
      dz = -w * Math.cos(a);
    verts.push(x + dx, 0, z + dz, x - dx, 0, z - dz, x + 0.11 * Math.cos(a), h, z + 0.117 * Math.sin(a));
  }
  const records = [],
    lookup = new Map();
  for (let i = 0; i < 3670; i++) {
    const x = 162 * rand() - 81,
      z = 145 * rand() - 81;
    if (Math.max(Math.abs(x), Math.abs(z)) < 29.26 || Math.min(Math.abs(x), Math.abs(z)) < 3.25)
      continue;
    const count = 1 + Math.floor(5 * rand());
    for (let n = 0; n < count; n++) {
      const u = x + (rand() - 0.5) * 3,
        v = z + (rand() - 0.5) * 3;
      const k = keyOf(u, v);
      if (!lookup.has(k)) lookup.set(k, []);
      lookup.get(k).push(records.length / 4);
      records.push(u, v, 0.47 + rand() * 0.762, rand());
    }
  }
  meadow.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  const data = new T.InstancedBufferAttribute(new Float32Array(records), 4);
  meadow.setAttribute("tuft", data);
  meadow.instanceCount = data.count;
  const grass = new T.Mesh(
    meadow,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { t: weatherTime, season },
      vertexShader: `
      attribute vec4 tuft;
      uniform float t;
      uniform float season;
      varying vec3 colorOut;
      void main(){
        vec3 origin=vec3(tuft.x,0.,tuft.y);
        vec3 p=position;
        float d=distance(cameraPosition,origin);
        float ca=cos(6.28*tuft.w),sa=sin(6.28*tuft.w);
        p.xz=mat2(ca,sa,-sa,ca)*p.xz;
        float breeze=.123*sin(2.*t+origin.x+origin.z*.6)+.054*cos(t*3.2+origin.z*1.6);
        p.x+=p.y*breeze;
        p*=tuft.z*(1.-smoothstep(61.,132.,d))*(season == 1. ? .61 : 1.);
        vec3 c=mix(vec3(.247,.277,.089),vec3(.611,.628,.217),tuft.w);
        if(season==1.)c=mix(vec3(.376,.422,.438),vec3(.843,.883,.879),tuft.w);
        if(season==2.)c=mix(vec3(.59,.326,.166),vec3(.87,.709,.355),tuft.w);
        colorOut=c*(.571+position.y*2.03);
        gl_Position=projectionMatrix*viewMatrix*vec4(origin+p,1.);
      }
    `,
      fragmentShader: `varying vec3 colorOut;void main(){gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(vec4(colorOut,1.)));}`,
    }),
  );
  grass.frustumCulled = false;
  scene.add(grass);

  // Snow, floating seeds and drifting ash. Particles fade near the camera and
  // in high views to preserve the contrast of unit and order markers.
  const air = new T.BufferGeometry(),
    seeds = [];
  for (let i = 0; i < 4700; i++) seeds.push(rand() * 162 - 81, rand() * 37, rand() * 162 - 81);
  air.setAttribute("position", new T.Float32BufferAttribute(seeds, 3));
  const motes = new T.Points(
    air,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: weatherTime, season },
      vertexShader: `
      uniform float t,season;
      varying vec4 rgba;
      void main(){
        vec3 p=position;
        float k=fract(8.*position.z);
        if(season==1.){
          p.y=mod(p.y-t*(1.04+1.23*k),37.);
          p.x=mod(81.+p.x+t*1.97+sin(p.y+t)*.61,162.)-81.;
          rgba=vec4(.928,.964,1.,.524);
        }else{
          p.y=mod(p.y+t*(.24+k*.2),37.)*.41;
          p.x=mod(81.+p.x+t*(.57+season)+sin(p.z+t)*.37,162.)-81.;
          rgba=vec4(1.,.926,.682,.4);
          if(season==2.)rgba=vec4(1.,.719,.411,.5);
        }
        vec4 v=modelViewMatrix*vec4(p,1.);
        rgba.a*=smoothstep(4.,13.,-v.z)*(1.-smoothstep(47.,105.,-v.z))*smoothstep(0.,2.,p.y);
        gl_PointSize=clamp((57.+48.*k)/max(1.,-v.z),.7,5.1);
        gl_Position=projectionMatrix*v;
      }
    `,
      fragmentShader: `varying vec4 rgba;void main(){
       float f=1.-smoothstep(.091,.469,length(gl_PointCoord-.5));
       gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(vec4(rgba.rgb,rgba.a*f)));
    }`,
    }),
  );
  motes.frustumCulled = false;
  scene.add(motes);
  let erased = new Set();
  return {
    biome(index) {
      season.value = index;
      air.setDrawRange(0, [780, 4700, 1790][index]);
    },
    clear(used) {
      let changed = false;
      for (const k of new Set([...erased, ...used])) {
        if (erased.has(k) === used.has(k)) continue;
        for (const j of lookup.get(k) || []) {
          data.setZ(j, used.has(k) ? 0 : records[j * 4 + 2]);
          changed = true;
        }
      }
      if (changed) data.needsUpdate = true;
      erased = used;
    },
    visible(value) {
      grass.visible = motes.visible = value;
    },
  };
}
