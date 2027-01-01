import * as T from '../wreckshift/vendor/three.module.min.js'
import {batch,texture} from './indoor-kit.js?v=motors21'

// Raw colour samples, normalised in the shader. Share the upload (and the
// neutral fallback while it loads) across the train, halls and all new lives.
const files={stone:'marble_01',paint:'white_plaster_02',chips:'terrazzo_tiles',
 wood:'oak_veneer_01',floor:'herringbone_parquet',cloth:'poly_wool_herringbone'}
const maps=new Map()
export let materialRevision=0
export function swatch(key){
 if(maps.has(key))return maps.get(key)
 const initial=new T.DataTexture(new Uint8Array([155,155,155,255]),1,1)
 initial.needsUpdate=true
 const uniform={value:initial}
 maps.set(key,uniform)
 new T.TextureLoader().load(new URL('./textures/'+files[key]+'.webp',import.meta.url).href,map=>{
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  uniform.value=map
  materialRevision++
  initial.dispose()
 },undefined,()=>{}) // The neutral material remains usable offline.
 return uniform
}

// Soft edges on moulded seats, machine casings and upholstered furniture.
// Keep the original bounds, normals tangent to each bevel, and one batch.
export function rounded(radius=.14){
 const geo=new T.BoxGeometry(1,1,1,5,5,5)
 const pos=geo.attributes.position,n=geo.attributes.normal
 const p=new T.Vector3(),v=new T.Vector3(),limit=.5-radius
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i)
  for(const k of ['x','y','z'])p[k]=Math.sign(p[k])*(limit+radius*(Math.abs(p[k])-.1)/.4)
  v.copy(p).clampScalar(-limit,limit)
  p.sub(v).normalize()
  n.setXYZ(i,p.x,p.y,p.z)
  v.addScaledVector(p,radius)
  pos.setXYZ(i,v.x,v.y,v.z)
 }
 return geo
}

