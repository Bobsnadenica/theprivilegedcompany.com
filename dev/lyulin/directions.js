// The same route feeds the radar, full map, next-turn display and road paint.
// Streets in this game are in metres, with positive yaw to the driver's left.
import {grid,dist,turn,project,start,walk} from './world.js'
import {inside} from './west-park.js?v=park1'

// Only external gates cross the campus perimeter. Ignore openings in
// internal sports fences. Never change the survey or document position.
function entrance(data,goal,p){
 if(!goal.field)return
 for(const yard of [data.pasteur,data.school]){
  if(!yard||!inside(yard.outline,goal.x,goal.z))continue
  if(p&&inside(yard.outline,p.x,p.z))return
  const side=(gate,d)=>{
   const q=walk(gate,gate.yaw,d)
   return inside(yard.outline,q.x,q.z)
  }
  let best,cost=Infinity
  for(const gate of yard.gates){
   if(side(gate,-2)===side(gate,2))continue
   const distance=dist(gate,goal)+(p?dist(p,gate):0)
   if(distance<cost){best=gate;cost=distance}
  }
  return best
 }
}

export function roadNetwork(city){
 const nodes=new Map(),roads=[],near=grid(40)
 function vertex(x,z){
  const key=x+','+z
  if(!nodes.has(key))nodes.set(key,{x,z,incoming:[],outgoing:[]})
  return nodes.get(key)
 }
 // Don't change the walking network or open service lanes to NPC traffic.
 // A mapped one-way segment only has a forward arc.
 for(const [w,one,id,...xy] of city.data.roads){
  if(w<4)continue
  let a=vertex(xy[0],xy[1])
  for(let i=2;i<xy.length;i+=2){
   const b=vertex(xy[i],xy[i+1]),length=dist(a,b)
   if(length>.1&&city.inside(a,1)&&city.inside(b,1)){
    const road={a,b,length,w,one,name:city.data.streets[id],en:city.data.names?.[id]}
    roads.push(road)
    near.add(a.x,a.z,b.x,b.z,w/2+8,road)
    const link=(from,to)=>{
     const arc={from,to,road}
     from.outgoing.push(arc);to.incoming.push(arc)
    }
    link(a,b)
    if(!one)link(b,a)
   }
   a=b
  }
 }
 // Ignore disconnected car parks when picking a drop-off point.
 const base=roads.filter(r=>r.w>=6).reduce((p,r)=>!p||dist(r.a,start)<dist(p,start)?r.a:p,null)||roads[0]?.a
 const core=new Set(base?[base]:[])
 for(const node of core)for(const edge of node.outgoing)core.add(edge.to)
 return {roads:roads.filter(r=>core.has(r.a)),near,data:city.data}
}
const snap=(p,r)=>project(p.x,p.z,r.a.x,r.a.z,r.b.x,r.b.z)
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)

// One reverse search per destination. A missed junction only changes the
// local entry edge. Neither a full road scan nor a search runs per frame.
export function driveTo(network,goal){
 const gate=entrance(network.data,goal)
 let end,stop,gap=Infinity
 for(const road of network.roads){
  const q=snap(gate||goal,road)
  if(q.d<gap){end=road;stop=q;gap=q.d}
 }
 if(!end)return ()=>null
 if(gate)gap+=dist(gate,goal)
 const next=new Map(),queue=[]
 function offer(node,to,road,cost){
  if(cost+.001>=(next.get(node)?.cost??Infinity))return
  next.set(node,{to,road,cost})
  queue.push(node)
 }
 offer(end.a,stop,end,end.length*stop.k)
 if(!end.one||stop.k>.999999)offer(end.b,stop,end,end.length*(1-stop.k))
 for(let i=0;i<queue.length;i++){
  const node=queue[i],cost=next.get(node).cost
  for(const {from,road} of node.incoming)offer(from,node,road,cost+road.length)
 }
 return car=>{
  // Passing a gate by a few metres on a one-way boulevard should not
  // send a reporter on another lap around the block.
  const finalLeg=dist(car,goal)
  if(goal.taxi?finalLeg<=6.8:finalLeg<9||dist(car,stop)<10){
   const onFoot=gate&&entrance(network.data,goal,car)
   const left=onFoot?dist(car,onFoot)+dist(onFoot,goal):finalLeg
   return {legs:[],points:[car,goal],metres:0,gap:left,stop:car,goal,gate:onFoot,
    cue:nextTurn([],0,car,goal,left)}
  }
  let entry,best=Infinity
  for(const road of network.near.at(car.x,car.z)){
   const q=snap(car,road)
   if(q.d>road.w/2+6)continue
   const direct=road===end&&(!road.one||q.k<=stop.k)
   function consider(to,cost){
    if(!Number.isFinite(cost))return
    const yaw=dist(q,to)>.25?bearing(q,to):q.yaw
    // Remain in the current carriageway past parallel service streets.
    // The small angle bias prevents a cross street seizing the route early.
    const score=q.d+2*Math.abs(Math.sin(car.yaw-yaw))+cost*.006
    if(score<best){best=score;entry={q,to,road}}
   }
   if(direct)consider(stop,dist(q,stop))
   else{
    consider(road.b,(1-q.k)*road.length+next.get(road.b)?.cost)
    if(!road.one)consider(road.a,q.k*road.length+next.get(road.a)?.cost)
   }
  }
  if(!entry)return null
  let {q,road,to}=entry,metres=0
  const legs=[],points=[car,q]
  while(to){
   const length=dist(q,to)
   if(length>.01){
    legs.push({from:q,to,yaw:bearing(q,to),road,length,at:metres})
    metres+=length;points.push(to)
   }
   if(to===stop)break
   q=to
   ;({road,to}=next.get(q))
  }
  points.push(goal)
  const cue=nextTurn(legs,metres,car,goal,gap)
  return {legs,points,metres,gap,cue,stop,goal,gate}
 }
}

