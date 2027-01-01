import * as T from '../wreckshift/vendor/three.module.min.js'

// One local top-down map, shared by walls, ground, cars and vegetation.
// R is roof altitude, G is ambient occlusion, B is lamp coverage and A is
// the projected building shadow. Max blending keeps overlapping footprints
// independent. Coordinates snap to texels when the 320 m window follows us.
export const extent=320
const half=extent/2
export function anchor(n){return Math.round(n/32)*32}
export function reach(sun){
 const scale=1/Math.max(.18,sun.y)
 return [-sun.x*scale,-sun.z*scale]
}
// Align the directional shadow camera in its own two image axes. A
// moving player no longer slides the sample grid over static street detail.
const across=new T.Vector3(),up=new T.Vector3()
export function shadowAnchor(target,x,z,sun,texel){
 across.set(sun.z,0,-sun.x).normalize()
 up.crossVectors(sun,across)
 target.set(x,0,z)
 const a=target.dot(across),b=target.dot(up)
 return target.addScaledVector(across,Math.round(a/texel)*texel-a)
              .addScaledVector(up,Math.round(b/texel)*texel-b)
}

export function nearby(structures,lights,crowns){
 const cells=new Map(),key=(i,j)=>i*10000+j
 let radius=half
 function put(x,z,r,item){
  radius=Math.max(radius,half+r)
  const k=key(Math.floor(x/96),Math.floor(z/96))
  let a=cells.get(k)
  if(!a)cells.set(k,a=[])
  a.push({x,z,r,item})
 }
 for(const runs of structures.values())for(const s of runs){
  if(s.canopy||s.fact.underground||s.points.length<3||s.top<1)continue
  let l=Infinity,r=-Infinity,b=-Infinity,t=Infinity
  for(const p of s.points){
   l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y)
  }
  put((l+r)*.5,(t+b)*.5,Math.max(r-l,b-t)*.5+Math.min(128,s.top*5.6),s)
 }
 for(const light of lights)put(light.x,light.z,light.radius,light)
 for(let i=0;i<crowns.length;i+=3)put(crowns[i],crowns[i+1],crowns[i+2],null)
 return (x,z,visit)=>{
  for(let i=Math.floor((x-radius)/96);i<=Math.floor((x+radius)/96);i++)
   for(let j=Math.floor((z-radius)/96);j<=Math.floor((z+radius)/96);j++){
    const a=cells.get(key(i,j))
    if(a)for(const o of a){
     if(Math.max(Math.abs(o.x-x),Math.abs(o.z-z))<=half+o.r&&!o.item?.barrier?.broken)visit(o)
    }
   }
 }
}

