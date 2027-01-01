import {clamp,dist,walk,project,rand,spawn,grid} from './world.js'

// The compact car's tread centres are 1.54 m apart. Only the right wheels
// ride the 11 cm kerb in streets.js. Ease them off independently when the
// player turns out or an impact pushes the car away from its starting spot.
export function curbPose(car,model){
 const {x,z,yaw}=car.curb,dx=car.x-x,dz=car.z-z
 if(dx*dx+dz*dz>64)return
 const a=car.yaw-yaw,s=Math.sin(yaw),c=Math.cos(yaw)
 if(car.row){
  const center=dz*s-dx*c
  const lift=(d,side)=>{
   const h=center+side*.77*Math.cos(a)-d*Math.sin(a)
   const k=clamp((h+.12)*4,0,1)*clamp(7-Math.abs(dz*c+dx*s+d*Math.cos(a)),0,1)
   // The edge stones have real height. Beyond the stone the walking
   // surface is a textured plane. Settle the tyre back onto that plane
   // instead of leaving it 11 cm in the air above the paving.
   const lip=clamp((.55-h)*3.2,0,1)
   return (.009+.1045*lip*lip*(3-2*lip))*k*k*(3-2*k)
  }
  const fl=lift(1.31,-1),fr=lift(1.31,1),rl=lift(-1.31,-1),rr=lift(-1.31,1)
  model.position.y+=(fl+fr+rl+rr)/4
  model.rotation.z-=(fr+rr-fl-rl)/(2*1.54)
  model.rotation.x+=(rr+rl-fr-fl)/(2*2.62)
  return
 }
 const across=dz*s-dx*c+.77*Math.cos(a),along=dz*c+dx*s+.77*Math.sin(a)
 const wheel=d=>{
  const gap=Math.abs(across-d*Math.sin(a))
  const t=clamp((.29-gap)*5,0,1)*clamp(7-Math.abs(along+d*Math.cos(a)),0,1)
  return .1135*t*t*(3-2*t)
 }
 const front=wheel(1.31),rear=wheel(-1.31)
 model.position.y+=(front+rear)/4
 model.rotation.z-=(front+rear)/(2*1.54)
 model.rotation.x+=(rear-front)/(2*2.62)
}

function inside(x,z,polygon){
 let within=false
 for(let i=0,j=polygon.length-2;i<polygon.length;j=i,i+=2){
  const a=polygon[i],b=polygon[i+1],c=polygon[j],d=polygon[j+1]
  if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))within=!within
 }
 return within
}

