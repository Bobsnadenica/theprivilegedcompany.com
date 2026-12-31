import {project,grid} from './world.js'

// Planar coordinates of the walkable strips in local metres. The painter
// uses the same plan for the visible colours and the close-up shader.
// A direction comes from each actual line segment, never from the camera.
export const surface={slab:1,asphalt:2,block:3,guide:4,concrete:5,earth:6}
const tint=['','#aca799','#827d71','#b3afa2','#b3afa2','#a49f91','#a38860']
function material(name,otherwise){
 switch(name){
  case 'asphalt':case 'metal':return surface.asphalt
  case 'paving_stones':case 'sett':return surface.block
  case 'concrete':return surface.concrete
  case 'concrete:plates':return surface.slab
  case 'grass':case 'grass_paver':case 'dirt':case 'ground':case 'unpaved':case 'mud':case 'compacted':
  case 'gravel':case 'fine_gravel':return surface.earth
  default:return otherwise
 }
}
export function pathFinish(row,tag={}){
 const width=tag.width||row[0]
 const sound=['good','excellent'].includes(tag.smoothness)
 const fallback=row[0]<1.6&&!tag.surface?surface.earth:sound?surface.block:surface.slab
 const kind=material(tag.surface,fallback)
 const color=tag.surface==='grass'||tag.surface==='grass_paver'?'#798852':
  tag.surface?.includes('gravel')?'#a8977f':tint[kind]
 return {width,kind,color}
}

export function stairApron(r){
 const gap=r.d-r.w/2
 if(r.w<6||gap<.65||gap>5.3)return null
 return {gap,width:Math.min(7.5,Math.max(3.9,gap+2.25))}
}

// Project each crossing onto its own kerbs. The individual stones at a
// zebra can then descend even when it falls between two five-metre batches.
export function crossingEdges({junctions,data}){
 const nearby=grid(18)
 for(const p of junctions)if(p.cross)nearby.add(p.x,p.z,p.x,p.z,p.w/2+8,p)
 const plain=[]
 for(const [id,v] of Object.entries(data.walkways||{})){
  if(v.tactile_paving!=='no')continue
  const xy=data.roads[id].slice(3)
  for(let i=2;i<xy.length;i+=2)plain.push(xy.slice(i-2,i+2))
 }
 return {
  tactile:p=>!plain.some(line=>project(p.x,p.z,...line).d<1.6),
  near:p=>nearby.at(p.x,p.z),
  height(p){
   let factor=1
   for(const c of nearby.at(p.x,p.z)){
    const dx=p.x-c.x,dz=p.z-c.z,cos=Math.cos(c.yaw),sin=Math.sin(c.yaw)
    if(Math.abs(Math.abs(dz*sin-dx*cos)-c.w/2)>.72)continue
    factor=Math.min(factor,Math.max(0,(Math.abs(dx*sin+dz*cos)-1.51)/.89))
   }
   return factor
  }
 }
}

// Each pair of bytes in the ground index points to a frame. All tile
// detail is evaluated in metres, independent of the canvas resolution.
export function sidewalkPlan(city,shape){
 const {roads,walkways={},kerbs={},streets,entrances=[]}=city.data
 const bands=[],values=[0,0,0,0],limits=[0,0,0,0]
 function band(x,z,u,v,width,kind,side=1,inset=0){
  const len=Math.hypot(u-x,v-z)
  if(len<.1)return
  const nx=(z-v)*side/len,nz=(u-x)*side/len
  const dx=nx*inset,dz=nz*inset
  const id=values.length/4
  if(id>65535)throw Error('Sidewalk index exceeds two bytes')
  values.push(nx,nz,x*nx+z*nz+inset,kind*8+width)
  const start=x*nz-z*nx,end=u*nz-v*nx
  limits.push(Math.min(start,end),Math.max(start,end),0,0)
  bands.push({x:x+dx,z:z+dz,u:u+dx,v:v+dz,width,id})
 }
 for(const [i,row] of roads.entries()){
  const [w,,name,...xy]=row
  if(w<4)continue
  const both=kerbs[i],width=w>6?2.9:1.04
  const avenue=/Панчо Владигеров/.test(streets[name])
  // Untagged neighbourhoods use one finish along a street. Access roads
  // have a narrow verge while boulevards have a walking strip on each side.
  const typical=avenue?surface.guide:w>=8?surface.block:
   w<=6||(name||i)%4===0?surface.asphalt:surface.slab
  if(!both)shape(xy,null,tint[typical],w+width*2)
  for(const side of [-1,1]){
   const tag=both?.[side>0?'right':'left']
   if(tag==='no')continue
   const kind=material(tag,typical)
   const sections=city.data.metroLanes?.get(row)?.sections
   for(let j=2;j<xy.length;j+=2){
    const inset=(sections?.get(j)?.[side]?.edge??w/2)+width/2
    const x=xy[j-2],z=xy[j-1],u=xy[j],v=xy[j+1]
    band(x,z,u,v,width,kind+8,side,inset)
    if(both||sections?.get(j)?.[side]){
     const scale=side*inset/(Math.hypot(x-u,z-v)||1)
     const dx=(z-v)*scale,dz=(u-x)*scale
     shape([x+dx,z+dz,u+dx,v+dz],null,tint[kind],width)
    }
   }
  }
 }
 // The separately mapped footpaths take priority over typical road edges.
 for(const [i,row] of roads.entries()){
  if(row[0]>=4)continue
  const tag=walkways[i],xy=row.slice(3)
  if(tag?.footway==='crossing')continue
  const {kind,color,width}=pathFinish(row,tag)
  shape(xy,null,color,width)
  for(let j=2;j<xy.length;j+=2)band(xy[j-2],xy[j-1],xy[j],xy[j+1],width,kind)
 }
 // Connect the stair apron to the kerb, including the strip of land
 // between the boarding area and the mapped footpath around the stairs.
 for(const [x,z] of entrances){
  const r=city.street(x,z)
  const apron=stairApron(r)
  if(!apron)continue
  const nx=(x-r.x)/r.d,nz=(z-r.z)/r.d
  const {width}=apron,reach=12
  const cx=r.x+nx*(r.w+width)/2,cz=r.z+nz*(r.w+width)/2
  const ax=cx-nz*reach,az=cz+nx*reach,bx=cx+nz*reach,bz=cz-nx*reach
  shape([ax,az,bx,bz],null,tint[surface.guide],width,[],'butt')
  band(ax,az,bx,bz,width,surface.guide+8)
 }
 const frames=new Float32Array(Math.ceil(values.length/1024)*2048)
 frames.set(values)
 frames.set(limits,frames.length/2)
 return {frames,bands}
}

