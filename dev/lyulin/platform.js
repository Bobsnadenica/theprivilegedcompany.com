import {entranceHall} from './station-hall.js?v=morning1'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp} from './world.js'
import {axis,bay,stairRise,blockedPlatform} from './metro.js?v=morning1'
import {interior,batch,tileFloor,walker,follow,signs} from './indoor-kit.js?v=inside1'

const steel=0x9ca9ab,dark=0x152636,cream=0xefeede,gold=0xffbd36
const graphite=0x383d43,marble=0xebe2d2,pi=Math.PI
const names=['Сливница','Люлин','Западен парк']
const finishes=[
 {accent:0xb45d40,seat:0xcb5a32,roof:4.7,stone:[175,163,147]},
 {accent:0x697279,seat:0x76419b,roof:4.55,stone:[146,145,143]},
 {accent:0x739f8b,seat:0x287359,roof:6.25,stone:[177,179,174]}
]

function furniture({box,lit,sign},station,style){
 for(const {kind,x,z,w,d} of station.furniture){
  box(0x98989c,x,.008,z,w+.14,.01,d+.18)
  if(kind==='pillar'){
   box(marble,x,style.roof/2,z,w,style.roof,d)
   box(graphite,x,.13,z,w+.04,.26,d+.04)
   box(steel,x,style.roof-.16,z,w+.12,.29,d+.12)
   for(const side of [-1,1]){
    for(const i of [-1,1]){
     box(steel,x+side*.325,2.1,z+i*.35,.055,4.2,.055)
     box(0xb9b5b2,x+side*.341,2.1,z+i*.16,.008,4.2,.014)
    }
    for(const h of [.9,1.8,2.7,3.6])box(0xb8b3ab,x,h,z,w+.01,.015,d+.01)
    sign('ЛЮЛИН',x,2.21,z+side*.373,.62,.22,side<0?pi:0,'#2f4960')
   }
  }else if(kind==='board'){
   for(const i of [-1,1])box(steel,x+.76*i,1.25,z,.065,2.5,.1)
   box(graphite,x,1.66,z,1.77,1.45,.16)
   for(const side of [-1,1]){
    const face=z+side*.09
    lit(0xe4eeed,x,1.66,face,1.68,1.36,.015)
    box(0xb12e31,x,1.69,face+side*.02,1.26,.058,.02)
    for(const i of [-1,0,1]){
     const u=x+i*side*.57,label=names[i+1],here=label===station.name
     lit(here?gold:0x344953,u,1.69,face+side*.04,.12,.12,.04)
     sign(label,u,1.43,face+side*.04,.52,.17,side<0?pi:0,'#e4eeed','#112633')
    }
    sign('М1    ·    М4',x,2.08,face+side*.04,1.5,.29,side<0?pi:0)
   }
  }else{
   // Low double-sided banks of moulded seats, with clear access either side.
   for(const i of [-1,1])box(steel,x,.22,z+i*1.07,.91,.39,.09)
   box(graphite,x,.4,z,.94,.085,d)
   for(let j=-2;j<=2;j++)for(const side of [-1,1]){
    box(style.seat,x+side*.28,.49,z+j*.56,.47,.12,.53)
    box(style.seat,x+side*.083,.76,z+j*.56,.082,.55,.53,-side*.14)
    box(0xffffff,x+side*.08,1.033,z+j*.56,.062,.015,.47)
   }
  }
 }
}

