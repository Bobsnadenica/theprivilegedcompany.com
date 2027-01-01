// Offline head-only compiler. Supply hm08 and the two CC0 diffuse maps
// listed in README. Node + pngjs, plus sharp when --atlas is requested.
const {readFileSync,writeFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {PNG}=require('pngjs')
const assert=require('node:assert/strict')
const [obj,fair,mature]=process.argv.slice(2)
function read(path,sha1){
 const bytes=readFileSync(path)
 if(sha1)assert.equal(createHash('sha1').update(bytes).digest('hex'),sha1)
 return bytes
}
const base=read(obj)
assert.equal(createHash('sha256').update(base).digest('hex'),'8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c')
const maps=[read(fair,'3878a8244a36d736cf84450f312cc2ab9039d409'),read(mature,'bb195ecb7cfbbee4ea408a4194d781f599ee45e3')].map(b=>PNG.sync.read(b))
const uvTriangles=[],xyz=[null],uv=[null],ids=new Map(),vertices=[],triangles=[]
let body
for(const line of base.toString().split('\n')){
 const [kind,...row]=line.trim().split(/\s+/)
 if(kind==='g')body=row[0]==='body'
 if(kind==='v')xyz.push(row.map(Number))
 if(kind==='vt')uv.push(row.map(Number))
 if(kind!=='f'||!body)continue
 const face=row.map(x=>x.split('/').map(Number))
 if(!face.every(([v])=>xyz[v][1]>=5.08&&Math.abs(xyz[v][0])<1.38))continue
 const corner=face.map(([v,t])=>{
  if(!ids.has(v)){
   ids.set(v,vertices.length)
   const [x,y,z]=xyz[v]
   vertices.push([x*1060,(y-6.105)*1020,(z-.517)*1070,...maps.flatMap(m=>{
    const [u,v]=uv[t],i=4*(Math.floor(u*m.width)+Math.floor((1-v)*m.height)*m.width)
    return Array.from(m.data.subarray(i,i+3))
   })])
  }
  return ids.get(v)
 })
 for(let i=2;i<corner.length;i++){
  triangles.push(corner[0],corner[i-1],corner[i])
  uvTriangles.push(uv[face[0][1]],uv[face[i-1][1]],uv[face[i][1]])
 }
}
assert(vertices.length<5000&&vertices.length>3000&&triangles.length<30000)
const output=Buffer.alloc(4+vertices.length*12+triangles.length*2)
output.writeUInt16LE(vertices.length)
output.writeUInt16LE(triangles.length,2)
let off=4
for(const row of vertices){
 assert.equal(row.length,9)
 for(let i=0;i<3;i++)off=output.writeInt16LE(Math.round(row[i]),off)
 for(const c of row.slice(3))off=output.writeUInt8(c,off)
}
for(const v of triangles)off=output.writeUInt16LE(v,off)
writeFileSync(__dirname+'/../textures/portraits.bin',output)
console.log(vertices.length,'head vertices,',triangles.length/3,'triangles,',output.length,'bytes')

// Rasterize the original per-corner UVs onto a single, seam-free cylindrical
// face chart per complexion. No other region of the source maps is exported.
if(process.argv.includes('--atlas')){
 const width=640,height=512,size=width*height
 const pixels=Buffer.alloc(size*6),depth=new Float32Array(size)
 const projected=vertices.map(([x,y,z])=>[
   (.5+Math.atan2(x,z+200)/3.6)*width-.5,(2240-y)/2600*height-.5,Math.hypot(x,z+200)
 ])
 for(let t=0;t<triangles.length;t+=3){
  const [[ax,ay,az],[bx,by,bz],[cx,cy,cz]]=triangles.slice(t,t+3).map(i=>projected[i])
  if(Math.max(ax,bx,cx)-Math.min(ax,bx,cx)>width*.5)continue
  const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
  if(Math.abs(area)<1e-8)continue
  const [a,b,c]=uvTriangles.slice(t,t+3)
  for(let y=Math.max(0,Math.ceil(Math.min(ay,by,cy)));y<=Math.min(height-1,Math.max(ay,by,cy));y++){
   for(let x=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));x<=Math.min(width-1,Math.max(ax,bx,cx));x++){
    const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/area
    const v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/area,w=1-u-v
    const i=x+y*width,z=u*az+v*bz+w*cz
    if(Math.min(u,v,w)<-1e-6||depth[i]>=z)continue
    depth[i]=z
    for(const [j,m] of maps.entries()){
     const sx=(a[0]*u+b[0]*v+c[0]*w)*m.width-.5,sy=(1-a[1]*u-b[1]*v-c[1]*w)*m.height-.5
     const fx=sx%1,fy=sy%1,stride=m.width*4
     for(let k=0;k<3;k++){
      const n=(Math.floor(sx)+Math.floor(sy)*m.width)*4+k,d=m.data
      pixels[(i+j*size)*3+k]=Math.round((1-fy)*((1-fx)*d[n]+fx*d[n+4])+fy*((1-fx)*d[n+stride]+fx*d[n+stride+4]))
     }
    }
   }
  }
 }
 // Pad the lip and eye cutouts to prevent dark seams in smaller mip levels.
 for(let pass=0;pass<14;pass++){
  const prev=depth.slice()
  for(let i=0;i<size;i++)if(!prev[i]){
   for(const next of [i-width,i+width,i-1,i+1])if(prev[next]){
    depth[i]=1
    for(const off of [0,size])for(let k=0;k<3;k++)pixels[(off+i)*3+k]=pixels[(off+next)*3+k]
    break
   }
  }
 }
 require('sharp')(pixels,{raw:{width,height:height*2,channels:3}})
  .webp({quality:91}).toFile(__dirname+'/../textures/skin.webp').catch(e=>{console.error(e);process.exitCode=1})
}
