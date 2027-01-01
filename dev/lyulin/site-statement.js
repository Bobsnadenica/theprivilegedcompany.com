import {execution} from '../public-money/execution.js'
import {money,sum,date} from '../public-money/model.js'
import {period,purpose,renderTransfers} from './finance-detail.js?v=parks1'
import {residentLabel,priceReview} from './resident.js'

// Different reports, tenders and the ledger can reference the same row.
// Never infer that a project-wide transfer was spent at this particular pin.
// The separately mapped metro case includes land transfers and internal moves.
export function siteTransfers(site){
 const unique=new Map()
 for(const p of site.items)for(const t of p.payments){
  if(t.paid==null||!t.id)continue
  if(p.kind==='ledger'||t.point?.[2]===site.id||p.scope==='metro'&&t.metroParcel)unique.set(t.id,t)
 }
 return [...unique.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))
}

export function figures(list){
 const payers=[...new Set(list.map(t=>t.authority).filter(Boolean))]
 const internal=list.filter(t=>t.metroInternal)
 return {
  total:sum(list,'paid'),period:period(list),count:list.length,
  payers,
  internal:sum(internal,'paid')
 }
}
const add=(parent,tag,cls,label)=>{
 const e=document.createElement(tag)
 if(cls)e.className=cls
 if(label!=null)e.textContent=label
 parent.append(e)
 return e
}
const count=n=>n===1?'1 превод':n+' превода'
const key=s=>s.toLocaleLowerCase('bg').replace(/[^\p{L}\p{N}]+/gu,'')

export function showStatement(sheet,site,open){
 const rows=siteTransfers(site)
 const wrap=add(sheet,'section','finance-record site-statement')
 wrap.ariaLabel='Плащания за '+site.place
 if(!rows.length){
  const box=add(wrap,'div','statement-total unknown')
  add(box,'b','','Без потвърден превод')
  return
 }
 // Only describe an individual works contract for a reviewed site match.
 const deals=site.items.filter(p=>p.scope==='site'&&p.record?.contract&&p.amount!=null)
 if(deals.length===1){
  const deal=deals[0]
  const work=execution(deal.record)
  const button=add(wrap,'button','statement-deal')
  const price=add(button,'span','')
  add(price,'span','',[deal.record.amended!=null?'След анекс':'Договорено',deal.record.vat].filter(Boolean).join(' · '))
  add(price,'b','',money(deal.amount)+' ›')
  const milestone=work.notice?'Започнат строеж':work.stage
  const term=work.plannedEnd?'План до '+date(work.plannedEnd):work.term
  add(button,'small','',[milestone,term].filter(Boolean).join(' · '))
  button.onclick=()=>open({site,item:deal})
 }
 const box=add(wrap,'div','statement-total')
 box.setAttribute('role','status')
 box.setAttribute('aria-atomic','true')
 const years=[...new Set(rows.map(t=>t.date.slice(0,4)))]
 let year='',recipient='',query=''
 const controls=add(wrap,'div','statement-filters')
 if(years.length>1){
  const buttons=add(controls,'div','statement-years')
  buttons.setAttribute('role','group');buttons.ariaLabel='Година на плащане'
  for(const y of ['',...years]){
   const b=add(buttons,'button','',y||'Всички години')
   b.dataset.year=y
   b.onclick=()=>{year=y;draw()}
  }
 }
 if(rows.length>6){
  const select=add(controls,'select','statement-payee')
  select.ariaLabel='Получател'
  select.append(new Option('Всички получатели',''))
  const names=[...new Set(rows.map(t=>t.company).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'bg'))
  for(const name of names)select.append(new Option(name,name))
  if(rows.some(t=>!t.company))select.append(new Option('Без посочено име','?'))
  select.onchange=()=>{recipient=select.value;draw()}
  const search=add(controls,'input','finance-search')
  search.type='search';search.placeholder='За какво, дата или фактура';search.ariaLabel=search.placeholder
  search.oninput=()=>{query=key(search.value);draw()}
 }
 const heading=add(wrap,'div','statement-heading')
 add(heading,'h3','','На кого и за какво')
 const ledger=site.items.find(p=>p.kind==='ledger')
 if(ledger)add(heading,'button','','По месеци ›').onclick=()=>open({site,item:ledger})
 const list=add(wrap,'div','statement-list')
 const more=add(wrap,'button','pill statement-more')
 const review=add(wrap,'div','')
 const institutional=rows.some(t=>t.type==='school'||t.type==='social')
 const metro=site.items.some(p=>p.scope==='metro')
 add(wrap,'div','statement-note','Източник · СЕБРА, януари 2025 – септември 2026 г.')
 function draw(){
  for(const b of controls.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.year===year))
  const selected=rows.filter(t=>(!year||t.date.startsWith(year))&&
   (!recipient||(t.company||'?')===recipient)&&
   (!query||key([purpose(t),t.title,t.company,t.authority,t.invoice,t.contract,date(t.date)].join(' ')).includes(query)))
  const stats=figures(selected)
  box.replaceChildren()
  review.replaceChildren()
  const label=add(box,'div','statement-caption')
  add(label,'span','',year?'Преведено през '+year+' г.':recipient||query?'Избрани преводи':'Общо преведено')
  add(label,'span','',count(stats.count))
  if(stats.count){
   const record={paid:stats.total,payments:selected,scope:metro?'metro':'ledger'}
   const amounts=add(box,'div','resident-amounts')
   add(amounts,'strong','statement-amount',money(stats.total))
   add(amounts,'span','resident-share',residentLabel(record))
   add(box,'div','statement-dates',stats.period)
   if(stats.payers.length===1)add(box,'div','statement-payer','Платец · '+stats.payers[0])
   if(stats.payers.length>1)add(box,'div','statement-payer','Платци · '+stats.payers.length)
   if(stats.internal!=null)add(box,'div','statement-payer','От тях вътрешни преводи · '+money(stats.internal))
   if(metro)add(box,'div','statement-payer','Няма потвърждение колко са получили собствениците на имотите.')
   if(institutional)add(box,'div','statement-payer','Адресът може да е на платеца. Дейностите може да са извършени другаде.')
   const analysis=priceReview(record)
   review.append(analysis)
   if(analysis.querySelector('.hall-prices')){
    const comment=analysis.querySelector('aside')
    comment.tabIndex=-1
    const jump=add(box,'button','statement-analysis','Скъпа ли е залата? · AI коментар ↓')
    jump.onclick=()=>{
     comment.focus({preventScroll:true})
     comment.scrollIntoView({block:'start'})
    }
   }
  }else add(box,'div','statement-empty','Няма съвпадения. Промени избора или търсенето.')
  list.replaceChildren()
  let offset=0
  function page(){
   const batch=selected.slice(offset,offset+6)
   renderTransfers(list,batch,{showPayer:stats.payers.length>1})
   offset+=batch.length
   more.hidden=offset>=selected.length
   more.textContent='Още преводи · '+(selected.length-offset)
  }
  more.onclick=()=>{
   const first=offset
   page()
   list.children[first]?.querySelector('summary')?.focus({preventScroll:true})
  }
  page()
 }
 draw()
}
