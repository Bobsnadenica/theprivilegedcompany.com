import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist} from './world.js'
import {colors} from './sites.js?v=links51'

// The survey describes a slab at a nominal level, not a finished building.
// Draw a passable floor plan. The short dashed guides are a map symbol.
function plan(scene,ring){
 const shape=new T.Shape(ring.map(q=>new T.Vector2(q.x,-q.z)))
 const tint=new T.Color('#ff3753')
 const shadow=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({
  color:tint,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide
 }))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.118
 const guide=new T.LineDashedMaterial({
  color:tint.clone().multiplyScalar(3),dashSize:2,gapSize:1,transparent:true,opacity:.93,depthWrite:false
 })
 const group=new T.Group()
 group.add(shadow)
 for(const h of [.16,.24,.84]){
  const points=[...ring,ring[0]].map(q=>new T.Vector3(q.x,h,q.z))
  const line=new T.Line(new T.BufferGeometry().setFromPoints(points),guide)
  line.computeLineDistances()
  group.add(line)
 }
 scene.add(group)
 return group
}

// Reuse a handful of markers as the player travels across the district.
export function beacons(scene,low,reduced,warm){
 const coin=document.createElement('canvas')
 coin.width=coin.height=256
 const ctx=coin.getContext('2d')
 ctx.fillStyle='#0a1e2c'
 ctx.beginPath();ctx.arc(128,128,122,0,Math.PI*2);ctx.fill()
 ctx.strokeStyle='#fff';ctx.lineWidth=10;ctx.stroke()
 ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='bold 174px Arial';ctx.fillText('€',124,141)
 const symbol=new T.CanvasTexture(coin)
 const disc=new T.PlaneGeometry(1,1)
 const pad=new T.RingGeometry(2.42,2.52,56)
 const ring=new T.RingGeometry(1.69,1.72,56)
 const arc=new T.RingGeometry(2.13,2.25,44,1,.05,Math.PI*1.35)
 const light=new T.CylinderGeometry(1.5,2.46,5.1,48,1,true)
 const shade=new T.PlaneGeometry(1,1)
 const vertical='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
 const column=`varying vec2 v;
 uniform vec3 tint;
 uniform float t;
 void main(){
  float band=pow(max(0.,cos(6.283*(v.x*19.+t*.22))),20.);
  float veil=(.102+.087*band)*pow(1.-v.y,2.);
  gl_FragColor=vec4(tint,veil);
 }`
 const glow=`varying vec2 v;uniform vec3 tint;
 void main(){gl_FragColor=vec4(tint,.15*pow(max(0.,1.-length(v-.5)*2.),2.));}`
 const pool=Array.from({length:low?5:9},()=>{
  const group=new T.Group()
  group.visible=false;scene.add(group)
  const tint=new T.Color(),uniforms={tint:{value:tint},t:{value:0}}
  const shader=fragmentShader=>new T.ShaderMaterial({vertexShader:vertical,fragmentShader,uniforms,
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const base=new T.MeshBasicMaterial({side:T.DoubleSide,depthWrite:false,fog:false})
  const face=new T.MeshBasicMaterial({map:symbol,alphaTest:.3,side:T.DoubleSide,fog:false,transparent:true})
  function mesh(geo,mat,y,horizontal=false){
   const m=new T.Mesh(geo,mat)
   m.position.y=y
   if(horizontal)m.rotation.x=-Math.PI/2
   group.add(m);return m
  }
  mesh(pad,base,.105,true)
  const r=mesh(ring,base,.12,true)
  const sweep=mesh(arc,base,.14,true)
  mesh(light,shader(column),2.65)
  const halo=shader(glow)
  mesh(shade,halo,.083,true).scale.setScalar(11)
  const token=mesh(disc,face,3.8),shine=mesh(shade,halo,3.8)
  return {group,update(s,d,t,camera){
   group.visible=true
   group.position.set(s.pin.x,0,s.pin.z)
   tint.set(colors[s.level]).multiplyScalar(1.7)
   base.color.copy(tint);face.color.copy(tint).multiplyScalar(.86)
   const size=Math.max(2.15,d*.072)
   token.scale.setScalar(size)
   shine.scale.setScalar(size*3.35)
   token.position.y=shine.position.y=s.elevation
   token.quaternion.copy(camera.quaternion)
   // The glyph stays legible in the luminous shaft.
   token.renderOrder=5
   shine.quaternion.copy(camera.quaternion)
   uniforms.t.value=t
   sweep.rotation.z=t*.85
   r.scale.setScalar(.85+.21*Math.sin(t*2.35))
  }}
 })
 warm?.push(pool[0].group)
 const vector=new T.Vector3()
 const outlines=new Map()
 const shown=[]
 return (sites,p,camera,time,scanner)=>{
  let n=0
  for(const [site,graphic] of outlines)graphic.visible=sites.length>0&&dist(site,p)<245
  const t=reduced?0:time
  camera.updateMatrixWorld()
  const near=[]
  for(const s of shown)s.shown=false
  shown.length=0
  for(const s of sites){
   if(!s.pin||scanner&&dist(s.pin,scanner)<8)continue
   const d=dist(s.pin,p)
   if(d>210)continue
   if(s.outline&&!outlines.has(s))outlines.set(s,plan(scene,s.outline))
   s.meters=d
   s.elevation=3.65+Math.max(0,d-32)*.055+.16*Math.sin(t*2.1)
   vector.set(s.pin.x,s.elevation,s.pin.z).project(camera)
   if(vector.z<1&&vector.z>-1&&Math.abs(vector.x)<1.25&&Math.abs(vector.y)<1.4)near.push(s)
  }
  near.sort((a,b)=>a.meters-b.meters)
  for(const s of near){
   if(n===pool.length)break
   s.shown=true
   shown.push(s)
   pool[n++].update(s,s.meters,t,camera)
  }
  for(;n<pool.length;n++)pool[n].group.visible=false
  return shown
 }
}
