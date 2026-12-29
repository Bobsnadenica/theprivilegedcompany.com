import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,walk,start} from './world.js'

// Keep the mapped Cyrillic name. Use mapped Latin names where available.
const letters={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sht',ъ:'a',ь:'y',ю:'yu',я:'ya'}
function latin(name){
 return name.replace(/^метростанция (.*)$/,'$1 metro').replace(/ж\.к\. /g,'').replace(/^бл\. (\d+) /,'Block $1 · ').replace(/^ул\. (.*)$/,'$1 St.').replace(/^бул\. (.*)$/,'$1 Blvd.').replace(/ия(?=$|\s)/g,'ia').replace(/[а-я]/gi,c=>{
  const l=letters[c.toLowerCase()]||c
  return c===c.toLowerCase()?l:l[0].toUpperCase()+l.slice(1)
 })
}

function labels(scene,low){
 const cols=8,size=low?256:384
 const entries=new Map(),vertices=[],uv=[],indices=[]
 function board(p,y,yaw,w,h,kind,name,en,ref=''){
  const key=kind+' '+name+' '+ref
  if(!entries.has(key))entries.set(key,{id:entries.size,kind,name,en,ref})
  const {id}=entries.get(key)
  // Two faces so text reads forward from either direction on the street.
  for(const a of [yaw,yaw+Math.PI]){
   const first=vertices.length/3
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    const t=walk(p,a,.064,w*(.5-u))
    vertices.push(t.x,y+h*(v-.5),t.z)
    uv.push((id%cols+.012+.976*u)/cols,Math.floor(id/cols)+.964-.928*v)
   }
   indices.push(first,first+1,first+2,first,first+2,first+3)
  }
 }
 function render(){
  const rows=Math.max(1,Math.ceil(entries.size/cols))
  const canvas=document.createElement('canvas')
  canvas.width=cols*size;canvas.height=rows*size/4
  const p=canvas.getContext('2d')
  p.scale(size/400,size/400)
  function rect(color,x,y,w,h){p.fillStyle=color;p.fillRect(x,y,w,h)}
  function write(txt,x,y,px,w,color='#fff',weight=700){
   p.fillStyle=color;p.textAlign='center';p.font=weight+' '+px+'px Arial, sans-serif'
   p.fillText(txt,x,y,w)
  }
  for(const {id,kind,name,en,ref} of entries.values()){
   p.save()
   p.translate(id%cols*400,Math.floor(id/cols)*100)
   const english=en||latin(name)
   if(kind==='street'){
    rect('#113e86',0,0,400,100)
    p.lineWidth=2.6;p.strokeStyle='#e7f2ff';p.strokeRect(10,9,380,82)
    write(name,200,50,37,354)
    write(english,200,80,26,354,'#e1efff',500)
   }else if(kind==='metro'){
    rect('#1d4166',0,0,400,100)
    rect('#0867bc',0,0,92,100)
    write('M',48,78,76,71)
    const center=ref?211:242
    write(name,center,49,37,center*2-205)
    write(english,center,81,27,center*2-205,'#d7edff',500)
    if(ref){
     rect('#ffc632',330,0,70,100)
     write('ИЗХОД',362,29,16,50,'#182933')
     write(ref,362,79,51,50,'#182933')
    }
   }else{
    rect('#fcfcf6',0,0,400,100)
    rect('#164977',0,89,400,11)
    if(kind==='tram'){
     rect('#ef9c14',0,0,76,100)
     write('8',40,78,76,55,'#1b2435')
    }else{
     rect('#1269a0',0,0,76,100)
     rect('#fff',18,17,45,57)
     rect('#1269a0',23,30,35,23)
     rect('#1269a0',31,21,19,5)
     for(const x of [23,50]){
      rect('#fff',x,73,8,7)
      rect('#1269a0',x,61,8,7)
     }
    }
    write(name,234,44,33,295,'#142d44')
    write(english,234,74,24,295,'#234765',500)
   }
   p.restore()
  }
  for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i]/rows
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.index.setUsage(T.DynamicDrawUsage)
  scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map:atlas})))
  return (list,x,z,range)=>{
   let count=0
   for(let i=0;i<list.length;i++){
    const {p}=list[i]
    if((p.x-x)**2+(p.z-z)**2>range**2)continue
    for(let j=0;j<12;j++)g.index.array[count++]=indices[12*i+j]
   }
   g.setDrawRange(0,count)
   g.index.needsUpdate=true
  }
 }
 return {board,render}
}

