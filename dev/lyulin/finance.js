// Read the same records, currency rules, audited discrepancies and reviewed
// project-to-transfer relationships as /share/public-money/. No GeoIP or API.
import {load,rows,group,curFor,fields,fx,sum} from '../public-money/model.js'
import {audit} from '../public-money/audit.js'
import {projectEvidence} from '../public-money/projects.js'
import {showDetail} from './finance-detail.js'
export function renderFinance(el,project,bg,requestedId){
 return showDetail(el,project,bg,requestedId,{amountNames,kindNames,euros})
}

export const amountNames={
 plan:'Planned',agreed:'Contract value',estimate:'Estimate',reported:'Reported',amended:'After amendments',
 transfer:'Ministry transfer',grantPaid:'Grant disbursed',projectTotal:'Project total',received:'Received',
 increase:'Budget increase',decrease:'Budget reduction',suggestion:'Requested',future:'Future years',
 paid:'Paid',proposed:'Proposed limit',unitPrice:'Unit price'
}
export const kindNames={
 capital:'Capital expenditure',report:'District report',award:'Public contract',notice:'Procurement notice',
 program:'Investment programme',decision:'Council document',schoolDeal:'School contract',
 project:'EU project',schoolGrant:'School funding',metroLand:'Metro land acquisition',
 civic:'Participatory budget',ledger:'Treasury transfers'
}

// The English view uses concise subject headings. The unabridged Bulgarian
// document title, official business names, identifiers and references are kept.
const subjects=[
 [/STEM център|STEM среда/,'STEM centre'],[/енергийн/i,'Energy upgrade'],
 [/баскетбол/i,'Basketball court'],[/спортна площадка|игрище|игрища/i,'Sports facilities'],
 [/физкултурен|спортната зала|спортна зала/i,'Sports hall'],[/паркинг|паркиране/i,'Parking'],
 [/площадк/i,'Playground'],[/укрепване|конструктивно/i,'Structural works'],
 [/тротоар/i,'Pavement works'],[/пространство|пространства|планировка|облагородяване|градина“|озеленяване|разчистване|засаждане|почистване на сметище/i,'Public space works'],
 [/двор/i,'School grounds'],[/канализац/i,'Sewer repairs'],[/достъп[ен]/i,'Accessibility'],
 [/обновяване зад/i,'Public space works'],[/кухненско оборудване/i,'Kitchen equipment'],[/първа процедура/i,'First tender'],
 [/ремонт на покрив/i,'Roof repairs'],[/общежитие|мобилен екип/i,'Social services'],
 [/дограма/i,'Window replacement'],[/ремонт|реконструкция|строителни/i,'Building works'],
 [/топлинна енергия/i,'Heating'],[/учебници/i,'Textbooks'],[/закуски/i,'School meals'],
 [/мебели|обзавеждане/i,'Furniture'],[/компютри/i,'Computers'],[/видеонаблюдение/i,'Video surveillance'],
 [/интерактив/i,'Interactive display'],[/климатик|климатична/i,'Air conditioning'],
 [/софтуер|програмен продукт/i,'Software'],[/обучение|насилие|уважението/i,'School programme']
]
const equipment={
 'Мултимедиен проектор':'Projector','3D принтер':'3D printer','Очила за виртуална реалност':'VR headsets',
 'Компютърен модул OPS':'OPS computer','Графичен таблет':'Graphics tablet','Мултифункционално устройство':'Multifunction printer',
 'Принтер':'Printer','Режещ плотер':'Cutting plotter','Комплект електронни елементи':'Electronics kit',
 'Модул OPS':'OPS module','Плотер':'Plotter','Монитори':'Monitors','Непрекъсваемо захранване':'Backup power supply',
 'Wi-Fi мрежа':'Wi-Fi network','Домофонна система':'Intercom','Климатици':'Air conditioners',
 'Дървени сенници':'Wooden awnings','Конферентна камера и микрофон':'Conference camera and microphone',
 'Комплект сензори':'Sensor kit','Микроскоп':'Microscope','Развоен комплект':'Development kit',
 'Фитнес уред':'Gym equipment','Видеоконферентна система':'Video conferencing system','Микрофон':'Microphone',
 'Робот за почистване':'Cleaning robot','Сигнално-охранителна техника':'Alarm equipment','Термопреса':'Heat press',
 'Комплект мобилни роботи':'Mobile robot kit','Комплект „Алтернативна енергия“':'Alternative energy kit',
 'Топлообменник за басейн':'Pool heat exchanger','Оборудване по „Силен старт“':'Strong Start equipment',
 'Контрол на достъпа':'Access control','Детско съоръжение':'Play equipment','Рециклираща система':'Recycling system',
 'Работна станция':'Workstation','Регистратор на данни':'Data logger','Почистваща система':'Cleaning system',
 'Работна кухненска маса':'Kitchen worktable','Стойка':'Stand','Видеокамера':'Video camera','Шкаф':'Cabinet',
 'Екшън камера':'Action camera','Умно кошче':'Smart bin','Камера':'Camera','Мобилна лаборатория':'Mobile laboratory',
 'Камера и трипод':'Camera and tripod','Картофобелачка':'Potato peeler','Пейка във формата на книга':'Book-shaped bench',
 'Планетарен миксер':'Planetary mixer','Електрическа печка':'Electric stove','Прахосмукачка':'Vacuum cleaner',
 'Уред за гладене':'Ironing equipment','Маса за тенис':'Table tennis table'
}
const schools={
 'Оборудване за STEM център':'STEM equipment','Ремонт на физкултурен салон':'Gym refurbishment',
 'Ремонт за STEM център':'STEM refurbishment','Ремонт на сутерен':'Basement repairs',
 'Учебници и учебни помагала':'Textbooks and teaching aids','Ремонт на класни стаи':'Classroom repairs',
 'Текущ ремонт':'Maintenance','Технологично оборудване':'Technology supplies','Топлинна енергия':'Heating',
 'Обзавеждане за STEM център':'STEM furniture','Закуски за I–IV клас':'Meals for grades 1–4','Мебели':'Furniture',
 'Строителни работи':'Construction','Изграждане на STEM център':'STEM construction',
 'Ремонт на актова зала':'Assembly hall refurbishment','Подмяна на дограма':'Window replacement'
}
function subject(r){
 if(r.type==='schoolDeal'){
  const [school,item,lot]=r.title.split(' · ')
  return ['School '+parseInt(school),schools[item]||'Procurement',lot?.replace('позиция','lot')].filter(Boolean).join(' · ')
 }
 if(r.type==='metroLand')return 'Metro extension · land transfers'
 if(r.id==='c-538268')return 'Lyulin Garden · park and playgrounds'
 const place=r.place.replace(/^бл\./,'Block').replace(/^ДГ №(\d+).*/,'Kindergarten $1')
  .replace(/^(\d+)\. (?:ОУ|СУ).*/,'School $1').replace(/^Район Люлин$/,'Lyulin district')
 const heading=equipment[r.title.split(' · ')[0]]||subjects.find(([test])=>test.test(r.title))?.[1]||(r.type==='capital'?'Equipment':kindNames[r.type])
 return heading+' · '+place
}
const round=n=>n==null?null:Number(n.toFixed(2))
export const euros=(r,k)=>r[k]==null?null:round(fx(r[k],curFor(r,k)))
export const mapping=(point,origin)=>{
 const [lat,lon]=point,rad=Math.PI/180,scale=6378137*Math.cos(origin[0]*rad)
 const merc=a=>Math.asinh(Math.tan(a*rad))
 return {x:(lon-origin[1])*rad*scale,z:(merc(origin[0])-merc(lat))*scale}
}

