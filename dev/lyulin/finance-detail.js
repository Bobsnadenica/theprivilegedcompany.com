import {execution,projectTerms} from '../public-money/execution.js'
import {designDetails} from '../public-money/designs.js'
import {labels,fields,docs,sources,ids,date,sum} from '../public-money/model.js'
import {projectEvidence} from '../public-money/projects.js'
import {draft,mailURL} from '../public-money/audit.js'
import {residentLabel,priceReview} from './resident.js'

const labelsEN={
 ledger:'Transfers at this location',site:'Site transfers',contract:'Linked transfers',
 metro:'Land transfers',project:'Project transfers'
}
const labelsBG={
 ledger:'Преводи за мястото',site:'Преводи за обекта',contract:'Свързани преводи',
 metro:'Преводи за имоти',project:'Преводи за проекта'
}
const statement={
 ledger:['The payer’s address may differ from the work site.','Адресът може да е на платеца.'],
 site:['Matched by site name in the payment record.','Връзка по име на обекта в основанието.'],
 metro:['Includes internal transfers. Final payments to owners are unconfirmed. Construction contracts have separate records.',
  'Включени са вътрешни преводи. Окончателното плащане на собствениците не е потвърдено. Строителните договори са отделни.'],
 project:['Linked by project code or a verified contract. The grant disbursed covers the whole project and can overlap these transfers.',
  'Връзката е по проектен код или проверен договор. Изплатеното финансиране е за целия проект и може да се припокрива с тези преводи.']
}
const checksEN={
 'repair-349':'Three transfers cite contract 349. What is the basis for the additional toilet repair invoice?',
 'date-89':'Contract 89 has two dates. Which one is the signing date?',
 'school-33':'Two sources show different STEM project totals. Which version is current?'
}
const checkText=issue=>checksEN[issue.key]||(issue.key.startsWith('round-')?
 'Could currency rounding explain the one-cent difference?' :
 'The signed contract and treasury transfer have different numbers. Which contract does the payment belong to?')

function add(parent,tag,text,cls){
 const el=document.createElement(tag)
 if(text!=null)el.textContent=text
 if(cls)el.className='finance-'+cls
 parent.append(el)
 return el
}
function link(parent,href,title){
 if(!href||!/^https:\/\/|^\/share\/public-money\/|^mailto:/.test(href))return
 const a=add(parent,'a',title+(href.startsWith('mailto:')?'':' ↗'))
 a.href=href
 if(!href.startsWith('mailto:')){
  a.target='_blank'
  a.rel='noopener noreferrer'
 }
 return a
}
const auditURL=id=>'/share/public-money/?id='+encodeURIComponent(id)
function fold(parent,label){
 const d=add(parent,'details')
 add(d,'summary',label)
 return d
}
function pair(parent,key,value,cls){
 if(value==null||value==='')return
 const line=add(parent,'div',null,'pair')
 add(line,'span',key)
 add(line,'b',value,cls)
}
function note(parent,text){
 if(text)add(parent,'div',text,'note')
}
function money(n,bg){
 return n.toLocaleString(bg?'bg-BG':'en-IE',{useGrouping:'always',minimumFractionDigits:2,maximumFractionDigits:2})+' €'
}

// Use the reviewed purpose even when the transfer was opened through a
// ledger rather than its related project. No raw bank memos are displayed.
export function purpose(t){
 const label=projectEvidence(t).group?.site?.[t.id]||t.title
 return t.metroInternal?'Вътрешен превод · '+label:label
}

export function period(list){
 if(!list.length)return ''
 const dates=list.map(t=>t.date).sort()
 return dates[0]===dates.at(-1)?date(dates[0]):date(dates[0])+' – '+date(dates.at(-1))
}

