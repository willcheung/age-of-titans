import * as T from "three";

// The front of each overlapping plate gets its own grain and growth bands.
// UVs belong to the plate rather than world space so the pattern stays put
// on bent knees, wrists and raised shoulders. An ordered counter temporarily
// exposes the darker layer along a separate, forked crack on each plate.
export function keratin(mesh, patches, damage) {
  const g = mesh.geometry,
    mat = mesh.material;
  const uv = new Float32Array(g.attributes.position.count * 4);
  for (const { base, data } of patches) uv.set(data, base * 4);
  g.setAttribute("scaleUV", new T.BufferAttribute(uv, 4));
  mat.roughness = 0.63;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.fracture = damage;
    shader.vertexShader =
      `
    attribute vec4 scaleUV;
    varying vec4 shellDetail;
    ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
    #include <begin_vertex>
    shellDetail=scaleUV;
    `,
      );
    shader.fragmentShader =
      `
    uniform float fracture;
    varying vec4 shellDetail;
    float fleck(vec2 p) {
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float stain(vec2 x) {
      vec2 p=floor(x),u=fract(x);
      u=u*u*(3.-2.*u);
      return mix(mix(fleck(p),fleck(p+vec2(1.,0.)),u.x),
                   mix(fleck(p+vec2(0.,1.)),fleck(p+1.),u.x),u.y);
    }
    float splitLine(float gap,float pen) {
      return 1.-smoothstep(pen*.37,pen*1.03,abs(gap));
    }
    ` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    if(shellDetail.w>.0) {
      float offset=shellDetail.w;
      vec2 p=shellDetail.xy, local=p+vec2(offset,offset*.17);
      float edge=shellDetail.z;
      float width=max(fwidth(p.x),fwidth(p.y));
      float grain=stain(local*vec2(4.,6.))-.5;
      float stria=stain(local*vec2(6.,33.)+vec2(0.,6.*p.x*p.x))-.5;
      float sand=stain(local*113.)-.5;
      float rim=splitLine(edge+.025*grain-.884,.092);
      float grainLine=sin(49.*edge+grain*1.9+offset*.52+stria*1.2);
      float falloff=1.-smoothstep(.022,.106,width);
      float d=(1.-.45*smoothstep(.74,1.01,edge))*(1.+.34*grain+.193*rim);
      d+=falloff*(.219*stria+.22*sand+.087*grainLine);
      float incision=p.x+sin(offset)*.348*p.y + .223*grain+.096*stria-.317*cos(offset);
      float cut=splitLine(incision,pow(max(edge,0.),3.)*.066+.009+.116*fracture);
      float secondary=splitLine(p.y-p.x*.43-.23+.267*grain+.066*stria,.014+.089*fracture);
      cut=max(cut,secondary*smoothstep(-.28,.13,incision));
      cut*=min(1.,.923*smoothstep(.42,.868,edge)*falloff+fracture);
      diffuseColor.rgb*=max(.138,d);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.076,.018,.012),cut*.928);
      diffuseColor.rgb+=vec3(.74,.078,.021)*fracture*splitLine(incision,.042);
    }
    `,
      );
  };
  mat.customProgramCacheKey = () => "striated-plates";
}
