import * as T from "three";

// Atlas-space landmarks. The lip line follows the existing painted face.
// Set out independent rings on either side so the lower half can articulate
// without smearing a face texture down over an open mouth.
const lips = [252, 266.24, 273.31, 257.87, 0, 282.81, 239.12, 0];
export function jawRings(sections, i) {
  const cut = lips[i];
  if (!cut) return;
  for (const y of [cut - 8.4, cut - 3.8, cut - 0.48, cut + 0.48, cut + 4, cut + 9]) {
    const n = sections.findIndex((r) => r[0] > y),
      a = sections[n - 1],
      b = sections[n];
    const f = (y - a[0]) / (b[0] - a[0]);
    if (Math.min(b[0] - y, y - a[0]) < 0.26) continue;
    sections.splice(n, 0, [y, ...[1, 2, 3, 4].map((k) => (a[k] || 0) * (1 - f) + (b[k] || 0) * f)]);
  }
}

export function expression(face, i) {
  const cut = lips[i];
  if (!cut) return;
  const width = [0.191, 0.239, 0.163, 0.193, 0, 0.221, 0.213, 0][i];
  const depth = [0.148, 0.236, 0.243, 0.173, 0, 0.188, 0.213, 0][i];
  const grin = i === 0 || i === 1;
  const g = face.geometry,
    p = g.attributes.position,
    jaw = p.clone(),
    coords = [];
  for (let v = 0; v < p.count; v++) {
    const x = p.getX(v),
      y = p.getY(v),
      z = p.getZ(v);
    const span = Math.abs(x) / width;
    const dy = 250 - y / 0.0045 - cut;
    const under = T.MathUtils.smoothstep(dy, -0.47, 0.47);
    const lower = T.MathUtils.smootherstep(dy, 1, 41);
    const curve = (i === 1 ? -9.1 : i === 6 ? 9.73 : i === 3 ? 5.62 : 1.12) * Math.min(1.25, span) ** 2;
    const f = T.MathUtils.smoothstep(z, 0.007, 0.346);
    const bend = f * curve * (1 - T.MathUtils.smootherstep(Math.abs(dy), 2, 26));
    const middle = T.MathUtils.smootherstep(span, 0.256, 1.183);
    const extent = f * (1 - middle * (1 - 0.83 * lower));
    const tooth = dy + 0.48;
    coords.push(x / width, tooth / 0.96, f);
    // Translate both the line and its UV along the same arc.
    p.setY(v, y - 0.0045 * bend);
    const uv = g.attributes.uv;
    uv.setY(v, uv.getY(v) - bend / (i ? 700 : 1254));
    const skull = f * (1 - T.MathUtils.smootherstep(span, 1.11, 1.76));
    const draw = under * extent;
    const raised =
      (0.031 - 0.022 * middle) * (1 - under) * extent * (1 - T.MathUtils.smoothstep(-dy, 1, 26));
    // The jaw recedes slightly, with cheek tissue folding around the hinge.
    const tension = 0.027 * skull * Math.exp(-((dy - 8) ** 2) / 571) * middle;
    jaw.setXYZ(
      v,
      x * (1 - 0.103 * draw),
      p.getY(v) - depth * draw + raised,
      z - (0.059 + 0.063 * lower) * draw - tension + 0.024 * raised,
    );
  }
  g.setAttribute("lipZone", new T.Float32BufferAttribute(coords, 3));
  g.computeVertexNormals();
  const end = new T.BufferGeometry();
  end.setIndex(g.index);
  end.setAttribute("position", jaw);
  end.computeVertexNormals();
  g.morphAttributes.position = [jaw];
  g.morphAttributes.normal = [end.attributes.normal];
  face.updateMorphTargets();
  const aperture = { value: 0 };
  face.parent.userData.voice = (strength) => {
    aperture.value = face.morphTargetInfluences[0] = T.MathUtils.clamp(strength, 0, 1);
  };
  const mat = face.material,
    compile = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, r) => {
    compile(shader, r);
    shader.uniforms.openJaw = aperture;
    shader.vertexShader =
      "attribute vec3 lipZone;varying vec3 lips;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nlips=lipZone;");
    shader.fragmentShader =
      "varying vec3 lips; uniform float openJaw;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float sideM=abs(lips.x);
      float mouth=lips.y;
      float filterM=clamp(fwidth(mouth)*.553,.018,.22);
      float cavity=smoothstep(-filterM,filterM,mouth)*(1.-smoothstep(1.-filterM,1.+filterM,mouth));
      cavity*=smoothstep(.02,.138,openJaw)*(1.-smoothstep(.795,1.07,sideM))*lips.z;
      float shadeM=1.-.65*clamp(sideM*sideM,0.,1.);
      vec3 interior=vec3(.022,.004,.005)*shadeM;
      float tongue=1.-smoothstep(.52,1.13,length(vec2(lips.x*1.65,(mouth-.959)*2.98)));
      interior+=tongue*vec3(.146,.028,.026)*(.86+.14*abs(sin(lips.x*9.)));
      ${
        grin
          ? ""
          : `
        // A scalloped enamel margin sits just inside each lip.
        float enamelU=fract(lips.x*5.11+.012);
        float toothM=1.-smoothstep(.362,.519,abs(enamelU-.5));
        float edgeM=1.-smoothstep(.156,.212,mouth-.056*toothM);
        edgeM+=smoothstep(.851,.916,mouth+.037*toothM);
        vec3 enamelC=vec3(.604,.512,.36)*(.321+.61*toothM)*shadeM;
        interior=mix(interior,enamelC,clamp(edgeM,0.,1.)*(.6+.37*openJaw));
      `
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,interior,cavity);
      `,
      );
  };
  mat.customProgramCacheKey = () => key + "-jaw";
}
