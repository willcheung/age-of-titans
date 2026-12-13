import * as T from "three";

// The breeze, water and drifting low cloud shadows all use simulation time.
export const weatherTime = { value: 0 };
export const sightDepth = { value: 0 };
// Leaves between the camera and the subject recede. Keep the forest behind
// the subject intact, and use the unmodified geometry for the sun shadows.
export function clearSight(shader) {
  shader.uniforms.sightDepth = sightDepth;
  shader.vertexShader =
    "uniform float sightDepth; varying float foliageCut;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
    foliageCut=0.;
    if(sightDepth>0. && projectionMatrix[2][3]<-.99){
       vec2 screen=gl_Position.xy/max(.01,gl_Position.w);
       float nearLens=1.-smoothstep(.26,.565,gl_Position.w/sightDepth);
       float between=1.-smoothstep(1.052,1.139,gl_Position.w/sightDepth);
       float center=1.-smoothstep(.383,.841,length(screen*vec2(1.,.793)));
       foliageCut=max(nearLens,between*center);
    }
 `,
    );
  shader.fragmentShader =
    "varying float foliageCut;\n" +
    shader.fragmentShader.replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>
   if(foliageCut>.0001 && foliageCut>=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
 `,
    );
}

export const pennant = new T.PlaneGeometry(1, 1, 26, 8);
const points = pennant.attributes.position,
  colors = [];
for (let i = 0; i < points.count; i++) {
  const u = points.getX(i) + 0.5,
    v = points.getY(i);
  points.setX(i, -0.5 + u * (1 - Math.pow(u, 4) * 0.176 * (1 - Math.abs(v) * 2)));
  const gold =
    (u > 0.155 && u < 0.218) || Math.abs(v) > 0.47 || Math.abs(u - 0.53) + Math.abs(v) * 0.53 < 0.127;
  colors.push(...new T.Color(gold ? 0xffcb69 : 0xa3242b).toArray());
}
pennant.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
const cloth = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.94 });
const wind = (shader, isLeaf) => {
  shader.uniforms.seasonTime = weatherTime;
  shader.vertexShader =
    "uniform float seasonTime;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
    #ifdef USE_INSTANCING
    vec2 phase=instanceMatrix[3].xz;
    float t=seasonTime;
    ` +
        (isLeaf
          ? `
      float crown=smoothstep(-.26,.6,position.y);
      float wind=sin(.33*phase.y+phase.x*.18+t*1.83)*.006+sin(t*3.+phase.y)*.003;
      transformed.x+=wind*crown;
    `
          : `
      float arc=position.x+.5;
      float flow=arc*7.8-t*4.17+dot(phase,vec2(.35,.434))+.34*position.y;
      transformed.z+=arc*(.122*sin(flow)+.026*cos(2.*flow-t*.64));
      transformed.y+=arc*(.073*sin(flow*.81)-.19);
      transformed.x-=arc*.087*(1.+cos(flow)*.452);
    `) +
        `
    #endif
  `,
    );
};
cloth.onBeforeCompile = (s) => wind(s, false);
pennant.userData.surface = cloth;
export function swayTrees(leafMat) {
  leafMat.onBeforeCompile = (s) => {
    wind(s, true);
    clearSight(s);
  };
}
export function livingMeadow(material, snow = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seasonTime = weatherTime;

    shader.vertexShader =
      "varying vec2 field;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfield=vec2(position.x,-position.y);",
      );
    shader.fragmentShader =
      "varying vec2 field;uniform float seasonTime;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
       #include <map_fragment>
       // Blend a rotated second pass to remove the obvious square repetitions in meadows.
       vec2 p=field;
       if(dot(p,p)>15376.)discard;
       vec2 a=abs(p);
       float r=max(a.x,a.y);
       vec3 patchColor=texture2D(map,mat2(.691,-.723,.723,.691)*p*.0284).rgb;
       vec3 detail=texture2D(map,p*.223).rgb;
       float mottled=clamp(.16+patchColor.g*.98,.17,.43);
       diffuseColor.rgb=mix(diffuseColor.rgb,patchColor*diffuse,mottled);
       diffuseColor.rgb*=.84+detail.g*1.63;
       // The inner cobblestones wear the grass back to soil where feet cross the verge.
       vec2 cell=abs(mod(p,6.)-3.);
       float speckle=detail.g*2.12+patchColor.g*.65;
       float street=(1.-smoothstep(24.,25.,r))*(1.-smoothstep(.626,1.18,min(cell.x,cell.y)+.25*speckle));
       float bootpath=(1.-smoothstep(2.01,3.6,min(a.x,a.y)+speckle))*(1.-smoothstep(30.,45.,r));
       float curtain=(1.-smoothstep(1.,3.8,abs(r-27.)+speckle));
       float wear=clamp(max(max(street,bootpath),curtain),0.,1.);
       ` +
          (snow
            ? `
       float crust=.572+diffuseColor.g*2.4;
       diffuseColor.rgb=mix(vec3(.674,.775,.872),vec3(.281,.319,.353),wear)*crust;
       `
            : `
       float patchiness=.52+.37*sin(.212*p.x+.16*p.y)*sin(.15*p.y-.341*p.x);
       vec3 ground=mix(vec3(.083,.059,.026),vec3(.331,.231,.138),speckle*.93);
       diffuseColor.rgb*=mix(vec3(.733,.888,.899),vec3(1.13,1.071,.942),patchiness);
       diffuseColor.rgb=mix(diffuseColor.rgb,ground,wear*.916);
       `) +
          `
       // Ambient occlusion under the parapet and along the stone lot boundaries.
       float hem=1.-smoothstep(1.05,4.71,abs(r-27.));
       diffuseColor.rgb*=1.-hem*.4-.23*street;
       float lightWave=sin(p.x*.18+p.y*.094-seasonTime*.138)
                       +.63*cos(p.y*.235+p.x*.038+seasonTime*.112)
                       +.48*sin(p.y*.411+p.x*.079+seasonTime*.163);
       diffuseColor.rgb*=.835+.198*smoothstep(-1.58,.496,lightWave);
     `,
      );
  };
  material.customProgramCacheKey = () => (snow ? "snow" : "meadow");
}

