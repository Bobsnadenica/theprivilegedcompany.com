import {casinoRoom} from './hall-scene.js?v=links51'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {rand,clamp} from './world.js'
import {blocked,format} from './interiors.js?v=halls42'
import {courtyard} from './market.js?v=links51'
import {suite} from './flat.js?v=links51'
import {interior,batch,tileFloor,walker,follow} from './indoor-kit.js?v=links51'

const pi=Math.PI,ink=0x20323d,steel=0xa9b8bf,wood=0xb88454,oak=0xd6ac75,white=0xf5f2e7,cream=0xfff0cc
const palettes={
 BILLA:[0xf8ce15,0xc5292b],Lidl:[0x164697,0xffcf17],Fantastico:[0xb4162c,0x26373e],
 Kaufland:[0xcb1738,0xffffff],'T MARKET':[0xd12e24,0x84a945],'HIT Max':[0x116caa,0xf7a937],
 Technopolis:[0xe51e37,0x004081],Technomarket:[0xb6222f,0x26282a],Praktiker:[0x1b6aac,0xffd642],
 KFC:[0xd41b34,0x2a3036],'West Mall':[0x942941,0xd4ae7c]
}
const finishes=[[0x17655a,0xe5ca86],[0x183a62,0xd1ae68],[0x8e333e,0xcdaa80],[0x534560,0xead6cb],[0x202730,0xcba778]]
const packs=[0xd23c32,0xc98839,0x256999,0x559552,0xedc650,0xf6e6c6,0x9f4d45,0x439caa]
const hex=n=>'#'+n.toString(16).padStart(6,'0')
function colors(place){
 const k=place.site.brand
 return palettes[k]||finishes[Array.from(k).reduce((n,c)=>n+c.charCodeAt(0),0)%finishes.length]
}
function plaque(kit,name,x,y,z,w,h,angle,paint){
 kit.sign(name,x,y,z,w,h,angle,hex(paint),paint===0xf8ce15?'#b62025':'#fffcf0')
}

function shell(kit,room){
 const {scene,box,lit,sign}=kit,{width:w,length:l,kind,place}=room
 const mall=kind==='mall',large=kind==='market',h=mall?9:large?5.8:4.54
 const [paint,accent]=colors(place)
 const ceiling=kind==='food'||kind==='fashion'?0x394147:0xd9dcd8
 tileFloor(scene,0,l/2,w*2,l,mall?[205,197,186]:[184,181,173],mall?.95:.65,room.fixtures)
 box(ceiling,0,h,l/2,2*w,.2,l)
 for(let z=0;z<l;z+=1.35)box(steel,0,h-.13,z,w*2,.09,.062)
 for(const s of [-1,1]){
  const end=s>0?0:l
  box(white,0,h/2,end-s*.09,w*2,h,.16)
  box(ink,0,.12,end+s*.05,w*2,.24,.14)
  box(paint,0,3.54,end+s*.092,w*2,.84,.18)
  box(accent,0,3.04,end+s*.08,w*2,.125,.18)
  box(0xe9e5db,s*(w+(mall?3.4:.09)),h/2,l/2,.16,h,l)
  box(ink,s*(w-.03),.12,l/2,.1,.24,l)
  if(!mall){
   box(paint,s*(w-.08),3.49,l/2,.15,.83,l)
   box(accent,s*(w-.08),2.98,l/2,.15,.12,l)
   for(let z=2;z<l;z+=4)box(steel,s*(w-.09),h*.5,z,.18,h,.26)
   for(const a of large?[1.6,4.87,8.35]:[1.6,5.21]){
    if(a>w)continue
    for(let z=1.6;z<l;z+=3.21){
     box(ink,a*s,h-.45,z,.42,.13,3.09)
     lit(0xfff9df,a*s,h-.53,z,.345,.034,3)
    }
    for(let z=1.2;z<l;z+=1.35)box(steel,a*s,h-.27,z,.025,.36,.025)
   }
  }
  // Daylight and the inset sliding entrance on the street side.
  for(let x=2.57;x<w-.42;x+=1.64){
   box(steel,s*x,1.56,.075,1.64,2.88,.085)
   lit(0xacc7d1,s*x,1.57,.14,1.56,2.75,.066)
   box(0x648190,s*x,.65,.193,1.56,.89,.033)
   box(white,s*x,1.21,.2,1.56,.058,.031)
  }
  box(steel,s*1.65,1.48,.21,.18,2.96,.28)
 }
 box(ink,0,1.39,.082,3.17,2.78,.09)
 lit(0xa0becb,0,1.39,.14,3.07,2.78,.028)
 box(0x41494b,0,.012,.98,3.48,.023,1.96)
 sign('ИЗХОД    ↗',0,3.53,.21,3.49,.7,0,'#136047')
 plaque(kit,place.name,0,3.53,l-.21,Math.min(w,6.51),.83,pi,paint)
 const doors=[]
 for(const s of [-1,1]){
  const g=new T.Group();scene.add(g)
  const frame=batch(g),pane=batch(g,new T.MeshBasicMaterial({transparent:true,opacity:.43,depthWrite:false}))
  frame(ink,0,1.42,.275,.052,2.83,.08)
  frame(steel,s*.76,.16,.275,1.56,.22,.07)
  frame(white,s*.76,1.25,.285,1.55,.09,.075)
  pane(0x4193ac,s*.76,1.42,.26,1.53,2.76,.05)
  frame.end();pane.end()
  doors.push({s,g})
 }
 return doors
}

