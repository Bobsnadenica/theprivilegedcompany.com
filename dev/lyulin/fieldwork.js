// Markers sit on the same accessible approaches as the finance beacons.
// A player may drive to a site, but has to stop on foot to read it.
import {dist} from './world.js'
export const fieldRadius=4.2
export const tours=[
 {id:104261,name:'40. СУ',topic:'Спортната площадка',key:'paid',
  prompt:'Колко е платено според обявлението за приключване?',
  hint:'Виж платената сума в раздел IV.6. Цената при подписване е в друг ред.'},
 {id:202323,name:'ДГ №64',topic:'Укрепването на детската градина',key:'amended',
  prompt:'Каква е цената след промяната на договора?',
  hint:'Потърси стойността след анекса. Началният договор е за по-малка сума.'},
 {id:222662,name:'Люлин градина',topic:'Паркът и новият срок',key:'until',
  prompt:'Кой краен срок е вписан в ЦАИС ЕОП след промяната?',
  hint:'Сравни двете дати. Разрешението за строеж има собствена дата.'},
 {id:6533,name:'33. ОУ',topic:'Ремонтът на игрищата',key:'company',
  prompt:'Кой е изпълнителят на ремонта на игрищата?',
  hint:'Потърси фирмата в полето „Изпълнител“.'}
]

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
 if(game.ride||game.passage||game.encounter.locked||game.encounter.wanted||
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
export function onGround(site){
 return site?.items.some(r=>r.record?.authority==='Район „Люлин“'&&r.contract)||
  Object.values(grounds).includes(site?.id)
}
