import * as T from '../wreckshift/vendor/three.module.min.js'

// One colour and depth buffer shared by the block, passage and three stations.
// Read only the visible side of a corner. Depth discontinuities beyond the
// sample radius (including the open windows) never cast a screen-space shadow.
const fragment=`
 varying vec2 v;
 uniform sampler2D rgb,distances;
 uniform vec2 projection,clipPlanes,pixel;
 uniform bool overlay;
 #ifdef DAYROOM
  uniform mat4 viewToLight;
  uniform highp sampler2DShadow windowMap;
  uniform vec2 softness;
  uniform float sunStrength;
  // The furniture, floor and rug use their own baked materials. Resolve
  // daylight after those surfaces meet, including the moving characters.
  vec3 dayroom(vec3 base,vec3 p){
   vec3 q=(viewToLight*vec4(p,1.)).xyz;
   vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(.000001));
   float facing=max(.0,dot(n,-normalize(vec3(viewToLight[0].z,viewToLight[1].z,viewToLight[2].z))));
   float edge=max(abs(q.x-.5),abs(q.y-.5));
   if(edge>.495||q.z<.0||q.z>1.||p.z< -17.)return base;
   q.z-=.0004+.00071*(1.-facing);
   vec2 r=softness;
   float sun=texture(windowMap,q)*.24;
   sun+=.19*texture(windowMap,q+vec3(r.x,.35*r.y,0.));
   sun+=.19*texture(windowMap,q-vec3(r.x,.35*r.y,0.));
   sun+=.19*texture(windowMap,q+vec3(-.35*r.x,r.y,0.));
   sun+=.19*texture(windowMap,q-vec3(-.35*r.x,r.y,0.));
   vec3 daylight=mix(base*vec3(.79,.845,.943),base,smoothstep(.22,.74,base.g));
   daylight+=(base*.984+.063)*vec3(1.,.817,.53)*sun*(.14+.86*facing);
   // Three staggered samples of the camera ray give a faint volume to
   // shafts crossing the room. Window frames and cabinets stop the rays.
   vec3 delta=(q-viewToLight[3].xyz)*.24;
   float air=texture(windowMap,q-delta)+texture(windowMap,q-2.*delta)+texture(windowMap,q-3.*delta);
   daylight+=vec3(.012,.009,.005)*air*min(1.,-p.z*.14);
   return mix(base,daylight,sunStrength*(1.-smoothstep(.456,.495,edge)));
  }
 #endif
 vec3 cameraPoint(vec2 at){
  float t=texture2D(distances,at).x;
  float z=clipPlanes.x*clipPlanes.y/mix(clipPlanes.y,clipPlanes.x,t);
  return vec3((at*2.-1.)*projection,-1.)*z;
 }
 float contact(vec3 p){
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec3 normal=normalize(cross(dx,dy));
  float radius=clamp(.24-p.z*.011,.27,.54);
  float unit=clamp(radius/(-p.z*projection.y*2.*pixel.y),2.,64.);
  vec2 dir=vec2(.967,.255);
  float result=0.;
  for(int i=0;i<12;i++){
   vec2 offset=dir*pixel*max(1.5,unit*(.065+.078*float(i)));
   vec3 gap=cameraPoint(v+offset)-p;
   float d=max(.00001,length(gap));
   float hemi=max(0.,dot(normal,gap)/d-.07);
   result+=hemi*(1.-smoothstep(.0,radius,d));
   dir=mat2(-.737,.675,-.675,-.737)*dir;
  }
  return 1.-min(.62,result*.153)*(1.-smoothstep(9.,25.,-p.z));
 }
 void main(){
  vec3 p=cameraPoint(v);
  vec4 c=texture2D(rgb,v);
  float shadow=contact(p);
  if(overlay&&c.a<.004)discard;
  vec3 albedo=c.rgb/max(c.a,.001);
  // A small edge-aware resolve on thin handrails and the metal ceiling grid.
  vec3 a=texture2D(rgb,v-vec2(pixel.x,0.)).rgb;
  vec3 b=texture2D(rgb,v+vec2(pixel.x,0.)).rgb;
  vec3 d=texture2D(rgb,v-vec2(0.,pixel.y)).rgb;
  vec3 e=texture2D(rgb,v+vec2(0.,pixel.y)).rgb;
  vec3 luma=vec3(.2126,.7152,.0722);
  float x=abs(dot(a-b,luma)),y=abs(dot(d-e,luma));
  float edge=smoothstep(.047,.3,max(x,y));
  albedo=mix(albedo,.5*(x>y?d+e:a+b),.36*edge*step(.99,c.a));
  float rim=dot(v-.5,v-.5);
  vec3 result=albedo*mix(vec3(shadow),vec3(1.),smoothstep(.68,.98,dot(albedo,luma)));
  result=mix(vec3(dot(result,luma)),result,.905);
  result=result*vec3(1.016,1.,.988)*(1.02-.36*rim)+vec3(.002,.003,.004);
  #ifdef DAYROOM
   result=dayroom(result,p);
  #endif
  gl_FragColor=vec4(result,c.a);
  #include <colorspace_fragment>
 }
`
const pool=new WeakMap()
export function roomLight(renderer){
 if(pool.has(renderer))return pool.get(renderer)
 const target=new T.WebGLRenderTarget(1,1,{
  colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
 })
 const color=new T.Color(),pixel=new T.Vector2(),projection=new T.Vector2(),clipPlanes=new T.Vector2()
 const uniforms={rgb:{value:target.texture},distances:{value:target.depthTexture},overlay:{value:false},
  pixel:{value:pixel},projection:{value:projection},clipPlanes:{value:clipPlanes}}
 const day={viewToLight:{value:new T.Matrix4()},windowMap:{value:null},
  softness:{value:new T.Vector2()},sunStrength:{value:0}}
 const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,transparent:true,
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:fragment
 }))
 const normal=screen.material
 const sunny=new T.ShaderMaterial({defines:{DAYROOM:1},uniforms:{...uniforms,...day},
  vertexShader:normal.vertexShader,fragmentShader:fragment,depthTest:false,depthWrite:false,transparent:true})
 screen.frustumCulled=false
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function draw(scene,camera,overlay=false,sun=null){
  const bg=scene.background,clear=renderer.autoClear,alpha=renderer.getClearAlpha()
  renderer.getClearColor(color)
  try{
   if(overlay)scene.background=null
   if(!draw.enabled){
    renderer.setRenderTarget(null)
    if(overlay){renderer.autoClear=false;renderer.clearDepth()}
    renderer.render(scene,camera)
    return
   }
   const {width:w,height:h}=renderer.domElement
   target.setSize(w,h)
   renderer.setRenderTarget(target)
   if(overlay)renderer.setClearColor(0,0)
   renderer.render(scene,camera)
   renderer.setRenderTarget(null)
   pixel.set(1/w,1/h)
   projection.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
   clipPlanes.set(camera.near,camera.far)
   uniforms.overlay.value=overlay
   screen.material=normal
   if(sun?.intensity>0&&sun.shadow.map?.depthTexture){
    day.viewToLight.value.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld)
    day.windowMap.value=sun.shadow.map.depthTexture
    day.softness.value.set(.00165,.00342)
    day.sunStrength.value=Math.min(1,sun.intensity/2.79)
    screen.material=sunny
   }
   renderer.autoClear=false
   renderer.render(screen,ortho)
  }finally{
   renderer.setRenderTarget(null)
   renderer.autoClear=clear
   if(overlay)renderer.setClearColor(color,alpha)
   scene.background=bg
  }
 }
 draw.enabled=true
 draw.release=()=>{if(target.width>1)target.setSize(1,1)}
 pool.set(renderer,draw)
 return draw
}