function gallery(kit,room){
 const {box,lit,glass,sign,tube}=kit,{width:w,length:l}=room
 lit(0xdff4fd,0,8.81,l/2,7.53,.08,l)
 for(let z=.03;z<l;z+=2.66){
  box(white,0,8.61,z,7.82,.29,.12)
  for(const s of [-1,1])box(steel,s*2.35,8.68,z,.062,.18,2.66)
 }
 for(const s of [-1,1]){
  box(white,s*8.15,4.39,l/2,7.15,.33,l)
  box(0x706456,s*(w+2.86),2,l/2,.15,4.31,l)
  box(0x787777,s*(w+1.56),-.1,l/2,3.45,.19,l)
  box(0x524741,s*4.64,4.37,l/2,.2,.39,l)
  lit(cream,s*4.52,4.44,l/2,.061,.079,l)
  glass(0x589dae,s*4.71,5.13,l/2,.05,1.2,l)
  box(steel,s*4.69,5.76,l/2,.074,.077,l)
  for(let z=1;z<l;z+=1.54)box(steel,s*4.71,5.16,z,.043,1.24,.043)
  for(let z=1.5;z<l;z+=3){
   box(0x3e5964,s*8.15,6.22,z,.23,3.3,2.91)
   lit(0xffedc9,s*7.99,7.44,z,.14,.08,2.84)
   box(wood,s*7.91,6.17,z,.18,1.81,1.82)
   box(ink,s*7.79,6.18,z,.14,1.65,1.65)
   for(let i=0;i<4;i++)box(0xb49a76,s*7.74,7.86+i*.17,z,.21,.11,3)
  }
  for(let z=4;z<l-1;z+=6){
   box(0xd6c6ad,s*7.71,4.1,z,.84,8.2,.53)
   for(let i=0;i<4;i++)box(wood,s*7.25,2.08,z+(i-1.5)*.123,.081,4.13,.052)
   lit(cream,s*6.03,4.17,z,.19,.08,5.85)
  }
  box(0x7d7772,s*4.38,.009,l/2,.104,.012,l)
  box(0xa99c82,s*4.6,.01,l/2,.33,.014,l)
 }
 // Open light wells with suspended brass hoops.
 const hoops=batch(kit.scene,new T.MeshBasicMaterial(),new T.TorusGeometry(.92,.044,6,40).rotateX(pi/2))
 for(let z=9;z<l-3;z+=12){
  for(const [j,r] of [1.71,1.22,.72].entries()){
   const y=6.9-.81*j
   hoops(cream,0,y,z,r,1,r)
   for(const s of [-1,1])tube(0x927547,s*.92*r,(8.65+y)*.5,z,.023,8.65-y,.023)
  }
 }
 hoops.end()
 for(const gate of room.gates){
  if(gate.type==='lift'){
   box(ink,0,1.51,l-.12,3.33,3.02,.16)
   for(const i of [-1,1]){
    box(steel,i*.694,1.37,l-.21,1.36,2.74,.058)
    lit(0xc8d4da,i*1.22,1.37,l-.25,.097,2.71,.034)
   }
   sign('▲    АСАНСЬОР    ▼',0,2.86,l-.29,2.73,.34,pi)
   continue
  }
  if(gate.type!=='tenant')continue
  const {tenant,z}=gate,s=Math.sign(gate.x),[paint]=colors(tenant)
  box(paint,s*8,3.52,z,.39,1.18,5.53)
  plaque(kit,tenant.name,s*7.79,3.54,z,5.28,.94,-s*pi/2,paint)
  lit(0xfff4db,s*7.9,2.95,z,.26,.056,5.16)
  // Give the display windows real depth. The door opens onto a lit
  // vestibule with shelves, products and a glimpse of the tenant's colours.
  box(0xeaded0,s*10.97,1.57,z,.19,3.19,5.85)
  box(paint,s*10.82,2.52,z,.19,.68,5.81)
  for(const dir of [-1,1]){
   box(cream,s*9.51,1.61,z+dir*2.8,3.11,3.25,.25)
   lit(cream,s*9.51,2.89,z+dir*.84,2.45,.06,.12)
  }
  const fashion=format(tenant.site)==='fashion'
  const seed=Math.floor(z)*3+Number(s>0)
  for(let j=0;j<4;j++){
   box(wood,s*10.57,.34+j*.46,z,.64,.06,4.85)
   for(let i=0;i<15;i++){
    const color=packs[(seed+j+Math.floor(i/4))%packs.length]
    box(color,s*10.54,.56+j*.46,z+(i-7)*.313,.46,.36,.25)
   }
  }
  glass(0x98c5d3,s*8.09,1.43,z,.032,2.85,2.12)
  for(const i of [-1,1])box(steel,s*8.045,1.23,z+i*.08,.077,.69,.038)
  lit(cream,s*8.06,2.71,z,.04,.05,1.94)
  sign('ВХОД',s*8.043,2.54,z,.94,.24,-s*pi/2,'#174439')
  box(0x49535a,s*7.63,.022,z,1.28,.04,2.04)
  for(const dir of [-1,1]){
   const u=z+dir*1.84
   box(steel,s*8.03,1.4,z+dir*1.09,.29,2.85,.068)
   box(oak,s*7.92,.34,u,.72,.68,1.33)
   if(fashion){
    tube(steel,s*7.87,1.14,u,.04,1.02,.04)
    box(paint,s*7.87,1.59,u,.32,.88,.55)
    for(const i of [-1,1])box(paint,s*7.87,1.8,u+i*.361,.33,.41,.18)
    tube(cream,s*7.87,2.08,u,.21,.23,.21)
   }else{
    for(let i=0;i<3;i++){
     const v=u+(i-1)*.36,h=.36+((seed+i*3)%5)*.094
     const color=packs[(seed+i)%packs.length]
     box(color,s*7.89,.68+h/2,v,.34,h,.318)
     box(cream,s*7.71,.68+h*.59,v,.023,h*.29,.284)
     box(paint,s*7.89,.71+h,v,.29,.06,.282)
    }
   }
   glass(0xa5d4de,s*7.55,1.43,u,.038,2.83,1.53)
   lit(cream,s*7.91,2.63,u,.56,.052,1.47)
  }
 }
 const title=room.place.name+'    /    '+(room.floor>0?'+':'')+room.floor
 for(const [z,name] of [[7.8,title],[l-3.4,room.gates.some(g=>g.type==='lift')?'↑    АСАНСЬОР':title]]){
  for(const s of [-1,1])box(steel,s*1.45,6.37,z,.03,4.87,.03)
  box(ink,0,3.72,z,3.75,.65,.19)
  sign(name,0,3.72,z-.101,3.67,.62,pi)
  sign('↑    ИЗХОД',0,3.72,z+.101,3.67,.62,0,'#176048')
 }
}

