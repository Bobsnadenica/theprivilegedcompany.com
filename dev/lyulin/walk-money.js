import {money} from '../public-money/model.js'
import {residentLabel} from './resident.js'
import {colors} from './sites.js?v=links51'
import {dist} from './world.js'
import {bg,t} from './language.js?v=links51'

const kinds={
 award:'Обществена поръчка',schoolDeal:'Училищен договор',notice:'Процедура',
 ledger:'СЕБРА',decision:'Общински съвет',capital:'Капиталови разходи',report:'Районен отчет',
 schoolGrant:'Финансиране',program:'Инвестиционна програма',project:'Европейски проект',
 civic:'Граждански бюджет',metroLand:'Терени за метрото'
}
const scopes={
 contract:'Преводи по договора',site:'Преводи за обекта',ledger:'Преводи',metro:'Преводи за имоти',project:'Преводи по проекта'
}
export function nearbySite(sites,p,last,selected){
 let best,meters=Infinity
 for(const s of sites){
  if(!s.pin)continue
  const d=dist(s.pin,p)
  if(d<meters){meters=d;best=s}
  if(s.hall){
   const gap=dist(s.hall.pin,p)
   if(gap<meters){meters=gap;best=s.hall}
  }
 }
 // Preserve a deliberate visit, then use a small deadband at the midpoint.
 if(selected?.visit&&dist(p,selected.visit)<3)return selected
 return last?.pin&&dist(p,last.pin)<meters+3?last:best
}

// Never add rows at the same address. Procurement, site evidence and the
// payer's ledger may all describe the very same transfer.
export function headline(site){
 if(site.funding?.primary)return site.funding.primary.item
 const priority=p=>(p.level==='check'?32:0)+(p.paid!=null?16:0)+
  (p.kind==='award'||p.kind==='schoolDeal'?8:0)+(p.amount!=null?4:0)+(p.kind!=='ledger'?2:0)
 return site.items.reduce((a,b)=>priority(a)>=priority(b)?a:b)
}
export function spendingLines(p,hall=false){
 if(p.archiveKey)return p.lines
 if(hall&&p.id==='c-317967-context'&&p.record?.bills?.[0]?.total>0){
  return {heading:'56. СУ · Договор C109553',title:'Многофункционална спортна зала',
   amount:money(p.record.bills[0].total),label:'Първоначална цена · без ДДС',
   transfer:'Платено по договора · няма потвърдена сума',paid:'',check:true,
   note:'Договор и анекси · '+p.record.dossier.local,marker:'Договор преди анексите'}
 }
 const years=[...new Set(p.payments.map(t=>t.year))].sort().join('–')
 const amount=p.amount==null?'':money(p.amount)
 const paid=p.paid==null?'':money(p.paid)
 const measure=bg?p.amountLabel.bg:p.amountLabel.en||p.amountLabel.bg
 const label=[measure,p.record?.vat].filter(Boolean).join(' · ')
 const kind=kinds[p.kind]||'Документ'
 const title=p.kind==='ledger'?p.payments.length+(p.payments.length===1?' превод':' превода')+' за този адрес':bg?p.bg:p.en||p.bg
 const heading=kind+(p.kind==='ledger'?'':' · '+p.year)
 const transfer=paid?scopes[p.scope]+' · '+years:'Без потвърден превод'
 const note=p.scope==='metro'?'За имоти, включително вътрешни преводи':
  p.kind==='ledger'?'Адресът може да е само на платеца':
  p.company?(p.kind==='award'||p.kind==='schoolDeal'?'Изпълнител · ':'')+p.company:p.record?.status||''
 const marker=paid?(p.scope==='metro'?'Терени':p.scope==='ledger'?'СЕБРА':'Преводи')+' · '+paid:
  amount?measure+' · '+amount:'Без отделна сума'
 return {heading,title,note,paid,amount,label,transfer,marker,check:p.level==='check'}
}

export function streetCard(root,open,visit){
 const get=name=>root.querySelector('[data-'+name+']')
 const detail=get('file'),next=get('next'),jump=get('jump'),toggle=get('fold')
 let site,record,ordered
 const set=(key,v)=>{
  const el=get(key)
  v=t(v)
  if(el.textContent!==v)el.textContent=v
 }
 function paint(){
  const p=record,info=spendingLines(p,site.sportsHall)
  root.style.setProperty('--pin',colors[p.level])
  root.dataset.id=p.id
  set('kind',info.heading)
  set('flag',info.check?'За проверка':'')
  set('title',info.title)
  set('note',info.note)
  set('doc',info.amount?info.label:info.paid?'':'Без отделна сума')
  set('amount',info.amount)
  set('scope',info.transfer)
  set('paid',info.paid)
  set('resident',residentLabel(p))
  get('doc').parentNode.hidden=!info.amount&&!!info.paid
  set('all',site.sportsHall?'Всички записи на 56. СУ':site.items.some(p=>p.paid!=null)?'Виж плащанията':'Документи')
  set('position',(ordered.indexOf(p)+1)+' / '+ordered.length+'  ›')
  next.hidden=ordered.length===1
  detail.ariaLabel='Досие и източници · '+site.place+' · '+info.title
  detail.title=info.title+' · '+info.note
 }
 next.onclick=()=>{
  record=ordered[(ordered.indexOf(record)+1)%ordered.length]
  paint()
 }
 detail.onclick=()=>open(site,record)
 get('all').onclick=()=>open(site)
 jump.onclick=()=>visit(site,record)
 toggle.onclick=()=>{
  const folded=root.classList.toggle('folded')
  toggle.setAttribute('aria-expanded',String(!folded))
  toggle.ariaLabel=folded?'Покажи сумите':'Скрий сумите'
 }
 return (nearest,p,context,preferred)=>{
  const hidden=!nearest||p.type!=='foot'
  if(hidden!==root.hidden)root.hidden=hidden
  if(root.hidden){site=null;return}
  if(site!==nearest||preferred&&record!==preferred){
   site=nearest
   record=preferred&&(preferred.archiveKey||site.items.includes(preferred))?preferred:headline(site)
   const list=site.sportsHall?site.items.filter(p=>p.id==='b77'||p.id==='c-317967-context'):site.items
   ordered=[record,...list.filter(r=>r.id!==record.id)]
   paint()
  }
  const d=Math.round(dist(p,site.pin))
  if(jump.hidden!==(d<60||!site.visit))jump.hidden=d<60||!site.visit
  set('where',context?site.place+' · '+d+' м':'')
 }
}
