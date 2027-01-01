import * as T from '../wreckshift/vendor/three.module.min.js'
import {roomLight} from './room-light.js?v=finish1'
import {clamp,dist,walk,rand} from './world.js'
import {interior,interiorKit,walker,follow,batch} from './indoor-kit.js?v=finish1'
import {decorate,paving,finish} from './finishes.js?v=finish1'
import {kilim,windows,landings,study,entryway,library,controller,television,kitchen,bedroom} from './household.js?v=playhome1'
import {H,TOP,FRONT,BACK,DOOR,frontDoor,footing} from './residence.js?v=playhome1'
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
 group.add(paving)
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
 return (home,p,hidden)=>{
  if(current!==home){
   current=home
   path=home?frontWalk(frontDoor(home),city):null
   if(path){
    group.position.set(path.x,0,path.z);group.rotation.y=path.yaw
    paving.visible=path.length>.75
    paving.scale.set(path.half,1,Math.max(.1,path.length))
   }
  }
  group.visible=!!home&&!hidden&&Math.hypot(p.x-home.door[0],p.z-home.door[1])<110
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
  chips(0xb6aaa0,-3.15,y-.09,6.05,3.3,.18,3.1)
  chips(0xb6aaa0,2.75,y-.09,6.05,2.5,.18,3.1)
  chips(0xb6aaa0,-.4,y-.09,8.6,8.8,.18,2)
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
  for(const side of [-1,1]){
   const z=side<0?FRONT:BACK
   steel(iron,0,y+2.93,z,3.28,.88,.15)
   if(f===1||f===2)steel(0x758289,0,y+1.29,z,3,2.58,.11)
   for(const s of [-1,1]){
    steel(iron,s*1.52,y+1.28,z,.29,2.55,.19)
    steel(0x78838b,s*1.59,y+1.62,6.05,.16,H,3.11)
   }
   sign((f||'П')+'   ·   '+(f===3?'↓ ПАРТЕР':'↑ ЕТАЖ 3'),0,y+2.78,z+side*.119,2.54,.4,side<0?pi:0,'#1c3734','#ffd87d')
  }
  // Stair and street signs can be read from either direction of travel.
  paint(teal,3.15,y+2.86,3.84,2.54,.48,.14)
  sign('← СТЪЛБИ',3.15,y+2.86,3.76,2.5,.43,pi,'#1b4e47')
  sign(f?'ЕТАЖ '+f:'↓ УЛИЦА',0,y+2.92,.14,2.52,.42)
  sign('  '+(f||'П')+'  ',6.23,y+1.88,.14,1.17,.82,0,'#23554e')
  for(const x of [-2.7,0,5.8])lit(0xfff0cf,x,y+3.1,1.78,1.29,.061,.32)
  for(const [x,w] of [[-3.09,3.47],[2.65,2.62]]){
   paint(cream,x,y+1.68,DOOR,w,H,.16)
   paint(teal,x,y+.69,DOOR-.1,w,1.38,.05)
  }
  if(f!==3)paint(cream,0,y+1.68,DOOR,2.8,H,.18)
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
 kit.chips(0x515962,0,-.082,6.05,3.05,.16,3.15)
 b(iron,0,2.86,6.05,3.05,.13,3.1)
 lit(0xffefcb,0,2.77,6.05,2.4,.035,1.93)
 for(const s of [-1,1]){
  steel(0x91968d,s*1.44,1.42,6.05,.076,2.83,3)
  tube(brass,s*1.33,1.06,6.05,.061,2.76,.061,pi/2,pi/2)
  for(const z of [4.71,7.39])steel(brass,s*1.376,1.06,z,.13,.073,.06)
  for(let i=0;i<5;i++){
   const z=4.874+i*.59
   wood(0xa17958,s*1.389,1.39,z,.037,2.53,.575)
   steel(0xc0c0b9,s*1.368,1.37,z-.293,.02,2.56,.022)
  }
  for(const h of [.106,2.683])steel(0x646965,s*1.37,h,6.05,.088,.133,2.98)
  for(let i=0;i<11;i++)b(0x27241f,s*1.355,2.396,5.63+i*.067,.026,.072,.026)
  steel(0xb1b1a9,s*1.341,1.43,5.2,.051,1.3,.27)
  for(let i=0;i<4;i++)tube(0x343032,s*1.297,1.21+.11*i,5.2,.088,.034,.088,pi/2)
  for(let i=0;i<4;i++)lit(0xffd574,s*1.277,1.21+.11*i,5.2,.012,.046,.048)
 }
 for(const z of [5.14,5.48,5.82,6.16,6.5,6.84])b(0x77705a,0,2.742,z,2.41,.03,.017)
 kit.sign('4 ЛИЦА   ·   320 кг',1.31,1.884,5.965,.836,.153,-pi/2,'#c7c2af','#363432')
 steel(0xb8b8b2,1.341,1.865,5.96,.044,.282,.89)
 kit.end()
 const leaves=[]
 const stops=[0,TOP].map(y=>{
  const shutter=new T.Group(),k=domestic(shutter)
  scene.add(shutter)
  for(const z of [FRONT,BACK]){
   k.steel(0x707a7e,0,y+1.3,z,3,2.6,.062)
   k.box(iron,0,y+1.3,z,.065,2.6,.07)
  }
  k.end()
  return {shutter,y}
 })
 for(const s of [-1,1]){
  const panel=new T.Group(),k=domestic(panel)
  cabin.add(panel)
  for(const z of [FRONT,BACK]){
   k.steel(0x939fa1,0,1.32,z,1.53,2.65,.043)
   k.box(iron,-s*.737,1.32,z,.058,2.65,.052)
   k.lit(0xffd799,-s*.67,1.28,z-.025,.019,2.55,.014)
  }
  k.end()
  leaves.push([panel,s])
 }
 return l=>{
  cabin.position.y=l.y
  for(const {shutter,y} of stops)shutter.visible=Math.abs(l.y-y)>.025
  for(const [panel,s] of leaves){
   panel.scale.x=1-l.door*.99
   panel.position.x=s*(.76+l.door*.76)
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
  paint(cream,s*5.15,y+1.68,9.6,7.77,H,.12)
  b(0x275449,s*1.27,y+1.36,9.6,.19,2.77,.27)
  for(const [z,len] of [[11.1,3],[18.35,5.3]]){
   paint(0xe4cfa8,s*5,y+1.68,z,.16,H,len)
   wood(oak,s*5,y+.094,z,.23,.18,len)
  }
  for(const z of [12.6,15.69])wood(oak,s*5,y+1.38,z,.26,2.73,.14)
  wood(oak,s*5,y+2.97,14.15,.22,.71,3.2)
  sign(s>0?'КУХНЯ':'СПАЛНЯ',s*4.86,y+2.92,14.15,1.81,.32,-s*pi/2,'#67422e')
 }
 b(teal,0,y+3,9.6,2.73,.77,.25)
 sign('АП. '+unit+'   ·   ДОБРЕ ДОШЪЛ',0,y+2.95,9.42,2.45,.42,pi,'#154b44')
 sign('АП. '+unit,0,y+2.95,9.78,.642,.169,0,'#392c21','#efd4a7')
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

export function homeScene(renderer,person,bg){
 const kit=decorate(interior(0xffe6c6),true),{scene}=kit
 stairs(kit);landings(kit,H);kit.end()
 const room=new T.Group(),glass=new T.Group(),exit=new T.Group(),door=new T.Group()
 scene.add(room,glass,exit,door)
 const pane=interiorKit(glass),street=interiorKit(exit),leaf=domestic(door)
 pane.lit(0xbad8de,0,TOP+1.54,-.15,2.52,2.25,.04);pane.end()
 street.lit(0xffedc4,0,1.31,-.23,2.58,2.68,.04);street.end()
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
 door.position.set(1.16,TOP,DOOR)
 leaf.wood(0x755136,-1.16,1.31,0,2.32,2.62,.08)
 for(const x of [-1.72,-.61]){
  leaf.wood(0x926947,x,1.55,0,.98,1.9,.12)
  leaf.wood(0x583620,x,1.49,0,.84,1.69,.13)
 }
 for(const k of [-1,1]){
  leaf.steel(0x593720,-2.19,1.04,k*.083,.108,.352,.05)
  leaf.steel(brass,-2.14,1.112,k*.14,.24,.05,.052)
  leaf.box(0x37302b,-2.19,.989,k*.111,.024,.056,.04)
  leaf.steel(0xb18a57,-1.16,1.564,k*.077,.065,.065,.022)
  leaf.box(0x30291d,-1.16,1.564,k*.094,.039,.039,.019)
 }
 for(const x of [-1.72,-.61])for(const h of [.636,1.168,2.284]){
  leaf.wood(0xaf784e,x,h,0,.944,.045,.147)
 }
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
  const [,x,z]=plan.layout.find(([item])=>item==='tv')
  screen.position.set(x-.116*plan.mirror,TOP+1.53,z)
  screen.rotation.y=-plan.mirror*pi/2
  seed=plan.seed
 }
 const lift=elevator(scene),camera=new T.PerspectiveCamera(65,1,.038,62)
 const hero=walker(0,false,person),mother=walker(34,false,null,'mother')
 const light=roomLight(renderer)
 function render(outside){
  camera.updateProjectionMatrix()
  light(scene,camera,outside)
 }
 return (p,time,shot,exterior)=>{
  furnish(p.plan)
  remote.visible=p.household.remote==='lost'
  remote.position.set(p.remote.x,TOP+p.remote.y,p.remote.z)
  screen.visible=p.household.tv
  for(const {panel,s} of streetDoors)panel.rotation.y=-s*1.52*clamp((4.3-p.z)/2.64,0,1)
  const doorOpen=clamp((3.82-Math.hypot(p.z-DOOR,p.x))/1.17,0,1)
  door.rotation.y=1.53*doorOpen
  glass.visible=!(shot?.outside&&p.y===TOP)
  exit.visible=shot?.stage!=='lobby'
  const m=p.mother
  lift(p.lift)
  hero(scene,p.x,p.y,p.z,p.yaw,time,p.speed)
  mother(scene,m.x,TOP,m.z,m.yaw,time,m.speed,p.y>=TOP-H,p.speech>0)
  camera.aspect=innerWidth/innerHeight
  if(shot){
   const [x,y,z]=shot.eye,[a,b,c]=shot.aim
   camera.position.set(x,p.y+y,z)
   camera.lookAt(a,p.y+b,c)
   camera.fov=shot.fov
   return render(shot.outside)
  }
  const confined=p.lift.trip?.rider||Math.abs(p.x)<1.17&&p.z>=FRONT&&p.z<=BACK
  follow(camera,p,(x,z)=>{
   if(confined)return Math.abs(x)>1.34||z<FRONT+.1||z>BACK-.1
   if(p.y===TOP&&doorOpen<1&&Math.abs(z-DOOR)<.26)return true
   const y=footing(p,x,z,true)
   return y===undefined||p.y-y>1.23||y-p.y>1.3
  },p.y)
  const focus=walk(p,p.look,.86)
  // Keep the speaker in frame on a narrow phone, without changing movement.
  if(camera.aspect<.94&&p.z>DOOR){
   const weight=clamp((4-dist(p,m))*.29,0,.46)*clamp(Math.cos(p.look),0,1)
   focus.x+=(m.x-p.x)*weight
  }
  const ground=footing(p,camera.position.x,camera.position.z,true)??p.y
  const underFrame=p.y===TOP&&(Math.abs(camera.position.z-DOOR)<.3||
   Math.abs(Math.abs(camera.position.x)-5)<.3)
  camera.position.y=Math.min(camera.position.y,p.y+(underFrame?2.31:confined?2.45:2.86),ground+H-.44)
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
  render(outside)
 }
}
