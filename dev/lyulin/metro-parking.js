// Road geometry is from the district snapshot. The bay widths, occupancy
// and parked vehicles are staged scenery, not surveyed or live parking data.
import {walk,rand,dist,project,grid} from './world.js'
import {separation} from './transit-traffic.js'
import {variant} from './fleet.js?v=motors21'

// Starting vertices identify the mapped road, even after reordering the
// extract. A section uses the same end vertex index as the road mesh.
// Positive offsets are to the right in the direction of the polyline.
export function metroLanes(roads){
 const lanes=new Map()
 function lane(name,x,z,first,last,offset,...rows){
  const road=roads.find(r=>r[3]===x&&r[4]===z)
  if(!road||road.length<5+last*2)return
  const sections=new Map()
  for(let i=2*first+2;i<=2*last;i+=2){
   const start={x:road[i+1],z:road[i+2]}
   const dx=road[i+3]-start.x,dz=road[i+4]-start.z
   const section={start,len:Math.hypot(dx,dz),yaw:Math.atan2(dx,dz)}
   for(const row of rows)section[row.side]=row
   sections.set(i,section)
  }
  lanes.set(road,{name,sections,offset})
 }
 const parallel=(side,edge)=>({side,edge,center:edge-1.03})
 const bays=(side,edge,gravel=false)=>({side,edge,center:edge-2.53,cross:true,gravel})
 // The two one-way service roads run in opposite directions, each with
 // deep bays towards the boulevard and parallel parking by the stairs.
 lane('Люлин',129.5,-136.5,2,7,-.54,bays(-1,6.99),parallel(1,3.54))
 lane('Люлин',468,90,2,6,-.54,bays(-1,6.99),parallel(1,3.54))
 // Continue along Godech opposite 805, 812 and 883. The bays here
 // are outside the two travel lanes. Do not narrow this two-way road.
 lane('Годеч',424.5,-115,1,3,null,bays(-1,8.64),parallel(1,5.55))
 lane('Годеч',714.5,-462.5,1,3,null,bays(-1,8.64),parallel(1,5.55))
 // Two long parallel rows at West Mall. Preserve the bends at both ends.
 lane('Западен парк',1319,724.5,2,5,0,parallel(-1,3.78),parallel(1,3.78))
 // Short aisles by the other exits and the parking area behind the shops.
 lane('Западен парк',1131.5,631,0,1,null,bays(-1,7.12),bays(1,7.12))
 lane('Западен парк',1228,694,1,2,null,bays(-1,7.12),bays(1,7.12))
 lane('Западен парк',1251.5,628,0,2,null,parallel(-1,4.52),parallel(1,4.52))
 // Slivnitsa: gravel on the west approach, parallel parking by the
 // boulevard and nose-in spaces on the separate northern access street.
 lane('Сливница',553,-906.5,0,1,null,bays(1,8.52,true))
 lane('Сливница',738.5,-1095,0,2,-1.35,parallel(1,3.85))
 lane('Сливница',708,-1111.5,1,2,null,bays(-1,7.36))
 return lanes
}

export function paintBays(lanes,shape){
 const random=rand(3914)
 for(const [road,{sections}] of lanes){
  for(const {start,yaw,len,...rows} of sections.values())for(const row of Object.values(rows)){
   const {edge,side,gravel,cross}=row
   const point=(d,u)=>{
    const p=walk(start,yaw,d,side*u)
    return [p.x,p.z]
   }
   const strip=(a,b,u,width,color)=>shape([...point(a,u),...point(b,u)],null,color,width,[],'butt')
   const inside=road[0]/2-.57
   strip(-.1,len+.1,(inside+edge)/2,edge-inside,gravel?'#93816b':'#55595e')
   strip(0,len,edge-.16,.23,gravel?'#69593c99':'#36383d78')
   if(!cross)continue
   // Worn wheel tracks in gravel, seams and old oil stains on asphalt.
   for(let d=1.53;d<len-1;d+=3.02){
    const from=edge-4.9+random()*.45
    for(const t of [-.77,.77]){
     const q=d+t+random()*.12
     shape([...point(q,from),...point(q+random()*.3,edge-.6)],null,
      gravel?'#56463055':'#201f241f',.18+random()*.23)
    }
    strip(d-.3,d+.26,edge-.9-random()*.67,.38+random()*.5,'#2c221b41')
   }
  }
 }
}