function furniture(kit,f,rng,room){
 const {box,lit,tube,fruit}=kit,{x,z,w,d,type}=f
 const [paint,accent]=colors(room.place)
 const steelLeg=(a,b,h)=>tube(steel,a,h/2,b,.067,h,.067)
 box(0x938f86,x,.008,z,w+.14,.014,d+.12)
 if(type==='plant'||type==='island'){
  tube(0xf6eee1,x,.37,z,.94,.74,.94)
  tube(0x574b3b,x,.742,z,.85,.025,.85)
  tube(wood,x,1.32,z,.145,1.33,.145)
  for(let j=0;j<21;j++){
   const a=j*2.41,u=Math.sin(a),v=Math.cos(a)
   fruit([0x3c7745,0x5c9249,0x30684a][j%3],x+u*.36,1.72+rng()*.95,z+v*.36,.51,1.04,.36,.81,a)
  }
  if(type==='island')for(const s of [-1,1]){
   box(ink,x,.239,z+s*1.21,1.23,.43,1.29)
   for(let j=-4;j<=4;j++)box(oak,x+j*.163,.48,z+s*1.21,.145,.096,1.43)
  }
 }else if(type==='till'||type==='desk'){
  const long=type==='desk'
  box(paint,x,.46,z,w,.92,d)
  box(steel,x,.969,z,w+.045,.10,d+.036)
  if(!long){
   box(ink,x,1.032,z+.51,w-.19,.04,1.61)
   for(let j=0;j<4;j++)box(packs[j+1],x+(rng()-.5)*.69,1.24,z+.02+j*.31,.24,.385,.24)
   box(accent,x-.52,1.06,z-.73,.43,.089,.42)
  }else{
   for(let i=-w/2+.1;i<w/2;i+=.17)box(wood,x+i,.47,z-d/2-.022,.11,.86,.043)
   lit(cream,x,.83,z-d/2-.05,w,.034,.027)
  }
  for(const u of long?[-w*.32,0,w*.32]:[.27]){
   const v=long?z:z-.88
   steelLeg(x+u,v,1.39)
   box(ink,x+u,1.49,v,.53,.42,.15)
   lit(0x6cb9b9,x+u,1.49,v-.084,.44,.305,.022)
   for(let i=0;i<3;i++)lit(white,x+u-.04*i,1.58-i*.083,v-.1,.34-.08*i,.026,.014)
  }
 }else if(type==='table'||type==='sofa'){
  if(type==='table'){
   steelLeg(x,z,.77)
   box(oak,x,.79,z,1.48,.083,1.18)
   box(white,x,.913,z,.24,.18,.12)
   for(const s of [-1,1])tube(paint,x+.37*s,.92,z+.17*s,.135,.199,.135)
  }
  for(const s of [-1,1]){
   const v=z+s*(type==='table'?1:.86),dir=type==='table'?0:Math.sign(x)
   box(paint,x,.36,v,w*.84,.48,type==='table'?.48:1.69)
   box(paint,x+dir*.39,.766,v+(dir?0:s*.22),dir?.13:w*.84,.62,dir?1.69:.082)
  }
 }else if(type==='bread'){
  box(wood,x,.43,z,w,.83,d)
  for(let i=0;i<3;i++){
   const h=.88+i*.42
   box(oak,x,h,z,w,.083,d)
   for(let j=0;j<20;j++){
    const u=z+(j-9.5)*.303
    for(const s of [-1,1]){
     fruit(j%4===0?0xc47731:0xe9a957,x+s*.31,h+.13,u,.51,.21,.23,0,(rng()-.5)*.16)
     for(const off of [-1,0,1])box(cream,x+s*.31+off*.105,h+.224,u,.027,.014,.116,0,.24)
    }
   }
   for(const s of [-1,1])box(wood,x+s*.62,h+.034,z,.061,.14,d)
  }
  for(const s of [-1,1])box(wood,x,1.09,z+s*3.13,w,2.18,.12)
  box(wood,x,2.18,z,1.36,.15,d)
  lit(cream,x,2.084,z,1.16,.031,d-.24)
 }else if(type==='produce'){
  for(let j=-2;j<=2;j++){
   const v=z+j*1.27
   box(wood,x,.52,v,w,1.02,1.24)
   box(0x444632,x,1.031,v,w-.12,.063,1.12)
   for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
    const size=.19+rng()*.044
    fruit([0xf3832d,0x9cbd56,0xbe382b,0xe7cd49,0x56894b][j+2],x+a*.211,1.158+rng()*.052,v+b*.211,size,.208,size)
   }
   for(const s of [-1,1])box(cream,x+s*.61,.94,v,.06,.133,.45)
  }
 }else if(type==='clothes'){
  box(wood,x,.11,z,w,.18,d)
  for(const s of [-1,1])steelLeg(x,z+s*(d/2-.12),1.89)
  box(steel,x,1.86,z,.052,.061,d)
  for(let j=0;j<21;j++){
   const color=packs[Math.floor(j/3)%packs.length],v=z-d*.45+j*d*.045
   box(steel,x,1.75,v,.031,.18,.039)
   box(color,x,1.19,v,.58,.96,.14)
   for(const s of [-1,1])box(color,x+s*.35,1.44,v,.182,.46,.165,s*.27)
  }
 }else if(type==='devices'){
  box(white,x,.48,z,w,.91,d)
  box(oak,x,.97,z,w+.06,.11,d)
  for(let i=-2;i<=2;i++)for(const s of [-1,1]){
   const v=z+i*1.09
   box(ink,x+s*.34,1.076,v,.48,.049,.74)
   box(ink,x+s*.11,1.282,v,.05,.52,.76,s*.1)
   lit([0x6987c7,0x48867e,0xf0b552][(i+2)%3],x+s*.141,1.28,v,.018,.461,.688,s*.1)
  }
 }else{
  box(ink,x,.96,z,.112,1.9,d)
  const health=room.kind==='health'
  for(let i=0;i<5;i++){
   const y=.18+.435*i
   box(white,x,y,z,w,.046,d)
   for(const s of [-1,1]){
    box(i===4?paint:steel,x+s*w/2,y,z,.055,.086,d)
    if(i===4)continue
    for(let j=0;j<20;j++){
     const v=z+d*((j+.5)/20-.5),h=.23+rng()*.15
     const color=packs[(Math.floor(j/4)+i)%packs.length],u=x+s*(w/2-.213)
     box(health?white:color,u,y+h/2+.032,v,.372,h,d/22)
     box(health?color:cream,u+s*.19,y+h*.63,v,.023,h*.36,d/24)
     if(j%4===0)box(cream,x+s*(w/2+.03),y,v,.025,.093,.234)
    }
   }
  }
 }
}