export function nextTurn(legs,metres,car,goal,gap){
 const speed=Math.max(0,car.speed||0)
 const caution=d=>speed>6&&d<speed*.55+speed*speed/20
 const first=legs.find(l=>l.at+l.length>1.5)
 const walking=!goal.taxi&&(goal.field||gap>10)
 if(metres<9||dist(car,goal)<9){
  return {type:walking?'walk':'arrival',distance:walking?gap:dist(car,goal),slow:speed>3}
 }
 if(first&&Math.abs(turn(car.yaw,first.yaw))>2.42)return {type:'return',distance:0,slow:speed>6}
 // Count a curved turn as a single manoeuvre. Look through the tiny
 // links between carriageways to find the cross street's actual name.
 for(let i=1;i<legs.length;i++){
  const {at}=legs[i]
  let a=i-1,b=i
  while(a>0&&at-legs[a].at<6)a--
  while(b+1<legs.length&&legs[b].at+legs[b].length-at<6)b++
  const angle=turn(legs[a].yaw,legs[b].yaw)
  if(Math.abs(angle)<.68)continue
  let road=legs[b].road
  for(let j=b+1;!road.name&&j<legs.length&&legs[j].at-at<22;j++)road=legs[j].road
  return {type:Math.abs(angle)>2.55?'return':angle>0?'left':'right',road,distance:at,slow:caution(at)}
 }
 return {type:'straight',distance:metres,slow:caution(metres)}
}

// Vehicle routes stop at the street. The dashed tail is a direction to
// the pin, not a road. On exit the existing pedestrian path takes over.
export function itinerary(game){
 let goal,mode,last,route,network,destination,drive,schoolGate
 let state={points:[],guide:null}
 const driving=p=>p.type==='car'||p.type==='van'
 function byCar(t){
  if(!destination||t.x!==destination.x||t.z!==destination.z||t.field!==destination.field||t.taxi!==destination.taxi){
   destination=t
   drive=driveTo(network??=roadNetwork(game.city),t)
  }
  return drive
 }
 function preview(t){
  const p=game.player
  return driving(p)?byCar(t)(p):null
 }
 function view(){
  const p=game.player,t=game.target
  const driver=!!t&&!t.course&&!game.carAction&&driving(p)
  if(t!==goal||driver!==mode){
   goal=t;mode=driver;last=null
   state={points:[],guide:null}
   schoolGate=t&&!driver&&entrance(game.city.data,t)
   route=t&&(driver?byCar(t):game.city.routes(schoolGate||t,p))
  }
  const threshold=driver||schoolGate ? .8 : 5
  if(t&&(!last||dist(p,last)>threshold||driver&&(
   Math.abs(turn(last.yaw,p.yaw))>.18||Math.abs(last.speed-p.speed)>1))){
   if(driver){
    const guide=route(p)
    state={guide,points:guide?.points||[p,goal],offRoad:!guide}
   }else if(schoolGate&&dist(p,t)<165){
    const gate=entrance(game.city.data,t,p)
    state={guide:null,gate,points:gate?[p,gate,t]:[p,t]}
   }else{
    const points=route(p)
    if(schoolGate)points.push(t)
    state={guide:null,points}
   }
   last={x:p.x,z:p.z,yaw:p.yaw,speed:p.speed}
  }
  return state
 }
 return {view,preview}
}