function architecture(kit,station,style){
 const {scene,box,lit,sign,tube}=kit
 const {edge:end,bays:doors,name}=station,{roof,accent}=style,park=name===names[2]
 const length=2*end
 tileFloor(scene,-2,0,12.5,length,style.stone,.75,station.furniture)
 box(0x807d73,-2,-.48,0,12.5,.95,length)
 box(0x454954,-2,roof+.1,0,22,.23,length)
 // Slatted soffit with recessed lighting and transverse seams.
 for(let x=-11.75;x<8;x+=.5)box(park?cream:0xc9c9c1,x,roof-.045,0,.47,.078,length)
 for(let z=-end;z<=end;z+=bay/5)box(steel,-2,roof-.09,z,20,.034,.048)
 if(park){
  box(0x413b3b,axis,.014,0,2.66,.018,length)
  for(const x of [axis-4.25,axis+4.25]){
   box(steel,x,roof-.41,0,.4,.22,length)
   for(let z=-end;z<end;z+=3)lit(0xf1fffa,x,roof-.54,z+1.5,.36,.19,2.97)
  }
 }else if(name==='Люлин'){
  for(let z=-end;z<end;z+=2.5)for(const x of [-7.03,axis,3.03]){
   box(0x363435,x,roof-.14,z+1.25,1.22,.13,1.23)
   lit(0xffffef,x,roof-.214,z+1.25,1.14,.033,1.14)
  }
  for(const x of [-5.35,1.35])box(0xcfcaba,x,roof-.17,0,.68,.28,length)
 }else for(const x of [-7.34,2.92]){
  box(graphite,x,roof-.13,0,.56,.14,length)
  for(const s of [-1,1])lit(0xfff9df,x+s*.107,roof-.206,0,.13,.025,length)
  for(const d of doors)box(steel,x,roof-.211,d.at,.57,.03,.13)
 }
 for(const side of [-1,1]){
  const rail=-2+side*7.95,edge=-2+side*6.24,wall=rail+side*2.08
  box(0x1b2024,rail,-1.12,0,3.98,.2,length+45)
  for(let z=-end-8;z<end+8;z+=.69)box(0x484341,rail,-.94,z,2.48,.13,.23)
  for(const i of [-1,1]){
   box(0x695a4c,rail+i*.72,-.82,0,.13,.17,length+35)
   box(steel,rail+i*.72,-.716,0,.085,.045,length+35)
  }
  box(marble,wall,roof/2-.5,0,.2,roof+1,length)
  box(0x605e57,wall-side*.13,.09,0,.11,1.18,length)
  if(park)box(accent,wall-side*.14,1.46,0,.12,1.48,length)
  else box(0x76736b,wall-side*.14,.83,0,.12,.08,length)
  for(let z=-end;z<end;z+=.75){
   box(0xaaa99f,wall-side*.107,roof/2,z,.02,roof,.018)
   if(park){
    const green=Math.round((z+end)/.75)%12<4
    for(const y of [2.57,3.32,4.07,4.82]){
    box(green?accent:0xe9ebe6,wall-side*.126,y,z,.06,.735,.735)
    tube(green?0x5ea985:0xd9dcd5,wall-side*.165,y,z,.56,.027,.56,pi/2)
    }
   }
  }
  for(const d of doors){
   sign(name.toUpperCase(),wall-side*.233,2.44,d.at,4.2,.58,-side*pi/2,park?'#bfd6ba':'#444746',park?'#273830':'#f5f2e7')
   if(!park)for(const i of [-1,1])box(steel,wall-side*.17,2.41,d.at+i*2.7,.1,4.1,.088)
   for(let i=0;i<29;i++)box(0xb98022,edge-side*.61,.029,d.at-bay/2+i*.35,.32,.014,.042)
  }
  box(cream,edge-side*.081,.013,0,.14,.02,length)
  box(gold,edge-side*.61,.015,0,.34,.02,length)
  box(0x454f57,edge-side*.95,.009,0,.066,.016,length)
  for(const endSide of [-1,1]){
   const z=endSide*end
   // Receding tunnel instead of a wall that cuts through the departing coach.
   for(const face of [-1,1]){
    box(0x161e26,rail+face*1.82,1.62,z+endSide*70,.18,5.63,140)
    for(let i=1;i<=21;i++)lit(0xffcb76,rail+face*1.71,1.67,z+endSide*6.4*i,.045,.086,.76)
   }
   box(0x131a21,rail,3.54,z+endSide*70,3.8,.22,140)
   box(0x282f34,rail,roof-.34,z,4,.85,.25)
   for(const [i,c] of [0xe93b22,0x353639,0x353639].entries()){
    box(dark,rail+side*1.7,2.8-i*.22,z,.23,.22,.21)
    lit(c,rail+side*1.7,2.8-i*.22,z-endSide*.12,.11,.11,.04)
   }
  }
  const exit=station.ends.find(e=>e.sign===side)
  const angle=side>0?pi:0
  // A deep header over a clear view of the escalator, with an original
  // relief in the station colours. Both tracks continue either side.
  const top=roof+1.98
  box(graphite,axis,top,side*end,12.44,4.16,.27)
  sign('М    '+name.toUpperCase(),axis,roof+.66,side*(end+.146),5.18,.79,angle+pi,'#105282')
  for(let i=-6;i<=6;i++)box(i%2?steel:accent,axis+i*.79,roof+2.46,side*(end+.15),.47,1.45,.04)
  for(let j=0;j<20;j++){
   const h=Math.sin(j*1.65)*.27,off=side*(end-.151)
   box(j%4===0?accent:0xb6aca0,X(j),roof+.46+h,off,.52,.62,.084,j%2?.24:-.24)
  }
  function X(j){return axis+(j-9.5)*.59}
  for(const x of [axis-5.12,axis+5.12])box(0xbab9ad,x,roof*.5,side*end,2.07,roof,.36)
  for(const z of [end-3.1,end*.39]){
   const h=3.35
   const label='↑  № '+exit.label+'   ·   '+exit.toward
   box(graphite,axis,h,z*side,5.54,.7,.1)
   for(const i of [-1,1])box(steel,axis+i*2.39,(roof+h)/2,z*side,.043,roof-h,.043)
   sign(label,axis,h,side*(z-.055),5.48,.65,angle,'#ffcb48','#112538')
   sign('М   '+name.toUpperCase(),axis,h,side*(z+.055),5.48,.65,angle+pi)
  }
 }
 furniture(kit,station,style)
}