// Only surface roads, not underground platforms. Keep each walking
// approach clear even when a parallel kerb is closer than the path itself.
function approaches(data){
 const index=grid(16)
 const centres=[...(data.metro||[])]
 for(const {sections} of data.metroLanes.values()){
  for(const {start} of sections.values())centres.push([start.x,start.z])
 }
 for(const road of data.roads){
  const radius=road[0]/2+1
  for(let i=5;i<road.length;i+=2){
   const a=road[i-2],b=road[i-1],c=road[i],d=road[i+1]
   if(!centres.some(([x,z])=>x>Math.min(a,c)-225&&x<Math.max(a,c)+225&&
    z>Math.min(b,d)-225&&z<Math.max(b,d)+225))continue
   index.add(a,b,c,d,radius,{road,a,b,c,d,radius})
  }
 }
 return (own,{x,z})=>index.at(x,z).some(r=>r.road!==own&&project(x,z,r.a,r.b,r.c,r.d).d<r.radius)
}

// Directional street views are optional visits, separate from the existing
// stair entry links. Leave a gap at the kerb, outside the through lane.
export const laneVisits=[
 ['lyulin','Люлин','локалното на бул. „Царица Йоанна“',248.7,-29.4,1.06,'42.71824,23.25718',140],
 ['lyulin-north','Люлин','откъм ул. „Годеч“',391,12.4,-2.16,'42.71789,23.25878',304],
 ['zapaden-park','Западен парк','локалното до мола',1298.6,686.5,-2.07,'42.71181,23.26986',305],
 ['slivnitsa','Сливница','западен подход',558.1,-949,-.18,'42.72684,23.26078',148]
].map(([id,name,address,x,z,heading,point,bearing])=>{
 const target=walk({x,z},heading,15)
 const panorama='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+point+'&heading='+bearing+'&pitch=0&fov=90'
 return {id:'lane-'+id,category:'street',brand:'Metro',bg:'МС „'+name+'“ · '+address,
  en:id==='lyulin-north'?'Lyulin Metro · Godech St side':'Local street '+id,x,z,heading,door:[target.x,target.z],panorama,
  source:'https://www.openstreetmap.org/#map=19/'+point.replace(',','/')}
})

// Aim for continuous runs instead of sampling isolated spaces. A blocked
// space never changes the positions of the other cars in its row.
export function metroRows(city,existing){
 const result=[],{data}=city
 if(!data.metroLanes?.size)return result
 const blocked=approaches(data)
 const keep=[...(city.poles||[]),...city.stops,...city.junctions,...laneVisits,...(data.godech||[])]
 const exits=(data.stairways||data.entrances||[]).map(([x,z])=>({x,z}))
 const variants=Array.from({length:22},(_,i)=>i+1).filter(id=>variant(id)!=='taxi')
 for(const [road,{name,sections}] of data.metroLanes){
  const random=rand(road[3]*127+road[4]*32)
  for(const {start,yaw,len,...rows} of sections.values()){
   const nearby=existing.concat(result).filter(c=>dist(c,start)<len+16)
   const guard=keep.filter(q=>dist(q,start)<len+18)
   const doors=exits.filter(q=>dist(q,start)<len+18)
   for(const {side,center,cross,gravel} of Object.values(rows)){
    const pitch=cross?(gravel?3.24:3.02):5.55
    const count=Math.floor(len/pitch)
    let last=0
    for(let i=0;i<count;i++){
     const along=len*.5+(i-(count-1)*.5)*pitch+(random()-.5)*(cross?.09:.21)
     const p=walk(start,yaw,along,side*(center+(random()-.5)*(gravel?.4:.14)))
     const turn=cross?-side*Math.PI/2+(gravel?.18:0)+(random()<(gravel?.49:.18)?Math.PI:0):0
     const angle=yaw+turn+(random()-.5)*(gravel?.15:.072)
     let batch=variants[Math.floor(random()*variants.length)]
     // Adjacent bays should not look like a dealer's row. Keep the
     // deterministic parking positions and the same number of RNG calls.
     if(last){
      const shape=n=>variant(n)==='estate'?'sedan':variant(n)
      let index=variants.indexOf(batch)
      while(shape(batch)===shape(last)||batch%11===last%11){
       index=(index+1)%variants.length
       batch=variants[index]
      }
     }
     const car={...p,yaw:angle,type:'car',batch,across:!!cross}
     if(name==='Годеч')car.parkingStreet=name
     else car.station=name
     if(guard.some(q=>dist(q,p)<4.8)||doors.some(q=>dist(q,p)<3.6))continue
     if(city.transitLane?.(p,angle)||city.nearShop(p.x,p.z,4)||city.track.closest(p.x,p.z).d<4.2)continue
     if(nearby.some(q=>dist(q,p)<6&&separation(car,q)<.52))continue
     let occupied=false
     for(const d of [-1.68,-.84,0,.84,1.68]){
      const q=walk(p,angle,d)
      if(city.obstacle(q.x,q.z,1.13)||city.blocks(q.x,q.z,1.13)||blocked(road,q)){occupied=true;break}
     }
     if(occupied)continue
     result.push(car);nearby.push(car);last=batch
    }
   }
  }
 }
 return result
}
