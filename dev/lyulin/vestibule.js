import {kiosk} from './arcade.js'
import {interior,tileFloor,follow} from './indoor-kit.js'
import {wing,half,arm,arrow,aisle,ramp,inBranch} from './concourse.js'
import {clamp} from './world.js'

// The train and each pair of pavements share an accessible, short concourse.
// Architectural details are batched by finish, including the sign atlas.
export function vestibule(end){
 const kit=interior(),{box,lit,sign,scene}=kit
 const stone=0xd6cfc0,steel=0x9ca5a7,navy=0x113551,gold=0xf1ad35
 const pi=Math.PI,roof=4.18,width=wing+arm+.1
 tileFloor(scene,0,0,width*2,arm*2+.3,[143,144,141])
 box(0x44464b,0,roof+.05,0,2*width,.12,arm*2)
 for(let i=-43;i<=43;i++)box(0xb7b8b2,i*.32,roof-.045,0,.29,.085,arm*2)
 for(const x of [-10.2,-7,-4,-1.3,1.3,4,7,10.2])for(const z of [-3.6,0,3.6]){
  box(navy,x,roof-.09,z,.47,.12,3.05)
  lit(0xfff6dc,x,roof-.154,z,.37,.025,2.95)
 }
 // Walls defined by their visible axis. Drop a dark skirting course and
 // narrow aluminium joints into each bank of marble.
 function wall(x,z,w,horizontal=true){
  const block=(color,at,y,a,b,d)=>horizontal?box(color,x+at,y,z,a,b,d):box(color,x,y,z+at,d,b,a)
  block(0x918e85,0,2.1,w,4.2,.12)
  const n=Math.ceil(w/1.26),size=w/n
  for(let i=0;i<n;i++)for(let j=0;j<4;j++)block((i+j)%3?stone:0xc9c4b8,(i+.5)*size-w/2,.53+j*1.04,size-.019,1.028,.16)
  block(navy,0,.19,w,.38,.2)
  block(steel,0,.4,w,.05,.22)
  block(0x326383,0,2.92,w,.27,.19)
  block(gold,0,2.74,w,.046,.2)
 }
 const extent=wing-half
 wall(0,half,2*extent)
 wall(0,-arm,half*2)
 const rail=arm-half
 for(const s of [-1,1]){
  wall(s*half,-(arm+half)/2,rail,false)
  kiosk(kit,s*wing*.5,0,-half,0,(end.i*2+(s>0?1:0)),wing-2*half)
  box(stone,s*wing*.5,3.47,-half,wing-2*half,1.42,.16)
 }
 // Tactile guide lanes, set flush with each other at the junctions.
 function guide(x,z,len,across){
  for(const [i,t] of [[0,gold],[-1,0xffcf5a],[1,0xffcf5a]]){
   const b=i?.044:.36
   box(t,x+(across?0:i*.094),i?.021:.008,z+(across?i*.094:0),across?len:b,.012,across?b:len)
  }
 }
 guide(0,-(arm+.18)*.5,arm-.18,false)
 guide(0,0,wing*2,true)
 sign('М   ОБРАТНО КЪМ ПЕРОНА',0,2.64,-arm+.13,3.88,.63,0,'#1c5783')
 for(const w of end.wings){
  const s=w.side,x=s*wing,angle=-s*pi*.5
  const forward=w.doors.some(d=>d.route.dx)
  wall(x+s*(forward?arm:half),0,half*2,false)
  if(forward){
   guide(x+s*(arm-.02)*.5,0,arm-.02,true)
   for(const k of [-1,1])wall(x+s*(arm+half)/2,k*half,rail)
  }
  for(const k of [-1,1]){
   const open=w.doors.some(d=>d.route.dz===k)
   wall(x,k*(open?arm:half),half*2)
   if(!open)continue
   guide(x,k*(arm+.18)*.5,arm-.18,false)
   for(const j of [-1,1])wall(x+j*half,k*(arm+half)/2,rail,false)
  }
  // Directions as seen on arrival from the platform, then from each side.
  const heading=s>0?'←   '+w.label:w.label+'   →'
  const center=2.86*s
  sign(heading,center,2.17,half-.13,4.2,.86,pi,'#ffc844','#162a3d')
  sign(w.street,center,1.38,half-.13,4.2,.62,pi)
  const tip=w.doors.map(d=>arrow(d.route.branch)+' '+d.ref+(d.label.includes(' · ')?' '+d.label.split(' · ')[1]:'')).join('     ')
  box(navy,x-s*2.39,3.36,0,.16,.76,4.12)
  sign(tip,x-s*2.49,3.36,0,4,.65,angle,'#ffca44','#142438')
  for(const j of [-1,1])box(steel,x-s*2.39,3.81,1.65*j,.06,.75,.06)
  for(const d of w.doors){
   const a=d.route,{dx,dz}=a,angle=Math.atan2(-dx,-dz)
   const part=(paint,k,l,y,u,v,b,draw=box)=>draw(paint,x+dx*k+dz*l,y,dz*k-dx*l,dx?b:u,v,dx?u:b)
   // Ascending steps with brass nosings, rounded balustrades and daylight.
   for(let i=0;i<8;i++){
    const at=3.25+i*.32,h=(i+1)*.142
    part(0x948e83,at,0,h*.5,4.07,h,.32)
    part(i?0xd4cbb4:gold,at-.123,0,h+.009,4.07,.02,.062)
    for(const j of [-1,1])part(steel,at,j*1.89,h+.93,.075,.075,.32)
   }
   part(0xffedd2,arm-.13,0,1.67,3.86,2.79,.038,lit)
   sign(d.label,a.x-.17*dx,3.33,a.z-.17*dz,3.89,.63,angle,'#ffcb48','#132539')
   sign(d.source?.model?'Игрови изход':!d.route.branch?'Допълнителен изход':d.street,a.x-.18*dx,2.66,a.z-.18*dz,3.86,.52,angle)
  }
 }
 sign('ИЗХОДИ',0,3.45,half-.14,4.08,.65,pi)
 sign('МЕТРО',0,1.79,half-.14,1.32,.52,pi,'#1563af','#ffffff')
 kit.end()
 return scene
}

