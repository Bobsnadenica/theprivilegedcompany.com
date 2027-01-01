import * as T from '../wreckshift/vendor/three.module.min.js'
import {rand,walk,dist,grid} from './world.js'

// Small locally drawn textures. One instanced batch per finish, no fetches.
// Keep the casting patterns and the aggregate visible at walking distance.
function finish(texture,draw,seed){
 const random=rand(seed)
 const map=texture(256,(c,n)=>{
  draw(c,n,random)
  const pixels=c.getImageData(0,0,n,n),rgba=pixels.data
  for(let i=0;i<rgba.length;i+=4){
   const amount=(random()+random()-1)*58-(random()>.967?62:0)
   for(let j=0;j<3;j++)rgba[i+j]+=amount
  }
  c.putImageData(pixels,0,0)
 })
 return new T.MeshStandardMaterial({map,roughness:.84,bumpMap:map,bumpScale:.006,alphaTest:.47})
}
function kerb(c,n,random){
 c.fillStyle='#efece5'
 c.fillRect(0,0,n,n)
 for(let j=0;j<95;j++){
  const x=random()*n,y=random()*n,r=random()*37+3
  const grad=c.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,random()<.58?'#473c2754':'#fffffc59')
  grad.addColorStop(1,'#71634c00')
  c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let i=0;i<94;i++){
  c.fillStyle=i%2?'#4842348a':'#5f554c6b'
  c.fillRect(random()*n,i%3?random()*9:n-random()*9,random()*14,random()*6)
 }
}
function cover(round){
 return (c,n,random)=>{
  const circle=(x,y,r,color)=>{
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  rect(0,0,n,n,'#52483b')
  rect(4,4,248,248,'#9b9686')
  for(let i=0;i<260;i++)circle(n*random(),n*random(),random()*3.2,i%2?'#46382b81':'#d6c9b396')
  if(round){
   for(const [r,color] of [[116,'#37302c'],[110,'#726458'],[103,'#211d1a'],[98,'#59534a']])circle(128,128,r,color)
   for(let j=0;j<24;j++){
    c.save();c.translate(128,128);c.rotate(j*Math.PI/12)
    rect(-6,-94,12,25,'#332f2b');rect(-6,-96,10,23,'#888075')
    rect(-4,-64,8,19,'#292621');rect(-4,-66,7,18,'#80766a')
    c.restore()
   }
   for(const [r,color] of [[43,'#282826'],[39,'#97816c'],[34,'#403a33'],[29,'#55514a']])circle(128,128,r,color)
   for(const s of [-1,1])rect(118,123+74*s,20,11,'#211e1a')
  }else{
   rect(13,10,230,236,'#43372d');rect(16,12,224,231,'#796756')
   rect(20,15,216,226,'#292925')
   for(let k=0;k<2;k++){
    const y=19+k*111
    rect(24,y,208,108,'#c6bfb0');rect(26,y+3,205,103,k?'#8f8b82':'#a7a299')
    for(let i=0;i<470;i++)circle(27+random()*201,y+random()*105,random()*2.2,i%2?'#302e2b61':'#eee9d95e')
    for(const x of [44,185]){
     rect(x,y+47,27,12,'#d7c6ae')
     rect(x,y+45,27,11,'#353131')
     rect(x+11,y+44,4,14,'#897461')
    }
   }
  }
 }
}
function warning(c,n){
 c.fillStyle='#927643';c.fillRect(0,0,n,n)
 for(let i=0;i<6;i++)for(let j=0;j<2;j++){
  const x=i*n/6,y=j*n/2
  c.fillStyle='#e2b754';c.fillRect(x+1,y+2,41,123)
  for(let u=0;u<5;u++)for(let v=0;v<5;v++){
   const a=x+5+8*u,b=y+14+24*v
   c.fillStyle='#987532';c.beginPath();c.ellipse(a,b+2,2.4,8,0,0,Math.PI*2);c.fill()
   c.fillStyle='#ffe18b';c.beginPath();c.ellipse(a,b,2.2,6,0,0,Math.PI*2);c.fill()
  }
 }
}

// Soften the upper arrises of the kerbstones and darken the foot where
// road dust collects. The 11 cm crest still matches the parked wheels.
export function pavementDetails(city,batch,texture,object){
 const block=new T.BoxGeometry(1,1,1,1,3,1),pos=block.attributes.position,colors=[]
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i)
  if(y>.49)pos.setX(i,pos.getX(i)*.83)
  else if(y>0)pos.setY(i,.35)
  const k=y>.49?1:y>0?.84:y>-.4?.37:.22
  colors.push(k,k,k)
 }
 block.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 block.computeVertexNormals()
 const concrete=finish(texture,kerb,98)
 concrete.vertexColors=true
 const curb=batch(block,1130,false,concrete)
 // At distance the bevel and the two hidden ends project to a fraction
 // of a pixel. Retain the same top and sides in the same world positions.
 const outline=new T.BoxGeometry()
 outline.setIndex([0,1,2].flatMap(i=>Array.from(outline.index.array.slice(6*i,6*i+6))))
 outline.clearGroups()
 const shades=[]
 for(let i=0;i<outline.attributes.position.count;i++){
  const value=outline.attributes.position.getY(i)>.4?.94:.22
  shades.push(value,value,value)
 }
 outline.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 const farCurb=batch(outline,1130,false,concrete)
 const top=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const iron=batch(top,70,false,finish(texture,cover(true),116))
 const hatch=batch(top,70,false,finish(texture,cover(false),157))
 const dots=batch(top,72,false,finish(texture,warning,314))
 const covers=grid(15)
 function lid(p,yaw,round){
  const r=city.street(p.x,p.z)
  if(r.d<r.w/2+.63||city.blocks(p.x,p.z,.65)||city.obstacle(p.x,p.z,.55)||
     covers.at(p.x,p.z).some(q=>dist(p,q)<6)||city.track.closest(p.x,p.z).d<2.1)return
  covers.add(p.x,p.z,p.x,p.z,6,p)
  object(p.x,p.z,38)(round?iron:hatch,0xe7e5df,0,.012,0,round?.83:.79,1,round?.83:1.13,yaw)
 }
 // Leave the central pedestrian lane clear at station mouths.
 for(const [x,z] of city.data.entrances||[]){
  const r=city.street(x,z)
  if(r.d<r.w/2+1.6||r.d>r.w/2+5.3)continue
  const side=Math.sign((z-r.z)*Math.sin(r.yaw)-(x-r.x)*Math.cos(r.yaw))
  for(const s of [-1,1])lid(walk(r,r.yaw,7.85*s,side*(r.d+1.12)),r.yaw,s===-1)
 }
 return {curb,farCurb,lid,dots}
}
