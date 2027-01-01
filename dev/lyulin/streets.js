import {municipalContainer} from './container.js?v=life22'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,walk,rand,start,signalAt} from './world.js'
import {walkLight} from './crosswalk.js'
import {verge} from './verge.js?v=street30'
import {paving} from './paving.js?v=film50'
import {sidewalkPlan,stampWalks,crossingEdges,tileIndex} from './sidewalks.js?v=metro2'
import {pavementDetails} from './pavement-details.js?v=motors21'
import {paintYard} from './school56.js'
import {paintTarnovo} from './tarnovo.js?v=street2'
import {mappedCourts,paintCourts,paintPasteur} from './pasteur.js?v=skyline1'
import {paintBays} from './metro-parking.js?v=life52'
import {paintForecourt} from './vladigerov.js?v=life52'
import {carriageway,paintCarriageway} from './lanes.js?v=skyline1'

import {streetLife} from './street-life.js?v=life22'
import {forest} from './canopy.js'
import {gardenSites,gardens,plantBesideWalk} from './gardens.js?v=entry1'

const tau=Math.PI*2
function texture(n,draw,repeat=false){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 draw(canvas.getContext('2d'),n)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=4
 return tex
}

// Signed wear in the blue channel. A neutral grey is intact asphalt,
// lighter pixels are a crumbling lip and the dark core is broken tarmac.
// Wrap strokes so cracks cross the edge of the material seamlessly.
function fractures(output,n){
 const sheet=document.createElement('canvas'),margin=n/2
 sheet.width=sheet.height=n*2
 const c=sheet.getContext('2d')
 c.translate(margin,margin);c.lineJoin=c.lineCap='round'
 const rng=rand(192),stroke=(path,width,color)=>{
  c.lineWidth=width;c.strokeStyle=color;c.stroke(path)
 }
 output.fillStyle='#808080';output.fillRect(0,0,n,n)
 const crack=(x,y,a,count,width)=>{
  const path=new Path2D()
  path.moveTo(x,y)
  for(let i=0;i<count;i++){
   a+=(rng()-.5)*1.23
   const d=2+7*rng()
   x+=Math.cos(a)*d;y+=Math.sin(a)*d
   path.lineTo(x,y)
   if(rng()<.13&&width>1.3)crack(x,y,a+(rng()<.5?1:-1),6+rng()*7,width*.54)
  }
  stroke(path,width*3.4,'#4b4b4b77')
  stroke(path,width,'#111111')
 }
 // Draw once, then wrap the outside margin onto the opposite edges.
 for(let i=0;i<18;i++)crack(rng()*n,rng()*n,rng()*tau,9+rng()*25,.75+rng()*1.8)
 for(let i=0;i<11;i++){
  const x=rng()*n,y=rng()*n,r=6+rng()*17
  const path=new Path2D()
  for(let j=0;j<36;j++){
   const a=j*tau/36,l=r*(.69+rng()*.52)
   const u=x+l*1.36*Math.cos(a),v=y+l*.84*Math.sin(a)
   if(j===0)path.moveTo(u,v)
   else path.lineTo(u,v)
  }
  path.closePath()
  stroke(path,9,'#56565689');stroke(path,4,'#ababab')
  c.fillStyle='#404040';c.fill(path)
  stroke(path,1.8,'#171717')
  for(let k=0;k<80;k++){
   c.fillStyle=rng()<.5?'#b9b9b9af':'#1f1f1fa3'
   c.fillRect(x+(rng()-.5)*r*3.7,y+(rng()-.5)*r*2.7,.7+rng()*2,rng()*2+.5)
  }
 }
 for(const i of [-1,0,1])for(const j of [-1,0,1])output.drawImage(sheet,i*n-margin,j*n-margin)
}

// Pigment, concrete grain and wear share one texture. Keep it fixed in
// world coordinates as the coarse map tiles recycle.
function surfaceTexture(){
 const rng=rand(1908)
 const textureMap=texture(512,(c,n)=>{
  const surfaces=[]
  for(let k=0;k<3;k++){
   const sheet=document.createElement('canvas')
   sheet.width=sheet.height=n
   const p=sheet.getContext('2d')
   const bitmap=p.createImageData(n,n)
   for(let i=0;i<bitmap.data.length;i+=4){
    const value=134+(rng()+rng()-1)*(k===0?102:62)
    bitmap.data[i]=bitmap.data[i+1]=bitmap.data[i+2]=value;bitmap.data[i+3]=255
   }
   p.putImageData(bitmap,0,0)
   for(let j=0;j<390;j++){
    const x=rng()*n,y=rng()*n,r=1+rng()**4*58
    const grad=p.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,rng()<.5?'#00000023':'#ffffff21')
    grad.addColorStop(1,'#80808000');p.fillStyle=grad;p.fillRect(x-r,y-r,2*r,2*r)
   }
   if(k===0){
    for(let i=0;i<6200;i++){
     p.fillStyle=rng()<.5?'#ffffff49':'#1212126a'
     p.fillRect(rng()*n,rng()*n,1+rng()*2,rng()*5)
    }
   }else if(k===1){
    // Branching hairline cracks, repairs and old seams.
    for(let i=0;i<15;i++){
     let x=40+rng()*(n-80),y=40+rng()*(n-80),a=tau*rng()
     p.beginPath();p.moveTo(x,y)
     for(let j=0;j<14;j++){
      a+=rng()*1.1-.55;x+=Math.cos(a)*7;y+=Math.sin(a)*7
      if(x<8||y<8||x>n-8||y>n-8)break
      p.lineTo(x,y)
      if(rng()<.13){p.lineTo(x+rng()*21,y+rng()*12);p.moveTo(x,y)}
     }
     p.lineWidth=3;p.strokeStyle='#23232322';p.stroke()
     p.lineWidth=.85;p.strokeStyle='#16161694';p.stroke()
    }
   }else fractures(p,n)
   surfaces.push(p.getImageData(0,0,n,n).data)
  }
  const combined=c.createImageData(n,n)
  for(let i=0;i<combined.data.length;i+=4){
   for(let j=0;j<3;j++)combined.data[i+j]=surfaces[j][i]
   combined.data[i+3]=255
  }
  c.putImageData(combined,0,0)
 },true)
 textureMap.colorSpace=T.NoColorSpace
 return textureMap
}

// One pattern for the ground map and the near-camera paint mesh. Values
// are lateral offset, longitudinal offset, width and length, in metres.
export function crossingPaint({markings,w},paint){
 if(markings==='zebra'){
  for(let k=-w/2+.63;k<w/2-.3;k+=.92)paint(k,0,.53,3.4)
 }else if(markings==='dashes'){
  const count=Math.max(2,Math.round((w-.6)/1.2)),step=(w-.6)/count
  for(let i=0;i<count;i++){
   const k=(i+.5-count/2)*step
   for(const edge of [-1.57,1.57])paint(k,edge,step*.57,.26)
  }
 }
}

