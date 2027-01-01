import * as T from '../wreckshift/vendor/three.module.min.js'
import {walker} from './indoor-kit.js?v=links51'
import {clamp,dist} from './world.js'
import {flight} from './passage.js?v=links51'

// Fictional kiosks. Everything is built in a local window frame, with +Z
// looking into the pedestrian aisle and the stock recessed behind the glass.
const shops=[
 ['ЗАКУСКИ','Топла баница',0x943018,'#922f21'],
 ['ЦВЕТЯ','Букети',0x285e50,'#26574c'],
 ['КНИГИ','Нови заглавия',0x22486c,'#24466b'],
 ['КАФЕ','Еспресо',0x553229,'#59322b']
]
export function kiosk(kit,x,y,z,yaw,index,width=3.64){
 const [name,note,trim,ink]=shops[index%4]
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const at=(u,h,d)=>[x+c*u+s*d,y+h,z-s*u+c*d]
 const box=(color,u,h,d,w,b,f,draw=kit.box)=>draw(color,...at(u,h,d),w,b,f,0,yaw)
 const label=(title,u,h,d,w,b,bg=ink)=>kit.sign(title,...at(u,h,d),w,b,yaw,bg,'#fff2ca')
 const steel=0x28414a,brass=0xc5944e,milk=0xffefcf,oak=0x96673f
 const red=0xcf403c,green=0x588055,blue=0x43788c
 const tiles=[green,blue,milk,red,0xeca138,0xbb7587,0x244259]
 const round=(color,u,h,d,w,b)=>box(color,u,h,d,w,b,w,kit.tube)
 // Rear wall, deep reveals, bulkhead and twin fluorescent tubes.
 box(0xe4cda2,0,1.36,-1.34,width+.38,2.77,.14)
 for(const j of [-1,1]){
  box(trim,j*width*.5,1.36,-.62,.26,2.74,1.64)
  box(steel,j*(width*.5-.09),1.27,.083,.105,2.5,.15)
  box(brass,j*(width*.5-.12),1.23,.166,.024,2.44,.023)
  box(milk,0,2.52,-.61+j*.43,width-.22,.056,.097,kit.lit)
 }
 box(steel,0,2.69,-.61,width+.33,.24,1.66)
 box(trim,0,2.44,.123,width+.17,.52,.245)
 box(brass,0,2.19,.24,width+.14,.042,.044)
 label(name,0,2.44,.25,2.45,.43)
 for(let i=0;i<3;i++){
  const h=1.03+.438*i
  box(oak,0,h,-1.047,width-.21,.063,.48)
  box(milk,0,h+.029,-.8,width-.26,.021,.022,kit.lit)
  for(let j=0;j<13;j++){
   const u=(j-6)*.221,k=i*13+j+index
   const color=tiles[(k*13+i)%tiles.length]
   if(index===0){
    box(0xb96825,u,h+.112,-.96,.21,.128,.26)
    box(0xe6a447,u,h+.18,-.96,.15,.043,.19)
   }else if(index===1){
    if(j%2)continue
    round(0xad6741,u,h+.099,-.96,.165,.144)
    for(let n=-1;n<=1;n++){
     round(green,u+.064*n,h+.223,-.96,.041,.19)
     round(n?milk:color,u+.064*n,h+.304-.04*Math.abs(n),-.96,.097,.083)
    }
   }else{
    const b=.194+.031*(k%5)
    box(color,u,h+.037+b/2,-.945,.193,b,.165)
    box(milk,u,h+.067+b*.5,-.854,.132,.044,.023)
   }
  }
 }
 box(trim,0,.43,-.26,width-.09,.86,.63)
 box(steel,0,.079,.084,width-.12,.15,.092)
 for(let i=-6;i<=6;i++)box(0x302a29,i*.225,.45,.067,.012,.59,.017)
 box(oak,0,.87,-.25,width-.07,.095,.8)
 label(note,.26,.49,.108,1.85,.29)
 // A small till, receipt and the display specific to each shop.
 box(steel,1.13,1.03,-.21,.39,.244,.36)
 box(0x70c8b6,1.13,1.057,-.021,.285,.077,.022,kit.lit)
 box(milk,1.18,1.174,-.28,.108,.086,.02)
 if(index===0){
  for(const a of [-1.34,.73])box(steel,a,1.27,-.015,.043,.71,.041)
  box(steel,-.305,1.61,-.23,2.12,.042,.53)
  for(let j=0;j<2;j++){
   const h=.98+j*.313
   box(milk,-.31,h,-.229,2.03,.026,.44)
   for(let i=0;i<5;i++){
    const u=-1.108+.397*i
    box(j?0xdd8a34:0xf7ba4f,u,h+.083,-.22,.342,.115,.286)
    for(let l=-1;l<=1;l++)box(0xffcf77,u+.09*l,h+.144,-.22,.026,.014,.225)
   }
  }
  box(0xa6c8c0,-.31,1.266,.034,2,.61,.014,kit.glass)
 }else if(index===1){
  for(let j=0;j<4;j++){
   const u=-1.139+j*.513
   round(tiles[j+1],u,1.079,-.235,.259,.303)
   for(let i=-2;i<=2;i++){
    const h=1.37+.079*((i+9+j)%3)
    round(green,u+.069*i,(h+1.12)/2,-.23,.046,h-1.12)
    round(i%2?milk:j%2?red:0xffbc2c,u+.072*i,h,-.23,.139,.129)
   }
  }
 }else if(index===2){
  for(let j=0;j<4;j++)for(let i=0;i<4-j%2;i++){
   box(tiles[(j+3*i)%7],-1.124+j*.52,.969+i*.093,-.24,.434,.084,.37)
   box(milk,-1.124+j*.52,.969+i*.093,-.05,.402,.052,.027)
  }
 }else{
  box(steel,-.79,1.22,-.26,.94,.59,.43)
  box(0xb3b6b3,-.79,1.417,-.017,.949,.181,.07)
  for(const u of [-1.02,-.56]){
   box(steel,u,1.245,.015,.076,.156,.064)
   round(milk,u,1.075,.031,.18,.118)
  }
  for(let j=0;j<3;j++)round(j?milk:red,.016+.217*j,1.085,-.254,.166,.31)
 }
 for(const a of [-.88,.89])box(steel,a,1.57,.108,.043,1.295,.078)
 for(const a of [-1.284,1.284])box(0xa5ccde,a,1.571,.113,.717,1.237,.015,kit.glass)
}

