import * as T from '../wreckshift/vendor/three.module.min.js'
import {createPerson} from './people.js'
import {rand,turn,clamp} from './world.js'

// The pool is recycled beyond the player’s immediate neighbourhood. Sampling
// mapped footways and both sides of wide roads avoids random walks over lawns.
function paths(roads){
  const cells=new Map()
  const key=(x,z)=>Math.floor(x/64)*1000+Math.floor(z/64)
  for(const [w,,, ...xy] of roads){
    if(w>3&&w<=6)continue
    for(let i=2;i<xy.length;i+=2){
      const x=xy[i-2],z=xy[i-1],u=xy[i]-x,v=xy[i+1]-z,len=Math.hypot(u,v)
      if(len<10)continue
      const dx=u/len,dz=v/len
      for(const side of w>6?[-1,1]:[0]){
        const shift=side*(w*.5+1.78)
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
    pixels[i*4+3]=132*Math.max(0,1-d)**2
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
export function createCrowd(scene,city,low){
  const random=rand(82415),nearby=paths(city.data.roads)
  const parties=[],actors=[],count=low?10:19
  const shade=shadows(count),matrix=new T.Matrix4()
  scene.add(shade)
  for(let i=0;i<count;){
    const members=[],pair=i%6===1&&i+1<count
    for(let k=0;k<(pair?2:1);k++){
      const model=createPerson(++i)
      model.visible=false
      scene.add(model)
      const person={model,x:0,z:0,lateral:pair?(k?-.51:.51):random()*.34-.17,noise:random()*6.28}
      members.push(person)
      actors.push(person)
    }
    parties.push({members,pair,active:false,retry:0})
  }
  function safe(x,z){
    if(!city.inside({x,z},3)||city.blocks(x,z,.51))return false
    const road=city.street(x,z)
    return road.d>road.w*.5+.7&&city.track.closest(x,z).d>3.5
  }
  let choices=[],lastX=Infinity,lastZ=Infinity,first=true
  function place(g,p,traffic){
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
      if(attempt<14&&rx*Math.sin(p.yaw)+rz*Math.cos(p.yaw)<0)continue
      if(actors.some(a=>a.model.visible&&(a.x-x)**2+(a.z-z)**2<32))continue
      if(traffic.some(a=>(a.x-x)**2+(a.z-z)**2<11))continue
      if(!g.members.every(a=>safe(x-a.lateral*dz,z+a.lateral*dx)))continue
      g.lane=lane;g.s=at;g.dir=random()>.5?1:-1;g.pace=1.05+random()*.67
      g.wait=random()<.19?random()*3.8:0
      g.until=3+random()*11;g.active=true;g.reverse=false
      for(const a of g.members){
        a.x=x-a.lateral*dz;a.z=z+a.lateral*dx
        a.model.rotation.y=Math.atan2(dx*g.dir,dz*g.dir)
        a.model.visible=true
      }
      return true
    }
    return false
  }
  // Project cars' paths ahead of their current positions. People yield and
  // sidestep instead of waiting until their centres actually overlap a car.
  function avoid(a,body){
    const rx=a.baseX-body.x,rz=a.baseZ-body.z
    if(rx*rx+rz*rz>22**2)return
    const speed=body.speed||0
    const fx=Math.sin(body.yaw),fz=Math.cos(body.yaw)
    const along=rx*fx+rz*fz,side=rx*fz-rz*fx
    if(Math.abs(along-clamp(along,Math.min(0,speed*.73),Math.max(0,speed*.73)))>3.35||Math.abs(side)>1.87)return
    const hop=Math.sign(side||1)*(2.25-Math.abs(side))
    a.offsetX+=hop*fz;a.offsetZ-=hop*fx
  }
  return (dt,time,player,traffic=[])=>{
    if((player.x-lastX)**2+(player.z-lastZ)**2>21**2){
      choices=nearby(player)
      lastX=player.x;lastZ=player.z
    }
    shade.count=0
    for(const g of parties){
      if(g.active&&((player.x-g.members[0].x)**2+(player.z-g.members[0].z)**2>108**2)){
        for(const a of g.members)a.model.visible=false
        g.active=false
      }
      if(!g.active){
        if(time<g.retry)continue
        if(!place(g,player,traffic)){g.retry=time+.52+random();continue}
      }
      const {dx,dz,len,x,z}=g.lane
      g.wait=Math.max(0,g.wait-dt)
      if(!g.wait){
        if(g.reverse){g.dir*=-1;g.reverse=false}
        const next=g.s+g.dir*g.pace*dt
        const safePath=next>1&&next<len-1&&g.members.every(a=>safe(x+next*dx-a.lateral*dz,z+next*dz+a.lateral*dx))
        if(!safePath){
          g.wait=.52+random()*1.7;g.reverse=true
        }else if((g.until-=dt)<=0){
          g.wait=1.25+random()*(g.pair?4:2.4)
          g.until=5+random()*16
        }else g.s=next
      }
      for(const a of g.members){
        const side=a.lateral+.086*Math.sin(time*1.35+a.noise)
        a.baseX=x+g.s*dx-side*dz
        a.baseZ=z+g.s*dz+side*dx
        a.offsetX=a.offsetZ=0
        if(Math.abs(player.speed)>3)avoid(a,player)
        else{
          const rx=a.baseX-player.x,rz=a.baseZ-player.z,d=Math.hypot(rx,rz)
          if(d<1.6){
            const k=(1.68-d)/(d||1)
            a.offsetX+=k*rx;a.offsetZ+=k*rz
          }
        }
        for(const v of traffic)avoid(a,v)
        // Keep space between passers-by even on the same path.
        for(const b of actors){
          if(b===a||!b.model.visible)continue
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
        const scale=Math.min(1,dt*(dodge?3.7:1.9)/(Math.hypot(vx,vz)||1))
        const px=a.x+vx*scale,pz=a.z+vz*scale
        const move=!city.blocks(px,pz,.43)&&city.inside({x:px,z:pz},2)
        const speed=move?Math.hypot(vx*scale,vz*scale)/(dt||1):0
        if(move){a.x=px;a.z=pz}
        let yaw=Math.atan2(dx*g.dir,dz*g.dir)
        if(g.wait)yaw+=g.pair?Math.sign(a.lateral)*1.44*g.dir:.52*Math.sin(1.24*time+a.noise)
        if(dodge&&speed>.7)yaw=Math.atan2(vx,vz)
        const model=a.model
        model.rotation.y+=turn(model.rotation.y,yaw)*(1-Math.exp(-dt*7))
        model.position.set(a.x,0,a.z)
        model.userData.tick(time,speed)
        matrix.makeRotationY(model.rotation.y).setPosition(a.x,.025,a.z)
        shade.setMatrixAt(shade.count++,matrix)
      }
    }
    shade.instanceMatrix.needsUpdate=true
    first=false
  }
}
