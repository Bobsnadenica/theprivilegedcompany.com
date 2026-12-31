import * as T from '../wreckshift/vendor/three.module.min.js'
import {rand,grid,walk} from './world.js'
import {segments} from './west-park.js'

// Bake a layered silhouette from the very same branches used up close.
// Two crossing planes take the place of hundreds of triangles per distant
// tree. The trunk is part of the cutout, so it cannot exhaust a second pool.
function treeline(texture,leaves){
 const map=texture(512,(g,n)=>{
  const random=rand(731)
  g.lineCap='round'
  const limb=(x,y,w,u,v)=>{
   g.lineWidth=w;g.strokeStyle='#8c6750';g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  limb(256,515,24,261,380);limb(261,380,16,245,171)
  for(let i=0;i<9;i++)limb(258,384-i*16,9,256+(i%2?1:-1)*(.18+.13*random())*n,264-i*16)
  for(let row=0;row<5;row++){
   const y=292-row*50,span=[143,165,161,121,67][row]
   for(let j=0;j<7;j++){
    const x=256+span*(j-3)/3
    const size=161+random()*54
    g.drawImage(leaves,x-size*.5,y-size*.5+random()*38,size,size*.94)
   }
  }
  g.globalCompositeOperation='source-atop'
  const tone=g.createLinearGradient(0,0,0,n)
  tone.addColorStop(0,'rgba(250,255,194,.21)')
  tone.addColorStop(.52,'rgba(42,64,43,.12)')
  tone.addColorStop(.76,'rgba(14,32,28,.62)')
  tone.addColorStop(1,'rgba(42,30,17,.62)')
  g.fillStyle=tone;g.fillRect(0,0,n,n)
 })
 const g=new T.BufferGeometry()
 const positions=[],indices=[],uv=[],normals=[]
 for(const [x,z] of [[.59,0],[0,.59]]){
  const k=positions.length/3
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const side=2*u-1
   positions.push(side*x,1.07*v,side*z)
   normals.push(side*x,.5+v*.45,side*z)
   uv.push(u,v)
  }
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 for(const [attr,data,n] of [['position',positions,3],['normal',normals,3],['uv',uv,2]])g.setAttribute(attr,new T.Float32BufferAttribute(data,n))
 g.setIndex(indices)
 const mat=new T.MeshLambertMaterial({map,alphaTest:.32,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
 }
 return {g,mat}
}

const colors=[0x72a04e,0x598749,0x809940,0x456f4a,0x99ac54,0x9cad44,0x668d3c,0x52854a,0x88aa52,0x74a852]
const tau=Math.PI*2
export function forest(park,low,batch,batches,texture,ids,plant){
 const lanes=grid(42)
 const decks=new Set([...park.bridges,...park.footboards].map(row=>row[0]))
 for(const [id,kind,width,...line] of park.trails){
  if(decks.has(id))continue
  segments(line,(x,z,u,v)=>{
   const length=Math.hypot(u-x,v-z)
   if(length>2)lanes.add(x,z,u,v,38,{x,z,kind,width,length,yaw:Math.atan2(u-x,v-z)})
  })
 }
 const {canopy,trunk,distantTrunk,conifer,shade,grass}=ids
 const far=treeline(texture,batches[canopy].material.map.image)
 const line=batch(far.g,low?2550:4600,false,far.mat)
 const ground=batch(batches[grass].geometry,low?770:1680,false,batches[grass].material)
 const near=low?32:44,range=low?146:184
 const transform=new T.Object3D(),tint=new T.Color()
 const fits=id=>batches[id].count<batches[id].instanceMatrix.count
 function put(id,color,x,y,z,w,h,d,yaw){
  const mesh=batches[id]
  if(!fits(id))return
  transform.position.set(x,y,z);transform.rotation.y=yaw
  transform.scale.set(w,h,d);transform.updateMatrix()
  mesh.setMatrixAt(mesh.count,transform.matrix)
  mesh.setColorAt(mesh.count++,tint.set(color))
 }
 function draw(x,z,seed,d2){
  // Thin the outer ring deterministically, never the nearby trees.
  if(d2>(range*.7)**2&&seed%2)return
  const r=rand(Math.imul(seed+121,78049))
  const height=7.6+r()*9.2,wide=height*(.45+r()*.33),yaw=r()*tau
  const fir=r()<.089,color=fir?0x4a775c:colors[Math.floor(r()*colors.length)]
  const crown=fir?conifer:canopy
  const stem=d2<20**2?trunk:distantTrunk
  if(d2<near*near&&fits(stem)&&fits(crown)){
   put(stem,0x745744,x,0,z,wide,height,wide,yaw)
   put(crown,color,x,0,z,wide,height,wide,yaw)
  }else put(line,color,x,0,z,fir?wide*.69:wide,height,fir?wide*.69:wide,yaw)
  if(d2>near*near*1.6)return
  put(shade,0xadb89e,x,.023,z,wide*1.21,.01,wide*1.18,yaw)
  if(d2>(near*.87)**2)return
  // Brambles, flowering patches and grass vary with the stand, never
  // with the camera. Leave a clear strip along the sides of each path.
  const length=1.65+r()*1.25
  const h=r(),bed={kind:h<.21?3:4,seed:seed+87,length,yaw}
  plant({x,z,bed},false)
  if(d2>(near*.68)**2)return
  for(let j=0;j<12;j++){
   const a=yaw+j*2.4,d=.49+r()*1.37
   const size=.68+r()*1.19
   put(ground,j%3===0?0xabbd59:0x79a54e,x+Math.cos(a)*d,.006,z+Math.sin(a)*d,size,.21+r()*.41,size,a)
  }
 }
 function fill(x,z){
  // Short tufts, growing in drifts along the sides rather than on the
  // centreline of the trail. Test intersecting paths and keep decks clear.
  for(const a of lanes.at(x,z)){
   const yaw=a.yaw,random=rand((a.x*2177+a.z*19949)|0)
   for(let j=1;j<a.length;j+=1.24+random()*1.72){
    const p=walk(a,yaw,j)
    if((p.x-x)**2+(p.z-z)**2>32**2||park.visits.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<4.2**2))continue
    for(const side of [-1,1]){
     const seed=(p.x*4121+p.z*15649+side*53717)|0
     const r=rand(seed),distance=a.width*.5+.4+r()*.62
     const q=walk(p,yaw,0,distance*side),lane=park.lane(q.x,q.z)
     if(lane.d<lane.w*.5+.38||park.wet(q.x,q.z))continue
     const size=a.kind?.74:1.04
     if(r()<.18)plant({...q,bed:{kind:3,yaw,seed,length:1.39}},false)
     for(let k=0;k<4;k++){
      const clump=walk(q,yaw,r()*1.8-.9,(r()-.42)*.53)
      const w=size*(.66+r()*.81)
      put(ground,k?0x8db14b:0xc2be61,clump.x,.01,clump.z,w,(.17+r()*.29)*size,w,r()*tau)
     }
    }
   }
  }
  park.planting?.each(x,z,range,draw)
 }
 return {draw,fill}
}