// Keep the cast in world space when a player turns down a side passage.
// Return trips reverse at a bend instead of wrapping to the other staircase.
export function commuterPose(path,t,i,count){
 const edge=path.inner?2:flight-3,span=path.length-2*edge
 const speed=1.21+.135*(i%2)
 const phase=(t*speed/span+i/count+.24+(i%2?0:1))%2
 const dir=phase<1?1:-1
 const at=edge+span*(dir>0?phase:2-phase)
 const end=Math.min(at-edge,path.length-edge-at)
 const turn=clamp(end/1.35,0,1)
 const gap=(.55+.065*Math.sin(.63*at+i))*dir*turn
 const yaw=(dir>0?0:Math.PI)+(1-turn)*(dir>0?1:-1)*Math.PI/2
 return {at,dir,speed,gap,yaw}
}
export function commuters(scene,low,reduced){
 const group=new T.Group()
 scene.add(group)
 let draw
 return (trip,t,eye)=>{
  group.visible=!!trip
  if(!trip){if(draw)for(const a of draw)a.route=null;return}
  const {path,s,side}=trip
  const count=low?6:10
  draw??=Array.from({length:count},(_,i)=>({show:walker(46+i,i%3===0)}))
  const now=reduced?0:t
  for(const [i,a] of draw.entries()){
   let route=a.route||path
   let pose=commuterPose(route,now,i,count)
   if(route!==path&&dist(route.sample(pose.at),eye)>23){
    route=path;pose=commuterPose(route,now,i,count)
   }
   a.route=route
   const {at,gap,yaw,speed}=pose
   const pass=route===path?clamp(1-Math.abs(at-s)/2.4,0,1):0
   const away=gap-side<0?-1:1
   const lane=gap+away*clamp(.65-Math.abs(gap-side),0,.42)*pass
   const p=route.sample(at,lane)
   const distance=dist(p,eye)
   a.show(group,p.x,p.y,p.z,p.yaw+yaw,now,reduced?0:speed,distance<44&&distance>.34)
  }
  if(group.layers.isEnabled(0))group.traverse(o=>o.layers.set(1))
 }
}
