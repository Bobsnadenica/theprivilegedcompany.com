import * as T from '../wreckshift/vendor/three.module.min.js'
import {faceMaterial} from './faces.js?v=human23'
import {tailored} from './tailoring.js?v=human23'
import {createPerson} from './people.js?v=ride40'
import {rand,turn,clamp,dist} from './world.js'
import {maxReserves} from './encounter.js?v=life52'
import {footRoute,readyToCross} from './crosswalk.js'

// The pool is recycled beyond the player’s immediate neighbourhood. Sampling
// mapped footways and both sides of wide roads avoids random walks over lawns.
function paths(roads,layouts){
  const cells=new Map()
  const key=(x,z)=>Math.floor(x/64)*1000+Math.floor(z/64)
  for(const road of roads){
    const [w,,, ...xy]=road
    if(w>3&&w<=6)continue
    for(let i=2;i<xy.length;i+=2){
      const x=xy[i-2],z=xy[i-1],u=xy[i]-x,v=xy[i+1]-z,len=Math.hypot(u,v)
      if(len<10)continue
      const dx=u/len,dz=v/len
      const section=layouts?.get(road)?.sections.get(i)
      for(const side of w>6?[-1,1]:[0]){
        const shift=side*((section?.[side]?.edge??w*.5)+1.78)
        const lane={x:x-shift*dz,z:z+shift*dx,dx,dz,len,wide:side!==0||w>2}
        const count=Math.ceil(len/13)
        for(let j=0;j<count;j++){
          const s=len*(j+.5)/count,id=key(lane.x+s*dx,lane.z+s*dz)
          if(!cells.has(id))cells.set(id,[])
          cells.get(id).push({lane,s})
        }
      }
    }
  }
  return p=>{
    const candidates=[],id=key(p.x,p.z)
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const list=cells.get(id+i*1000+j)
      if(list)candidates.push(...list)
    }
    return candidates
  }
}
function shadows(count){
  const pixels=new Uint8Array(32*32*4)
  for(let i=0;i<32*32;i++){
    const d=((i%32-15.5)**2+((i>>5)-15.5)**2)/256
    pixels[i*4+3]=179*Math.max(0,1-d)**2
  }
  const map=new T.DataTexture(pixels,32,32)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1.37,.94).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }),count)
  mesh.count=0
  mesh.frustumCulled=false
  return mesh
}
// Plan a short walk from a shop threshold out to a mapped footpath. All legs
// stay on the public side of the door. Cache rejected sites as well as routes.
function shoppingRoute(shop,choices,safe){
  const [x,z]=shop.door,[nx,nz]=shop.outside
  const exit=d=>({x:x+d*nx,z:z+d*nz})
  // A mapped service lane sometimes runs flush with the door. Begin on
  // its walkable side in that case, never in the middle of moving traffic.
  let threshold=1,start=exit(threshold)
  while(!safe(start.x,start.z)){
    if(threshold>=9)return null
    threshold+=.5
    start=exit(threshold)
  }
  function leg(a,b){
    const u=b.x-a.x,v=b.z-a.z,len=Math.hypot(u,v)
    if(len<.5)return null
    const n=Math.ceil(len/.55)
    for(let i=1;i<=n;i++)if(!safe(a.x+u*i/n,a.z+v*i/n))return null
    return {x:a.x,z:a.z,dx:u/len,dz:v/len,len}
  }
  for(const distance of [threshold+3.1,threshold+1.7,threshold+.9]){
    const apron=exit(distance),first=leg(start,apron)
    if(!first)continue
    const paths=[]
    for(const {lane} of choices){
      const u=apron.x-lane.x,v=apron.z-lane.z
      if(u*u+v*v>(lane.len+13)**2)continue
      const t=clamp(u*lane.dx+v*lane.dz,1,lane.len-1)
      const join={x:lane.x+t*lane.dx,z:lane.z+t*lane.dz}
      const d=(apron.x-join.x)**2+(apron.z-join.z)**2
      if(d<13**2&&(join.x-x)*nx+(join.z-z)*nz>distance-.75)paths.push({d,lane,t,join})
    }
    paths.sort((a,b)=>a.d-b.d)
    const seen=new Set()
    for(const {lane,t,join,d} of paths){
      if(seen.has(lane))continue
      seen.add(lane)
      const connect=leg(apron,join)
      if(!connect&&d>.25)continue
      const dir=lane.len-t>t?1:-1
      for(const sign of [dir,-dir]){
        const end=clamp(t+sign*16,1,lane.len-1)
        if(Math.abs(end-t)<4)continue
        const follow=leg(connect?join:apron,{x:lane.x+end*lane.dx,z:lane.z+end*lane.dz})
        if(follow)return connect?[first,connect,follow]:[first,follow]
      }
    }
    // Smaller streets may have no mapped sidewalk. Follow the storefront,
    // leaving a buffer beside display panels and curbside bollards.
    for(const dir of [1,-1])for(const len of [12,7,4]){
      const along=leg(apron,{x:apron.x+nz*dir*len,z:apron.z-nx*dir*len})
      if(along)return [first,along]
    }
  }
  return null
}