export function renderTransfers(parent,items,{bg=true,requestedId,expandOne=false,showPayer=false}={}){
 const tr=(en,bul)=>bg?bul:en
 const sorted=items.slice().sort((a,b)=>Number(b.id===requestedId)-Number(a.id===requestedId))
 for(const t of sorted){
  const item=add(parent,'details',null,'payment')
  const summary=add(item,'summary')
  const head=add(summary,'span')
  add(head,'b',t.company||tr('Recipient not displayed','Името на получателя не е показано'))
  add(head,'strong',money(sum([t],'paid'),bg))
  const caption=add(summary,'span')
  add(caption,'time',date(t.date)).dateTime=t.date
  add(caption,'span',purpose(t))
  if(showPayer)add(summary,'span',tr('Payer · ','Платец · ')+t.authority)
  item.dataset.payment=t.id
  const show=()=>{
   if(!item.open||item.childElementCount>1)return
   const details=add(item,'div',null,'evidence')
   if(t.title!==purpose(t))add(details,'b',t.title)
   if(!t.metroInternal)add(details,'div',residentLabel({paid:sum([t],'paid')}),'resident')
   if(!showPayer)pair(details,tr('Payer','Наредител'),t.authority)
   pair(details,tr('Contract','Договор'),t.contract)
   pair(details,tr('Invoice','Фактура'),[t.invoice,t.invoiceDate&&date(t.invoiceDate)].filter(Boolean).join(' · '))
   pair(details,tr('Parcel','Имот'),t.metroParcel)
   pair(details,tr('Area','Площ'),t.metroArea&&t.metroArea+' m²')
   if(t.metroInternal)note(details,tr('Internal transfer','Вътрешен превод'))
   note(details,t.note)
   note(details,t.ref)
   const links=add(details,'div',null,'links')
   link(links,sources[t.source].url,tr('Treasury source','СЕБРА'))
   if(t.institution){
    const ref=sources[t.institution]
    note(details,'Адрес на наредителя. Мястото на изпълнение може да е друго.')
    link(links,ref.url,'Документ за имота')
    link(links,ref.locationUrl,'Кадастър')
   }
   link(links,auditURL(t.id),tr('Payment record','Запис на превода'))
  }
  item.addEventListener('toggle',show)
  if(requestedId===t.id||expandOne&&items.length===1){
   item.open=true
   if(requestedId===t.id){
    item.classList.add('finance-selected')
    add(head,'small',tr('Selected transfer','Избран превод'))
   }
   show()
  }
 }
}

