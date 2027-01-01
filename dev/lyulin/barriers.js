import * as T from '../wreckshift/vendor/three.module.min.js'
import {boulevardRails,onBoulevard} from './median.js?v=life52'
import {start,spawn,walk} from './world.js'

// One panel per instance. Local +Z follows the line, X is across the curb.
// The supports are split across panel ends so bends can share a post.
function panel(kind,low){
 const xyz=[],rgb=[],normals=[],indexes=[],unit=new T.BoxGeometry()
 const v=new T.Vector3(),color=new T.Color()
 function piece(tint,x,y,z,w,h,d,pitch=0){
  const at=xyz.length/3,cs=Math.cos(pitch),sn=Math.sin(pitch)
  color.setHex(tint)
  for(let i=0;i<unit.attributes.position.count;i++){
   v.fromBufferAttribute(unit.attributes.position,i)
   xyz.push(x+w*v.x,y+h*v.y*cs-d*v.z*sn,z/2.5+(h*v.y*sn+d*v.z*cs)/2.5)
   v.fromBufferAttribute(unit.attributes.normal,i)
   normals.push(v.x,v.y*cs-v.z*sn,v.y*sn+v.z*cs)
   rgb.push(color.r,color.g,color.b)
  }
  for(const k of unit.index.array)indexes.push(at+k)
 }
 const rail=kind==='railing',beam=kind==='guard_rail',wall=kind==='wall',school=kind==='school'
 const metal=rail?0x365466:0x375955
 for(const s of [-1,1]){
  const z=s*1.223
  if(school){
   piece(0x876335,0,1.08,z,.093,1.84,.054)
   piece(0x594e41,0,2.01,z,.11,.047,.055)
  }else if(wall){
   piece(0x958d81,0,.81,s*1.185,.334,1.62,.13)
   piece(0xbab5a8,0,1.64,s*1.18,.38,.085,.14)
  }else if(beam){
   piece(0x757e80,0,.39,z,.14,.78,.055)
   if(!low)piece(0x555f62,0,.057,s*1.195,.194,.114,.11)
  }else{
   const h=rail?1.09:1.55
   piece(metal,0,h*.5,z,.085,h,.055)
   piece(0x49535a,0,.085,s*1.2,.142,.17,.1)
   if(!low)piece(0x839192,0,h+.016,s*1.22,.094,.035,.06)
  }
 }
 if(school){
  // Chipped ochre paint, two low crossbars and a continuous concrete plinth.
  piece(0x90897c,0,.127,0,.256,.254,2.5)
  piece(0xbcb6a7,0,.267,0,.295,.052,2.49)
  piece(0x774635,0,.375,0,.051,.056,2.45)
  piece(0x966635,0,.688,0,.046,.039,2.45)
  piece(0xb68f52,0,1.91,0,.058,.068,2.45)
  const bars=low?11:15
  for(let i=1;i<=bars;i++){
   const z=i*2.445/(bars+1)-1.2225
   piece(i%3===0?0x996c3c:0xb28b53,0,1.145,z,.032,1.532,low?.044:.032)
   if(!low&&i%2)piece(0x7f4733,0,.543,z,.043,.298,.043)
  }
 }else if(beam){
  // Galvanised W-beam, two pressed ribs with returns on both faces.
  const profile=[[.068,.43],[.128,.488],[.128,.551],[.076,.617],[.128,.683],[.128,.746],[.068,.803]]
  for(const s of [-1,1]){
   for(let j=1;j<profile.length;j++){
    const [a,b]=profile[j-1],[c,d]=profile[j]
    const i=xyz.length/3
    for(const [x,y,z] of [[a,b,-.5],[c,d,-.5],[c,d,.5],[a,b,.5]]){
     xyz.push(s*x,y,z)
     v.set(s*(d-b),a-c,0).normalize()
     normals.push(v.x,v.y,0)
     color.setHex(j===3||j===6?0x8e999e:0xc2cbcd)
     rgb.push(color.r,color.g,color.b)
    }
    if(s>0)indexes.push(i,i+1,i+2,i,i+2,i+3)
    else indexes.push(i,i+2,i+1,i,i+3,i+2)
   }
   if(!low){
    for(const y of [.511,.716])piece(0x596066,.133*s,y,-1.16,.019,.039,.037)
    piece(0x505c60,.14*s,.61,-1.16,.045,.147,.122)
    piece(s>0?0xfef5de:0xfa6731,.167*s,.61,-1.16,.019,.106,.086)
   }else piece(s>0?0xfff5dd:0xed5524,.137*s,.61,-1.16,.034,.114,.087)
  }
  piece(0xa6b1b8,0,.80,0,.145,.024,2.5)
 }else if(wall){
  piece(0xb7ac96,0,.775,0,.232,1.55,2.34)
  piece(0x8f8c80,0,.14,0,.273,.28,2.46)
  piece(0xccc6b7,0,1.565,0,.295,.073,2.42)
 }else{
  const bottom=rail?.246:.184,top=rail?1.035:1.49
  piece(metal,0,bottom,0,.064,.053,2.456)
  piece(rail?0x4c7180:metal,0,top,0,.079,.07,2.456)
  if(rail){
   for(const s of [-1,1]){
    piece(metal,.016*s,.638,0,.031,.042,2.52,s*.303)
    if(!low)piece(0xecc055,0,.924,s*1.221,.09,.081,.058)
   }
  }else{
   const bars=low?7:12
   for(let i=1;i<=bars;i++)piece(0x436358,0,.872,i*2.5/(bars+1)-1.25,.037,1.365,.037)
   if(!low)piece(metal,0,1.294,0,.045,.036,2.43)
  }
 }
 unit.dispose()
 const g=new T.BufferGeometry()
 for(const [attribute,data] of [['position',xyz],['color',rgb],['normal',normals]]){
  g.setAttribute(attribute,new T.Float32BufferAttribute(data,3))
 }
 g.setIndex(indexes)
 return g
}