function entry(row,origin,ledger){
 const {group:g,direct}=ledger?{}:projectEvidence(row)
 // A common location, a comparable sum, or a matching company alone cannot
 // identify an individual payment. Use only matches from the reviewed register.
 const payments=ledger||direct||(row.match?[]:g?.paid)||[]
 const scope=ledger?'ledger':direct?'contract':g?.site?'site':g?.metro?'metro':'project'
 const all=ledger||[row]
 const flags=[...new Set(all.flatMap(r=>r.flags||[]))]
 const paid=round(sum(payments,'paid'))
 const key=ledger?null:row.amended!=null?'amended':row.key
 const [,,site]=row.point
 const id=ledger?'ledger-'+site:row.id
 const bg=ledger?'Преводи от СЕБРА · '+row.place:row.title
 const en=ledger?'Treasury transfers · '+row.place:subject(row)
 const relatedIds=[...new Set([...(g?.records||[]),...payments].filter(r=>r.id!==id).map(r=>r.id))]
 return {
  id,...mapping(row.point,origin),outline:row.design?.ring.map(p=>mapping(p,origin)),site,place:row.place,point:row.point,
  year:row.year,kind:ledger?'ledger':row.type,bg,en,
  level:flags.length?'check':paid!=null?'paid':'planned',
  amount:key?euros(row,key):null,amountLabel:{bg:fields[key]||'',en:amountNames[key]||''},paid,
  authority:ledger?null:row.authority,company:ledger?null:row.company,contract:ledger?null:row.contract,
  search:[bg,en,...(ledger?[]:[row.search]),...payments.map(t=>t.search)].join(' ').toLowerCase(),
  payments,scope,relatedIds,flags,record:ledger?null:row
 }
}

let ready
export async function loadFinance(origin=[42.718,23.254]){
 // Sharing retries and duplicate mounts must not append duplicate model rows.
 ready??=load().then(audit).catch(err=>{ready=null;throw err})
 await ready
 const located=rows.filter(r=>r.point&&r.type!=='shared')
 const projects=located.filter(r=>!r.month).map(r=>entry(r,origin))
 // A location ledger exposes every mapped settlement, including ones with no
 // project match. It overlaps the other views, so never add their figures.
 const transfers=located.filter(r=>r.month&&r.paid!=null)
 for(const ledger of group(transfers,r=>r.point[2]).values()){
  ledger.sort((a,b)=>b.date.localeCompare(a.date))
  projects.push(entry(ledger[0],origin,ledger))
 }
 return projects
}
