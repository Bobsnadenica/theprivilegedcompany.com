import {walk,rand,dist} from './world.js'

// Half span along the kerb, collision radius, clearance from other assets.
// Reserve the full footprint before emitting *any* instance, including shade.
// Do not guess a new street address for a fixture inside a widened road.
const footprint={
 waste_disposal:[.31,.49,.93,'bin'],recycling:[0,.585,.61,'bin'],
 waste_basket:[0,.236,.26],parcel_locker:[.83,.385,1.24],
 carpet_hanger:[1.53,.1,1.66],bench:[.68,.275,.98,'bench']
}

// Keep the mapped positions. Materials, dimensions and the state of repair
// are illustrative. Use the existing near-cell batches, no per-prop draws.
export function streetLife(city,object,{shapes,poles,shade,paint,containers}){
 const rng=rand(610)
 city.bins=[]
 for(const [x,z,kind,material] of city.data.fixtures||[]){
  const p={x,z},road=city.street(x,z)
  if(city.blocks(x,z,.1)||city.nearShop(x,z,.9))continue
  if(kind==='bollard'){
   city.addBarrier(x,z,x,z,.062,'metal','post').variant=1
   continue
  }
  const side=Math.sign((road.x-x)*Math.cos(road.yaw)+(z-road.z)*Math.sin(road.yaw))||1
  const yaw=(road.yaw||0)+(side===-1?Math.PI:0)
  const spec=footprint[kind]
  if(!spec)continue
  const [half,radius,clearance,surface]=spec
  if(!city.clearKerb(x,z,clearance)||city.blocks(x,z,clearance)||city.nearShop(x,z,clearance+.72))continue
  const a=walk(p,yaw,-half),b=walk(p,yaw,half)
  if([a,p,b].some(q=>city.obstacle(q.x,q.z,radius+.065)))continue
  const barrier=city.addBarrier(a.x,a.z,b.x,b.z,radius,'metal',surface)
  // Jumping must not skip the side of a container or a two-metre locker.
  if(surface==='bin'||kind==='parcel_locker'||kind==='carpet_hanger')barrier.tall=true
  const add=object(x,z,kind==='carpet_hanger'?110:68)
  const piece=(type,color,u,y,v,w,h,l,angle=0)=>{
   const q=walk({x:0,z:0},yaw,v,u)
   add(type,color,q.x,y,q.z,w,h,l,yaw+angle)
  }
  const rect=(...args)=>piece(shapes,...args),tube=(...args)=>piece(poles,...args)
  add.part.barrier=barrier
  if(kind==='carpet_hanger'){
   const steel=rng()<.5?0x467972:0x9b6244
   for(const k of [-1,1]){
    tube(steel,0,1.26,k*1.52,.087,2.52,.087)
    tube(0x9d9585,0,.12,k*1.52,.28,.24,.28)
   }
   for(const h of [1.71,2.462])rect(steel,0,h,0,.068,.071,3.101)
   if(rng()<.37){
    const c=rng()<.5?0x963735:0x445661
    rect(c,0,1.553,0,.117,1.883,1.857)
    for(const k of [-1,1]){
     rect(0xd2a260,0,1.553,k*.819,.12,1.864,.092)
     rect(0xc39668,0,1.553+k*.787,0,.122,.115,1.49)
    }
   }
  }else if(kind==='bench'){
   for(const k of [-1,1])rect(0x8b8880,0,.23,k*.732,.49,.457,.139)
   for(let j=0;j<4;j++)rect(0x945632,-.19+.129*j,.461,0,.114,.061,1.843)
   for(const k of [-1,1])rect(0x455657,.209,.68,k*.732,.054,.66,.054)
   for(let j=0;j<2;j++)rect(0xae7247,.198,.743+j*.149,0,.072,.118,1.843)
  }else if(kind==='parcel_locker'){
   rect(0x464e4d,0,1,0,.637,1.98,2.2)
   for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    rect(j===3&&i===2?0x9b2625:0xb8bec3,-.331,.309+j*.456,(i-2)*.423,.05,.444,.412)
   }
   rect(0xf39b16,0,1.963,0,.82,.133,2.29)
  }else if(kind==='waste_disposal'||kind==='recycling'){
   const recycle=kind==='recycling'
   const c=recycle?({glass:0x277451,paper:0x245d98,plastic:0xf7ba15}[material]||0x32956b):0x8d9996
   if(recycle){
    tube(c,0,.533,0,1.14,1.033,1.14)
    tube(c,0,1.107,0,.968,.22,.968)
    tube(c,0,1.287,0,.762,.168,.762)
    tube(0x606465,0,1.41,0,.156,.121,.156)
    rect(0x212f35,-.487,.957,0,.055,.156,.465)
    rect(0xf1edce,-.531,.59,0,.045,.36,.33)
   }else{
    piece(containers,0xffffff,0,0,0,1,1,1)
   }
   piece(shade,0x646554,0,.026,0,1.791,1,2.284)
   barrier.tint=c
   city.bins.push({x,z,yaw,bin:barrier})
  }else{
   tube(0x424e56,0,.47,0,.078,.94,.078)
   tube(0x5d7453,0,.572,0,.471,.631,.471)
   tube(0x313331,0,.904,0,.407,.066,.407)
  }
 }

 // Contact wires follow both directions of the two trolleybus routes.
 const spans=new Set(),posts=[]
 for(const route of city.lines||[]){
  if(route.mode!=='ТБ')continue
  const pts=route.path
  let next=8
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i],len=Math.hypot(u-x,v-z)
   const yaw=Math.atan2(u-x,v-z)
   const id=Math.round(x/2)+','+Math.round(z/2)+','+Math.round(3*yaw)
   if(spans.has(id))continue
   spans.add(id)
   const add=object((x+u)/2,(z+v)/2,127)
   for(const side of [-.314,.314]){
    const q=walk({x:0,z:0},yaw,0,side)
    add(paint,0x352f26,q.x,5.576,q.z,.032,.039,len+.13,yaw)
   }
   next-=len
   if(next>0)continue
   next=37
   const r=city.street(x,z)
   const side=Math.sign((r.x-x)*Math.cos(yaw)+(z-r.z)*Math.sin(yaw))||1
   const post=walk(r,yaw,0,side*(r.w/2+.56))
   if(r.d>r.w/2||city.street(post.x,post.z).d<r.w/2||city.blocks(post.x,post.z,.38)||
      city.nearShop(post.x,post.z,1)||posts.some(p=>dist(p,post)<13))continue
   posts.push(post)
   const pole=object(post.x,post.z,146)
   pole(poles,0x738488,0,3.38,0,.194,6.76,.194)
   pole(poles,0x42545a,0,.71,0,.252,1.42,.252)
   const d=dist(post,{x,z})+1.1
   const q=walk({x:0,z:0},yaw,0,-side*d/2)
   pole(shapes,0x627073,q.x,5.776,q.z,d,.057,.063,yaw)
   pole(shapes,0x45545a,q.x,6.199,q.z,d+.11,.038,.044,yaw,.84*side/d)
   pole(poles,0x49443a,x-post.x,5.671,z-post.z,.1,.203,.1)
   city.addBarrier(post.x,post.z,post.x,post.z,.1,'metal')
  }
 }
}