// Call once after streets, shops and fences have registered their colliders.
// Parking areas are mapped polygons. Individual spaces are simulated.
export function parked(city,existing=[],limit=160){
 const random=rand(7081),poses=[],lots=[],data=city.data
 const clear=[...city.stops,spawn,...(data.stairways||data.entrances||[]).map(([x,z])=>({x,z})),...(data.metro||[]).map(([x,z])=>({x,z}))]
 const shops=data.shops||[],exclusions=[],candidates=[]
 // Also protect mapped trunks that may be culled or omitted at low detail.
 for(const [x,z] of data.trees||[]){
  exclusions.push({a:x,b:z,c:x,d:z,r:2.9,left:x-2.9,right:x+2.9,top:z-2.9,bottom:z+2.9})
 }
 for(const [w,one,id, ...xy] of data.roads){
  for(let i=2;i<xy.length;i+=2){
   const a=xy[i-2],b=xy[i-1],c=xy[i],d=xy[i+1],r=w*.5+2.55
   const segment={a,b,c,d,r,left:Math.min(a,c)-r,right:Math.max(a,c)+r,top:Math.min(b,d)-r,bottom:Math.max(b,d)+r}
   exclusions.push(segment)
   // The traffic lane must still clear the parked car on a two-way road.
   if(w>=6.5&&w<=9.75&&(one||w>=9)&&Math.hypot(c-a,d-b)>=22){
    candidates.push({segment,w,one,name:data.streets?.[id]})
   }
  }
 }
 for(const [type,...polygon] of data.ground){
  if(type!==7)continue
  const edges=[]
  let nearest=Infinity
  for(let i=0,j=polygon.length-2;i<polygon.length;j=i,i+=2){
   const x=polygon[j],z=polygon[j+1],u=polygon[i],v=polygon[i+1],len=Math.hypot(u-x,v-z)
   if(len<9)continue
   const yaw=Math.atan2(u-x,v-z),test=walk({x,z},yaw,len*.5,1.5)
   edges.push({x,z,len,yaw,side:inside(test.x,test.z,polygon)?1:-1})
   for(const shop of shops)nearest=Math.min(nearest,project(shop.x,shop.z,x,z,u,v).d)
  }
  if(edges.length)lots.push({edges:edges.sort((a,b)=>b.len-a.len),polygon,shop:nearest<56,order:random()+(nearest<56?0:1)})
 }
 lots.sort((a,b)=>a.order-b.order)
 function bodyFree(p){
  return !city.obstacle(p.x,p.z,1.29)&&!city.blocks(p.x,p.z,1.29)
 }
 // Keep the fleet budget fixed. These are simulated parking positions,
 // unrelated to actual drivers, reports or restrictions at these sites.
 const curb=[],pick=rand(1237)
 const protectedPlaces=[...clear,...(city.junctions||[]),...(data.bus||[]).map(([x,z])=>({x,z}))]
 while(candidates.length&&curb.length<12){
  const i=Math.floor(pick()*candidates.length)
  const {segment,w,one,name}=candidates[i]
  candidates[i]=candidates.at(-1);candidates.pop()
  if(name?.includes('Околовръстен'))continue
  const {a,b,c,d}=segment
  const yaw=Math.atan2(c-a,d-b)+(!one&&pick()<.5?Math.PI:0)
  const edge=walk({x:(a+c)/2,z:(b+d)/2},yaw,0,w/2+.083)
  const p=walk(edge,yaw,0,-.77)
  if(!city.inside(p,10)||curb.some(q=>dist(p,q)<180)||existing.some(q=>dist(p,q)<9))continue
  if(city.nearShop(p.x,p.z,5)||protectedPlaces.some(q=>dist(p,q)<14)||city.track.closest(p.x,p.z).d<9)continue
  if(data.blockViews?.some(s=>project(p.x,p.z,s.x,s.z,...s.door).d<4))continue
  // Keep the sidewalk lane used by pedestrians, both doors and the
  // pull-out clear. Reject intersecting footways, driveways and trees.
  if([-5,-3,-1,1,3,5].some(d=>!bodyFree(walk(p,yaw,d))||!bodyFree(walk(edge,yaw,d,1.65))))continue
  if(exclusions.some(r=>r!==segment&&p.x>=r.left&&p.x<=r.right&&p.z>=r.top&&p.z<=r.bottom&&
     project(p.x,p.z,r.a,r.b,r.c,r.d).d<r.r))continue
  curb.push({...p,yaw:yaw+(pick()-.5)*.11,curb:{...edge,yaw}})
 }
 function allowed(p,yaw,polygon,nearby){
  if(city.nearShop(p.x,p.z,3.8)||!city.inside(p,6)||clear.some(q=>dist(p,q)<12))return false
  if(existing.some(q=>dist(p,q)<5.5)||curb.some(q=>dist(p,q)<5.5)||city.track.closest(p.x,p.z).d<6)return false
  for(const s of shops)if(project(p.x,p.z,s.x,s.z,...s.door).d<9.6)return false
  for(const r of nearby){
   if(p.x<r.left||p.x>r.right||p.z<r.top||p.z>r.bottom)continue
   if(project(p.x,p.z,r.a,r.b,r.c,r.d).d<r.r)return false
  }
  for(const d of [-2.16,2.16])for(const side of [-.99,.99]){
   const q=walk(p,yaw,d,side)
   if(!inside(q.x,q.z,polygon))return false
  }
  for(const q of poses){
   if(dist(p,q)>5.2)continue
   // Leave room between neighbouring doors while allowing side-by-side cars.
   if(Math.abs(Math.sin(q.yaw-yaw))>.05||dist(p,q)<3.54)return false
   if(Math.abs((p.x-q.x)*Math.cos(yaw)-(p.z-q.z)*Math.sin(yaw))<3.45)return false
  }
  for(const d of [-1.4,0,1.4])if(!bodyFree(walk(p,yaw,d)))return false
  const exit=walk(p,yaw,0,2.1)
  if(city.obstacle(exit.x,exit.z,.65)||city.blocks(exit.x,exit.z,.65))return false
  return [-1,1].some(s=>bodyFree(walk(p,yaw,s*3.25))&&bodyFree(walk(p,yaw,s*5.2)))
 }
 for(const {edges,polygon,shop} of lots){
  const spaces=limit>460?(shop?11:6):(shop?5:2)
  const target=Math.min(limit-curb.length,poses.length+spaces+Math.floor(random()*3))
  for(const edge of edges){
   if(poses.length>=target)break
   const end=walk(edge,edge.yaw,edge.len)
   const nearby=exclusions.filter(r=>r.left<Math.max(edge.x,end.x)+7&&r.right>Math.min(edge.x,end.x)-7&&r.top<Math.max(edge.z,end.z)+7&&r.bottom>Math.min(edge.z,end.z)-7)
   const parallel=!shop&&random()<.24,step=parallel?6.6:3.74
   const base=edge.yaw+(parallel?0:Math.PI*.5)
   for(let j=step*.55;j<edge.len-step*.35&&poses.length<target;j+=step){
    if(random()<.15)continue
    const yaw=base+(random()<.45?Math.PI:0)+(random()-.5)*.032
    const p=walk(edge,edge.yaw,j,edge.side*((parallel?1.84:3.18)+random()*.29))
    if(allowed(p,yaw,polygon,nearby))poses.push({...p,yaw})
   }
  }
  if(poses.length>=limit-curb.length)break
 }
 return poses.concat(curb)
}

