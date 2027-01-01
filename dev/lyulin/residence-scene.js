import * as T from '../wreckshift/vendor/three.module.min.js'
import {roomLight} from './room-light.js?v=street30'
import {clamp,dist,walk,rand} from './world.js'
import {interior,interiorKit,walker,follow,batch} from './indoor-kit.js?v=links51'
import {decorate,paving,finish} from './finishes.js?v=links51'
import {kilim,windows,landings,study,entryway,library,controller,television,kitchen,bedroom} from './household.js?v=links51'
import {H,TOP,FRONT,BACK,DOOR,JAMB,CAB,flatDoorAngle,frontDoor,footing} from './residence.js?v=real1'
import {frontWalk} from './gardens.js?v=entry1'

const pi=Math.PI,teal=0x608580,cream=0xf2e5ce,iron=0x42494b,brass=0xc89555,oak=0x9a613d
function domestic(group){return decorate(interiorKit(group),true)}
export function porch(scene,city){
 const group=new T.Group()
 scene.add(group)
 const kit=decorate(interiorKit(group)),{box:b,lit,sign}=kit
 kit.paint(0xaea797,0,1.51,-.22,3.8,3.05,.5)
 kit.chips(0x9d9583,0,3.11,-.87,4.2,.2,2.4)
 for(let i=0;i<5;i++)kit.chips(0x969388,1.617, .314+i*.601,-.486,.53,.589,.044)
 for(const s of [-1,1])kit.steel(0x666762,1.79*s,1.56,-.564,.035,3.15,.058)
 // Mount the home sign on the front fascia. Some surveyed entrances
 // already have a block number on the shorter canopy over their doors.
 b(iron,0,3.107,-2.066,4.26,.405,.065)
 b(0x79766d,0,3.286,-2.104,4.27,.055,.014)
 b(iron,0,1.34,-.51,2.52,2.68,.22)
 lit(0xfbc776,0,2.98,-1.34,1.94,.04,.3)
 // Recessed glimpse of the lobby while the exterior doors swing open.
 kit.paint(0xe4d2ad,0,1.28,-.632,2.27,2.52,.012)
 kit.paint(0x50746e,0,.62,-.644,2.27,1.24,.01)
 kit.steel(0x414a49,0,1.24,-.651,2.26,.037,.012)
 kit.steel(0x40494b,0,1.07,-.656,1.42,2.12,.012)
 for(const s of [-1,1])kit.steel(0x969b96,.325*s,1.036,-.667,.63,2.02,.012)
 kit.steel(0x292f30,0,2.208,-.651,.27,.112,.021)
 lit(0xffb375,0,2.21,-.668,.042,.063,.012)
 kit.chips(0xaca694,0,.023,-.876,2.31,.044,.54)
 b(0x47423b,0,.039,-1.47,1.7,.015,.59)
 for(let i=0;i<8;i++)b(0x332f2c,0,.049,-1.71+i*.068,1.62,.007,.024)
 const hinges=[]
 for(const s of [-1,1]){
  const door=new T.Group(),k=decorate(interiorKit(door))
  door.position.set(s*1.18,0,-.71)
  group.add(door);hinges.push({door,s})
  k.steel(teal,-s*.58,1.29,0,1.16,2.5,.12)
  k.steel(0x534e46,-s*.57,1.63,-.07,.92,1.37,.03)
  for(const h of [1.32,1.68,2.04])k.box(iron,-s*.57,h,-.1,.96,.04,.026)
  k.steel(brass,-s*1.03,1,-.15,.064,.38,.087)
  for(let i=0;i<4;i++)k.steel(0x394845,-s*.58,.22+i*.056,-.069,.68,.028,.018)
  k.end()
 }
 b(iron,-1.51,1.38,-.55,.29,.61,.12)
 for(let row=0;row<5;row++)for(let col=-1;col<=1;col++)lit(cream,-1.51+col*.068,1.54-row*.09,-.62,.043,.039,.025)
 sign('↑   У ДОМА   ·   ЕТ. 3',0,3.082,-2.112,2.23,.338,pi,'#105952')
 kit.end()
 // One instanced draw for weathered concrete panels, joints and edging.
 // The path shares the door transform, including on oblique facades.
 const paving=new T.Group(),tiles=batch(paving,finish('chips')),rng=rand(637)
 scene.add(paving)
 tiles(0x696964,0,.002,-.5,2,.026,1)
 const shades=[0xbab5a8,0xb3ada0,0xaaa799,0xc0baac,0xaea99f]
 for(let row=0;row<14;row++){
  const z=-(row+.5)/14
  for(let col=-2;col<=2;col++){
   tiles(shades[Math.floor(rng()*shades.length)],col*.36,.014+rng()*.003,z,.351,.031,.07)
  }
  for(const s of [-1,1])tiles(0x918e85,.95*s,.015,z,.095,.044,.0705)
 }
 tiles.end()
 let current,path
 return (home,p,hidden,portal=false)=>{
  if(current!==home){
   current=home
   path=home?frontWalk(frontDoor(home),city):null
   if(path){
    group.position.set(path.x,0,path.z);group.rotation.y=path.yaw
    paving.position.copy(group.position);paving.rotation.copy(group.rotation)
    paving.scale.set(path.half,1,Math.max(.1,path.length))
   }
  }
  group.visible=!!home&&!hidden&&Math.hypot(p.x-home.door[0],p.z-home.door[1])<110
  paving.visible=!!path&&path.length>.75&&(portal||group.visible)
  if(!group.visible)return path
  const open=clamp((4.25-dist(path,p))/2.5,0,1)
  for(const {door,s} of hinges)door.rotation.y=-s*open*open*(3-2*open)*pi*.48
  return path
 }
}

