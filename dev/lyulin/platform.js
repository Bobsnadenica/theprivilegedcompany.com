import * as T from '../wreckshift/vendor/three.module.min.js'
import {createPerson} from './people.js'
import {clamp,walk,rand} from './world.js'
import {bay,closestDoor} from './metro.js'

// A small, separate set uses the city's WebGL context. It is built on the
// first visit, with no second simulation or surface draw calls underground.
function texture(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function tiles(){
 const rng=rand(117)
 const map=texture(512,512,c=>{
  c.fillStyle='#57595b';c.fillRect(0,0,512,512)
  for(let i=0;i<64;i++){
   const k=Math.round(rng()*16),x=i%8*64,y=Math.floor(i/8)*64
   c.fillStyle='rgb('+(172+k)+','+(164+k)+','+(151+k)+')'
   c.fillRect(x+1,y+1,63,63)
  }
  for(let i=0;i<35000;i++){
   c.fillStyle=i%2?'#473f3933':'#fffbe72c'
   c.fillRect(rng()*512,rng()*512,1+rng()*2,rng()*2)
  }
  const shade=c.createLinearGradient(0,0,0,512)
  for(const [p,a] of [[0,.66],[.12,.12],[.4,0],[.76,0],[1,.55]])shade.addColorStop(p,'rgba(8,21,32,'+a+')')
  c.fillStyle=shade;c.fillRect(0,0,512,512)
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
function blockBatch(parent,material){
 const transforms=[],colors=[]
 const obj=new T.Object3D()
 function add(color,x,y,z,w,h,d,angle=0){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=angle
  obj.updateMatrix();transforms.push(obj.matrix.clone());colors.push(new T.Color(color))
 }
 add.end=()=>{
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,transforms.length)
  transforms.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i])})
  parent.add(mesh)
 }
 return add
}
function panel(parent,words,x,y,z,w,h,angle,background='#102639',ink='#fff9de'){
 const map=texture(768,144,(c,W,H)=>{
  c.fillStyle=background;c.fillRect(0,0,W,H)
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
  c.font='bold 80px Arial';c.fillText(words,W/2,H/2+5,W-35)
 })
 const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 sign.position.set(x,y,z);sign.rotation.y=angle
 parent.add(sign)
}
const steel=0x9ca9ab,dark=0x152636,glass=0x243b4c,cream=0xe7e8d8,gold=0xffbd36
const accent={'Люлин':0x1c7190,'Сливница':0x9d4439,'Западен парк':0x2f8063}
function build(station){
 const scene=new T.Scene(),train=new T.Group()
 scene.background=new T.Color(0x0d1d2b)
 scene.fog=new T.FogExp2(0x1b3142,.026)
 const hemi=new T.HemisphereLight(0xfff6e8,0xacc5de,1.9)
 const fill=new T.DirectionalLight(0xd7f4ff,1.45)
 fill.position.set(-4,7,3)
 scene.add(hemi,fill,train)
 const solid=new T.MeshLambertMaterial(),led=new T.MeshBasicMaterial()
 const box=blockBatch(scene,solid),light=blockBatch(scene,led),car=blockBatch(train,solid)
 const doors=[-1,1].map(side=>{
  const group=new T.Group();train.add(group)
  return {group,side,add:blockBatch(group,solid)}
 })
 const passengers=[]
 const {end}=station,blue=accent[station.name]||0x1c7190,west=-4.85
 const stone=tiles()
 stone.repeat.set(end/2,1)
 const floor=new T.Mesh(new T.PlaneGeometry(end*2,9.13),new T.MeshStandardMaterial({map:stone,roughness:.48}))
 floor.rotation.order='YXZ';floor.rotation.set(-Math.PI/2,Math.PI/2,0)
 floor.position.x=-.3;scene.add(floor)
 box(0x51535a,0,4.35,0,19,.25,2*end)
 box(0x333943,6,-.6,0,4,.5,end*2)
 box(0x797771,0,-.18,0,8.48,.35,end*2)
 for(const x of [-2.4,1.95]){
  box(0x344452,x,4.12,0,.4,.19,2*end)
  light(0xfff4da,x,4.01,0,.26,.04,2*end)
 }
 for(const x of [-1.25,3.54,4.13]){
  box(x===4.13?cream:gold,x,.012,0,x===4.13?.12:.29,.02,end*2)
  for(const d of [-.08,0,.08])box(0xd59224,x+d,.027,0,.022,.012,end*2)
 }
 for(const side of [-1,1]){
  box(dark,0,2.1,side*end,10,4.2,.22)
  panel(scene,'М    '+station.name.toUpperCase(),0,2.12,side*(end-.13),5.2,.85,side<0?0:Math.PI)
 }
 for(const door of station.doors){
  const z=door.at
  // Recessed stairs, skirting and steel handrails between stone piers.
  for(const side of [-1,1]){
   const edge=z+side*2.56
   box(cream,west,2,edge,.24,4.2,1.87)
   box(blue,west+.14,1.75,edge,.08,.54,1.87)
   box(dark,west+.14,.26,edge,.08,.52,1.87)
   box(steel,west+.2,1.58,z+side*1.6,.18,3.16,.19)
   box(0x988b76,-6.8,1.98,z+side*1.68,4.2,4.18,.15)
   box(steel,-6.66,1.93,z+side*1.44,4.16,.078,.068,-.47)
  }
  for(let k=0;k<12;k++){
   const x=-5-.31*k,h=(k+1)*.153
   box(0x827d73,x,h/2,z,.31,h,3.23)
   box(0xc3b7a4,x+.13,h,z,.05,.024,3.22)
  }
  light(0xffecbc,-8.55,2.17,z,.18,4,3.22)
  box(blue,west,3.58,z,.42,1.25,bay)
  panel(scene,'↖  '+door.label,west+.23,3.36,z,3.9,.65,Math.PI/2,'#ffcb48','#112538')
  box(gold,-3,.014,z,3.5,.018,.27)
  for(let j=0;j<20;j++)box(0x9b742d,3.56,.028,z+(j-9.5)*.35,.31,.015,.045)
  box(0x34434c,-.2,4.1,z,9.8,.22,.11)
  const lamp=new T.PointLight(0xffefd6,20,8,2)
  lamp.position.set(-.42,3.68,z);scene.add(lamp)
  // Higher, slimmer hanging boards keep the camera below the sign.
  box(dark,-.2,3.62,z,3.62,.55,.11)
  for(const x of [-1.65,1.25])box(steel,x,3.99,z,.032,.27,.038)
  for(const side of [-1,1]){
   const exit='Изход '+door.ref
   panel(scene,side===1?'← '+exit+'     М  '+station.name:'М  '+station.name+'     '+exit+' →',
    -.2,3.62,z+side*.063,3.55,.53,side===1?0:Math.PI)
  }
  // One set of sliding doors per bay, with recessed seats and windows.
  car(0xb8c3bc,7.36,1.44,z,.12,3.08,bay-.065)
  car(0x536771,5.95,.1,z,2.88,.18,bay-.04)
  car(steel,4.54,.195,z,.46,.046,1.46)
  car(0x42617a,6.93,.62,z,.61,.18,2.7)
  car(blue,7.17,.92,z,.14,.62,2.7)
  car(glass,7.29,1.77,z,.08,.91,2.7)
  car(steel,5.75,1.48,z+.68,.058,2.6,.058)
  car(gold,5.8,2.2,z,.05,.05,bay)
  car(steel,4.53,2.57,z,.16,.13,1.63)
  car(0xecdcb2,4.48,2.56,z,.045,.072,1.21)
  car(cream,6,2.91,z,2.87,.15,bay-.06)
  car(cream,4.58,2.66,z,.1,.36,bay-.09)
  car(0x191f27,4.45,.09,z,.2,.17,bay-.09)
  for(const {add,side} of doors){
   const centre=z+side*2.08
   car(0x479bbb,4.58,.59,centre,.1,1.23,2.76)
   car(0xe35236,4.5,.86,centre,.06,.12,2.76)
   car(dark,4.62,1.84,centre,.14,1.4,2.76)
   car(glass,4.56,1.84,centre,.14,1.08,2.32)
   for(let j=0;j<3;j++)car(0x255872,4.49,.38+j*.09,centre,.05,.028,2.54)
   car(steel,4.48,1.86,centre,.04,1.07,.043)
   car(0x7096ae,4.5,2.23,centre,.055,.048,2.29)
   car(dark,4.42,1.32,z+side*.75,.21,2.46,.11)
   add(cream,4.413,1.31,z+side*.35,.105,2.45,.68)
   add(glass,4.342,1.8,z+side*.35,.05,1.06,.53)
   add(blue,4.342,.43,z+side*.35,.05,.66,.68)
   add(0xd34f32,4.336,.86,z+side*.35,.06,.12,.68)
   add(steel,4.31,1.08,z+side*.115,.06,.2,.05)
  }
  const i=station.doors.indexOf(door)
  if(i%2===0){
   const rider=createPerson(i+13,i%4===0)
   rider.position.set(6.11,.195,z+.15)
   rider.rotation.y=-1.24
   passengers.push(rider);train.add(rider)
  }else{
   const resident=createPerson(i+25,i%3===0)
   resident.position.set(-4.33,.012,z+2.49)
   resident.rotation.y=1.2
   passengers.push(resident);scene.add(resident)
  }
 }
 for(const x of [5.06,6.54])box(steel,x,-.3,0,.11,.21,end*2)
 for(const batch of [box,light,car,...doors.map(d=>d.add)])batch.end()
 return {scene,train,doors,passengers}
}
export function underground(renderer,reduced){
 const halls=new Map(),camera=new T.PerspectiveCamera(60,1,.045,150)
 const hero=createPerson()
 const shadowMap=texture(96,96,c=>{
  const g=c.createRadialGradient(48,48,2,48,48,48)
  g.addColorStop(0,'#141521ba');g.addColorStop(1,'#14152100')
  c.fillStyle=g;c.fillRect(0,0,96,96)
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(1.75,1.62),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2
 return (hall,t)=>{
  const {ride,station,look}=hall
  if(!halls.has(station))halls.set(station,build(station))
  const {scene,train,doors,passengers}=halls.get(station)
  if(hero.parent!==scene)scene.add(hero,shadow)
  camera.aspect=innerWidth/innerHeight
  camera.fov=camera.aspect<.94?76:62
  const progress=ride?ride.elapsed/ride.duration:0
  for(const rider of passengers){
   rider.visible=rider.parent===train||Math.abs(hall.z-rider.position.z)>1.1||hall.x> -3.2
   if(rider.visible)rider.userData.tick(reduced?0:t)
  }
  hero.visible=shadow.visible=!ride
  if(ride&&!reduced){
   const run=clamp((progress-.2)/.8,0,1)
   train.position.z=ride.dir*run*run*station.end*2.3
   const door=closestDoor(hall)
   const z=clamp(door.at,-station.end+8,station.end-8)
   camera.position.set(-.25,1.67,z-ride.dir*3.1)
   camera.lookAt(4.5,1.56,z+ride.dir*(1+run*5))
  }else{
   train.position.z=0
   const rise=clamp((-hall.x-4.77)*.5,0,1.4)
   hero.position.set(hall.x,rise+.043,hall.z);hero.rotation.y=hall.yaw
   hero.userData.tick(t,hall.speed,false,false)
   shadow.position.set(hall.x,rise+.053,hall.z)
   const d=closestDoor(hall)
   let len=camera.aspect<.94?3.9:3.58
   for(let i=.42;i<len;i+=.12){
    const p=walk(hall,look,-i)
    if(p.x>4.06||Math.abs(p.z)>station.end-.28||p.x< -4.4&&(p.x< -8||Math.abs(p.z-d.at)>1.34)){
     len=Math.max(.31,i-.15);break
    }
   }
   const eye=walk(hall,look,-len),focus=walk(hall,look,.8)
   camera.position.set(eye.x,Math.min(3.77,2.4+rise+Math.max(0,1.9-len)*.58),eye.z)
   camera.lookAt(focus.x,1.24+rise,focus.z)
  }
  for(const {side,group} of doors)group.position.z=side*.63*(1-clamp(progress*6,0,1))
  camera.updateProjectionMatrix()
  renderer.setRenderTarget(null);renderer.render(scene,camera)
 }
}