function terrain(scene,city,low,points,reflection,wind){
 const {roads,rails,ground,blocks}=city.data
 const features=[],fine=surfaceTexture(),rng=rand(93)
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
 const palette=['','#6ba5af','#879452','#687943','#be785a','#6a9c60','#d7a367','#818585','#b5b1a7','#a8aba0']
 const planting=city.data.greenery
 // One set of world-space surfaces feeds both the walking view and atlas.
 // A large playground polygon is a perimeter, not a solid rubber slab.
 const greens={garden:'#75954e',park:'#799649',recreation_ground:'#91a15b',grassland:'#98a05b',
  meadow:'#a1a561',scrub:'#7e8d55',wood:'#526f3f',dog_park:'#949855'}
 const pavingByType={rubber:'#aa6852',sand:'#d6bf97',grass:'#8d9c59',asphalt:'#898882',
  paved:'#b6ad98',concrete:'#aca693','sand;grass;dirt':'#b9a67d'}
 for(const k of [9,8,2,3,7,5,4,6,1])for(let i=0;i<ground.length;i++){
  if(ground[i][0]!==k)continue
  const xy=ground[i].slice(1)
  const [type,surface]=planting?.surfaces[i]||[]
  if(k===6){
   let area=0
   for(let j=0,h=xy.length-2;j<xy.length;h=j,j+=2)area+=xy[h]*xy[j+1]-xy[j]*xy[h+1]
   const base=type==='fitness_station'?'#78948a':Math.abs(area)>920?'#94a25c':['#b3a581','#c8ae89','#bd996d'][i%3]
   shape([...xy,xy[0],xy[1]],pavingByType[surface]||base,'#9b926f',.33)
  }else shape(xy,greens[type]||palette[k])
 }
 for(const [kind,x,z,u,v] of planting?.beds||[]){
  if(kind!==1)shape([x,z,u,v],null,kind===3?'#8a7753':'#697c46',1.8)
 }
 paintCourts(mappedCourts(city.data),shape)
 if(city.data.school)paintYard(city.data.school,shape)
 if(city.data.tarnovo)paintTarnovo(city.data.school,shape)
 if(city.data.pasteur)paintPasteur(city.data.pasteur,shape)
 const park=city.data.park
 if(park){
  for(const xy of park.rings)shape(xy,'#76914b')
  for(const xy of park.woods)shape(xy,'#526f3f')
  for(const xy of park.plazas)shape(xy,'#c7bfad')
  for(const xy of park.beds)shape(xy,'#61803e','#9a8b68',.36)
  for(const xy of park.water)shape(xy,'#478692','#507d6b',.65)
 }
 // Paved aprons follow the actual orientation of the selected shop wall.
 for(const {door:[x,z],outside:[nx,nz],width,category} of city.data.fronts||city.data.shops||[]){
  const w=Math.min(15,width/2+2)
  const depth=category==='casino'?6.5:category?2.45:6
  const points=[[-w,-.4],[w,-.4],[w,depth],[-w,depth]]
  shape(points.flatMap(([u,d])=>[x+nz*u+nx*d,z-nx*u+nz*d]),'#c6c1b6')
 }
 if(city.data.corner)paintForecourt(shape)
 if(city.data.businesses?.some(s=>s.shelters)){
  shape([-344,234,-324,205,-295,227,-311,255],'#c0b9ab','#978d7e',.42)
  shape([-334,212,-305,232.6],null,'#aca79b',3.68)
 }
 for(const i of city.data.canopies||[]){
  shape(blocks[i].slice(3),'#979b9d','#a8aba9',4)
 }
 const indices=new Map(roads.map((r,i)=>[r,i]))
 const coating=row=>city.data.surfaces?.[indices.get(row)]
 const paved=roads.filter(r=>r[0]>=4)
 // Patchy footpaths between the panel blocks and their actual entrances.
 for(const f of Object.values(city.data.facts||{}))for(const [x,z] of f.entrances||[]){
  const r=city.street(x,z)
  if(r.d>1.5&&r.d<24)shape([x,z,r.x,r.z],null,'#aca799',1.73)
 }
 for(const row of paved){
  const sides=city.data.kerbs?.[indices.get(row)]
  const verge=(sides?.left==='no'||sides?.right==='no') ? .62 : row[0]>6?6.17:2.31
  shape(row.slice(3),null,'#746547',row[0]+verge)
 }
 const walks=sidewalkPlan(city,shape)
 if(park){
  for(const [,k,w,...xy] of park.trails)shape(xy,null,k?'#7b816d':'#82704c',w+.34)
  for(const [,k,w,...xy] of park.trails){
   shape(xy,null,['#b59a69','#c5bdac','#ad6951'][k],w)
   if(k===2)shape(xy,null,'#f3d9b8',.105,[1.25,2.4])
   if(!k)shape(xy,null,'#a79162',w*.55,[1.75,3.8])
  }
 }
 for(const [w,,, ...xy] of paved)shape(xy,null,'#8e8d82',w+.48)
 for(const [w,,, ...xy] of paved)shape(xy,null,'#3f4347',w)
 const surfaceColors={gravel:'#9c8b73',unpaved:'#937b61',dirt:'#907250',ground:'#87755e',grass_paver:'#81906c',paving_stones:'#ae9c8a',sett:'#918779',concrete:'#989183'}
 for(const row of paved){
  const [w,,, ...xy]=row
  shape(xy,null,surfaceColors[coating(row)]||(w<6?'#727475':'#54575b'),w-.52)
 }
 if(city.data.metroLanes)paintBays(city.data.metroLanes,shape)
 // Saw-cut utility repairs in the tarmac. Draw under all lane paint.
 const aged=rand(1108)
 for(const road of paved){
  if(surfaceColors[coating(road)])continue
  const [w,,, ...xy]=road
  for(let i=2;i<xy.length;i+=2){
   const x=xy[i-2],z=xy[i-1],du=xy[i]-x,dv=xy[i+1]-z,len=Math.hypot(du,dv)
   const yaw=Math.atan2(du,dv)
   for(let j=aged()*11+2;j<len-2;j+=6+aged()*16){
    const c=walk({x,z},yaw,j,(aged()-.5)*(w-3))
    const b=.39+aged()*.92,l=Math.min(1+aged()*3.88,j,len-j)
    const ring=[[-b,-l],[b,-l],[b,l*.57],[b*.39,l*.57],[b*.39,l],[-b,l],[-b,-l]]
    shape(ring.flatMap(([u,v])=>{const p=walk(c,yaw,v+.144*aged(),u);return [p.x,p.z]}),
     ['#37394196','#30323b8b','#86888e66','#81808661'][Math.floor(aged()*4)],'#22222a83',.12)
   }
  }
 }
 for(const road of paved)if(road[0]>=6){
  paintCarriageway(city.data,road,shape)
 }
 for(const p of points)if(p.cross){
  const {w,yaw}=p
  crossingPaint(p,(k,offset,width,length)=>{
   const a=walk(p,yaw,offset-length/2,k),b=walk(p,yaw,offset+length/2,k)
   shape([a.x,a.z,b.x,b.z],null,rng()<.4?'#e7e5d9':'#f6f2e6',width,[],'butt')
  })
  if(p.signal)for(const s of p.one?[1]:[-1,1]){
   const a=walk(p,yaw,-s*3.2,p.one?-w/2+.3:0),b=walk(p,yaw,-s*3.2,s*(w/2-.3))
   shape([a.x,a.z,b.x,b.z],null,'#eee9df',.37,[],'butt')
  }
 }
 for(const path of rails){
  const xy=path.flat()
  shape(xy,null,'#93907d',2.92)
  shape(xy,null,'#655f55',2.3,[.22,.55],'butt')
  shape(xy,null,'#dfd5ba',1.64)
  shape(xy,null,'#5d5851',1.36)
  shape(xy,null,'#918474',1.22)
  shape(xy,null,'#686459',1.22,[.22,.55],'butt')
 }
 for(const [id,b] of blocks.entries()){
  if(city.data.canopies?.has(id)||city.data.facts?.[id]?.underground)continue
  shape(b.slice(3),'#222630','#33362035',2.5)
 }
 city.apertures={value:Array.from({length:6},()=>new T.Vector4(1e6,1e6,0,1))}
 const groundMaterial=paving(fine,low,reflection,city.apertures,walks.frames)
 const size=178,n=low?768:1024,m=low?384:512,tiles=[]
 for(let i=0;i<9;i++){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const index=new T.DataTexture(new Uint8Array(m*m*4),m,m)
  const mesh=new T.Mesh(new T.PlaneGeometry(size,size),groundMaterial(map,index))
  reflection?.ground?.push(mesh)
  mesh.rotation.x=-Math.PI/2;mesh.receiveShadow=true;scene.add(mesh)
  tiles.push({mesh,map,index,c:canvas.getContext('2d',{alpha:false})})
 }

 // Leave a continuous road surface beyond the streaming window. Straight
 // boulevards used to end at a moving line of grass seven metres below them.
 // Use the district's own paths, with no lane paint or extra network reads.
 const horizon=document.createElement('canvas')
 horizon.width=horizon.height=low?1024:1536
 const c=horizon.getContext('2d',{alpha:false})
 c.setTransform(horizon.width/6950,0,0,horizon.height/6500,horizon.width/2,horizon.height/2)
 c.fillStyle='#828e58';c.fillRect(-3475,-3250,6950,6500)
 c.lineJoin=c.lineCap='round'
 for(const f of features){
  if(f.fill&&(f.r-f.l)>46&&(f.b-f.t)>46){c.fillStyle=f.fill;c.fill(f.p)}
  if(f.width>=4&&f.stroke&&!f.dash.length){c.lineWidth=f.width;c.strokeStyle=f.stroke;c.stroke(f.p)}
 }
 const overview=new T.CanvasTexture(horizon)
 overview.colorSpace=T.SRGBColorSpace
 const far=new T.Mesh(new T.PlaneGeometry(6950,6500),new T.MeshLambertMaterial({map:overview}))
 reflection?.ground?.push(far)
 far.position.y=-.44;far.rotation.x=-Math.PI/2;far.receiveShadow=true;scene.add(far)
 const atTile=tileIndex(features,walks.bands,size,m)
 // Reuse the same vector paths in the overhead view, without reading the
 // GPU or allocating another set of tiles. The game already retains these.
 city.cartography=features
 function paint(tile,x,z){
  const local=atTile(x,z)
  const {mesh,map,index,c}=tile
  tile.x=x;tile.z=z
  mesh.position.set(x+size/2,0,z+size/2)
  c.setTransform(n/size,0,0,n/size,-x*n/size,-z*n/size)
  c.fillStyle='#828e58';c.fillRect(x,z,size,size)
  c.lineJoin='round'
  for(const f of local.features){
   if(f.fill){c.fillStyle=f.fill;c.fill(f.p)}
   if(f.stroke){c.lineCap=f.cap;c.strokeStyle=f.stroke;c.setLineDash(f.dash);c.lineWidth=f.width;c.stroke(f.p)}
  }
  stampWalks(local.bands,index.image.data,m,size,x,z)
  index.needsUpdate=map.needsUpdate=true
 }
 const page=terrainWindow(tiles,size,paint,true)
 const grass=verge(scene,tiles,size,reflection.field,city.apertures,wind,reflection.storm.snow,low)
 return (x,z,snap,path,tier,time,vehicle)=>{
  page(x,z,snap,vehicle)
  grass(x,z,path,tier,time)
 }
}

