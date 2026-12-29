import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,walk,rand,start} from './world.js'

function terrain(scene,city,low){
 const {roads,rails,ground,blocks}=city.data
 const features=[]
 function shape(xy,fill,stroke,width,dash=[],cap='round',padding=12){
  const p=new Path2D()
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(let i=0;i<xy.length;i+=2){
   const x=xy[i],z=xy[i+1]
   if(!i)p.moveTo(x,z);else p.lineTo(x,z)
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)
  }
  features.push({p,fill,stroke,width,dash,cap,l:l-padding,r:r+padding,t:t-padding,b:b+padding})
 }
 const palette=['','#6ba5af','#92b460','#719d50','#c77646','#71ac69','#eaa567','#86888a','#c9beb0','#acaa96']
 for(const k of [9,8,2,3,7,5,4,6,1])for(const [kind,...xy] of ground)if(k===kind)shape(xy,palette[k])
 const paved=roads.filter(r=>r[0]>=4)
 for(const [w,,, ...xy] of roads)if(w<4)shape(xy,null,'#c7bfaa',w)
 for(const [w,,, ...xy] of paved)shape(xy,null,'#b8b6aa',w+(w>6?5.8:1.55))
 for(const [w,,, ...xy] of paved)shape(xy,null,'#e1dbcb',w+.48)
 for(const [w,,, ...xy] of paved)shape(xy,null,'#424d59',w)
 for(const [w,,, ...xy] of paved)shape(xy,null,w<6?'#727579':'#60656c',w-.52)
 for(const [w,one,, ...xy] of paved)if(w>=6.5){
  const n=Math.max(2,Math.round(w/3.5))
  for(let j=1;j<n;j++){
   const path=[]
   for(let i=0;i<xy.length;i+=2){
    const a=Math.max(i-2,0),b=Math.min(xy.length-2,i+2),yaw=Math.atan2(xy[b]-xy[a],xy[b+1]-xy[a+1])
    const m=walk({x:xy[i],z:xy[i+1]},yaw,0,w*(j/n-.5))
    path.push(m.x,m.z)
   }
   shape(path,null,'#ece8d5',.14,[3,4],'butt')
  }
 }
 for(const path of rails){
  const xy=path.flat()
  shape(xy,null,'#93907d',2.92)
  shape(xy,null,'#655f55',2.3,[.22,.55],'butt')
  shape(xy,null,'#e6d5aa',1.64)
  shape(xy,null,'#5d5851',1.36)
  shape(xy,null,'#918474',1.22)
  shape(xy,null,'#686459',1.22,[.22,.55],'butt')
 }
 for(const [,,, ...xy] of blocks)shape(xy,'#222630','#33362035',2.5)
 // Cache the road surface in a moving grid. Textures are repainted only on tile changes.
 const size=178,n=low?768:1024,tiles=[]
 for(let i=0;i<9;i++){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=new T.MeshLambertMaterial({map})
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 g = floor(vMapUv*4400.);
    diffuseColor.rgb *= .91 + .18 * fract(52.982 * fract(dot(g,vec2(.06711,.00584))));
   `)
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(size,size),mat)
  mesh.rotation.x=-Math.PI/2;mesh.receiveShadow=true;scene.add(mesh)
  tiles.push({mesh,map,c:canvas.getContext('2d',{alpha:false})})
 }
 const far=new T.Mesh(new T.PlaneGeometry(4600,3600),new T.MeshLambertMaterial({color:0x9aaa79}))
 far.position.y=-.12;far.rotation.x=-Math.PI/2;far.receiveShadow=true;scene.add(far)
 function paint(tile,x,z){
  const {mesh,map,c}=tile
  tile.x=x;tile.z=z
  mesh.position.set(x+size/2,0,z+size/2)
  c.setTransform(n/size,0,0,n/size,-x*n/size,-z*n/size)
  c.fillStyle='#a1bb70';c.fillRect(x,z,size,size)
  c.lineJoin='round'
  for(const f of features){
   if(x>f.r||x+size<f.l||z>f.b||z+size<f.t)continue
   if(f.fill){c.fillStyle=f.fill;c.fill(f.p)}
   if(f.stroke){c.lineCap=f.cap;c.strokeStyle=f.stroke;c.setLineDash(f.dash);c.lineWidth=f.width;c.stroke(f.p)}
  }
  map.needsUpdate=true
 }
 let a,b
 return (x,z)=>{
  const l=Math.floor(x/size),r=Math.floor(z/size)
  if(a===l&&b===r)return
  a=l;b=r
  for(let i=l-1;i<=l+1;i++)for(let j=r-1;j<=r+1;j++){
   const t=tiles[(i+30)%3*3+(j+30)%3]
   if(t.x!==i*size||t.z!==j*size)paint(t,i*size,j*size)
  }
 }
}

export function streets(scene,city,low){
 const ground=terrain(scene,city,low),random=rand(123)
 const group=new T.Group();scene.add(group)
 const parts=[],batches=[]
 const box=new T.BoxGeometry(),leaf=new T.DodecahedronGeometry(.5,0),ball=new T.IcosahedronGeometry(.53)
 function batch(geom,count,cast=true){
  const m=new T.InstancedMesh(geom,new T.MeshLambertMaterial({flatShading:true}),count)
  m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false
  const i=batches.length
  batches.push(m);group.add(m);return i
 }
 const shapes=batch(box,low?1650:3100),canopy=batch(leaf,low?650:1500),detail=batch(ball,low?650:1450),paint=batch(box,950,false)
 function object(x,z,r=160){
  const part={x,z,r,instances:[]};parts.push(part)
  return (g,color,dx,y,dz,w,h,d,yaw=0,roll=0)=>{
   const m=new T.Matrix4().compose(new T.Vector3(x+dx,y,z+dz),new T.Quaternion().setFromEuler(new T.Euler(0,yaw,roll)),new T.Vector3(w,h,d))
   part.instances.push([g,m,new T.Color(color)])
  }
 }
 const foliage=['#75a143','#4b8c5c','#589443','#8cae3e','#a6b547','#487854','#d8a347','#609048']
 const planted=new Set()
 function tree(x,z){
  const cell=Math.round(x/4)+','+Math.round(z/4)
  if(planted.has(cell)||dist({x,z},start)<9)return
  planted.add(cell)
  const p=city.street(x,z)
  if(p.d<p.w/2+.64||city.blocks(x,z,1.3)||city.track.closest(x,z).d<3.2)return
  const height=4+random()*5,wide=height*(.45+random()*.42),add=object(x,z,low?115:165),c=foliage[Math.floor(random()*foliage.length)]
  add(shapes,0x765040,0,height*.28,0,.33,height*.57,.32)
  add(canopy,c,0,height*.68,0,wide,height*.79,wide,random()*2,.18)
  add(detail,new T.Color(c).multiplyScalar(1.19),wide*.25,height*.74,wide*.16,wide*.7,height*.57,wide*.69,.33)
  add(detail,new T.Color(c).multiplyScalar(.78),-wide*.24,height*.61,-wide*.12,wide*.63,height*.57,wide*.73,1)
  add(paint,0x63814d,0,.018,0,1.05,.028,1.05)
 }
 function lamp(p,yaw,side){
  const add=object(p.x,p.z,134),dx=side*Math.cos(yaw),dz=-side*Math.sin(yaw)
  add(shapes,0x56606a,0,3.8,0,.13,7.6,.13)
  add(shapes,0x394751,0,.57,0,.28,1.14,.28)
  add(shapes,0xe9e3ce,0,1.05,0,.3,.16,.3)
  add(shapes,0x66717a,dx,7.55,dz,2.1,.12,.12,yaw)
  add(shapes,0x303947,2.1*dx,7.58,2.1*dz,1,.16,.39,yaw)
  add(shapes,0xffedb5,2.1*dx,7.49,2.1*dz,.84,.05,.33,yaw)
  if(random()<.5){
   add(shapes,random()<.5?0xf37942:0x1d8599,.49*dx,4.7,.49*dz,.86,1.75,.045,yaw)
   add(shapes,0xffe6bb,.49*dx,4.32,.49*dz,.86,.17,.054,yaw)
  }
 }
 for(const [w,one,, ...xy] of city.data.roads){
  if(w<6)continue
  for(let i=2;i<xy.length;i+=2){
   const p={x:xy[i-2],z:xy[i-1]},len=Math.hypot(xy[i]-p.x,xy[i+1]-p.z),yaw=Math.atan2(xy[i]-p.x,xy[i+1]-p.z)
   if(len<18)continue
   for(let j=9;j<len-4;j+=30){
    const side=one?1:random()<.5?-1:1
    const l=walk(p,yaw,j,side*(w/2+.44))
    if(city.street(l.x,l.z).d>w/2&&dist(l,start)>8)lamp(l,yaw,side)
   }
   for(let j=7;j<len-3;j+=12+random()*5){
    for(const side of one?[1]:[-1,1]){
     const t=walk(p,yaw,j,side*(w/2+3.1+random()*1.7))
     tree(t.x,t.z)
    }
   }
   if(len>42){
    const at=walk(p,yaw,6),add=object(at.x,at.z,102)
    for(let k=-w/2+1;k<w/2-.4;k+=.85){
     const u=walk({x:0,z:0},yaw,0,k)
     add(paint,0xf5ebcc,u.x,.018,u.z,.46,.014,3,yaw)
    }
   }
  }
 }
 for(const [x,z] of city.data.trees)tree(x,z)
 for(const seg of city.track.segments){
  const {a,b,yaw,len}=seg
  const at={x:a,z:b}
  for(let j=0;j<len;j+=25){
   const step=Math.min(25,len-j),p=walk(at,yaw,j+step/2),add=object(p.x,p.z,135)
   add(shapes,0x343b45,0,5.46,0,.048,.048,step+.1,yaw)
   if(len>18){
    const q=walk({x:0,z:0},yaw,-step/2,-2.9)
    add(shapes,0x5c6468,q.x,3,q.z,.15,6,.15)
    add(shapes,0x495969,q.x+1.6*Math.cos(yaw)*-1,5.61,q.z+1.6*Math.sin(yaw),3.7,.09,.08,yaw)
   }
  }
 }
 for(const t of city.stops){
  const p=walk(t,t.yaw,0,-3.3),add=object(p.x,p.z,186)
  add(shapes,0xcac6b5,0,.08,0,2.55,.16,17,t.yaw)
  add(shapes,0x137581,0,2.82,0,2.45,.24,7,t.yaw)
  for(const k of [-3,0,3]){
   const u=walk({x:0,z:0},t.yaw,k,-.95)
   add(shapes,0x303f51,u.x,1.42,u.z,.11,2.8,.11)
  }
  add(shapes,0xe88739,0,.67,0,.56,.14,4.8,t.yaw)
  const u=walk({x:0,z:0},t.yaw,5)
  add(shapes,0x45535d,u.x,1.48,u.z,.09,2.96,.09)
  add(shapes,0x164477,u.x,2.7,u.z,.75,.83,.11,t.yaw)
 }
 // Only populate instances near the camera. Geometry and materials never churn while driving.
 let last={x:Infinity,z:Infinity}
 return (x,z)=>{
  ground(x,z)
  if(dist(last,{x,z})<10)return
  last={x,z}
  for(const mesh of batches)mesh.count=0
  for(const part of parts){
   if((x-part.x)**2+(z-part.z)**2>part.r**2)continue
   for(const [id,m,c] of part.instances){
    const mesh=batches[id]
    if(mesh.count>=mesh.instanceMatrix.count)continue
    mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,c)
   }
  }
  for(const mesh of batches){
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
}
