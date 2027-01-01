import * as T from '../wreckshift/vendor/three.module.min.js'
import {batch,signs} from './indoor-kit.js?v=motors21'
import {rand,walk} from './world.js'
import {segments} from './west-park.js'

// Span and direction come from the surveyed crossing. The wide entrance
// combines the walkway and its adjacent cycle lane behind one set of rails.
function bridge(scene,city,id,width,a,b,c,d){
 const entry=id===1034568232,group=new T.Group()
 scene.add(group)
 const box=batch(group),length=Math.hypot(c-a,d-b),yaw=Math.atan2(c-a,d-b)
 const mid={x:(a+c)/2,z:(b+d)/2}
 const extra=entry?1.85:0
 const offset=extra/2
 const at=(s,t)=>walk(mid,yaw,s,t+offset)
 const part=(color,s,t,y,w,h,l)=>{
  const p=at(s,t)
  box(color,p.x,y,p.z,w,h,l,0,yaw)
 }
 const w=width+extra
 part(0x9b9586,0,0,.043,w,.086,length)
 part(0xe0d5c1,0,0,.09,w-.24,.024,length)
 if(entry){
  part(0x9f4d36,0,w/2-1.11,.105,1.9,.012,length)
  part(0xffebbc,0,w/2-2.12,.11,.08,.024,length)
 }
 const steps=Math.ceil(length/1.82)
 for(let i=1;i<steps;i++){
  const s=i*length/steps-length*.5
  part(0x948a77,s,0,.105,w-.18,.009,.023)
  if(entry)part(0xffedc4,s,w/2-1.11,.115,.076,.02,.7)
 }
 for(const side of [-1,1]){
  const t=side*(w/2-.09),p=at(-length/2,t),q=at(length/2,t)
  city.addBarrier(p.x,p.z,q.x,q.z,.085,'wall')
  part(0xb9b5a6,0,t,.172,.215,.23,length)
  for(const height of [.33,.52,.71,.9])part(0x60736f,0,t,height,.035,.035,length)
  part(0x344c47,0,t,1.17,.102,.1,length+.1)
  part(0xdda665,0,t,1.24,.148,.055,length+.1)
  for(let i=0;i<=steps;i++){
   const s=i*length/steps-length*.5
   part(0x394b48,s,t,.68,.087,1.12,.103)
   part(0xe9cc8f,s,t,1.03,.099,.063,.12)
  }
 }
 if(entry){
  const sign=signs(group)
  const front=length*.5-.24,t=w*.5-.08
  for(const side of [-1,1])part(0x20483d,front,side*t,1.85,.154,3.7,.18)
  part(0x173d33,front,0,3.57,w+.32,.19,.185)
  part(0x205240,front,-offset,3.28,3.88,.59,.12)
  part(0xcf993e,front,-offset,2.95,3.88,.076,.12)
  const p=at(front+.1,-offset)
  sign('ЗАПАДЕН ПАРК',p.x,3.28,p.z,3.7,.553,yaw,'#205240')
  const q=at(front+.093,t-.54)
  sign('Фонтани  ↑  390 м',q.x,2.23,q.z,1.82,.35,yaw,'#20483d')
  sign.end()
 }
 box.end()
 return {group,...mid}
}

