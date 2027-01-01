// Extend the walking surface to the two western municipal institutions.
// Same OSM snapshot and projection as the core. Keep the much larger
// isometric file out of the game's download. Never derive new payees here.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=name=>new URL('../'+name+'.json',import.meta.url)
const read=name=>JSON.parse(readFileSync(file(name)))
const core=read('district'),iso=read('../public-money/data/iso-lyulin')
assert.equal(iso.timestamp,core.timestamp)
assert.deepEqual(iso.origin,core.origin)
const edge=-3150,[join,north,,south]=core.bounds
const inside=(x,z)=>x<join&&x>edge-115&&z>north-90&&z<south+90
const convert=(r,n)=>r.slice(n).map(x=>x/2)
const include=xy=>xy.some((v,i)=>!(i%2)&&inside(v,xy[i+1]))
const blocks=[],trees=[],roads=[],ground=[]
const existing=new Set(core.blocks.map(b=>b.slice(3).join()))
for(const b of iso.blocks){
 const xy=convert(b,3)
 if(include(xy)&&!existing.has(xy.join()))blocks.push([...b.slice(0,3),...xy])
}
const zones=new Set(core.ground.map(g=>g.slice(1).join()))
for(const g of iso.ground){
 const xy=convert(g,1)
 if(include(xy)&&!zones.has(xy.join()))ground.push([g[0],...xy])
}
const paths=new Set()
function segment(a,b,c,d){return a<c||a===c&&b<d?[a,b,c,d].join():[c,d,a,b].join()}
for(const r of core.roads)for(let i=3;i<r.length-2;i+=2)paths.add(segment(...r.slice(i,i+4)))
for(const r of iso.roads){
 if(r[0]<=0)continue
 const xy=convert(r,1)
 let path
 for(let i=0;i<xy.length-2;i+=2){
  const [a,b,c,d]=xy.slice(i,i+4),key=segment(a,b,c,d)
  if(paths.has(key)||(!inside(a,b)&&!inside(c,d))||a===c&&b===d){path=null;continue}
  paths.add(key)
  if(!path){path=[r[0],0,0,a,b];roads.push(path)}
  path.push(c,d)
 }
}
const trunks=new Set(core.trees.map(([x,z])=>[x,z].join()))
for(let i=0;i<iso.trees.length;i+=2){
 const point=[iso.trees[i]/2,iso.trees[i+1]/2]
 if(inside(...point)&&!trunks.has(point.join()))trees.push(point)
}
const {license,source,timestamp,origin}=iso
const content=JSON.stringify({license,source,timestamp,origin,edge,blocks,ground,roads,trees})+'\n'
if(process.argv.includes('--check'))assert.equal(readFileSync(file('west-sites'),'utf8'),content)
else writeFileSync(file('west-sites'),content)
console.log({blocks:blocks.length,roads:roads.length,trees:trees.length,ground:ground.length})
