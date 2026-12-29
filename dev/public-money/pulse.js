import {data,rows,sources,ids,esc,link,sum,money,num,date,fx,sharePath} from './model.js'
import {heatName,periods,shortPeriods,sectors,groups,measure,flows,rank,timeline,missing} from './flows.js'

const cached=new Map()
export function extra(name){
 if(data[name])return Promise.resolve(data[name])
 if(!cached.has(name))cached.set(name,fetch(new URL('./data/'+name+'.json',import.meta.url))
  .then(r=>{if(!r.ok)throw Error(name);return r.json()})
  .catch(e=>{cached.delete(name);throw e}))
 return cached.get(name)
}
const nice=x=>num(x,0)
const entries=(o,selected)=>Object.entries(o).map(([v,s])=>`<option value="${v}" ${selected===v?'selected':''}>${esc(s)}</option>`).join('')
const sebra='https://data.egov.bg/data/view/57f1e2e7-b235-45e8-94c4-4d69f0b1a690'
const button=(key,value,text,active)=>`<button type="button" data-p-${key}="${esc(value)}"${active==null?'':' aria-pressed="'+active+'"'}>${esc(text)}</button>`
const mapped=r=>r.point&&(r.type==='school'||r.type==='social'?'Наредител · ':'Ориентир · ')+r.place
export function registerList(groups){
 return groups.map(g=>`<details><summary>${esc(g.name)} · ${g.items.length}</summary>${g.items.map(r=>`<div class="p-source">${link(r.url,r.title)}<div>${esc(r.hint)}</div></div>`).join('')}</details>`).join('')
}
function library(registers,areas){
 const links=data.directory.map(r=>({title:r.name,hint:r.info+' '+r.limit,url:r.url}))
 return `<h3>Провери документа</h3><div class="p-sub">Проверени връзки към ${date(registers.checked)} г. Някои справки обхващат цяла София. Потърси „Люлин“ в документа.</div>
 ${registerList([{name:'Справки и първични данни',items:links},...registers.groups,areas])}
 <div class="p-links">${link(sharePath+'#sources','Методика и опис')} ${link(sharePath+'#checks','Разминавания')} ${link(sharePath+'#letter','Поискай справка')}</div>`
}
const controls=(s,history)=>`<div class="p-controls">
 <label>Период<select data-p-field="period">${entries(shortPeriods,s.period)}</select></label>
 <label>Обхват<select data-p-field="sector" ${history?'disabled':''}>${entries(sectors,s.sector)}</select></label></div>`