export function landmarks(scene,city,low){
 const {board,render}=labels(scene,low),sites=[],occupied=[]
 const byStreet=new Map(),names=new Map()
 for(const [id,en] of Object.entries(city.data.names||{}))names.set(city.data.streets[id],en)
 function site(p,yaw){
  const parts=[]
  sites.push({p,parts});occupied.push(p)
  return (color,side,y,d,w,h,l,post=false)=>{
   const q=walk(p,yaw,d,side)
   const m=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,l)).setPosition(q.x,y,q.z)
   parts.push([post?1:0,m,new T.Color(color)])
  }
 }
 function sign(p,yaw,w,h,y,kind,name,en,ref,arm=0){
  const box=site(p,yaw)
  box(0x596672,-arm,y,0,w+.047,h+.04,.113)
  if(arm){
   box(0x697882,-arm*.5,y-h*.5-.09,0,arm+.16,.094,.103)
   box(0x697882,-arm,y-h*.5-.05,0,.136,.14,.103)
  }
  if(kind!=='tram'&&kind!=='metro'){
   box(0x959b99,0,y/2,0,.108,y,.108,true)
   box(0x565e60,0,.21,0,.17,.42,.17,true)
   box(0x667376,0,y-h*.5-.061,0,.147,.089,.147,true)
  }
  board(walk(p,yaw,0,-arm),y,yaw,w,h,kind,name,en,ref)
  return box
 }
 for(const t of city.stops){
  // The shelter provides this pole.
  const p=walk(t,t.yaw,5,-3.3)
  sign(p,t.yaw,2.51,.71,2.87,'tram',t.name,names.get(t.name))
 }
 for(const [x,z,name] of city.data.bus||[]){
  const p={x,z},r=city.street(x,z)
  if(!name||!Number.isFinite(r.d))continue
  // Sometimes the mapped boarding point falls inside our simplified road.
  // Place its pole on the corresponding curb, keeping the stop on that side.
  const side=Math.sign((z-r.z)*Math.sin(r.yaw)-(x-r.x)*Math.cos(r.yaw))||1
  const pos=r.d<r.w/2+.51?walk(r,r.yaw,0,side*(r.w/2+.51)):p
  sign(pos,r.yaw,2.22,.65,2.76,'bus',name,names.get(name))
 }
 for(const [x,z,ref] of city.data.entrances||[]){
  const p={x,z},r=city.street(x,z,true)
  let distance=Infinity,name=''
  for(const [mx,mz,n] of city.data.metro||[]){
   const d=Math.hypot(x-mx,z-mz)
   if(d<distance){distance=d;name=n}
  }
  if(!name)continue
  const yaw=r.yaw||0
  const box=sign(p,yaw,3.54,.91,3.25,'metro',name,null,ref)
  const open=city.street(x,z)
  const rail=open.d>open.w/2+2.2&&!city.blocks(x,z,1.9)
  for(const s of [-1,1]){
   box(0x465963,1.59*s,1.394,0,.154,2.788,.154)
   box(0x93a1a1,1.59*s,.24,0,.26,.48,.26)
   if(!rail)continue
   box(0xa6a7a5,1.59*s,.15,1.73,.32,.3,3.52)
   for(const d of [1.1,2.2,3.3])box(0x647783,1.59*s,.68,d,.068,1.03,.068)
   for(const y of [.65,1.19])box(0x96a6a7,1.59*s,y,1.69,.084,.093,3.49)
  }
  if(rail)for(let k=0;k<6;k++){
   const h=.19+.056*k
   box(0x878884,0,h/2,.27+.54*k,2.84,h,.538)
   box(k===0?0xebbc2f:0xb6b8b2,0,h,.055+.54*k,2.8,.032,.091)
  }
 }
 // Space nameplates along real named carriageways. Exclude junctions,
 // carriageways and private buildings from the chosen curb positions.
 function street(p,first=false){
  const r=city.street(p.x,p.z)
  if(r.d>.4||!r.name||r.w<5)return
  const peers=byStreet.get(r.name)||[]
  if(peers.some(q=>dist(q,p)<(r.w>=7?164:118)))return
  const pos=walk(r,r.yaw,0,r.w/2+(first?.96:1.04)),curb=city.street(pos.x,pos.z)
  if(curb.d<curb.w/2+.24||city.blocks(pos.x,pos.z,.72)||occupied.some(q=>dist(q,pos)<14))return
  if(!first&&city.track.closest(pos.x,pos.z).d<3.6)return
  const w=first?3.42:Math.min(3.14,Math.max(1.86,r.name.length*.133))
  sign(pos,r.yaw-(first?.16:.12),w,first?.9:.7,first?4.55:2.79,'street',r.name,r.en,'',first?1.52:0)
  peers.push(pos);byStreet.set(r.name,peers)
 }
 street(walk(start,start.yaw,12.35),true)
 for(const edge of city.edges)if(edge.len>4)street(walk(edge.from,edge.yaw,edge.len*.5))
 const faces=render()
 // Nameplates share a single atlas draw. Refresh the supports only on travel.
 const batches=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,8)].map((g,i)=>{
  const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial(),i?192:620)
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
  return mesh
 })
 let last={x:Infinity,z:Infinity}
 const range=low?130:184
 return (x,z)=>{
  if(Math.abs(x-last.x)+Math.abs(z-last.z)<10)return
  last={x,z}
  faces(sites,x,z,range)
  for(const mesh of batches)mesh.count=0
  for(const {p,parts} of sites){
   if((x-p.x)**2+(z-p.z)**2>range**2)continue
   for(const [id,m,c] of parts){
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
