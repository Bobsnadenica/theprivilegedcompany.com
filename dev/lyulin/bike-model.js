import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp} from './world.js'
import {bikeWithin} from './bmx.js?v=city4'

// +Z is forward. Each moving assembly is one mesh, including the spokes,
// dropout plates, brake levers and frame joints.
const paint=0x16b8b2,tyre=0x141923,alloy=0xcbd6d3,gold=0xffac20
const surface=new T.MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.48})
const vec=(...a)=>new T.Vector3(...a)
function assembly(build){
 const xyz=[],rgb=[],ix=[],normals=[]
 function add(geo,color,x,y,z){
  const first=xyz.length/3,shade=new T.Color(color)
  const {position,normal}=geo.attributes
  for(let i=0;i<position.count;i++){
   xyz.push(position.getX(i)+x,position.getY(i)+y,position.getZ(i)+z)
   rgb.push(shade.r,shade.g,shade.b)
   normals.push(normal.getX(i),normal.getY(i),normal.getZ(i))
  }
  for(const n of geo.index.array)ix.push(first+n)
  geo.dispose()
 }
 function tube(color,r,a,b){
  const start=vec(...a),d=vec(...b).sub(start)
  const middle=start.addScaledVector(d,.5)
  const cylinder=new T.CylinderGeometry(r,r,d.length(),r<.006?3:8)
  cylinder.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.normalize()))
  add(cylinder,color,middle.x,middle.y,middle.z)
 }
 function box(c,x,y,z,w,h,d){
  add(new T.BoxGeometry(w,h,d),c,x,y,z)
 }
 build(tube,box,add)
 const geom=new T.BufferGeometry()
 for(const [name,data] of [['position',xyz],['color',rgb],['normal',normals]])geom.setAttribute(name,new T.Float32BufferAttribute(data,3))
 geom.setIndex(ix)
 const mesh=new T.Mesh(geom,surface)
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
function wheel(){
 return assembly((tube,box,add)=>{
  for(const [r,w,c] of [[.28,.035,tyre],[.249,.013,alloy],[.263,.008,0xd18d37]])add(new T.TorusGeometry(r,w,7,36).rotateY(Math.PI/2),c,0,0,0)
  tube(tyre,.039,[-.072,0,0],[.072,0,0])
  for(let i=0;i<18;i++){
   const a=i*Math.PI/9
   tube(0x929eaa,.003,[i%2?.025:-.025,0,0],[0,.25*Math.sin(a),.25*Math.cos(a)])
  }
  box(gold,0,.199,0,.016,.03,.067)
 })
}
function makeBike(){
 const bike=new T.Group()
 const frame=assembly((tube,box,add)=>{
  const hub=[0,.315,0],stem=[0,.72,.44],saddle=[0,.76,-.117]
  tube(paint,.034,hub,saddle)
  tube(paint,.031,saddle,stem)
  tube(paint,.044,hub,[0,.57,.463])
  tube(tyre,.021,saddle,[0,.87,-.144])
  add(new T.SphereGeometry(1,14,9).scale(.098,.044,.155),tyre,0,.879,-.128)
  tube(gold,.016,[0,.698,.05],[0,.682,.24])
  for(const s of [-1,1]){
   const dropout=[.055*s,.315,-.5]
   tube(paint,.017,dropout,hub);tube(paint,.016,dropout,saddle)
   tube(tyre,.005,[.072,.315+s*.078,0],[.072,.315+s*.041,-.5])
   tube(tyre,.018,dropout,[.119*s,.315,-.5])
  }
  add(new T.TorusGeometry(.077,.01,6,20).rotateY(Math.PI/2),alloy,.072,.315,0)
  box(0xe83126,0,.81,-.166,.075,.038,.023)
 })
 const headset=new T.Group()
 headset.position.set(0,.72,.44)
 const fork=assembly((tube,box)=>{
  tube(tyre,.035,[0,-.19,.031],[0,.093,.017])
  tube(gold,.041,[0,-.092,.014],[0,.049,0])
  for(const s of [-1,1]){
   tube(tyre,.021,[0,-.16,.02],[s*.06,-.405,.133])
   tube(paint,.014,[0,.093,.017],[s*.132,.273,.022])
   tube(tyre,.014,[s*.132,.273,.022],[s*.355,.296,-.012])
   tube(tyre,.023,[s*.238,.285,.008],[s*.36,.296,-.012])
   tube(alloy,.007,[s*.22,.285,.009],[s*.31,.263,.061])
   box(gold,s*.36,.296,-.012,.013,.043,.045)
  }
  box(0xfff1cc,0,.167,.04,.055,.049,.044)
 })
 const rear=wheel(),front=rear.clone()
 rear.position.set(0,.315,-.5);front.position.set(0,-.405,.133)
 const pedals=assembly((tube,box)=>{
  for(const s of [-1,1]){
   tube(alloy,.014,[s*.088,0,0],[s*.088,s*.159,0])
   tube(gold,.027,[s*.09,s*.159,0],[s*.175,s*.159,0])
  }
 })
 pedals.position.set(0,.315,0)
 headset.add(fork,front)
 bike.add(frame,headset,rear,pedals)
 bike.userData={rear,front,headset,pedals}
 return bike
}