function chart(list,key,s){
 const all=timeline(list,key,s.period)
 const max=Math.max(1,...all.map(x=>x.value))
 return `<div class="p-months">${all.map(({id,name,year,count,value},i)=>{
  const desc=name+' '+year+' · '+count+' превода · '+(count?money(value):'без записи')
  return `<button title="${desc}" aria-label="${desc}" data-p-month="${id}" ${!count?'disabled':''} aria-pressed="${id===s.month}">
   <span><i style="height:${value/max*100}%"></i></span>${all.length>12?(i%3===0?name:''):name}</button>`
 }).join('')}</div>`
}
const percent=(part,all)=>num(100*part/all,1)+'%'
function byAmount(list,key,total,s){
 if(!list.length)return ''
 const bars=rank(list,key,s.by)
 return `<div class="p-top"><div class="p-seg">${Object.entries(groups).filter(([k])=>!s.period.startsWith('y2')||['company','category'].includes(k))
  .map(([k,t])=>button('by',k,t,k===s.by)).join('')}</div>
 ${bars.slice(0,s.limit).map(({name,value,count},i)=>`<button class="p-rank" data-p-rank="${esc(name)}">
 <span>${esc(name)}</span><b>${money(value)}</b>
 <span class="p-track"><i style="width:${100*value/total}%"></i></span><small>${count} бр. · ${percent(value,total)}</small></button>`).join('')}
 ${bars.length>s.limit?button('more','rank','Още от '+bars.length+' групи ↓'):''}
 <div class="p-sub">${s.by==='company'?'Групиране по изписано име. Една фирма може да се среща с различни имена. Неизвестните получатели са в общ ред.':
 s.by==='micro'||s.by==='place'?'Ориентирът може да е адресът на наредителя. Не доказва мястото на изпълнение.':'Избери ред, за да видиш отделните преводи.'}</div></div>`
}
function line(r,key,source,game,opened){
 const history=r.id.startsWith('hist-')
 return `<details class="p-item" ${opened?'open':''}><summary><span><small>${date(r.date)} · ${esc(r.category)}</small>
 ${esc(r.company||missing)}</span><b>${money(r[key],r.currency)}</b></summary>
 <div class="p-body"><strong>${esc(r.authority)} → ${esc(r.company||missing)}</strong><div>${esc(r.title)}</div>
 ${[r.contract&&'Договор '+r.contract,r.invoice&&'Фактура '+r.invoice,r.eik&&'ЕИК '+r.eik,r.note].filter(Boolean).map(t=>'<div>'+esc(t)+'</div>').join('')}
 ${!history?'<div>'+esc(mapped(r)||'Без конкретен адрес')+'</div>':''}
 <small>${esc(source.title)} · ${esc(r.ref)}</small>
 <div class="p-links">${link(source.url,'Източник')} ${!history?link(sharePath+'?id='+r.id,'Досие'):''}
 ${r.point?game?button('site',r.id,'В играта →'):`<a href="#map?focus=${r.id}">Карта →</a>`:''}
 ${link(sharePath+'#numbers?'+new URLSearchParams({transfer:r.id,period:history?'y'+String(r.year).slice(-2):'both'}),'Връзка към превода')}</div></div></details>`
}
function listHTML(records,key,s,history,game){
 const sourceMap=history?Object.fromEntries(history.sources.map(d=>[d.id,d])):sources
 const sorted=records.slice().sort(s.sort==='size'?(a,b)=>fx(b[key],b.currency)-fx(a[key],a.currency):(a,b)=>b.date.localeCompare(a.date))
 return `<div class="p-list">${sorted.slice(0,s.take).map(r=>line(r,key,sourceMap[r.source],game,!!s.id)).join('')}</div>
 ${records.length>s.take?button('more','rows','Още преводи ↓'):''}`
}
function districtYears(archive){
 const years=['y22','y23','y24','year','recent'].map(period=>{
  const items=flows(period.startsWith('y2')?archive.rows:rows,{period,sector:'district'})
  return {period,count:items.length,value:sum(items,'paid')}
 })
 const max=Math.max(...years.map(y=>y.value))
 return `<div class="p-sub">Само районна администрация · код 4221002120. Първият и последният период са непълни. Избери ред за подробности.</div>${years.map(y=>`<button class="p-rank" data-p-year="${y.period}"><span>${periods[y.period]}</span><b>${money(y.value)}</b><span class="p-track"><i style="width:${100*y.value/max}%"></i></span><small>${y.count} бр.</small></button>`).join('')}`
}
function download(items,key,archive){
 const sourceMap=archive?Object.fromEntries(archive.sources.map(r=>[r.id,r])):sources
 const list=items.map(r=>({id:r.id,date:r.date,payer:r.authority,recipient:r.company||null,
  [key]:Number(fx(r[key],r.currency).toFixed(2)),currency:'EUR',category:r.category,title:r.title,
  contract:r.contract||null,invoice:r.invoice||null,source:sourceMap[r.source].url,ref:r.ref}))
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:'application/json'}))
 a.download='lyulin-'+key+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function financial(container,s,history,game,searching=false){
 const key=measure(s.sector),incoming=key==='received'
 const base=history?history.rows:rows
 const search=s.view==='payments'
 const list=flows(base,{...s,query:search?s.query:''})
 const filtered=s.id?list.filter(r=>r.id===s.id):s.month?list.filter(r=>r.date.startsWith(s.month)):list
 const total=sum(filtered,key)
 const without=filtered.filter(r=>!r.point)
 const top=key==='received'?'Постъпления от АСП':s.sector==='district'?'Платено от района':'Изходящи преводи'
 const sel=s.selection||s.id||s.month||s.mapping||s.query
 const cutoff=s.month?date(s.month):periods[s.period]
 const cover=incoming?'Входящи трансфери. Не показват колко е изплатено на крайни получатели.':
  history?'Архив на районната администрация · код 4221002120. Само преводи над прага на публикуване. Показваме проверените имена на организации.': 'Брутни преводи, включително между институции. Липсват малки суми и ведомости за заплати.'
 const caption=`<div class="p-stat" role="status"><div>${top} · ${cutoff}</div>
 <strong>${filtered.length?money(total):'Няма записи'}</strong>
 <span>${nice(filtered.length)} бр.${!history&&!incoming?' · '+nice(filtered.length-without.length)+' с ориентир':''}</span></div>`
 const chips=sel?`<div class="p-chips">${s.selection?esc(s.selection.value):''} ${s.month?date(s.month):''} ${s.id?esc(s.id):''} ${button('clear','','Изчисти ×')}</div>`:''
 const prev=s.period==='recent'&&!sel?sum(flows(base,{period:'compare',sector:s.sector}),key):null
 const comparison=prev&&total&&!search?`<div class="p-compare">${total>prev?'+':''}${num(100*(total/prev-1),1)}% спрямо 01–09.2025 · ${money(prev)}</div>`:''
 const output=chips+(search?caption:`<div class="p-highlight">${caption}<div class="p-chart">${chart(list,key,s)}<small>Избери месец за разбивка</small></div></div>`)+comparison+
 `<div class="p-sub">${s.selection?.key==='heat'?'Получатели с изписване „Топлофикация София“, „Топлофикация София АД“ и „Топлофикация София ЕАД“. ':''}${cover} ${link(sebra,'СЕБРА')}</div>`+
 (search?(filtered.length?`<div class="p-links">${button('export','','Изтегли избраните · JSON ↓')}</div>`:'')+listHTML(filtered,key,s,history,game):`<div class="p-links">${button('view','payments','Виж преводите →')} ${!history&&!incoming&&without.length?button('absent','','Без ориентир · '+without.length):''} ${link(sharePath+'#contracts','План и договори')}</div>
 ${byAmount(filtered,key,total,s)}
 <details class="p-years"><summary>Районната администрация · 2022 – 2026</summary><div></div></details>`)
 // Preserve the live input, IME composition and virtual keyboard as results change.
 container.exportRows=()=>download(filtered,key,history)
 if(searching){container.querySelector('.p-output').innerHTML=output;return}
 container.innerHTML=controls(s,history)+
  (search?`<input type="search" data-p-query value="${esc(s.query)}" aria-label="Търси превод" placeholder="Име, фактура или сума…">
  <div class="p-controls">${!incoming&&!history?`<label>Място<select data-p-field="mapping">${entries({'':'Всички преводи',yes:'С ориентир',no:'Без ориентир'},s.mapping)}</select></label>`:''}
  <label>Подреди<select data-p-field="sort">${entries({date:'Последни',size:'Най-големи'},s.sort)}</select></label></div>`:'')+`<div class="p-output">${output}</div>`
 const years=container.querySelector('.p-years')
 if(years)years.ontoggle=async()=>{
  if(!years.open)return
  const wrap=years.lastElementChild
  wrap.textContent='Зареждане…'
  try{wrap.innerHTML=districtYears(await extra('history'))}
  catch{wrap.textContent='Архивът не се зареди. Отвори отново за втори опит.'}
 }
}

