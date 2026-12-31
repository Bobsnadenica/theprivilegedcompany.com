import {dist,grid,project} from './world.js'

// Same local metres as the original district. The walkable extension follows
// the two adjoining park outlines, not a new rectangle of empty game world.
export function inside(poly,x,z){
 let yes=false
 for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
  const a=poly[i],b=poly[i+1],c=poly[j],d=poly[j+1]
  if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))yes=!yes
 }
 return yes
}
export function segments(points,fn){
 for(let i=2;i<points.length;i+=2)fn(points[i-2],points[i-1],points[i],points[i+1])
}
export function withPark(city,data){
 if(city.timestamp!==data.timestamp||city.origin.some((a,i)=>a!==data.origin[i]))throw Error('Mismatched park snapshot')
 const lanes=grid(28),nodes=new Map()
 function node(x,z){
  const key=x+','+z
  if(!nodes.has(key))nodes.set(key,{x,z,next:[]})
  return nodes.get(key)
 }
 for(const [id,,w,...xy] of data.trails)segments(xy,(a,b,c,d)=>{
  const left=node(a,b),right=node(c,d)
  left.next.push(right);right.next.push(left)
  lanes.add(a,b,c,d,12,{a,b,c,d,w,id})
 })
 segments(data.shortcut,(a,b,c,d)=>{
  const left=node(a,b),right=node(c,d)
  left.next.push(right);right.next.push(left)
 })
 function lane(x,z){
  let best={d:Infinity,w:0}
  for(const s of lanes.at(x,z)){
   const q=project(x,z,s.a,s.b,s.c,s.d)
   if(q.d<best.d)best={...q,w:s.w,id:s.id}
  }
  return best
 }
 const contains=(x,z)=>z>100&&data.rings.some(r=>inside(r,x,z))
 function wet(x,z){
  return data.water.some(r=>inside(r,x,z))&&!deckHeight(x,z)
 }
 const visits=[
  ['west-park','Западна порта',1775,581,1797.5,599,1034568232],
  ['park-fountains','Фонтаните',2057,637,2067,624,1322874078],
  ['park-north','Северен вход',2351.5,317,2330,342,1075017760],
  ['park-forest','Горска пътека',930.5,2058,923.5,2078.5,218074638],
  ['park-south','Южна алея',1872.5,848,1883,848,1323137072],
  ['park-lake','Край езерото',-583.5,2219,-655,2221,217528888]
 ].map(([id,title,x,z,u,v,way])=>({id,x,z,door:[u,v],category:'park',brand:'Западен парк',
  bg:'Западен парк · '+title,en:'West Park',source:'https://www.openstreetmap.org/way/'+way,tilt:-.065}))
 // Match the visible height and offset of both halves of the main bridge.
 const ramps=grid(28)
 for(const [id,w,...xy] of data.bridges.concat(data.footboards))segments(xy,(a,b,c,d)=>{
  ramps.add(a,b,c,d,6,{a,b,c,d,w,extra:id===1034568232?1.85:0})
 })
 function deckHeight(x,z){
  for(const {a,b,c,d,w,extra} of ramps.at(x,z)){
   const q=project(x,z,a,b,c,d)
   const shift=(x-q.x)*-Math.cos(q.yaw)+(z-q.z)*Math.sin(q.yaw)
   if(shift< -w/2||shift>w/2+extra)continue
   const gap=Math.abs((x-q.x)*Math.sin(q.yaw)+(z-q.z)*Math.cos(q.yaw))
   if(gap<.46)return (shift>w/2?.112:.105)*(1-gap/.46)
  }
  return 0
 }
 const park={...data,contains,wet,visits,lane,deckHeight,nodes:Array.from(nodes.values())}
 return {...city,park,blocks:city.blocks.concat(data.blocks)}
}

// Separate foot and bike time trials. Each turn is a vertex of the mapped path
// from the western footbridge to the fountain plaza. Free walking is default.
export const gates=[[1797.5,599],[1835.5,631],[1886.5,679.5],[1920.5,707],[1966,679],[1990,656.5],[2008,616],[2057,637]]
function checkpoint(index,start,bike){
 const [x,z]=gates[index]
 const event=bike?'Велоспринт':'Парков спринт'
 return {x,z,index,start,bike,course:true,place:{bg:index===gates.length-1?'Финал · Фонтаните':event+' · '+(index+1)+' от '+gates.length}}
}
export function canSprint(game){
 const gate=game.city.data.park?.visits[0]
 return gate&&!game.ride&&!game.nav&&!game.passage&&!game.encounter.wanted&&dist(game.person,gate)<6
}
export function startSprint(game){
 if(canSprint(game))game.nav=checkpoint(0,game.time,!!game.bike)
}
export function raceStep(game){
 const {nav}=game
 if(!!game.bike!==nav.bike||game.ride||game.passage||game.encounter.wanted){game.nav=null;game.notify('sprintCancel');return}
 if(dist(game.person,nav)>4.4)return
 if(nav.index+1===gates.length){
  game.nav=null
  game.notify(nav.bike?'bikeFinish':'finish',game.time-nav.start)
 }else game.nav=checkpoint(nav.index+1,nav.start,nav.bike)
}