function departments(kit,room){
 const {box,lit,sign}=kit,{width:w,length:l,kind,place}=room
 const [paint]=colors(place)
 const large=kind==='market',food=kind==='food'
 const lines={
  market:['ХЛЯБ И ПЕЧИВА','ПЛОДОВЕ И ЗЕЛЕНЧУЦИ','МЛЕЧНИ ПРОДУКТИ','НАПИТКИ'],
  food:['ПОРЪЧКИ','МЕНЮ','НАПИТКИ','ПОЛУЧАВАНЕ'],tech:['ТЕЛЕФОНИ','КОМПЮТРИ'],
  health:['ГРИЖА','ЗДРАВЕ'],fashion:['КОЛЕКЦИЯ','АКСЕСОАРИ'],grocer:['ХРАНИ','НАПИТКИ']
 }[kind]||[]
 for(const [i,name] of lines.entries()){
  const x=food?(1.5-i)*3.42:((i%2)?-1:1)*(large?4.7:3.72),z=food?13.55:i<2?9.72:17.44
  for(const s of [-1,1])box(steel,x+s*1.16,large?4.7:4.05,z,.033,large?2.21:.91,.033)
  box(ink,x,3.31,z,food?3.14:4.18,.69,.131)
  sign(name,x,3.31,z-.071,food?3.06:4.12,.66,pi)
  sign('↑    КАСИ',x,3.31,z+.071,food?3.06:4.12,.66)
 }
 if(large||kind==='grocer'||kind==='health'||kind==='food'){
  // Backlit cold cases and the counter display.
  for(let i=0;i<(large?14:10);i++){
   const x=(i-(large?6.5:4.5))*1.36
   box(ink,x,1.36,l-.42,1.35,2.72,.74)
   lit(0xd8f4fa,x,1.56,l-.81,1.24,2.04,.068)
   box(paint,x,.326,l-.84,1.32,.39,.09)
   for(let k=0;k<4;k++){
    box(steel,x,.546+k*.48,l-.96,1.32,.057,.27)
    for(let j=0;j<5;j++)box(packs[(i+k)%8],x+(j-2)*.24,.74+k*.48,l-.94,.18,.31,.16)
   }
   box(steel,x+.57,1.51,l-1.11,.059,.88,.056)
   kit.glass(0xa1cbde,x,1.58,l-1.07,1.28,2.13,.054)
  }
 }
}