function stairs({box:b,lit,sign,tube,paint,wood,steel,chips}){
 for(let f=0;f<=3;f++){
  const y=f*H
  // Terrazzo landings, two-tone paint, apartment numerals and glazed stairwell.
  chips(0xb6aaa0,1.85,y-.09,1.5,13.3,.18,3)
  for(const side of [-1,1]){
   const x=side<0?-4.86:8.51
   paint(cream,x,y+H/2,4.87,.21,H,9.95)
   paint(teal,x-side*.13,y+.69,4.87,.056,1.38,9.95)
   steel(iron,x-side*.15,y+1.4,4.87,.06,.055,9.95)
  }
  chips(0xb6aaa0,-.4,y-.09,3.75,8.8,.18,1.5)
  // Keep the entire lift shaft clear between floors.
  for(const [x,w] of [[-2.9,3.8],[2.5,3]])chips(0xb6aaa0,x,y-.09,CAB,w,.18,BACK-FRONT)
  chips(0xb6aaa0,-.4,y-.09,(BACK+DOOR)/2,8.8,.18,DOOR-BACK)
  paint(cream,4,y+1.65,6.29,.19,H,6.62)
  paint(teal,3.89,y+.69,6.29,.05,1.38,6.62)
  paint(cream,1.85,y+2.94,0,13.28,.75,.19)
  for(const [x,w] of [[-3.01,3.64],[4.8,7.15]]){
   paint(cream,x,y+1.36,0,w,2.7,.18)
   paint(teal,x,y+.66,.1,w,1.32,.08)
  }
  if(f===3){
   paint(teal,0,y+.34,0,2.57,.68,.22)
   paint(cream,0,y+.71,.13,2.69,.084,.5)
   for(const x of [-1.17,-.76,1.19])steel(iron,x,y+1.63,.02,.058,1.93,.11)
   for(const h of [.786,2.33,2.56])steel(iron,0,y+h,.02,2.43,.052,.11)
   b(brass,-.76,y+1.47,.113,.04,.22,.061)
   for(const s of [-1,1]){
    tube(0xb4603e,s*.96,y+.862,.21,.23,.234,.23)
    for(let i=0;i<6;i++)b(i%2?0x3e7343:0x537734,s*.96+Math.sin(i)*.089,y+1.03+.048*Math.cos(i),.21+.047*Math.cos(i),.082,.27,.11,Math.sin(i)*.96)
   }
  }else if(f){
   lit(0xbad8de,0,y+1.35,-.1,2.55,2.64,.11)
   steel(iron,0,y+1.25,0,.074,2.6,.12)
  }
  // The lift opens only towards the stairwell. The back is a plastered
  // wall with services, leaving a separate corridor for the flats.
  for(const s of [-1,1]){
   paint(cream,s*.997,y+H/2,CAB,.17,H,BACK-FRONT+.18)
   paint(teal,s*1.092,y+.69,CAB,.04,1.38,BACK-FRONT+.19)
   paint(cream,s*.793,y+1.125,FRONT,.593,2.25,.182)
   paint(teal,s*.793,y+.69,FRONT-.098,.594,1.38,.023)
   steel(iron,s*.527,y+1.09,FRONT-.102,.063,2.18,.076)
  }
  paint(cream,0,y+H/2,BACK+.046,2.18,H,.184)
  paint(teal,0,y+.69,BACK+.152,2.18,1.38,.034)
  steel(iron,0,y+1.39,BACK+.169,2.18,.038,.037)
  wood(oak,.18,y+1.674,BACK+.191,.716,.53,.041)
  for(const k of [-1,1]){
   b(k>0?0xe9e5d7:0xdfcf9f,.18+k*.148,y+1.67,BACK+.218,.244,.381,.012)
   for(let j=0;j<7;j++)b(0x788083,.18+k*.148,y+1.79-.026*j,BACK+.226,.167-.018*(j%3),.007,.005)
  }
  tube(0x858483,-.811,y+H/2,BACK+.226,.061,H,.061)
  for(const h of [.46,2.22])steel(iron,-.811,y+h,BACK+.22,.09,.062,.105)
  lit(0xffedc1,-1.7,y+3.16,8.22,.84,.069,.203)
  paint(cream,0,y+(H+2.17)/2,FRONT,2.17,H-2.17,.186)
  steel(iron,0,y+2.174,FRONT-.1,1.124,.087,.08)
  if(f===1||f===2)steel(0x758289,0,y+1.09,FRONT,1.028,2.19,.087)
  sign((f||'П')+'   ·   '+(f===3?'↓ ПАРТЕР':'↑ ЕТАЖ 3'),0,y+2.398,FRONT-.113,1.27,.214,pi,'#1c3734','#ffd87d')
  if(f===3){
   sign('АПАРТАМЕНТИ   →',-.78,y+1.69,FRONT-.12,.53,.11,pi,'#28544f')
   sign('←   АСАНСЬОР',-1.128,y+1.64,5.83,.64,.14,-pi/2,'#28544f')
  }
  // Stair and street signs can be read from either direction of travel.
  paint(teal,3.15,y+2.86,3.84,2.54,.48,.14)
  sign('← СТЪЛБИ',3.15,y+2.86,3.76,2.5,.43,pi,'#1b4e47')
  sign(f?'ЕТАЖ '+f:'↓ УЛИЦА',0,y+2.92,.14,2.52,.42)
  sign('  '+(f||'П')+'  ',6.23,y+1.88,.14,1.17,.82,0,'#23554e')
  for(const x of [-2.7,0,5.8])lit(0xfff0cf,x,y+3.1,1.78,1.29,.061,.32)
  for(const [x,w] of [[-2.655,4.29],[2.24,3.46]]){
   paint(cream,x,y+1.68,DOOR,w,H,.16)
   paint(teal,x,y+.69,DOOR-.1,w,1.38,.05)
  }
  if(f!==3)paint(cream,0,y+1.68,DOOR,1.02,H,.18)
  for(const x of [-3.34,2.72]){
   wood(0x453731,x,y+1.066,DOOR-.129,1.08,2.132,.084)
   wood(x<0?0x865841:0x566664,x,y+1.036,DOOR-.177,.926,2.072,.043)
   for(const h of [.66,1.615])wood(0x4a3830,x,y+h,DOOR-.202,.72,.012,.014)
   steel(brass,x+.308,y+1.02,DOOR-.24,.152,.036,.089)
   tube(brass,x,y+1.5,DOOR-.211,.031,.023,.031,0,pi/2)
   b(0x47372d,x,y+.008,DOOR-.525,.85,.016,.454)
  }
  paint(cream,6.22,y+1.68,DOOR,4.4,H,.22)
  lit(0xa6cdd5,6.16,y+1.96,9.46,3.44,2.09,.05)
  for(const x of [4.5,5.62,6.71,7.84])paint(cream,x,y+1.96,9.41,.074,2.16,.057)
  if(f===3)continue
  chips(0xb5aba3,6.2,y+H/2-.09,8.09,4.28,.18,2.99)
  for(const side of [-1,1]){
   const x=6.18+side*1.016
   for(let i=0;i<10;i++){
    const z=3+.36*(i+.5),h=y+H*(side<0?i+1:20-i)/20
    chips(0xb8afa3,x,h-.14,z,2.07,.28,.368)
    b(0x70695e,x,h+.003,z+side*.14,2.07,.009,.038)
    tube(iron,6.18+side*.043,h+.43,z,.052,.92,.052)
   }
   wood(oak,6.18+side*.043,y+H*(side<0?.25:.75)+.96,4.8,4.04,.086,.092,side*Math.atan(H/7.2),pi/2)
  }
 }
 // Close off the space below the first return flight and guard the top landing.
 paint(cream,7.36,1.49,3.04,2.25,2.99,.11)
 b(0x465e5a,7.34,1.19,2.96,1.51,2.38,.074)
 sign('МАЗЕТА',7.34,1.82,2.91,1.24,.27,pi,'#233c39')
 b(brass,6.82,1,2.9,.26,.061,.071)
 b(0x827a6c,6.19,-.12,6.3,4.47,.2,6.6)
 for(let i=0;i<11;i++)tube(iron,4.21+i*.195,TOP+.48,3,.046,.99,.046)
 wood(oak,5.17,TOP+.98,3,2.18,.096,.095)
 paint(cream,1.81,TOP+H,4.75,13.2,.25,9.78)
 for(let row=0;row<4;row++)for(let c=0;c<5;c++){
  const z=1.2+c*.49,h=.95+row*.315
  steel(0x788585,-4.59,h,z,.28,.295,.46)
  steel(iron,-4.44,h+.064,z,.027,.055,.32)
  lit(cream,-4.44,h-.06,z,.03,.067,.2)
 }
}
function elevator(scene){
 const cabin=new T.Group()
 scene.add(cabin)
 const kit=domestic(cabin),{box:b,lit,steel,wood,tube}=kit
 kit.chips(0x555756,0,-.069,CAB,1.83,.139,BACK-FRONT)
 b(iron,0,2.414,CAB,1.83,.113,BACK-FRONT)
 lit(0xffefcb,0,2.334,CAB,1.34,.036,.86)
 for(const s of [-1,1]){
  steel(0x91968d,s*.858,1.18,CAB,.064,2.36,2)
  tube(brass,s*.768,.934,CAB,.039,1.66,.039,pi/2,pi/2)
  for(const z of [4.78,6.26])steel(brass,s*.79,.934,z,.103,.057,.055)
  for(let i=0;i<5;i++){
   const z=FRONT+.221+i*.397
   wood(0xa17958,s*.81,1.2,z,.031,2.18,.381)
   steel(0xc0c0b9,s*.795,1.2,z-.196,.018,2.22,.016)
  }
  for(const h of [.072,2.28])steel(0x646965,s*.81,h,CAB,.084,.132,2)
  steel(0x72787a,s*.68,1.12,FRONT+.089,.342,2.24,.043)
 }
 wood(0x805f4b,0,1.17,BACK-.1,1.66,2.34,.092)
 for(const x of [-.61,-.3,0,.3,.61])steel(0xb9b2a4,x,1.18,BACK-.15,.012,2.27,.014)
 steel(0x71777c,0,1.649,BACK-.165,1.19,.915,.025)
 steel(0xc2cec9,0,1.649,BACK-.184,1.154,.871,.021)
 steel(0x92989c,0,.913,BACK-.207,1.489,.052,.059)
 steel(0xb1b1a9,.77,1.427,5.03,.044,.847,.243)
 for(let i=0;i<4;i++){
  tube(0x343032,.737,1.183+.099*i,5.03,.065,.028,.065,pi/2)
  lit(0xffd574,.718,1.183+.099*i,5.03,.01,.03,.03)
 }
 kit.sign('4 ЛИЦА   ·   320 кг',.735,1.726,5.048,.48,.096,-pi/2,'#463c30','#fff3cd')
 kit.end()
 const leaves=[]
 const stops=[0,TOP].map(y=>{
  const shutter=new T.Group(),k=domestic(shutter)
  scene.add(shutter)
  k.steel(0x707a7e,0,y+1.086,FRONT,1.034,2.172,.055)
  k.box(iron,0,y+1.086,FRONT-.036,.028,2.172,.021)
  k.end()
  return {shutter,y}
 })
 for(const s of [-1,1]){
  const panel=new T.Group(),k=domestic(panel)
  cabin.add(panel)
  k.steel(0x939fa1,0,1.09,FRONT,.514,2.18,.041)
  k.box(iron,-s*.241,1.09,FRONT,.031,2.18,.052)
  k.lit(0xffd799,-s*.216,1.08,FRONT-.025,.009,2.14,.014)
  k.end()
  leaves.push([panel,s])
 }
 return l=>{
  cabin.position.y=l.y
  for(const {shutter,y} of stops)shutter.visible=Math.abs(l.y-y)>.025
  for(const [panel,s] of leaves){
   panel.position.x=s*(.257+l.door*.515)
  }
 }
}

