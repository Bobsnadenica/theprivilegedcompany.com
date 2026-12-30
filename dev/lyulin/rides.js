import {dist,walk} from './world.js'

// Fictional taxi requests near actual stop names. Use the connected road
// graph for both ends so the route never terminates on the opposite bank.
function stops(city){
 const points=[]
 for(const pole of city.poles||[]){
  const r=city.street(pole.x,pole.z)
  if(!pole.name||r.w<6||r.d>r.w/2+4||!city.inside(pole,12))continue
  const side=Math.sign((pole.z-r.z)*Math.sin(r.yaw)-(pole.x-r.x)*Math.cos(r.yaw))||1
  if(r.one&&side<0)continue
  for(const delta of [5,-5,3,-3]){
   const rider=walk(r,r.yaw,delta,side*(r.w/2+1.05))
   if(city.blocks(rider.x,rider.z,.5)||city.obstacle(rider.x,rider.z,.52))continue
   const door=walk(r,r.yaw,delta,side*(r.w/2-1.6))
   const lane=city.street(door.x,door.z)
   if(lane.d>lane.w/2-.9||city.obstacle(door.x,door.z,1.35))continue
   if(city.junctions.some(t=>dist(t,door)<8)||points.some(p=>dist(p,door)<36))continue
   if(!city.onNetwork(door,9))continue
   points.push({...door,name:pole.name,rider:{...rider,yaw:Math.atan2(door.x-rider.x,door.z-rider.z)}})
   break
  }
 }
 return points
}
export function taxiToggle(game){
 if(game.nav?.taxi){game.nav=null;game.notify('cancelRide');return}
 if(game.nav||game.ride?.type!=='car'||game.encounter.wanted)return
 const pool=game.pickups??=stops(game.city)
 const options=pool.filter(p=>dist(p,game.player)>32).sort((a,b)=>dist(a,game.player)-dist(b,game.player))
 const pickup=options[0]
 if(!pickup){game.notify('noRide');return}
 const drops=pool.filter(p=>p.name!==pickup.name&&dist(p,pickup)>220&&dist(p,pickup)<740)
 if(!drops.length){game.notify('noRide');return}
 const drop=drops[(game.completed||0)%drops.length]
 game.nav={...pickup,taxi:'pickup',drop,place:{bg:'Вземи пътник · '+pickup.name}}
}
export function taxiStep(game){
 const {nav,ride}=game
 if(ride?.type!=='car'||game.encounter.wanted){game.nav=null;game.notify('cancelRide');return}
 if(dist(ride,nav)>6.8||Math.abs(ride.speed)>.65)return
 if(nav.taxi==='pickup'){
  game.nav={...nav.drop,taxi:'drop',place:{bg:'Закарай до '+nav.drop.name}}
  game.notify('passenger')
 }else{
  game.completed=(game.completed||0)+1
  game.nav=null
  game.notify('arrived',game.completed)
 }
}