function build(room){
 if(room.kind==='casino')return casinoRoom(room)
 const kit=interior(),rng=rand(718+room.place.site.id.length)
 kit.fruit=batch(kit.scene,new T.MeshLambertMaterial(),new T.SphereGeometry(.5,8,6))
 const doors=shell(kit,room)
 if(room.kind==='mall')gallery(kit,room)
 for(const f of room.fixtures)if(f.type!=='wall')furniture(kit,f,rng,room)
 if(room.kind!=='mall')departments(kit,room)
 kit.fruit.end();kit.end()
 return {scene:kit.scene,doors}
}

// Only the current room owns GPU resources. The same people are reparented
// before disposal so their skinned geometry and shared clothing stay valid.
export function retailScene(renderer,reduced,person){
 const camera=new T.PerspectiveCamera(60,1,.045,150)
 const hero=walker(0,false,person),others=[walker(39,true),walker(27),walker(42,true)]
 let current,active
 return (room,t)=>{
  const old=active
  if(current!==room){active=room.kind==='bazaar'?courtyard(room):room.personal?suite(room):build(room);current=room}
  const {scene,doors}=active
  camera.aspect=innerWidth/innerHeight
  hero(scene,room.x,0,room.z,room.yaw,t,room.speed)
  const mall=room.kind==='mall',large=room.kind==='market'
  for(const [i,draw] of others.entries()){
   if(room.kind==='bazaar'){
    const a=1.1*(i+1)+(reduced?0:t*.39)
    const x=i===0?0:i===1?4.56:-1.98
    const z=i===0?16.13:i===1?7.34:8.36+Math.sin(a)*3.95
    draw(scene,x,0,z,i===0?pi:i===1?-pi*.5:Math.cos(a)<0?pi:0,reduced?0:t,i===2&&!reduced?Math.abs(Math.cos(a))*1.4:0,Math.hypot(room.x-x,room.z-z)>.94)
    continue
   }
   if(room.personal){
    const show=!i&&Math.hypot(room.x+2.64,room.z-6.57)>.7
    draw(scene,-2.64,0,6.57,Math.atan2(room.x+2.64,room.z-6.57),reduced?0:t,0,show)
    continue
   }
   const a=i*2.6+(reduced?0:t*(mall?2.45/room.length:.18)),pace=reduced?0:Math.cos(a)
   const x=(i===1?-1:1)*(mall?5.09:large?3.86:3.74)
   const z=mall?room.length*.5+Math.sin(a)*(room.length/2-5):large?14.8+Math.sin(a)*7:7.67+i*2.45
   const visible=(mall||large||i<2)&&!blocked(room,x,z)&&Math.hypot(room.x-x,room.z-z)>1.21
   draw(scene,x,0,z,mall||large?pace<0?pi:0:room.kind==='casino'?Math.sign(x)*1.48:-1.45,reduced?0:t,mall||large?Math.abs(pace)*1.25:0,visible)
  }
  if(old&&old!==active)old.scene.traverse(obj=>{
   if(obj.isInstancedMesh)obj.dispose()
   obj.geometry?.dispose();obj.material?.map?.dispose();obj.material?.aoMap?.dispose();obj.material?.dispose()
  })
  for(const {s,g} of doors)g.position.x=s*1.48*clamp((3.28-Math.hypot(room.x,room.z))*.64,0,1)
  follow(camera,room,(x,z)=>blocked(room,x,z,.18))
  camera.updateProjectionMatrix()
  renderer.setRenderTarget(null);renderer.render(scene,camera)
 }
}