// The two shallow arc basins use the mapped outlines. Water droplets follow
// short ballistic arcs so there is no animated texture or video to download.
function fountain(scene,city,low){
 const table=new T.Group(),edge=batch(table),jets=[]
 scene.add(table)
 for(const [, ...points] of city.data.park.fountains){
  const shape=new T.Shape()
  shape.moveTo(points[0],-points[1])
  segments(points,(a,b,c,d)=>{
   shape.lineTo(c,-d)
   const yaw=Math.atan2(c-a,d-b),len=Math.hypot(c-a,d-b)
   city.addBarrier(a,b,c,d,.16,'wall')
   edge(0x797365,(a+c)/2,.23,(b+d)/2,.3,.46,len+.12,0,yaw)
   edge(0xe1d6bb,(a+c)/2,.49,(b+d)/2,.41,.091,len+.15,0,yaw)
  })
  const water=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshPhongMaterial({color:0x50acb2,shininess:85,side:T.DoubleSide}))
  water.rotation.x=-Math.PI*.5;water.position.y=.36;table.add(water)
  for(let i=0;i<5;i++){
   const j=2*(i+1),k=2*(12-i)
   jets.push({x:(points[j]+points[k])*.5,z:(points[j+1]+points[k+1])*.5,angle:i*.2})
  }
 }
 edge.end()
 // The jet is continuous, with finer droplets and a ripple at its foot.
 // All jets share the same two dynamic buffers, including on mobile.
 const count=low?36:78,n=jets.length*count,positions=new Float32Array(3*n)
 const geometry=new T.BufferGeometry(),buffer=new T.BufferAttribute(positions,3)
 geometry.setAttribute('position',buffer)
 const mist=document.createElement('canvas')
 mist.width=mist.height=32
 const ctx=mist.getContext('2d'),glow=ctx.createRadialGradient(16,16,2,16,16,16)
 glow.addColorStop(0,'#ffffff');glow.addColorStop(1,'#ffffff00')
 ctx.fillStyle=glow;ctx.fillRect(0,0,32,32)
 const spray=new T.Points(geometry,new T.PointsMaterial({map:new T.CanvasTexture(mist),color:0xe9ffff,size:.149,transparent:true,opacity:.93,depthWrite:false}))
 const streams=new T.BufferGeometry(),lines=new T.BufferAttribute(new Float32Array(jets.length*4*16*6),3)
 streams.setAttribute('position',lines)
 const jet=new T.LineSegments(streams,new T.LineBasicMaterial({color:0xbdffff,transparent:true,opacity:.61,depthWrite:false}))
 spray.frustumCulled=jet.frustumCulled=false;table.add(spray,jet)
 return (p,time)=>{
  table.visible=(p.x-2070)**2+(p.z-637)**2<145**2
  if(!table.visible)return
  let k=0,v=0
  for(const {x,z,angle} of jets){
   const h=1.28+.46*Math.sin(time*1.72+angle*5)
   for(let j=0;j<4;j++){
    const a=angle+j*2.0944
    let u=x,y=.371,w=z
    for(let i=1;i<=16;i++){
     if(i!==1||j<3)lines.setXYZ(v++,u,y,w)
     const t=i/16
     if(j===3){
      const r=.29+.42*((time*.94+angle)%1)
      u=x+r*Math.sin(t*2*Math.PI);w=z+r*Math.cos(t*2*Math.PI);y=.374
      if(i===1)lines.setXYZ(v++,x,y,z+r)
     }else{
      u=x+Math.sin(a)*t*.69;w=z+Math.cos(a)*t*.69;y=.371+h*4*t*(1-t)
     }
     lines.setXYZ(v++,u,y,w)
    }
   }
   for(let j=0;j<count;j++){
    const s=(time*1.056+j/count)%1,theta=(j%3)*2.0944+angle+.17*Math.sin(j*13.4)
    positions[k++]=x+Math.sin(theta)*s*.69
    positions[k++]=.375+4*h*s*(1-s)*(.95+.12*Math.sin(j*2.37))
    positions[k++]=z+Math.cos(theta)*s*.69
   }
  }
  buffer.needsUpdate=lines.needsUpdate=true
 }
}

export function parkScene(scene,city,low){
 const park=city.data.park
 if(!park)return ()=>{}
 const pieces=[],spray=fountain(scene,city,low)
 for(const [id,w,...xy] of park.bridges.concat(park.footboards))segments(xy,(a,b,c,d)=>pieces.push(bridge(scene,city,id,w,a,b,c,d)))
 const wood=0xb17a43,iron=0x365450
 for(const [x,z] of park.tables){
  if(city.obstacle(x,z,1.4)||park.lane(x,z).d<1.6)continue
  const group=new T.Group(),box=batch(group)
  city.addBarrier(x-.78,z,x+.78,z,.9,'metal')
  for(const sign of [-1,1]){
   box(iron,x+sign*.61,.37,z,.11,.74,.5)
   box(iron,x+sign*.61,.27,z,.098,.1,1.65)
   box(wood,x,.43,z+sign*.735,1.79,.084,.32)
  }
  for(const sign of [-1,0,1])box(wood,x,.79,z+sign*.249,1.83,.083,.234)
  box.end();scene.add(group);pieces.push({group,x,z})
 }
 const random=rand(722)
 for(const xy of park.beds){
  const group=new T.Group(),box=batch(group)
  segments(xy,(a,b,c,d)=>{
   const len=Math.hypot(c-a,d-b)
   if(len<.1)return
   box(0xcabda4,(a+c)/2,.084,(b+d)/2,.19,.17,len+.1,0,Math.atan2(c-a,d-b))
   for(let j=.24;j<len;j+=.55){
    const x=a+(c-a)*j/len,z=b+(d-b)*j/len,h=.18+random()*.23
    box(0x648436,x,h*.5,z,.38,h,.41)
    box(random()<.5?0xf9cd73:0xcf5343,x,h+.037,z,.217,.092,.219,.12,random()*2)
   }
  })
  box.end();scene.add(group);pieces.push({group,x:xy[0],z:xy[1]})
 }
 return (p,time)=>{
  for(const piece of pieces)piece.group.visible=(p.x-piece.x)**2+(p.z-piece.z)**2<145**2
  spray(p,time)
 }
}