// Residential rows are a seeded scene, not reports about individual cars.
// Select stretches of kerb rather than isolated spaces. Protect crossings,
// stops, doors, footpath connections and the lane used by moving traffic.
export function curbRows(city,existing){
 const limit=4400
 const random=rand(47249),streets=[],rows=[],forbidden=grid(22)
 const reserve=(p,r)=>forbidden.add(p.x,p.z,p.x,p.z,r,{...p,r})
 const {data}=city
 for(const q of existing)reserve(q,5.63)
 for(const q of [spawn,...city.stops,...city.junctions,...(city.poles||[])])reserve(q,13)
 for(const group of [data.stairways||data.entrances,data.bus,data.metro])for(const [x,z] of group||[])reserve({x,z},12)
 for(const q of [...(data.blockViews||[]),...(data.park?.visits||[])])reserve(q,6)
 for(const [x,z] of data.trees)reserve({x,z},2.94)
 for(const f of Object.values(data.facts||{}))for(const [x,z] of f.entrances||[])reserve({x,z},4.75)
 for(const road of data.roads){
  const [w,one,id,...xy]=road
  if(w<4){
   // A through path or side entrance needs a gap where it meets the kerb.
   for(let i=0;i<xy.length;i+=2)reserve({x:xy[i],z:xy[i+1]},3.55)
  }
  if(w<6.5||w>9.75||data.streets[id]?.includes('Околовръстен'))continue
  for(let i=2;i<xy.length;i+=2){
   const x=xy[i-2],z=xy[i-1],dx=xy[i]-x,dz=xy[i+1]-z,len=Math.hypot(dx,dz)
   if(len<14||data.metroLanes?.get(road)?.sections.has(i))continue
   const middle={x:x+dx/2,z:z+dz/2}
   const yaw=Math.atan2(dx,dz)
   for(const side of one?[1]:[-1,1]){
    streets.push({middle,len,yaw:yaw+(side<0?Math.PI:0),w,order:random()+Math.max(0,32-len)*.013})
   }
  }
 }
 streets.sort((a,b)=>a.order-b.order)
 function clear(q,r){return !city.obstacle(q.x,q.z,r)&&!city.blocks(q.x,q.z,r)}
 for(const {middle,len,yaw,w} of streets){
  if(rows.length>=limit)break
  const gap=5.94+random()*.97,count=Math.min(7,Math.floor((len-3.1)/gap))
  const shift=(len-4-count*gap)*(random()-.5)
  for(let i=0;i<count&&rows.length<limit;i++){
   const along=shift+gap*(i-(count-1)/2)+(random()-.5)*.24
   const curb=walk(middle,yaw,along,w/2+.083)
   const inset=w<7?.19+random()*.23:random()*.47-.36
   const p=walk(curb,yaw,0,inset)
   if(!city.inside(p,7)||forbidden.at(p.x,p.z).some(q=>dist(q,p)<q.r))continue
   if(city.nearShop(p.x,p.z,5.1)||city.track.closest(p.x,p.z).d<8)continue
   const angle=yaw+(random()-.5)*(w<7?.102:.19)
   if([-2.58,-1.29,0,1.29,2.58].some(d=>{
    const body=walk(p,angle,d),r=city.street(body.x,body.z)
    return r.d<Math.max(3.43,r.w/2-.63)||Math.abs(Math.sin(r.yaw-yaw))>.04||
     !clear(body,1.04)||!clear(walk(curb,yaw,d,2.06),.57)
   }))continue
   if(!clear(walk(p,angle,0,-1.85),.5))continue
   // A few cars have driven straight up onto a wide pavement. Leave a
   // continuous pedestrian strip on the building side, including at the
   // bumpers. Reuse an existing slot so the fleet does not grow.
   let spot=p
   if(rows.length%4===2){
    const high=walk(curb,yaw,0,1.02)
    if(!forbidden.at(high.x,high.z).some(q=>dist(q,high)<q.r)&&!city.nearShop(high.x,high.z,5.1)&&
      city.track.closest(high.x,high.z).d>=8&&[-2.58,-1.29,0,1.29,2.58].every(d=>
       clear(walk(high,angle,d),1.08)&&clear(walk(curb,yaw,d,2.92),.78)))spot=high
   }
   rows.push({...spot,row:true,batch:rows.length%22+1,yaw:angle,curb:{...curb,yaw}})
   reserve(spot,5.63)
  }
 }
 return rows
}

