import {clamp,walk} from './world.js'

// Lyulin 56th school. One layout supplies the playable fence, yard and map.
// OSM way 17340575 and the existing-conditions plan cited in README.md.
// Positions within the plot are an illustration, not survey coordinates.
export function school56(district,facts){
 const lot=district.ground?.find(row=>row[0]===8&&row[1]===568&&row[2]===-410.5)
 // Generated block indices can change when re-importing the district.
 const wings=[[973,204,4,12.9,64],[753,589,2,38.5,39.8],[1047,380,2,28,97.1]]
 if(lot?.length!==21||lot[11]!==633.5||lot[12]!==-509||
    !wings.every(([i,key])=>district.blocks[i]?.[2]===key))return null
 const pt=(u,v)=>[633.5+.819*u-.574*v,-509+.574*u+.819*v]
 for(const [id,,levels,u,v] of wings){
  facts[id]={...facts[id],kind:'school',campus:56,levels,entrances:[pt(u,v)],colour:'#fff6e2'}
 }
 // Way 312085744 is tagged location=underground. Keep its source record.
 if(district.blocks[2623]?.[2]===816&&facts[2623]?.kind==='bunker'){
  facts[2623]={...facts[2623],underground:true}
 }
 const outline=[]
 for(let i=1;i<lot.length;i+=2)outline.push([lot[i],lot[i+1]])
 // The land-use polygon turns around the classroom wing here. The boundary
 // runs to the street, then meets the end wall; no bars across that wall.
 outline[4]=pt(-12,0)
 const gates=[],segments=[]
 const openings=new Map([[1,[.36,3]],[4,[.54,3.2]],[9,[.52,5.4]]])
 for(const [i,p] of outline.entries()){
  const a=i===5?district.blocks[973].slice(-2):p,b=outline[(i+1)%outline.length]
  if(!openings.has(i)){segments.push([...a,...b]);continue}
  const [t,width]=openings.get(i),u=b[0]-a[0],v=b[1]-a[1],length=Math.hypot(u,v)
  const dx=u/length,dz=v/length,x=a[0]+u*t,z=a[1]+v*t
  const side=s=>[x+dx*s,z+dz*s]
  segments.push([...a,...side(-width/2)],[...side(width/2),...b])
  gates.push({x,z,width,yaw:Math.atan2(-dz,dx),main:i===9})
 }
 const gate=gates.find(g=>g.main)
 const visit={id:'school-56',category:'school',bg:'56. СУ „Проф. Константин Иречек“ · ул. Златопласт',
  en:'56th school Prof. Konstantin Irechek',source:'https://www.openstreetmap.org/way/17340575',
  ...walk(gate,gate.yaw,-2.67,5.43),door:[gate.x,gate.z],heading:gate.yaw+.925,tilt:-.102}
 const [x,z]=pt(38.5,39.89),yaw=Math.atan2(-.574,.819)
 const porch={x,z,yaw,landing:1.04,tread:.34,rise:.144,steps:5,halfWidth:2.56}
 function stairHeight(p){
  const u=p.x-x,v=p.z-z
  if(Math.abs(u)>4||Math.abs(v)>4)return 0
  if(Math.abs(u*Math.cos(yaw)-v*Math.sin(yaw))>porch.halfWidth)return 0
  const d=u*Math.sin(yaw)+v*Math.cos(yaw)
  // Interpolate across each nosing so crossing it doesn't jerk the camera.
  const lower=(d-porch.landing)/porch.tread
  return d<0?0:porch.rise*clamp(porch.steps-lower,0,porch.steps)
 }
 const lawns=[
  [-10,8,-6,105],[19,6,36,26],[18,44,22,89],[22,44,34,48],[58,6,93,33],
  [137,75,150,103],[9,111,42,113],[90,108,143,111],[82,41,95,67],
  [50,91,65,103],[79,97,82,112],[41,45,46,48]
 ]
 const beds=[
  [3,18,44,33,44],[3,41,45,46,45],[2,22,50,22,86],[2,52,92,64,92],[4,64,93,64,102],
  [3,80,98,80,111],[2,83,44,83,65],[1,25,112,41,112],[1,89,109,137,109]
 ].map(([kind,a,b,c,d])=>[kind,...pt(a,b),...pt(c,d)])
 const trees=[[-8,16],[-8,41],[-8,67],[-8,96],[28,14],[20,59],[20,80],[28,46],
  [63,19],[80,11],[86,27],[88,54],[141,82],[144,98],[36,112],[98,109.5],[121,109.5],
  [63.6,98],[81,101]]
 const benches=[[30,49],[24,49],[84,82],[84,93],[83,100],[83,105]].map(([u,v],i)=>{
  const [x,z]=pt(u,v)
  return {x,z,yaw:Math.atan2(-.574,.819)+(i>1?Math.PI/2:0)}
 })
 return {outline:outline.flat(),segments,gates,visit,pt,porch,stairHeight,lawns,beds,trees:trees.map(q=>pt(...q)),benches}
}

// Draw yard details onto the existing ground tiles, with no extra textures.
export function paintYard(school,shape){
 const {pt,outline,lawns}=school
 const path=(points,...style)=>shape(points.flatMap(q=>pt(...q)),...style)
 const rect=(l,t,r,b,...style)=>path([[l,t],[r,t],[r,b],[l,b],[l,t]],...style)
 shape(outline,'#a5a29b')
 // Worn fan of lighter paving between the hall and the schoolyard.
 rect(34,40,41,52,'#bdb7aa')
 for(let i=1;i<10;i++)path([[34,40+i*1.2],[41,40+i*1.2]],null,'#8e887e',.085)
 for(let i=1;i<6;i++)path([[34+i*1.17,40],[34+i*1.17,52]],null,'#8e887e',.085)
 for(const [i,bed] of lawns.entries())rect(...bed,i%2?'#7a8a50':'#86945a','#ccc5b4',.32)
 for(const [a,b,c,d] of school.segments)shape([a,b,c,d],null,'#55432e55',.56)
 const paint=[null,'#fff3d4cc',.18]
 rect(87,74,122,97,'#9b7562')
 rect(90,78,119,93,'#718786',...paint.slice(1))
 path([[104.5,78],[104.5,93]],...paint)
 function circle(u,v,r,start=0,arc=2*Math.PI){
  path(Array.from({length:41},(_,i)=>[u+r*Math.cos(start+arc*i/40),v+r*Math.sin(start+arc*i/40)]),...paint)
 }
 circle(104.5,85.5,1.8)
 for(const sign of [-1,1]){
  const x=104.5+14.5*sign
  rect(x,83,x-5.8*sign,88,'#a46d52',...paint.slice(1))
  circle(x-5.8*sign,85.5,1.8)
  circle(x-1.6*sign,85.5,6.6,sign>0?Math.PI/2:-Math.PI/2,Math.PI)
 }
}
