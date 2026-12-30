import {clamp,walk,turn} from './world.js'

// Mapped entrance positions stay in city coordinates. Inside, compress the
// walk into two T junctions. Local +z faces out from the train, +x is left.
// Each pair joins opposite pavements, ordered from the platform outwards.
const layouts={
 'Люлин':[['Сливница',[['1'],['2']]],['Западен парк',[['3'],['4']]]],
 'Сливница':[['Обеля',[['1'],['2']]],['Люлин',[['3'],['4']]]],
 'Западен парк':[['Люлин',[['1'],['2']]],['Вардар',[['3','4','5'],['6','7','8']]]]
}
export const wing=8,arm=5.8,half=2.15
export const sideName=s=>s>0?'Ляво':s<0?'Дясно':'Направо'
export const arrow=s=>s>0?'←':s<0?'→':'↑'
export function arrange(station){
 const ends=layouts[station.name]
 if(!ends)return []
 return ends.map(([toward,sides],i)=>{
  const end={toward,i,wings:[]}
  for(const [j,refs] of sides.entries()){
   const side=j?-1:1
   const doors=station.doors.filter(d=>refs.includes(String(d.ref)))
   if(!doors.length)continue
   const label=[...new Set(doors.map(d=>d.ref))].join(' · ')
   const street=doors[0].street
   // On the outbound left, turning left points back towards the station.
   // From the other pavement the same physical pair has reversed order.
   const dir=side*(i?1:-1)
   const [east,south]=station.name==='Сливница'?[-.56,.83]:[.82,.57]
   doors.sort((a,b)=>((a.x-b.x)*east+(a.z-b.z)*south)*dir)
   const area={side,label,street,doors,primary:[],links:[]}
   end.wings.push(area)
   for(const [n,d] of doors.entries()){
    const branch=Math.sign((doors.length-1)/2-n)
    const dx=branch?0:side,dz=-side*branch
    d.route={end,area,branch,dx,dz,x:side*wing+dx*arm,z:dz*arm}
    if(branch)area.primary.push(d)
    else area.links.push(d)
   }
  }
  end.doors=end.wings.flatMap(w=>w.doors)
  return end
 })
}

export function startLobby(hall,door){
 const end=door.route.end
 hall.lobby={end,door,x:0,z:-4.68,yaw:0,look:0,speed:0}
}
export function backToTrain(hall){
 const d=hall.lobby.door
 hall.lobby=null
 Object.assign(hall,{x:-3.45,z:d.at,yaw:Math.PI/2,look:Math.PI/2,speed:0})
}
export function aisle(end,x,z,r=.32){
 const span=half-r
 if(Math.abs(x)<span&&z>=-arm&&z<=0)return true
 if(Math.abs(z)<span&&Math.abs(x)<wing+span)return true
 return end.doors.some(({route:b})=>{
  const u=x-b.area.side*wing,v=z
  const forward=(x-b.area.side*wing)*b.dx+z*b.dz
  return forward>=0&&forward<=arm&&Math.abs(u*b.dz-v*b.dx)<span
 })
}
export function ramp(b,p){
 return (p.x-b.area.side*wing)*b.dx+p.z*b.dz
}
export function inBranch(p){
 return p.end.doors.find(({route:b})=>b.area.side*p.x>wing-half&&ramp(b,p)>half-.06)
}
export function moveLobby(p,key,dt){
 const angle=p.look+Math.atan2(key.steer,key.go)
 const len=Math.min(1,Math.hypot(key.go,key.steer))*(key.run?5.8:3.2)*dt
 if(len>.001)p.yaw+=turn(p.yaw,angle)*Math.min(1,dt*14)
 const {x,z}=p,n=Math.max(1,Math.ceil(len/.12))
 for(let i=0;i<n;i++){
  const q=walk(p,angle,len/n)
  if(aisle(p.end,q.x,p.z))p.x=q.x
  if(aisle(p.end,p.x,q.z))p.z=q.z
 }
 p.speed=Math.hypot(p.x-x,p.z-z)/dt
 if(p.z< -arm+.43&&Math.abs(p.x)<half)return 'train'
 const d=inBranch(p)
 if(d&&ramp(d.route,p)>arm-.46)return d
}
export function directions(p){
 const d=inBranch(p)
 if(d)return d.label+' · '+d.street
 const w=p.end.wings.find(w=>w.side*p.x>3)
 if(w&&Math.abs(p.x)<wing-1.6)return 'До разклона · '+Math.ceil(wing-Math.abs(p.x))+' м'
 if(w)return w.doors.map(d=>{
  const {dx,dz}=d.route
  const x=dx*Math.cos(p.look)-dz*Math.sin(p.look),z=dz*Math.cos(p.look)+dx*Math.sin(p.look)
  const dir=Math.abs(x)>.707?arrow(x):z>0?'↑':'↓'
  return dir+' '+d.ref+(d.label.includes(' · ')?' '+d.label.split(' · ')[1]:'')
 }).join('     ')
 if(p.z< -1.6)return 'Напред до разклона · '+Math.ceil(-p.z)+' м'
 return p.end.wings.map(w=>arrow(w.side)+' Изход '+w.label).join('     ')
}
