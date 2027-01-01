import {date,esc,link,money} from '../public-money/model.js'
import {residentLabel,priceReview} from './resident.js'
import {tours,progress,grounds} from './fieldwork.js?v=street1'
import {bg,exact} from './language.js?v=morning1'
import {difference,findings,printReport} from './dispatch.js?v=morning1'

const titles={deal:'Договори',permits:'Разрешения',act16:'В експлоатация'}
const labels={deal:'Договор',permits:'Разрешение за строеж',act16:'Удостоверение за въвеждане в експлоатация'}
const btn=(id,title,primary=false)=>`<button class="${primary?'primary':'pill'}" data-field="${id}">${title}</button>`
const line=(key,value)=>`<div><dt>${key}</dt><dd>${esc(value)}</dd></div>`
const source=r=>'https://app.eop.bg/today/'+r.tender
const recordURL=r=>'https://akt16.org/register/'+r.kind+'/'+r.slug+'/'
const year=r=>r.date.slice(0,4)
function tidy(q){return q.toLowerCase().replace(/[\s.№„“"-]+/g,' ').trim()}

export function catalogue(data,game){
 const byFile=new Map(),byId=new Map(),byPermit=new Map()
 for(const s of game.sites){
  byId.set(s.id,s)
  for(const item of s.items)byFile.set(item.id,{site:s,item})
 }
 for(const p of game.city.plans)if(p.parcel)byPermit.set(p.record,p)
 // Three 2023 design-and-build tenders, one playground per reported lot.
 // Exclude repairs, contracts covering multiple sites and planned amounts.
 const playgrounds=data.deals.filter(d=>[302015,316972,316981].includes(d.tender)&&
  d.report&&d.state==='Изпълнен'&&d.paid>0&&year(d)==='2023')
 const deals=data.deals.map(d=>{
  const {site:campus,item}=byFile.get(d.record)||{site:byId.get(grounds[d.id])}
  const site=d.id===109553&&campus?.hall?campus.hall:campus
  // Only a reviewed contract link may supply a sum. Other transfers for
  // the same building stay in its own dossier.
  const paid=d.paid??(item?.scope==='contract'?item.paid:null)
  // The linked 2025 notice describes extra work. C109553 itself is the original award.
  const title=d.id===109553?'Многофункционална спортна зала на 56. СУ':d.title
  return {...d,title,paid,kind:'deal',site,item,key:'c'+d.id,located:!!site?.visit,
   playgrounds:playgrounds.includes(d)?playgrounds:undefined,
   paidSource:d.report?'Отчетено като платено':'Свързани преводи',
   search:tidy([d.id,'C'+d.id,d.tender,title,exact(title),d.company,d.notice,d.report,site?.place,
    item?.record?.order,...d.annexes].join(' '))}
 })
 const docs=data.documents.map(d=>{
  const plan=byPermit.get(recordURL(d))
  const title=plan?.title||d.title
  const site=deals.find(r=>r.id===d.contract)?.site
  return {...d,plan,site,title,located:!!(plan||site?.visit),key:d.kind+'-'+d.slug,
   search:tidy([d.number,d.date,d.area,d.title,title,exact(d.title),...d.parcels].join(' '))}
 })
 return [...deals,...docs]
}
export function findRows(records,filter){
 const query=tidy(filter.q||'')
 return records.filter(r=>r.kind===filter.kind&&(!filter.year||year(r)===filter.year)&&
  (!filter.site||filter.site===r.site?.id)&&(!filter.located||r.located)&&
  (!filter.report||r.report)&&(!query||r.search.includes(query)))
}
function totals(r){
 const value=r.amended??r.agreed
 const metric=(caption,amount,share)=>`<div><small>${caption}</small><strong>${amount==null?'Няма данни':money(amount)}</strong>${share?'<small class="resident-share">'+esc(share)+'</small>':''}</div>`
 return `<div class="file-sums">${metric(r.amended?'След анекс':'Договорено',value)}${metric(r.paid==null?'Платено':r.paidSource,r.paid,residentLabel(r))}</div>`
}
// A historical entry is shown on arrival without changing site.items, which
// feeds the existing spending totals and payment matches.
export function streetFile(r){
 const deal=r.kind==='deal',value=r.amended??r.agreed
 return {archiveKey:r.key,id:r.item?.id||r.key,paid:r.paid,level:r.paid!=null?'paid':'planned',
  lines:{heading:(deal?'Договор C'+r.id:'№'+r.number)+' · '+date(r.date),title:r.title,
   note:deal?r.company:labels[r.kind],amount:value==null?'':money(value),
   label:(r.amended?'След анекс':'Договорено')+' · без ДДС',
   transfer:deal?r.paid==null?'Платено · няма данни':r.paidSource:'Виж документа',
   paid:r.paid==null?'':money(r.paid)}}
}
function dealSummary(r){
 return `<div class="file-type">Район „Люлин“ · Договор C${r.id}</div>
  <h3 data-exact>${esc(r.title)}</h3>${totals(r)}
  <div class="file-note">Без ДДС${!r.report&&r.paid!=null?' по договора. Преводите са по данни на СЕБРА.':''}</div>
  <dl class="file-facts">${line(r.company.includes(' · ')?'Фирми по договора':'Изпълнител',r.company)}${line('Подписан',date(r.date))}
   ${r.amended?line('Първоначална цена',money(r.agreed)):''}
   ${r.previous?line('Първоначален срок',date(r.previous)):''}
   ${r.until?line(r.previous?'Променен срок':'Краен срок по договор',date(r.until)):''}
   ${r.rate?line('Надбавка за 1 МВтч',money(r.rate)):''}
   ${r.lunch?line('Дневна ставка при подписване',money(r.lunch)):''}
   ${r.quoted!=null?line('Стойност в обявлението',money(r.quoted)):''}
   ${r.field!=null?line('Отчет · поле III.7',money(r.field)):''}
   ${line('Изпълнение',r.closed?r.state+' · '+date(r.closed):'Няма отчет в тази справка')}
   ${r.annexes.length?line('Анекси в ЦАИС',r.annexes.map(n=>'C'+n).join(', ')):''}
  </dl>
  ${r.field!=null?'<div class="file-check">За проверка · В отчета платената сума в IV.6 е по-висока от стойността в III.7. Какви единични цени и количества са използвани?</div>':''}
  ${r.id===82194?'<p>Липсва потвърдена обща цена на доставките.</p>':''}
  ${r.closed?'<div class="file-note">Датата на приключване е за изпълнението. Датите на отделните преводи не са посочени в този отчет.</div>':''}
  <div class="file-sources">${link(source(r),'ЦАИС ЕОП · '+r.tender)}${r.record?link('/share/public-money/?id='+r.record,'Досие и документи'):''}</div>
  <div class="file-note">Обявление F-${r.notice}${r.report?' · Приключване F-'+r.report+' · IV.6':''}${r.previous?' · Срокове в „Договори“':''}</div>`
}
function buildingSummary(r){
 return `<div class="file-type">${labels[r.kind]}</div><h3 data-exact>${esc(r.title)}</h3>
  <dl class="file-facts">${line('Документ','№ '+r.number+' от '+date(r.date))}
  ${r.plan?line('В сила от',date(r.plan.effective)):''}
  ${line('Местоположение',r.area||'Район „Люлин“')}
  ${line('Имот по КККР',r.parcels.join(', ')||'Няма отделен номер на имот')}</dl>
  <div class="file-note">${r.plan?'Границата на имота е ориентировъчна.':r.contract?'Показан е обектът по описание и местоположение.':'Отвори документа за точното описание. Категориите в източника се определят автоматично.'}</div>
  <p>${r.plan?.started?'В НАГ са публикувани протокол обр. 2 за откриване на строителната площадка и акт обр. 3. Точният етап не е потвърден.':r.kind==='permits'?'Разрешението е влязло в сила. Етапът на работата на място е неизвестен.':'Удостоверението важи за описания в него строеж или преустройство.'}</p>
  <div class="file-sources">${link(recordURL(r),'Виж документа') }${r.plan?link(r.plan.register,'НАГ'):''}${link('https://kais.cadastre.bg/bg/Map','Кадастър')}</div>
  <div class="file-note">Акт 16 Тракер (akt16.org) по данни на НАГ — Столична община</div>`
}
function preview(r){
 const badge=r.kind==='deal'?r.state||('C'+r.id):'№ '+r.number
 const sub=r.kind==='deal'?r.company:[r.area||'Район „Люлин“',r.parcels.slice(0,2).join(' · ')].filter(Boolean).join(' · ')
 return `<button class="file-result" data-key="${r.key}">
 <span class="file-overline">${date(r.date)}　·　${badge}${r.located?'<em>В 3D</em>':''}</span>
 <b data-exact>${esc(exact(r.title))} <span aria-hidden="true">›</span></b>
 <small translate="no">${esc(sub)}</small>${r.kind==='deal'?totals(r):''}</button>`
}
export function answers(task,deals){
 const val=(id,key)=>deals.find(r=>r.id===id)[key]
 const own=key=>val(task.id,key)
 const a=task.key==='increase'?difference(own('amended'),own('agreed')):
  task.key==='balance'?difference(own('agreed'),own('paid')):own(task.key)
 const options={
  paid:[own('agreed'),a,val(6533,'paid')],
  amended:[a,val(222662,'agreed'),own('agreed')],
  until:[own('date'),own('previous'),a],
  company:[val(222662,'company'),a,val(4701,'company')],
  agreed:[val(104261,'agreed'),val(202323,'agreed'),a],
  increase:[own('agreed'),a,own('amended')],
  closed:[a,own('date'),own('until')],
  balance:[0,own('agreed'),a]
 }[task.key]
 const show=n=>typeof n==='number'?money(n):['until','closed'].includes(task.key)?date(n):n
 return options.map(n=>({label:show(n),correct:n===a}))
}

let archive
export async function records(){
 if(!archive)archive=fetch(new URL('records.json',import.meta.url)).then(r=>{
  if(!r.ok)throw Error('Missing register')
  return r.json()
 }).catch(err=>{archive=null;throw err})
 return archive
}
export function mountFiles(root,data,game,page,api){
 const all=catalogue(data,game)
 const get=id=>all.find(r=>r.id===id)
 const done=progress(api.store.get('fieldwork'))
 const filter={kind:page.kind||'deal',q:'',year:'',site:page.site?.id,located:false,report:false}
 const action=(key,fn)=>{const b=root.querySelector('[data-field="'+key+'"]');if(b)b.onclick=fn}
 const dom=selector=>root.querySelector(selector)
 const open=(heading,content)=>{
  api.heading(heading)
  root.innerHTML=`<div class="records">${content}</div>`
  root.parentElement.scrollTop=0
 }
 function detail(r){
  const id=r.id||r.contract
  const task=tours.find(t=>t.id===id)
  const issue=id===109563||r.key==='act16-1299-10112023'
  const related=id?all.filter(d=>d!==r&&(d.id===id||d.contract===id)).sort((a,b)=>a.date.localeCompare(b.date)):[]
  open(r.kind==='deal'?'Договор':'Строителни документи',
   `<button class="file-back" data-field="list">‹ Строежи и сделки</button>
    ${r.kind==='deal'?dealSummary(r):buildingSummary(r)}
    ${issue?`<div class="file-check"><b>За проверка · бл. 030</b><br>Едно описание, два имота. В ${link(source(get(109563)),'C109563')} и ${link(recordURL(all.find(d=>d.contract===109563)),'разрешение №43')} е посочен 68134.4356.90. В ${link(recordURL(all.find(d=>d.key==='act16-1299-10112023')),'удостоверение №1299')} е 68134.4358.90. Кой номер е верен? Двата записа са отделни.</div>`:''}
    ${related.length?`<div class="file-related"><b>Още за обекта</b>${related.map((d,i)=>btn('doc'+i,(d.id?'Договор C'+d.id:(d.plan||d.kind==='permits'?'Разрешение':'Удостоверение')+' №'+d.number)+' · '+date(d.date)+'　›')).join('')}</div>`:''}
    <div class="actions">
     ${task?btn('investigate','Провери на терен',true):''}
     ${r.located?btn('visit','Виж на място',!task):''}
     ${r.site?.visit?btn('route','Маршрут'):''}
     ${r.plan?btn('plan','Контур и източници'):''}
     ${r.site?btn('site','Всички разходи на мястото'):''}
     ${btn('missions','Мисии')}
    </div>`)
  if(r.kind==='deal'){
   const review=priceReview(r.report||r.paid==null?r:r.item)
   if(review.childElementCount)dom('.file-facts').after(review)
  }
  api.address('records',r.key)
  action('investigate',()=>brief(task))
  action('visit',()=>r.plan?api.plan(r.plan):api.visit(r.site,streetFile(r)))
  action('route',()=>api.route(r.site,streetFile(r)))
  action('plan',()=>api.openPlan(r.plan))
  related.forEach((d,i)=>action('doc'+i,()=>detail(d)))
  action('site',()=>api.site(r.site))
  action('list',list);action('missions',missions)
 }
 function list(){
  api.address('records','1')
  open('Строежи и сделки',`<div class="file-toolbar">
   <button class="field-link" data-field="missions">◎　На терен · ${done.size}/${tours.length}　›</button>
   ${btn('map','Карта')}</div>
   <div class="file-tabs">${Object.entries(titles).map(([k,v])=>`<button data-kind="${k}" aria-pressed="${filter.kind===k}"><b>${all.filter(r=>r.kind===k).length}</b>${v}</button>`).join('')}</div>
   <div class="file-search"><input type="search" aria-label="Търси в избрания раздел" value="${esc(filter.q)}" placeholder="${filter.kind==='deal'?'Фирма, обект, №':'Имот, квартал, №'}">
   <select aria-label="Година на документа"><option value="">Година</option>${[...new Set(all.filter(r=>r.kind===filter.kind).map(year))].map(y=>`<option ${filter.year===y?'selected':''}>${y}</option>`).join('')}</select></div>
   <div class="file-picks"><label><input type="checkbox" name="located" ${filter.located?'checked':''}> В 3D</label>
   ${filter.kind==='deal'?`<label><input type="checkbox" name="report" ${filter.report?'checked':''}> С отчет</label>`:''}
   <small role="status"></small></div>
   ${filter.site?btn('clear',esc(page.site.place)+'　×'):''}
   ${bg?'':'<div class="file-note">Original documents, place names and company names are in Bulgarian.</div>'}
   <div id="fileRows"></div>
   <div class="file-bottom">${btn('prev','← Назад')}<small></small>${btn('next','Още →')}</div>
   <div class="file-note">${filter.kind==='deal'?'Без ДДС · По дата на подписване. Прегледани са '+data.tenders+' процедури на '+link('https://app.eop.bg/buyer/27287','район „Люлин“ в ЦАИС ЕОП')+'. За плащанията по месеци виж „Пари и карти“.':link('https://akt16.org/data/','Акт 16 Тракер (akt16.org)')+' по данни на НАГ — Столична община. Един документ може да е само за част от сграда.'} Проверка на ${date(data.checked)} г.</div>`)
  const rows=dom('#fileRows')
  function refresh(page=0){
   const results=findRows(all,filter),count=results.length
   filter.page=page
   const size=8,first=page*size
   dom('[role=status]').textContent=count+' '+(count===1?'запис':'записа')
   rows.innerHTML=results.slice(first,first+size).map(preview).join('')||'<p>Няма съвпадения в този раздел.</p>'+btn('reset','Изчисти филтрите')
   for(const b of rows.querySelectorAll('[data-key]'))b.onclick=()=>detail(results.find(r=>r.key===b.dataset.key))
   dom('.file-bottom').hidden=count<=size
   dom('.file-bottom small').textContent=(first+1)+' – '+Math.min(first+size,count)+' от '+count
   dom('[data-field=prev]').disabled=!page
   dom('[data-field=next]').disabled=first+size>=count
   for(const [id,d] of [['prev',-1],['next',1]])action(id,()=>{refresh(page+d);root.parentElement.scrollTop=0})
   action('reset',()=>change(filter.kind))
  }
  function change(kind){
   Object.assign(filter,{kind,q:'',year:'',site:null,located:false,report:false,page:0})
   list()
  }
  for(const b of root.querySelectorAll('[data-kind]'))b.onclick=()=>change(b.dataset.kind)
  dom('input[type=search]').oninput=e=>{filter.q=e.target.value;refresh()}
  dom('select').onchange=e=>{filter.year=e.target.value;refresh()}
  for(const box of root.querySelectorAll('[type=checkbox]'))box.onchange=()=>{filter[box.name]=box.checked;refresh()}
  action('missions',missions);action('map',api.map);action('clear',()=>change('deal'))
  refresh(filter.page)
 }
 function missions(){
  api.address('missions','1')
  const complete=done.size===tours.length
  const active=game.nav?.field
  open('На терен',`<div class="file-toolbar"><span class="file-type">${complete?'✓ Градски репортер':'Обществени поръчки'} · ${done.size}/${tours.length}</span>${btn('list','Строежи и сделки')}</div>
   <p>${complete?'Провери всички обекти. Можеш да повториш всяка мисия.':'Избери обект. Влез пеша в кръга и спри за снимка. Сравни сумите и датите в документите, за да завършиш репортажа.'}</p>
   <div class="field-stops">${tours.map((q,i)=>`<button data-case="${q.id}" class="${done.has(q.id)?'solved':''}">
   <span>${done.has(q.id)?'✓':'0'+(i+1)}</span><div><b>${q.name} · ${q.topic}</b><small>${q.lead}</small></div><b>›</b></button>`).join('')}</div>
   ${active?`<div class="actions">${btn('stop','Спри мисията') }${btn('resume','Продължи',true)}</div>`:''}
   <div class="file-note">Напредъкът се пази в този браузър. Кадрите са от играта и можеш да ги свалиш след проверката.</div>`)
  for(const b of root.querySelectorAll('[data-case]'))b.onclick=()=>brief(tours.find(t=>t.id===Number(b.dataset.case)))
  action('stop',api.stop);action('resume',api.resume);action('list',list)
 }
 function brief(task){
  const r=get(task.id),active=game.nav?.field===task
  api.address('missions',task.id)
  if(active&&game.nav.scanned)return quiz(task,r)
  const route=r?.site?.visit&&api.preview?.(task,r.site)
  const distance=d=>d>=1000?(d/1000).toFixed(2).replace('.',bg?',':'.')+(bg?' км':' km'):Math.round(d)+(bg?' м':' m')
  const note=route?.gate?
   (bg?'Пеша през входа на училището. Разстоянието е ориентировъчно.':'Walk through the school gate. Distance is approximate.'):
   (bg?'Пешият участък е измерен по права линия.':'Walking distance is measured in a straight line.')
  const legs=route?`<div class="field-trip">
   ${route.metres?`<div><small>${bg?'С кола':'Drive'}</small><strong>${distance(route.metres)}</strong></div><b aria-hidden="true">→</b>`:''}
   <div><small>${bg?'Пеша до кръга':'Walk to the marker'}</small><strong>≈ ${distance(route.gap)}</strong></div>
  </div><small class="file-note">${note}</small>` :''
  open(task.name,`<button class="file-back" data-field="missions">‹ Всички мисии</button>
   <div class="file-type">На терен · 0${tours.indexOf(task)+1}</div><h3>${task.topic}</h3>
   <p>${task.prompt}</p>
   <div class="file-note">Договор C${r.id} · ${date(r.date)} · ${link(source(r),'ЦАИС ЕОП')}</div>
   ${r?.site?.visit?`${legs}<p>${active&&!route?'Следвай синята стрелка. ':''}Влез пеша в кръга и спри за секунда. Играта ще запази кадър за репортажа.</p>
    <div class="actions">${btn('route',active?'Продължи':'Покажи маршрут',true)}${btn('start','Телепорт до обекта')}${active?btn('stop','Спри мисията'):''}</div>`:'<p>Мястото не се зареди. Можеш да видиш договора в „Строежи и сделки“.</p>'}`)
  action('missions',missions);action('stop',api.stop)
  action('start',()=>api.begin(task,r.site,true))
  action('route',()=>active?api.resume():api.begin(task,r.site,false))
 }
 function quiz(task,r){
  const options=answers(task,all)
  const frame=game.nav.photo
  open(task.name,`<div class="file-toolbar"><span class="file-type">Проверка · Обществена поръчка</span>${btn('retake','Нов кадър')}</div>
   <h3>${task.prompt}</h3><div class="field-proof">${dealSummary(r)}</div>
   <div class="field-choices">${options.map((q,i)=>btn(i,esc(q.label))).join('')}</div>
   <div role="status"></div><button class="file-back" data-field="missions">‹ Мисии</button>`)
  action('missions',missions)
  action('retake',()=>api.begin(task,r.site,true))
  options.forEach((option,i)=>action(i,()=>{
   if(!option.correct){
    dom('[data-field="'+i+'"]').classList.add('retry')
    dom('[role=status]').textContent=task.hint
    return
   }
   done.add(task.id);api.award?.(task);api.store.set('fieldwork',[...done].join(','))
   game.nav=null
   const next=tours.find(t=>!done.has(t.id))
   const f=findings(r)
   open(next?'Репортаж от '+task.name:'Градски репортер',`<div class="field-success">
    ${frame?'<div class="field-photo"><span>Кадър от играта</span></div>':''}
    <div class="file-type">✓ Проверки ${done.size}/${tours.length} · C${r.id} от ${date(r.date)}</div>
    <h3 data-exact>${esc(r.title)}</h3>${totals(r)}
    <div class="file-note">Суми без ДДС</div>
    <strong>${esc(f.result)}</strong>
    <dl class="file-facts">${line(r.company.includes(' · ')?'Фирми по договора':'Изпълнител',r.company)}${line('Изпълнение',f.status)}</dl>
    <div class="file-sources">${link(source(r),'ЦАИС ЕОП · '+r.tender)} <small>${r.report?'Отчет F-'+r.report+' · IV.6':'Обявление F-'+r.notice}</small></div>
   </div>
   <div class="actions">${next?btn('next','Следващ обект · '+next.name,true):btn('resume','Разгледай града',true)}${frame?btn('download','Свали репортажа'):''}${btn('copy','Копирай линк към договора')}${btn('deal','Виж договора')}${btn('missions','Мисии')}</div>
   <div role="status" class="file-note"></div>`)
   if(r.paid!=null)dom('.field-success').after(priceReview(r.report?r:r.item))
   api.address('records',r.key)
   if(frame){
    frame.setAttribute('aria-label','Изглед от играта при '+task.name)
    dom('.field-photo').prepend(frame)
    action('download',()=>printReport(task,r,frame))
   }
   action('copy',async()=>{
    const url=new URL('/share/lyulin/?records='+r.key,location.origin).href
    const status=dom('[role=status]')
    try{await navigator.clipboard.writeText(url);status.textContent='Линкът към досието е копиран.'}
    catch{status.textContent=url}
   })
   action('next',()=>brief(next));action('resume',api.stop);action('deal',()=>detail(r));action('missions',missions)
  }))
 }
 if(page.quick){
  const task=tours.find(t=>!done.has(t.id))
  const site=task&&get(task.id)?.site
  if(site?.visit)api.begin(task,site,false)
  else missions()
 }
 else if(page.missions)missions()
 else if(page.task)brief(page.task)
 else if(page.key&&all.some(r=>r.key===page.key))detail(all.find(r=>r.key===page.key))
 else list()
}