// Build once, in paint order. A line touching a seam belongs to both tiles.
// The mask and canvas have different resolutions and different bleed.
export function tileIndex(features,bands,size,resolution){
 const tiles=new Map()
 const key=(i,j)=>i+65536*j
 function add(item,type,l,r,t,b){
  if(!(l<=r&&t<=b))return
  for(let i=Math.ceil(l/size)-1;i<=Math.floor(r/size);i++){
   for(let j=Math.ceil(t/size)-1;j<=Math.floor(b/size);j++){
    const id=key(i,j)
    let tile=tiles.get(id)
    if(!tile){tile={features:[],bands:[]};tiles.set(id,tile)}
    tile[type].push(item)
   }
  }
 }
 for(const f of features)add(f,'features',f.l,f.r,f.t,f.b)
 for(const a of bands){
  const pad=a.width/2+.72/(resolution/size)
  add(a,'bands',Math.min(a.x,a.u)-pad,Math.max(a.x,a.u)+pad,
   Math.min(a.z,a.v)-pad,Math.max(a.z,a.v)+pad)
 }
 const empty={features:[],bands:[]}
 return (x,z)=>tiles.get(key(x/size,z/size))||empty
}

// Only rasterise narrow spans, even along a diagonal boulevard.
export function stampWalks(bands,out,n,size,x,z){
 out.fill(0)
 const scale=n/size
 for(const b of bands){
  const pad=b.width/2+.72/scale
  if(x>Math.max(b.x,b.u)+pad||x+size<Math.min(b.x,b.u)-pad||
     z>Math.max(b.z,b.v)+pad||z+size<Math.min(b.z,b.v)-pad)continue
  const dx=b.u-b.x,dz=b.v-b.z,across=Math.abs(dx)>Math.abs(dz)
  const ratio=across?dz/dx:dx/dz
  const u=(b.x-x)*scale-.5,v=(b.z-z)*scale-.5
  const a=across?u:v,c=a+(across?dx:dz)*scale
  const r=pad*scale*Math.sqrt(1+ratio*ratio)
  const over=pad*scale*Math.abs(ratio)/Math.sqrt(1+ratio*ratio)+.72
  const l=Math.max(0,Math.ceil(Math.min(a,c)-over))
  const h=Math.min(n-1,Math.floor(Math.max(a,c)+over))
  for(let i=l;i<=h;i++){
   const p=(across?v:u)+(i-a)*ratio
   const end=Math.min(n-1,Math.floor(p+r))
   for(let j=Math.max(0,Math.ceil(p-r));j<=end;j++){
    const along=i+(j-p)*ratio/(1+ratio*ratio)
    if(along<Math.min(a,c)-.8||along>Math.max(a,c)+.8)continue
    // Keep the previous strip in the same texel. At a shared boundary
    // the shader resolves the underlying path at full pixel precision.
    const k=4*(across?j*n+i:i*n+j)
    out[k+2]=out[k]
    out[k+3]=out[k+1]
    out[k]=b.id&255
    out[k+1]=b.id>>8
   }
  }
 }
}