// The timber grain remains fixed to individual sliding pieces. Discrete
// plank coordinates give each knot a different height and flank.
export function oakBoards() {
  const geo = new T.BoxGeometry();
  const mat = (geo.userData.surface = new T.MeshStandardMaterial({ roughness: 0.884 }));
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `varying vec3 plankPosition;
` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
   #include <begin_vertex>
   vec4 board=instanceMatrix*vec4(position,1.);
   plankPosition=vec3(position.x,board.y,instanceMatrix[3].x);
   `,
      );
    shader.fragmentShader =
      `varying vec3 plankPosition;
   float knotHash(vec2 a){
      vec3 k=fract(vec3(a.xyx)*vec3(.1312,.1571,.1763));
      k+=dot(k,k.yzx+41.56);
      return fract((k.x+k.y)*k.z);
   }
   float oakNoise(vec2 p){
     vec2 i=floor(p);
     vec2 u=fract(p);u=u*u*(3.-2.*u);
     return mix(mix(knotHash(i),knotHash(i+vec2(1,0)),u.x),mix(knotHash(i+vec2(0,1)),knotHash(i+1.),u.x),u.y);
   }
` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
     #include <color_fragment>
     vec3 q=plankPosition;
     float phase=q.z*85.36;
     vec2 knot=vec2(q.x-.231*sin(phase),q.y-(.584+6.58*fract(phase)));
     float d=length(knot*vec2(1.,1.517));
     float x=q.x+.046*sin(q.y*3.3+phase) + .089*cos(q.y*.77+phase) + phase;
     x+=.19*exp(-d*d*12.52);
     float grain=oakNoise(vec2(x*12.,q.y*1.09))-.5;
     float worn=oakNoise(vec2(x*56.,q.y*2.77))-.5;
     float spots=oakNoise(q.xy*vec2(57.,106.)+phase)-.5;
     float ridge=.438*grain+.39*worn+.264*spots+.096*sin(x*103.+8.*grain);
     float fade=1.-smoothstep(.034,.233,fwidth(x));
     float edge=smoothstep(.384,.499,abs(q.x));
     float value=.981 + fade*ridge - .532*edge-.54*exp(-112.*d*d);
     vec3 golden=vec3(.149,.108,.069);
     float wear=(1.-smoothstep(-.09,1.19,q.y+.237*grain))*.68;
     diffuseColor.rgb=mix(diffuseColor.rgb,golden,wear)*max(.07,value);
   `,
      );
  };
  return geo;
}