function carriage(scene,station){
 const train=new T.Group(),other=new T.Group()
 scene.add(train,other)
 const car=batch(train),glow=batch(train,new T.MeshBasicMaterial()),panel=signs(train)
 const doors=[-1,1].map(side=>{
  const group=new T.Group();train.add(group)
  return {group,side,add:batch(group)}
 })
 const end=station.edge,L=end*2
 car(0x686b72,5.95,.025,0,2.86,.24,L)
 car(cream,5.95,2.91,0,2.87,.15,L)
 for(const s of [-1,1]){
  const x=5.96+s*.73
  glow(0xfff6dc,x,2.817,0,.19,.04,L)
  car(gold,x,2.26,0,.043,.043,L)
 }
 for(const d of station.bays){
  for(const off of [-bay/2,0]){
   const z=d.at+off,mid=z+bay*.25
   car(cream,7.36,1.46,mid,.13,2.86,bay/2)
   car(0x142738,7.284,1.84,mid,.058,1.07,3.23)
   car(0x31485a,7.243,1.84,mid,.04,.94,3.1)
   car(steel,7.213,1.84,mid,.035,1.04,.061)
   panel('Сливница   ●   Люлин   ●   Западен парк',7.266,2.58,mid,3.59,.34,-pi/2,'#f8f6df','#29394a')
   car(steel,4.5,.14,z,.46,.046,1.46)
   car(cream,4.58,2.66,mid,.15,.36,bay/2-.06)
   car(dark,4.48,.09,mid,.2,.17,bay/2-.06)
   for(const side of [-1,1]){
    const x=5.95+side*.99
    for(let i=-2;i<=2;i++){
     car(0x377097,x,.58,mid+i*.54,.51,.19,.51)
     car(0x538db2,x+side*.2,.913,mid+i*.54,.12,.59,.51,-side*.12)
     car(0xe0b319,x-side*.26,2.15,mid+i*.54,.028,.22,.029)
     car(gold,x-side*.26,2.035,mid+i*.54,.037,.054,.15)
    }
    car(steel,x-side*.28,1.48,mid+1.39,.047,2.69,.048)
   }
   car(0x3287ab,4.58,.59,mid,.106,1.23,3.81)
   car(0xdd4a31,4.5,.86,mid,.06,.12,3.81)
   for(let j=0;j<3;j++)car(0x255872,4.49,.38+j*.09,mid,.05,.028,3.71)
   // Open, framed windows let you see the riders from the platform and vice versa.
   for(const s of [-1,1]){
    car(dark,4.58,1.82,mid+s*1.727,.16,1.36,.37)
    car(dark,4.58,1.84+s*.61,mid,.16,.15,3.34)
    car(steel,4.56,1.83,mid+s*.7,.073,1.16,.041)
   }
   car(steel,4.57,2.57,z,.16,.13,1.63)
   glow(0xffd26e,4.48,2.56,z,.045,.072,1.21)
   for(const {add,side} of doors){
    car(dark,4.42,1.32,z+side*.75,.21,2.46,.11)
    add(cream,4.413,1.31,z+side*.35,.105,2.45,.68)
    add(0x243b4c,4.342,1.8,z+side*.35,.05,1.06,.53)
    add(0x3287ab,4.342,.43,z+side*.35,.05,.66,.68)
    add(0xd34f32,4.336,.86,z+side*.35,.06,.12,.68)
    add(steel,4.31,1.08,z+side*.115,.06,.2,.05)
   }
  }
 }
 for(const b of [car,glow,panel,...doors.map(d=>d.add)])b.end()

 const shell=batch(other),lamp=batch(other,new T.MeshBasicMaterial())
 const size=bay*4
 for(let j=0;j<4;j++){
  const z=(j-1.5)*bay
  shell(0xb9cdd4,0,1.43,z,2.96,2.88,bay-.16)
  shell(0x2765ac,0,.59,z,3.01,.71,bay-.16)
  shell(dark,0,1.79,z,3.035,1.15,bay-.24)
  for(let i=-4;i<=4;i++)lamp(0xffe6bc,1.53,1.8,z+i*1.1,.048,.87,.96)
  for(const s of [-1,1]){
   shell(0x497eac,1.57,1.35,z+s*2.74,.083,2.49,1.51)
   for(const k of [-1,1])shell(dark,1.625,1.77,z+s*2.74+k*.34,.02,1.03,.54)
   shell(0x252731,0,-.27,z+s*3.1,2.47,.65,1.73)
  }
 }
 shell(dark,0,1.83,size/2,2.75,1.39,.31)
 for(const s of [-1,1])lamp(0xfffcde,s*.98,.73,size/2,.45,.28,.21)
 other.position.x=-9.96
 shell.end();lamp.end()
 return {train,other,doors}
}

