// Markers sit on the same accessible approaches as the finance beacons.
// A player may drive to a site, but has to stop on foot to read it.
import {dist} from './world.js'
export const fieldRadius=4.2
export const tours=[
 {id:104261,name:'40. СУ',topic:'Спортната площадка',key:'paid',lead:'Колко е платено за игрището?',
  prompt:'Колко е платено според обявлението за приключване?',
  hint:'Виж платената сума в раздел IV.6. Цената при подписване е в друг ред.'},
 {id:202323,name:'ДГ №64',topic:'Укрепването на детската градина',key:'amended',lead:'Колко струва след анекса?',
  prompt:'Каква е цената след промяната на договора?',
  hint:'Потърси стойността след анекса. Началният договор е за по-малка сума.'},
 {id:222662,name:'Люлин градина',topic:'Паркът и новият срок',key:'until',lead:'Кога изтича новият срок?',
  prompt:'Кой краен срок е вписан в ЦАИС ЕОП след промяната?',
  hint:'Сравни двете дати. Разрешението за строеж има собствена дата.'},
 {id:6533,name:'33. ОУ',topic:'Ремонтът на игрищата',key:'company',lead:'Кой ремонтира игрищата?',
  prompt:'Кой е изпълнителят на ремонта на игрищата?',
  hint:'Потърси фирмата в полето „Изпълнител“.'},
 {id:109553,name:'56. СУ',topic:'Спортната зала',key:'agreed',lead:'За каква сума е договорът?',
  prompt:'Каква сума е договорена за допълнителните работи по залата?',
  hint:'Търси договорената стойност за допълнителните работи, без ДДС.'},
 {id:189160,name:'Бл. 017',topic:'Енергийното обновяване',key:'increase',lead:'С колко се променя цената?',
  prompt:'С колко евро се увеличава договорената цена след анекса?',
  hint:'Извади първоначалната цена от новата. Търсим само увеличението.'},
 {id:49863,name:'ДГ №47',topic:'Мебели за новата сграда',key:'closed',lead:'Кога е приключил договорът?',
  prompt:'Кога е отбелязано изпълнението на договора за мебели и оборудване?',
  hint:'Виж реда „Изпълнение“. Договорният срок е отделна дата.'},
 {id:4701,name:'27. СУ',topic:'Коридорът в корпус А',key:'balance',lead:'Платено ли е колкото е договорено?',
  prompt:'Каква е разликата между договорената и платената сума за коридора?',
  hint:'Сравни двете стойности в евро и извади по-малката от по-голямата.'}
]

export function assignment(task,site,city){
 // Photograph the school across the courts. The document still identifies
 // the entire campus. Keep the route and the quick start on the same spot.
 const yard=task.id===104261&&city.data.pasteur
 if(!yard)return {start:site.visit,goal:fieldTarget(task,site)}
 const start=yard.visit
 return {start,goal:{...fieldTarget(task,site),x:start.x+(start.door[0]-start.x)*.39,
  z:start.z+(start.door[1]-start.z)*.39}}
}

export function fieldTarget(task,site){
 // Keep the scanner on the approach, clear of the facade / fence at the pin.
 // The actual document pin and parcel coordinates never move.
 const {visit,pin}=site
 const length=dist(visit,pin)
 const shift=Math.max(0,Math.min(length-5.8,fieldRadius+1))/(length||1)
 return {x:pin.x+(visit.x-pin.x)*shift,z:pin.z+(visit.z-pin.z)*shift,
  place:{bg:task.name},field:task,progress:0,scanned:false}
}
export function scan(game,dt){
 const goal=game.nav
 if(!goal?.field||goal.scanned)return false
 if(game.bike||game.ride||game.passage||game.encounter.locked||game.encounter.wanted||
  game.jumped>.015||Math.abs(game.person.speed)>.55||dist(game.person,goal)>fieldRadius){
  goal.progress=0
  return false
 }
 goal.progress=Math.min(1,goal.progress+dt/1.2)
 if(goal.progress<1)return false
 goal.scanned=true
 return true
}

export function progress(raw){
 const saved=(raw||'').split(',')
 return new Set(tours.filter(q=>saved.includes(String(q.id))).map(q=>q.id))
}

// Older contracts name these institutions explicitly. The point denotes the
// campus. Never turn a supplier address or a district-wide contract into a pin.
export const grounds={4701:'w17262376',6533:'w23740166',104261:'w17340273',109555:'w501071827',
 109556:'w383868447',44948:'w17262498',49863:'w17262498'}
// Exact file links for the cases with an existing spending record. Keep the
// archive lazy on a free walk, and never suggest an investigation by radius.
const files={202323:'c-478421',222662:'c-538268',109553:'c-317967-context',189160:'c-436483'}
export function atLocation(site){
 if(!site?.visit)return
 return tours.find(t=>grounds[t.id]===site.id||files[t.id]&&site.items.some(r=>r.id===files[t.id]))
}
export function onGround(site){
 return site?.items.some(r=>r.record?.authority==='Район „Люлин“'&&r.contract)||
  Object.values(grounds).includes(site?.id)
}