// A construction-time spatial index for circular and linear clearances.
// This includes service roads and footpaths that aren't part of car routing.
function zones(){
 const cells=new Map(),cell=v=>Math.floor(v/24)
 function put(x,z,r,u=x,v=z){
  const dx=u-x,dz=v-z
  const p={x,z,dx,dz,inv:1/(dx*dx+dz*dz||1),rr:r*r}
  for(let i=cell(Math.min(x,u)-r);i<=cell(Math.max(x,u)+r);i++)
   for(let j=cell(Math.min(z,v)-r);j<=cell(Math.max(z,v)+r);j++){
    const key=i*10000+j
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(p)
   }
 }
 function has(x,z){
  const nearby=cells.get(cell(x)*10000+cell(z))
  if(nearby)for(const p of nearby){
   const a=x-p.x,b=z-p.z,k=Math.min(1,Math.max(0,(a*p.dx+b*p.dz)*p.inv))
   if((a-k*p.dx)**2+(b-k*p.dz)**2<p.rr)return true
  }
  return false
 }
 return {put,has}
}

function plan(city,register){
 const data=city.data,keep=zones(),nearTrack=zones(),crossings=zones(),installed=zones()
 keep.put(spawn.x,spawn.z,11);keep.put(start.x,start.z,12)
 for(const p of city.stops)keep.put(p.x,p.z,17)
 for(const [x,z] of data.bus||[])keep.put(x,z,8)
 for(const [x,z] of data.stairways||data.entrances||[])keep.put(x,z,8)
 for(const [x,z] of data.crossings||[])keep.put(x,z,4.7)
 for(const j of city.junctions){
  keep.put(j.x,j.z,Math.hypot(j.w*.5+.5,4.65))
  crossings.put(j.x,j.z,21)
 }
 for(const s of data.businesses||[]){
  if(s.front)keep.put(...s.door,1.92,s.x,s.z)
  else if(!s.indoor)keep.put(s.x,s.z,1.75)
 }
 for(const s of data.shops||[]){
  const [x,z]=s.door||[s.x,s.z],r=city.street(s.x,s.z)
  keep.put(x,z,9,s.x,s.z)
  if(r.d<48)keep.put(s.x,s.z,6,r.x,r.z)
 }
 const boulevard=zones(),clearance=zones()
 for(const road of data.roads){
  const [w,,, ...xy]=road,divided=onBoulevard(data,road)
  for(let j=2;j<xy.length;j+=2){
   const margin=w>=6?.26:w>=4?.9:.42
   if(divided)clearance.put(xy[j-2],xy[j-1],Math.max(3.42,w/2-.74),xy[j],xy[j+1])
   ;(divided?boulevard:keep).put(xy[j-2],xy[j-1],w/2+margin,xy[j],xy[j+1])
  }
 }
 for(const path of data.rails||[]){
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i]
   keep.put(x,z,1.91,u,v)
   nearTrack.put(x,z,4.9,u,v)
  }
 }
 function blocked(x,z){
  return keep.has(x,z)||boulevard.has(x,z)||installed.has(x,z)||!city.inside({x,z},1)||city.blocks(x,z,.29)
 }
 function section(x,z,u,v,kind,median=false){
  const len=Math.hypot(u-x,v-z)
  if(len<1.6)return
  const n=Math.max(1,Math.round(len/2.48)),dx=(u-x)/n,dz=(v-z)/n
  let first=0,style=''
  function flush(j){
   const panels=j-first
   if(!style||panels<(kind?1:2))return
   const a=x+dx*first,b=z+dz*first,c=x+dx*j,d=z+dz*j
   register(style,a,b,c,d,panels)
   installed.put(a,b,.94,c,d)
  }
  // Break long runs for access. For every candidate check both ends and
  // the centre, so a driveway or crossing never gets a panel spanning it.
  for(let i=0;i<n;i++){
   const a=x+i*dx,b=z+i*dz,m=a+dx*.5,k=b+dz*.5
   let type=kind
   if(!type){
    if(crossings.has(m,k)||nearTrack.has(m,k))type='railing'
    else if(median)type='guard_rail'
   }
   if(type&&(i%15===14||blocked(a,b)||blocked(a+dx,b+dz)||blocked(m,k)))type=''
   if(type!==style){flush(i);first=i;style=type}
  }
  flush(n)
 }
 // Use the same gaps as the map and gate leaves. Generic roadside breaks
 // would create extra entrances. Short runs keep the long sides in view.
 const schools=[data.school,data.pasteur].filter(Boolean)
 for(const g of schools.flatMap(s=>s.gates))keep.put(g.x,g.z,g.width/2+1.6)
 for(const [x,z,u,v] of schools.flatMap(s=>s.segments)){
  const n=Math.max(1,Math.round(Math.hypot(u-x,v-z)/2.5)),dx=(u-x)/n,dz=(v-z)/n
  for(let i=0;i<n;i+=6){
   const j=Math.min(i+6,n)
   register('school',x+dx*i,z+dz*i,x+dx*j,z+dz*j,j-i)
  }
  installed.put(x,z,.94,u,v)
 }
 // Mapped features take precedence over decorative curb protection.
 for(const [kind,...xy] of data.fences||[]){
  for(let j=2;j<xy.length;j+=2)section(xy[j-2],xy[j-1],xy[j],xy[j+1],kind)
 }
 // Don't block adjacent panels of the same run with our own spacing checks.
 const dividers=[]
 boulevardRails(data,(x,z)=>keep.has(x,z)||installed.has(x,z)||clearance.has(x,z)||
  !city.inside({x,z},1)||city.blocks(x,z,.29),(a,b,c,d)=>dividers.push([a,b,c,d]))
 for(const [a,b,c,d] of dividers){
  register('guard_rail',a,b,c,d,1)
  installed.put(a,b,1.3,c,d)
 }
 for(const road of data.roads){
  const [w,one,id,...xy]=road
  if(w<6.5||(!id&&w<7.5))continue
  for(let j=2;j<xy.length;j+=2){
   const a=xy[j-2],b=xy[j-1],x=xy[j],z=xy[j+1]
   if(Math.hypot(x-a,z-b)<6)continue
   const yaw=Math.atan2(x-a,z-b)
   for(const side of [-1,1]){
    if(side===-1&&onBoulevard(data,road))continue
    if(data.metroLanes?.get(road)?.sections.get(j)?.[side])continue
    const edge=walk({x:0,z:0},yaw,0,(w/2+.44)*side)
    section(a+edge.x,b+edge.z,x+edge.x,z+edge.z,'',one&&side===-1&&w>=7.5)
   }
  }
 }
}