function build(station){
 const style=finishes[names.indexOf(station.name)]||finishes[1]
 const kit=interior()
 architecture(kit,station,style)
 const vestibules=station.ends.map(end=>entranceHall(kit,station,style,end))
 kit.end()
 return {scene:kit.scene,vestibules,...carriage(kit.scene,station)}
}

// All three stations share one renderer and one cast. No surface draw calls underground.
export function underground(renderer,reduced,person){
 const halls=new Map(),camera=new T.PerspectiveCamera(60,1,.045,190)
 const hero=walker(0,false,person),riders=Array.from({length:7},(_,i)=>walker(i+16,i%3===0))
 const prepared=s=>{
  if(!halls.has(s))halls.set(s,build(s))
  return halls.get(s)
 }
 return (hall,t,frame)=>{
  const {ride,look}=hall
  const moving=ride&&!reduced
  const station=moving?frame.station:hall.station
  camera.aspect=innerWidth/innerHeight
  const {scene,train,other,doors,vestibules}=prepared(station)
  for(const update of vestibules)update(hall,t,reduced)
  // The detailed carriage can serve either track. Rotate it around the
  // island instead of reflecting it, so the interior signs still read.
  const side=moving?-ride.dir:hall.track||1
  const across=x=>axis+side*(x-axis)
  train.rotation.y=other.rotation.y=side===1?0:pi
  train.position.set(across(0),0,moving?frame.z:0)
  other.position.set(across(-9.96),0,reduced?-9:side*(((t+4)%18)*12-station.edge-25))
  const rise=stairRise(station,hall.z)
  if(moving){
   const exiting=frame.stage==='exit',boarding=frame.stage==='board'
   const x=boarding?2.16+3.46*frame.walk:exiting?5.62-(5.62-axis)*frame.walk:5.62
   const y=.15*clamp((x-4.1)*2.1,0,1)
   const yaw=side*(exiting?-1:1)*pi/2
   hero(scene,across(x),y,ride.door,yaw,t,frame.walk>0&&frame.walk<1?2.8:0,boarding||exiting)
  }else hero(scene,hall.x,rise,hall.z,hall.yaw,t,hall.speed)
  for(const [i,draw] of riders.entries()){
   const z=station.bays[1+(i*3)%10].at
   if(i<3)draw(train,6.51,.145,z+.52,-1.42,reduced?0:t,!(moving&&Math.abs(z*side-ride.door)<2))
   else{
    const x=i%2?2.65:-3.84
    const at=i===4&&!reduced?Math.sin(t*.074)*station.edge*.59:clamp(z+2.94,5.7-station.edge,station.edge-5.7)
    const speed=i===4&&!reduced?Math.cos(t*.074)*station.edge*.0437:0
    draw(scene,x,0,at,speed?speed<0?pi:0:i%2?1.26:-1.45,reduced?0:t,Math.abs(speed),
     Math.hypot(x-hall.x,at-hall.z)>1.24&&Math.abs(at-hall.z)<32&&(!moving||Math.abs(at-ride.door)>3))
   }
  }
  if(moving){
   const z=ride.door,narrow=camera.aspect<.94
   camera.fov=narrow?76:61
   if(frame.stage==='board'||frame.stage==='exit'){
    const back=frame.stage==='exit'?clamp((frame.walk-.15)*1.45,0,1):0
    const target=frame.stage==='board'?2.74+1.77*frame.walk:4.5-6.5*frame.walk
    camera.position.set(across(1.29-5.31*back),1.69+.45*back,z+side*2.62)
    camera.lookAt(across(target),1.22,z)
   }else{
    const q=train.position.z+z
    camera.position.set(across(6.1),1.62,q+side*.14)
    camera.lookAt(across(4.43),1.66,q-side*(frame.stage==='stop'?.12:1.75))
   }
  }else{
   follow(camera,hall,(x,z)=>x>4.06||Math.abs(z)>station.end+2.42||x< -7.98||blockedPlatform(station,x,z,.11),rise)
   const z=camera.position.z
   const slope=stairRise(station,z)-rise
   camera.position.y=Math.min(stairRise(station,z)+3.36,camera.position.y+slope)
   camera.lookAt(hall.x+Math.sin(look)*.89,rise+1.26,hall.z+Math.cos(look)*.89)
   if(camera.aspect<.94)camera.rotateY(.102*Math.cos(look))
  }
  const open=moving?frame.open:1
  for(const {side,group} of doors)group.position.z=side*.66*open
  camera.updateProjectionMatrix()
  renderer.setRenderTarget(null);renderer.render(scene,camera)
 }
}
