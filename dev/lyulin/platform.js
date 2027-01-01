import {entranceHall} from './station-hall.js?v=motors21'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {roomLight} from './room-light.js?v=finish1'
import {clamp} from './world.js'
import {axis,bay,stairRise,blockedPlatform} from './metro.js?v=morning1'
import {interior,batch,walker,follow,signs} from './indoor-kit.js?v=motors21'

import {decorate,paving,finish,rounded} from './finishes.js?v=motors21'

const steel=0x9ca9ab,dark=0x152636,cream=0xefeede,gold=0xffbd36
const graphite=0x383d43,marble=0xebe2d2,pi=Math.PI
const names=['Сливница','Люлин','Западен парк']
const finishes=[
 {accent:0xb45d40,seat:0xcb5a32,roof:4.7},
 {accent:0x697279,seat:0x76419b,roof:4.55},
 {accent:0x739f8b,seat:0x287359,roof:6.25}
]

function furniture({scene,box,lit,sign,stone,steel:metal},station,style){
 const seat=batch(scene,finish('enamel'),rounded(.19))
 for(const {kind,x,z,w,d} of station.furniture){
  if(kind==='pillar'){
   stone(0xf8f2e9,x,style.roof/2,z,w,style.roof,d)
   box(graphite,x,.13,z,w+.04,.26,d+.04)
   metal(steel,x,style.roof-.16,z,w+.12,.29,d+.12)
   for(const side of [-1,1]){
    for(const i of [-1,1]){
     metal(steel,x+side*.325,2.1,z+i*.35,.055,4.2,.055)
     box(0xb9b5b2,x+side*.341,2.1,z+i*.16,.008,4.2,.014)
    }
    for(const h of [.9,1.8,2.7,3.6])box(0xb8b3ab,x,h,z,w+.01,.015,d+.01)
    sign('ЛЮЛИН',x,2.21,z+side*.373,.62,.22,side<0?pi:0,'#2f4960')
   }
  }else if(kind==='board'){
   for(const i of [-1,1])metal(steel,x+.76*i,1.25,z,.065,2.5,.1)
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
   for(const i of [-1,1])metal(steel,x,.22,z+i*1.07,.91,.39,.09)
   box(graphite,x,.4,z,.94,.085,d)
   for(let j=-2;j<=2;j++)for(const side of [-1,1]){
    seat(style.seat,x+side*.28,.49,z+j*.56,.47,.12,.53)
    seat(style.seat,x+side*.083,.76,z+j*.56,.082,.55,.53,-side*.14)
    metal(0x59575a,x+side*.084,.74,z+j*.56,.041,.59,.049,-side*.14)
   }
  }
 }
 seat.end()
}

