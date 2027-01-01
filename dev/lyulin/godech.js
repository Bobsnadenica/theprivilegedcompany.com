// Original finishes for the Godech corridor. Public floor-count hints and
// OSM outlines live in streetscape.json. Colours and infill are illustrative.
// The letters follow the clipped geometry order, not apartment addresses.
const paint={
 ash:['#d4d1c6','#778289'], chalk:['#eee8d8','#9a7364'],
 sand:['#e4d6bc','#af795a'], cool:['#dbdedd','#697f94'],
 clay:['#ebd3c7','#a55542'], sage:['#dee0ce','#728574']
}
const roofs={g:'#969697',s:'#b7bfbe',d:'#756f72',r:'#994f4f',b:'#ad9984'}
const blocks={
 // Roof repairs are visible on individual cores. Aim the stair galleries
 // toward the street instead of assigning them to the longest wall.
 '803':['dgsgs','ash ash chalk sand cool',[.62,-.79]],
 '805':['sgddr','chalk ash cool ash chalk',[-.8,-.6]],
 '805П':['g','ash',[-.8,-.6]],
 '806':['gdrdgg','ash cool sand chalk ash chalk',[.6,-.8]],
 '810':['dsgdg','sand chalk cool ash sage',[.6,-.8]],
 '811':['ggbr','ash sage sand chalk',[.8,.6]],
 '812':['dggssg','ash chalk sand cool ash chalk',[-.8,-.6]],
 '812П':['g','ash',[-.8,-.6]],
 '813':['gddgs','chalk ash cool chalk sand',[.6,-.8]],
 '881':['g','chalk'], '882':['d','sand'], '883':['b','cool']
}
// North of the big L-shaped panels, the street becomes a mixture of
// smaller apartment houses. Keep these out of the prefab slab generator.
const north=[
 [2526,394,'#e7d4be','d'],[2527,395,'#efe3cf','r',6],
 [6005,876,'#e4c6a9','d',4],[6004,875,'#f1e0cf','g'],
 [2525,99,'#e2d7ca','g'],[2524,945,'#e6d3c3','r'],
 [3898,892,'#efddc4','s'],[2508,434,'#e1d3c5','g']
]

export function godechStreet(district,facts){
 if(facts[2752]?.ref!=='805'||district.blocks[2752]?.[2]!==956)return []
 for(const [id,f] of Object.entries(facts)){
  if(!Object.hasOwn(blocks,f.ref))continue
  const [roofsHere,tones,front]=blocks[f.ref]
  const decor=tones.split(' ').map((tone,i)=>{
   const [colour,trim]=paint[tone]
   return {colour,look:{trim},roofColour:roofs[roofsHere[i]],front}
  })
  facts[id]={...f,godech:decor,style:'panel',...decor[0]}
  if(f.ref==='812П'&&!f.levels&&!f.height)facts[id].levelHint=8
 }
 for(const [id,seed,colour,roof,hint] of north){
  if(district.blocks[id]?.[2]!==seed)continue
  const f=facts[id]
  facts[id]={...f,material:f.material||'brick',colour:f.colour||colour,roofColour:f.roofColour||roofs[roof]}
  if(hint&&!f.levels&&!f.height&&!f.levelHint)facts[id].levelHint=hint
 }
 return [
  ['805',317593312,438,-145,483,-148],
  ['812',317593432,554,-309,602,-302],
  ['883',26669733,735,-508,788,-528]
 ].map(([ref,way,x,z,u,v])=>({
  id:'godech-'+ref,brand:'Godech',category:'street',bg:'Ул. „Годеч“ · бл. '+ref,en:'Godech St · Block '+ref,
  x,z,door:[u,v],heading:Math.atan2(u-x,v-z),tilt:-.31,source:'https://www.openstreetmap.org/way/'+way
 }))
}