const vary=`varying vec3 fPoint,fNormal,fEye;
varying vec2 fUV;
`
const vertex=`
 vec4 localVertex=vec4(position,1.);
 vec3 n=normal;
 #ifdef USE_INSTANCING
  localVertex=instanceMatrix*localVertex;
  mat3 m=mat3(instanceMatrix);
  n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
 #endif
 fPoint=localVertex.xyz;
 fNormal=n;
 vec3 viewDelta=cameraPosition-(modelMatrix*localVertex).xyz;
 fEye=viewDelta*mat3(modelMatrix);
 vec3 a=abs(n);
 fUV=a.y>.65?fPoint.xz:vec2(a.x>a.z?fPoint.z:fPoint.x,fPoint.y);

`
// Fade grout thinner than a pixel instead of cutting hundreds of subpixel gaps.
const joints=`
 float joint(vec2 tile){
  vec2 aa=max(fwidth(tile),vec2(.0001));
  vec2 edge=abs(fract(tile+.5)-.5);
  vec2 line=1.-smoothstep(vec2(.003),vec2(.004)+aa,edge);
  line*=1.-smoothstep(vec2(.012),vec2(.13),aa);
  return max(line.x,line.y);
 }
`
const surface=`
 vec3 n=normalize(fNormal);
 vec3 eye=normalize(fEye);
 float edge=1.-abs(dot(n,eye));
 vec3 reflection=reflect(-eye,n);
 float y=fPoint.y;
 float lit=.56+.27*n.y+.09*n.x-.08*n.z;
 float nearBase=1.-smoothstep(.0,.42,abs(y));
 float spec=0.;
 vec3 bounce=vec3(0.);
 #ifdef HOME
  float story=mod(y+.02,3.36);
  bool upstairs=y>10.04&&fPoint.z>9.6;
  float toGlass=upstairs?max(21.-fPoint.z,0.):abs(fPoint.z);
  float daylight=exp(-toGlass*.35);
  float h=upstairs?y-10.08:story;
  nearBase=1.-smoothstep(.0,.42,h);
  float reveal=1.-smoothstep(2.83,3.25,h);
  vec3 warm=vec3(1.13,1.02,.92);
  float bulb=upstairs?length(fPoint.xz-vec2(-2.2,15.)):length(fPoint.xz-vec2(0.,2.));
  float pool=1./(1.+bulb*bulb*.19);
  outgoingLight*=mix(warm,vec3(.98,1.09,1.20),daylight)*(.65+.38*pool+.85*daylight);
  lit+=.18*max(0.,upstairs?n.z:-n.z);
  lit*=.77+.23*reveal;
 #else
  lit+=.12;
 #endif
 #if defined(PAINT)
  float chip=texture2D(pattern,fUV*.47).r;
  outgoingLight*=clamp(1.+(chip-.68)*1.44,.45,1.29);
  outgoingLight*=1.-nearBase*(.22+.24*(1.-chip));
 #elif defined(STONE)
  float stone=texture2D(pattern,fUV*vec2(.45,.53)).g;
  outgoingLight*=clamp(1.+(stone-.61)*1.95,.36,1.39);
  spec=.035+.071*edge*edge;
 #elif defined(CHIPS)
  float chips=texture2D(pattern,fUV*.55).g;
  outgoingLight*=clamp(1.+(chips-.38)*2.65,.28,1.77);
  #ifdef HOME
   if(n.y>.9&&fPoint.z<9.6)outgoingLight*=1.-.48*joint(fUV/.6);
  #endif
  spec=.033*edge;
 #elif defined(WOOD)
  vec2 grain=abs(n.y)>.65?fUV.yx:fUV;
  vec3 w=texture2D(pattern,grain*.54).rgb;
  outgoingLight*=clamp(1.+(w-vec3(.68,.53,.38))*2.45,.32,1.72);
  spec=.018+.07*edge*edge;
 #elif defined(CLOTH)
  float yarn=texture2D(pattern,fUV*1.35).r;
  outgoingLight*=clamp(1.+(yarn-.44)*3.,.38,1.68);
  bounce=vec3(.042,.038,.033)*edge*edge;
 #elif defined(STEEL)
  float brush=texture2D(pattern,fUV*vec2(.3,2.)).r;
  vec3 r=reflection;
  float stripe=.5+.5*sin(r.x*9.+r.z*5.+r.y*8.+fUV.x*.33);
  float ceiling=smoothstep(.22,.62,r.y);
  float highlight=pow(stripe,14.);
  lit*=.49+.45*stripe+.34*ceiling+(brush-.67)*.71;
  spec=.062+.39*highlight+.31*edge*edge;
  bounce=vec3(.028,.033,.044)*ceiling;
 #elif defined(GRID)
  vec2 p=fUV/.75;
  vec2 line=abs(fract(p)-.5);
  vec2 a=fwidth(p);
  vec2 ribs=smoothstep(vec2(.478)-a,.5+a,line);
  vec2 net=abs(fract(p*12.)-.5);
  vec2 wire=smoothstep(vec2(.39)-a*7.,.5+a*7.,net);
  float mesh=mix(max(wire.x,wire.y),.37,smoothstep(.017,.07,max(a.x,a.y)));
  lit=.31+mesh*.96+max(ribs.x,ribs.y)*.87;
 #elif defined(ENAMEL)
  float glint=pow(max(0.,reflection.y),10.);
  spec=.036+.12*glint+.06*edge;
  lit=(lit+.10)*(.72+.28*smoothstep(.15,2.38,y));
 #endif
 float strip=pow(max(0.,reflection.y),4.);
 outgoingLight=outgoingLight*lit*(1.-.26*nearBase*(1.-abs(n.y)))+
   bounce+vec3(.94,.97,1.)*spec*(.39+strip);
`

export function finish(kind,home=false){
 const mat=new T.MeshBasicMaterial()
 mat.defines={[kind.toUpperCase()]:1}
 if(home)mat.defines.HOME=1
 const sample=kind==='steel'?'paint':kind
 const pattern=files[sample]?swatch(sample):null
 mat.onBeforeCompile=shader=>{
  if(pattern)shader.uniforms.pattern=pattern
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',vertex+'\n#include <begin_vertex>')
  shader.fragmentShader=vary+joints+'uniform sampler2D pattern;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',surface+'\n#include <opaque_fragment>')
 }
 return mat
}

