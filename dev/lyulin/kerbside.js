import {walk,dist,turn} from './world.js'

// The lane controller remains responsible for collision checks. Only bend
// a slow car towards an empty, already surveyed shoulder, never a bus stop.
export function planStop(game,vehicle,normal){
 const e=vehicle.edge
 if(!e||e.w>10||e.len-vehicle.offset<13||Math.abs(turn(vehicle.yaw,e.yaw))>.18||
    vehicle.speed<1.6||vehicle.speed>10||vehicle.service||vehicle.crashed||game.loose.has(vehicle))return
 const end=vehicle.offset+9,side=e.w/2+1.12
 const bay=walk(e.from,e.yaw,end,side)
 if(dist(bay,game.player)<9||dist(bay,game.player)>80||game.city.transitLane?.(bay,e.yaw))return
 const accessible=game.city.street(bay.x,bay.z)
 if(accessible.d<accessible.w/2+.68||game.city.track.closest(bay.x,bay.z).d<4)return
 const front=walk(bay,e.yaw,0,1.66)
 if(!game.clearPath(bay,front)||game.city.blocks(front.x,front.z,.46))return
 for(const q of game.nearCars(bay,15))if(dist(q,bay)<5)return
 const plan={end,side,normal}
 for(let i=0;i<=9;i++){
  const q=parkingPose(e,vehicle.offset+i,plan)
  if(!game.space(q,q.yaw)||game.city.transitLane?.(q,q.yaw))return
  if(game.nearCars(q,9).some(c=>game.vehicleGap(c,q)<1.9))return
 }
 const stores=(game.city.data.shops||[]).concat(game.city.data.businesses||[])
 const shop=stores.find(q=>q.outside&&q.door&&Math.hypot(q.door[0]-front.x,q.door[1]-front.z)<15)
 if(shop){
  const destination={x:shop.door[0]+shop.outside[0]*1.3,z:shop.door[1]+shop.outside[1]*1.3}
  const gap=dist(front,destination)
  if(gap>1.3&&game.clearPath(front,destination))plan.destination=destination
 }
 return plan
}
export function parkingPose(edge,offset,{end,side,normal}){
 const k=Math.max(0,Math.min(1,1+(offset-end)/9)),u=side-normal
 return {...walk(edge.from,edge.yaw,Math.min(offset,end),normal+k*k*(3-2*k)*u),
  yaw:edge.yaw-Math.atan(u*6*k*(1-k)/9)}
}
