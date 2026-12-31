// Rebuild the decorative woodland mask from the existing OSM snapshot.
// No network, external libraries or runtime polygon sampling required.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {withPark,inside,segments,gates} from '../west-park.js'
import {world,rand,grid,project} from '../world.js'
import {spacing,sapling} from '../woodland.js'

const file=n=>new URL('../'+n+'.json',import.meta.url)
const read=n=>JSON.parse(readFileSync(file(n),'utf8'))
const city=world(withPark(read('district'),read('west-park')))
const park=city.data.park
const {timestamp,rings,water,woods,plazas,tables,benches,lamps,beds,fountains}=park
const free=grid(15),avoid=(x,z,r)=>free.add(x,z,x,z,r,{x,z,r})
for(const [x,z] of benches.concat(tables,lamps))avoid(x,z,2.1)
for(const [x,z] of park.trees.concat(city.data.trees))avoid(x,z,3.3)
for(const p of park.visits)avoid(p.x,p.z,5.6)
for(const [x,z] of gates)avoid(x,z,5)
const keepClear=[...plazas,...beds,...water,...fountains.map(r=>r.slice(1))]
for(const path of [...keepClear,park.shortcut,...park.bridges.map(b=>b.slice(2)),...park.footboards.map(b=>b.slice(2))]){
 const r=path===park.shortcut?2.45:1.55
 segments(path,(a,b,c,d)=>free.add(a,b,c,d,r,{a,b,c,d,r}))
}
const xs=rings.flat().filter((_,i)=>!(i%2)),zs=rings.flat().filter((_,i)=>i%2)
const left=Math.floor(Math.min(...xs)),top=Math.floor(Math.min(...zs))
const cols=Math.ceil((Math.max(...xs)-left)/spacing),rows=Math.ceil((Math.max(...zs)-top)/spacing)
const bits=Buffer.alloc(Math.ceil(cols*rows/8)),random=rand(5702)
let count=0
for(let i=0;i<cols*rows;i++){
 const [x,z]=sapling(i,cols,left,top)
 if(!park.contains(x,z)||city.blocks(x,z,2)||city.nearShop(x,z,5))continue
 if(free.at(x,z).some(p=>p.a==null?(x-p.x)**2+(z-p.z)**2<p.r*p.r:project(x,z,p.a,p.b,p.c,p.d).d<p.r))continue
 const road=city.street(x,z),lane=park.lane(x,z)
 if(road.d<road.w*.5+3||lane.d<lane.w*.5+1.85||city.railContact(x,z))continue
 if(keepClear.some(r=>inside(r,x,z)))continue
 // Leave scattered glades between stands. Even in the more formal gardens
 // the foreground of an avenue has two layered rows of shade.
 const belt=woods.some(r=>inside(r,x,z))
 const patch=Math.sin(x*.038+z*.019)*Math.cos(z*.051-x*.022)
 const density=belt?.91:lane.d<12?.79:.56+.41*patch
 if(random()>density)continue
 bits[i>>3]|=1<<(i&7)
 avoid(x,z,2.85)
 count++
}
const output=JSON.stringify({timestamp,spacing,left,top,cols,count,mask:bits.toString('base64')})+'\n'
if(process.argv.includes('--check'))assert.ok(readFileSync(file('groves'),'utf8')===output,'Regenerate groves.json')
else writeFileSync(file('groves'),output)
console.log(count,'additional tree positions in',output.length,'bytes')