function architecture(kit,station,style){
 const {scene,box,lit,sign,tube,steel:metal,stone,grid}=kit
 const {edge:end,bays:doors,name}=station,{roof,accent}=style,park=name===names[2]
 const length=2*end
 paving(scene,axis,0,0,12.5,length,'platform',station.furniture,roof)
 box(0x807d73,-2,-.48,0,12.5,.95,length)
 box(0x454954,-2,roof+.1,0,22,.23,length)
 // Slatted soffit with recessed lighting and transverse seams.
 if(name==='Люлин')grid(0x56575a,axis,roof-.045,0,20.66,.08,length)
 else for(let x=-11.75;x<8;x+=.5)box(park?cream:0xc9c9c1,x,roof-.045,0,.47,.078,length)
 for(let z=-end;z<=end;z+=bay/5)metal(steel,-2,roof-.09,z,20,.034,.048)
 if(park){
  box(0x413b3b,axis,.014,0,2.66,.018,length)
  for(const x of [axis-4.25,axis+4.25]){
   metal(steel,x,roof-.41,0,.4,.22,length)
   for(let z=-end;z<end;z+=3)lit(0xf1fffa,x,roof-.54,z+1.5,.36,.19,2.97)
  }
 }else if(name==='Люлин'){
  for(let z=-end;z<end;z+=2.5)for(const x of [-7.03,axis,3.03]){
   box(0x363435,x,roof-.14,z+1.25,1.22,.13,1.23)
   lit(0xfffff8,x,roof-.214,z+1.25,1.14,.033,1.14)
   for(let j=-2;j<=2;j++)box(0xa6a7a4,x+j*.186,roof-.241,z+1.25,.011,.029,1.14)
  }
  for(const x of [-5.35,1.35])stone(0xe4ded3,x,roof-.17,0,.68,.28,length)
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
  stone(park?marble:name===names[1]?0x959699:0xb8ac9d,wall,roof/2-.5,0,.2,roof+1,length)
  stone(0x605e57,wall-side*.13,.09,0,.11,1.18,length)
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
  for(const x of [axis-5.12,axis+5.12])stone(0xdedbd2,x,roof*.5,side*end,2.07,roof,.36)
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

// Split the passenger cabin into four-door sections. The doors stay on the
// existing five-metre grid for every boarding animation in both directions.
function carriage(scene,station){
 const train=new T.Group(),other=new T.Group()
 scene.add(train,other)
 const car=batch(train,finish('enamel')),metal=batch(train,finish('steel'))
 const glow=batch(train,new T.MeshBasicMaterial()),panel=signs(train)
 const rubber=batch(train,finish('paint')),pads=batch(train,finish('cloth'),rounded(.16))
 const tube=batch(train,finish('steel'),new T.CylinderGeometry(.5,.5,1,12))
 const panes=batch(train,new T.MeshBasicMaterial({transparent:true,opacity:.125,depthWrite:false}))
 const grip=batch(train,finish('enamel'),new T.TorusGeometry(.098,.012,6,16))
 const doors=[-1,1].map(side=>{
  const group=new T.Group();train.add(group)
  return {group,side,add:batch(group,finish('enamel')),window:batch(group,finish('steel'),rounded(.12))}
 })
 const end=station.edge,L=end*2,blue=0x164782,pole=0x856696,shellWhite=0xfffae7
 const cx=5.95
 rubber(0x505150,cx,.025,0,2.86,.24,L)
 metal(0x484749,cx,2.85,0,2.87,.15,L)
 for(const s of [-1,1]){
  const x=cx+s*.76
  car(shellWhite,cx+s*1.16,2.55,0,.62,.18,L,-s*.65)
  car(shellWhite,cx+s*1.22,2.41,0,.4,.19,L)
  metal(0x887d70,x,2.716,0,.39,.14,L)
  glow(0xfff6d8,x,2.642,0,.316,.025,L)
  tube(pole,x,2.177,0,.038,L,.038,pi/2,pi/2)
  metal(0x464745,cx+s*.46,2.71,0,.066,.136,L)
  for(let j=0;j<7;j++)metal(0x868379,cx+s*(j*.062+.04),2.743,0,.043,.068,L)
 }
 for(const d of station.bays){
  for(const off of [-bay/2,0]){
   const z=d.at+off,mid=z+bay*.25
   // The windows are recessed inside a layered gasket and sliding toplight.
   for(const side of [-1,1]){
    const x=cx+side*1.36
    if(side>0)car(shellWhite,x,1.28,mid,.13,2.42,3.54)
    else car(shellWhite,x,.699,mid,.13,1.158,3.54)
    car(blue,x+side*.074,.62,mid,.065,1.19,3.52)
    car(blue,x+side*.074,2.55,mid,.073,.48,4.96)
    for(let j=0;j<4;j++)car(0x285693,x+side*.11,.3+j*.119,mid,.037,.036,3.5)
    car(0xe4e2cf,x+side*.115,.98,mid,.017,.089,3.51)
    for(const k of [-1,1]){
     car(0xebeada,x+side*.119,1.015+k*.107,mid,.021,.036,3.51)
     metal(0x353639,x-side*.1,1.835+k*.477,mid,.077,.064,2.91)
     metal(0x303233,x-side*.105,1.832,mid+k*1.415,.068,1.011,.086)
    }
    // A real opening faces the island. The far side looks into the tunnel.
    if(side<0){
     car(shellWhite,x-.036,1.255,mid,.13,.16,3.47)
     for(const k of [-1,1])car(shellWhite,x,1.85,mid+k*1.574,.139,1.06,.322)
     panes(0xb1ccce,x-.001,1.824,mid,.012,.97,2.86)
    }else{
     metal(0x172332,x-.076,1.82,mid,.034,1.007,2.83)
     for(const dir of [-1,1]){
      car(shellWhite,x,1.29,z+.35*dir,.16,2.38,.68)
      rubber(0x253339,x-.093,1.725,z+.35*dir,.033,1.04,.51)
      metal(0x243241,x-.116,1.725,z+.35*dir,.02,.962,.449)
     }
    }
    metal(0x26292a,x-side*.112,2.095,mid,.052,.04,2.844)
    const seat=cx+side*1.006
    car(shellWhite,seat,.403,mid,.561,.393,2.96)
    metal(0x3e4444,seat,.242,mid,.564,.153,2.94)
    car(shellWhite,seat+side*.228,.949,mid,.081,.72,3.01,-side*.126)
    for(let i=-2;i<=2;i++){
     const a=mid+i*.569
     pads(0x5d6060,seat-side*.023,.613,a,.49,.091,.54)
     pads(0x66696b,seat+side*.163,.97,a,.095,.588,.536,side*.126)
     if(i%2===0){
      const u=seat-side*.264
      grip(0xe6e1d3,u,1.968,a,1,1,1,0,pi*.36)
      car(0x4f4e4b,u,2.119,a,.035,.149,.046)
     }
    }
    for(const dir of [-1,1]){
     const a=mid+dir*1.49
     tube(pole,seat-side*.32,1.179,a,.041,2.04,.041)
     for(const h of [.556,1.128,2.177]){
      tube(pole,seat-.031*side,h,a,.036,.587,.036,pi/2)
      tube(0xcdc6b7,seat-side*.32,h,a,.059,.055,.059)
     }
     metal(steel,seat-side*.32,.167,a,.103,.057,.103)
     tube(pole,seat-side*.32,2.398,a,.039,.44,.039)
     metal(steel,seat-side*.32,2.624,a,.094,.082,.092)
    }
    panel('М1   М4      Сливница   ●   Люлин   ●   Западен парк',x-side*.204,2.414,mid,2.58,.176,-side*pi/2,'#f1edde','#2c343c')
   }
   car(0xfaf1de,cx,2.694,z,1.97,.086,.055)
   metal(steel,4.5,.143,z,.444,.046,1.46)
   for(let j=-2;j<=2;j++)metal(0x444846,4.52+j*.071,.168,z,.016,.009,1.4)
   car(blue,4.497,2.55,z,.16,.51,1.57)
   glow(0xffc563,4.406,2.526,z,.045,.054,.43)
   if(z%20===0){
    car(blue,4.501,1.336,z,.142,2.52,1.52)
    rubber(0x282f32,4.414,1.386,z,.076,2.64,.18)
    continue
   }
   for(const {add,window,side} of doors){
    const c=z+side*.35
    car(0x272d31,4.51,1.311,z+side*.752,.183,2.33,.075)
    add(blue,4.495,1.28,c,.105,2.25,.693)
    add(shellWhite,4.557,1.301,c,.027,2.25,.683)
    for(const a of [-1,1]){
     window(0x191f28,4.514+a*.077,1.732,c,.036,1.012,.548)
     window(0x32424e,4.514+a*.096,1.732,c,.011,.933,.493)
     add(0x353739,4.51+a*.056,1.25,z+side*.016,.028,2.21,.028)
    }
    add(0xedece3,4.426,.718,c,.032,.109,.683)
    add(steel,4.407,1.083,z+side*.105,.036,.217,.035)
   }
  }
 }
 for(let z=-end;z<=end;z+=20){
  // Separate coaches and close the sightline at the end of the aisle.
  for(let i=-1;i<=1;i++){
   const x=cx+i*.881
   car(i===0?0xe0dccd:shellWhite,x,1.407,z,.905,2.55,.081)
   for(const s of [-1,1]){
    rubber(0x24292a,x,1.782,z+s*.05,.696,1.009,.024)
    metal(0x30373f,x,1.782,z+s*.072,.614,.931,.028)
    if(i===0)metal(steel,x+.303,1.124,z+s*.106,.146,.039,.06)
    else tube(pole,x-.291*i,1.33,z+s*.174,.04,2.35,.04)
   }
  }
  for(const s of [-1,1])panel('НЕ СЕ ОБЛЯГАЙТЕ НА ВРАТАТА',cx,2.436,z+s*.076,.83,.082,s>0?0:pi,'#ece8df','#8f3426')
 }
 for(const b of [car,rubber,pads,metal,tube,grip,panes,glow,panel,...doors.flatMap(d=>[d.add,d.window])])b.end()


 passingTrain(other)
 return {train,other,doors}
}

// The second train never boards here. A shallow cabin behind real window
// openings gives the moving coach parallax without a second full interior.
function passingTrain(other){
 const shell=batch(other,finish('enamel')),lamp=batch(other,new T.MeshBasicMaterial())
 const edge=batch(other,finish('steel'))
 const pane=batch(other,new T.MeshBasicMaterial({transparent:true,opacity:.18,depthWrite:false}))
 const size=bay*4,navy=0x214981,silver=0x9caab5,ink=0x232e36
 for(let j=0;j<4;j++){
  const z=(j-1.5)*bay
  shell(0x282e37,0,.117,z,2.88,.312,bay-.065)
  shell(0xddd8c9,-.055,1.395,z,2.19,2.47,bay-.065)
  shell(navy,.02,.693,z,2.907,1.193,bay-.065)
  shell(navy,.02,2.509,z,2.921,.443,bay-.065)
  edge(0x667381,.013,2.795,z,2.82,.121,bay-.079)
  for(const height of [.89,1.005,1.112])shell(0xe9e6d3,1.485,height,z,.031,height===1.005?.095:.027,bay-.1)
  for(let i=0;i<4;i++)shell(0x33578a,1.491,.286+i*.124,z,.049,.043,bay-.117)
  for(const s of [-1,1]){
   const at=z+s*2.5
   shell(0x252731,0,-.27,at,2.47,.65,1.73)
   // Double sliding leaves, recessed gasket and an overhead door indicator.
   shell(ink,1.492,1.338,at,.121,2.49,1.555)
   for(const k of [-1,1]){
    shell(0x31588d,1.56,1.318,at+k*.37,.075,2.412,.708)
    shell(ink,1.604,1.788,at+k*.37,.041,.989,.566)
    edge(0x4c5a67,1.631,1.787,at+k*.37,.016,.916,.487)
    shell(0xede9d4,1.607,1.005,at+k*.37,.037,.103,.719)
    edge(silver,1.637,.812,at+k*.11,.044,.249,.031)
   }
   lamp(0xffbf4f,1.499,2.65,at,.038,.049,.286)
  }
  for(const offset of [-3.75,0,3.75]){
   const at=z+offset,span=offset?2.45:3.47,spanMid=at-Math.sign(offset)*.379
   const w=span-.59
   shell(ink,1.086,1.782,spanMid,.081,.679,w)
   shell(0x555e65,1.234,1.337,spanMid,.232,.27,w)
   lamp(0xffedcf,1.231,2.221,spanMid,.054,.072,w)
   for(const k of [-1,1]){
    edge(0x805e89,1.358,1.765,spanMid+k*w*.23,.033,1.02,.04)
    shell(navy,1.431,1.798,spanMid+k*(w+.295)/2,.095,1.083,.295)
    shell(ink,1.457,1.798,spanMid+k*w*.494,.054,1.047,.064)
    shell(ink,1.461,1.798+k*.478,spanMid,.053,.069,w)
   }
   pane(0xb9cbd2,1.434,1.798,spanMid,.021,.928,w-.043)
   edge(silver,1.479,2.043,spanMid,.028,.026,w)
  }
 }
 for(const s of [-1,1]){
  const z=s*size*.5
  shell(navy,0,1.338,z,2.89,2.656,.18)
  shell(ink,0,1.862,z+s*.112,2.737,1.372,.142)
  edge(0x26445a,0,1.838,z+s*.193,2.57,1.171,.022)
  shell(ink,0,1.843,z+s*.21,.086,1.337,.054)
  edge(0x7d8b94,0,.384,z+s*.144,2.91,.132,.179)
  for(const k of [-1,1]){
   shell(ink,.98*k,.813,z+s*.134,.712,.379,.114)
   for(const a of [-1,1])lamp(s>0?0xfff9d4:0xd43f27,.98*k+a*.14,.816,z+s*.194,.216,.204,.039)
  }
 }
 for(const b of [shell,edge,lamp,pane])b.end()
}

function build(station){
 const style=finishes[names.indexOf(station.name)]||finishes[1]
 const kit=decorate(interior())
 // Only the large overhead boards approach the camera at the top of the stairs.
 const overhead=signs(kit.scene,2.5),standard=kit.sign
 kit.sign=(words,x,y,z,w,...rest)=>(w>=4?overhead:standard)(words,x,y,z,w,...rest)
 architecture(kit,station,style)
 const vestibules=station.ends.map(end=>entranceHall(kit,station,style,end))
 kit.end();overhead.end()
 return {scene:kit.scene,vestibules,...carriage(kit.scene,station)}
}

// All three stations share one renderer and one cast. No surface draw calls underground.
export function underground(renderer,reduced,person){
 const render=roomLight(renderer)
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
   if(i<3)draw(train,6.51,.145,z+.52,-1.42,reduced?0:t,0,!(moving&&Math.abs(z*side-ride.door)<2))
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
    const stationary=frame.stage==='stop'
    const forward=z*side>0?-1:1
    camera.position.set(across(6.13),1.593,q-side*forward*.36)
    camera.lookAt(across(stationary?4.43:5.74),stationary?1.57:1.425,q+side*forward*(stationary?.38:3.72))
    camera.fov=narrow?83:71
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
  render(scene,camera)
 }
}