// Build once after loading district, features and shop data. For a route
// smoke test, board the van at spawn and drive straight to Vitosha stop.
// The rail at walk(start,start.yaw,28,-4.19) is on the left of the road.
// city.obstacle at that point should report metal, and the road should stay clear.
export function barriers(scene,city,low){
 const cells=new Map(),types=['fence','wall','guard_rail','railing','school']
 const tile=v=>Math.floor(v/96),range=low?113:161
 plan(city,(kind,a,b,c,d,count)=>{
  const x=(a+c)*.5,z=(b+d)*.5,key=tile(x)*10000+tile(z)
  if(!cells.has(key))cells.set(key,[])
  const id=types.indexOf(kind)
  if(id<0)return
  const dx=(c-a)/count,dz=(d-b)/count,sections=[]
  cells.get(key).push({x,z,id,count,a,b,dx,dz,sections})
  if(kind==='school')city.addBarrier(a,b,c,d,.147,'wall','school')
  else for(let j=0;j<count;j++){
   sections.push(city.addBarrier(a+j*dx,b+j*dz,a+(j+1)*dx,b+(j+1)*dz,
    id===1?.166:id===2?.144:.064,id<2?'wall':'metal',kind))
  }
 })
 // Size each instance buffer for the busiest visible group of cells. No
 // collidable panel is silently dropped when the road gets busier.
 const radius=Math.ceil(range/96),max=types.map(()=>1)
 const totals=new Map()
 for(const [key,runs] of cells){
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
   const k=key+i*10000+j
   if(!totals.has(k))totals.set(k,types.map(()=>0))
   const t=totals.get(k)
   for(const {id,count} of runs)max[id]=Math.max(max[id],t[id]+=count)
  }
 }
 const meshes=types.map((kind,id)=>{
  const material=low?new T.MeshLambertMaterial({vertexColors:true}):
   new T.MeshStandardMaterial({vertexColors:true,metalness:id===1?0:id===2?.51:.23,roughness:id===2?.43:.77})
  const m=new T.InstancedMesh(panel(kind,low),material,max[id])
  m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=true
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)
  return m
 })
 const mat=new T.Matrix4()
 let px=Infinity,pz=Infinity,revision=-1,previous
 return (x,z,view)=>{
  const stable=previous===view||previous&&view&&Math.cos(previous.heading-view.heading)>.988&&Math.abs(view.angle-previous.angle)<.055
  if(stable&&revision===city.damage.revision&&(x-px)**2+(z-pz)**2<81)return
  previous=view
  revision=city.damage.revision
  px=x;pz=z
  for(const m of meshes)m.count=0
  for(let i=tile(x-range);i<=tile(x+range);i++)for(let j=tile(z-range);j<=tile(z+range);j++){
   const runs=cells.get(i*10000+j)
   if(!runs)continue
   for(const run of runs){
    if((x-run.x)**2+(z-run.z)**2>range**2)continue
    const {id,a,b,dx,dz,count}=run,m=meshes[id]
    const n=1/Math.hypot(dx,dz)
    mat.set(dz*n,0,dx,0, 0,1,0,0, -dx*n,0,dz,0, 0,0,0,1)
    for(let k=.5;k<count;k++){
     if(run.sections[k-.5]?.broken)continue
     const u=a+k*dx,v=b+k*dz,d=(x-u)**2+(z-v)**2
     // The front and rear shadow receivers extend beyond the eye.
     // Include whole panels and a safety margin for the cached camera.
     if(view&&d>46*46&&!view.includes(u,v,19+Math.sqrt(d)*.24+.5/n))continue
     mat.setPosition(u,0,v)
     m.setMatrixAt(m.count++,mat)
    }
   }
  }
  for(const m of meshes){
   m.visible=m.count>0
   if(!m.visible)continue
   m.instanceMatrix.clearUpdateRanges()
   m.instanceMatrix.addUpdateRange(0,16*m.count)
   m.instanceMatrix.needsUpdate=true
  }
 }
}