export function lightField(scene,low,sun){
 // 32 m must be a whole number of pixels in both targets.
 const size=low?400:640
 const target=new T.WebGLRenderTarget(size,size,{depthBuffer:false})
 const origin=new T.Vector2(),slope=new T.Vector2()
 const uniforms={districtMap:{value:target.texture},districtOrigin:{value:origin},
  districtSun:{value:sun},districtNight:{value:0},districtWet:{value:0}}
 const fixtures=[]
 const geo=new T.BufferGeometry()
 let capacity=32768,buffer,count=0
 function allocate(){
  const old=buffer
  buffer=new Float32Array(7*capacity)
  if(old){buffer.set(old);geo.dispose()}
  const interleaved=new T.InterleavedBuffer(buffer,7).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',new T.InterleavedBufferAttribute(interleaved,3,0))
  geo.setAttribute('ink',new T.InterleavedBufferAttribute(interleaved,4,3))
 }
 allocate()
 const mat=new T.ShaderMaterial({
  uniforms:{origin:{value:origin},slope:{value:slope}},
  vertexShader:`attribute vec4 ink;
   uniform vec2 origin,slope;
   varying vec4 vField;
   void main(){
    vec2 shift=slope*position.z;
    shift*=min(1.,128./max(.001,length(shift)));
    gl_Position=vec4((position.xy+shift-origin)/${half.toFixed(1)},0.,1.);
    vField=ink;
   }`,
  fragmentShader:`varying vec4 vField;
   void main(){gl_FragColor=vField;}`,
  transparent:true,blending:T.CustomBlending,blendEquation:T.MaxEquation,
  blendSrc:T.OneFactor,blendDst:T.OneFactor,
  side:T.DoubleSide,depthTest:false,depthWrite:false
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat),camera=new T.OrthographicCamera()
 mesh.frustumCulled=false
 const roofs=new WeakMap()
 function point(x,z,lift=0,r=0,g=0,b=0,a=0){
  if(count===capacity){capacity*=2;allocate()}
  const k=7*count++
  buffer[k]=x;buffer[k+1]=z;buffer[k+2]=lift
  buffer[k+3]=r;buffer[k+4]=g;buffer[k+5]=b;buffer[k+6]=a
 }
 function rim(a,b,dx,dz,ao){
  point(a.x,a.y,0,0,ao);point(b.x,b.y,0,0,ao);point(a.x+dx,a.y+dz)
  point(a.x+dx,a.y+dz);point(b.x,b.y,0,0,ao);point(b.x+dx,b.y+dz)
 }
 function block(s){
  const {points,top}=s
  if(!roofs.has(s))roofs.set(s,T.ShapeUtils.triangulateShape(points.slice(),[]).flat())
  for(const i of roofs.get(s))point(points[i].x,points[i].y,0,top/110,.74)
  const width=Math.min(5.1,.9+top*.17)
  for(let j=0,i=points.length-1;j<points.length;i=j++){
   const a=points[i],b=points[j],x=b.x-a.x,z=b.y-a.y
   const span=Math.sqrt(x*x+z*z)
   if(span<.06)continue
   rim(a,b,-z*width/span,x*width/span,.61)
   // Sweep the vertical faces to the ground along the sunlight vector.
   point(a.x,a.y,0,0,0,0,1);point(b.x,b.y,0,0,0,0,1);point(a.x,a.y,top,0,0,0,1)
   point(a.x,a.y,top,0,0,0,1);point(b.x,b.y,0,0,0,0,1);point(b.x,b.y,top,0,0,0,1)
  }
 }
 const ring=Array.from({length:13},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)])
 function stamp({x,z,r,item}){
  if(item?.points){block(item);return}
  const radius=item?r:Math.max(1.3,r*.85)
  for(let i=0;i<12;i++){
   point(x,z,0,0,item?0:.56,item?.power||0)
   point(x+ring[i][0]*radius,z+ring[i][1]*radius)
   point(x+ring[i+1][0]*radius,z+ring[i+1][1]*radius)
  }
 }
 const clear=new T.Color()
 let query,lastX=Infinity,lastZ=Infinity,revision=-1
 function update(renderer,city,p,wet){
  uniforms.districtNight.value=scene.userData.streetLight||0
  uniforms.districtWet.value=wet
  const [dx,dz]=reach(sun)
  const damage=city.damage?.revision||0
  if(Math.abs(p.x-lastX)<29&&Math.abs(p.z-lastZ)<29&&damage===revision&&
     Math.abs(slope.x-dx)+Math.abs(slope.y-dz)<.012)return
  revision=damage
  origin.set(lastX=anchor(p.x),lastZ=anchor(p.z))
  slope.set(dx,dz)
  query??=nearby(city.shells,fixtures,city.crowns||[])
  count=0
  query(lastX,lastZ,stamp)
  const data=geo.attributes.position.data
  data.clearUpdateRanges();data.addUpdateRange(0,count*7);data.needsUpdate=true
  geo.setDrawRange(0,count)
  const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
  const refresh=renderer.shadowMap.needsUpdate
  renderer.getClearColor(clear)
  try{
   renderer.setRenderTarget(target);renderer.setClearColor(0,0)
   renderer.render(mesh,camera)
  }finally{
   renderer.setClearColor(clear,alpha);renderer.setRenderTarget(prev)
   renderer.shadowMap.needsUpdate=refresh
  }
 }
 return {uniforms,fixtures,update}
}

export const fieldShader=`
 uniform sampler2D districtMap;
 uniform vec2 districtOrigin;
 uniform vec3 districtSun;
 uniform float districtNight,districtWet;
 vec4 neighbourhood(vec2 centre){
  vec2 q=(centre-districtOrigin)/${extent.toFixed(1)};
  float edge=max(abs(q.x),abs(q.y));
  return texture2D(districtMap,q+.5)*(1.-smoothstep(.42,.499,edge));
 }
 vec3 streetSky(vec3 ray){
  float up=smoothstep(-.11,.47,ray.y);
  vec3 day=mix(vec3(.50,.68,.85),vec3(.088,.34,.72),up);
  vec3 dusk=mix(vec3(.97,.37,.11),vec3(.19,.21,.43),up);
  vec3 tint=mix(day,dusk,smoothstep(.04,.48,districtNight));
  return mix(tint,vec3(.032,.066,.136),smoothstep(.49,.97,districtNight));
 }
 // Trace the low-frequency outline of opposite buildings, in world space.
 // The cached street probe still supplies fine detail below the roofline.
 float skyline(vec3 origin,vec3 dir){
  float hit=0.;
  float t=4.;
  for(int j=0;j<8;j++){
   vec3 q=origin+dir*t;
   float roof=neighbourhood(q.xz).r*110.;
   hit=max(hit,smoothstep(q.y-.8,q.y+1.,roof)*smoothstep(0.,2.,roof));
   t=t*1.48+1.;
  }
  return hit;
 }
`