// Keep a 3 × 3 ring. A normal crossing needs three (diagonal, five)
// distant canvases and walk masks. Paint the closest one first
// and spread the rest over frames. Jumps and photos need a full view now.
export function terrainWindow(tiles,size,paint,low){
 let a,b
 const pending=[]
 // Keep a small dead band when a car brakes on a seam. The lead is less
 // than one third of a tile even in reverse, so sharp turns retain coverage.
 function centre(value,old,hold){
  if(hold&&value>old*size-9&&value<(old+1)*size+9)return old
  return Math.floor(value/size)
 }
 return (x,z,snap=false,vehicle)=>{
  const hold=!!vehicle&&!snap
  const lead=Math.max(-size*.28,Math.min(size*.28,(vehicle?.speed||0)*1.65))
  const yaw=vehicle?.yaw||0
  const l=centre(x+Math.sin(yaw)*lead,a,hold),r=centre(z+Math.cos(yaw)*lead,b,hold)
  if(a!==l||b!==r){
   pending.length=0
   a=l;b=r
   for(let i=l-1;i<=l+1;i++)for(let j=r-1;j<=r+1;j++){
    const tile=tiles[(i+30)%3*3+(j+30)%3]
    if(tile.x===i*size&&tile.z===j*size)continue
    // A tile less than half a block away must be ready even on teleport.
    const dx=Math.max(0,Math.abs((i+.5)*size-x)-size/2)
    const dz=Math.max(0,Math.abs((j+.5)*size-z)-size/2)
    const d=dx*dx+dz*dz
    if(d<(size/2)**2)snap=true
    pending.push({tile,x:i*size,z:j*size,d})
   }
   pending.sort((u,v)=>v.d-u.d)
  }
  while(pending.length){
   const next=pending.pop()
   paint(next.tile,next.x,next.z)
   if(low&&!snap)break
  }
 }
}