// All labels come from fixed UI strings or text nodes. The register keeps
// Bulgarian titles, company names and source quotations as documented.
export function showDetail(host,p,bg,requestedId,{amountNames,kindNames,euros}){
 const tr=(en,bul)=>bg?bul:en
 const root=document.createElement('article')
 root.className='finance-record'
 host.replaceChildren(root)
 const r=p.record
 const g=r&&projectEvidence(r).group
 const fmt=n=>money(n,bg)
 const year=r?r.year:[...new Set(p.payments.map(t=>t.year))].sort().join('–')
 const category=tr(kindNames[p.kind],labels[p.kind]||'Преводи от СЕБРА')
 add(root,'small',[year,category].join(' · '),'eyeline')
 add(root,'h3',tr(p.en,p.bg))
 if(!bg&&r)add(root,'div',r.title,'note').setAttribute('translate','no')
 if(r)add(root,'div',[r.place,r.micro&&tr('Lyulin ','Люлин ')+r.micro,r.status].filter(Boolean).join(' · '),'meta')

 if(r){
  const work=execution(r,g)
  root.insertAdjacentHTML('beforeend',projectTerms(work))
  if(work.contract===r){
   const key=r.amended!=null?'amended':'agreed'
   pair(root,[(r.amended!=null?'След анекс':'Договорено'),r.vat].filter(Boolean).join(' · '),fmt(euros(r,key)),'value')
  }
 }
 const total=add(root,'div',null,'total')
 if(p.paid!=null){
  add(total,'span',(bg?labelsBG:labelsEN)[p.scope]+' · '+p.payments.length)
  const amounts=add(total,'div',null,'amounts')
  add(amounts,'strong',fmt(p.paid))
  add(amounts,'span',residentLabel(p),'resident')
  add(total,'div',period(p.payments),'period')
  if(statement[p.scope])note(total,tr(...statement[p.scope]))
 }else{
  add(total,'strong',tr('No verified transfer','Без потвърден превод'),'unknown')
 }
 const review=priceReview(p)
 if(review?.childElementCount)total.after(review)
 if(r){
  const values=add(root,'div',null,'metrics')
  const shown=r.contract&&r.agreed!=null?(r.amended!=null?'amended':'agreed'):''
  for(const key of Object.keys(fields))if(key!==shown&&r[key]!=null){
   pair(values,tr(amountNames[key],fields[key]),fmt(euros(r,key)),'value')
  }
  if(!values.childElementCount&&!shown)note(values,tr('No separate price is listed for this item.','В документа липсва отделна цена за тази позиция.'))
  if(r.grantPaid!=null&&p.paid==null)note(values,tr(
   'The grant figure covers the whole project. Payments to suppliers have not been verified.',
   'Финансирането е за целия проект. Няма потвърдена разбивка на преводите към изпълнители.'))
  if(r.design)root.append(designDetails(r.design))
  const basic=add(root,'div',null,'facts')
  const award=['schoolDeal','award'].includes(r.type)
  pair(basic,award?tr('Contracting authority','Възложител'):tr('Organisation','Организация'),r.authority)
  pair(basic,tr('Contractor','Изпълнител'),r.company||(r.contract?tr('Unspecified','Не е посочен'):null))
  pair(basic,tr('Company ID','ЕИК'),r.eik)
  pair(basic,tr('Contract','Договор'),[r.dossier?.local,r.contract].filter(Boolean).join(' · '))
  if(r.date)pair(basic,r.contract?tr('Contract date','Дата на договора'):tr('Document date','Дата на документа'),date(r.date))
  pair(basic,tr('VAT','ДДС'),!bg&&r.vat?({'без ДДС':'Excluded','с ДДС':'Included'}[r.vat]||r.vat):r.vat)
 }

 function inquiry(parent,record,issue){
  const {to,subject,body}=draft(record,issue)
  link(parent,mailURL(to,subject,body),tr('Draft an enquiry','Поискай справка'))
  note(parent,tr('Email draft in Bulgarian to ','Чернова на писмо до ')+to.email)
 }
 for(const issue of p.flags){
  const box=add(root,'section',null,'warning')
  add(box,'b',tr('Documents differ',issue.title))
  for(const [label,value] of [issue.left,issue.right])pair(box,label,value)
  note(box,tr(checkText(issue),issue.question))
  note(box,tr('A discrepancy alone does not establish wrongdoing.','Разликата сама по себе си не доказва нарушение.'))
  const proof=add(box,'div',null,'links')
  for(const [url,name] of issue.proof)link(proof,url,name)
  if(!r)link(proof,auditURL(issue.recordIds[0]),tr('Check this record','Отвори записа'))
  inquiry(box,r||ids[issue.recordIds[0]],issue)
 }

 const timeline=(parent,items)=>renderTransfers(parent,items,{bg,requestedId,expandOne:true})
 if(p.payments.length){
  const transfers=add(root,'section',null,'transfers')
  add(transfers,'h4',tr('Transfers by settlement date','На кого и за какво'))
  const events=add(transfers,'div',null,'events')
  if(p.payments.length>1){
   // Bucket only the currently displayed evidence. Periods with no matching
   // row stay empty rather than being presented as zero expenditure.
   const byMonth=new Map()
   for(const t of p.payments){
    const key=t.date.slice(0,7)
    if(!byMonth.has(key))byMonth.set(key,[])
    byMonth.get(key).push(t)
   }
   const periods=[...byMonth.keys()].sort()
   const month=key=>Number(key.slice(0,4))*12+Number(key.slice(-2))-1
   const first=month(periods[0]),end=month(periods.at(-1))
   let selected=''
   const chart=add(transfers,'div',null,'months')
   if(p.kind==='ledger'||p.payments.length>6)events.before(chart)
   const range=add(chart,'div',null,'range')
   const bars=add(chart,'div',null,'bars')
   const label=add(chart,'div',null,'note')
   label.setAttribute('role','status')
   const total=key=>sum(byMonth.get(key),'paid')
   const max=Math.max(.01,...periods.map(k=>Math.abs(total(k))))
   const format=key=>key.slice(-2)+'.'+key.slice(0,4)
   add(range,'span',format(periods[0]))
   add(range,'span',tr('By month','По месеци'))
   add(range,'span',format(periods.at(-1)))
   const plot=()=>{
    for(const b of bars.querySelectorAll('button'))b.setAttribute('aria-pressed',String(selected===b.dataset.month))
    const filters=search?.value.toLowerCase().trim().split(/\s+/).filter(Boolean)||[]
    const matches=(selected?byMonth.get(selected):p.payments).filter(t=>{
     const text=[t.search,purpose(t),fmt(euros(t,'paid')),date(t.date),t.id].join(' ').toLowerCase()
     return filters.every(word=>text.includes(word))
    })
    label.textContent=(!selected&&!filters.length)?tr('Choose a bar to see that month’s transfers.','Избери колона, за да видиш преводите за месеца.'):
     (selected?format(selected)+' · ':'')+(matches.length?matches.length+(matches.length===1?tr(' transfer · ',' превод · '):tr(' transfers · ',' превода · '))+fmt(sum(matches,'paid')):tr('No match','Няма съвпадения'))
    if((selected||filters.length)&&matches.length){
     const share=residentLabel({paid:sum(matches,'paid'),payments:matches})
     if(share)add(label,'div',share,'resident')
    }
    // The selected month or linked invoice at a school may concern a different project.
    if(review?.dataset.transfer){
     const focus=selected||filters.length?matches:p.payments.filter(t=>t.id===requestedId)
     review.hidden=!!(selected||filters.length||focus.length)&&!focus.some(t=>t.id===review.dataset.transfer)
    }
    events.replaceChildren();events.scrollTop=0;timeline(events,matches)
   }
   for(let i=first;i<=end;i++){
    const key=Math.floor(i/12)+'-'+String(1+i%12).padStart(2,'0')
    if(!byMonth.has(key)){add(bars,'span');continue}
    const b=add(bars,'button')
    b.type='button';b.dataset.month=key
    b.title=b.ariaLabel=format(key)+' · '+fmt(total(key))
    b.style.setProperty('--value',Math.max(4,Math.abs(total(key))/max*100)+'%')
    b.onclick=()=>{selected=selected===key?'':key;plot()}
   }
   const search=p.payments.length>6?document.createElement('input'):null
   if(search){
   search.className='finance-search'
   search.type='search'
   search.placeholder=tr('Payee, date or invoice','Получател, дата или фактура')
   search.setAttribute('aria-label',search.placeholder)
   events.before(search)
   search.addEventListener('input',plot)
   events.tabIndex=0
   events.setAttribute('role','region')
   events.setAttribute('aria-label',tr('Payment list','Списък на плащанията'))
   }
   plot()
  }else timeline(events,p.payments)
  note(transfers,tr('SEBRA · January 2025 – September 2026. The total covers the full list before filtering.',
   'Извадки от СЕБРА за януари 2025 – септември 2026 г. Общата сума е за всички преводи преди филтриране.'))
  // Small sets fit under the total. Keep the searchable chart for larger
  // ledgers and keep deep links to a selected transfer easy to find.
  if(p.payments.length<=6||requestedId&&p.payments.some(t=>t.id===requestedId)){
   total.after(transfers)
  }
 }
 if(!r)return
 const purchase=r.dossier||r.match
 if(purchase){
  const block=fold(root,tr('How the payment was checked','Проверка по документи'))
  note(block,purchase.note)
  link(block,sources[purchase.source].url,purchase.ref)
 }
 const comparisons=[...new Set([...(r.match?.comparison||[]).map(id=>ids[id]),...(g?.compare||[]),...(r.dossier?.conflicts||[]).map(id=>ids[id])])]
 if(comparisons.length){
  const d=fold(root,tr('Unconfirmed matches','Само за сравнение')+' · '+comparisons.length)
  note(d,tr('These transfers are excluded from the total. Their link to this record is unconfirmed.',
   'Тези преводи са изключени от сбора. Връзката им с документа не е потвърдена.'))
  timeline(d,comparisons)
 }
 if(r.bills?.length){
  const bills=fold(root,tr('Itemised costs','Разбивка на цената')+' · '+r.bills.reduce((n,b)=>n+b.lines.length,0))
  for(const b of r.bills){
   const bill=fold(bills,b.title+(b.total!=null?' · '+fmt(b.total):''))
   note(bill,b.note)
   link(bill,sources[b.source].url,b.ref)
   bill.addEventListener('toggle',()=>{
    if(!bill.open||bill.querySelector('.finance-pair'))return
    for(const line of b.lines)pair(bill,line.label,fmt(line.eur))
   })
  }
 }
 const more=fold(root,tr('Document details','Данни за документа'))
 pair(more,tr('Public procurement','Обществена поръчка'),r.order)
 pair(more,tr('Project code','Код на проекта'),r.projectId)
 pair(more,tr('School ID','ЕИК на училището'),r.schoolEik)
 pair(more,tr('Funding','Финансиране'),r.funding)
 pair(more,tr('Address','Адрес'),r.address||r.point[4])
 pair(more,tr('Bids','Оферти'),r.offers)
 pair(more,tr('Votes','Гласове'),r.votes)
 pair(more,tr('Quantity','Количество'),r.quantity)
 for(const [key,label] of [['start',tr('Start','Начало')],['end',tr('Planned end','Планиран край')],['plannedEnd',tr('Planned end','Планиран край')],['completedOn',tr('Completed','Приключване')],['amendedDate',tr('Amendment','Анекс')]]){
  if(r[key])pair(more,label,date(r[key]))
 }
 for(const contract of r.grantContracts||[])pair(more,contract.code,date(contract.date))
 note(more,r.note)
 const others=g?.records.filter(x=>x!==r)||[]
 if(others.length){
  const records=fold(root,tr('Related records','Свързани записи')+' · '+others.length)
  for(const other of others)link(records,auditURL(other.id),other.year+' · '+other.title)
 }
 const src=sources[r.source],permit=sources[r.permit]
 add(root,'h4',tr('Sources','Източници'))
 const links=add(root,'div',null,'links')
 link(links,auditURL(r.id),tr('Full register entry','Целият запис в регистъра'))
 for(const url of docs(r))link(links,url,new URL(url).hostname.replace(/^www\./,''))
 if(permit){
  link(links,permit.url,permit.title)
  link(links,permit.secondary,tr('Parcel map','Карта на имота'))
 }
 note(root,src.org+' · '+r.ref)
 note(root,tr('Checked on ','Проверено на ')+date(src.accessed))
 if(!p.flags.length)inquiry(root,r)
}
