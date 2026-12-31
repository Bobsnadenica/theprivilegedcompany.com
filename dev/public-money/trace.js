// An address in the district directory identifies the recipient of a subsidy.
// Only a record tied to a specific worksite belongs in the site total.
import {date,esc,ids,money,sum,docs,link,sharePath} from './model.js'
import {normal} from './flows.js'

const categories={
 site:['Конкретен обект','Платежният запис или свързан документ посочва обекта.'],
 recipient:['Адрес на получателя','Точката показва институцията. Субсидията може да покрива дейности и на други адреси.'],
 area:['Известен е само кварталът','В основанието е посочен кв. „Филиповци“. Липсват улица и граници на участъка.'],
 office:['Институция без точка','Има адрес в районния справочник. Не е потвърдено точно място на картата.'],
 works:['Липсва обект или отсечка','Описана е дейност, но няма достатъчно данни за точния обект или за дела на всеки адрес.'],
 bill:['Сметки и такси','Липсва разбивка на фактурираните суми по имоти или потребители.'],
 service:['Доставки, услуги и събития','В записа не е посочен отделен обект в Люлин, към който да отнесем сумата.'],
 details:['Оскъдно основание','За да разберем точно за какво е платено, са нужни фактурите и договорът.']
}
// Manually reviewed in the open SEBRA files. Keep these out of project
// matching: none of these records has a confirmed contract identifier.
const clues={
 'p-263-77378':['За кои услуги, периоди и адреси са изброените фактури? Моля за разбивка по фактура, договор и приета работа.','c-388081'],
 'p-262-101006':['Към кой обект и договор е фактура № 132 от 04.05.2026 г.? Моля за акта за приемане и разбивка на дейностите по количества и единични цени.','c-436483'],
 'p-262-101002':['Кои обекти и договори обхващат фактурите? Моля за сумата по всеки адрес, количествено-стойностните сметки и актовете за приети работи.','c-466555-2'],
 'p-262-101010':['Къде се намира детската зона по фактура № 14 от 22.04.2026 г.? Моля за договора и приемателния протокол.','c-546188'],
 'p-262-101028':['Колко души са участвали в семинара в Албена? Какви са програмата, цената на участник и пълното име на изпълнителя?'],
 'p-262-101029':['Какви са цените за техника, наем, монтаж и персонал по фактури № 837 и № 838 за празника на района?'],
 'p-263-77384':['Какво е придобито по проформа № 872 от 31.07.2026 г.? Моля за пълното име на доставчика, окончателната фактура и приемателния протокол.'],
 'p-263-77394':['Какви са моделът, оборудването и гаранцията на автомобила? Моля за договора, техническата спецификация и приемателния протокол.']
}
const roadBill=new Set(['p-262-101005','p-262-101027','p-263-77382'])
const onSite=new Set(['Озеленяване и почистване','Улици','Тротоари','Площадки','Строителство','Ремонти','ВиК','Охрана','Оборудване','Почистване','Проектиране'])
const questions={
 site:'Каква част от цената вече е платена по договора? Моля за писмени данни за приетите работи, сроковете и остатъка за плащане.',
 recipient:'За какви дейности е използвана субсидията? Моля за решението за разпределение и отчета на получателя.',
 office:'Моля за пълното име, ЕИК и адрес на субсидираното читалище, решението за разпределение и отчета за разходите.',
 area:'За коя улица и участък във Филиповци е фактура № 32 от 31.10.2025 г.? Моля за договора, площта, единичните цени и протокола за приемане.',
 bill:'Моля за отчетния период и разбивка по общински имоти, количества и тарифи без лични данни.',
 works:'Кои са точните адреси или участъци? Моля за сумата, количествата и единичните цени за всеки обект, номера на договора и приемателните протоколи.',
 service:'Моля за разбивка на количествата и единичните цени, копие от договора или възлагателното писмо и документа за приемане.',
 details:'Каква е конкретната дейност? Моля за фактурите и номерата на договорите с разбивка на сумите по дейности и адреси.'
}

