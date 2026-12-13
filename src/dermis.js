import * as T from "three";

// Material detail follows the rest position through skinning. Use the same
// small, mipmapped volume for every character. Pore size is independent of
// however much space a particular body part has on the reference sheet.
let grain;
function volume() {
  if (grain) return grain;
  let seed = 2186023;
  const edge = 64,
    bytes = new Uint8Array(edge ** 3);
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  grain = new T.Data3DTexture(bytes, edge, edge, edge);
  grain.format = T.RedFormat;
  grain.type = T.UnsignedByteType;
  grain.wrapS = grain.wrapT = grain.wrapR = T.RepeatWrapping;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  return grain;
}
const surfaceGLSL = `
uniform highp sampler3D speckle;
varying vec3 tissuePosition;
float nodules(vec3 p) {
  return texture(speckle,p).r-.5;
}
// This is a surface-gradient bump in view space. It stays continuous over
// seams between texture islands and needs no tangent basis on animated joints.
vec3 skinGradient(vec3 v,vec3 n,float h){
  vec3 dx=dFdx(v),dy=dFdy(v);
  vec3 sx=cross(dy,n),sy=cross(n,dx);
  float area=dot(dx,sx);
  vec3 tilt=dFdx(h)*sx+dFdy(h)*sy;
  return normalize(n-tilt*sign(area)/max(abs(area),1.e-9));
}`;