// The small car parks and service streets on both sides of Slivnitsa
// have far more spaces than a district-wide sample normally supplies.
// Add local bays only where the full car, door and walking strip fit.
export function slivnitsaParking(city,existing){
 const station=city.data.metro?.find(p=>p[2]==='Сливница')
 if(!station)return []
 const [x,z]=station,spots=[],random=rand(12393)
 const range=(u,v)=>Math.hypot(u-x,v-z)
 const local=existing.filter(q=>range(q.x,q.z)<205)
 const keep=[...city.poles||[],...city.junctions,...(city.data.stairways||city.data.entrances||[]).map(([x,z])=>({x,z}))]
 const paths=grid(12)
 for(const [w,,, ...xy] of city.data.roads){
  if(w>=4)continue
  for(let i=2;i<xy.length;i+=2){
   const a=xy[i-2],b=xy[i-1],c=xy[i],d=xy[i+1]
   if(range(a,b)>190+Math.hypot(c-a,d-b))continue
   const r=w*.5+1.12
   paths.add(a,b,c,d,r,{a,b,c,d,r})
  }
 }
 for(const [a,b] of city.data.trees)if(range(a,b)<190)paths.add(a,b,a,b,1.7,{a,b,c:a,d:b,r:1.7})
 const safe=(p,r)=>city.inside(p,3)&&!city.obstacle(p.x,p.z,r)&&!city.blocks(p.x,p.z,r)
 function bay(p,yaw,polygon){
  if(range(p.x,p.z)>182||city.nearShop(p.x,p.z,5.1)||city.transitLane?.(p,yaw))return
  if(local.some(q=>dist(q,p)<5.5)||keep.some(q=>dist(q,p)<11))return
  if(spots.some(q=>{
   const dx=q.x-p.x,dz=q.z-p.z
   return dx*dx+dz*dz<5.55**2&&(Math.abs(Math.sin(q.yaw-yaw))>.12||Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<3.36)
  }))return
  for(const d of [-1.6,0,1.6]){
   const body=walk(p,yaw,d),road=city.street(body.x,body.z)
   if(road.d<road.w*.5+.9||!safe(body,1.16))return
   if(paths.at(body.x,body.z).some(q=>project(body.x,body.z,q.a,q.b,q.c,q.d).d<q.r))return
   if(!polygon&&!safe(walk(p,yaw,d,2.1),.68))return
  }
  if(polygon){
   for(const d of [-2.15,2.15])for(const side of [-.99,.99]){
    const q=walk(p,yaw,d,side)
    if(!inside(q.x,q.z,polygon))return
   }
   if(![-1,1].some(sign=>safe(walk(p,yaw,sign*3.48),1.08)&&safe(walk(p,yaw,sign*5.2),1.08)))return
  }
  if(!safe(walk(p,yaw,0,-1.48),.52)||!safe(walk(p,yaw,0,1.48),.52))return
  spots.push({...p,yaw,batch:1+(spots.length*5+4)%22})
 }
 for(const [type,...polygon] of city.data.ground){
  if(type!==7||range(polygon[0],polygon[1])>210)continue
  for(let j=polygon.length-2,i=0;i<polygon.length;j=i,i+=2){
   const a={x:polygon[j],z:polygon[j+1]},dx=polygon[i]-a.x,dz=polygon[i+1]-a.z
   const len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)
   const probe=walk(a,yaw,len/2,1),side=inside(probe.x,probe.z,polygon)?1:-1
   for(let d=2;d<len-1.6;d+=3.58){
    bay(walk(a,yaw,d,side*(3+random()*.22)),yaw+Math.PI*(random()<.63?.5:-.5)+(random()-.5)*.045,polygon)
   }
  }
 }
 for(const road of city.data.roads){
  const [width,,, ...path]=road
  if(width!==4.5)continue
  for(let i=2;i<path.length;i+=2){
   const a={x:path[i-2],z:path[i-1]},dx=path[i]-a.x,dz=path[i+1]-a.z
   const len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)
   if(range(a.x,a.z)>164||city.data.metroLanes?.get(road)?.sections.has(i))continue
   for(let d=4;d<len-3.1;d+=6.23){
    for(const dir of [yaw,yaw+Math.PI]){
     const p=walk(walk(a,yaw,d),dir,0,width/2+1.26+random()*.24)
     if(range(p.x,p.z)<141)bay(p,dir+(random()-.5)*.067)
    }
   }
  }
 }
 return spots
}

