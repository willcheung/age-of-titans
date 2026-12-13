import * as T from "three";

// Screen-space contact shading for the city and the study stage. Resolve color and
// depth once, so the additional passes only draw triangles covering the screen.
const vertexShader = `
 varying vec2 st;
 void main(){
    st=position.xy*.5+.5;
    gl_Position=vec4(position.xy,0.,1.);
 }
`;
const depth = `
 varying vec2 st;
 uniform sampler2D zBuffer;
 uniform vec2 viewport;
 uniform vec2 focal;
 uniform vec2 limits;
 uniform float stage;
 float distanceAt(vec2 p){
   float d=texture2D(zBuffer,p).r;
   return limits.x*limits.y/(limits.y+(limits.x-limits.y)*d);
 }
 vec3 viewAt(vec2 uv){
   float z=distanceAt(uv);
   return vec3((uv-.5)*focal*z,-z);
 }
`;
const obscurance =
  depth +
  `
 void main(){
   vec2 pos=(floor(st*viewport)+.5)/viewport;
   vec3 v=viewAt(pos);
   float z=-v.z;
   if(z>limits.y*.99){gl_FragColor=vec4(1.);return;}
   vec2 stepSize=1./viewport;
   vec3 e=viewAt(pos+vec2(stepSize.x,0.))-v;
   vec3 w=v-viewAt(pos-vec2(stepSize.x,0.));
   vec3 n=viewAt(pos+vec2(0.,stepSize.y))-v;
   vec3 s=v-viewAt(pos-vec2(0.,stepSize.y));
   // Choose derivatives on this side of discontinuities. A wall edge should
   // not borrow the slope of a distant mountain or a passing scout.
   vec3 normal=cross(abs(e.z)<abs(w.z)?e:w,abs(n.z)<abs(s.z)?n:s);
   normal*=inversesqrt(max(dot(normal,normal),1e-26));
   float r=mix(clamp(z*.051,.25,3.17),clamp(z*.038,.13,.54),stage);
   float pixelSize=z*focal.y/viewport.y;
   float radius=min(52.,r/pixelSize);
   float b=max(.24*pixelSize,.0085*r);
   float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   vec2 u=vec2(cos(angle),sin(angle));
   mat2 spiral=mat2(-.737369,.67549,-.67549,-.737369);
   float sum=0.;
   for(int j=0;j<15;j++){
      float f=(float(j)+.64)/15.;
      vec2 offset=u*(1.+radius*f*f);
      vec3 d=viewAt(pos+floor(offset+.5)*stepSize)-v;
      float dist=length(d);
      float occ=max(0.,dot(normal,d)-b)/max(.0001,dist);
      sum+=occ*max(0.,1.-dist*dist/(r*r));
      u=spiral*u;
   }
   float a=clamp(1.-sum*(.224-.028*stage),.39,1.);
   gl_FragColor=vec4(a,a,a,1.);
 }`;
