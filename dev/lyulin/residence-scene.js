import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp,dist,walk,rand} from './world.js'
import {interior,interiorKit,walker,follow} from './indoor-kit.js?v=inside1'
import {H,TOP,FRONT,BACK,DOOR,frontDoor,footing} from './residence.js?v=morning1'

const pi=Math.PI,teal=0x32776f,cream=0xe6d6b7,iron=0x36434b,brass=0xc89555,oak=0x904e2c
export function porch(scene){
 const group=new T.Group()
 scene.add(group)
 const kit=interiorKit(group),{box:b,lit,sign}=kit
 b(0x736d63,0,1.51,-.22,3.8,3.05,.5)
 b(0x9d9583,0,3.11,-.87,4.2,.2,2.4)
 b(iron,0,1.34,-.51,2.52,2.68,.22)
 lit(0xfbc776,0,2.98,-1.34,1.94,.04,.3)
 lit(0xffdfab,0,1.28,-.632,2.27,2.52,.012)
 b(0x44796c,0,.62,-.646,2.27,1.24,.01)
 const hinges=[]
 for(const s of [-1,1]){
  const door=new T.Group(),k=interiorKit(door)
  door.position.set(s*1.18,0,-.71)
  group.add(door);hinges.push({door,s})
  k.box(teal,-s*.58,1.29,0,1.16,2.5,.12)
  k.lit(0xffdf96,-s*.57,1.63,-.07,.92,1.37,.03)
  for(const h of [1.32,1.68,2.04])k.box(iron,-s*.57,h,-.1,.96,.04,.026)
  k.box(brass,-s*1.03,1,-.15,.064,.38,.087)
  k.end()
 }
 b(iron,-1.51,1.38,-.55,.29,.61,.12)
 for(let row=0;row<5;row++)for(let col=-1;col<=1;col++)lit(cream,-1.51+col*.068,1.54-row*.09,-.62,.043,.039,.025)
 sign('↑   У ДОМА   ·   ЕТ. 3',0,2.75,-.78,2.81,.44,pi,'#105952')
 kit.end()
 return (home,p,hidden)=>{
  group.visible=!!home&&!hidden&&Math.hypot(p.x-home.door[0],p.z-home.door[1])<110
  if(!group.visible)return
  const d=frontDoor(home)
  group.position.set(d.x,0,d.z);group.rotation.y=d.yaw
  const open=clamp((4.25-dist(d,p))/2.5,0,1)
  for(const {door,s} of hinges)door.rotation.y=-s*open*open*(3-2*open)*pi*.48
 }
}

