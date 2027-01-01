// Local corrections for the 26 December snapshot, in game metres. Surveyed
// IDs and parcel rings stay distinct from the estimated models inside them.
export const startedParcel='68134.4357.560'
export const gymWay=1284715044
export const streetYaw=Math.atan2(.297,.955)
export const siteYaw=Math.atan2(-.574,.819)
export function at(x,z,yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 return (u,v)=>[x+u*c+v*s,z-u*s+v*c]
}
export const yard=at(823,-439,siteYaw)
export const house=at(524.8,-726,streetYaw)
export const road46=at(514,-699.5,streetYaw)
export const loopYaw=siteYaw+Math.atan2(29,21)
const outline=(pt,x,z,w,d)=>[[x,z],[x,z+d],[x+w,z+d],[x+w,z]].flatMap(p=>pt(...p))
const maps='https://www.openstreetmap.org/'
export function refineStreet(school,blocks,facts){
 if(!school||blocks[5378]?.[2]!==893||facts[6260]?.way!==gymWay)return
 const {pt}=school
 // Correct the skew against the old pitch and keep the lower entrance wing
 // on the side facing the yard. The old underground shelter remains clear.
 const hall=[[96,27],[96,58],[101,58],[101,65],[137,65],[137,58],[142,58],[142,27]]
 blocks[6260]=[4,3,784,...hall.flatMap(p=>pt(...p))]
 facts[6260]={...facts[6260],campus:56,hall:true,height:10.1}
 const [x,z]=pt(120,69)
 school.hall={block:6260,way:gymWay,pin:{x,z}}
 const home=blocks.length
 blocks.push([0,2,13059297170%997,...outline(house,-5.7,-4.5,11.4,9)])
 facts[home]={kind:'house',levels:2,colour:'#f4cc9a',roof:'hipped',roofColour:'#ad5035',entrances:[house(-5.7,1)]}
 for(const [index,key,colour,roofColour] of [[5378,893,'#e6ad99','#696970'],[6006,877,'#eee8d8','#ceccbb'],[6020,31,'#dfba9a','#9a5743']]){
  if(blocks[index][2]===key)facts[index]={...facts[index],colour,roofColour,material:'brick'}
 }
 // This is a visual proxy within a permitted lot. Do not count it as a
 // second OSM construction, or publish this outline as cadastral data.
 const frame=blocks.length
 blocks.push([4,2,560,...outline(yard,-17,-18,20,22)])
 facts[frame]={kind:'building_site',parcel:startedParcel,height:6}
 const visit=(id,bg,source,position,door,tilt)=>({id,bg,en:bg,source,category:'street',x:position[0],z:position[1],
  door,heading:Math.atan2(door[0]-position[0],door[1]-position[1]),tilt})
 return {home,frame,visits:[
  visit('tarnovo-46','Ул. „Търново“ 46',maps+'way/642877460',[507.6,-693.5],[525.7,-715.5],-.25),
  visit('hall-56','Спортна зала · 56. СУ',maps+'way/'+gymWay,pt(106,94),pt(121,64),-.095),
  visit('loop-56','Обръщалото на автобус 42 · ул. „Търново“',maps+'way/30726337',pt(-25,-19),pt(-43,-40),-.045),
  visit('zlatoplast-56','Паркингът на ул. „Златопласт“',maps+'way/17340575',pt(-6,116.5),pt(-41,127),-.03)
 ]}
}

// Mark the broad parking pockets and patched verge in the terrain tiles.
export function paintTarnovo(school,shape){
 const {pt}=school
 function pad(coords,l,t,r,b,colour,spacing=0){
  shape(outline(coords,l,t,r-l,b-t),colour,'#abaaa2',.21)
  if(spacing)for(let i=l+.4;i<r;i+=spacing)shape([...coords(i,t+.2),...coords(i,b-.3)],null,'#ece8ca80',.076)
 }
 pad(pt,-85,118,-12.8,135,'#848486')
 pad(pt,-70,118,-16,123.8,'#777777',2.92)
 pad(pt,-81,129,-15,134.5,'#808080',2.92)
 pad(pt,88,124,145,131,'#7c7c78',2.96)
 pad(pt,158,29,172,111,'#828382')
 const arm=at(...pt(-40,-38),loopYaw)
 pad(arm,-7.55,-3,-3.18,19.5,'#928f86')
 pad(arm,3.18,8,8.35,25,'#a4a094')
 pad(road46,-11,-13,-2,31,'#a39b88')
 pad(road46,3,-23,8,36,'#aaa59a')
 pad(road46,3,3,31,8,'#757579')
 pad(yard,-21,-26,5,8,'#97816a')
 pad(yard,5,-8,34,8,'#988367')
}