export function drawLobby(renderer,camera,hero,scene,p,t,riders,reduced){
 const d=inBranch(p),y=d?clamp((ramp(d.route,p)-3.08)*.444,0,1.14):0
 hero(scene,p.x,y,p.z,p.yaw,t,p.speed)
 follow(camera,p,(x,z)=>!aisle(p.end,x,z,.17),y)
 // Borrow the station cast while the platform is out of sight. Two cross
 // each way, two pause at the counters and one heads for the train.
 for(const [i,draw] of riders.entries()){
  const dir=i%2?1:-1
  const speed=reduced||i===4||i===5?0:1.28
  const at=t*speed
  let x,z,yaw,rise=0
  if(i<4){
   // Round both corners instead of jumping between perpendicular lanes.
   const length=2*(wing+arm-.25)
   const u=(at+i*length/4)%length-arm+.8,v=u-2*wing
   const corner=q=>q<-.9?0:q>.9?q:(q+.9)**2/3.6
   const offset=corner(u)-corner(v)
   const dx=clamp((u+.9)/1.8,0,1)-clamp((v+.9)/1.8,0,1)
   x=dir*(offset-wing+.43)
   z=dir*(u-offset-.55)
   yaw=Math.atan2(dir*dx,dir*(1-dx))
   rise=clamp((Math.abs(z)-3.08)*.444,0,1.14)
  }else if(i<6){
   x=dir*4.44;z=-1.52;yaw=Math.PI
  }else{
   const step=at%13.2
   x=step<6.6?.7:-.7;z=1-Math.min(step,13.2-step);yaw=step<6.6?Math.PI:0
  }
  const visible=Math.hypot(x-p.x,z-p.z)>.72&&Math.hypot(x-camera.position.x,z-camera.position.z)>1.11
  draw(scene,x,rise,z,yaw,reduced?0:t,speed,visible)
 }
 camera.updateProjectionMatrix()
 renderer.setRenderTarget(null)
 renderer.render(scene,camera)
}