// Keep far-away cars as simulation data. Cache the few neighbouring cells
// used by the walker, AI and renderer. A collision can push a car between
// cells, so membership follows the actual car rather than its original slot.
export class CarIndex {
 constructor(cars){
  this.bins=new Map()
  this.cell=new WeakMap()
  this.cache=new Map()
  for(const v of cars)this.update(v)
 }
 remove(v){
  const key=this.cell.get(v)
  if(key==null)return
  this.bins.get(key).delete(v)
  this.cell.delete(v)
  this.cache.clear()
 }
 update(v){
  const key=Math.floor(v.x/48)*10000+Math.floor(v.z/48)
  if(this.cell.get(v)===key)return
  this.remove(v)
  if(!this.bins.has(key))this.bins.set(key,new Set())
  this.bins.get(key).add(v)
  this.cell.set(v,key)
  this.cache.clear()
 }
 around(p,distance=14){
  const mid=Math.floor(p.x/48)*10000+Math.floor(p.z/48),r=Math.ceil(distance/48)
  const key=mid+r*1e8
  if(this.cache.has(key))return this.cache.get(key)
  const cars=[]
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
   const bin=this.bins.get(mid+i*10000+j)
   if(bin)cars.push(...bin)
  }
  if(this.cache.size>=64)this.cache.clear()
  this.cache.set(key,cars)
  return cars
 }
}