export function bikes(scene,game,shadow){
 const model=makeBike()
 const variants=[null,...[1,2,3].map(i=>assembly((tube,box)=>{
  const e=i===1,c=i===2?0x933436:e?0x68c53e:0xf0af42
  if(e){
   box(tyre,0,.14,0,.17,.086,.97)
   tube(c,.042,[0,.15,.41],[0,1.08,.32])
   tube(tyre,.022,[-.3,1.08,.32],[.3,1.08,.32])
   for(const z of [-.5,.5])tube(tyre,.12,[-.04,.125,z],[.04,.125,z])
  }else{
   box(c,0,.49,.032,.34,.31,.78)
   box(tyre,0,.7,-.22,.37,.127,.69)
   box(c,0,.78,.22,.33,.23,.35)
   box(alloy,.164,.325,-.26,.084,.085,.67)
   for(const z of [-.53,.54]){
    tube(tyre,.31,[-.079,.315,z],[.079,.315,z])
    tube(alloy,.17,[-.089,.315,z],[.089,.315,z])
   }
   box(c,0,.69,-.55,.29,.12,.19)
   box(0xe6391c,0,.68,-.65,.21,.091,.03)
   box(0xfff8d4,0,.94,.46,.22,.13,.12)
   if(i===3)box(c,0,.56,.365,.414,.59,.19)
  }
 }))]
 for(const part of variants.slice(1))model.add(part)
 const original=model.children.slice(0,4)
 let previousVariant
 function style(i=0){
  if(previousVariant===i)return
  previousVariant=i
  for(const part of original)part.visible=i!==1
  for(const [k,part] of variants.entries())if(part)part.visible=k===i
 }
 const support=assembly(tube=>tube(tyre,.012,[-.04,.309,-.16],[-.231,.03,-.236]))
 const shade=new T.Mesh(new T.PlaneGeometry(1.05,2.52),shadow)
 shade.rotation.x=-Math.PI*.5
 model.add(support)
 scene.add(model,shade)
 return hero=>{
  const b=game.bike,p=game.person
  style(b?.variant)
  model.visible=!!b
  support.visible=!b
  shade.visible=false
  if(!b){
   const spot=bikeWithin(game,53)
   if(spot&&!game.passage&&!game.ride){
    style(spot.variant)
    model.visible=true
    model.userData.headset.rotation.y=-.19
    const level=game.city.data.park?.deckHeight(spot.x,spot.z)||0
    model.position.set(spot.x,level,spot.z)
    shade.visible=true
    shade.position.set(spot.x,level+.031,spot.z);shade.rotation.z=spot.yaw
    model.rotation.set(0,spot.yaw,.118,'YXZ')
   }
   return
  }
  const {rear,front,headset,pedals}=model.userData
  rear.rotation.x=front.rotation.x=b.spoke
  pedals.rotation.x=b.crank
  headset.rotation.y=b.turn*(.45-.022*b.speed)
  const nose=b.lift*.51+(game.airborne?clamp(game.vy*.031,-.084,.18):0)
  // Rotate rider and frame together. The rear contact patch stays grounded
  // as the front wheel lifts. A landing briefly compresses the rider's legs.
  hero.rotation.set(-nose,p.yaw,b.lean,'YXZ')
  hero.position.y+=.5*Math.abs(Math.sin(nose))+.315*(1-Math.cos(nose))
  model.position.copy(hero.position)
  model.rotation.copy(hero.rotation)
 }
}