export function createCrowd(scene,city,low,encounter,soften){
  // Keep the player and named actors solid. Ordinary passers-by share
  // one material that clears the camera when someone walks in front.
  let streetCloth,streetFace
  function resident(seed,shopping,officer){
    const model=createPerson(seed,shopping,officer)
    if(soften&&!officer){
      const body=model.children.find(m=>m.isSkinnedMesh)
      if(body){
        if(!streetCloth){
          streetCloth=tailored();soften(streetCloth)
          streetFace=faceMaterial()
          soften(streetFace)
        }
        model.userData.softFace=streetFace
        body.material=streetCloth
      }
    }
    return model
  }
  // The pool reuses rigs for new residents only once their party leaves
  // the neighbourhood. A fallen resident stays on the ground until then.
  function recycle(a){
    a.chatUntil=a.grudge=a.filming=a.startled=a.waryUntil=0
    a.model.userData.stopRecording()
    a.model.visible=false;a.fight=null;a.hit=null;a.dead=null;a.health=100
    a.alert=0;a.cooldown=0;a.travel=a.poseTime=a.nextPose=0;a.notice=a.heardUntil=0;a.pace=0;a.yieldSide=0
  }
  const random=rand(82415),nearby=paths(city.data.roads.concat(
    (city.data.businesses||[]).flatMap(s=>s.aisles||[]),
    (city.data.park?.trails||[]).map(([,,w,...xy])=>[Math.min(3,w),0,0,...xy])),city.data.metroLanes)
  const parties=[],actors=[],count=low?24:44
  const stores=[...(city.data.shops||[]),...(city.data.businesses||[]).filter(s=>s.front&&!s.indoor)]
    .filter(s=>s.door&&s.outside),mapped=new Map()
  const busStops=city.data.bus||[]
  const maxDrivers=3,patrols=2,reserves=[]
  const neighbours=[]
  const shade=shadows(count+maxDrivers+patrols+maxReserves+6),matrix=new T.Matrix4(),prone=new T.Vector3(1.05,1,1.96)
  scene.add(shade)
  for(let i=0;i<count+patrols;){
    const officer=i>=count
    const members=[],pair=i%6===1&&i+1<count
    const shopping=!officer&&i%6===3
    for(let k=0;k<(pair?2:1);k++){
      const model=resident(++i,shopping,officer)
      model.visible=false
      scene.add(model)
      const person={model,officer,shopping,x:0,z:0,lateral:pair?(k?-.51:.51):random()*.34-.17,noise:random()*6.28}
      members.push(person)
      actors.push(person)
    }
    // Vary cadence without drawing a different speed every frame.
    const commute=!pair&&!officer&&!shopping&&i%3===2
    parties.push({members,pair,shopping,commute,active:false,retry:0})
  }
  for(const g of parties)if(g.pair&&g.members.length===2){
    g.members[0].friend=g.members[1];g.members[1].friend=g.members[0]
  }
  if(encounter){encounter.actors=actors;encounter.dispatch=dispatch}
  // At the start of a walk, put one passer-by and one beat officer on
  // real pavement in view. Further patrols use the normal recycling pool.
  parties[0].near=4.5
  parties.at(-2).near=16
  function nearbyLane(g,p,traffic){
    let best=null,score=Infinity
    const sx=Math.sin(p.yaw),sz=Math.cos(p.yaw),officer=g.members[0].officer
    // At a station the paths on the basemap stop at the pavement. Include
    // the tiled approach itself, leaving its central tactile guide clear.
    const approaches=[]
    if(!officer)for(const d of city.metroViews||[]){
      if(Math.hypot(d.x-p.x,d.z-p.z)>11)continue
      const dx=Math.sin(d.yaw),dz=Math.cos(d.yaw)
      for(const side of [.86,-.86]){
        const x=d.x-11*dx-side*dz,z=d.z-11*dz+side*dx
        approaches.push({lane:{x,z,dx,dz,len:11}})
      }
    }
    for(const {lane} of approaches.concat(choices)){
      const {x,z,dx,dz,len}=lane
      const t=(p.x+sx*g.near-x)*dx+(p.z+sz*g.near-z)*dz
      const s=clamp(t,2,len-2),u=x+s*dx,v=z+s*dz
      const ahead=(u-p.x)*sx+(v-p.z)*sz,side=(u-p.x)*sz-(v-p.z)*sx
      const rank=(ahead-g.near)**2+(Math.abs(side)-1.2)**2
      if(ahead<2.8||rank>(officer?196:52)||rank>=score||!safe(u,v))continue
      if(actors.some(a=>a.model.visible&&(a.x-u)**2+(a.z-v)**2<3.5))continue
      if(traffic.some(a=>(a.x-u)**2+(a.z-v)**2<11))continue
      if(encounter&&!encounter.sees({x:u,z:v},p))continue
      if(officer&&encounter&&actors[0].model.visible&&!encounter.game.clearPath({x:u,z:v},actors[0]))continue
      best={lane,s,x:u,z:v,dir:dx*sx+dz*sz<0?1:-1}
      score=rank
    }
    if(!best)return false
    const {x,z,lane,s,dir}=best,a=g.members[0]
    Object.assign(g,{lane,s,dir,active:true,pace:1.13,wait:a.officer?2:5.5,until:7,reverse:false})
    a.x=x;a.z=z;a.lateral=0;a.rejoining=false
    a.model.rotation.y=Math.atan2(dir*lane.dx,dir*lane.dz)
    a.model.visible=true
    return true
  }
  function blocked(x,z,radius){
    // The local obstacle index also contains the building outlines.
    return city.obstacle ? city.obstacle(x,z,radius)||city.blocks(x,z) : city.blocks(x,z,radius)
  }
  function safe(x,z){
    if(!city.inside({x,z},3)||blocked(x,z,.62))return false
    const game=encounter?.game
    if(game?.carIndex&&game.nearCars({x,z}).some(v=>Math.abs(v.x-x)<4&&Math.abs(v.z-z)<4&&game.vehicleGap(v,{x,z})<.47))return false
    const road=city.street(x,z)
    return road.d>road.w*.5+.7&&city.track.closest(x,z).d>3.5
  }
  let choices=[],shops=[],lastX=Infinity,lastZ=Infinity,first=true
  // At a break in the map, continue along a connected pavement. Only
  // connect lanes when every member can walk the short link safely.
  function continueWalk(g){
    const from=g.lane,fx=from.dx*g.dir,fz=from.dz*g.dir
    const px=from.x+from.dx*g.s,pz=from.z+from.dz*g.s
    let best,score=7
    const seen=new Set()
    for(const {lane} of choices){
      if(lane===from||seen.has(lane)||g.pair&&!lane.wide)continue
      seen.add(lane)
      const {x,z,dx,dz,len}=lane
      const dot=dx*fx+dz*fz,dir=dot>=0?1:-1
      const s=clamp((px-x)*dx+(pz-z)*dz,1,len-1)+dir*.65
      if(dir>0?len-s<4:s<4)continue
      const u=x+s*dx-px,v=z+s*dz-pz,d=Math.hypot(u,v)
      const rank=d+2*(1-Math.abs(dot))
      if(d>3.7||rank>=score||u*fx+v*fz<-.1)continue
      if(!g.members.every(a=>{
        const tx=x+s*dx-a.lateral*dz*dir*g.dir,tz=z+s*dz+a.lateral*dx*dir*g.dir
        const n=Math.max(1,Math.ceil(Math.hypot(tx-a.x,tz-a.z)/.52))
        for(let i=1;i<=n;i++)if(!safe(a.x+(tx-a.x)*i/n,a.z+(tz-a.z)*i/n))return false
        return safe(tx+dir*dx,tz+dir*dz)
      }))continue
      best={lane,s,dir};score=rank
    }
    if(!best)return false
    for(const a of g.members){a.lateral*=g.dir*best.dir;a.rejoining=true}
    Object.assign(g,best)
    return true
  }
  // Dispatch from mapped pavements, favouring different approaches and
  // a clear run to the reported location. Reuse the same reserve rigs.
  function dispatch(p,number,landing){
    const game=encounter.game,vehicles=[...game.cars,...game.traffic,game.tram,...(city.buses||[])]
    const points=[]
    const open=q=>!actors.some(a=>a.model.visible&&
      (a.x-q.x)**2+(a.z-q.z)**2<(a.officer?64:4))
    const clear=q=>!vehicles.some(v=>Math.abs(q.x-v.x)<8&&Math.abs(q.z-v.z)<8&&game.vehicleGap(v,q)<1)
    for(const {lane,s} of choices){
      const {dx,dz}=lane
      const x=lane.x+dx*s,z=lane.z+dz*s,d=Math.hypot(x-p.x,z-p.z)
      // Leave space for the first patrol to react before backup arrives.
      // Avoid materialising a reserve in the next row of parked cars.
      if(d<27||d>52||!safe(x,z))continue
      const at={x,z}
      if(!clear(at))continue
      const forward=((x-p.x)*Math.sin(p.yaw)+(z-p.z)*Math.cos(p.yaw))/d
      const rank=d+Math.max(0,forward)*12+(game.clearPath(p,at)?0:21)
      points.push({lane,s,x,z,rank})
    }
    points.sort((a,b)=>a.rank-b.rank)
    // Some courtyards lack mapped paths. Use the same dry, walkable
    // landing checks as the map, then patrol a short segment on foot.
    function courtyard(){
      let candidate
      for(const radius of [28,40,50])for(let i=0;i<20;i++){
        const yaw=p.yaw+Math.PI+i*2.4,dx=-Math.sin(yaw),dz=-Math.cos(yaw)
        const x=p.x-dx*radius,z=p.z-dz*radius,at={x,z}
        if(!safe(x,z)||!open(at)||!clear(at))continue
        const land=game.landing(at)
        if(!land||land.x!==x||land.z!==z)continue
        const q={x,z,s:5,lane:{x:x-5*dx,z:z-5*dz,dx,dz,len:10}}
        if(game.clearPath(p,at))return q
        candidate??=q
      }
      return candidate
    }
    for(let i=0;i<Math.min(number,maxReserves);i++){
      let group=reserves[i]
      if(group?.active)continue
      const fromCar=landing&&open(landing)&&clear(landing)&&safe(landing.x,landing.z)&&
        {x:landing.x,z:landing.z,s:2,lane:{x:landing.x-2,z:landing.z,dx:1,dz:0,len:4}}
      const start=fromCar||points.find(open)||courtyard()
      landing=null
      if(!start)break
      if(!group){
        const model=createPerson(101+i,false,true)
        const cop={model,officer:true,reserve:true,lateral:0,noise:i*2}
        scene.add(model);actors.push(cop)
        group={members:[cop],reserve:true}
        parties.push(group);reserves.push(group)
      }
      const {lane,s,x,z}=start,a=group.members[0]
      Object.assign(group,{active:true,lane,s,dir:1,pace:1.26,wait:0,until:7,reverse:false})
      Object.assign(a,{x,z,hit:null,alert:0,cooldown:0,rejoining:false})
      a.model.rotation.y=Math.atan2(p.x-x,p.z-z)
      a.model.visible=true
      if(fromCar)encounter.alert(a,encounter.where||p,.47)
    }
  }
  // Match a commuter to the nearest clear pavement at a real stop.
  // Leave them on that pavement after the wait, including when a bus passes.
  function placeCommuter(g,p){
    if(!g.commute)return false
    const a=g.members[0]
    for(const [x,z] of busStops){
      const d=(x-p.x)**2+(z-p.z)**2
      if(d>77**2||d<(first?6:51)**2)continue
      let best=7**2,target
      for(const {lane} of choices){
        const s=clamp((x-lane.x)*lane.dx+(z-lane.z)*lane.dz,2,lane.len-2)
        const u=lane.x+lane.dx*s,v=lane.z+lane.dz*s
        const score=(u-x)**2+(v-z)**2
        if(score>=best||!safe(u,v)||actors.some(b=>b.model.visible&&(u-b.x)**2+(v-b.z)**2<3))continue
        best=score;target={lane,s,u,v}
      }
      if(!target)continue
      const {lane,s,u,v}=target,road=city.street(u,v)
      const yaw=Math.atan2(road.x-u,road.z-v)
      Object.assign(g,{lane,s,active:true,dir:s<lane.len/2?1:-1,pace:1.55,wait:4+random()*11,until:18,reverse:false,stopYaw:yaw})
      Object.assign(a,{x:u,z:v,rejoining:false})
      a.model.visible=true;a.model.rotation.y=yaw
      return true
    }
    return false
  }
  function placeShopper(g,p){
    for(const shop of shops){
      if(!first&&(shop.x-p.x)**2+(shop.z-p.z)**2<53**2)continue
      if(parties.some(other=>other.active&&other.shop===shop))continue
      if(!mapped.has(shop))mapped.set(shop,shoppingRoute(shop,choices,safe))
      const route=mapped.get(shop)
      if(!route)continue
      const lane=route[0]
      if(actors.some(a=>a.model.visible&&(a.x-lane.x)**2+(a.z-lane.z)**2<2.8))continue
      // Pick a different available resident for each shop. Reuse models
      // already in the pool so a district change needs no new GPU resources.
      const free=parties.filter(h=>h.shopping&&!h.active)
      const other=free[shop.block%free.length]||g
      const members=g.members
      g.members=other.members;other.members=members
      g.shop=shop;g.route=route;g.stage=0
      g.lane=lane;g.s=0;g.dir=1;g.pace=.92+random()*.32
      g.wait=random()*1.1;g.until=6+random()*11;g.active=true;g.reverse=false
      const a=g.members[0]
      a.x=lane.x;a.z=lane.z;a.rejoining=false;a.model.visible=true
      a.model.rotation.y=Math.atan2(lane.dx,lane.dz)
      return true
    }
    return false
  }
  // Give one of the ordinary walkers a route over a nearby, clear
  // crossing. Use the existing pool and rejoin the pavement afterwards.
  const signals=(city.junctions||[]).filter(j=>j.signal&&j.cross&&j.w>=4.2&&j.w<=14)
  function placeCrossing(g,p,traffic){
    const game=encounter?.game
    if(!game||g.pair||g.shopping||g.near||g.members[0].officer||parties.some(h=>h.active&&h.crossing))return false
    const clear=(x,z)=>!blocked(x,z,.45)&&city.track.closest(x,z).d>3.5&&
      !(game.carIndex&&game.nearCars({x,z}).some(c=>Math.abs(c.x-x)<4&&Math.abs(c.z-z)<4&&game.vehicleGap(c,{x,z})<.47))
    for(const j of signals.filter(q=>dist(p,q)<86).sort((a,b)=>dist(p,a)-dist(p,b))){
      if(dist(p,j)<(first?9:60))continue
      const lane=footRoute(j,safe,clear)
      if(!lane||actors.some(a=>a.model.visible&&dist(a,lane)<2)||traffic.some(t=>dist(t,lane)<3))continue
      const a=g.members[0]
      Object.assign(g,{lane,s:0,dir:1,active:true,pace:1.69,wait:.35,until:20,reverse:false,crossing:j,walking:false})
      Object.assign(a,{x:lane.x,z:lane.z,lateral:0,rejoining:false})
      a.model.rotation.y=Math.atan2(lane.dx,lane.dz)
      a.model.visible=true
      return true
    }
    return false
  }
  function advanceCrossing(g,dt,player,traffic){
    const j=g.crossing,t=encounter.game.trafficTime,a=g.members[0],{len}=g.lane
    if(a.hit||a.dead||a.fight)return
    if(!g.walking){
      if(g.wait||!readyToCross(j,t,len,traffic)||!readyToCross(j,t,len,city.buses||[]))return
      if(player.type!=='foot'&&!readyToCross(j,t,len,[player]))return
      g.walking=true
    }
    // Let a walker finish if they had to dodge an obstruction. The bus
    // and car controllers both observe the short extension via redAhead.
    j.waitForWalker=t+.4
    g.s=clamp(g.s+g.dir*g.pace*dt,0,len)
    if(g.s!==0&&g.s!==len)return
    const {x,z,dx,dz}=g.lane
    if(Math.hypot(x+dx*g.s-a.x,z+dz*g.s-a.z)>.4)return
    g.walking=false
    g.wait=.82
    if(continueWalk(g)){g.crossing=null;g.pace=1.23}
    else g.dir*=-1
  }
  function place(g,p,traffic){
    g.shop=null;g.route=null;g.stopYaw=null
    g.crossing=null
    if(first&&g.near&&nearbyLane(g,p,traffic))return true
    if(g.shopping&&placeShopper(g,p))return true
    if(placeCrossing(g,p,traffic)||placeCommuter(g,p))return true
    const close=first&&!parties[2].active?choices.filter(({lane,s})=>{
      const x=lane.x+lane.dx*s-p.x,z=lane.z+lane.dz*s-p.z
      return x*x+z*z<22**2&&x*Math.sin(p.yaw)+z*Math.cos(p.yaw)>7
    }):[]
    for(let attempt=0;attempt<48&&choices.length;attempt++){
      const pool=attempt<20&&close.length?close:choices
      const {lane,s}=pool[Math.floor(random()*pool.length)]
      if(!lane.wide&&g.pair)continue
      const {dx,dz}=lane
      const at=clamp(s+(random()-.5)*8,2,lane.len-2)
      const x=lane.x+dx*at,z=lane.z+dz*at,rx=x-p.x,rz=z-p.z
      const distance=rx*rx+rz*rz
      if(distance>(first&&attempt<20?50:93)**2||distance<(first?7:53)**2)continue
      // The second officer covers a different block. A smaller pedestrian
      // pool on phones used to put both patrols at the starting stairway.
      if(first&&g.members[0].officer&&!g.near&&distance<38**2)continue
      if(attempt<14&&rx*Math.sin(p.yaw)+rz*Math.cos(p.yaw)<0)continue
      if(actors.some(a=>a.model.visible&&(a.x-x)**2+(a.z-z)**2<32))continue
      if(traffic.some(a=>(a.x-x)**2+(a.z-z)**2<11))continue
      if(!g.members.every(a=>safe(x-a.lateral*dz,z+a.lateral*dx)))continue
      g.lane=lane;g.s=at;g.dir=random()>.5?1:-1;g.pace=1.05+random()*.67
      if(g.commute)g.pace=1.48+random()*.29
      if(g.pair)g.pace=1.04+random()*.26
      g.wait=random()<.19?random()*3.8:0
      g.until=3+random()*11;g.active=true;g.reverse=false
      for(const a of g.members){
        a.x=x-a.lateral*dz;a.z=z+a.lateral*dx;a.rejoining=false
        a.model.rotation.y=Math.atan2(dx*g.dir,dz*g.dir)
        a.model.visible=true
      }
      return true
    }
    return false
  }
  // Sweep the vehicle footprint between rendered frames. Physics may have
  // taken several substeps since our last pose. Ignore player teleports.
  let previous=null,passing=false
  function vehicleMotion(player,dt){
    const from=previous
    previous={body:player,x:player.x,z:player.z,yaw:player.yaw}
    const type=player.type
    if(!['car','van','tram'].includes(type))return null
    const width=type==='tram' ? 1.18 : type==='van' ? .98 : .91
    const half=type==='tram'?6.12:type==='van'?2.39:2.1
    const frame={width,half,speed:Math.abs(player.speed),moving:false}
    if(from?.body!==player||dt<=0)return frame
    const dx=player.x-from.x,dz=player.z-from.z,d=Math.hypot(dx,dz)
    if(d>dt*43+.3||d<dt*1.35)return frame
    const yaw=turn(from.yaw,player.yaw)
    return {...frame,from,dx,dz,yaw,moving:true,speed:d/dt,fx:dx/d,fz:dz/d,
      steps:Math.ceil((d+half*Math.abs(yaw))/.35)}
  }
  function strike(a,v){
    if(!v?.moving||a.cooldown>0)return
    const x=a.x-v.from.x,z=a.z-v.from.z
    if(x*x+z*z>(v.half+7)**2)return
    for(let i=0;i<=v.steps;i++){
      const t=i/v.steps,yaw=v.from.yaw+v.yaw*t
      const u=x-v.dx*t,w=z-v.dz*t,c=Math.cos(yaw),s=Math.sin(yaw)
      const lateral=u*c-w*s,along=u*s+w*c
      const dx=Math.max(0,Math.abs(lateral)-v.width),dz=Math.max(0,Math.abs(along)-v.half)
      if(dx*dx+dz*dz>.24**2)continue
      if(u*v.fx+w*v.fz<-.1)continue
      const power=clamp((v.speed-1.35)/15,0,1)
      const side=Math.sign(lateral)||1,glancing=Math.abs(lateral)/v.width
      const forwardSpeed=(2.25+power*6.2)*(1-.29*glancing)
      const sideways=side*(2.58+power*2.15+.62*glancing)
      const vx=v.fx*forwardSpeed+sideways*c,vz=v.fz*forwardSpeed-sideways*s
      const lift=.22+power*2.55,land=(lift+Math.sqrt(lift*lift+13.4))/9.81
      // A brief lateral deflection clears the nearest fender, followed
      // by the much slower slide along the direction of the impulse.
      const outward=side*power*Math.max(0,1.1-glancing)
      const yawTo=Math.atan2(vx,vz)
      const forward=Math.abs(turn(a.model.rotation.y,yawTo))<Math.PI/2?1:-1
      return {age:0,power,land,lift,rise:land+.66+power*.65,side,forward,vx,vz,
        severity:v.speed*(1-.38*clamp(glancing,0,1)),
        kickX:outward*c,kickZ:-outward*s,yaw:yawTo+(forward<0?Math.PI:0)}
    }
  }
  function tumble(a,dt,time){
    const h=a.hit
    const steps=Math.max(1,Math.ceil(dt*60)),step=dt/steps
    for(let i=0;i<steps;i++){
      h.age+=step
      const drag=Math.exp(-step*(h.age>h.land?5.8:1.04))
      h.vx*=drag;h.vz*=drag
      const clearance=.47+.42*clamp(h.age/h.land,0,1)
      const kick=10*Math.exp(-10*h.age)
      let x=a.x+step*(h.vx+kick*h.kickX),z=a.z+step*(h.vz+kick*h.kickZ)
      const contact=city.obstacle?.(x,z,clearance)
      if(contact&&contact.d>.001){
        // Resolve along the barrier normal and retain some tangential slide.
        const nx=(x-contact.x)/contact.d,nz=(z-contact.z)/contact.d
        const closing=Math.min(0,h.vx*nx+h.vz*nz)
        x+=nx*(contact.depth+.003);z+=nz*(contact.depth+.003)
        h.vx-=1.18*closing*nx;h.vz-=1.18*closing*nz
        h.kickX=h.kickZ=0
      }
      if(city.inside({x,z},1)&&!blocked(x,z,.39)){
        a.x=x;a.z=z
      }else{
        h.vx*=-.18;h.vz*=-.18;h.kickX=h.kickZ=0
      }
    }
    const model=a.model
    model.rotation.y+=turn(model.rotation.y,h.yaw)*(1-Math.exp(-dt*9))
    model.position.set(a.x,0,a.z)
    model.userData.tick(time,0,false,false,0,h)
    if(a.dead&&h.age>h.land+.77){
      a.hit=null;a.yaw=model.rotation.y
    }else if(h.age>h.rise+1.12){
      a.hit=null;a.cooldown=.82;a.alert=0;a.rejoining=true
    }
  }
  // Project cars' paths ahead of their current positions. People yield and
  // sidestep instead of waiting until their centres actually overlap a car.
  function avoid(a,body,vehicle,dt){
    const rx=a.baseX-body.x,rz=a.baseZ-body.z
    if(rx*rx+rz*rz>22**2){if(vehicle)a.alert=0;return}
    const speed=body.speed||0
    const fx=Math.sin(body.yaw),fz=Math.cos(body.yaw)
    const along=rx*fx+rz*fz,side=rx*fz-rz*fx
    const long=body.type==='bus'||body.type==='tram'
    const reach=vehicle?vehicle.half+.53:long?6.48:3.05
    const horizon=vehicle?(vehicle.horizon||.49):.73
    const away=Math.abs(along-clamp(along,Math.min(0,speed*horizon),Math.max(0,speed*horizon)))
    const close=away<reach&&Math.abs(side)<(vehicle?vehicle.width+.7:long?2.04:1.75)
    if(vehicle){
      const behind=rx*Math.sin(a.model.rotation.y)+rz*Math.cos(a.model.rotation.y)>0
      a.alert=close?(a.alert||0)+dt:0
      if(vehicle.moving&&a.alert<(behind ? .24 : .12)+a.noise*.015)return
    }
    if(!close)return
    const hop=Math.sign(side||1)*((vehicle?vehicle.width+1:long?2.24:1.94)-Math.abs(side))
    a.offsetX+=hop*fz;a.offsetZ-=hop*fx
  }
  // A displaced motorist starts beside the door, calls out, then rejoins a
  // nearby pavement. Share normal crowd movement, avoidance and collisions.
  const drivers=[]
  let lastExit=null
  function leaveCar(p){
    let g=drivers.find(d=>!d.active)
    if(!g&&drivers.length<maxDrivers){
      const model=createPerson(actors.length+1)
      scene.add(model)
      const a={model,lateral:0,noise:random()*6.28}
      actors.push(a)
      g={members:[a],driver:true}
      parties.push(g);drivers.push(g)
    }
    if(!g)g=drivers.find(d=>!d.members[0].hit&&!d.members[0].dead&&Math.hypot(d.members[0].x-p.x,d.members[0].z-p.z)>34)
    if(!g)g=drivers.filter(d=>!d.members[0].hit&&!d.members[0].dead)
      .sort((a,b)=>a.started-b.started)[0]
    if(!g)return
    g.route=g.shop=null;g.stage=0
    g.started=encounter?.game.time||0
    const a=g.members[0]
    let best=24
    const seen=new Set()
    // Choose the closest unblocked path on this side of the car.
    const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw)
    let path={lane:{x:p.x-2*dz,z:p.z+2*dx,dx:dz,dz:-dx,len:4},s:2}
    for(const {lane} of choices){
      if(seen.has(lane))continue
      seen.add(lane)
      const s=clamp((p.x-lane.x)*lane.dx+(p.z-lane.z)*lane.dz,1.3,lane.len-1.3)
      const x=lane.x+s*lane.dx,z=lane.z+s*lane.dz
      const d=Math.hypot(x-p.x,z-p.z)
      if(d>=best||(x-p.x)*dx+(z-p.z)*dz>.45||!safe(x,z))continue
      let clear=true
      for(let t=.48;t<d;t+=.48){
        if(blocked(p.x+(x-p.x)*t/d,p.z+(z-p.z)*t/d,.42)){clear=false;break}
      }
      if(clear){path={lane,s};best=d}
    }
    Object.assign(g,path,{active:true,dir:path.s<path.lane.len/2?1:-1,pace:1.55,
      wait:1.65,until:7,reverse:false,reacting:true})
    Object.assign(a,{x:p.x,z:p.z,hit:null,health:100,fight:null,cooldown:0,alert:0,travel:0,poseTime:0,nextPose:0,rejoining:true})
    a.model.rotation.y=p.yaw
    a.model.visible=true
    if(p.parked){
      g.reacting=false;g.wait=.64
      if(p.destination){
       const x=p.destination.x-p.x,z=p.destination.z-p.z,len=Math.hypot(x,z)
       let clear=len>1
       for(let d=0;d<len&&clear;d+=.42)clear=safe(p.x+x*d/len,p.z+z*d/len)
       if(clear){
        g.lane={x:p.x,z:p.z,dx:x/len,dz:z/len,len}
        g.route=[g.lane];g.s=0;g.dir=1
       }
      }
    }else if(p.action&&encounter)encounter.displaced(a,p.action)
  }
  // Give each part a single reusable pedestrian. After a scene, residents
  // walk back out along their approach and rejoin the regular simulation.
  function cast(story){
    for(const g of neighbours.values()){
      if(g.story===story)continue
      g.part=null;g.story=null
    }
    if(!story)return
    for(const part of story.cast){
      if(part.actor)continue
      let g=neighbours.find(({members:[a],active})=>a.resident===part.role&&(!active||dist(story.origin,a)>=40))
      if(!g){
        const seed={grandpa:31,owner:36}[part.role]
        const model=createPerson(seed,false,false,part.role)
        const a={model,lateral:0,noise:seed,resident:part.role}
        scene.add(model);actors.push(a)
        g={members:[a],neighbour:true}
        neighbours.push(g);parties.push(g)
      }
      const a=g.members[0]
      if(a.hit||a.dead||a.fight)continue
      const {start,end,length}=part
      const dx=(start.x-end.x)/length,dz=(start.z-end.z)/length
      const lane={x:end.x-dx,z:end.z-dz,dx,dz,len:length+2}
      Object.assign(g,{part,story,active:true,lane,s:1,pace:1.55,dir:1,wait:0,until:7,reverse:false})
      Object.assign(a,{x:start.x,z:start.z,health:100,cooldown:0,alert:0,travel:0,poseTime:0,nextPose:0})
      a.model.visible=true
      part.actor=a
    }
  }
  return (dt,time,player,traffic=[],driverExit=null,lean=false)=>{
    if((player.x-lastX)**2+(player.z-lastZ)**2>21**2){
      choices=nearby(player)
      const distance=s=>(s.x-player.x)**2+(s.z-player.z)**2
      shops=stores.filter(s=>distance(s)<88**2).sort((a,b)=>distance(a)-distance(b))
      // Reassign distant shoppers as a new district comes into range.
      for(const g of parties)if(g.shopping&&shops.length&&!g.shop&&!g.members[0].hit&&!g.members[0].dead&&distance(g.members[0])>96**2){
        recycle(g.members[0])
        g.active=false;g.retry=0
      }
      lastX=player.x;lastZ=player.z
    }
    // A passing face can occupy the near zone for less than a quarter
    // of a second. Avoid allocating and uploading its morph targets on
    // that frame. Keep the existing rig, walk and collision simulation.
    passing=(player.type==='car'||player.type==='van')&&Math.abs(player.speed)>(passing?7:10)
    const vehicle=vehicleMotion(player,dt)
    // Give cyclists the path, including when a rider comes from behind.
    // They ring to warn walkers and never use a car's impact animation.
    const bicycle=encounter?.game.bike?{half:.95,width:.33,horizon:.83,moving:false}:null
    let hitSpeed=0
    shade.count=0
    for(const g of parties){
      if(g.active&&g.members.every(a=>(player.x-a.x)**2+(player.z-a.z)**2>108**2)){
        for(const a of g.members)recycle(a)
        g.active=false
      }
    }
    if(driverExit!==lastExit){
      lastExit=driverExit
      if(driverExit)leaveCar(driverExit)
      else for(const g of drivers){g.active=false;recycle(g.members[0])}
    }
    cast(encounter?.game?.stories?.active)
    for(const g of parties){
      if(!g.active){
        if(g.driver||g.reserve||g.neighbour)continue
        if(time<g.retry)continue
        if(!place(g,player,traffic)){g.retry=time+.52+random();continue}
      }
      for(const a of g.members){
        if(a.dead||a.hit||a.fight?.down||a.fight?.extraction)continue
        a.cooldown=Math.max(0,(a.cooldown||0)-dt)
        a.hit=strike(a,vehicle)
        if(a.hit){
          hitSpeed=Math.max(hitSpeed,vehicle.speed)
          encounter?.vehicleHit(a,a.hit.severity)
        }
      }
      if(g.members.some(a=>a.chatUntil>encounter?.game.time||a.startled>encounter?.game.time))g.wait=Math.max(.4,g.wait)
      if(g.stopYaw!=null&&(!g.wait||g.members[0].fight))g.stopYaw=null
      if(g.members.some(a=>a.hit||a.fight))g.wait=Math.max(.56,g.wait)
      const {len}=g.lane
      g.wait=Math.max(0,g.wait-dt)
      // A horn draws the eyes first. A group pauses together, but a
      // person in the path of a car can still take an evasive step.
      if(encounter?.game.toot>0&&!g.part&&!g.reacting){
        for(const a of g.members){
          if(a.hit||a.dead||a.fight||time<(a.heardUntil||0))continue
          const d=Math.hypot(a.x-player.x,a.z-player.z)
          if(d>13)continue
          a.heardUntil=time+2.6
          a.notice=time+1.23+.35*Math.sin(a.noise)
          if(d<9)g.wait=Math.max(g.wait,.39+.16*Math.cos(a.noise))
        }
      }
      if(g.crossing)advanceCrossing(g,dt,player,traffic)
      else if(!g.wait&&!g.part){
        g.reacting=false
        if(g.reverse){g.dir*=-1;g.reverse=false}
        const pace=g.pace*(1+.055*Math.sin(.93*time+g.members[0].noise))
        const next=g.s+g.dir*pace*dt
        const {x,z,dx,dz}=g.lane
        const safePath=g.route?next>0&&next<len:
          next>1&&next<len-1&&g.members.every(a=>safe(x+next*dx-a.lateral*dz,z+next*dz+a.lateral*dx))
        if(!safePath){
          const nextLeg=g.stage+g.dir
          if(g.route?.[nextLeg]){
            g.stage=nextLeg;g.lane=g.route[nextLeg];g.s=g.dir>0?0:g.lane.len
          }else if(g.route&&g.dir>0&&continueWalk(g)){
            // Continue an errand onto the street rather than ping-ponging
            // from the till to the same patch of pavement indefinitely.
            g.route=null;g.shop=null;g.pace=1.18+random()*.28
          }else if(g.route||!continueWalk(g)){
            g.wait=g.route?3+random()*6:.52+random()*1.7
            g.reverse=true
          }
        }else if((g.until-=dt)<=0){
          g.wait=1.25+random()*(g.pair?4:2.4)
          g.until=5+random()*16
        }else g.s=next
      }
      const {x,z,dx,dz}=g.lane
      for(const a of g.members){
        const d2=(a.x-player.x)**2+(a.z-player.z)**2
        a.model.userData.detail(!passing&&d2<(low||lean?5.5:8)**2,d2>13*13,d2>3.6**2)
        if(a.dead&&!a.hit){
          const fall=a.dead
          if(fall.age<1.2){
            fall.age=Math.min(1.2,fall.age+dt)
            a.model.position.set(a.x,0,a.z);a.model.rotation.y=a.yaw
            a.model.userData.tick(time,0,false,false,0,fall)
          }
          matrix.makeRotationY(a.yaw).scale(prone).setPosition(a.x,.025,a.z)
          shade.setMatrixAt(shade.count++,matrix)
          continue
        }
        if(a.hit){
          tumble(a,dt,time)
          matrix.makeRotationY(a.model.rotation.y).scale(prone).setPosition(a.x,.025,a.z)
          shade.setMatrixAt(shade.count++,matrix)
          continue
        }
        if(a.fight){
          const {model,fight}=a
          model.position.set(a.x,0,a.z)
          model.rotation.y=a.yaw
          model.userData.tick(time,encounter?.arrest?0:fight.speed,false,false,0,fight.down,fight,fight.extraction)
          matrix.makeRotationY(a.yaw).setPosition(a.x,.025,a.z)
          if(fight.down)matrix.scale(prone)
          shade.setMatrixAt(shade.count++,matrix)
          continue
        }
        if(g.part){
          const part=g.part
          a.x=part.x;a.z=part.z;a.model.rotation.y=part.yaw
          a.model.position.set(a.x,0,a.z)
          a.model.userData.tick(time,part.speed,false,part.talk,0,null,null,part)
          matrix.makeRotationY(part.yaw).setPosition(a.x,.025,a.z)
          shade.setMatrixAt(shade.count++,matrix)
          continue
        }
        const side=g.route?0:a.lateral
        a.baseX=x+g.s*dx-side*dz
        a.baseZ=z+g.s*dz+side*dx
        const filming=a.filming>encounter?.game.time,watching=filming||a.chatUntil>encounter?.game.time
        if(watching)a.notice=time+1
        if(a.grudge>encounter?.game.time&&dist(a,player)<6){a.notice=time+.5;a.rejoining=true}
        if(g.reacting||watching){a.baseX=a.x;a.baseZ=a.z}
        a.offsetX=a.offsetZ=0
        if(a.startled>encounter?.game.time){
          const d=Math.hypot(a.x-player.x,a.z-player.z)||1
          const space=clamp(4.2-d,0,1.35)
          a.offsetX+=(a.x-player.x)/d*space
          a.offsetZ+=(a.z-player.z)/d*space
        }
        if(vehicle||bicycle)avoid(a,player,vehicle||bicycle,dt)
        else{
          // Anticipate a walker moving towards us. Keep the chosen side
          // until they have passed, instead of zig-zagging at close range.
          const rx=player.x-a.baseX,rz=player.z-a.baseZ,d=Math.hypot(rx,rz)
          const along=(rx*dx+rz*dz)*g.dir,across=(rx*dz-rz*dx)*g.dir
          const towards=-(Math.sin(player.yaw)*dx+Math.cos(player.yaw)*dz)*g.dir*(player.speed||0)
          const lookAhead=1.65+clamp(towards*.58,0,2.1)
          if(along>-.86&&along<lookAhead&&Math.abs(across)<1.02){
            a.yieldSide||=Math.abs(across)<.18?-1:-Math.sign(across)
            const weight=clamp((lookAhead-along)/1.32,0,1)*clamp((along+.86)/.79,0,1)
            const shift=(1.06-Math.abs(across))*weight*a.yieldSide*g.dir
            a.offsetX+=dz*shift;a.offsetZ-=dx*shift
          }else a.yieldSide=0
          if(d<.84){
            const k=(.84-d)/(d||1)
            a.offsetX-=k*rx;a.offsetZ-=k*rz
          }
        }
        for(const v of traffic)avoid(a,v)
        const game=encounter?.game
        for(const bus of city.buses||[])if(bus!==player&&Math.abs(bus.x-a.x)<22&&Math.abs(bus.z-a.z)<22)avoid(a,bus)
        if(game?.tram&&game.tram!==player)avoid(a,game.tram)
        const parked=game?.carIndex&&game.nearCars(a)
        if(parked){
          for(const v of parked){
            if(v===player||Math.abs(v.x-a.baseX)>4||Math.abs(v.z-a.baseZ)>4)continue
            avoid(a,v)
          }
        }
        // Keep space between passers-by even on the same path.
        for(const b of actors){
          if(b===a||b.dead||!b.model.visible||Math.abs(b.x-a.baseX)>1.68||Math.abs(b.z-a.baseZ)>1.68)continue
          const rx=b.x-a.x,rz=b.z-a.z
          if(rx*rx+rz*rz>2.8)continue
          const gap=Math.abs(rx*dz-rz*dx)
          if(gap<.88){
            const shift=(.9-gap)*.6*g.dir
            a.offsetX+=dz*shift;a.offsetZ-=dx*shift
          }
        }
        const dodge=Math.hypot(a.offsetX,a.offsetZ)>.32
        const vx=a.baseX+a.offsetX-a.x,vz=a.baseZ+a.offsetZ-a.z
        const distance=Math.hypot(vx,vz),heading=Math.atan2(vx,vz)
        const facing=Math.abs(turn(a.model.rotation.y,heading))
        // Slow for a tight turn and face the new path before setting off.
        // Evasive movement has priority over the normal stride.
        const cap=dodge?3.55:Math.min(1.95,g.pace+.24)*clamp(1.65-facing*.72,.12,1)
        const target=Math.min(cap,distance/(dt||1))
        a.pace=(a.pace||0)+clamp(target-(a.pace||0),-dt*5.7,dt*(dodge?11:3.7))
        const scale=Math.min(1,dt*a.pace/(distance||1))
        const px=a.x+vx*scale,pz=a.z+vz*scale
        const move=!blocked(px,pz,g.shopping ? .56 : .41)&&city.inside({x:px,z:pz},2)&&
          !parked?.some(v=>Math.abs(v.x-px)<4&&Math.abs(v.z-pz)<4&&game.vehicleGap(v,{x:px,z:pz})<.33&&
            game.vehicleGap(v,a)>game.vehicleGap(v,{x:px,z:pz}))
        const speed=move?Math.hypot(vx*scale,vz*scale)/(dt||1):0
        if(move){a.x=px;a.z=pz}
        let yaw=Math.atan2(dx*g.dir,dz*g.dir)
        if(g.wait)yaw+=g.pair?Math.sign(a.lateral)*1.44*g.dir:.52*Math.sin(1.24*time+a.noise)
        if(g.wait&&g.stopYaw!=null)yaw=g.stopYaw+.35*Math.sin(time+a.noise)
        if(g.wait&&g.shop&&g.stage===0&&g.s<1.6)yaw=Math.atan2(g.shop.door[0]-a.x,g.shop.door[1]-a.z)
        if(a.rejoining&&!g.reacting&&vx*vx+vz*vz<.12)a.rejoining=false
        if((dodge||a.rejoining)&&distance>.12)yaw=heading
        if(a.notice>time&&!dodge&&g.wait)yaw+=clamp(turn(yaw,Math.atan2(player.x-a.x,player.z-a.z)),-1.15,1.15)
        if(g.reacting||watching||a.startled>encounter?.game.time)yaw=Math.atan2(player.x-a.x,player.z-a.z)
        const model=a.model
        model.rotation.y+=clamp(turn(model.rotation.y,yaw)*(1-Math.exp(-dt*7)),-dt*5.5,dt*5.5)
        const deck=city.data.park?.deckHeight(a.x,a.z)||0
        model.position.set(a.x,deck,a.z)
        const near=(a.x-player.x)**2+(a.z-player.z)**2
        // Keep strides continuous even when a far rig is drawn less often.
        // Accumulate actual travel through stops and turns between poses.
        a.travel=(a.travel||0)+speed*dt
        a.poseTime=(a.poseTime||0)+dt
        if(filming||near<(low?16:23)**2||time>=(a.nextPose||0)){
          const talking=watching||g.reacting||g.pair&&g.wait>0&&!(a.notice>time)&&Math.sin(2*time+g.members[0].noise)*a.lateral>0
          let gaze=g.pair&&!g.wait?Math.sign(a.lateral)*g.dir*.54*Math.max(0,Math.sin(time*.72+a.noise)):0
          if(a.notice>time||near<4.2**2&&!g.wait){
            const glance=turn(model.rotation.y,Math.atan2(player.x-a.x,player.z-a.z))
            if(a.notice>time)gaze=clamp(glance,-1.04,1.04)
            else if(Math.abs(glance)<1.53)gaze=glance*.63
          }
          model.userData.tick(time,a.travel/(a.poseTime||1),false,talking,gaze,null,null,null,filming)
          a.travel=a.poseTime=0
          a.nextPose=time+(near<(low?43:58)**2 ? .032 : .064)
        }
        matrix.makeRotationY(model.rotation.y).setPosition(a.x,deck+.025,a.z)
        shade.setMatrixAt(shade.count++,matrix)
      }
    }
    shade.instanceMatrix.needsUpdate=true
    first=false
    return hitSpeed
  }
}
