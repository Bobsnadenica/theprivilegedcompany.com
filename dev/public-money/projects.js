import {$,esc,link,jump,ids,rows,sources,money,date,curFor,fields,docs,sum,labels} from './model.js'
import {badge} from './audit.js'

// Each group is a reading aid. It is never a new ledger row. A verified site
// does not establish a contract number, even when the recipient also matches.
const groups=[
 ['c-538268','b17','r-garden','d-952-garden'],
 ['c-478421','d-952-64'],
 ['c-453574','b169','r-op25-1287','r-op26-1287'],
 ['b167','d-727','d-952-parking'],
 ['eu-p-3001','c-466555-1'],['eu-p-3032','c-466555-2'],
 ['c-436483','b181'],['c-571290','r-play-234'],
 ['c-550545','c-518038'],['c-617339','c-596867'],
 ['b4','d-129-96'],['b158','r-cross'],['b19','b21'],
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
const school={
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
  if(r.type==='shared'||r.month&&!r.projectId)continue
  const project=r.projectId||ids[school[r.id]]?.projectId
  const key=manual.get(r.id)||project||r.id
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
   const transfers=listOf(school[r.id]?[school[r.id]]:r.dossier?.payments||[])
   if(transfers.length){
    exact.set(r,transfers)
    g.paid.push(...transfers)
   }
  }
  g.site=sites[key]
  g.paid=[...new Set([...g.paid,...listOf(Object.keys(g.site||{}))])].sort(byDate)
  g.received.sort(byDate)
  g.compare=listOf(comparisons[key]||[])
  g.stem=g.paid.find(r=>r.type==='school'&&r.projectId)
  g.lead=records[0]||g.stem
  if(!g.lead)continue
  g.title=g.stem?'STEM център · '+g.stem.authority:g.lead.title
  g.all=[...records,...g.paid,...g.received]
  g.billed=records.find(r=>r.bills?.length)
  g.flag=g.all.find(r=>r.flags?.length)
  g.index=fold([g.title,...g.all.flatMap(r=>[r.search,r.id,r.micro?'Люлин '+r.micro:'',...(r.bills||[]).flatMap(b=>b.lines.map(lineText))])].join(' '))
  g.hasPayment=!!g.paid.length||g.lead.id==='eu-p-talent'
  for(const r of g.all)byRow.set(r,g)
  directory.push(g)
 }
 const rank=g=>Number(!!g.paid.length)*10+Number(!!g.billed)*4+Number(!!g.flag)*2+Number(!!g.received.length)
 directory.sort((a,b)=>rank(b)-rank(a)||b.lead.year-a.lead.year||a.title.localeCompare(b.title,'bg'))
}
function status(text,value,id){
 const amount=id?jump(id,value):esc(value)
 return `<span class="pj-status${value?' pj-known':''}">${esc(text)}${value?' <strong>'+amount+'</strong>':''}</span>`
}
function paidLabel(g,r,detailId){
 if(r?.type==='shared')return status('Делът на „Люлин“ е неизвестен')
 const direct=exact.get(r)
 if(direct||g?.paid.length){
  const heading=direct?'Платено по договора':g.stem?'Платено по проекта':g.site?'Платено за обекта':'Платено по договора'
  return status(heading,money(sum(direct||g.paid,'paid')),detailId)
 }
 if(r?.id==='eu-p-talent')return status('Изплатено по проекта общо',money(r.reported,r.currency),detailId)
 if(g?.received.length)return status('Получено от района',money(sum(g.received,'received')),detailId)
 return status('Без потвърден превод')
}
export function paidStatus(r){
 build()
 if(r.month){
  if(r.received!=null)return status('Входящ превод')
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
  const what=g.site?.[t.id]||t.title
  return `<div class="pj-ref"><div>${jump(t.id,date(t.date)+' · '+what)} ${badge(t)}
   <small>${esc(t.company||t.authority)}${t.contract?' · '+esc(t.contract):''}</small>
   <small>${link(sources[t.source].url,'СЕБРА')} · ${esc(t.ref)}</small></div>
   <strong>${money(t[k],t.currency)}</strong></div>`
 }).join('')
}
function transferBlock(g,r){
 const direct=exact.get(r),list=direct||g.paid
 const receipt=g.received.length>0
 if(!list.length&&!receipt)return ''
 const heading=receipt?'Получено от района':direct?'Преводи по договора':g.stem?'Преводи по проекта':g.site?'Преводи за обекта':'Преводи по договора'
 const note=receipt?'Входящо финансиране. Разходите на района се проверяват отделно.'
  :g.site?'Обектът е посочен в основанието. Не е доказано, че тези преводи са по конкретния договор.'
  :!direct&&g.stem?'Общ код '+g.key+'. Сумата включва преводите по отделните договори за този проект.'
  :'Съвпадат номерът и датата на договора и получателят.'
 const items=receipt?g.received:list
 return `<div class="pj-transfers"><div class="pj-ref"><b>${heading} (${items.length})</b><strong>${money(sum(items,receipt?'received':'paid'))}</strong></div>
  <small>${esc(note)} Сбор само на показаните записи.</small>
  ${paymentLinks(items,g)}</div>`
}
export function breakdown(r){
 build()
 const g=byRow.get(r)
 if(!g||r.type==='shared'||r.signed)return ''
 if(r.month){
  const match=g.records.find(t=>exact.get(t)?.includes(r))
  return `<div class="pj-proof">${match?'<b>По договора</b>'+recordLinks([match]):''}
   ${g.stem?`<details><summary>Преводи по проекта · ${g.paid.length}</summary>${transferBlock(g)}</details>`:''}
   ${!match&&g.records.length?'<b>Документи за същия '+(g.site?'обект':'проект')+'</b>'+recordLinks(g.records):''}
   ${g.site?'<small>Връзката е по обект. Договорът по този превод не е потвърден.</small>':''}</div>`
 }
 const other=g.records.filter(t=>t!==r)
 const note=r.id==='eu-p-talent'?'Изплатеното е натрупано за целия проект според OPData. Липсва разбивка по преводи.'
  :r.type==='program'&&g.records.some(t=>t.transfer===0)?'Нулевият трансфер се отнася само за средствата от МРРБ. Плащанията към изпълнители са отделен въпрос.'
  :'Не открихме потвърден превод в проверените записи. Възможно е да има други плащания.'
 return `<div class="pj-proof">${transferBlock(g,r)||'<p class="pj-unknown">'+note+'</p>'}
  ${g.compare.length?`<details><summary>За сравнение · ${g.compare.length}</summary><small>Връзката с този обект или договор не е потвърдена. Тези преводи са изключени от сбора.</small>${paymentLinks(g.compare,g)}</details>`:''}
  ${other.length?`<details><summary>Други документи за обекта · ${other.length}</summary><small>Сумите може да се припокриват. Не ги събирай.</small>${recordLinks(other)}</details>`:''}
  ${g.stem&&exact.has(r)?`<details><summary>Всички преводи по проекта</summary>${transferBlock(g)}</details>`:''}
 </div>`
}
export function bills(r){
 if(!r.bills?.length)return ''
 return `<div class="pj-bills">
  <h3>Как е образувана цената?</h3>
  <small>Цените са по документи. Изпълнените работи и плащанията се проверяват отделно.</small>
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
 const label=g.stem?g.key:[r.year,labels[r.type],r.micro?'Люлин '+r.micro:''].filter(Boolean).join(' · ')
 const details=g.stem?`<details><summary>Преводи и документи · ${g.all.length}</summary>${transferBlock(g)}${recordLinks(g.records)}</details>`:''
 const title=g.stem?'<b>'+esc(g.title)+'</b>':jump(r.id,g.title)
 const sourceUrl=r.type==='project'?sources[r.source].url:docs(r)[0]
 return `<div class="pj-card">
  <div class="pj-title"><small>${esc(label)}</small>${title} ${badge(g.flag)}
   ${r.company&&!g.stem?'<small>'+esc(r.company)+'</small>':''}
   ${g.billed?'<span class="pj-tag">Разбивка на цената</span>':''}
   ${!g.stem&&g.records.length>1?'<span class="pj-tag">'+g.records.length+' записа</span>':''}
  </div>
  <div class="pj-money">${!g.stem?amount(r):''}${g.stem?paidLabel(g):paidLabel(g,r,r.id)}
   ${r.point?`<a href="#map?focus=${encodeURIComponent(r.id)}">На карта</a>`:''}
   ${!g.stem?link(sourceUrl,'Документ'):''}
  </div>${details}
 </div>`
}
const filters=[
 ['Всички',()=>true],
 ['С плащания',g=>g.hasPayment],
 ['Без потвърдено плащане',g=>!g.hasPayment],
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