function stairs({box:b,lit,sign,tube}){
 for(let f=0;f<=3;f++){
  const y=f*H
  // Terrazzo landings, two-tone paint, apartment numerals and glazed stairwell.
  b(0xb6aaa0,1.85,y-.09,1.5,13.3,.18,3)
  for(const side of [-1,1]){
   const x=side<0?-4.86:8.51
   b(cream,x,y+H/2,4.87,.21,H,9.95)
   b(teal,x-side*.13,y+.69,4.87,.056,1.38,9.95)
   b(iron,x-side*.15,y+1.4,4.87,.06,.055,9.95)
  }
  b(0xb6aaa0,-.4,y-.09,3.75,8.8,.18,1.5)
  // Keep the entire lift shaft clear between floors.
  b(0xb6aaa0,-3.15,y-.09,6.05,3.3,.18,3.1)
  b(0xb6aaa0,2.75,y-.09,6.05,2.5,.18,3.1)
  b(0xb6aaa0,-.4,y-.09,8.6,8.8,.18,2)
  b(cream,4,y+1.65,6.29,.19,H,6.62)
  b(teal,3.89,y+.69,6.29,.05,1.38,6.62)
  b(cream,1.85,y+2.94,0,13.28,.75,.19)
  for(const [x,w] of [[-3.01,3.64],[4.8,7.15]]){
   b(cream,x,y+1.36,0,w,2.7,.18)
   b(teal,x,y+.66,.1,w,1.32,.08)
  }
  if(f===3){
   b(teal,0,y+.34,0,2.57,.68,.22)
   b(cream,0,y+.71,.13,2.69,.084,.5)
   for(const x of [-1.17,-.76,1.19])b(iron,x,y+1.63,.02,.058,1.93,.11)
   for(const h of [.786,2.33,2.56])b(iron,0,y+h,.02,2.43,.052,.11)
   b(brass,-.76,y+1.47,.113,.04,.22,.061)
   for(const s of [-1,1]){
    tube(0xb4603e,s*.96,y+.862,.21,.23,.234,.23)
    for(let i=0;i<6;i++)b(i%2?0x3e7343:0x537734,s*.96+Math.sin(i)*.089,y+1.03+.048*Math.cos(i),.21+.047*Math.cos(i),.082,.27,.11,Math.sin(i)*.96)
   }
  }else if(f){
   lit(0xbad8de,0,y+1.35,-.1,2.55,2.64,.11)
   b(iron,0,y+1.25,0,.074,2.6,.12)
  }
  for(const side of [-1,1]){
   const z=side<0?FRONT:BACK
   b(iron,0,y+2.93,z,3.28,.88,.15)
   if(f===1||f===2)b(0x758289,0,y+1.29,z,3,2.58,.11)
   for(const s of [-1,1]){
    b(iron,s*1.52,y+1.28,z,.29,2.55,.19)
    b(0x78838b,s*1.59,y+1.62,6.05,.16,H,3.11)
   }
   sign((f||'П')+'   ·   '+(f===3?'↓ ПАРТЕР':'↑ ЕТАЖ 3'),0,y+2.78,z+side*.119,2.54,.4,side<0?pi:0,'#1c3734','#ffd87d')
  }
  // Stair and street signs can be read from either direction of travel.
  b(teal,3.15,y+2.86,3.84,2.54,.48,.14)
  sign('← СТЪЛБИ',3.15,y+2.86,3.76,2.5,.43,pi,'#1b4e47')
  sign(f?'ЕТАЖ '+f:'↓ УЛИЦА',0,y+2.92,.14,2.52,.42)
  sign('  '+(f||'П')+'  ',6.23,y+1.88,.14,1.17,.82,0,'#23554e')
  for(const x of [-2.7,0,5.8])lit(0xfff0cf,x,y+3.1,1.78,1.29,.061,.32)
  for(const [x,w] of [[-3.09,3.47],[2.65,2.62]]){
   b(cream,x,y+1.68,DOOR,w,H,.16)
   b(teal,x,y+.69,DOOR-.1,w,1.38,.05)
  }
  if(f!==3)b(cream,0,y+1.68,DOOR,2.8,H,.18)
  b(cream,6.22,y+1.68,DOOR,4.4,H,.22)
  lit(0xa6cdd5,6.16,y+1.96,9.46,3.44,2.09,.05)
  for(const x of [4.5,5.62,6.71,7.84])b(cream,x,y+1.96,9.41,.074,2.16,.057)
  if(f===3)continue
  b(0xb5aba3,6.2,y+H/2-.09,8.09,4.28,.18,2.99)
  for(const side of [-1,1]){
   const x=6.18+side*1.016
   for(let i=0;i<10;i++){
    const z=3+.36*(i+.5),h=y+H*(side<0?i+1:20-i)/20
    b(0xb8afa3,x,h-.14,z,2.07,.28,.368)
    b(0x70695e,x,h+.003,z+side*.14,2.07,.009,.038)
    tube(iron,6.18+side*.043,h+.43,z,.052,.92,.052)
   }
   b(oak,6.18+side*.043,y+H*(side<0?.25:.75)+.96,4.8,4.04,.086,.092,side*Math.atan(H/7.2),pi/2)
  }
 }
 // Close off the space below the first return flight and guard the top landing.
 b(cream,7.36,1.49,3.04,2.25,2.99,.11)
 b(0x465e5a,7.34,1.19,2.96,1.51,2.38,.074)
 sign('МАЗЕТА',7.34,1.82,2.91,1.24,.27,pi,'#233c39')
 b(brass,6.82,1,2.9,.26,.061,.071)
 b(0x827a6c,6.19,-.12,6.3,4.47,.2,6.6)
 for(let i=0;i<11;i++)tube(iron,4.21+i*.195,TOP+.48,3,.046,.99,.046)
 b(oak,5.17,TOP+.98,3,2.18,.096,.095)
 b(cream,1.81,TOP+H,4.75,13.2,.25,9.78)
 for(let row=0;row<4;row++)for(let c=0;c<5;c++){
  const z=1.2+c*.49,h=.95+row*.315
  b(0x788585,-4.59,h,z,.28,.295,.46)
  b(iron,-4.44,h+.064,z,.027,.055,.32)
  lit(cream,-4.44,h-.06,z,.03,.067,.2)
 }
}
function elevator(scene){
 const cabin=new T.Group()
 scene.add(cabin)
 const kit=interiorKit(cabin),{box:b,lit,sign}=kit
 b(0x515962,0,-.082,6.05,3.05,.16,3.15)
 b(iron,0,2.86,6.05,3.05,.13,3.1)
 lit(0xffefcb,0,2.77,6.05,2.4,.035,1.93)
 for(const s of [-1,1]){
  b(0x909a96,s*1.44,1.42,6.05,.076,2.83,3)
  b(brass,s*1.33,1.06,6.05,.09,.07,2.76)
  for(let i=0;i<4;i++)lit(0xffd574,s*1.386,1.21+.11*i,5.18,.012,.074,.071)
 }
 sign('П    1    2    3',1.398,1.97,6.03,1.7,.3,-pi/2)
 kit.end()
 const leaves=[]
 const stops=[0,TOP].map(y=>{
  const shutter=new T.Group(),k=interiorKit(shutter)
  scene.add(shutter)
  for(const z of [FRONT,BACK]){
   k.box(0x707a7e,0,y+1.3,z,3,2.6,.062)
   k.box(iron,0,y+1.3,z,.065,2.6,.07)
  }
  k.end()
  return {shutter,y}
 })
 for(const s of [-1,1]){
  const panel=new T.Group(),k=interiorKit(panel)
  cabin.add(panel)
  for(const z of [FRONT,BACK]){
   k.box(0x939fa1,0,1.32,z,1.53,2.65,.043)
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
function apartment({box:b,lit,tube,sign},plan){
 const {seed,layout,mirror,lounge,palette,unit}=plan
 const y=TOP,rng=rand(seed)
 const [wall,drape,rug,trim,cushion]=[
  [0x829b91,0x9b5142,0x97433a,0xc98968,0x529083],
  [0xb69c80,0x405e6c,0x28586a,0xe9b87f,0xb87f47],
  [0x828995,0xc79654,0x784956,0xe5a884,0x947d87],
  [0xb38c79,0x386458,0x364f47,0xd4a15b,0x987245]
 ][palette]
 const wood=[0xb9794c,0xbd8457,0xb47c50,0xc1895a,0xb88461]
 b(0x754427,0,y-.095,15.3,18,.17,11.4)
 for(let row=0;row<38;row++)for(let col=0;col<10;col++){
  const start=Math.max(-9,-9+2*col-row%2),end=Math.min(9,-7+2*col-row%2)
  if(end>start)b(wood[Math.floor(rng()*5)],(start+end)/2,y-.016,9.75+row*.3,end-start-.012,.032,.29)
 }
 b(0xf0e3c9,0,y+3.36,15.3,18,.27,11.4)
 for(const s of [-1,1]){
  b(cream,s*9,y+1.68,15.3,.16,H,11.4)
  b(cream,s*5.15,y+1.68,9.6,7.77,H,.12)
  b(0x275449,s*1.27,y+1.36,9.6,.19,2.77,.27)
  for(const [z,len] of [[11.1,3],[18.35,5.3]]){
   b(0xe4cfa8,s*5,y+1.68,z,.16,H,len)
   b(oak,s*5,y+.094,z,.23,.18,len)
  }
  for(const z of [12.6,15.69])b(oak,s*5,y+1.38,z,.26,2.73,.14)
  b(oak,s*5,y+2.97,14.15,.22,.71,3.2)
  sign(s>0?'КУХНЯ':'СПАЛНЯ',s*4.86,y+2.92,14.15,1.81,.32,-s*pi/2,'#67422e')
 }
 b(teal,0,y+3,9.6,2.73,.77,.25)
 sign('АП. '+unit+'   ·   ДОБРЕ ДОШЪЛ',0,y+2.95,9.42,2.45,.42,pi,'#154b44')
 sign('↓   АСАНСЬОР',0,y+2.95,9.78,2.45,.42)
 b(wall,0,y+1.66,21,18,H,.19)
 // Shoe rack by the threshold and a framed, two-colour mountain print.
 const side=mirror*3.13
 b(oak,side,y+.34,10.12,2.13,.68,.72)
 for(let i=0;i<6;i++)b(i<2?iron:i<4?teal:0x783c23,side-.8+i*.31,y+.762,10.15,.24,.17,.42)
 b(oak,side,y+1.95,9.72,1.95,1.36,.1)
 lit(0xe4c898,side,y+1.95,9.782,1.8,1.21,.04)
 for(let i=0;i<30;i++){
  const h=.55+.19*Math.sin(i*.22)+rng()*.12
  b(teal,side-.87+i*.06,y+1.35+h/2,9.811,.06,h,.016)
 }
 for(const u of [-6.9,-3.39,3.39,6.9]){
  lit(0xfbdca6,u,y+1.91,20.87,2.75,2.14,.033)
  for(let i=0;i<6;i++){
   const h=rng()*1.23+.46,x=u-1.11+i*.446
   lit(i%2?0xa89794:0x848692,x,y+.82+h/2,20.84,.439,h,.032)
   for(let j=0;j<h-.27;j+=.26)lit(rng()<.72?0x545e68:0xffefb5,x,y+1+j,20.81,.2,.13,.021)
  }
  for(const k of [-1,0,1])b(0xf4e4cb,u+k*1.35,y+1.89,20.76,.083,2.29,.087)
  for(const k of [.8,2.53,3.02])b(cream,u,y+k,20.76,2.82,.094,.1)
  b(cream,u,y+.78,20.6,2.92,.1,.36)
  for(const s of [-1,1])for(let i=0;i<4;i++)tube(i%2?drape:trim,u+s*(1.09+i*.106),y+1.62,20.45,.172,3,.18)
 }
 // Wool rug, reading light and enamel pendant lights.
 const center=16.56+lounge
 b(rug,0,y+.013,center,7,.025,4.71)
 b(trim,0,y+.029,center,6.66,.018,4.35)
 b(rug,0,y+.041,center,6.47,.012,4.17)
 for(let i=-5;i<=5;i++)for(const s of [-1,1])b(0xe5ae75,i*.55,y+.052,center+1.71*s,.31,.009,.31,0,pi/4)
 for(const x of [-7,-2.36*mirror,6.52]){
  tube(iron,x,y+3,15,.029,.59,.029)
  tube(teal,x,y+2.74,15,.67,.23,.67)
  tube(0xffdf96,x,y+2.62,15,.61,.08,.61)
  lit(0xffefc3,x,y+2.56,15,.32,.045,.31)
 }
 for(const [item,x,z,w,d] of layout){
  const block=(color,h,height,width=w,depth=d)=>b(color,x,y+h,z,width,height,depth)
  if(item==='sofa'){
   block(0x27514c,.31,.48)
   b(cushion,x-.56*mirror,y+.75,z,.39,1.07,d)
   for(let i=-1;i<2;i++)b(cushion,x+.12*mirror,y+.59,z+i*1.37,1.1,.22,1.33)
   for(const s of [-1,1]){
    b(0x315e53,x,y+.62,z+s*2.08,w,.71,.31)
    b(s>0?trim:0xe9c186,x-.18*mirror,y+.95,z+s*1.44,.36,.63,.66,.28)
   }
  }else if(item==='desk'||item==='table'||item==='dining'){
   const h=item==='table'?.57:.84
   block(oak,h,.113)
   for(const a of [-1,1])for(const c of [-1,1])b(0x593523,x+a*(w/2-.121),y+h/2,z+c*(d/2-.13),.089,h,.089)
   tube(cream,x+.23,y+h+.143,z-.38,.14,.204,.14)
   if(item==='desk'){
    block(iron,1.22,.56,1.19,.084)
    lit(0x214052,x,y+1.23,z-.046,1.1,.48,.014)
    for(let i=0;i<5;i++)lit(0x7ce0cb,x-.36+i*.18,y+1.1+i*.032,z-.056,.12,i*.064+.1,.008)
    b(0xe6e1d4,x+.92,y+.954,z,.5,.13,.77,0,.2)
    b(0xb28152,0,y+2.14,20.8,3.15,1.83,.07)
    for(let i=0;i<7;i++)b(i%2?cream:0xffdf86,-1.23+i*.41,y+1.94+rng()*.23,20.74,.35,.55,.033,rng()*.26)
    sign('МОИТЕ РАЗСЛЕДВАНИЯ',0,y+2.8,20.72,2.95,.36,pi)
   }else{
    tube(teal,x,y+h+.14,z,.53,.14,.53)
    for(let i=0;i<6;i++)tube(i%2?0xef7621:0xdd3f26,x+Math.sin(i)*.138,y+h+.247,z+Math.cos(i)*.138,.16,.135,.16)
   }
  }else if(item==='bed'){
   block(oak,.33,.51);block(cream,.64,.24)
   b(0x426576,x,y+.79,z-.41,w+.06,.111,d-.8)
   for(const s of [-1,1])b(0xfaf0d4,x+s*.61,y+.86,z+1.29,1.11,.25,.6)
  }else if(item==='stove'){
   block(0x62887d,.46,.91);block(cream,.95,.084);block(0xe3c6a0,2.33,1.02,.71)
   for(let i=0;i<8;i++)b(0x957857,x-.53,y+.51,z-3.49+i,.015,.83,.03)
   for(const a of [-.21,.21])for(const c of [-.24,.24])tube(iron,x+a,y+1,z+c,.384,.027,.384)
   tube(0xcf4627,x,y+1.16,z-1.3,.45,.32,.45)
  }else if(item==='tv'){
   block(oak,.33,.63)
   b(iron,x,y+1.52,z,.17,1.5,2.58)
   b(0x213337,x-.092*mirror,y+1.53,z,.04,1.37,2.44)
  }else if(item==='books'){
   block(0x71442d,1.3,2.6)
   for(let j=0;j<4;j++)for(let i=0;i<15;i++)b([teal,iron,cream,brass][(i+j)%4],x-1.12+.16*i,y+.35+.57*j,z+.4,.138,.42,.18)
  }else{
   block(item==='fridge'?0xafbdb6:oak,1.21,2.42)
   b(brass,x,y+1.25,z+(item==='fridge'?-1:1)*d/2,.095,.48,.11)
  }
 }
}

export function homeScene(renderer,person){
 const kit=interior(0xffe6c6),{scene}=kit
 stairs(kit);kit.end()
 const room=new T.Group(),glass=new T.Group(),exit=new T.Group(),door=new T.Group()
 scene.add(room,glass,exit,door)
 const pane=interiorKit(glass),street=interiorKit(exit),leaf=interiorKit(door)
 pane.lit(0xbad8de,0,TOP+1.54,-.15,2.52,2.25,.04);pane.end()
 street.lit(0xffedc4,0,1.31,-.23,2.58,2.68,.04);street.end()
 const streetDoors=[-1,1].map(s=>{
  const panel=new T.Group(),k=interiorKit(panel)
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
 leaf.box(0x23584f,-1.16,1.31,0,2.32,2.62,.08)
 for(const x of [-1.72,-.61]){
  leaf.box(teal,x,1.55,0,.98,1.9,.12)
  leaf.box(0x154b44,x,1.49,0,.84,1.69,.13)
 }
 leaf.box(brass,-2.16,1.11,0,.24,.055,.27)
 leaf.end()
 let seed
 function furnish(plan){
  if(plan.seed===seed)return
  for(const mesh of room.children){
   mesh.dispose?.();mesh.geometry.dispose()
   mesh.material.map?.dispose();mesh.material.dispose()
  }
  room.clear()
  const furniture=interiorKit(room)
  apartment(furniture,plan);furniture.end()
  seed=plan.seed
 }
 const lift=elevator(scene),camera=new T.PerspectiveCamera(65,1,.038,62)
 const hero=walker(0,false,person),mother=walker(34,false,null,'mother')
 function render(outside){
  camera.updateProjectionMatrix()
  const background=scene.background,clear=renderer.autoClear
  renderer.setRenderTarget(null)
  if(outside){
   scene.background=null
   renderer.autoClear=false
   renderer.clearDepth()
  }
  try{renderer.render(scene,camera)}
  finally{scene.background=background;renderer.autoClear=clear}
 }
 return (p,time,shot,exterior)=>{
  furnish(p.plan)
  for(const {panel,s} of streetDoors)panel.rotation.y=-s*1.52*clamp((4.3-p.z)/2.64,0,1)
  door.rotation.y=1.53*clamp((3.45-Math.abs(p.z-DOOR))/1.76,0,1)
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
  camera.position.y=Math.min(camera.position.y,p.y+(confined?2.45:2.86),ground+H-.44)
  camera.lookAt(focus.x,p.y+1.22,focus.z)
  // On later visits only draw the district at the window or street door.
  const outside=exterior&&(p.y===TOP||!p.y)&&p.z<4.2&&Math.abs(p.x)<2.5&&Math.cos(p.look)<-.46
  if(outside){
   const {x,y,z}=camera.position
   glass.visible=p.y!==TOP
   exit.visible=!!p.y
   exterior({stage:p.y?'window':'lobby',eye:[x,y-p.y,z],aim:[focus.x,1.22,focus.z],fov:camera.fov})
  }
  render(outside)
 }
}
