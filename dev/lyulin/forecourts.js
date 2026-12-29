import * as T from '../wreckshift/vendor/three.module.min.js'

// Canopies follow OSM roof outlines, including the T-shaped wings.
// The pump spacing, structure and lettering are illustrative.
const palette={
 Shell:['#ffcf13','#cf2925'], EKO:['#064790','#e03733'], OMV:['#164f97','#73ab33'],
 'Лукойл':['#cd1f2c','#fdf7f1'], 'Петрол':['#be1b21','#ffbd27'],
 'VM Petroleum София':['#20813c','#ffbe27'],Total:['#c01d38','#1377c5'],
 SNG:['#ec8a21','#134674'],iGas:['#2066b4','#5abb49']
}
export function forecourts(scene,city){
 const stations=(city.data.businesses||[]).filter(s=>s.canopy)
 if(!stations.length)return ()=>{}
 const page=document.createElement('canvas')
 page.width=512;page.height=1024
 const ctx=page.getContext('2d')
 const slots=32
 for(const [i,s] of stations.entries()){
  const [ink,trim]=palette[s.name]||['#27677f','#edac43']
  ctx.fillStyle=ink
  ctx.fillRect(0,i*slots,256,slots)
  ctx.fillStyle=trim
  ctx.fillRect(0,i*slots+28,256,4)
  ctx.font='900 22px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle=s.name==='Shell'?trim:'#ffffff'
  ctx.fillText(s.name,128,i*slots+15,233)
 }
 const map=new T.CanvasTexture(page)
 map.colorSpace=T.SRGBColorSpace
 const letters=new T.MeshBasicMaterial({map,side:T.DoubleSide})
 const siding=new T.MeshStandardMaterial({roughness:.48,metalness:.18,vertexColors:true,side:T.DoubleSide})
 const details=[]
 const shape=new T.BoxGeometry(),matrix=new T.Object3D(),color=new T.Color()
 function station(s,slot){
  const group=new T.Group()
  const rgb=[],xyz=[],indices=[],labels=[],uv=[]
  const [ink,trim]=palette[s.name]||['#27677f','#edac43']
  function box(x,y,z,w,h,d,yaw,shade){
   matrix.position.set(x,y,z);matrix.rotation.y=yaw;matrix.scale.set(w,h,d);matrix.updateMatrix()
   color.set(shade)
   const start=xyz.length/3,vert=new T.Vector3()
   for(let j=0;j<shape.attributes.position.count;j++){
    vert.fromBufferAttribute(shape.attributes.position,j).applyMatrix4(matrix.matrix)
    xyz.push(vert.x,vert.y,vert.z);rgb.push(color.r,color.g,color.b)
   }
   for(const i of shape.index.array)indices.push(start+i)
  }
  const b=city.data.blocks[s.block],outline=[]
  for(let i=3;i<b.length;i+=2)outline.push(new T.Vector2(b[i],b[i+1]))
  if(!T.ShapeUtils.isClockWise(outline))outline.reverse()
  const faces=T.ShapeUtils.triangulateShape(outline,[])
  const y=4.96
  for(const height of [y,y+.89]){
   const start=xyz.length/3
   for(const p of outline){
    xyz.push(p.x,height,p.y);rgb.push(.68,.68,.67)
   }
   for(const [a,b,c] of faces)indices.push(start+a,start+b,start+c)
  }
  for(const [i,p] of outline.entries()){
   const q=outline[(i+1)%outline.length],length=p.distanceTo(q)
   if(length<.1)continue
   const x=(p.x+q.x)/2,z=(p.y+q.y)/2,yaw=Math.atan2(p.y-q.y,q.x-p.x)
   box(x,y+.46,z,length,.85,.14,yaw,ink)
   box(x,y+.07,z,length,.12,.17,yaw,trim)
   box(x,y+.89,z,length,.061,.16,yaw,0xe3e4e6)
   if(length<5)continue
   const w=Math.min(length-.15,Math.max(3.35,s.name.length*.52))
   const nx=Math.sin(yaw),nz=Math.cos(yaw)
   for(const [u,v] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
    labels.push(x+nz*w*(u-.5)+nx*.09,y+.10+v*.78,z-nx*w*(u-.5)+nz*.09)
    uv.push((4+u*248)/page.width,1-(slot*slots+28-v*26)/page.height)
   }
  }
  const [nx,nz]=s.outside,angle=Math.atan2(nx,nz)
  for(const [x,z] of s.pumps){
   const part=(u,h,d,w,height,depth,shade)=>box(x+nz*u+nx*d,h,z-nx*u+nz*d,w,height,depth,angle,shade)
   part(0,.105,0,1.14,.21,3.54,0xcac6b8)
   part(0,2.54,-.74,.44,4.93,.53,0xdddddc)
   part(0,4.84,0,2.62,.26,3.55,0xb7b8b8)
   for(const side of [-1,1])part(side*.92,4.699,0,.26,.045,2.9,0xfffaeb)
   part(0,1.01,.36,.78,1.78,.99,ink)
   part(0,1.41,.36,.821,.54,.91,0x242931)
   part(0,1.48,.36,.829,.22,.46,0xbad8db)
   part(0,1.94,.36,.87,.14,1.12,trim)
   for(const side of [-1,1]){
    part(side*.39,.55,1.44,.097,.96,.097,trim)
    part(side*.39,.73,1.44,.102,.11,.102,0x2d353d)
    for(const d of [-.24,.96])part(side*.41,.98,d,.048,1.27,.048,0x212327)
   }
   city.addBarrier(x-nx*1.28,z-nz*1.28,x+nx*1.28,z+nz*1.28,.53,'metal')
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const body=new T.Mesh(geo,siding)
  body.castShadow=body.receiveShadow=true;group.add(body)
  const names=new T.BufferGeometry()
  names.setAttribute('position',new T.Float32BufferAttribute(labels,3))
  names.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  group.add(new T.Mesh(names,letters))
  scene.add(group)
  details.push({group,x:s.door[0],z:s.door[1]})
 }
 stations.forEach(station)
 shape.dispose()
 return (x,z)=>{
  for(const item of details)item.group.visible=(x-item.x)**2+(z-item.z)**2<260**2
 }
}
