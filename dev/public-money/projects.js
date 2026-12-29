import {execution,projectTerms} from './execution.js'
import {$,esc,link,jump,ids,rows,sources,money,date,curFor,fields,docs,sum,labels} from './model.js'
import {badge} from './audit.js'

// Each group is a reading aid. It is never a new ledger row. A verified site
// does not establish a contract number, even when the recipient also matches.
// Links between the adopted and revised 2025 budgets use the same object,
// never a whole programme split among several rows.
export const revisions=[
 ['b77','56'],['b173','trolley'],['b17','garden'],['b2','47'],['b82','access33'],
 ['b163','park2'],['b172','interchange'],['b171','sport3'],['b165','park'],
 ['b30','video'],['b1','79'],['b0','33'],['b162','park6'],['b5','yard79'],['b142','41']
].map(([id,k])=>[id,'d-475-'+k])
const groups=[
 ...revisions.filter(([id])=>id!=='b17').map(([id,orig])=>id==='b77'?[id,orig,'d-202-56']:[id,orig]),
 ['b164','d-475-957'],['d-904','d-202-vehicle','d-727-vehicle'],
 ['c-538268','b17','r-garden','d-475-garden','d-202-request','d-202-garden','d-727-garden','d-952-garden'],
 ['c-478421','d-475-64','d-202-64','d-727-64','d-952-64'],
 ['c-453574','b169','r-op25-1287','r-op26-1287'],
 ['b167','d-727','d-727-parking','d-952-parking'],
 ['eu-p-3001','c-466555-1'],['eu-p-3032','c-466555-2'],
 ['c-436483','b181'],['c-571290','r-play-234'],
 ['c-550545','c-518038'],['c-617339','c-596867'],
 ['b4','d-129-96','civic-266'],['b158','r-cross','civic-237'],['b19','b21'],
 ['d-477','d-477-estimate'],['d-1111','d-483'],
 ...[1,3,5,7,8,9,10,11,12,13].map((n,i)=>['c-616925-'+(i+1),'d-306-'+n])
]
const sites={
 'c-538268':{'p-254-142739':'Аванс','p-262-101004':'Надзор','p-263-77407':'Инвеститорски контрол'},
 'c-478421':{'p-254-142744':'Аванс','p-254-142796':'Строителни работи','p-263-77397':'Строителни работи'},
 b0:{'p-254-142795':'Проект за енергийна ефективност'},
 b168:{'p-254-142771':'Проектиране на парка'}
}
const comparisons={
 b77:['p-253-80392','p-254-142722'],
 'c-546420':['p-263-77394'],
 'c-546188':['p-262-101010'],
 'c-453574':['p-254-142781']
}
// Договори → Публикувани документи, с. 1–2. Номер, дата и изпълнител.
// Each payment is also part of a STEM project. Count it once at project level.
export const school={
 'eu-c214956':'p-254-145118',
 'eu-c214953':'p-254-145119',
 'eu-c214949':'p-254-145120'
}
const fold=x=>x.toLowerCase().replace(/(дг|су|оу|бл)(?=\d)/g,'$1 ').replace(/[„“"№.·,()\s-]+/g,' ').trim()
const lineText=x=>x.label+' '+money(x.eur)+' '+x.eur
const byRow=new Map(),exact=new Map(),directory=[]
const byDate=(a,b)=>a.date.localeCompare(b.date)
const listOf=keys=>keys.map(id=>ids[id]).filter(Boolean)
function build(){
 if(directory.length||!rows.length)return
 const manual=new Map(groups.flatMap(g=>g.map(id=>[id,g[0]])))
 const bins=new Map()
 for(const r of rows){
  if(r.type==='shared'||r.month&&!r.projectId&&!r.metroParcel)continue
  const project=r.projectId||ids[school[r.id]]?.projectId
  const key=r.metroParcel?'metro-extension':manual.get(r.id)||project||r.id
  if(!bins.has(key))bins.set(key,{records:[],paid:[],received:[],compare:[],key})
  const g=bins.get(key)
  if(!r.month)g.records.push(r)
  else if(r.received!=null)g.received.push(r)
  else if(r.paid!=null)g.paid.push(r)
 }
 for(const g of bins.values()){
  const {records,key}=g
  records.sort((a,b)=>Number(b.id===key)-Number(a.id===key)||b.year-a.year)
  for(const r of records){
   const transfers=listOf(school[r.id]?[school[r.id]]:r.dossier?.payments||r.match?.payments||[])
   if(transfers.length){
    exact.set(r,transfers)
    // A linked contract may cover multiple sources of funding. Only count
    // transfers explicitly bearing the project code in school project totals.
    if(!r.match?.projectId)g.paid.push(...transfers)
    for(const t of transfers)byRow.set(t,g)
   }
  }
  g.site=sites[key]
  g.paid=[...new Set([...g.paid,...listOf(Object.keys(g.site||{}))])].sort(byDate)
  g.received.sort(byDate)
  g.compare=listOf(comparisons[key]||[])
  g.metro=key==='metro-extension'
  g.grant=records.find(r=>r.type==='schoolGrant')
  g.lead=g.grant||records[0]
  if(g.grant?.id.startsWith('stem-')){
   g.unassigned=rows.filter(t=>t.stemSchool===parseInt(g.grant.authority))
  }
  if(!g.lead)continue
  g.title=g.lead.title
  g.all=[...records,...g.paid,...g.received]
  g.billed=records.find(r=>r.bills?.length)
  g.flag=g.all.find(r=>r.flags?.length)
  g.index=fold([g.title,...(g.unassigned||[]).map(t=>t.search),...g.all.flatMap(r=>[r.search,r.id,r.micro?'Люлин '+r.micro:'',...(r.bills||[]).flatMap(b=>b.lines.map(lineText))])].join(' '))
  g.hasPayment=!!g.paid.length
  for(const r of g.all)byRow.set(r,g)
  directory.push(g)
 }
 const rank=g=>Number(!!g.paid.length)*10+Number(!!g.billed)*4+Number(!!g.flag)*2+Number(!!g.received.length)
 directory.sort((a,b)=>rank(b)-rank(a)||b.lead.year-a.lead.year||a.title.localeCompare(b.title,'bg'))
}
// Share the directory's reviewed matches with the street view. Its caller
// must keep site transfers, contract transfers and comparisons separate.
export function projectEvidence(r){
 build()
 return {group:byRow.get(r),direct:exact.get(r)}
}
function status(text,value,id){
 const amount=id?jump(id,value):esc(value)
 return `<span class="pj-status${value?' pj-known':''}">${esc(text)}${value?' <strong>'+amount+'</strong>':''}</span>`
}
function paidLabel(g,r,detailId){
 if(r?.type==='shared')return status('Делът на „Люлин“ е неизвестен')
 const direct=exact.get(r)
 if(r?.match&&!direct)return status('Без потвърден превод по договора')
 if(direct||g?.paid.length){
  const heading=r?.match?'Свързани преводи':direct?'Платено по договора':g.metro?'Преводи за имоти':g.grant?'Преводи по проектен код или договор':g.site?'Платено за обекта':'Платено по договора'
  return status(heading,money(sum(direct||g.paid,'paid')),detailId)
 }
 if(r?.grantPaid!=null&&!g?.received.length)return status('Изплатено финансиране',money(r.grantPaid,r.currency),detailId)
 if(g?.received.length)return status('Получено от района',money(sum(g.received,'received')),detailId)
 return status('Без потвърден превод')
}
export function paidStatus(r){
 build()
 if(r.month){
  if(r.received!=null)return status('Входящ превод')
  if(r.schoolMatch)return status('Връзка с договор')
  if(r.signed||Object.values(school).includes(r.id))return status('Проверен договор')
  if(r.differentNumber)return status('Различен номер на договор')
  return ''
 }
 return paidLabel(byRow.get(r),r)
}
function amount(r){
 const k=r.type==='project'?'projectTotal':r.key
 if(!k)return ''
 return `<span>${esc(fields[k])} <strong>${money(r[k],curFor(r,k))}</strong>${r.vat?' '+esc(r.vat):''}</span>`
}
function recordLinks(list){
 return list.map(r=>`<div class="pj-ref"><div>${jump(r.id,r.title)} ${badge(r)}<small>${r.year} · ${esc(labels[r.type])}</small></div>${amount(r)}</div>`).join('')
}
function paymentLinks(list,g){
 return list.map(t=>{
  const k=t.received!=null?'received':'paid'
  const what=(g.site?.[t.id]||t.title)+(t.metroInternal?' · вътрешен превод':'')+(t.invoice?' · фактура № '+t.invoice:'')
  return `<div class="pj-ref"><div>${jump(t.id,date(t.date)+' · '+what)} ${badge(t)}
   <small>${esc(t.company||(t.received!=null?t.authority:'Без показано име на получателя'))}${t.contract?' · '+esc(t.contract):''}</small>
   <small>${link(sources[t.source].url,'СЕБРА')} · ${esc(t.ref)}</small></div>
   <strong>${money(t[k],t.currency)}</strong></div>`
 }).join('')
}
function transferBlock(g,r){
 if(r?.match&&!exact.has(r))return ''
 const direct=exact.get(r),list=direct||g.paid
 const receipt=g.received.length>0
 if(!list.length&&!receipt)return ''
 const heading=receipt?'Получено от района':r?.match?'Свързани преводи':direct?'Преводи по договора':g.metro?'Преводи за имоти':g.grant?'Преводи по проектен код или договор':g.site?'Преводи за обекта':'Преводи по договора'
 const note=receipt?'Входящо финансиране. Разходите на района се проверяват отделно.'
  :r?.match?'Основанието за връзката е описано по-горе. Номерът на договора може да липсва в превода.'
  :g.metro?'Включително вътрешни преводи за '+money(sum(list.filter(t=>t.metroInternal),'paid'))+'. Не е установено окончателното им изплащане на собственици.'
  :g.site?'Връзка по име на обекта в основанието.'
  :!direct&&g.grant?'Код '+g.key+' е в основанието на превода или в свързания договор. Възможно е и друго финансиране.'
  :'Съвпадат номерът и датата на договора и получателят.'
 const items=receipt?g.received:list
 return `<div class="pj-transfers"><div class="pj-ref"><b>${heading} (${items.length})</b><strong>${money(sum(items,receipt?'received':'paid'))}</strong></div>
  <small>${esc(note)} Сбор само на показаните записи.</small>
  ${g.metro?`<details><summary>По дати и имоти</summary>${paymentLinks(items,g)}</details>`:paymentLinks(items,g)}</div>`
}
function contractPrice(work,r){
 const c=work.contract
 if(!c||c===r&&r.type==='shared')return ''
 const k=c.amended!=null?'amended':'agreed'
 const price=money(c[k],curFor(c,k))
 const label=k==='amended'?'Договорено след анекс':'Договорено'
 const detail=[c.company,c.date&&date(c.date)].filter(Boolean).join(' · ')
 return `<div class="work-price">
  <div class="work-sum"><span>${label}</span><strong>${price}</strong></div>
  <div class="work-party">${c===r?esc(detail):jump(c.id,detail||'Договор')}${c.vat?' · <span>'+esc(c.vat)+'</span>':''}</div>
 </div>`
}
const when=items=>{
 const dates=items.map(t=>t.date).sort()
 return dates[0]===dates.at(-1)?date(dates[0]):date(dates[0])+' – '+date(dates.at(-1))
}
function paymentList(items,g,selected){
 return items.map(t=>{
  const active=t===selected
  const label=g?.site?.[t.id]||t.title
  const name=t.company||'Без показано име'
  const body=`<span class="work-sum"><b>${esc(name)}</b><strong>${money(t.paid,t.currency)}</strong></span>
   <span class="work-caption"><time datetime="${esc(t.date)}">${date(t.date)}</time> · ${esc(label)}</span>`
  return active?`<div class="work-selected" aria-current="true">${body}
   <div class="work-proof">Избран превод · ${link(sources[t.source].url,'СЕБРА')}</div></div>`:
   `<button class="work-payment" data-id="${esc(t.id)}">${body}</button>`
 }).join('')
}
function settlements(items,g,r){
 const ordered=[...items].sort((a,b)=>Number(b===r)-Number(a===r)||byDate(a,b))
 const what=g.site?'Платено за обекта':'Платено по договора'
 const payers=[...new Set(items.map(t=>t.authority))]
 const more=ordered.length>5?ordered.slice(5):[]
 return `<div class="pj-transfers work-paid">
  <div class="work-sum"><span>${what}</span><strong>${money(sum(items,'paid'))}</strong></div>
  <small>${items.length===1?'1 превод':items.length+' превода'} · ${when(items)}</small>
  ${payers.length===1?'<small>Платец · '+esc(payers[0])+'</small>':''}
  ${paymentList(ordered.slice(0,5),g,r)}
  ${more.length?`<details><summary>Още преводи · ${more.length}</summary>${paymentList(more,g,r)}</details>`:''}
 </div>`
}
function selectedPayment(r){
 const income=r.received!=null
 return `<div class="work-paid">
  <div class="work-sum"><span>${income?'Получено':'Платено'}</span><strong>${money(income?r.received:r.paid,r.currency)}</strong></div>
  <small>${date(r.date)} · ${link(sources[r.source].url,'СЕБРА')}</small>
  <div class="work-payee">${esc(r.company||'Без показано име на получателя')}</div>
  <small>Платец · ${esc(r.authority)}</small>
 </div>`
}
function otherDocuments(list){
 if(!list.length)return ''
 return `<details class="work-docs"><summary>Свързани документи · ${list.length}</summary>${recordLinks(list)}</details>`
}

export function breakdown(r){
 build()
 const g=byRow.get(r)
 const item=r.match||r.schoolMatch||r.candidate
 const evidence=item?`<div class="note">${r.candidate?'<b>Само за сравнение</b> ':''}${esc(item.note)}<small>${link(sources[item.source].url,'ЦАИС')} · ${esc(item.ref)}</small>${r.candidate?jump(item.id,ids[item.id].title):''}</div>`:''
 const match=r.month&&g?.records.find(t=>exact.get(t)?.includes(r))
 const work=execution(r,g,match)
 const summary=projectTerms(work)+contractPrice(work,r)
 const compact=g&&!g.grant&&!g.metro&&!g.received.length&&!r.match&&g.paid.length
 if(r.month){
  const showAll=compact&&g.paid.includes(r)
  const payment=showAll?settlements(g.paid,g,r):selectedPayment(r)
  const linked=g?.records.filter(x=>x!==work.contract)||[]
  return `<div class="pj-proof">${summary}${payment}${evidence}
   ${r.stemSchool?jump('stem-'+r.stemSchool,'STEM център · същото училище'):''}
   ${g?.grant?`<details><summary>Преводи по проекта · ${g.paid.length}</summary>${transferBlock(g)}</details>`:''}
   ${otherDocuments(linked)}</div>`
 }
 if(!g||r.type==='shared')return summary+evidence
 const other=g.records.filter(t=>t!==r&&t!==work.contract)
 const compare=r.match?listOf(r.match.comparison):g.compare
 const note=r.grantPaid!=null?'Изплатеното е натрупано за целия проект според OPData. Липсва потвърдена разбивка по преводи към изпълнители.'
  :r.type==='program'&&g.records.some(t=>t.transfer===0)?'Нулевият трансфер се отнася само за средствата от МРРБ.'
  :'Без потвърден превод'
 const transfers=compact?settlements(g.paid,g,r):transferBlock(g,r)
 return `<div class="pj-proof">${summary}${transfers||'<p class="pj-unknown">'+note+'</p>'}${evidence}
  ${r===g.grant&&g.unassigned?.length?`<details class="other-stem"><summary>Други STEM преводи · ${g.unassigned.length} за ${money(sum(g.unassigned,'paid'))}</summary><small>За същото училище. Основанието споменава STEM, но липсва потвърдена връзка с конкретния проект. Изключени от сбора по проекта.</small>${paymentLinks(g.unassigned,g)}</details>`:''}
  ${compare.length?`<details><summary>За сравнение · ${compare.length}</summary><small>Връзката с този обект или договор не е потвърдена. Тези преводи са изключени от сбора.</small>${paymentLinks(compare,g)}</details>`:''}
  ${otherDocuments(other)}
  ${g.grant&&exact.has(r)?`<details><summary>Преводи по проектен код или договор</summary>${transferBlock(g)}</details>`:''}
 </div>`
}
export function bills(r){
 if(!r.bills?.length)return ''
 return `<div class="pj-bills">
  <h3>Как е образувана цената?</h3>
  <label>Търси в разбивката<input type="search" class="pj-find" placeholder="Дейност, материал или цена"></label>
  <small role="status"></small>
  ${r.bills.map(b=>`<details><summary><span>${esc(b.title)}${b.total!=null?'<small>'+money(b.total)+'</small>':''}</span></summary>
   <small>${esc(b.note)}</small><p>${link(sources[b.source].url,'Документ')} · ${esc(b.ref)}</p>
   <div class="pj-lines" tabindex="0" role="region" aria-label="${esc(b.title)}">
    ${b.lines.map(x=>`<div class="pj-ref" data-item="${esc(fold(lineText(x)))}"><span>${esc(x.label)}</span><strong>${money(x.eur)}</strong></div>`).join('')}
   </div></details>`).join('')}
 </div>`
}
function findLines(e){
 const input=e.target
 if(!input.matches('.pj-find'))return
 const container=input.closest('.pj-bills'),q=fold(input.value)
 let count=0
 for(const block of container.querySelectorAll('details')){
  let found=0
  for(const el of block.querySelectorAll('[data-item]')){
   el.hidden=!el.dataset.item.includes(q)
   if(!el.hidden)found++
  }
  count+=found
  if(q&&block.dataset.initial===undefined)block.dataset.initial=String(block.open)
  block.hidden=!found
  block.open=q?!!found:block.dataset.initial==='true'
  if(!q)delete block.dataset.initial
  block.querySelector('.pj-lines').scrollTop=0
 }
 container.querySelector('[role=status]').textContent=q?'Намерени редове · '+count+'. Сборовете са за целите раздели.':''
}

function card(g){
 const r=g.lead
 const label=g.grant?g.key:[r.year,labels[r.type],r.micro?'Люлин '+r.micro:''].filter(Boolean).join(' · ')
 const title=jump(r.id,g.title)
 const work=execution(r,g)
 const phase=work.notice?'Започнат строеж':work.completed?work.stage:''
 const sourceUrl=r.type==='project'?sources[r.source].url:docs(r)[0]
 return `<div class="pj-card">
  <div class="pj-title"><small>${esc(label)}</small>${title} ${badge(g.flag)}
   ${r.company?'<small>'+esc(r.company)+'</small>':''}
   ${phase||work.plannedEnd?'<small class="pj-phase">'+esc([phase,work.plannedEnd&&'Планиран край '+date(work.plannedEnd)].filter(Boolean).join(' · '))+'</small>':''}
   ${g.billed?'<span class="pj-tag">Разбивка на цената</span>':''}
   ${g.records.length>1?'<span class="pj-tag">'+g.records.length+' записа</span>':''}
  </div>
  <div class="pj-money">${amount(r)}${paidLabel(g,r,r.id)}
   ${r.point?`<a href="#map?focus=${encodeURIComponent(r.id)}">На карта</a>`:''}
   ${link(sourceUrl,'Документ')}
  </div>
 </div>`
}
const filters=[
 ['Всички',()=>true],
 ['С изходящи преводи',g=>g.hasPayment],
 ['Без установен изходящ превод',g=>!g.hasPayment],
 ['Несъответствия',g=>!!g.flag,'pj-warning'],
 ['С разбивка',g=>!!g.billed]
]
export function initProjects(){
 build()
 document.addEventListener('input',findLines)
 const root=$('#projects')
 if(!root)return
 root.innerHTML=`<label for="pj-query">Търси обект, изпълнител, договор или дейност</label>
  <input type="search" id="pj-query" placeholder="Например ДГ 64 или бетон">
  <div class="pj-tabs" role="group" aria-label="Покажи обекти и договори"></div>
  <small>Липсата на данни не означава нулев разход. Сумите за един обект може да се припокриват.</small>
  <div id="pj-summary" role="status" tabindex="-1"></div>
  <div id="pj-list"></div>
  <div class="pj-pages"><button type="button" class="outline" id="pj-prev">← Назад</button>
   <span id="pj-position"></span><button type="button" class="outline" id="pj-next">Напред →</button></div>`
 const input=$('#pj-query'),summary=$('#pj-summary'),perPage=8
 let filter=0,page=0
 const tabs=filters.map(([, ,className],i)=>{
  const button=document.createElement('button')
  button.type='button'
  button.className=className?'outline '+className:'outline'
  button.onclick=()=>{filter=i;page=0;render()}
  root.querySelector('.pj-tabs').append(button)
  return button
 })
 function render(){
  const terms=fold(input.value).match(/(?:су|дг|оу|бл|люлин) \d+|\S+/g)||[]
  const matching=directory.filter(g=>terms.every(t=>g.index.includes(t)))
  filters.forEach(([label,test],i)=>{
   tabs[i].setAttribute('aria-pressed',String(i===filter))
   tabs[i].textContent=label+' · '+matching.filter(test).length
  })
  const results=matching.filter(filters[filter][1])
  const start=page*perPage,pages=Math.ceil(results.length/perPage)
  summary.textContent=results.length?'Обекти и договори · '+(start+1)+'–'+Math.min(start+perPage,results.length)+' от '+results.length:'Няма съвпадения. Промени търсенето или избери „Всички“.'
  $('#pj-list').innerHTML=results.slice(start,start+perPage).map(card).join('')
  root.querySelector('.pj-pages').hidden=pages<2
  $('#pj-prev').disabled=page===0
  $('#pj-next').disabled=page+1>=pages
  $('#pj-position').textContent=(page+1)+' / '+pages
 }
 function move(step){
  page+=step;render()
  summary.focus({preventScroll:true})
  summary.scrollIntoView({block:'start'})
 }
 $('#pj-prev').onclick=()=>move(-1)
 $('#pj-next').onclick=()=>move(1)
 input.oninput=()=>{page=0;render()}
 render()
}