// A fictional family home. The same furniture extents stop the walker and camera.
function apartment(kit,plan){
 const {scene,box:b,lit,tube,sign,wood,paint,cloth}=kit
 const {seed,layout,mirror,lounge,palette,unit}=plan
 const fruit=batch(scene,finish('enamel',true),new T.SphereGeometry(.5,16,12))
 const rim=batch(scene,finish('steel',true),new T.TorusGeometry(.081,.012,8,18))
 const vessel=batch(scene,finish('enamel',true),new T.CylinderGeometry(.56,.29,1,32,1))
 const y=TOP,rng=rand(seed)
 const [wall,drape,rug,trim,cushion]=[
  [0x829b91,0x9b5142,0x97433a,0xc98968,0x529083],
  [0xb69c80,0x405e6c,0x28586a,0xe9b87f,0xb87f47],
  [0x828995,0xc79654,0x784956,0xe5a884,0x947d87],
  [0xb38c79,0x386458,0x364f47,0xd4a15b,0x987245]
 ][palette]
 paving(scene,0,y,15.3,18,11.4,'flat',layout.map(([item,x,z,w,d])=>({kind:item,x,z,w,d})))
 paint(0xf0e3c9,0,y+3.36,15.3,18,.27,11.4)
 for(const s of [-1,1]){
  paint(cream,s*9,y+1.68,15.3,.16,H,11.4)
  paint(cream,s*4.76,y+1.68,DOOR+.091,8.48,H,.062)
  wood(0x4c392d,s*(JAMB+.035),y+1.072,DOOR,.071,2.144,.318)
  wood(oak,s*(JAMB+.035),y+1.072,DOOR+.17,.082,2.144,.033)
  for(const [z,len] of [[11.1,3],[18.35,5.3]]){
   paint(0xe4cfa8,s*5,y+1.68,z,.16,H,len)
   wood(oak,s*5,y+.094,z,.23,.18,len)
  }
  for(const z of [12.6,15.69])wood(oak,s*5,y+1.38,z,.26,2.73,.14)
  wood(oak,s*5,y+2.97,14.15,.22,.71,3.2)
  sign(s>0?'КУХНЯ':'СПАЛНЯ',s*4.86,y+2.92,14.15,1.81,.32,-s*pi/2,'#67422e')
 }
 paint(cream,0,y+(H+2.10)/2,DOOR,1.115,H-2.10,.23)
 wood(0x4c392d,0,y+2.114,DOOR,1.127,.074,.322)
 kit.steel(0xbab6a7,0,y+.016,DOOR,.985,.025,.209)
 cloth(0x513728,0,y+.009,DOOR-.55,.81,.018,.49)
 for(let row=0;row<8;row++)cloth(0x936a45,0,y+.021,DOOR-.744+.055*row,.746,.005,.037)
 kit.steel(0x504840,-.681,y+1.37,DOOR-.151,.066,.108,.038)
 lit(0xf1d88f,-.681,y+1.369,DOOR-.176,.042,.037,.018)
 sign('АП. '+unit,-.683,y+1.499,DOOR-.158,.197,.074,pi,'#453432','#fff1d2')
 // Separate reveals and sill. The world behind the curtains is the live neighbourhood.
 for(const s of [-1,1]){
  paint(wall,s*8.64,y+1.67,21,.78,H,.2)
  paint(wall,s*5.15,y+1.67,21,.81,H,.22)
  wood(oak,s*5,y+.071,20.87,.96,.142,.16)
 }
 paint(wall,0,y+1.67,21,4.1,H,.2)
 paint(wall,0,y+.391,21,18,.773,.21)
 paint(wall,0,y+3.208,21,18,.39,.2)
 for(const h of [3.15,3.192])paint(0xfff8e9,0,y+h,20.829,18,.064,.17)
 wood(0x654730,0,y+.073,20.855,18,.146,.126)
 entryway(kit,mirror*3.13,rng,fruit,vessel)
 windows(kit,drape)
 kilim(kit,plan,16.56+lounge,rug,trim)
 for(const x of [-7,-2.36*mirror,6.52]){
  tube(iron,x,y+3,15,.029,.59,.029)
  tube(teal,x,y+2.74,15,.67,.23,.67)
  tube(0xffdf96,x,y+2.62,15,.61,.08,.61)
  lit(0xffefc3,x,y+2.56,15,.32,.045,.31)
 }
 for(const [item,x,z,w,d] of layout){
  if(item==='cabinet')continue // built in entryway()
  const block=(color,h,height,width=w,depth=d,finish=wood)=>finish(color,x,y+h,z,width,height,depth)
  if(item==='sofa'){
   cloth(0x334a43,x,y+.31,z,w,.48,d)
   cloth(cushion,x-.56*mirror,y+.75,z,.39,1.07,d)
   for(let i=-1;i<2;i++)cloth(cushion,x+.12*mirror,y+.59,z+i*1.37,1.1,.22,1.33)
   for(const s of [-1,1]){
    cloth(0x315e53,x,y+.62,z+s*2.08,w,.71,.31)
    cloth(s>0?trim:0xe9c186,x-.18*mirror,y+.95,z+s*1.44,.36,.63,.66,.28)
   }
  }else if(item==='desk'||item==='table'||item==='dining'){
   const h=item==='table'?.57:.84
   block(oak,h,.113)
   for(const a of [-1,1])for(const c of [-1,1])wood(0x593523,x+a*(w/2-.121),y+h/2,z+c*(d/2-.13),.089,h,.089)
   const offset=item==='desk'?.683:.28
   tube(cream,x+offset,y+h+.143,z-.38,.141,.182,.141)
   tube(0x392215,x+offset,y+h+.237,z-.38,.116,.003,.116)
   rim(0xece6d6,x+offset+.069,y+h+.142,z-.38,.77,.78,.85)
   if(item==='desk'){
    study(kit)
   }else{
    vessel(0x54796d,x,y+h+.138,z,.53,.14,.53)
    for(let i=0;i<6;i++)fruit(i%2?0xef7621:0xdd3f26,x+Math.sin(i)*.138,y+h+.247,z+Math.cos(i)*.138,.16,.148,.158)
    fruit(0xd3a24b,x,y+h+.34,z,.183,.156,.162)
   }
  }else if(item==='bed'){
   bedroom(kit,x,z,w,d,trim)
  }else if(item==='stove'){
   kitchen(kit,x,z,w,d)
  }else if(item==='tv'){
   block(oak,.33,.63)
   b(iron,x,y+1.52,z,.17,1.5,2.58)
   b(0x213337,x-.092*mirror,y+1.53,z,.04,1.37,2.44)
  }else if(item==='books'){
   library(kit,x,z,w,d,rng)
  }else if(item==='fridge'){
   kit.enamel(0xcfd5ce,x,y+1.21,z,w,2.42,d)
   kit.steel(0x374348,x,y+.86,z+d/2,w,.026,.018)
   for(const h of [.61,1.16])kit.steel(iron,x-.52,y+h,z+d/2+.03,.045,.36,.065)
   b(cream,x+.18,y+1.82,z+d/2+.013,.256,.33,.014)
   b(0xce3b25,x+.16,y+1.965,z+d/2+.033,.063,.045,.03)
   for(let i=0;i<4;i++)b(iron,x+.16,y+1.88-i*.044,z+d/2+.024,.15,.008,.006)
  }else if(item==='wardrobe'){
   block(0x563925,1.21,2.42)
   for(const s of [-1,1]){
    wood(oak,x+s*w/4,y+1.23,z+d/2,w/2-.022,2.33,.047)
    kit.steel(brass,x+s*.095,y+1.25,z+d/2+.053,.047,.34,.065)
   }
  }
 }
 fruit.end();rim.end();vessel.end()
}

