import {walk} from './world.js'
import {arcade96} from '../public-money/landmarks.js'

// The register identifies a building or a landmark, not necessarily a work site.
// Keep its original coordinates; find a walkable approach for the beacon.
const rank={check:3,paid:2,planned:1}
export const colors={paid:'#ffda46',planned:'#ff9133',check:'#ff454d'}
export const levels={paid:['Payment recorded','Има плащане'],planned:['No verified transfer','Без потвърден превод'],check:['Check the figures','За проверка']}
export function locateSites(game,records){
 const groups=new Map()
 for(const item of records){
  if(!groups.has(item.site))groups.set(item.site,{id:item.site,x:item.x,z:item.z,place:item.place,outline:item.outline,items:[]})
  const site=groups.get(item.site)
  site.items.push(item)
  if(!site.level||rank[item.level]>rank[site.level])site.level=item.level
 }
 for(const s of groups.values()){
  s.items.sort((a,b)=>rank[b.level]-rank[a.level]||Number(a.kind==='ledger')-Number(b.kind==='ledger')||Number(!!b.company)-Number(!!a.company)||b.year-a.year)
  if(game.city.inside(s,4))locate(game,s)
 }
 return [...groups.values()]
}
function locate({city,cars},s){
 const clear=(q,r=.75)=>city.inside(q,9)&&!city.blocks(q.x,q.z,r)&&!city.obstacle(q.x,q.z,r)&&
  cars.every(v=>(v.x-q.x)**2+(v.z-q.z)**2>9)
 // Face the open entrance, rather than a nearby side wall. Retain the
 // general search when a tree or a vehicle obstructs the forecourt.
 if(s.id==='w23736182'&&city.data.blocks.some((_,i)=>city.data.facts?.[i]?.look?.number==='96')){
  const approach=v=>{
   const [x,z]=arcade96.point(-3,v)
   return {x,z}
  }
  const visit=approach(-15),pin=approach(-3)
  if(Array.from({length:13},(_,i)=>approach(-15+i)).every(p=>clear(p,1.3))){
   s.pin=pin
   s.visit={...visit,door:[pin.x,pin.z],tilt:-.14}
   return
  }
 }
 let score=-Infinity
 // Try each side of the building. A sightline over a road is fine, but
 // neither the viewer nor the start of a route should be in traffic.
 for(let i=0;i<24;i++){
  const yaw=i*Math.PI/12
  for(let offset=0;offset<=108;offset+=2){
   const pin=walk(s,yaw,offset)
   if(!clear(pin,1.65)||city.obstacle(pin.x,pin.z,2.4,true)?.kind==='tree')continue
   const road=city.street(pin.x,pin.z)
   if(road.d<road.w/2+.5)continue
   for(let d=20;d>=6;d-=2){
    const q=walk(pin,yaw,d)
    if(!clear(q,1))continue
    const rd=city.street(q.x,q.z)
    if(rd.d<rd.w/2+.6)continue
    // Prefer a clear space for both chase cameras behind the visitor.
    let occlusion=0
    for(const back of [2,4,6,8]){
     const eye=walk(q,yaw,back)
     if(city.blocks(eye.x,eye.z,2.2,2)||city.obstacle(eye.x,eye.z,3.7,true)?.kind==='tree'){occlusion=7;break}
    }
    const quality=d-occlusion-offset*.39-Math.min(rd.d-rd.w/2,10)*.34-Math.min(road.d-road.w/2,12)*.15
    if(quality<=score)break
    let visible=true
    for(let k=1;k<d;k+=.85){
     const m=walk(pin,yaw,k)
     if(city.blocks(m.x,m.z,.4)||city.obstacle(m.x,m.z,.6,true)||city.obstacle(m.x,m.z,2.85,true)?.kind==='tree'){visible=false;break}
    }
    if(!visible)continue
    // In a narrow courtyard leave a full camera arm behind the player.
    // The stretch between the marker and q has already passed the sightline test.
    let landing=q
    if(occlusion&&d>=9){
     for(const shift of [2,3.8]){
      const near=walk(q,yaw,-shift),eye=walk(near,yaw,3.9),pavement=city.street(near.x,near.z)
      if(clear(near,1)&&pavement.d>pavement.w/2+.5&&
         !city.blocks(eye.x,eye.z,.7,1.5)){landing=near;break}
     }
    }
    s.pin=pin
    s.visit={...landing,door:[pin.x,pin.z],tilt:-.145}
    score=quality
    break
   }
   if(s.pin||offset>12)break
  }
 }
}
export function lookup(records,id){
 return id&&(records.find(r=>r.id===id)||records.find(r=>r.kind==='ledger'&&r.relatedIds?.includes(id))||records.find(r=>r.relatedIds?.includes(id)))
}

// Preserve all existing building and street indices. These features come
// from the public atlas and have already been converted to game metres.
export function westernSites(city,west){
 if(!west||west.timestamp!==city.timestamp||west.origin.join()!==city.origin.join())return
 city.coreBounds=city.bounds
 city.bounds=[west.edge,...city.bounds.slice(1)]
 for(const k of ['blocks','ground','roads','trees'])city[k]=city[k].concat(west[k])
}