function initial(view){
 return {view,period:'recent',sector:'all',by:'company',take:15,limit:5,month:'',selection:null,id:'',mapping:'',sort:'date',query:'',layer:'funds'}
}
const tabs={overview:'Обзор',payments:'Преводи',maps:'Карти',people:'Район',sources:'Източници'}
export function mountPulse(host,params,{sites,site,travel}={}){
 const view=params.get('view')
 const s=initial(Object.hasOwn(tabs,view)?view:'overview')
 const focus=params.get('transfer')
 if(ids[focus]?.month||/^hist-[a-z0-9-]+$/.test(focus)){
  s.view='payments';s.id=focus
  s.period=ids[focus]?'both':params.get('period')
  s.sector=ids[focus]?.type==='income'?'income':'all'
 }
 if(!s.id&&Object.hasOwn(periods,params.get('period')))s.period=params.get('period')
 if(!Object.hasOwn(periods,s.period))s.period='recent'
 if(!s.id&&Object.hasOwn(sectors,params.get('sector')))s.sector=params.get('sector')
 if(s.period.startsWith('y2'))s.sector='district'
 if(Object.hasOwn(groups,params.get('by')))s.by=params.get('by')
 if(!s.id){
  if(timeline([],measure(s.sector),s.period).some(x=>x.id===params.get('month')))s.month=params.get('month')
  if(['yes','no'].includes(params.get('mapped'))&&!s.period.startsWith('y2')&&s.sector!=='income')s.mapping=params.get('mapped')
  if(params.get('group')==='heat')s.selection={key:'heat',value:heatName}
  else if(Object.hasOwn(groups,params.get('group'))&&params.get('name'))s.selection={key:params.get('group'),value:params.get('name')}
 }
 s.layer=params.get('layer')||'funds'
 host.classList.add('pulse')
 host.innerHTML=`<div class="p-tabs">${Object.entries(tabs).map(([key,title])=>button('view',key,title,false)).join('')}${sites?button('sites','','Обекти'):''}</div><div class="p-inner"></div>`
 const inner=host.querySelector('.p-inner')
 let version=0,cleanup
 const reset=()=>Object.assign(s,{month:'',id:'',selection:null,query:'',mapping:'',take:15,limit:5})
 let archive=null
 const refresh=async(top=false)=>{
  const generation=++version
  cleanup?.();cleanup=null
  for(const tab of host.querySelectorAll('.p-tabs [data-p-view]'))tab.setAttribute('aria-pressed',String(tab.dataset.pView===s.view))
  if(!sites){
   const q=new URLSearchParams()
   if(s.view!=='overview')q.set('view',s.view)
   if(s.view==='maps')q.set('layer',s.layer)
   if(s.view==='overview'||s.view==='payments'){
    if(s.period!=='recent')q.set('period',s.period)
    if(s.sector!=='all')q.set('sector',s.sector)
    if(s.id)q.set('transfer',s.id)
    if(s.month)q.set('month',s.month)
    if(s.mapping)q.set('mapped',s.mapping)
    if(s.selection){q.set('group',s.selection.key);q.set('name',s.selection.value)}
    if(s.by!=='company')q.set('by',s.by)
   }
   history.replaceState(null,'','#numbers'+(q.size?'?'+q:''))
  }
  if(top){
   if(sites)host.closest('dialog').scrollTop=0
   else window.scrollTo({top:0,behavior:'instant'})
  }
  try{
   if(s.view==='sources'||s.view==='maps'||s.view==='people'||s.period.startsWith('y2'))inner.innerHTML='<div role="status">Зареждане…</div>'
   if(s.view==='sources'){
    const [registers,areas]=await Promise.all([extra('registers'),extra('areas')])
    if(generation===version)inner.innerHTML=library(registers,areas)
   }else if(s.view==='maps'||s.view==='people'){
    const m=await import('./district.js')
    const layers=await m.loadLayers(s.view)
    if(generation!==version)return
    if(s.view==='people')inner.innerHTML=m.population(layers)
    else cleanup=m.showLayers(inner,layers,s,travel,action=>{
     if(action.layer){s.layer=action.layer;refresh();return}
     reset()
     s.period='both';s.sector='all';s.view='payments'
     if(action.name)s.selection={key:action.key||'place',value:action.name}
     refresh(true)
    })
   }else{
    const loaded=s.period.startsWith('y2')?await extra('history'):null
    if(generation!==version)return
    archive=loaded
    financial(inner,s,archive,!!sites)
   }
  }catch(err){
   console.error(err)
   if(generation===version)inner.innerHTML='Справката не се зареди. '+button('retry','','Опитай пак')
  }
 }
 host.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||!host.contains(b))return
  const d=b.dataset
  let top=false
  if('pView' in d){
   if(s.view==='payments'&&d.pView!=='payments')reset()
   s.view=d.pView;top=true
  }else if('pSites' in d){sites();return}
  else if(d.pSite){site(d.pSite);return}
  else if('pClear' in d)reset()
  else if('pExport' in d){inner.exportRows();return}
  else if(d.pYear){reset();s.period=d.pYear;s.sector='district';s.by='company';top=true}
  else if(d.pBy){s.by=d.pBy;s.limit=5}
  else if(d.pMonth)s.month=s.month===d.pMonth?'':d.pMonth
  else if(d.pRank){s.selection={key:s.by,value:d.pRank};s.view='payments';top=true}
  else if('pAbsent' in d){s.view='payments';s.mapping='no';top=true}
  else if(d.pMore==='rank')s.limit+=10
  else if(d.pMore==='rows')s.take+=20
  else if(!('pRetry' in d))return
  refresh(top)
 }
 host.onchange=e=>{
  const key=e.target.dataset.pField
  if(!key)return
  const previous=s.period
  s[key]=e.target.value;s.take=15
  if(key==='sector'||key==='period'){
   reset()
   if(s.period.startsWith('y2')){s.sector='district';s.by='company'}
   else if(previous.startsWith('y2'))s.sector='district'
  }
  refresh().then(()=>inner.querySelector('[data-p-field="'+key+'"]')?.focus({preventScroll:true}))
 }
 host.oninput=e=>{
  if(!e.target.hasAttribute('data-p-query'))return
  s.query=e.target.value;s.take=15;s.id=''
  financial(inner,s,archive,!!sites,true)
 }
 refresh()
 return ()=>{++version;cleanup?.();host.onclick=host.onchange=host.oninput=null}
}
