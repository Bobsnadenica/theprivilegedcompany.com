// Optional offline compiler. Node + pngjs. Supply hm08 and the two licensed
// diffuse maps listed in README. Only RGB at the head vertices is retained.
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
const xyz=[null],uv=[null],ids=new Map(),vertices=[],triangles=[]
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
 for(let i=2;i<corner.length;i++)triangles.push(corner[0],corner[i-1],corner[i])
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