// Allocate a finish and geometry only if there are instances in this room.
export function decorate(kit,home=false){
 const draws=[],end=kit.end
 for(const kind of ['paint','chips','wood','cloth','steel','stone','grid','enamel']){
  let draw
  kit[kind]=(...args)=>{
   if(!draw){
    draw=batch(kit.scene,finish(kind,home),kind==='cloth'?rounded():undefined)
    draws.push(draw)
   }
   draw(...args)
  }
 }
 kit.end=()=>{end();for(const d of draws)d.end()}
 return kit
}


// One soft shadow mask per room, in metres. A reflected ray intersects
// the luminous ceiling rectangles, so highlights move with the viewer.
export function paving(scene,x,y,z,w,d,kind,fixtures=[],roof=3.86){
 const home=kind==='flat',platform=kind==='platform'
 const mask=texture(512,Math.min(2048,Math.round(512*d/w)),(c,W,H)=>{
  c.fillStyle='#fff';c.fillRect(0,0,W,H)
  c.scale(W/w,H/d);c.translate(w/2-x,d/2-z)
  for(const item of fixtures){
   const u=item.w/2,v=item.d/2
   for(const [blur,alpha,offset] of [[.72,.47,.13],[.15,.66,0]]){
    c.fillStyle=item.kind==='bench'?'#777':'#353535'
    c.shadowBlur=blur*W/w
    c.shadowColor='rgba(0,0,0,'+alpha+')'
    c.shadowOffsetX=offset*W/w;c.shadowOffsetY=-offset*H/d
    c.fillRect(item.x-u,item.z-v,item.w,item.d)
   }
  }
 })
 mask.colorSpace=T.NoColorSpace
 const mat=new T.MeshBasicMaterial({map:mask})
 mat.defines={[kind.toUpperCase()]:1}
 const pattern=swatch(home?'floor':'chips')
 mat.onBeforeCompile=shader=>{
  shader.uniforms.pattern=pattern
  shader.uniforms.span={value:new T.Vector3(w,d,roof)}
  shader.vertexShader='varying vec3 pos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\npos=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='uniform sampler2D pattern;uniform vec3 span;varying vec3 pos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 local=(vMapUv-.5)*span.xy;
   vec2 gap=span.xy*.5-abs(local);
   float rim=1.-.41*exp(-min(gap.x,gap.y)*4.)-.19*exp(-min(gap.x,gap.y)*.71);
   vec3 sight=pos-cameraPosition;
   vec2 ray=sight.xz/max(-sight.y,.2);
   vec3 floorLight;
   #ifdef FLAT
    vec3 timber=texture2D(pattern,pos.xz*.278).rgb;
    float glass=exp(-max(0.,21.-pos.z)*.36);
    float across=abs(fract((pos.x+(21.-pos.z)*.38)/3.45+.5)-.5);
    float sun=(1.-smoothstep(.26,.39,across))*smoothstep(15.,18.,pos.z);
    floorLight=pow(timber,vec3(2.12))*(vec3(.75,.68,.57)+vec3(.65,.78,.95)*glass+vec3(1.,.86,.55)*sun);
    float glare=smoothstep(.3,1.9,ray.y);
    floorLight+=vec3(.09,.1,.115)*glare*glass;
   #else
    vec2 g=pos.xz/.75;
    vec2 seam=abs(fract(g)-.5);
    vec2 aa=fwidth(g);
    vec2 grout=smoothstep(vec2(.493)-aa*.53,vec2(.5)+aa*.53,seam);
    float joint=max(grout.x,grout.y)*(1.-smoothstep(.07,.22,max(aa.x,aa.y)));
    float grain=texture2D(pattern,pos.xz*.327).g;
    float variation=fract(52.98*fract(dot(floor(g),vec2(.067,.029))));
    float rock=clamp(.325+(grain-.38)*.86+variation*.037,.09,.75);
    vec2 projected=pos.xz+ray*span.z;
    #ifdef PLATFORM
     vec2 grid=vec2(5.03,2.5);
     projected-=vec2(-2.,1.25);
     float foot=(1.-smoothstep(5.7,6.17,abs(local.x)));
    #else
     vec2 grid=vec2(3.35,3.);
     projected-=vec2(-2.,sign(pos.z)*1.33);
     float foot=1.;
    #endif
    vec2 delta=abs(mod(projected+.5*grid,grid)-.5*grid);
    float r=max(delta.x,delta.y);
    float off=1.-smoothstep(span.x*.38,span.x*.59,abs(local.x+ray.x*span.z));
    float soft=min(.68,.21+.027*length(ray));
    float light=(1.-smoothstep(.52-soft,.52+soft,r+(grain-.39)*.58));
    float halo=exp(-dot(delta,delta)*.68);
    float glint=(light*.32+halo*.11)*off*foot*(1.-smoothstep(4.,15.,length(ray)));
    float pool=.92+.065*cos((abs(pos.z)-1.3)*6.283/grid.y);
    floorLight=vec3(1.,.958,.899)*rock*pool+vec3(1.,.978,.96)*glint;
    floorLight*=1.-joint*.51;
   #endif
   outgoingLight=floorLight*rim*outgoingLight;
   #include <opaque_fragment>`)
 }
 const floor=new T.Mesh(new T.PlaneGeometry(w,d),mat)
 floor.rotation.x=-Math.PI*.5;floor.position.set(x,y,z);scene.add(floor)
}