// Modest wrap light on thin edges, tiny changes of roughness, separate
// longitudinal fibres and irregular pores. Avoid screen-space sparkle by
// fading the normal term once a fibre becomes smaller than a pixel.
export function dermis(mat, i, region = "limb") {
  if (mat.userData.dermis) return mat;
  const enamel = i === 7,
    steel = i === 3,
    exposed = i === 0 || i === 2 || steel;
  const face = region === "head",
    rock = region === "shell",
    sole = region === "foot";
  const ribs = region === "torso";
  const shade = mat.onBeforeCompile,
    key = mat.customProgramCacheKey();
  const transmittance = new T.Color(rock ? 0xfbd9b0 : enamel ? 0xd5ebff : exposed ? 0xff613e : 0xffa272);
  const parameters = new T.Vector4(
    exposed && !rock ? 1.24 : enamel ? 0.78 : 0.39,
    face ? 0.63 : rock ? 1.43 : sole ? 0.91 : 1,
    rock ? 0.29 : enamel ? 0.35 : face ? 0.91 : exposed ? 1.16 : 0.81,
    ribs ? 1 : 0,
  );
  mat.roughness = rock ? 0.69 : enamel ? 0.51 : face ? 0.464 : exposed ? 0.568 : 0.604;
  mat.onBeforeCompile = (shader, renderer) => {
    shade.call(mat, shader, renderer);
    shader.uniforms.speckle = { value: volume() };
    shader.uniforms.glowTint = { value: transmittance };
    shader.uniforms.skinData = { value: parameters };
    shader.vertexShader =
      "varying vec3 tissuePosition;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      tissuePosition=position;
    `,
      );
    shader.fragmentShader =
      surfaceGLSL +
      "\nuniform vec3 glowTint;uniform vec4 skinData;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
        #include <color_fragment>
        ${
          i === 5 && !face && !sole
            ? `
          // The supply runner has paler, less striated skin than the fighters.
          float blush=dot(diffuseColor.rgb,vec3(.46,.36,.18));
          vec3 natural=vec3(.548,.317,.205)*(.529+.913*blush);
          diffuseColor.rgb=mix(diffuseColor.rgb,natural,.514);
        `
            : ""
        }
        ${
          region === "forearm" && [4, 5].includes(i)
            ? `
          vec3 wristTint=${i === 4 ? "vec3(.278,.125,.068)" : "vec3(.436,.212,.13)"};
          diffuseColor.rgb=mix(diffuseColor.rgb,wristTint,.963*smoothstep(2.741,3.242,-tissuePosition.y));
        `
            : ""
        }
        vec3 skinP=tissuePosition/skinData.y;
        float vein0=nodules(skinP*.112);
        float vein1=nodules(skinP*.0374+vec3(.303,.98,.19));
        float pore=nodules(skinP*1.734);
        float subpore=nodules(skinP*3.23+vec3(.11,.564,.726));
        vec3 fibP=skinP;
        float pectoral=smoothstep(2.06,2.85,skinP.y)*skinData.w;
        fibP.y+=.11*sin(fibP.x*3.)-.182*abs(fibP.x);
        fibP=mix(fibP,fibP.yxz,pectoral);
        float thread=nodules(fibP*vec3(.923,.075,.811)+vec3(vein0*.014,0.,0.));
        float thread2=nodules(fibP*vec3(1.96,.148,1.38)+vec3(.08,.01,.28));
        float strandDetail=(.354*thread+.196*thread2)*skinData.x;
        float fold=nodules(skinP*.297);
        float visibility=1.-smoothstep(.029,.164,length(fwidth(skinP)));
        float bumpWeight=1.-smoothstep(.016,.072,length(fwidth(skinP)));
        float traces=clamp(.988+.164*vein1+.155*vein0+.099*fold+strandDetail+.165*pore+.078*subpore,.566,1.548);
        float ridges=visibility*(pore*.0015+subpore*.00081+fold*.0035+strandDetail*.0064);
        vec3 blushing=vec3(.063,-.026,-.021)*skinData.z;
        diffuseColor.rgb*=vec3(traces)+blushing*(vein1+vein0);
        ${
          i === 2 && (region === "leg" || region === "torso")
            ? `
          // The pale connective membrane sweeps over the hip and stops in
          // short scallops on the front of the thigh. Follow the skinned limb.
          vec3 hz=tissuePosition;
          float hx=${region === "leg" ? "hz.x*" + (mat.userData.side === 1 ? "1." : "-1.") : "abs(hz.x)*.633-.578"};
          float belt=hz.y+.253-.63*hx+.119*sin(hx*7.+1.734*hz.z)+.164*hz.z+.014*vein0;
          float wrap=smoothstep(-.075,.104,belt)*smoothstep(-.622,-.16,hx)*smoothstep(-.55,.382,hz.z);
          float ridge=1.-smoothstep(.006,.059,abs(belt-.069));
          float streak=1.-smoothstep(.007,.033,abs(belt-.169+.039*cos(8.*hx)));
          wrap*=${region === "leg" ? "1." : "1.-smoothstep(.132,.327,hz.y-.361*hx)"};
          vec3 pale=vec3(.369,.164,.126)*traces*(.844+.168*cos(2.57*hx));
          diffuseColor.rgb=mix(diffuseColor.rgb,pale*(1.-.25*ridge-.285*streak),.706*wrap);
        `
            : ""
        }
      `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.182*vein0+.096*pore+.13*fold,.29,.95);
      `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,skinGradient(-vViewPosition,normal,ridges),bumpWeight*.751));
      `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
        vec3 gazeSkin=normalize(vViewPosition);
        float edgeSkin=1.-clamp(dot(normal,gazeSkin),.0,1.);
        vec3 scatterLight=vec3(0.);
        #if NUM_DIR_LIGHTS>0
          for(int k=0;k<NUM_DIR_LIGHTS;k++){
            vec3 raySkin=directionalLights[k].direction;
            float behind=pow(clamp(dot(gazeSkin,-raySkin),.0,1.),2.);
            float rim=pow(max(0.,.31+.69*dot(normal,raySkin)),2.);
            scatterLight+=directionalLights[k].color*(.25*rim+.12*behind+.027);
          }
        #endif
        outgoingLight+=glowTint*skinData.z*scatterLight*pow(edgeSkin,2.78)*(.079+.451*diffuseColor.rgb);
        #include <opaque_fragment>
      `,
        );
  };
  mat.customProgramCacheKey = () =>
    key + "-collagen-r3" + (i === 2 || i === 4 || i === 5 ? region + (mat.userData.side || "") : "");
  mat.userData.dermis = true;
  mat.needsUpdate = true;
  return mat;
}
