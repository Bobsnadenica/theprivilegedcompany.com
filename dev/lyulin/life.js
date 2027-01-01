import {walk} from './world.js'
// Neighbours are fictional. Use a mapped exterior as the set, never a
// resident's name, flat, financial record or a guessed postal address.
const names='Александър Ангел Антон Асен Бисер Бойко Борис Боян Васил Валентин Венцислав Велизар Виктор Владимир Георги Даниел Димитър Драгомир Евгени Емил Ивайло Иван Илиян Калоян Камен Кирил Костадин Красимир Кристиан Любомир Мартин Михаил Мирослав Никола Николай Павел Петър Пламен Радослав Румен Самуил Светослав Симеон Станислав Стефан Теодор Тодор Филип Христо Цветан Явор Ясен'.split(' ')
const messages=[
 'Като оправиш държавата, вземи хляб на връщане.',
 'Провери и асансьора. Пак плащам, пак вървя пеша.',
 'Ако намериш къде отиват парите, виж и за дистанционното.',
 'Сложих ти две кюфтета. Едното е за из път. Другото също.',
 'Облечи се. Разследвай ги, ама с яке.',
 'Само да не те дават по новините пак по анцуг.',
 'Като ще търсиш истината, почни с втория чорап.',
 'Ако ще ставаш известен, поне прибери прането.'
]
// Jacket, trousers, stripe, hood. A different silhouette and hair tint
// accompany each outfit. Indoor and outdoor rigs read the same selection.
const suits=[
 [0x9d302e,0x211e29,0xffddb4,0x553237],
 [0x206559,0x1e2d38,0xe9e9cc,0x949c92],
 [0x365a93,0x232e45,0xfff0cc,0x272e40],
 [0xc07023,0x252229,0x27272c,0x3c3939],
 [0x502952,0x221f34,0xdda98b,0x75616a],
 [0x253136,0x1c242c,0xe6e1d7,0x73787b],
 [0x736442,0x25271e,0xf1dfc2,0x332f2b],
 [0xbfc4bc,0x273440,0x253136,0x435155]
]
const hair=[0x251d1c,0x603825,0x82563a,0x352923,0x423e3e]
const ages=Array.from({length:21},(_,i)=>25+i)
const pick=(list,rng)=>list[Math.floor(rng()*list.length)]
const different=(list,last,rng)=>pick(list.filter(v=>v!==last),rng)

function clearShot(game,home){
 if(game.city.blocks(home.x,home.z,.46)||game.city.obstacle(home.x,home.z,.46))return false
 const yaw=Math.atan2(home.door[0]-home.x,home.door[1]-home.z)
 const d=Math.hypot(home.x-home.door[0],home.z-home.door[1])
 const cars=game.nearCars(home,d+5)
 // Make the entrance reachable along the line shown by the opening camera.
 for(let n=.3;n<d-1.42;n+=.3){
  const q=walk(home,yaw,n)
  if(game.city.blocks(q.x,q.z,.49)||game.city.obstacle(q.x,q.z,.49)||cars.some(v=>game.vehicleGap(v,q)<.52))return false
 }
 for(const side of [-.24,0,.24])for(let n=0;n<3.1;n+=.35){
  const q=walk(home,yaw+side,-n)
  if(game.city.obstacle(q.x,q.z,.44)||cars.some(v=>game.vehicleGap(v,q)<.46))return false
 }
 return true
}

export function nextLife(city,last={},rng=Math.random,game){
 const options=city.data.blockViews.filter(s=>{
  if(s.id===last.block||!city.inside(s,9))return false
  const facts=city.data.facts[s.block]
  if(facts?.kind!=='apartments'||!(facts.levels>=5))return false
  const road=city.street(s.x,s.z,true)
  if(!road.name||road.d>85)return false
  // Leave room for the opening camera and the first few steps.
  const [x,z]=s.door,d=Math.hypot(s.x-x,s.z-z)
  if(d<15||d>60)return false
  for(let i=1;i<d-3;i+=2){
   const u=s.x+(x-s.x)*i/d,v=s.z+(z-s.z)*i/d
   if(city.blocks(u,v,.45,1.5+i*.27))return false
  }
  return true
 })
 let home=pick(options,rng)
 // Check the camera and footpath only at the selected location. Parked cars can
 // move between lives. A fallback keeps the game playable on sparse maps.
 while(home&&game&&options.length>1&&!clearShot(game,home)){
  options.splice(options.indexOf(home),1)
  home=pick(options,rng)
 }
 home??=pick(city.data.blockViews,rng)
 const road=city.street(home.x,home.z,true).name
 const street=road.match(/^(бул\.|ул\.|пл\.)\s*(.+)$/)
 const address=`бл. ${home.brand}`+(road?`, до ${street?.[1]||'ул.'} „${street?.[2]||road}“`:'')
 const name=different(names,last.name,rng),age=different(ages,last.age,rng)
 const outfit=different(suits.map((_,i)=>i),last.outfit,rng)
 const note=different(messages.map((_,i)=>i),last.note,rng)
 const [jersey,panel,stripe,hood]=suits[outfit]
 const colours=new Map([[0x253136,jersey],[0x1c242c,panel],[0xe6e1d7,stripe],[0x73787b,hood],
  [0x251d1c,pick(hair,rng)],[0x49332b,age>=41?0x66615c:0x49332b]])
 const flatSeed=Math.floor(rng()*0x100000000)
 return {name,age,home,address,outfit,colours,note,message:messages[note],block:home.id,flatSeed}
}

// Store only enough to avoid repeating the same draw on a reload of this
// tab. Shared URLs still open the public destination with a fresh character.
export function castLife(game,rng=Math.random){
 let last=game.life
 if(!last)try{last=JSON.parse(sessionStorage.getItem('lyulin.lastCast'))}catch{}
 const life=game.life=nextLife(game.city,last||{},rng,game)
 life.number=(game.person.life?.number||0)+1
 game.person.life=life
 // The portrait and the first playable frame share one safe, mapped position.
 game.visit(life.home)
 const {name,age,block,outfit,note}=life
 try{sessionStorage.setItem('lyulin.lastCast',JSON.stringify({name,age,block,outfit,note}))}catch{}
 return life
}