// The flat is rendered separately from the district. Reuse its real
// window frames, curtains, plants and furniture to shape the sunlight.
function windowLight(renderer,scene,light){
 const small=matchMedia('(pointer:coarse)').matches||innerWidth<750
 const sun=new T.DirectionalLight(0xffe0b0,0)
 const fill=scene.children.find(m=>m.isHemisphereLight)
 const key=scene.children.find(m=>m.isDirectionalLight)
 sun.target.position.set(0,TOP+1.35,16.75)
 sun.position.set(6.7,TOP+9.97,32.4)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(small?768:1536)
 Object.assign(sun.shadow.camera,{left:-10.7,right:10.7,top:5.1,bottom:-5.1,near:3,far:33})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.012;sun.shadow.bias=-.00015;sun.shadow.radius=2
 scene.add(sun,sun.target)
 let previous=-Infinity
 return (p,time,district)=>{
  const flat=p.y===TOP&&p.z>=DOOR-.8
  const noon=1-easeNight(district?.hour??12)
  const power=flat&&light.enabled?noon:0
  sun.intensity=power*(district?.weather>=2?.56:2.79)
  fill.color.setHex(flat?0xd4e1f4:0xfffcf5)
  fill.intensity=flat?1.57:2.1
  key.intensity=flat?1.76-.87*power:1.58
  if(!sun.shadow.map||power>0&&(time-previous>(small?.115:.065)||time<previous)){
   previous=time
   renderer.shadowMap.needsUpdate=true
  }
  return power>0?sun:null
 }
}
function easeNight(hour){
 const t=clamp((Math.abs(hour-12)-4)/3,0,1)
 return t*t*(3-2*t)
}

