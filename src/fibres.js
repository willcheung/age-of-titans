import * as T from "three";

// Rings carry the angular coordinates of each lock and its distance down
// the shaft. A moving scalp, raised arm or swinging mane carries its grain.
export function fibres(mesh, locks) {
  const g = mesh.geometry,
    mat = mesh.material;
  const hair = new Float32Array(g.attributes.position.count * 4);
  for (const { base, n, tapered } of locks) {
    const seed = 1.74 + 1.47 * Math.cos(base * 23.158);
    if (tapered) hair.set([0, 0, 1, seed], (base + n * (n - 1)) * 4);
    for (let j = 0; j < (tapered ? n - 1 : n); j++)
      for (let k = 0; k < n; k++) {
        const index = (base + j * n + k) * 4;
        const theta = (k * 2 * Math.PI) / n;
        hair[index] = Math.cos(theta);
        hair[index + 1] = Math.sin(theta);
        hair[index + 2] = j / (n - 1);
        hair[index + 3] = seed;
      }
  }
  g.setAttribute("fibre", new T.BufferAttribute(hair, 4));
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
      attribute vec4 fibre;
      varying vec4 lockCoords;
    ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      lockCoords=fibre;
    `,
      );
    shader.fragmentShader =
      `
      varying vec4 lockCoords;
    ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      float density=length(fwidth(lockCoords.xy));
      float u=lockCoords.z;
      float phase=lockCoords.w;
      float angle=atan(lockCoords.y,lockCoords.x+.00001);
      float bend=angle+.077*sin(u*4.3+phase*2.)+.039*sin(u*12.+phase);
      float broad=cos(6.*bend+phase*19.);
      float fine=sin(19.*bend+1.13*broad+phase*37.);
      float fine2=sin(31.*bend+1.72*fine+phase*8.);
      float clarity=1.-smoothstep(.036,.25,density);
      float cuticle=1.-smoothstep(.11,.66,density);
      if(phase>0.) {
        float grain=1.+cuticle*.198*broad+clarity*(.322*fine+.161*fine2);
        diffuseColor.rgb*=max(.42,grain)*(.936+.18*u);
      }
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      // The anisotropic highlight follows the local shaft, independent of camera yaw.
      vec2 winding=vec2(lockCoords.x*dFdx(lockCoords.y)-lockCoords.y*dFdx(lockCoords.x),
                        lockCoords.x*dFdy(lockCoords.y)-lockCoords.y*dFdy(lockCoords.x));
      vec3 axis=dFdx(vViewPosition)*winding.y-dFdy(vViewPosition)*winding.x;
      if(phase>0.) {
        axis*=inversesqrt(max(dot(axis,axis),1.e-14));
        vec3 gaze=normalize(vViewPosition);
        vec3 key=normalize(vec3(-.372,.863,.424)+gaze);
        float gloss=dot(axis,key)+.127*sin(phase*4.+u*3.);
        float band=exp(-16.*gloss*gloss);
        float edge=pow(1.-clamp(dot(normal,gaze),0.,1.),3.);
        outgoingLight+=vec3(.078,.059,.047)*(band*(.27+.23*broad*cuticle)+edge*.298)
          * (1.+clarity*fine*.82);
      }
      #include <opaque_fragment>
    `,
        );
  };
  mat.customProgramCacheKey = () => "hair-grain";
}
