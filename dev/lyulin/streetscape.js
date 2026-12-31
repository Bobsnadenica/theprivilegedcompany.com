import {school56} from './school56.js'
import {refineStreet} from './tarnovo.js?v=street1'
import {pasteur} from './pasteur.js'
import {yoanna} from './yoanna.js?v=metro2'
import {metroLanes} from './metro-parking.js'
import {cornerBuilding} from './vladigerov.js'
import {additionalBuildings,reference} from '../public-money/landmarks.js'

// OSM outlines continue to identify locations, searches and destinations.
// Rendering can subdivide one outline into many surveyed building sections.
export function cityData(district,features,relief,shops,detail){
 if([features,detail].some(layer=>district.timestamp!==layer.timestamp))throw Error('Mismatched map snapshots')
 const facts={...features.facts}
 for(const [id,f] of Object.entries(detail.extra))facts[id]={...facts[id],...f}
 const businesses=detail.businesses.map(s=>({
  ...s,source:s.category==='tenant'?'https://www.westmall.bg/bg/magazini/'+s.id.slice(3):
   'https://www.openstreetmap.org/'+(s.id.startsWith('n')?'node':'way')+'/'+s.id.slice(1)
 }))
 const blockViews=detail.views.map(([block,way,x,z,u,v,height])=>{
  const ref=facts[block].ref
  return {id:'block-'+ref,category:'block',brand:ref,bg:'Бл. '+ref,en:'Block '+ref,
   block,x,z,door:[u,v],source:'https://www.openstreetmap.org/way/'+way,
   tilt:-Math.min(.55,.055+Math.atan2(height*.42-1.67,Math.hypot(u-x,v-z)))}
 })
 const fronts=[...shops,...businesses.filter(s=>s.front)]
 const canopies=new Set(businesses.filter(s=>s.canopy).map(s=>s.block))
 const school=school56(district,facts),corner=cornerBuilding(district,facts,businesses)
 // Append only. Existing indices are used by shops, collision and funding links.
 const blocks=district.blocks.slice()
 for(const {look,block} of additionalBuildings(district)){
  facts[blocks.length]={kind:look.number==='96'?'school':'kindergarten',look}
  blocks.push(block)
 }
 const tarnovo=refineStreet(school,blocks,facts)
 const courtyards=(detail.courtyards||[]).filter(([x,z])=>!tarnovo||Math.hypot(x-524.8,z+726)>10)
 return {...district,...features,metroLanes:metroLanes(district.roads),blocks,relief,shops,facts,businesses,blockViews,fronts,canopies,school,corner,tarnovo,
  pasteur:pasteur(district,facts),yoanna:yoanna(district,facts),sections:detail.sections,gardens:detail.gardens||[],courtyards}
}

// Frame large exteriors from a clear spot on the car park or plaza.
// Routes, shared entrances and map pins retain the original door approach.
const views={
 w1025184332:[0,17,-.29], // West Mall
 w26672720:[-1,24,-.236], // Technopolis
 w1238947584:[-1,10,-.36] // Lidl on Rayko Daskalov
}
export function approach(s,shops){
 const view=views[s.id]
 if(!view)return s
 const [side,depth,tilt]=view
 const [nx,nz]=s.outside||shops.find(b=>b.block===s.block).outside
 return {...s,x:s.door[0]+depth*nx+side*nz,z:s.door[1]+depth*nz-side*nx,
   heading:Math.atan2(-nx,-nz),tilt}
}

export function architecture(data){
 if(!data.sections)return [data.blocks,data.facts,data.shops]
 const blocks=[],facts={},fronts=[],byBlock=new Map()
 for(const s of data.fronts){
  if(!byBlock.has(s.block))byBlock.set(s.block,[])
  byBlock.get(s.block).push(s)
 }
 for(const [id,block] of data.blocks.entries()){
  if(data.canopies.has(id)||data.facts[id]?.underground)continue
  const base=data.facts[id]||{}
  const parts=data.sections[id]||[null]
  for(const part of parts){
   const f={...base,...part,footprint:id}
   // Keep the same identity across all wings of the original footprint.
   const look=base.look||reference(block[2],block[3]*2,block[4]*2)
   if(look){
    f.look=look
    if(look.number&&(!f.kind||f.kind==='yes'))f.kind='kindergarten'
    if(look.number==='137'&&part?.xy.length===8)f.roof='gabled'
   }
   if(part?.levels&&!part.height)delete f.height
   const floors=f.levels||(part?.height?Math.max(1,Math.round(part.height/3)):block[1])
   const kind=['apartments','residential'].includes(f.kind)?1:block[0]
   if(kind===1&&f.material==='concrete'&&floors>=5)f.style='panel'
   const n=blocks.length
   blocks.push([kind,floors,block[2],...(part?.xy||block.slice(3))])
   facts[n]=f
   if(byBlock.has(id))for(const shop of byBlock.get(id))fronts.push({...shop,block:n})
  }
 }
 return [blocks,facts,fronts]
}
