import * as T from "three";

// The two-color heraldry matches the small badge on the uniform. Drawing
// in cloth coordinates keeps the stitching attached while the cape folds.
function fabric() {
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, color: 0x21513b, roughness: 0.91 });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 wovenUV;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n wovenUV=uv;");
    shader.fragmentShader =
      "varying vec2 wovenUV;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 uv=wovenUV;
      vec2 p=(vec2(uv.x,1.-uv.y)-vec2(.5,.412))*vec2(3.78,5.87);
      float pixel=max(.0001,length(fwidth(p)));
      float edge=max(abs(p.x)-.794,max(-p.y-.997,p.y+.644*abs(p.x)-1.013));
      float inside=1.-smoothstep(-pixel,pixel,edge);
      vec3 jade=mix(vec3(.010,.028,.044),vec3(.551,.463,.274),smoothstep(-.141,-.066,edge));
      // Short staggered feathers, mirrored on the two fields of the shield.
      float x=abs(p.x);
      float a=p.y+.858*x;
      float slot=abs(fract((a+.128)*2.808)-.5);
      float plume=max(max(slot-.342,max(x-.631,.038-x)),max(-.302-a,a-1.036));
      vec3 color=p.x<0.?vec3(.804,.774,.593):vec3(.167,.382,.518);
      jade=mix(jade,color,1.-smoothstep(-pixel,pixel,plume));
      diffuseColor.rgb=mix(diffuseColor.rgb,jade,inside*(1.-smoothstep(.253,.798,pixel)));
      float hem=min(uv.y,min(uv.x,1.-uv.x));
      diffuseColor.rgb*=.641+.359*smoothstep(.007,.037,hem);
      float fineness=1.-smoothstep(.003,.021,length(fwidth(uv)));
      diffuseColor.rgb*=1.+.057*fineness*(sin(uv.x*492.)+sin(uv.y*628.));
    `,
      );
  };
  mat.customProgramCacheKey = () => "mantle";
  return mat;
}
export function mantle(g) {
  const across = 22,
    rows = 14;
  const cloth = new T.PlaneGeometry(1, 1, across, rows);
  const cloak = new T.Mesh(cloth, fabric());
  cloak.userData.unique = true;
  cloak.castShadow = cloak.receiveShadow = true;
  cloak.frustumCulled = false;
  g.add(cloak);
  const v = cloth.attributes.position;
  v.setUsage(T.DynamicDrawUsage);
  return (t, dive, air, phase, evade, recoil) => {
    // A shallow cowl covers the shoulders. The hem trails behind the hips
    // through banks and whips forward slightly on a blow.
    const bank = Math.sin(phase) * air,
      pressure = 0.13 * air + evade * 0.11;
    for (let j = 0; j < v.count; j++) {
      const u = (j % (across + 1)) / across - 0.5,
        a = Math.floor(j / (across + 1)) / rows;
      const f = a * a * (3 - 2 * a),
        peak = a * (1 - a) * 4;
      const wave = Math.sin(5.68 * a - 8.4 * t + u * 3 + phase * 0.41);
      const edge = 0.5 + u * bank;
      const length = a * (1.078 - 0.432 * u * u + 0.031 * Math.sin(21.8 * u));
      const fold = (0.027 + 0.027 * a) * Math.sin((28 - 5 * f) * u + a * 2.901 - 0.771 * peak);
      const cowl = 1 - T.MathUtils.smoothstep(a, 0, 0.32);
      v.setXYZ(
        j,
        u * (0.554 + 0.303 * peak + 0.472 * f) +
          bank * (0.161 * f + 0.05 * peak) +
          0.061 * air * f * Math.cos(6.8 * t - 4 * a),
        0.296 -
          length * (dive ? 0.846 : 1.008 - 0.381 * air) +
          fold * 0.476 +
          f * (wave * (0.033 + pressure) + bank * u * 0.228) -
          0.151 * recoil * peak,
        -0.188 -
          length * (dive ? 0.835 : 0.318 + 0.641 * air) -
          peak * 0.095 +
          fold +
          0.287 * u * u * cowl +
          f * (0.023 + 0.074 * air) * Math.cos(a * 5 - 8.91 * t) +
          0.24 * recoil * f * edge,
      );
    }
    v.needsUpdate = true;
    cloth.computeVertexNormals();
  };
}