export function evidence(r){
 if(r?.type!=='district'||!r.month||r.paid==null||r.year!==2026||r.month>'09')return
 let key
 if(r.point)key=r.category==='Субсидии'?'recipient':'site'
 else if(roadBill.has(r.id))key='area'
 else if(r.recipientSite)key='office'
 else if(r.category==='Други плащания')key='details'
 else if(['Енергия','Такса за битови отпадъци'].includes(r.category)||r.title==='Студена вода')key='bill'
 else key=onSite.has(r.category)?'works':'service'
 const [label,reason]=categories[key]
 const [question=questions[key],lead]=clues[r.id]||[]
 return {key,label,reason,question,lead}
}
export function traceGroups(list){
 const all=[...new Map(list.filter(evidence).map(r=>[r.id,r])).values()]
 const groups=Object.entries(categories).map(([key,[label,reason]])=>{
  const items=all.filter(r=>evidence(r).key===key)
  return {key,label,reason,items,total:sum(items,'paid')||0}
 }).filter(g=>g.items.length)
 const missing=all.filter(r=>!r.point)
 return {all,groups,missing,total:sum(all,'paid')||0,unplaced:sum(missing,'paid')||0}
}
export function trailNote(r,button){
 const what=evidence(r)
 if(!what)return ''
 const lead=ids[what.lead]
 return `<aside class="tr-note">
  <strong>${esc(what.label)}</strong>
  ${r.address||r.place?`<div>${esc([r.place,r.address].filter(Boolean).join(' · '))}</div>`:''}
  <p>${esc(what.reason)}</p>
  ${lead?`<div class="tr-clue">Възможна връзка за проверка<br>
  ${button(lead)}<small>${esc(lead.company)} · ${date(lead.date)}<br>Преводът е извън сбора по този договор, докато не се потвърди връзката.</small></div>`:''}
  <p><b>Въпрос до района</b><br>${esc(what.question)}</p>
 </aside>`
}
const counts=n=>n===1?'1 превод':n+' превода'
const named=r=>r.company||'Непосочен получател'
const totalOf=items=>sum(items,'paid')||0
export function recipients(records){
 const groups=new Map()
 for(const r of records){
  const key=named(r)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(r)
 }
 return [...groups].map(([name,items])=>({
  name,total:totalOf(items),items:items.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))
 })).sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'bg'))
}
export const traceState=()=>({scope:'missing',query:'',open:new Set()})
export function traceCSV(list,origin){
 const cell=v=>'"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const rows=[['Дата','Наредител','Получател','Предмет','Евро','Място','Ориентир','Обяснение','Въпрос до района','Източник','Запис','Досие']]
 for(const r of list){
  const {label,reason,question}=evidence(r)
  rows.push([r.date,r.authority,r.company,r.title,r.paid.toFixed(2),label,[r.place,r.address].filter(Boolean).join(" · "),reason,question,docs(r)[0],r.ref,origin+sharePath+'?id='+r.id])
 }
 return rows.map(a=>a.map(cell).join(';')).join('\r\n')
}
// Used verbatim in the register and phone, with their own detail navigation.
export function mountTrace(host,list,state,open,save){
 const {groups,missing,all,total,unplaced}=traceGroups(list)
 if(!all.length){host.textContent='Няма публикувани записи за този период.';return}
 const options=[['missing','Без точка',missing],['mapped','С точка',all.filter(r=>r.point)],['all','Всички',all]]
 const sum=money(total)
 host.innerHTML=`<div class="tr-hero">
   <small>РАЙОН „ЛЮЛИН“　·　01.01 – 30.09.2026</small>
   <div class="tr-grand">${sum}</div>
   <div>${counts(all.length)} на районната администрация</div>
   <div class="tr-meter" aria-hidden="true">${['site','recipient'].map(k=>`<i class="tr-${k}" style="width:${100*(groups.find(g=>g.key===k)?.total||0)/total}%"></i>`).join('')}</div>
   ${groups.filter(g=>['site','recipient'].includes(g.key)).map(g=>`<div class="tr-stat"><span><i class="tr-${g.key}"></i>${g.key==='site'?'За обект':'Адрес на получател'} · ${g.items.length}</span><b>${money(g.total)}</b></div>`).join('')}
   <div class="tr-stat"><span><i></i>Без точка · ${missing.length}</span><b>${money(unplaced)}</b></div>
  </div>
  <div class="tr-switch" role="group" aria-label="Обхват">${options.map(([k,label])=>`<button type="button" data-scope="${k}">${label}</button>`).join('')}</div>
  <div class="tr-filters">
   <label>Какво знаем за мястото?<select aria-label="Какво знаем за мястото?"></select></label>
   <label>Търси в преводите<input type="search" autocomplete="off" placeholder="Име, дейност, фактура…" maxlength="120"></label>
  </div>
  <p class="tr-reason"></p><div class="tr-tally"><div class="tr-count" role="status"></div>
  <button type="button" class="tr-export" aria-label="Свали избраните преводи като CSV">↓ CSV</button></div><div class="tr-results"></div>
  <p class="tr-foot">Брутни преводи по дата на плащане. Не включват ведомости за заплати и суми под прага за публикуване. Получателите са групирани по изписване. Многоточието означава непълно име в източника.</p>
  <div class="tr-links">${[...new Set(all.map(r=>r.source))].sort().map((source,i)=>link(docs(all.find(r=>r.source===source))[0],'СЕБРА · Т'+source.at(-1))).join(' ')}</div>`
 const el=s=>host.querySelector(s),field=el('input'),select=el('select'),results=el('.tr-results')
 const current=()=>options.find(([k])=>state.scope===k)[2]
 const terms=new Map(all.map(r=>[r,normal([r.search,r.title,r.date,date(r.date),r.id,r.company,r.invoice,r.category,r.address,r.place,money(r.paid)].join(' '))]))
 function show(){
  const qs=state.query.trim().split(/\s+/).map(normal).filter(Boolean)
  const records=current().filter(r=>(!state.group||evidence(r).key===state.group)&&qs.every(q=>terms.get(r).includes(q)))
  const names=recipients(records),largest=names[0]?.total||1
  const csv=el('.tr-export')
  csv.hidden=!records.length
  csv.onclick=()=>save(traceCSV(names.flatMap(g=>g.items),location.origin))
  el('.tr-reason').textContent=categories[state.group]?.[1]||({missing:'Избери получател за датите, дейностите и документите. За част от сумите е известен само кварталът или услугата.',mapped:'Разграничаваме конкретна работа на обект от субсидия с известен адрес на получателя.',all:'Всеки превод се брои веднъж. Отвори получател и избери превод за документите.'})[state.scope]
  el('.tr-count').textContent=records.length?counts(records.length)+' · '+money(totalOf(records)):'Няма съвпадения. Промени търсенето или обхвата.'
  results.innerHTML=names.map(({name,total,items})=>{
   const purposes=[...new Set(items.map(r=>r.title.split(' · ')[0]))]
   return `<details data-name="${esc(name)}" ${state.open.has(name)||names.length===1?'open':''}>
    <summary><span>${esc(name)}</span><b>${money(total)}</b>
    <small>${counts(items.length)} · ${esc(purposes.slice(0,2).join(' · '))}${purposes.length>2?'…':''}</small>
    <i style="width:${100*total/largest}%"></i></summary>
    ${items.map(r=>`<button type="button" data-transfer="${esc(r.id)}">
     <small>${date(r.date)} · ${esc(evidence(r).label)}</small>
     <span>${esc(r.title)}</span><b>${money(r.paid)} ›</b>
    </button>`).join('')}</details>`
  }).join('')
 }
 function filter(){
  for(const b of host.querySelectorAll('[data-scope]'))b.setAttribute('aria-pressed',String(b.dataset.scope===state.scope))
  const allowed=new Set(current().map(r=>evidence(r).key))
  if(!allowed.has(state.group))state.group=''
  select.innerHTML='<option value="">Всички основания</option>'+groups.filter(g=>allowed.has(g.key)).map(g=>`<option value="${g.key}">${esc(g.label)} · ${g.items.length}</option>`).join('')
  select.value=state.group
  show()
 }
 field.value=state.query
 field.oninput=()=>{state.query=field.value;show()}
 select.onchange=()=>{state.group=select.value;show()}
 host.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.scope){state.scope=b.dataset.scope;state.group='';filter()}
  if(b.dataset.transfer){
   const details=b.closest('details')
   state.open.add(details.dataset.name)
   state.last=b.dataset.transfer
   open(b.dataset.transfer)
  }
 }
 results.addEventListener('toggle',e=>{
  if(e.target.matches('details')&&results.contains(e.target))state.open[e.target.open?'add':'delete'](e.target.dataset.name)
 },true)
 filter()
 if(state.last){
  const previous=state.last
  state.last=null
  requestAnimationFrame(()=>{
   const row=results.querySelector('[data-transfer="'+previous+'"]')
   if(row&&row.isConnected){row.focus({preventScroll:true});row.scrollIntoView({block:'center',behavior:'instant'})}
  })
 }
}
