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
// Art direction by entrance, following the stepped slabs. Keep the
// survey's returns, breaks between cores and stair positions. The letters
// select more open railings (r), enclosed glazing (g), or mixed bays (m).
const galleries={
 '803':'gmggr','805':'ggmrg','806':'rmgmgm','810':'mmgrm','811':'rrgm',
 '812':'mggrmg','813':'rrmgg','881':'r','882':'m','883':'g'
}
// North of the big L-shaped panels, the street becomes a mixture of
// smaller apartment houses. Keep these out of the prefab slab generator.
// The three apartment points in SofiaPlan 397 have the same ordering
// and spacing as the OSM row. All three are offset about 10 m west and
// 7 m north. Use storey hints only, never move the footprint or shop.
const stationRow=[
 [2277,623,5,'#ebc4ae','#a46852'],
 [3043,672,7,'#e6dec9','#925e46'],
 [2275,618,5,'#d9e2d5','#6b826e']
]
const north=[
 [2526,394,'#e3ac96','d'],[2527,395,'#cedecc','r',6],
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
   const gallery=galleries[f.ref]?.[i]||'m'
   const endBand=gallery==='r'?0xb85844:gallery==='m'?0xb9a58b:0x90a7a5
   return {colour,look:{trim},roofColour:roofs[roofsHere[i]],front,gallery,endBand}
  })
  facts[id]={...f,godech:decor,style:'panel',...decor[0]}
  if(f.ref==='812П'&&!f.levels&&!f.height)facts[id].levelHint=8
 }
 for(const [id,seed,levelHint,colour,trim] of stationRow){
  if(district.blocks[id]?.[2]!==seed)continue
  const f=facts[id]||{}
  facts[id]={kind:'apartments',material:'brick',colour,levelHint,look:{trim},
    roof:id===3043?'flat':'hipped',roofColour:'#805b50',...f}
 }
 for(const [id,seed,colour,roof,hint] of north){
  if(district.blocks[id]?.[2]!==seed)continue
  const f=facts[id]
  facts[id]={...f,material:f.material||'brick',colour:f.colour||colour,roofColour:f.roofColour||roofs[roof]}
  if(!f.roof&&[2526,2527,6005].includes(id)){
   facts[id].roof='hipped'
   facts[id].attic=1
  }
  if(hint&&!f.levels&&!f.height&&!f.levelHint)facts[id].levelHint=hint
 }
 const station={
  id:'godech-metro',brand:'Godech',category:'street',
  bg:'Ул. „Годеч“ · №1, 3 и 7 до метрото',en:'Godech St · 1, 3 and 7 near the metro',
  x:405,z:-60,door:[371.5,-81.9],heading:Math.atan2(-33.5,-21.9),tilt:-.29,
  source:'https://www.openstreetmap.org/way/415219268'
 }
 const views=[
  ['805',317593312,438,-145,483,-148],
  ['812',317593432,554,-309,602,-302],
  ['883',26669733,735,-508,788,-528]
 ].map(([ref,way,x,z,u,v])=>({
  id:'godech-'+ref,brand:'Godech',category:'street',bg:'Ул. „Годеч“ · бл. '+ref,en:'Godech St · Block '+ref,
  x,z,door:[u,v],heading:Math.atan2(u-x,v-z),tilt:-.31,source:'https://www.openstreetmap.org/way/'+way
 }))
 return [station,...views]
}