export function homeScene(renderer,person,bg,district){
 const kit=decorate(interior(0xffe6c6),true),{scene}=kit
 stairs(kit);landings(kit,H);kit.end()
 const room=new T.Group(),glass=new T.Group(),exit=new T.Group(),door=new T.Group()
 scene.add(room,glass,exit,door)
 const pane=interiorKit(glass),street=interiorKit(exit),leaf=domestic(door)
 pane.lit(0xbad8de,0,TOP+1.54,-.15,2.52,2.25,.04);pane.end()
 street.lit(0xffedc4,0,1.31,-.23,2.58,2.68,.04);street.end()
 // A solid sill and an exterior apron bridge the two depth buffers.
 const sill=domestic(scene)
 sill.chips(0x887d70,0,-.076,-.54,2.5,.15,1.15)
 sill.steel(0x95897b,0,.005,-.025,2.39,.012,.14)
 for(const x of [-.61,0,.61])sill.box(0x56514b,x,0,-.58,.008,.003,1.04)
 sill.end()
 const streetDoors=[-1,1].map(s=>{
  const panel=new T.Group(),k=domestic(panel)
  scene.add(panel);panel.position.set(s*1.17,0,.03)
  k.box(teal,-s*.58,.35,0,1.16,.7,.1)
  k.glass(0xc3ebee,-s*.58,1.58,0,1.08,1.76,.04)
  for(const x of [0,-1.12*s])k.box(iron,x,1.31,0,.09,2.62,.11)
  for(const y of [.7,1.29,1.74,2.5])k.box(teal,-s*.58,y,0,1.16,.068,.115)
  k.box(brass,-s*1.04,1.04,.1,.047,.39,.118)
  k.end()
  return {s,panel}
 })
 // One inward-opening leaf, hinged at its edge. Model the lever, escutcheon,
 // peephole and raised panels on the same transform as the timber.
 door.position.set(JAMB,TOP,DOOR+.084)
 leaf.wood(0x67432e,-JAMB,1.054,0,JAMB*2-.014,2.045,.056)
 for(const s of [-1,1]){
  for(const [h,height] of [[.498,.711],[1.477,.924]]){
   leaf.wood(0x563925,-JAMB,h,s*.03,.759,height,.014)
   leaf.wood(0x885e42,-JAMB,h,s*.037,.723,height-.039,.018)
   leaf.wood(0x795237,-JAMB,h,s*.041,.661,height-.098,.019)
  }
  leaf.steel(0x473528,-.881,1.004,s*.045,.059,.207,.04)
  leaf.steel(brass,-.88,1.048,s*.073,.034,.033,.055)
  leaf.steel(brass,-.824,1.048,s*.101,.145,.024,.027)
  leaf.box(0x252326,-.88,.958,s*.068,.012,.027,.014)
  leaf.steel(brass,-JAMB,1.548,s*.052,.035,.035,.019)
  leaf.box(0x24201d,-JAMB,1.548,s*.064,.019,.019,.009)
 }
 for(const h of [.235,1.05,1.85])leaf.tube(brass,-.005,h,.051,.028,.098,.028)
 leaf.end()
 const remote=controller(scene),screen=television(scene,bg)
 let seed
 function furnish(plan){
  if(plan.seed===seed)return
  for(const mesh of room.children){
   mesh.dispose?.();mesh.geometry.dispose()
   mesh.material.map?.dispose();mesh.material.dispose()
  }
  room.clear()
  const furniture=domestic(room)
  apartment(furniture,plan);furniture.end()
  for(const mesh of room.children)if(mesh.isMesh&&!mesh.material.transparent){
   mesh.castShadow=true
   mesh.receiveShadow=true
  }
  const [,x,z]=plan.layout.find(([item])=>item==='tv')
  screen.position.set(x-.116*plan.mirror,TOP+1.53,z)
  screen.rotation.y=-plan.mirror*pi/2
  seed=plan.seed
 }
 const lift=elevator(scene),camera=new T.PerspectiveCamera(65,1,.038,62)
 const hero=walker(0,false,person),mother=walker(34,false,null,'mother')
 const light=roomLight(renderer),illuminate=windowLight(renderer,scene,light)
 function render(p,time,outside){
  camera.updateProjectionMatrix()
  // The live street behind the curtains draws first. It shares the renderer
  // and consumes its shadow refresh flag, so only request ours afterwards.
  const refresh=renderer.shadowMap.needsUpdate
  const sun=illuminate(p,time,district)
  try{light(scene,camera,outside,sun)}finally{renderer.shadowMap.needsUpdate=refresh}
 }
 return (p,time,shot,exterior)=>{
  furnish(p.plan)
  remote.visible=p.household.remote==='lost'
  remote.position.set(p.remote.x,TOP+p.remote.y,p.remote.z)
  screen.visible=p.household.tv
  for(const {panel,s} of streetDoors)panel.rotation.y=-s*1.52*clamp((4.3-p.z)/2.64,0,1)
  door.rotation.y=flatDoorAngle(p)
  glass.visible=!(shot?.outside&&p.y===TOP)
  exit.visible=shot?.stage!=='lobby'
  const m=p.mother
  lift(p.lift)
  hero(scene,p.x,p.y,p.z,p.yaw,time,p.speed,true,false,p.exitGait==null?null:{gait:p.exitGait})
  mother(scene,m.x,TOP,m.z,m.yaw,time,m.speed,p.y>=TOP-H,p.speech>0)
  camera.aspect=innerWidth/innerHeight
  if(shot){
   const [x,y,z]=shot.eye,[a,b,c]=shot.aim
   camera.position.set(x,p.y+y,z)
   camera.lookAt(a,p.y+b,c)
   camera.fov=shot.fov
   return render(p,time,shot.outside)
  }
  const confined=p.lift.trip?.rider||Math.abs(p.x)<.61&&p.z>=FRONT&&p.z<=BACK
  follow(camera,p,(x,z)=>{
   if(confined)return Math.abs(x)>.68||z<FRONT+.18||z>BACK-.32
   if(p.y===TOP&&door.rotation.y<1.53&&Math.abs(z-DOOR)<.26)return true
   const y=footing(p,x,z,true)
   return y===undefined||p.y-y>1.23||y-p.y>1.3
  },p.y)
  const focus=walk(p,p.look,.86)
  // Keep the speaker in frame on a narrow phone, without changing movement.
  if(camera.aspect<.94&&p.z>DOOR){
   const weight=clamp((4-dist(p,m))*.29,0,.46)*clamp(Math.cos(p.look),0,1)
   focus.x+=(m.x-p.x)*weight
  }
  // Inside the lift the floor travels continuously with the cabin.
  // Snapping to a landing here drops the camera at every half-storey.
  const ground=confined?p.y:footing(p,camera.position.x,camera.position.z,true)??p.y
  const underFrame=p.y===TOP&&(Math.abs(camera.position.z-DOOR)<.3||
   Math.abs(Math.abs(camera.position.x)-5)<.3)
  camera.position.y=Math.min(camera.position.y,p.y+(underFrame?1.946:2.86),ground+H-.44,confined?p.y+2.11:Infinity)
  camera.lookAt(focus.x,p.y+1.22-p.tilt,focus.z)
  // On later visits only draw the district at the window or street door.
  const livingRoom=p.y===TOP&&p.z>=DOOR&&Math.cos(p.look)>-.09
  const outside=exterior&&(livingRoom||(p.y===TOP||!p.y)&&p.z<4.2&&Math.abs(p.x)<2.5&&Math.cos(p.look)<-.46)
  if(outside){
   const {x,y,z}=camera.position
   glass.visible=p.y!==TOP
   exit.visible=!!p.y
   exterior({stage:livingRoom?'mum':p.y?'window':'lobby',eye:[x,y-p.y,z],aim:[focus.x,1.22-p.tilt,focus.z],fov:camera.fov})
  }
  render(p,time,outside)
 }
}
