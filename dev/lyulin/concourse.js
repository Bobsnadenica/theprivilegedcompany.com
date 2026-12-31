import {dist,walk,turn,clamp} from './world.js'

// The numbered entrances are street features. These connections and their
// order along the platform are a game layout, not a tunnel survey.
const layouts={
 'Люлин':[['Сливница',[1,2]],['Западен парк',[3,4]]],
 'Сливница':[['Обеля',[1,2]],['Люлин',[3,4]]],
 'Западен парк':[['Люлин',[1,2]],['Вардар',[3,4,5,6,7,8]]]
}
export function arrange(station){
 return (layouts[station.name]||[]).map(([toward,refs],i)=>{
  const doors=station.doors.filter(d=>refs.includes(Number(d.ref)))
  const end={toward,doors,sign:i?-1:1,label:refs.join(' · ')}
  for(const d of doors)d.end=end
  return end
 })
}

const middle=path=>path.sample(path.length/2)
// Link actual midpoints with a tangent aligned to the opening at each
// end. Use an arc-length table so speed is constant even around a bend.
function join(inner,outer){
 const gate=path=>{
  const p=middle(path)
  return {...p,yaw:p.yaw+Math.PI/2}
 }
 const a=gate(inner),b=gate(outer),lead=2.2
 const u=walk(a,a.yaw,lead),v=walk(b,b.yaw,-lead)
 const reach=Math.min(23,dist(u,v)*.38)
 const c=walk(u,a.yaw,reach),d=walk(v,b.yaw,-reach)
 const points=[{...u,yaw:a.yaw,s:lead}]
 for(let i=1;i<=128;i++){
  const t=i/128,r=1-t
  const at=k=>r*r*r*u[k]+3*r*r*t*c[k]+3*r*t*t*d[k]+t*t*t*v[k]
  const tangent=k=>r*r*(c[k]-u[k])+2*r*t*(d[k]-c[k])+t*t*(v[k]-d[k])
  const p={x:at('x'),z:at('z'),yaw:Math.atan2(tangent('x'),tangent('z'))}
  p.s=points.at(-1).s+dist(points.at(-1),p)
  points.push(p)
 }
 const length=points.at(-1).s+lead
 function sample(s,side=0){
  let x,z,yaw
  if(s<lead||s>=length-lead){
   const start=s<lead?a:b
   yaw=start.yaw
   return {...walk(start,yaw,s<lead?s:s-length,side),yaw,y:a.y}
  }
  let lo=0,hi=points.length-1
  while(hi-lo>1){
   const m=(lo+hi)>>1
   if(points[m].s<s)lo=m
   else hi=m
  }
  const p=points[lo],q=points[hi],t=(s-p.s)/(q.s-p.s)
  x=p.x+(q.x-p.x)*t;z=p.z+(q.z-p.z)*t
  yaw=p.yaw+turn(p.yaw,q.yaw)*t
  return {...walk({x,z},yaw,0,side),yaw,y:a.y}
 }
 return {inner,outer,sample,length,end:inner.end,stalls:[]}
}

export function connectWalkways(end,routes){
 const paths=routes.filter(p=>p.a.end===end&&p.b.end===end)
 if(!paths.length)return
 // Looking from the first pavement to the second, the platform is
 // always to the right. Sort by projection onto that local axis.
 const ref=middle(paths[0])
 const rank=p=>{const m=middle(p);return m.x*Math.cos(ref.yaw)-m.z*Math.sin(ref.yaw)}
 paths.sort((p,q)=>rank(p)-rank(q))
 end.paths=paths
 end.links=[]
 for(const [i,path] of paths.entries()){
  path.end=end
  path.label=path.a.label.replace('Изход ','')+' / '+path.b.label.replace('Изход ','')
  if(!i)continue
  const prev=paths[i-1]
  const corridor=join(prev,path)
  prev.outward=path.inward=corridor
  end.links.push(corridor)
 }
}

// Switch coordinates at the same physical point. The player's heading
// stays in world space, including when backing up across the threshold.
export function junction(trip,along,side){
 const {path,s}=trip
 if(path.inner){
  if(s>1.035&&s<path.length-1.035)return
  const atStart=s<=1.035
  if(atStart?along>=0:along<=0)return
  const next=atStart?path.inner:path.outer
  Object.assign(trip,{path:next,s:next.length/2+trip.side,
   side:atStart?-s:path.length-s,forward:side>=0})
  return
 }
 const offset=s-path.length/2
 if(Math.abs(offset)>1.04||Math.abs(side)<.00001)return
 const right=trip.side>=1.035&&side>0,left=trip.side<=-1.035&&side<0
 if(!left&&!right)return
 const link=right?path.inward:path.outward
 if(link){
  Object.assign(trip,{path:link,s:right?link.length-trip.side:-trip.side,
   side:clamp(offset,-1.035,1.035),forward:left})
 }else if(right)trip.platform=true
}