// The tunnels follow curved paths. Their second coordinate is arc length,
// avoiding stretched tiles and reflections at a bend. One indexed draw.
export function passageFinish(){
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const stone=swatch('stone'),chips=swatch('chips')
 mat.onBeforeCompile=shader=>{
  shader.uniforms.stoneMap=stone
  shader.uniforms.chipMap=chips
  const head='varying vec3 lane,delta; varying vec2 heading;\n'
  shader.vertexShader=head+'attribute vec3 surface;\nattribute vec2 along;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nlane=surface; heading=along; delta=position-cameraPosition;')
  shader.fragmentShader=head+joints+'uniform sampler2D stoneMap,chipMap;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float kind=floor(lane.z+.5);
   vec2 p=lane.xy;
   if(kind==1.||kind==5.){
    float stone=texture2D(stoneMap,p*vec2(.51,.56)).g;
    float base=1.-smoothstep(.0,.63,max(0.,p.y));
    float high=smoothstep(2.42,3.54,p.y);
    float below=.82+.17*cos(p.x*2.0944);
    float shine=pow(1.-clamp(abs(dot(normalize(delta.xz),vec2(heading.y,-heading.x))),0.,1.),3.);
    outgoingLight=outgoingLight*clamp(1.+(stone-.61)*2.1,.42,1.52)*below*(1.-.49*base-.37*high);
    if(kind==5.)outgoingLight*=1.-.47*joint(vec2(p.x,p.y/.47));
    outgoingLight+=vec3(.039,.042,.044)*shine;
   }else if(kind==2.){
    float grain=texture2D(chipMap,p*.41).g;
    vec2 dir=delta.xz/max(-delta.y,.22);
    vec2 q=p+3.36*vec2(dot(dir,vec2(heading.y,-heading.x)),dot(dir,heading));
    q.y=mod(q.y+1.5,3.)-1.5;
    float lamp=max(abs(q.x),abs(q.y))+(grain-.38)*.36;
    float r=1.-smoothstep(.12,.67,lamp);
    float edge=1.-.46*smoothstep(.72,1.49,abs(p.x));
    float falloff=1.-smoothstep(4.,15.,length(dir));
    outgoingLight*=edge*clamp(1.+(grain-.38)*2.61,.3,1.55)*(1.-.44*joint(p/.49));
    outgoingLight+=vec3(.96,.95,.89)*(r*.28+.08*exp(-dot(q,q)))*falloff;
   }else if(kind==3.){
    vec2 m=abs(fract(p*16.)-.5);
    float alias=smoothstep(.018,.085,max(fwidth(p.x),fwidth(p.y)));
    float grid=mix(smoothstep(.35,.47,max(m.x,m.y)),.31,alias);
    vec2 g=abs(fract(p/.75)-.5);
    float bars=smoothstep(.462,.491,max(g.x,g.y));
    outgoingLight*=.35+grid*.81+bars*.88;
   }else if(kind==4.){
    float grout=texture2D(chipMap,p*.44).g;
    outgoingLight*=clamp(1.+(grout-.38)*2.,.47,1.61);
   }
   #include <opaque_fragment>`)
 }
 return mat
}