// Broadleaf sprays and tufts are drawn once, with transparent gaps through
// the branches. Cutouts depth-test and cast their actual silhouette.
function foliageMap(grass=false,spruce=false){
 const rng=rand(grass?572:663)
 return texture(grass?256:512,(p,n)=>{
  if(spruce){
   // One hanging bough. Keep gaps between the branchlets for backlighting.
   p.lineCap='round'
   for(let j=0;j<68;j++){
    const side=j%2?1:-1,k=(j+rng())/68
    const x=256,y=6+k*423,w=side*((1-k)*179+18+rng()*38)
    const drop=45+rng()*92
    p.lineWidth=7;p.strokeStyle='#756f50'
    p.beginPath();p.moveTo(x,y);p.lineTo(x+w,y+drop);p.stroke()
    for(let i=0;i<42;i++){
     const t=rng(),u=x+w*t,v=y+drop*t
     const b=.51+rng()*.52+t*.29
     p.strokeStyle=`rgb(${190*b},${217*b},${197*b})`
     p.lineWidth=2+rng()*5;p.beginPath();p.moveTo(u,v)
     p.lineTo(u+side*(4+rng()*33),v+rng()*58-20);p.stroke()
    }
   }
   return
  }
  if(grass){
   for(let i=0;i<148;i++){
    const x=(.12+rng()*.76)*n,y=n*(.14+rng()*.64)
    const b=rng()*.5+.44
    const grad=p.createLinearGradient(0,y,0,n)
    grad.addColorStop(0,`rgb(${243*b},${255*b},${207*b})`)
    grad.addColorStop(1,'#40352d')
    p.fillStyle=grad;p.beginPath();p.moveTo(x-3,n)
    p.quadraticCurveTo(x,y+15,x+(rng()-.5)*66,y)
    p.lineTo(x+4,n);p.fill()
   }
   return
  }
  p.lineCap='round'
  // Radiating branchlets with leaf pairs and irregular gaps for daylight.
  // Alpha holes also reach the depth pass, breaking up the pavement shadows.
  for(let i=0;i<78;i++){
   const a=tau*rng(),r=Math.sqrt(rng())*.375*n
   const x=n*.49+r*Math.cos(a),y=n*.51+r*Math.sin(a)
   const light=.54+.36*(1-y/n)+rng()*.23
   p.strokeStyle='#514940';p.lineWidth=1.6
   p.beginPath();p.moveTo(n*.48,n*.65);p.quadraticCurveTo(.44*n+x*.12,.64*n,x,y);p.stroke()
   for(let j=0;j<7;j++){
    const t=j*2.39+a,dx=Math.cos(t),dy=Math.sin(t),len=25+24*rng()
    p.lineWidth=1;p.strokeStyle='#727452'
    p.beginPath();p.moveTo(x,y);p.lineTo(x+dx*len,y+dy*len);p.stroke()
    for(let k=0;k<11;k++){
     const tip=k/11,side=k%2?-1:1,along=len*tip
     const u=x+dx*along-dy*side*6,v=y+dy*along+dx*side*6
     const b=light*(.53+rng()*.58+tip*.22)+(y-v)*.003
     const tilt=t+side*(.29+rng()*1.14),w=4.5+rng()*5.6,h=w*(.29+rng()*.33)
     p.fillStyle=`rgb(${235*b},${249*b},${214*b})`
     p.beginPath();p.ellipse(u,v,w,h,tilt,0,tau);p.fill()
     if(k%3===0){
      p.fillStyle=`rgb(${281*b},${296*b},${258*b})`
      p.beginPath();p.ellipse(u,v-1,w*.86,h*.52,tilt,0,tau);p.fill()
     }
    }
   }
  }
 })
}
function leaves(wind,sun,grass=false,low=false,spruce=false){
 const rng=rand(5521),pos=[],normals=[],uv=[],rgb=[],ix=[],spray=[]
 function card(x,y,z,w,h,angle,lean,shade){
  const first=pos.length/3,dx=Math.cos(angle),dz=Math.sin(angle)
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const a=(u-.5)*w,b=(v-.5)*h
   const px=x+dx*a-dz*b*lean,pz=z+dz*a+dx*b*lean
   pos.push(px,y+b,pz)
   // Every third card remains in outerCrown. Fold the others into their
   // branch centre before the batch changes. No alpha dithering on leaves.
   if(grass||first%12===0)spray.push(0,0,0)
   else spray.push(px-x,b,pz-z)
   const s=shade*(grass?.96:(v?.99:.67))
   rgb.push(s,s,s);uv.push(u,v)
   const n=new T.Vector3(px,(grass?.72:.24)+.23*v,pz).normalize()
   normals.push(n.x,n.y,n.z)
  }
  ix.push(first,first+1,first+2,first,first+2,first+3)
 }
 if(grass){
  for(let j=0;j<3;j++)card(0,.485,0,1,1,j*Math.PI/3,.17,1)
 }else if(spruce){
  // Overlapping whorls reach almost to the ground. Each bough tilts
  // out from the trunk, tapering from broad skirts to a narrow leader.
  for(let i=0;i<9;i++){
   const t=i/9,r=.195*(1-t)+.014,n=(low?6:8)-Math.floor(t*4)
   for(let j=0;j<n;j++){
    const a=tau*j/n+i*2.39,b=.56+t*.49+rng()*.33
    card(r*Math.cos(a),.22+.79*t+rng()*.037,r*Math.sin(a),r*2.34+.09,.225-.094*t,
     a+Math.PI*.5,r*8.6,b)
   }
  }
 }else{
  for(const [n,height,radius,size] of [[7,.48,.263,.5],[8,.663,.282,.543],[5,.813,.174,.412],[3,.888,.081,.311]]){
   for(let j=0;j<n;j++){
    const a=tau*j/n+height*4+rng()*.3
    const spread=radius*(.93+.21*Math.sin(a*3+height*13))
    const x=Math.cos(a)*spread,z=Math.sin(a)*spread,y=height+(rng()-.5)*.139
    const angle=a+Math.PI*.5+(rng()-.5)*.93
    const shade=.55+height*.69+rng()*.16
    card(x,y,z,size,size*(.804+Math.sin(7*a)*.12),angle,.24+rng()*.58,shade)
    if(!low||j%3===0)card(x,y,z,size*.88,size*.76,angle+Math.PI*.49,rng()-.5,shade*.95)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,data,n] of [['position',pos,3],['color',rgb,3],['normal',normals,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
 g.setIndex(ix)
 g.setAttribute('spray',new T.Float32BufferAttribute(spray,3))
 const mat=new T.MeshLambertMaterial({vertexColors:true,map:foliageMap(grass,spruce),alphaTest:grass?.32:.38,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.wind=wind
  shader.uniforms.sunDirection=sun
  shader.vertexShader='attribute vec3 spray; uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec2 anchor=instanceMatrix[3].xz;
   float rangeToTree=length(cameraPosition.xz-anchor);
   transformed-=spray*smoothstep(21.,37.,rangeToTree);
   float gust=wind*1.92+anchor.x*.76+sin(anchor.y*.78);
   float lift=position.y*position.y;
   transformed.xz+=lift*vec2(.0076,.0036)*(sin(gust)+.45*sin(2.31*gust+position.z*6.));
  `)
  // The normals point out of the crown, regardless of which face is visible.
  shader.fragmentShader='uniform vec3 sunDirection;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal*=faceDirection;`)
   .replace('#include <opaque_fragment>',`
    vec3 dir=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);
    float forward=pow(max(0.,dot(dir,sunDirection)),5.);
    // The thin perimeter transmits a little more sunlight than the core.
    float transmission=1.-smoothstep(.38,.93,diffuseColor.a);
    outgoingLight+=diffuseColor.rgb*vec3(.76,1.,.47)*transmission*(.032+.13*forward)*directionalLights[0].color;
    outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.34)*forward*directionalLights[0].color*.26;
    #include <opaque_fragment>`)
 }
 return {g,mat}
}
// A tile of vein ridges and small lichen patches, wrapped in branch space.
function barkMap(){
 return texture(256,(p,n)=>{
  const rng=rand(8962)
  p.fillStyle='#ccc7c1';p.fillRect(0,0,n,n)
  p.lineCap='round'
  for(let i=0;i<1150;i++){
   const x=rng()*n,y=rng()*n,h=3+rng()**2*84,w=1+3*rng(),k=rng()*6-3
   const ridge=()=>{p.beginPath();p.moveTo(x,y);p.lineTo(x+k,y+h*.34);p.lineTo(x+k*.31,y+h*.9);p.stroke()}
   p.save()
   for(let j=0;j<(y+h>n?2:1);j++){
    p.lineWidth=w;p.strokeStyle='rgba(56,48,41,.30)';ridge()
    p.translate(1,0);p.lineWidth=w*.47;p.strokeStyle='rgba(247,238,200,.39)';ridge()
    p.translate(-1,-n)
   }
   p.restore()
  }
  for(let i=0;i<2400;i++){
   p.fillStyle=i%3?'#3c372d69':'#b3c393ac'
   p.fillRect(rng()*n,rng()*n,1+rng()*3,1+rng()*2)
  }
 },true)
}
function branches(distant=false){
 const pos=[],rgb=[],uv=[],ix=[],rng=rand(92342)
 function branch(p,q,r,t,n){
  const a=new T.Vector3(...p),b=new T.Vector3(...q)
  const d=b.clone().sub(a).normalize(),u=d.clone().cross(new T.Vector3(1,0,0)).normalize(),v=d.clone().cross(u)
  const start=pos.length/3
  for(let i=0;i<=n;i++){
   const off=u.clone().multiplyScalar(Math.cos(tau*i/n)).addScaledVector(v,Math.sin(tau*i/n))
   for(const [c,w] of [[a,r],[b,t]]){
    const l=(.76+rng()*.43)*(c.y<.01?.66:1)
    const flute=1+.071*Math.sin(i*tau*5/n)+.042*Math.cos(i*tau*3/n)
    pos.push(...c.clone().addScaledVector(off,w*flute).toArray());rgb.push(l,l,l)
    uv.push(i/n*(r>.02?1:.4),c.y*8)
   }
   if(i===n)break
   const j=start+i*2,k=j+2
   ix.push(j,k,j+1,k,k+1,j+1)
  }
 }
 if(distant)branch([0,0,0],[.01,.26,0],.038,.023,8)
 else{
  branch([0,0,0],[.002,.035,0],.054,.035,12)
  branch([.002,.035,0],[.01,.26,0],.035,.023,12)
  for(let i=0;i<6;i++){
   const a=tau*i/6
   branch([0,.045,0],[.074*Math.cos(a),-.004,.074*Math.sin(a)],.016,.005,4)
  }
 }
 branch([.01,.26,0],[-.021,.76,.024],.024,.008,7)
 for(let i=0;!distant&&i<8;i++){
  const a=i*2.39,c=Math.cos(a),s=Math.sin(a),h=.235+i*.042
  const joint=[c*.193,h+.148,s*.193]
  branch([0,h,0],joint,.015,.011,4)
  branch(joint,[c*.25,h+.294,s*.25],.011,.005,4)
  branch(joint,[c*.29+s*.11,h+.21,s*.26-c*.11],.008,.002,3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 return geo
}
function shadeMap(){
 return texture(128,(p,n)=>{
  const grad=p.createRadialGradient(64,64,0,64,64,64)
  grad.addColorStop(0,'rgba(22,28,21,.78)');grad.addColorStop(.28,'rgba(35,42,38,.44)')
  grad.addColorStop(1,'rgba(55,56,38,0)')
  p.fillStyle=grad;p.fillRect(0,0,n,n)
 })
}
function crossingSign(){
 return texture(128,(p,n)=>{
  p.fillStyle='#fffcf6';p.fillRect(0,0,n,n)
  p.fillStyle='#17539d';p.fillRect(5,5,n-10,n-10)
  p.fillStyle='#f9f8ef';p.beginPath();p.moveTo(64,12);p.lineTo(120,109);p.lineTo(8,109);p.fill()
  p.fillStyle=p.strokeStyle='#20272a';p.lineWidth=7;p.lineCap='round'
  p.beginPath();p.arc(61,46,6,0,tau);p.fill()
  for(const path of [[[60,58],[67,78],[53,94]],[[66,78],[79,94]],[[45,73],[60,58],[82,73]]]){
   p.beginPath();for(const a of path)p.lineTo(...a);p.stroke()
  }
  for(let i=0;i<5;i++)p.fillRect(23+i*17,100,12,5)
 })
}

// One instanced draw for the lamp halos and warm pools on the pavement.
// The halo sits below the lamp hood so geometry can occlude it. Skip ground
// pools in the mirror render, which views the street from below.
function sodium(storm){
 const material=new T.ShaderMaterial({
  depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,
  uniforms:{dusk:storm?.dusk||{value:0},wet:storm?.wet||{value:0}},
  vertexShader:`
   uniform float wet,dusk;
   varying vec2 offset;
   varying float bulb,energy;
   void main(){
    vec3 centre=instanceMatrix[3].xyz;
    vec4 eye=viewMatrix*vec4(centre,1.);
    offset=position.xy*2.;
    bulb=step(3.,centre.y);
    energy=(dusk+.14*wet)*(1.-smoothstep(42.,136.,length(eye.xyz)));
    if(bulb>.5){
     eye.xy+=offset*vec2(2.15,1.56);
    }else{
     if(cameraPosition.y<0.)energy=0.;
     eye=viewMatrix*instanceMatrix*vec4(position.x,0.,position.y,1.);
    }
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   uniform float wet;
   varying vec2 offset;
   varying float bulb,energy;
   void main(){
    float r2=dot(offset,offset);
    float glow=pow(max(0.,1.-r2),3.);
    if(bulb>.5){
     glow*=.58/(1.+r2*53.)+2.7*exp(-780.*r2)+wet*.032;
    }else{
     glow*=.145+wet*.103;
    }
    gl_FragColor=vec4(vec3(1.,.601,.21)*glow*energy,1.);
    #include <colorspace_fragment>
   }`
 })
 material.forceSinglePass=true
 return material
}

// Fade only foreground fragments between the camera and its subject.
// Keep the original shadow and collision geometry.
export function softenForeground(mat,key,clearView){
  const setup=mat.onBeforeCompile
  mat.onBeforeCompile=function(shader,renderer){
   setup.call(this,shader,renderer)
   shader.uniforms.clearView=clearView
   shader.vertexShader='varying vec3 sight;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n sight=-mvPosition.xyz;')
   shader.fragmentShader='varying vec3 sight; uniform float clearView;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(sight.z<clearView){
     float radius=length(sight.xy)/max(1.0,sight.z);
     float mask=(1.-smoothstep(.26,.57,radius))*smoothstep(0.,1.,clearView-sight.z);
     if(mask>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
    }`)
  }
  mat.customProgramCacheKey=()=>key
 }

export function streets(scene,city,low,reflection,clearView,reduced=false,warm){
 const wind={value:0},sun=reflection.field.uniforms.districtSun
 const points=city.junctions,ground=terrain(scene,city,low,points,reflection,wind),random=rand(123)
 const group=new T.Group();scene.add(group)
 const parts=[],batches=[]
 const box=new T.BoxGeometry()
 function batch(geom,count,cast=true,material=new T.MeshLambertMaterial()){
  const m=new T.InstancedMesh(geom,material,count)
  m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const i=batches.length
  batches.push(m);group.add(m);return i
 }
 const leaf=leaves(wind,sun,false,low),tuft=leaves(wind,sun,true),spruce=leaves(wind,sun,false,low,true)
 const worn=texture(128,(p,n)=>{
  const rng=rand(134)
  p.fillStyle='#dfddcf';p.fillRect(0,0,n,n)
  p.globalCompositeOperation='destination-out'
  for(let i=0;i<1200;i++)p.fillRect(n*rng(),n*rng(),rng()*5,rng()*1.8)
  for(let i=0;i<16;i++)p.fillRect(n*rng(),n*rng(),rng()*32,1+rng()*5)
 })
 const lines=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),650,false,new T.MeshLambertMaterial({map:worn,alphaTest:.5}))
 const shapes=batch(box,low?3680:5160),paint=batch(box,low?2340:3380,false)
 const canopy=batch(leaf.g,low?300:545,true,leaf.mat)
 const conifer=batch(spruce.g,low?72:120,true,spruce.mat)
 // The outer canopy uses a subset of the same leaf cards. Keep every
 // crown layer, but skip overlapping sheets outside the shadow camera.
 function outerCrown({g,mat}){
  const indices=[]
  for(let i=0;i<g.index.count;i+=18)indices.push(...g.index.array.subarray(i,i+6))
  const mesh=new T.BufferGeometry().setIndex(indices)
  for(const [key,attr] of Object.entries(g.attributes))mesh.setAttribute(key,attr)
  return batch(mesh,low?300:545,false,mat)
 }
 const farCanopy=outerCrown(leaf),farConifer=outerCrown(spruce)
 const grass=batch(tuft.g,low?240:530,false,tuft.mat)
 const trunk=batch(branches(),low?300:545,true,new T.MeshLambertMaterial({vertexColors:true,map:barkMap()}))
 // The canopy hides the fine twigs from across the street. Keep the two
 // main trunk segments in the same position, without a second shadow pass.
 const distantTrunk=batch(branches(true),low?300:545,false,batches[trunk].material)
 for(const i of [canopy,conifer,trunk])softenForeground(batches[i].material,i===trunk?'trunk-view':'foliage-view',clearView)
 const shade=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),low?480:920,false,new T.MeshBasicMaterial({map:shadeMap(),transparent:true,depthWrite:false}))
 const poles=batch(new T.CylinderGeometry(.41,.5,1,8),low?620:990)
 const sign=batch(new T.PlaneGeometry(),180,false,new T.MeshLambertMaterial({map:crossingSign()}))
 const lens=batch(new T.CircleGeometry(.5,14),470,false,new T.MeshBasicMaterial())
 // The two symbols share a pair of small textures across the whole city.
 // Their silhouettes are readable without relying on colour.
 const people=[false,true].map(move=>{
  const map=texture(64,c=>{
   c.fillStyle=c.strokeStyle='#fff';c.lineCap=c.lineJoin='round'
   c.beginPath();c.arc(move?38:32,10,7,0,tau);c.fill()
   const stroke=(w,...v)=>{
    c.beginPath();c.lineWidth=w
    for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1])
    c.stroke()
   }
   if(move){
    stroke(7,12,34,21,24,34,20,43,32,54,33)
    stroke(12,34,22,28,37)
    stroke(8,10,55,22,49,28,37,43,45,47,59)
   }else{
    stroke(7,19,39,19,23,32,21,45,23,45,39)
    stroke(14,32,22,32,36)
    stroke(8,25,58,27,37,37,37,39,58)
   }
  })
  return batch(new T.PlaneGeometry(),96,false,new T.MeshBasicMaterial({map,alphaTest:.35}))
 })
 // The instanced colour attribute changes the shader variant, even before
 // the first junction enters view.
 if(warm)for(const id of [sign,people[0]]){
  batches[id].setColorAt(0,new T.Color(0xffffff))
  warm.push(batches[id])
 }
 const lamps=batch(new T.PlaneGeometry(1,1),low?174:300,false,sodium(reflection?.storm))
 function object(x,z,r=160){
  const part={x,z,r,instances:[]};parts.push(part)
  const add=(g,color,dx,y,dz,w,h,d,yaw=0,roll=0)=>{
   const m=new T.Matrix4().compose(new T.Vector3(x+dx,y,z+dz),new T.Quaternion().setFromEuler(new T.Euler(0,yaw,roll)),new T.Vector3(w,h,d))
   part.instances.push([g,m,new T.Color(color)])
  }
  add.part=part
  return add
 }
 const foliage=['#9caa72','#809a72','#82a067','#a9b568','#a5ae69','#789572','#baa060','#86a565']
 // Clear sightlines through the last few metres of each shop approach.
 const {nearShop}=city
 const planted=new Set()
 // Keep the actual accepted positions. This includes the boulevard trees
 // and excludes candidates that did not clear a door, lane or building.
 city.crowns=[]
 const park=city.data.park
 function tree(x,z,courtyard=false){
  if(park&&z>100&&park.contains(x,z)){
   const lane=park.lane(x,z)
   if(lane.d<lane.w*.5+1.25||park.wet(x,z))return
  }
  const cell=Math.round(x/4)+','+Math.round(z/4)
  if(planted.has(cell)||dist({x,z},start)<9||nearShop(x,z,4.4))return
  planted.add(cell)
  const p=city.street(x,z)
  if(p.d<p.w/2+.92||city.blocks(x,z,1.3)||city.track.closest(x,z).d<3.2)return
  const species=rand(Math.imul(Math.round(x*10),14741)^Math.imul(Math.round(z*10),42383))
  const fir=courtyard?species()<.31:p.d>p.w*.5+5&&species()<.11
  const tall=random()<(courtyard?.4:.19)
  const height=(tall?courtyard?12:9:5.7)+random()*5,wide=height*(tall?.29+random()*.095:.56+random()*.224)
  const add=object(x,z,low?114:160),c=foliage[Math.floor(random()*foliage.length)],yaw=random()*tau
  const span=fir?Math.min(6,height*.525):wide
  city.crowns.push(x,z,span)
  city.addBarrier(x,z,x,z,Math.min(.4,span*.05),'tree')
  if(fir){
   add(poles,0x5c4a3d,0,height*.435,0,span*.082,height*.87,span*.082,yaw)
   add(conifer,species()<.5?0x477355:0x537572,0,0,0,span,height,span,yaw)
  }else{
   const taper=.84+species()*.32
   add(trunk,0x8e8070,0,0,0,wide,height,wide*taper,yaw)
   add(canopy,c,0,0,0,wide,height,wide*taper,yaw)
  }
  add(shade,0xcccccc,0,.027,0,span*.99,.01,span*.98)
  const close=object(x,z,low?40:65)
  // Where paving reaches an existing tree, expose the root bed. Never
  // add a new obstacle or move the surveyed tree to fit the surround.
  const gap=p.d-p.w/2
  const pit=gap>1.18&&(gap<2.6&&p.w>6||gap<4.7&&city.data.entrances?.some(([u,v])=>Math.hypot(u-x,v-z)<10))
  if(pit){
   close(paint,0x554634,0,.005,0,1.31,.016,1.31,p.yaw)
   for(let j=0;j<4;j++){
    const angle=p.yaw+j*Math.PI/2,at=walk({x:0,z:0},angle,.61)
    close(details.curb,j%2?0xa8a598:0x989589,at.x,.018,at.z,1.28,.074,.115,angle)
   }
  }
  for(let i=0;i<4;i++){
   const a=random()*tau,d=(.4+random()*.57)*(pit?.52:1)
   close(grass,pit?0x87904a:0x8caa4a,d*Math.cos(a),0,d*Math.sin(a),pit?.52:1.2,(.23+random()*.32)*(pit?.52:1),pit?.55:1.25,random()*tau)
  }
  if(p.d>p.w/2+3.1&&random()<.58){
   const size=.68+random()*1.23
   close(canopy,0x7d9940,1,-.38,1.1,size,1,size,random()*tau)
   close(shade,0xaaaaaa,1,.019,1.1,size*1.6,.01,size*1.6)
  }
 }

 for(const {door:[x,z],outside:[nx,nz],width} of city.data.fronts||[]){
  reflection?.field?.fixtures.push({x:x+nx*.65,z:z+nz*.65,radius:Math.min(7,width*.42+2.7),power:.76})
 }
 const lampSites=new Map()
 function lamp(p,yaw,side){
  if(city.blocks(p.x,p.z,.18)||nearShop(p.x,p.z,2))return
  const i=Math.floor(p.x/10),j=Math.floor(p.z/10),key=i*10000+j
  for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
   if(lampSites.get(x*10000+z)?.some(t=>dist(t,p)<10))return
  }
  if(!lampSites.has(key))lampSites.set(key,[])
  lampSites.get(key).push(p)
  const add=object(p.x,p.z,147),dx=side*Math.cos(yaw),dz=-side*Math.sin(yaw)
  add.part.barrier=city.addBarrier(p.x,p.z,p.x,p.z,.14,'metal','lamp')
  add(poles,0x69717a,0,3.8,0,.159,7.6,.159)
  add(poles,0x394751,0,.57,0,.282,1.14,.282)
  add(poles,0x889396,0,1.18,0,.248,.17,.248)
  add(poles,0xe9e3ce,0,1.62,0,.185,.25,.185)
  add(shapes,0x828d97,.87*dx,7.673,.87*dz,1.915,.108,.107,yaw,.318*side)
  add(shapes,0x7d8b91,.57*dx,7.127,.57*dz,1.555,.072,.077,yaw,.752*side)
  add(shapes,0x606a71,2.1*dx,7.973,2.1*dz,.994,.12,.397,yaw)
  add(shapes,0x394653,2.1*dx,7.917,2.1*dz,1.08,.098,.478,yaw)
  add(shapes,0xfff0ce,2.1*dx,7.829,2.1*dz,.988,.084,.349,yaw)
  reflection?.field?.fixtures.push({x:p.x+2.1*dx,z:p.z+2.1*dz,radius:12.8,power:1,barrier:add.part.barrier})
  add(lamps,0xffffff,2.1*dx,7.745,2.1*dz,1,1,1)
  if(!low)add(lamps,0xffffff,2.1*dx,.044,2.1*dz,9.3,1,13.2,yaw)
  add(shade,0x9ca6ad,0,.024,0,1.19,.01,1.16)
 }
 for(const [x,z] of city.data.lamps||[]){
  const p=city.street(x,z)
  if(Number.isFinite(p.d))lamp({x,z},p.yaw,Math.sign((p.x-x)*Math.cos(p.yaw)-(p.z-z)*Math.sin(p.yaw))||1)
 }
 function bench(p,yaw,side){
  if(nearShop(p.x,p.z,3)||!city.clearKerb(p.x,p.z,1.08))return
  const a=walk(p,yaw,-.87),b=walk(p,yaw,.87)
  const add=object(p.x,p.z,82)
  const barrier=add.part.barrier=city.addBarrier(a.x,a.z,b.x,b.z,.26,'metal','bench')
  ;(city.seats??=[]).push({...p,yaw:yaw+side*Math.PI/2,barrier})
  const dx=side*Math.cos(yaw),dz=-side*Math.sin(yaw)
  for(const s of [-1,1]){
   const at=walk({x:0,z:0},yaw,s*.794)
   add(shapes,0x36434a,at.x,.235,at.z,.419,.47,.104,yaw)
   add(shapes,0x36434a,at.x-dx*.234,.613,at.z-dz*.234,.061,.72,.078,yaw)
  }
  for(const s of [-1,0,1]){
   add(shapes,0xb47744,s*.187*dx,.48,s*.187*dz,.178,.065,1.998,yaw)
   add(shapes,0xa7643a,-dx*.266,.815+s*.143,-dz*.266,.056,.127,1.998,yaw)
  }
  add(shade,0xcacaca,0,.035,0,1.67,.01,2.4,yaw)
  const bin=walk(p,yaw,1.62)
  if(!city.clearKerb(bin.x,bin.z,.25)||city.obstacle(bin.x,bin.z,.26)||city.blocks(bin.x,bin.z,.26)||nearShop(bin.x,bin.z,1))return
  const litter=object(bin.x,bin.z,82)
  city.addBarrier(bin.x,bin.z,bin.x,bin.z,.22,'metal')
  litter(poles,0x3a6060,0,.37,0,.451,.695,.451)
  litter(poles,0x283632,0,.706,0,.439,.061,.439)
  litter(poles,0x8e9da0,0,.781,0,.477,.094,.477)
 }
 const containers=batch(municipalContainer(),198,true,new T.MeshLambertMaterial({vertexColors:true}))
 streetLife(city,object,{shapes,poles,shade,paint,containers})
 const details=pavementDetails(city,batch,texture,object)
 const crossings=crossingEdges(city)
 const tramSignals=[]
 for(const p of points){
  const {w,yaw,signal}=p
  if(w<4.2)continue
  const marked=p.markings==='zebra'||p.markings==='dashes'
  if(!marked&&!signal)continue
  if(marked){
   const add=object(p.x,p.z,108)
   crossingPaint(p,(k,offset,width,length)=>{
    const u=walk({x:0,z:0},yaw,offset,k)
    add(lines,0xf4f2ef,u.x,.021,u.z,width,1,length,yaw)
   })
   if(p.cross&&w>=6)for(const side of [-1,1]){
    const end=walk(p,yaw,0,side*(w/2+.63)),r=city.street(end.x,end.z)
    if(r.d<r.w/2+.29||city.blocks(end.x,end.z,.7)||city.track.closest(end.x,end.z).d<2||!crossings.tactile(end))continue
    add(details.dots,0xf8ebd3,end.x-p.x,.016,end.z-p.z,1.98,1,.66,yaw+Math.PI/2)
   }
  }
  for(const d of p.one&&!(p.cross&&signal)?[1]:[-1,1]){
   const a=yaw+(d===1?Math.PI:0)
   const site=walk(p,yaw,-d*(p.cross?2.3:.38),d*(w/2+.62))
   if(city.blocks(site.x,site.z,.18))continue
   city.addBarrier(site.x,site.z,site.x,site.z,.12,'metal')
   const add=object(site.x,site.z,130),dx=Math.sin(a),dz=Math.cos(a)
   const walkOnly=p.one&&d===-1
   const h=walkOnly?3.04:signal?4.13:3.18
   add(poles,0x505c62,0,h/2,0,.129,h,.129)
   add(poles,0x2d3e48,0,.266,0,.24,.53,.24)
   if(p.cross&&signal){
    const facing=yaw+d*Math.PI/2,sx=Math.sin(facing),sz=Math.cos(facing)
    // Turn the two walk heads towards each other across the pavement.
    // A one-way street still needs a head on the far side.
    add(shapes,0x3e4548,.265*sx,2.81,.265*sz,.081,.078,.55,facing)
    add(shapes,0x243139,.618*sx,2.52,.618*sz,.42,.84,.21,facing)
    for(const k of [0,1]){
     const y=2.715-k*.386
     add(shapes,0x10191c,.738*sx,y,.738*sz,.362,.358,.055,facing)
     add(people[k],0x293137,.771*sx,y,.771*sz,.266,.304,1,facing)
     add.part.instances.at(-1).push(p.phase,k)
    }
    if(walkOnly)continue
   }
   if(marked)add(sign,0xffffff,.136*dx,signal?2.47:2.79,.136*dz,.751,.751,1,a)
   if(signal){
    add(shapes,0x161b22,.114*dx,3.584,.114*dz,.454,1.298,.274,a)
    add(shapes,0xcdbca0,.084*dx,3.584,.084*dz,.495,1.355,.138,a)
    // White contrast edge, black housing, a yellow push button, and a
    // repeater across the outer lane on the wider boulevards.
    const phase=p.phase
    const front=(type,color,u,y,v,width,h,depth)=>{
     const q=walk({x:0,z:0},a,v,u)
     add(type,color,q.x,y,q.z,width,h,depth,a)
    }
    front(shapes,0xe3e3d6,0,3.586,-.049,.541,1.416,.043)
    if(marked){
     front(shapes,0xe2a215,0,1.126,.087,.157,.267,.092)
     front(shapes,0x243b4b,0,1.139,.143,.08,.096,.019)
     for(const y of [.68,.93,1.38])front(poles,0xf5ebbd,0,y,0,.148,.118,.148)
    }
    if(w>=7.5){
     const reach=Math.min(w*.44,4.81)
     front(poles,0x616969,0,4.974,0,.174,1.93,.174)
     front(shapes,0x515e61,reach*.5,5.94,0,reach+.18,.135,.108)
     front(shapes,0xe1e0cf,reach,5.55,.09,.636,1.54,.168)
     front(shapes,0x1e2224,reach,5.55,.203,.568,1.459,.161)
     for(let i=0;i<3;i++){
      const y=5.986-i*.433
      front(shapes,0x15181b,reach,y+.189,.398,.401,.047,.318)
      front(lens,0x161b1f,reach,y,.293,.334,.334,1)
      parts.at(-1).instances.at(-1).push(phase,i)
     }
    }
    for(let i=0;i<3;i++){
     const y=3.967-i*.38
     add(shapes,0x172028,.349*dx,y+.153,.349*dz,.35,.052,.319,a)
     add(lens,0x212b2b,.265*dx,y,.265*dz,.283,.283,1,a)
     // Store signal identity on the queued lens, updated as one instanced draw.
     parts.at(-1).instances.at(-1).push(phase,i)
    }
   }
  }
  if(p.signal){
   const t=city.track.closest(p.x,p.z)
   if(t.d<12&&!tramSignals.some(q=>dist(q,t)<17)){
    tramSignals.push(t)
    const s=walk(t,t.yaw,-3.6,-1.92),add=object(s.x,s.z,140)
    add(poles,0x596068,0,1.93,0,.14,3.86,.14)
    add(shapes,0x18202b,0,3.85,0,.597,.61,.284,t.yaw)
    for(const dir of [-1,1]){
     for(const [k,h] of [[-.169,3.983],[0,3.983],[.169,3.983],[0,3.72]]){
      const o=walk({x:0,z:0},t.yaw,.151*dir,k)
      add(lens,k===0?0xfff7ce:0x343b3c,o.x,h,o.z,.109,.109,1,t.yaw+(dir===1?0:Math.PI))
     }
    }
   }
  }
 }
 for(const road of city.data.roads){
  const [w,one,, ...xy]=road
  if(w<6)continue
  const layout=city.data.metroLanes?.get(road)
  let travel=0
  const lanes=carriageway(city.data,road)
  for(let i=2;i<xy.length;i+=2){
   const p={x:xy[i-2],z:xy[i-1]},len=Math.hypot(xy[i]-p.x,xy[i+1]-p.z),yaw=Math.atan2(xy[i]-p.x,xy[i+1]-p.z)
   const section=layout?.sections.get(i)
   const edge=side=>section?.[side]?.edge??w/2
   // Preserve the dash phase across segments, matching the distant map.
   for(let j=-(travel%7.8);j<len;j+=7.8){
    const a=Math.max(0,j),b=Math.min(len,j+3.2)
    if(b-a<.08)continue
    const m=walk(p,yaw,(a+b)*.5),add=object(m.x,m.z,96)
    for(let k=1;k<lanes.paint;k++){
     if(k===lanes.split&&w>=12)continue
     const q=walk({x:0,z:0},yaw,0,lanes.boundary(k))
     add(lines,0xeae8df,q.x,.012,q.z,k===lanes.split?.17:.135,1,b-a,yaw)
    }
   }
   travel+=len
   if(len<5||lanes.info?.expressway)continue
   // Leave the curb open across junctions and pedestrian crossings.
   const count=Math.ceil(len/5.5),step=len/count
   for(const side of [-1,1])for(let j=0;j<count;j++){
    const curb=walk(p,yaw,(j+.5)*step,side*(edge(side)+.083)),r=city.street(curb.x,curb.z)
    if(r.d<r.w/2||crossings.near(curb).some(t=>dist(t,curb)<w/2+.88))continue
    const add=object(curb.x,curb.z,86)
    const edging=rand(78+i+Math.floor(curb.x*13+curb.z))
    const slabs=Math.ceil(step/1.26),width=step/slabs
    // Keep distress independent of junction, tree and parked-car placement.
    const wear=rand(Math.floor(curb.x*59+curb.z*213))
    for(let k=0;k<slabs;k++){
     const a=walk({x:0,z:0},yaw,(k+.5)*width-step/2,(edging()-.5)*.045)
     const color=[0x96948b,0xb3aea1,0xaca99d,0x989a95][Math.floor(edging()*4)]
     const level=crossings.height({x:curb.x+a.x,z:curb.z+a.z})
     const h=-.058+(.086+edging()*.021)*level
     if(wear()<.16&&level===1){
      const b=walk(a,yaw,-width*.175),c=walk(a,yaw,width*.33,(wear()-.5)*.11)
      add(details.curb,color,b.x,h-.025,b.z,.236,.144,width*.63,yaw-.025)
      add(details.curb,0x7f7a6a,c.x,h-.041,c.z,.197,.125,width*.29,yaw+.17)
     }else add(details.curb,color,a.x,h,a.z,.236,.149,width-.024,yaw)
    }
    if(wear()<.65){
     const debris=object(curb.x,curb.z,36)
     const along=(wear()-.5)*step*.74
     for(let k=0;k<7;k++){
      const q=walk({x:0,z:0},yaw,along+wear()-.5,side*(wear()<.4?-.24-wear()*.3:.27+wear()*.4))
      const size=.032+wear()*.077
      debris(paint,[0x57524a,0x907c55,0xa99451,0x746950,0xb8ab94][Math.floor(wear()*5)],q.x,.018,q.z,size,.017+wear()*.02,size*.68,yaw+wear()*3,wear()*.25)
     }
    }
    if(edging()<.41){
     const q=walk({x:0,z:0},yaw,0,.187*side)
     add(grass,0x90904e,q.x,.012,q.z,.35,.175,.58,yaw)
    }
    if(w>6&&wear()<.26){
     const at=walk(curb,yaw,step*.29,side*(1.9+wear()*.32))
     if(city.street(at.x,at.z).d<w/2+2.55)details.lid(at,yaw,wear()<.47)
    }
    if(w>6&&wear()<.53){
     const bank=walk(curb,yaw,0,side*2.88)
     if(city.street(bank.x,bank.z).d>w/2+2.53&&!city.nearShop(bank.x,bank.z,4)&&
       !city.data.entrances?.some(([u,v])=>Math.hypot(u-bank.x,v-bank.z)<13)){
      const tuft=object(bank.x,bank.z,32)
      for(let k=0;k<3;k++){
       const o=walk({x:0,z:0},yaw,(wear()-.5)*step*.86,side*wear()*.25)
       tuft(grass,k?0x888949:0x687632,o.x,0,o.z,.55+wear()*.64,.12+wear()*.2,.75,yaw+wear())
      }
     }
    }
    if(w>=7.5&&j%3===1&&edging()<.66){
     const q=walk({x:0,z:0},yaw,0,.462*side)
     const lean=wear()<.24?(wear()-.5)*.49:0
     const x=curb.x+q.x,z=curb.z+q.z
     Object.assign(city.addBarrier(x,z,x,z,.056,'metal','post'),{lean,yaw})
    }
    const gutter=walk({x:0,z:0},yaw,0,-.196*side)
    add(paint,0x46494a,gutter.x,.009,gutter.z,.174,.017,step-.038,yaw)
    if(random()<.18){
     const drain=walk({x:0,z:0},yaw,0,-.34*side)
     add(paint,0x353838,drain.x,.021,drain.z,.382,.018,.67,yaw)
     for(let k=-2;k<=2;k++){
      const slit=walk(drain,yaw,k*.108)
      add(paint,0x737576,slit.x,.032,slit.z,.36,.011,.036,yaw)
     }
    }
   }
   if(len<18)continue
   for(let j=9;j<len-4;j+=30){
    const side=one?1:random()<.5?-1:1
    const l=walk(p,yaw,j,side*(edge(side)+.44))
    if(city.street(l.x,l.z).d>w/2&&dist(l,start)>8)lamp(l,yaw,side)
    const b=walk(p,yaw,j+5,side*(edge(side)+2.42))
    if(w>6.5&&random()<.32&&city.street(b.x,b.z).d>w/2+2&&!city.blocks(b.x,b.z,1.3)&&city.track.closest(b.x,b.z).d>4.5)bench(b,yaw,side)
   }
   for(let j=7;j<len-3;j+=12+random()*5){
    for(const side of one?[1]:[-1,1]){
     const t=walk(p,yaw,j,side*(edge(side)+3.1+random()*1.7))
     tree(t.x,t.z)
    }
   }
  }
 }
 for(const [x,z] of city.data.trees)tree(x,z)
 for(const [x,z] of city.data.courtyards||[])tree(x,z,true)
 for(const [x,z] of city.data.school?.trees||[])tree(x,z,true)
 for(const [x,z] of city.data.pasteur?.trees||[])tree(x,z,true)
 if(park){
  // Keep the entire woodland as points. Reuse the neighbourhood's existing
  // instance buffers and build transforms only within the visible cells.
  let seed=910000
  for(const [x,z] of park.trees){
   const key=Math.round(x/4)+','+Math.round(z/4)
   if(planted.has(key))continue
   planted.add(key)
   parts.push({x,z,r:low?146:184,seed:seed++,grove:true})
   city.crowns.push(x,z,7)
   city.addBarrier(x,z,x,z,.29,'tree')
  }
  for(const [x,z] of park.benches){
   const lane=park.lane(x,z)
   if(!Number.isFinite(lane.d)||lane.d<1.17||city.obstacle(x,z,.6))continue
   const side=Math.sign((x-lane.x)*-Math.cos(lane.yaw)+(z-lane.z)*Math.sin(lane.yaw))||1
   bench({x,z},lane.yaw,side)
  }
  for(const [x,z] of park.lamps){
   if(park.lane(x,z).d<.95||city.obstacle(x,z,.25))continue
   const add=object(x,z,96)
   add.part.barrier=city.addBarrier(x,z,x,z,.1,'metal','lamp')
   add.part.barrier.height=4.3
   add(poles,0x293d3b,0,1.97,0,.117,3.94,.117)
   add(poles,0x344845,0,.31,0,.239,.62,.239)
   add(poles,0x384343,0,3.87,0,.55,.13,.55)
   add(poles,0xfff3cd,0,4.08,0,.41,.35,.41)
   add(poles,0x344845,0,4.3,0,.55,.11,.55)
   reflection?.field?.fixtures.push({x,z,radius:7.6,power:.78,barrier:add.part.barrier})
   add(lamps,0xffffff,0,4.04,0,.96,.96,.96)
  }
 }
 let nextPole=0
 for(const seg of city.track.segments){
  const {a,b,yaw,len}=seg
  const at={x:a,z:b}
  for(let j=0;j<len;j+=25){
   const step=Math.min(25,len-j),p=walk(at,yaw,j+step/2),add=object(p.x,p.z,166)
   add(shapes,0x343b45,0,5.342,0,.034,.034,step+.1,yaw)
   add(shapes,0x52545a,0,5.811,0,.025,.025,step+.1,yaw)
   add(poles,0x49484a,0,5.576,0,.022,.47,.022)
   // Keep the decorative overhead line masts clear of the shelter and stop sign.
   if(seg.at+j>=nextPole&&!city.stops.some(t=>!t.opposite&&seg.at+j>=t.s-4&&seg.at+j<=t.s+8)){
    nextPole=seg.at+j+17
    const q=walk({x:0,z:0},yaw,-step/2,-2.14),dx=-Math.cos(yaw),dz=Math.sin(yaw)
    city.addBarrier(p.x+q.x,p.z+q.z,p.x+q.x,p.z+q.z,.15,'metal')
    add(poles,0x5c6468,q.x,3.16,q.z,.185,6.32,.185)
    add(poles,0x41494b,q.x,.625,q.z,.304,1.25,.304)
    add(shapes,0x495969,q.x+1.26*dx,5.83,q.z+1.26*dz,2.78,.108,.087,yaw)
    add(shapes,0x3a4449,q.x+1.03*dx,6.034,q.z+1.03*dz,2.11,.062,.062,yaw,.204)
    add(shapes,0x464347,q.x+2.14*dx,5.588,q.z+2.14*dz,.074,.491,.074,yaw)
   }
   for(const dir of [-1,1]){
    const rail=walk({x:0,z:0},yaw,0,dir*.653)
    add(paint,0x474b4d,rail.x,.016,rail.z,.117,.052,step+.031,yaw)
    add(paint,0xb0aca3,rail.x,.047,rail.z,.066,.028,step+.031,yaw)
   }
  }
 }
 for(const t of city.stops){
  // The return direction has a separate stop post at its own position.
  if(t.opposite)continue
  const p=t.platform,add=object(p.x,p.z,186)
  const rear=walk(p,t.yaw,-3,-.95),end=walk(p,t.yaw,3,-.95)
  city.addBarrier(rear.x,rear.z,end.x,end.z,.1,'metal')
  const left=walk(p,t.yaw,-2.2),right=walk(p,t.yaw,2.2)
  city.addBarrier(left.x,left.z,right.x,right.z,.26,'metal')
  add(shapes,0xcac6b5,0,.08,0,2.55,.16,17,t.yaw)
  add(shapes,0x137581,0,2.82,0,2.45,.24,7,t.yaw)
  add(shapes,0x47535d,0,2.669,0,2.49,.088,7.05,t.yaw)
  const strip=walk({x:0,z:0},t.yaw,0,1.057)
  add(paint,0xf5c345,strip.x,.169,strip.z,.175,.023,16.9,t.yaw)
  for(const k of [-3,0,3]){
   const u=walk({x:0,z:0},t.yaw,k,-.95)
   add(shapes,0x303f51,u.x,1.42,u.z,.11,2.8,.11)
   add(shapes,0x738b94,u.x,.454,u.z,.139,.587,.139)
  }
  for(const k of [-2,0,2]){
   const u=walk({x:0,z:0},t.yaw,k)
   add(shapes,0x4c5560,u.x,.419,u.z,.47,.514,.116,t.yaw)
  }
  add(shapes,0xb47438,0,.67,0,.56,.14,4.8,t.yaw)
  const u=walk({x:0,z:0},t.yaw,5)
  add(poles,0x45535d,u.x,1.48,u.z,.096,2.96,.096)
 }
 // Share the street grid and its update cadence with the garden layer.
 const plant=gardens(batch,low,batches,tuft,(mat,key)=>softenForeground(mat,key,clearView))
 gardenSites(city.data.gardens||[],low,parts)
 if(city.data.greenery){
  gardenSites(city.data.greenery.beds,low,parts)
  // Existing barriers and modeled doors take priority over illustrative trees.
  for(const [x,z] of city.data.greenery.trees){
   if(!city.obstacle(x,z,1.3))tree(x,z,true)
  }
 }
 if(city.data.school)gardenSites(city.data.school.beds,low,parts)
 // Bucket by location. Moving ten metres only refreshes nearby instances.
 const cells=new Map(),lights=[]
 const woods=park&&forest(park,low,batch,batches,texture,{canopy,trunk,distantTrunk,conifer,shade,grass},plant)
 for(const part of parts){
  const key=Math.floor(part.x/84)*10000+Math.floor(part.z/84)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(part)
 }
 let last={x:Infinity,z:Infinity},phase=-1,revision=-1,lastWalk,lastView,lastLean
 const bright=[0xff3820,0xffb521,0x56f78b].map(c=>new T.Color(c).multiplyScalar(3.55)),dark=new T.Color(0x282926)
 function updateSignal(seconds){
  const time=Math.floor(seconds)%24
  if(phase===time)return
  phase=time
  for(const [mesh,i,d,k] of lights){
   const cars=mesh===batches[lens]
   const active=cars?signalAt(time,d):Number(walkLight(time,d))
   mesh.setColorAt(i,active===k?bright[cars?k:2*k]:dark)
  }
  for(const id of [lens,...people])if(batches[id].count)batches[id].instanceColor.needsUpdate=true
 }
 return (x,z,time=0,snap=false,path,view,lean=false,tier=0,speed=0,vehicle)=>{
  wind.value=reduced?0:time
  ground(x,z,snap,path,tier,time,vehicle)
  // Keep the full circle of nearby shadow casters. Further away the main
  // camera and its wet-road reflection share a padded visibility wedge.
  const reuse=lastView===view||view&&lastView&&Math.cos(view.heading-lastView.heading)>.987&&Math.abs(view.angle-lastView.angle)<.056
  // Refresh detail in shorter strides when driving. A single long
  // stride otherwise skips most of the closest curb and tree meshes.
  const stride=speed>8?(lean?3.9:2.8):vehicle?4.6:6
  if(!snap&&reuse&&lean===lastLean&&lastWalk===path&&revision===city.damage.revision&&dist(last,{x,z})<stride){updateSignal(time);return}
  lastWalk=path;lastView=view;lastLean=lean
  const atHome=path&&Math.hypot(path.x-x,path.z-z)<130
  revision=city.damage.revision
  last={x,z};phase=-1;lights.length=0
  for(const mesh of batches)mesh.count=0
  for(let a=Math.floor((x-190)/84);a<=Math.floor((x+190)/84);a++)
   for(let b=Math.floor((z-190)/84);b<=Math.floor((z+190)/84);b++){
    const bucket=cells.get(a*10000+b)
    if(!bucket)continue
    for(const part of bucket){
     const distance2=(x-part.x)**2+(z-part.z)**2
     if(distance2>part.r**2||part.barrier?.broken)continue
     if(distance2>42*42){
      if(view&&!view.includes(part.x,part.z,18+Math.sqrt(distance2)*.24))continue
      if(lean&&!part.grove&&!part.barrier&&distance2>Math.max(58,part.r*.78)**2)continue
     }
     if(part.bed){
      const near=distance2<(low?35:53)**2
      if(atHome)plantBesideWalk(part,near,path,plant)
      else plant(part,near)
      continue
     }
     if(part.grove){woods.draw(part.x,part.z,part.seed,distance2);continue}
     for(const [id,m,c,d,k] of part.instances){
      // Ground tufts and small decorative shrubs next to trees are independent
      // of the garden strips. Keep the actual trees and their collisions.
      if(atHome&&(id===grass||id===canopy&&m.elements[13]<0)){
       const dx=m.elements[12]-path.x,dz=m.elements[14]-path.z
       const depth=dx*path.nx+dz*path.nz
       if(depth>=-1&&depth<=path.clear+1&&Math.abs(dx*path.nz-dz*path.nx)<path.half+1)continue
      }
      if(id===details.curb&&distance2>16*16&&view&&!view.includes(m.elements[12],m.elements[14],8+.22*Math.sqrt(distance2)))continue
      let level=id
      if(id===details.curb&&distance2>(low?13:19)**2)level=details.farCurb
      if(id===trunk&&distance2>(low?21:34)**2)level=distantTrunk
      if(distance2>48*48){
       if(id===canopy)level=farCanopy
       if(id===conifer)level=farConifer
      }
      const mesh=batches[level]
      if(mesh.count>=mesh.instanceMatrix.count)continue
      if(d!==undefined)lights.push([mesh,mesh.count,d,k])
      mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,c)
     }
    }
   }
  woods?.fill(x,z)
  updateSignal(time)
  for(const mesh of batches){
   mesh.visible=mesh.count>0
   if(!mesh.visible)continue
   for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
    if(!attribute)continue
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0,mesh.count*attribute.itemSize)
    attribute.needsUpdate=true
   }
  }
 }
}