const grade =
  depth +
  `
 uniform sampler2D surface;
 uniform sampler2D contact;
 uniform vec2 contactSize;
 uniform float focusDepth;
 // A degenerate fragment in the HDR target must never spread into a
 // whole cluster of black pixels when we sample the defocused background.
 bool finiteColor(vec3 color){return !any(isnan(color))&&!any(isinf(color));}
 // A disk of confusion sampled on a Vogel spiral. Only out-of-focus
 // surfaces behind the subject may contribute. A passing cable or a
 // strand of hair must stay sharp against distant hills and the sky.
 vec3 farField(vec3 current, float depth){
    float coc=1.-focusDepth/depth;
    float aperture=smoothstep(.173,.852,coc);
    if(aperture<.018) return current;
    vec2 lensRadius=vec2(min(viewport.y*.00555,7.2))*aperture/viewport;
    float total=1.;
    vec3 sum=current;
    vec2 axis=vec2(.879,.4768);
    for(int j=0;j<18;j++){
       vec2 tap=st+axis*sqrt((float(j)+.47)/18.)*lensRadius;
       float tz=distanceAt(tap);
       vec3 l=texture2D(surface,tap).rgb;
       float weight=smoothstep(.124,.218,1.-focusDepth/tz);
       if(finiteColor(l)){sum+=l*weight;total+=weight;}
       axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
    }
    return sum/total;
 }
 void main(){
    vec4 c=texture2D(surface,st);
    if(!finiteColor(c.rgb)){
       c=texture2D(surface,st+vec2(2.,1.)/viewport);
       if(!finiteColor(c.rgb))c=vec4(.12,.14,.077,1.);
    }
    float z=distanceAt(st);
    vec2 center=floor(st*contactSize);
    float accum=.18;
    float total=.18;
    for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){
      vec2 p=(center+vec2(float(i),float(j))+.5)/contactSize;
      float dz=abs(distanceAt(p)-z);
      vec2 delta=(p-st)*contactSize;
      float weight=max(0.,1.-dot(delta,delta)*.302)/(1.+dz*142./z);
      accum+=weight*texture2D(contact,p).r;
      total+=weight;
    }
    if(focusDepth>0.)c.rgb=farField(c.rgb,z);
    vec3 light=c.rgb*(accum/total);
    // Roll highlights into a warm shoulder and keep shadow colors readable.
    light*=1.075;
    vec3 bright=max(light-.624,vec3(0.));
    light=light-bright+bright/(1.+bright*1.78);
    float luma=dot(light,vec3(.213,.715,.072));
    vec2 off=st-.5;
    light=mix(light,vec3(luma),.045);
    light*=1.-.42*dot(off,off)*(1.-stage);
    float mist=(1.-stage)*smoothstep(41.,155.,z);
    vec3 shade=vec3(.85,.944,1.16);
    light*=mix(shade,vec3(1.025,1.,.98),smoothstep(.017,.24,luma)+.16*mist);
    gl_FragColor=vec4(max(light,vec3(0.)),c.a);
    #include <colorspace_fragment>
 }`;
const passes = new WeakMap();
function make(r) {
  const floats = r.extensions.has("EXT_color_buffer_float");
  const size = new T.Vector2(),
    reduced = new T.Vector2(),
    focal = new T.Vector2(),
    limits = new T.Vector2();
  const surface = new T.WebGLRenderTarget(1, 1, {
    type: floats ? T.HalfFloatType : T.UnsignedByteType,
    colorSpace: floats ? T.LinearSRGBColorSpace : T.SRGBColorSpace,
    samples: Math.min(4, r.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const ao = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    format: T.RedFormat,
  });
  const uniforms = {
    surface: { value: surface.texture },
    contact: { value: ao.texture },
    stage: { value: 0 },
    zBuffer: { value: surface.depthTexture },
    viewport: { value: size },
    contactSize: { value: reduced },
    focusDepth: { value: 0 },
    focal: { value: focal },
    limits: { value: limits },
  };
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const flat = new T.OrthographicCamera();
  const pass = (fragmentShader) => {
    const m = new T.ShaderMaterial({
      fragmentShader,
      vertexShader,
      depthWrite: false,
      depthTest: false,
      uniforms,
    });
    const obj = new T.Mesh(geometry, m);
    obj.frustumCulled = false;
    return obj;
  };
  const estimate = pass(obscurance),
    combine = pass(grade);
  return {
    render(scene, camera, stage, focus) {
      r.getDrawingBufferSize(size);
      const ratio = Math.min(0.64, 1120 / Math.max(size.x, size.y));
      reduced.copy(size).multiplyScalar(ratio).ceil();
      surface.setSize(size.x, size.y);
      ao.setSize(reduced.x, reduced.y);
      limits.set(camera.near, camera.far);
      const p = camera.projectionMatrix.elements;
      focal.set(2 / p[0], 2 / p[5]);
      uniforms.stage.value = stage ? 1 : 0;
      uniforms.focusDepth.value = focus;
      r.setRenderTarget(surface);
      r.render(scene, camera);
      r.setRenderTarget(ao);
      r.render(estimate, flat);
      r.setRenderTarget(null);
      r.render(combine, flat);
    },
    dispose() {
      surface.dispose();
      ao.dispose();
      geometry.dispose();
      estimate.material.dispose();
      combine.material.dispose();
    },
  };
}
export function renderWorld(r, scene, camera, enabled = true, stage = false, focus = 0) {
  if (!enabled || r.domElement.width * r.domElement.height > 8500000) {
    if (passes.has(r)) {
      passes.get(r).dispose();
      passes.delete(r);
    }
    return r.render(scene, camera);
  }
  if (!passes.has(r)) passes.set(r, make(r));
  passes.get(r).render(scene, camera, stage, focus);
}
