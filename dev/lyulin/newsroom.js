import {t as ui,bg as bulgarian} from './language.js?v=links51'
import {dossier,localLead} from './street-leads.js?v=city4'
import {rows,ids,sources,docs,esc,money,fields,date,labels,sum,months} from '../public-money/model.js'
import {projectEvidence} from '../public-money/projects.js'
import {execution,projectTerms} from "../public-money/execution.js"
import {draft,mailURL} from '../public-money/audit.js'
import {mountTrace,traceState,trailNote} from '../public-money/trace.js'
import {sectors,rank as groupRank} from '../public-money/flows.js'
import {assessment,residentLabel,populationSource} from './resident.js'
import {activity,latestPeriod,notebook,rankAt,ranks,findRows,statement,watched,snapshot,changes,changeCount,earlierPayment,recordValue,euros,firm,isContract,isPayment,siteOf,comparable} from './notebook.js?v=city4'
import {dist} from './world.js'
import {pedalSite} from './street-stories.js?v=links51'
import {tours,progress} from './fieldwork.js'
import {clockText,weatherNames} from './neighborhood.js?v=links51'

const base='https://www.theprivilegedcompany.com/share/public-money/'
const url=r=>base+'?id='+encodeURIComponent(r.id)
const safe=(href,title)=>/^https:\/\//.test(href)?`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`:''
const sub=t=>`<div class="nd-sub">${esc(t)}</div>`
const sourceTitle=value=>`<h3 translate="no">${esc(value)}</h3>`
const heading=t=>`<h3>${esc(t)}</h3>`
const tile=t=>`<section class="nd-tile">${t}</section>`
const badge=t=>`<span class="nd-tag">${esc(t)}</span>`
const fact=(k,v)=>v==null||v===''?'':`<div class="nd-fact"><span>${esc(k)}</span><b>${esc(v)}</b></div>`
const options=(items,selected)=>Object.entries(items).map(([v,k])=>`<option value="${esc(v)}" ${String(selected)===v?'selected':''}>${esc(k)}</option>`).join('')
const valueText=r=>euros(r)==null?'Без обща сума':money(euros(r))
const kindText=r=>isPayment(r)?'Платено':fields[recordValue(r)]||r.status||'Документ'
const when=r=>r.date?date(r.date):r.year+' г.'
const locationName=r=>siteOf(r)?r.place:'Без точка на картата'
const lookup=(game,r)=>game.sites.find(s=>s.id===siteOf(r))
const company=x=>x?.company||'Няма публикувано име'
const byAmount=(a,b)=>euros(b)-euros(a)
const icons={map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',watch:'M5 3h14v18l-7-5-7 5z',payments:'M4 20h16M6 17v-6m6 6V4m6 13V8',mail:'M3 5h18v13H9l-5 3v-3H3zM7 10h10m-10 4h6',photos:'M3 6h5l2-3h4l2 3h5v15H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',home:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',work:'M4 7h16v13H4zM9 7V4h6v3m-12 5h18m-9-1v3',car:'M3 16v-5l3-6h12l3 6v5H3zm0-6h18M5 16v3m14-3v3M6 13h2m8 0h2',desk:'M6 3h13v18H6zM3 7h5m-5 5h5m-5 5h5M11 8h5m-5 4h5',tools:'M4 6h8m4 0h4M4 12h3m4 0h9M4 18h10m4 0h2M12 4v4h4V4zM7 10v4h4v-4zM14 16v4h4v-4z',bus:'M5 19V5q0-2 7-2t7 2v14H5zM5 12h14M8 16h1m6 0h1M7 19v2m10-2v2',radio:'M3 8h18v13H3zM3 8l15-6M13 13h5m-5 4h4M10 15a2 2 0 1 1-4 0 2 2 0 1 1 4 0'}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`

export function reporter(game,api){
 let storage
 try{storage=localStorage}catch{}
 const book=notebook(storage),{info}=book
 const local=game.district
 const trace=traceState()
 const years=[...new Set(rows.filter(isPayment).map(r=>r.year))].sort((a,b)=>b-a)
 const latest=latestPeriod(rows)
 const picked=progress(api.store.get('fieldwork'))
 for(const id of picked)book.award('mission'+id,'Проверка · '+tours.find(t=>t.id===id).name,90,35)
 let notices=[]
 let previousShot,lastField,board={kind:'paid',year:years[0],sector:'district'},returnView='payments'
 let serial=0
 const mark=()=>{
  notices=rows.length?info.watches.map(w=>changes(w,watched(w,rows))):[]
  const n=notices.filter(c=>changeCount(c)>0).length
  document.getElementById('handset').classList.toggle('updated',n>0)
 }
 mark()
 const saveShot=(frame,site,task)=>{
  if(!frame?.width)return
  const side=info.camera?920:560,k=Math.min(1,side/Math.max(frame.width,frame.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(k*frame.width);canvas.height=Math.round(k*frame.height)
  canvas.getContext('2d').drawImage(frame,0,0,canvas.width,canvas.height)
  const shot={src:canvas.toDataURL('image/jpeg',.76),site:site?.id,task,at:Date.now(),label:site?.place||game.city.street(game.player.x,game.player.z,true).name||'Люлин'}
  if(frame.dataset?.pedal){shot.pedal=true;shot.label='Снимка за ПЕДАЛ'}
  info.album.unshift(shot)
  info.album.length=Math.min(12,info.album.length)
  if(site)book.award('shot'+site.id,'Кадър · '+site.place,15)
  book.save()
 }
 function capture(){
  const photo=game.stories.photo
  if(photo&&photo!==previousShot){
   previousShot=photo
   // Only associate a pin near the camera centre. This is a game illustration.
   const candidates=game.lens?.deck||photo.dataset.pedal?[]:game.sites.filter(s=>s.pin&&dist(s.pin,game.person)<48).map(s=>{
    const proj=api.project(s.pin,2.4)
    return {s,error:proj.visible?Math.abs(proj.x/innerWidth-.5):1}
   }).filter(v=>v.error<.3).sort((a,b)=>a.error-b.error)
   // The approach is associated with the selected marker. Ignore
   // nearby addresses behind the player and avoid tagging across a block.
   const site=candidates.find(v=>v.s.id===siteOf(ids[info.lead]||{}))?.s||candidates[0]?.s
   saveShot(photo,site)
   if(site)local.say('Кадър · '+site.place+'   /   Телефон → Кадри')
  }
  if(game.nav?.photo&&lastField!==game.nav.photo){
   lastField=game.nav.photo
   saveShot(lastField,game.sites.find(s=>s.id===api.active()?.id),game.nav.field?.id)
  }
 }
 function show(root,page={}){
  const token=++serial
  const {tab='phone',id}=page
  const screen=(tab,params={})=>api.panel('phone',{...params,tab})
  const open=id=>screen('detail',{id})
  const commands=[]
  const btn=(title,fn,cls='',attrs='')=>`<button type="button" class="${cls}" data-nd="${commands.push(fn)-1}" ${attrs}>${title}</button>`
  const linkTab=(title,tab,cls='')=>btn(title,()=>screen(tab),cls)
  const actions=(...a)=>`<div class="nd-actions">${a.join('')}</div>`
  const go=(name,label,opts)=>btn(label,()=>api.panel(name,opts))
  const toast=t=>{root.querySelector('[data-news]').textContent=t}
  const run=fn=>()=>{const result=fn();if(result)toast(result);else api.resume()}
  const pick=(title,fn)=>btn(title,()=>{fn();book.save();screen(tab)})
  const note=label=>`<small>${esc(label)}</small>`
  const siteCard=s=>s?actions(btn('Досие',()=>api.openSite(s)),s.visit?btn('На място',()=>api.atSite(s,s.items[0],true)):'',s.pin?btn('GPS',()=>api.routeSite(s,s.items[0])):''):''
  const row=r=>btn(`<small>${esc(when(r))} · ${esc(ui(kindText(r)))}</small><strong translate="no">${esc(r.title)}</strong><span translate="no">${esc(r.company||r.authority)}</span><b>${valueText(r)} ›</b>`,()=>{if(tab!=='detail')returnView=tab;open(r.id)},'nd-line',`data-doc-id="${esc(r.id)}"`)
  const summary=arr=>{
   const s=statement(arr)
   return `<div class="nd-number">${money(s.total/100)}</div>${sub(s.count+' изходящи превода · брутно')}${fact('Без точка на картата',s.missing+' · '+money(s.unplaced/100))}`
  }
  const watch=(type,key,name)=>{
   if(!key)return ''
   const yes=info.watches.some(w=>w.type===type&&w.key===key)
   return btn((yes?'✓ Следя ':'＋ Следи ')+({firm:'фирмата',site:'мястото',row:'записа',payer:'всички преводи на района'})[type],()=>{
    book.follow(type,key,name,rows);mark();screen(tab,page)
   },yes?'nd-chosen':'',`aria-pressed="${yes}" data-follow="${type}"`)
  }
  const watchDistrict=()=>watch('payer','district','Район „Люлин“ · всички години')
  const pageSize=20,offset=page.offset||0
  const listing=list=>list.slice(offset,offset+pageSize).map(row).join('')+
   actions(offset?btn('‹ Предишни',()=>screen(tab,{...page,offset:offset-pageSize})):'',
   offset+pageSize<list.length?btn('Още '+Math.min(pageSize,list.length-pageSize-offset)+' →',()=>screen(tab,{...page,offset:offset+pageSize})):'')
  const filtered=opts=>{board={...opts};screen('payments')}
  const coverage=(y,m)=>!latest?'Няма данни':m?months[+m-1]+' '+(y||'· всички години'):y&&+y!==latest.year?y+' г.':'01.01.'+(y||years.at(-1))+' – '+date(latest.end)
  const alerts=notices.filter(c=>changeCount(c)>0).length
  const rank=rankAt(info.xp)
  const titles={phone:'Моят телефон',payments:'Поток на средствата',detail:'Документ',watch:'Следя',desk:'Редакция',photos:'Кадри',mail:'Съобщения',work:'Работа и сметка',car:'Гараж',home:'У дома',tools:'Действия',radio:'Радио Люлин',quiz:'По следите на превода',evidence:'Проверка на място'}
  let title=titles[tab],out='',attach=()=>{}
  const traceLink=()=>btn('Преводи без точен адрес · Кой получава парите? →',()=>screen('trace'),'nd-trace')
  const challenge=(r)=>{
   const site=lookup(game,r),{shot,noted,ready}=dossier(info,r)
   if(!site?.visit)return ''
   const pick=()=>{info.lead=r.id;book.remember(r.id);screen('desk')}
   return tile(badge('Теренен репортаж')+heading(site.place)+
    (ready?sub('Готово · документ, бележка и кадър от играта.'):
     sub([!info.clips.includes(r.id)&&'Запази документа',!noted&&'Добави бележка',!shot&&'Снимай на място'].filter(Boolean).join(' → ')))+
    (shot?`<img src="${shot.src}" alt="Илюстрация от играта">`:note('Насочи камерата към знака € на по-малко от 48 м.'))+
    actions(info.lead!==r.id&&!ready?btn('Започни репортаж',pick,'nd-go'):'',
     tab==='desk'?btn('Документ и бележка',()=>{returnView='desk';open(r.id)}):'',
     !shot?btn('До обекта',()=>{info.lead=r.id;book.remember(r.id);game.investigating=true;api.atSite(site,site.items[0],true)}):'',
     ready?btn('Свали илюстриран репортаж',()=>{printable(info,r,shot);book.award('report'+site.id,'Репортер · '+site.place,55,20);screen(tab,page)},'nd-go'):'',
     info.lead===r.id?btn('Махни от фокуса',()=>{delete info.lead;book.save();screen(tab,page)}):''))
  }
  const warn=()=>book.saved?'':sub('Няма място за запис или браузърът блокира паметта. Новите промени са само в тази сесия.')
  const apps=[
   ['payments','Разходи'],['watch','Следя'+(alerts?' · '+alerts:'')],['desk','Редакция'],
   ['map','Карта',()=>api.panel('map')],['photos','Кадри'],['mail','Сигнали'],
   ['home','Дом'],['work','Работа'],['car','Гараж'],
   ['bus','Транспорт',()=>api.panel('journeys')],['radio','Радио'],['tools','Действия']]
  if(tab==='phone'){
   const recent=findRows(rows,{kind:'paid',year:years[0],sector:'district'})
   out=`<div class="nd-strip">${badge('Люлин · '+clockText(local.hour))}${note(weatherNames[local.weather]+' · '+Math.round(local.energy)+'% сили')}</div>`
   out+=recent.length?btn(`<small>РАЙОН „ЛЮЛИН“ · СЕБРА</small>${summary(recent)}${sub(coverage(years[0])+'   ›')}`,()=>filtered({kind:'paid',year:years[0],sector:'district'}),'nd-hero','id="nd-budget"'):sub('Няма заредени преводи. Презареди страницата за нов опит.')
   out+=traceLink()
   if(alerts)out+=linkTab('Нови данни по '+alerts+' наблюдения →','watch','nd-go')
   out+=`<nav class="nd-apps">${apps.map(([k,label,fn])=>btn(icon(k)+esc(label),fn||(()=>screen(k)),'',`data-app="${k}"`)).join('')}</nav>`
   out+=btn(`<span>${rank+1} / 8 · ${info.xp} т.</span><strong>${ranks[rank]}</strong><progress value="${Math.min(700,info.xp)}" max="700"></progress>`,()=>screen('desk'),'nd-line')
   out+=actions(go('records','Осем мисии',{missions:true}),go('pause','Пауза'),btn('Как се играе',()=>api.panel('help')))
  }else if(tab==='trace'){
   title='Къде отиват парите?'
   out+='<div class="tr-ledger"></div>'
   attach=()=>mountTrace(root.querySelector('.tr-ledger'),rows,trace,id=>{returnView='trace';open(id)},saveCSV)
  }else if(tab==='payments'){
   const list=findRows(rows,board)
   const paid=board.kind==='paid'
   const first=list[0],name=board.party?first?.company:board.site?first?.place:''
   if(name)out+=heading(name)
   if(board.site&&name)out+=actions(watch('site',board.site,name))
   if(board.party&&name)out+=actions(watch('firm',board.party,name))
   if((board.site||board.party)&&list.some(isPayment)&&!paid){
    out+=tile(badge('СЕБРА · '+coverage(board.year))+summary(list)+note('Отделно от договорите и плановете.'))
   }
   if(board.category)out+=actions(btn(esc(board.category)+' ×',()=>filtered({...board,category:''}),'nd-chosen'))
   if(board.unnamed)out+=badge('Без посочено име на получателя')
   const select=(key,label,items)=>`<select name="${key}" aria-label="${label}">${options(items,board[key]||'')}</select>`
   out+=`<form id="nd-filter"><input name="query" aria-label="Търсене" placeholder="Фирма, обект, фактура…" value="${esc(board.query)}" maxlength="120">
    ${select('kind','Вид',{'':'Всички документи',paid:'Платено · СЕБРА',deal:'Договори',change:'Анекси',...(rows.some(r=>r.received!=null)?{incoming:'Постъпления'}:{}),issue:'За сверяване'})}
    ${select('year','Година',{'':'Всички години',...Object.fromEntries([...new Set(rows.map(r=>r.year))].map(y=>[y,y]))})}
    ${select('sector','Наредител',{'':'Всички наредители',...Object.fromEntries(Object.entries(sectors).filter(([k])=>!['all','income'].includes(k)))})}
    ${select('month','Месец',{'':'Всички месеци',...Object.fromEntries(months.map((m,i)=>[String(i+1).padStart(2,'0'),m]))})}
    <label><input type="checkbox" name="unplaced" ${board.unplaced?'checked':''}> Без точка на картата</label>
    <button class="nd-go">Покажи</button></form>`
   attach=()=>{
    const form=root.querySelector('form')
    form.onsubmit=e=>{
     e.preventDefault()
     const v=Object.fromEntries(new FormData(form))
     if(v.kind!=='paid'){v.sector='';v.month=''}
     if(v.kind!=='paid'){v.unnamed=false;v.category=''}
     filtered({...board,...v,unplaced:!!v.unplaced})
    }
    form.onchange=e=>{
     if(e.target.name==='query')return
     if(['sector','month'].includes(e.target.name))form.elements.kind.value='paid'
     form.requestSubmit()
    }
   }
   out+=actions(btn('Изчисти филтрите',()=>filtered({kind:'paid',year:years[0]})),go('spending','Анализи и карти'),safe(base+'#numbers?period=y24','Архив 2022–2024'))
   if(paid&&list.length){
    const groups=groupRank(list,'paid','company')
    const top=groups.slice(0,5)
    out+=tile(badge('СЕБРА · '+coverage(board.year,board.month))+summary(list)+note('Сборът може да включва вътрешни преводи. Липсват малките плащания и ведомостите за заплати.'))
    if(board.sector==='district'&&!board.site&&!board.party){
     if(+board.year===2026&&!board.month)out+=traceLink()
     out+=actions(watchDistrict())
    }
    const trend=activity(rows,board)
    if(trend){
     const peak=Math.max(1,...trend.series.map(s=>s.total))
     const diff=trend.total-trend.prior
     out+=tile((trend.series.length>1?badge('По месеци · натисни колона')+'<div class="nd-trend">'+trend.series.map(({m,count,total})=>btn(
      '<i style="height:'+Math.max(3,68*total/peak)+'px"></i>'+months[m-1],()=>filtered({...board,month:String(m).padStart(2,'0')}),'','aria-label="'+months[m-1]+' · '+count+' превода · '+money(total/100)+'"')).join('')+'</div>':
      btn('Всички месеци',()=>filtered({...board,month:''})))+
      (trend.prior!=null?fact('Същият период на '+(trend.year-1)+' г.',money(trend.prior/100))+fact('Разлика в преводите',(diff>0?'+':'')+money(diff/100)):''))
    }
    const purposes=groupRank(list,'paid','category')
    if(!board.category&&purposes.length>1)out+='<details class="nd-purposes"><summary>За какво са преводите? · '+purposes.length+' категории</summary>'+purposes.map(g=>btn(esc(g.name)+' · '+money(g.value),()=>filtered({...board,category:g.name}),'nd-line')).join('')+'</details>'
    out+=heading('Най-големи получатели')+top.map(g=>btn(`<span>${esc(g.name)}</span><b>${money(g.value)}</b><i style="width:${Math.max(.4,100*g.value/top[0].value)}%"></i>`,()=>{
     const r=list.find(r=>r.company===g.name)
     if(r)filtered({...board,party:firm(r)})
     else filtered({...board,unnamed:true})
    },'nd-bar')).join('')
    out+=actions(btn('Без точка',()=>filtered({...board,unplaced:true})),btn('Свали CSV',()=>exportRows(list)))
   }
   out+=heading('Записи · '+list.length)+listing(list)
   if(!list.length)out+=sub('Няма съвпадения в заредените данни. Изчисти филтрите или избери друга година.')
  }else if(tab==='detail'&&Object.hasOwn(ids,id)){
   const r=ids[id],site=lookup(game,r),value=recordValue(r)
   const {direct,group}=projectEvidence(r)
   const payments=isPayment(r)?[r]:direct||[]
   const reviewed=payments.length?{id:r.id,paid:sum(payments,'paid'),payments}:null
   const ref=draft(r)
   out+=btn('‹ Назад',()=>page.transfer?open(page.transfer):screen(returnView),'nd-back')
   out+=tile(badge(when(r)+' · '+(labels[r.type]||'Документ'))+sourceTitle(r.title)+
    sub(kindText(r)+(r.vat?' · '+r.vat:''))+`<div class="nd-number">${valueText(r)}</div>`+
    (value==='amended'?fact('Първоначално',money(euros(r,'agreed'))):'')+
    (isContract(r)?fact('Свързани плащания',direct?.length?money(sum(direct,'paid')):'Няма потвърден превод по договора'):'')+
    fact(isPayment(r)?'Наредител':'Възложител / институция',r.authority)+fact(isPayment(r)?'Получател':'Изпълнител',r.company)+
    fact('Категория',r.category)+fact('Договор',r.dossier?.local||r.contract)+fact('Фактура',r.invoice)+fact('Статус',r.status)+fact('Ориентир',locationName(r))+
    (reviewed?note(residentLabel(reviewed)+' · условен дял, ')+safe(populationSource,'НСИ 2025'):'')+siteCard(site))
   out+=trailNote(r,lead=>btn(esc(lead.title)+' ›',()=>screen('detail',{id:lead.id,transfer:r.id})))
   if(!r.month)out+=projectTerms(execution(r,group))
   out+=actions(watch('row',r.id,r.title),watch('firm',firm(r),r.company),watch('site',siteOf(r),r.place))
   out+=actions(btn(info.clips.includes(id)?'✓ В редакцията':'Запази документа',()=>{book.remember(id);book.award('clip','Първи документ');screen(tab,page)},'nd-go'),
    btn('Картичка за споделяне',()=>poster(r)),btn('Копирай линк',async()=>{try{await navigator.clipboard.writeText(url(r));toast('Копирано')}catch{toast(url(r))}}))
   if(isPayment(r)){
    const matched=rows.filter(x=>x.id!==r.id&&!x.month&&projectEvidence(x).direct?.includes(r))
    if(matched.length)out+=heading('Връзка по документ')+matched.map(row).join('')
   }
   out+=heading('Документални следи')+`<div class="nd-sub" translate="no">${esc(r.ref)}</div>`+actions(...docs(r).map((href,i)=>safe(href,ui('Източник')+' '+(i+1))),safe(url(r),'Регистър'))
   if(r.note)out+=`<div class="nd-sub" translate="no">${esc(r.note)}</div>`
   if(r.dossier?.note)out+=`<div class="nd-sub" translate="no">${esc(r.dossier.note)}</div>`
   for(const flag of r.flags||[])out+=`<div class="nd-flag">${heading(flag.title)}${sub(flag.question)}${flag.proof.map(([href,t])=>safe(href,t)).join(' ')}</div>`
   if(reviewed&&assessment(reviewed))out+=tile(badge('AI коментар · мнение')+`<p>${esc(assessment(reviewed))}</p>`)
   out+=actions(`<a href="${esc(mailURL(ref.to,ref.subject,ref.body))}">Поискай справка от ${esc(ref.to.name)} ↗</a>`)
   out+=note('Чернова в твоята поща. Попълваш и изпращаш лично.')
   out+=`<label class="nd-notes">Моя бележка<textarea id="nd-note" maxlength="1000" placeholder="Какво остава да се провери?">${esc(info.notes[id])}</textarea></label>`+
    actions(btn('Запази бележката',()=>{const n=root.querySelector('#nd-note').value.trim();if(n){book.remember(id);info.notes[id]=n}else delete info.notes[id];toast(book.save()?'Бележката е обновена на това устройство.':'Няма място за запис.');if(site?.visit){screen(tab,page);toast(book.saved?'Бележката е запазена · виж „Теренен репортаж“.':'Няма място за запис.')}},'nd-go'))
   if(site?.visit)out+=challenge(r)
   if(direct?.length)out+=heading('Сверени преводи')+direct.map(row).join('')
   if(r.company){
    const connected=rows.filter(x=>firm(x)===firm(r))
    const offices=groupRank(connected.filter(isPayment),'paid','authority')
    out+=heading('По име на фирма')+sub(r.company)+actions(btn('Всички документи · '+connected.length,()=>filtered({party:firm(r)})))
    if(offices.length)out+=tile(note('Наредители по СЕБРА · '+coverage())+offices.map(x=>fact(x.name,money(x.value))).join('')+note('Групиране по изписано име, без автоматично приписване към договор.'))
   }
   const similar=comparable(r,rows)
   if(similar.length)out+=heading('За сравнение')+note('Сходни заглавия и еднакво отбелязване на ДДС. Провери обхвата и количествата.')+similar.map(row).join('')
  }else if(tab==='watch'){
   out+=sub('При отваряне на играта ще виждаш нови и променени записи след обновяване на данните в сайта. Следенето се пази в този браузър.')
   if(rows.length&&!info.watches.some(w=>w.type==='payer'))out+=actions(watchDistrict())
   if(!info.watches.length)out+=heading('Кого искаш да следиш?')+linkTab('Намери плащане','payments','nd-go')
   info.watches.forEach((w,i)=>{
    const a=watched(w,rows),c=notices[i]
    const previous=k=>{
     const prior=earlierPayment(w,k)
     return prior?sub('Преди · '+date(prior.date)+' · '+(prior.company||'Без получател')+' · '+money(prior.paid)):sub(k)
    }
    out+=tile(badge(({firm:'Фирма',row:'Документ',site:'Място',payer:'Наредител'})[w.type])+
     heading(w.name)+sub(!c?'Няма връзка с данните':changeCount(c)?'Нови '+c.added.length+' · Променени '+c.modified.length+' · Отпаднали '+c.removed.length:'Без промяна')+
     (w.at?note('Спрямо запазеното на '+new Date(w.at).toLocaleDateString('bg-BG')):'')+
     (a.some(isPayment)?summary(a)+note('СЕБРА · '+coverage()):'')+
     (c?c.added.map(k=>badge('Нов запис')+row(ids[k])).join('')+c.modified.map(k=>badge('Променен запис')+previous(k)+row(ids[k])).join('')+
      c.removed.map(k=>badge('Липсва в текущите данни')+previous(k)).join(''):'')+
     actions(a.length?btn('Отвори · '+a.length,()=>{if(w.type==='row'){returnView='watch';open(w.key)}else filtered(w.type==='payer'?{kind:'paid',sector:w.key}:{[w.type==='firm'?'party':'site']:w.key})}):'',
      c&&changeCount(c)?btn('Видях промените',()=>{w.baseline=snapshot(a);w.at=Date.now();book.save();mark();screen(tab)}):'',
      btn('Спри следенето',()=>{info.watches.splice(i,1);book.save();mark();screen(tab)})))
   })

  }else if(tab==='board'){
   title='Моите разследвания'
   out+=tile(badge('Редакция · у дома')+heading('Проверки на място · '+progress(api.store.get('fieldwork')).size+' / '+tours.length)+
    sub(info.clips.length?'Запазени документи · '+info.clips.length:'Запази документ от „Разходи“ в телефона, за да го видиш тук.'))
   for(const k of info.clips){
    if(!Object.hasOwn(ids,k))continue
    const r=ids[k]
    out+=tile(badge(when(r))+sourceTitle(r.title)+sub(kindText(r)+' · '+valueText(r))+
     (info.notes[k]?`<div class="nd-sub" translate="no">${esc(info.notes[k])}</div>`:'')+safe(url(r),'Виж документа ↗'))
   }
   out+=btn('Стани от бюрото',api.resume,'nd-go')
  }else if(tab==='desk'){
   const done=progress(api.store.get('fieldwork'))
   out+=tile(badge('Ниво '+(rank+1)+' · '+info.xp+' т.')+heading(ranks[rank])+sub('Проверки на място · '+done.size+' / '+tours.length)+
    actions(go('records','На терен',{missions:true}),linkTab('Нови задачи','mail'),go('records','Строежи и сделки')))
   const lead=info.lead&&Object.hasOwn(ids,info.lead)?ids[info.lead]:info.clips.map(k=>ids[k]).find(r=>r&&dossier(info,r).ready)
   if(lead)out+=challenge(lead)
   else out+=tile(badge('Теренен репортаж')+sub('Избери превод за обект наблизо, напиши бележка и направи кадър от играта.')+linkTab('Намери обект','assign','nd-go'))
   out+=heading('Моите документи')+actions(btn('Свали репортаж',()=>{const text=info.clips.filter(k=>Object.hasOwn(ids,k)).map(k=>{const r=ids[k];return [when(r)+' · '+r.title,kindText(r)+' · '+valueText(r),r.authority,r.company,r.ref,url(r),...docs(r),info.notes[k]?'Моя бележка · '+info.notes[k]:''].filter(Boolean).join('\n')}).join('\n\n');if(!text){toast('Първо запази документ.');return}save('data:text/plain;charset=utf-8,'+encodeURIComponent('Люлин · моя проверка\n\n'+text),'report.txt')}))+sub('Документите, бележките и кадрите остават в този браузър.')
   if(!info.clips.length)out+=linkTab('Запази първия си документ','payments','nd-go')
   for(const k of info.clips){
    const r=Object.hasOwn(ids,k)?ids[k]:null
    out+=tile((r?row(r):sub('Липсващ документ · '+k))+(info.notes[k]?`<div class="nd-sub" translate="no">${esc(info.notes[k])}</div>`:'')+
     actions(btn('Премахни от таблото',()=>{info.clips=info.clips.filter(v=>v!==k);book.save();screen(tab)})))
   }
   out+=linkTab('Кадри от обектите','photos')+heading('Постижения')
   out+=info.trophies.map(t=>fact(t.label,'+'+t.points+' т.')).join('')||sub('Запази документ, проследи обект или реши мисия.')
  }else if(tab==='photos'){
   out+=actions(btn('Снимай',run(()=>api.snap()),'nd-go'),btn('Фото режим',run(api.camera)),btn('Повторение',run(api.replay)))
   const ready=!!game.stories.parkingTarget
   out+=tile(badge('ПЕДАЛ')+heading('„Само за пет минути.“')+
    sub(ready?'Снимай колата с жълтата стрелка.':'Приближи се пеша до паркирана кола и избери „Снимай за ПЕДАЛ“.')+
    actions(ready?btn('Снимай за ПЕДАЛ',run(()=>api.snap(true)),'nd-pedal'):'',safe('https://'+pedalSite+'/',pedalSite))+
    sub('Кадрите остават в играта. Не се изпращат сигнали.'))
   out+=sub('Последните 12 кадъра са от играта. Ориентирът показва какво има наблизо. Истинските снимки и документите са в източниците.')
   for(const [i,p] of info.album.entries()){
    if(!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(p.src))continue
    const site=game.sites.find(s=>s.id===p.site)
    out+=tile(`<img src="${p.src}" alt="Кадър от играта">`+heading(p.label)+sub(new Date(p.at).toLocaleString('bg-BG'))+
     siteCard(site)+actions(`<a href="${p.src}" download="lyulin-${p.pedal?'pedal-':''}${i}.jpg">Свали</a>`,
      p.task&&tours.some(t=>t.id===p.task)?go('records','Проверка',{task:tours.find(t=>t.id===p.task)}):'',
      btn('Изтрий',()=>{info.album.splice(i,1);book.save();screen(tab)})))
   }
  }else if(tab==='mail'){
   out+=tile(badge('Мама · в играта')+heading(game.life.message)+btn('Прибирам се',()=>screen('home')))
   out+=heading('Задачи за редакцията')+sub('Въпросите са игрови. Преводите са от СЕБРА.')
   const leads=assignments()
   const count=leads.filter(r=>solved(r)).length
   out+=sub('Решени · '+count+' / '+leads.length)
   for(const [i,r] of leads.entries()){
    const enabled=i<=count+1||solved(r)
    out+=btn(note((solved(r)?'✓ ':enabled?'':'Заключено · ')+when(r))+
     `<strong translate="no">${esc(r.title)}</strong><b>${solved(r)?'Преглед':enabled?'Провери превода →':'Завърши предишна проверка'}</b>`,
     ()=>screen('quiz',{id:r.id}),'nd-line',enabled?'':'disabled')
   }
   out+=heading('Квартална хроника')+note('Измислени истории от играта')+info.chat.map(x=>tile(sub(x))).join('')
  }else if(tab==='quiz'&&ids[id]){
   const r=ids[id],site=lookup(game,r),quiz=question(r)
   out+=tile(badge('СЕБРА · '+when(r))+sourceTitle(r.title)+sub('Коя сума е преведена на '+company(r)+'?')+`<div class="nd-sub" translate="no">${esc(r.ref)}</div>`+safe(sources[r.source].url,'Свери с източника'))
   out+=actions(btn('Виж документа',()=>{returnView='mail';open(id)}),linkTab('Друг сигнал','mail'))+siteCard(site)
   if(solved(r))out+=heading('✓ '+money(euros(r)))+sub('Запазихме записа на таблото в редакцията.')+linkTab('Към таблото','desk')
   else out+=quiz.map(x=>btn(money(euros(x)),()=>{
    if(x!==r){toast('Провери сумата за '+when(r)+' и номера на реда.');return}
    book.award('case'+id,'Проверен превод · '+when(r),40,15);book.remember(id);screen(tab,page)
   },'nd-line')).join('')+note('Вариантите са от различни записи. Само един е верен за задачата.')
  }else if(tab==='work'){
   out+=tile(badge('Игрова сметка')+heading(money(info.cash))+sub('Виртуални пари за услуги в играта. Печелиш от проверки, доставки и превоз на пътници.'))
   out+=actions(btn('Куриер · 12 €',run(()=>local.delivery())),btn('Стани максимче',run(api.taxi)),btn('Карай трамвай 8',run(()=>api.transport('tram'))),go('journeys','Автобуси и тролеи'))
   out+=sub('За куриерска поръчка занеси документи до посоченото място. С трамвая спирай на различни спирки за възнаграждение.')
   out+=heading('Последни операции')+info.bank.map(b=>fact(b.label,(b.value>0?'+':'')+money(b.value))).join('')
  }else if(tab==='home'){
   out+=tile(badge('Блок '+game.life.home.brand)+heading(game.life.address)+sub('Прибери се до входа. На третия етаж те чака мама. Влез в асансьора или тръгни по стълбите вляво.'))
   out+=actions(btn('Прибери се',run(api.apartment),'nd-go'),btn('Маршрут до дома',run(api.routeHome)),btn('Покрив · панорама',run(api.roof)),linkTab('Табло с документи','desk'),btn('Позвъни на мама',run(()=>local.call('mum'))),btn('Повикай такси · 5 €',run(api.callTaxi)))
   out+=heading('Указател · игрови сцени')+actions(btn('Районно управление',run(()=>api.insideScene('station'))),btn('Лекарски кабинет',run(()=>api.insideScene('clinic'))))
   out+=heading('Пазар · вземи хляб за мама')
   const markets=game.city.data.businesses.filter(s=>s.category==='marketplace'&&s.pinOnly&&s.door)
   out+=actions(...markets.map(m=>btn(esc(m.name),run(()=>api.insideScene('bazaar',m)))))
   if(info.bread)out+=btn('Занеси хляба на мама',run(api.apartment),'nd-go')
   out+=heading('Гардероб')+actions(...['Мастило','Кехлибар','Гора','Бордо','Лед'].map((t,i)=>pick(t,()=>local.dress(i))))
   out+=heading('Коса')+actions(...['Черна','Кестенява','Сребриста'].map((t,i)=>pick(t,()=>local.hair(i))))
   out+=heading('Обекти наблизо')+nearby(game).slice(0,3).map(s=>tile(sub(s.place)+siteCard(s))).join('')
  }else if(tab==='bread'){
   title='На пазара'
   out+=tile(badge('В играта · хлебар')+heading('„С хубавия хляб е като с ремонта. Гледай как е отвътре.“')+
    (info.bread?sub('Вече носиш хляб.'):btn('Вземи хляб · 1 €',()=>{
     if(!book.credit('Хляб',-1))return toast('Недостатъчна сума.')
     info.bread=true;book.save();screen('home')
    },'nd-go')))+linkTab('Прибери се','home')
  }else if(tab==='clinic'){
   title='Игрова амбулатория'
   out+=tile(heading('Здраве · '+Math.ceil(game.encounter.health)+' / 100')+btn('Преглед и възстановяване',run(()=>{game.encounter.health=100;local.energy=100;local.say('Вече си на крака!')}),'nd-go'))
  }else if(tab==='car'){
   out+=badge('Игрова сметка · '+money(info.cash))
   if(info.impound)out+=tile(heading('Наказателен паркинг')+btn('Освободи колата · 10 €',()=>{
    if(!book.credit('Наказателен паркинг',-10)){toast('Недостатъчна сума.');return}
    info.car=info.impound;delete info.impound;book.save();screen(tab)
   }))
   out+=heading('Гараж')+sub(info.car?'Запазен автомобил · '+info.car.name:'Запази модела и цвета на кола, докато си зад волана.')
   out+=actions(btn('Запази колата',run(local.keep)),btn('Купи автомобил · 80 €',run(local.buy)),info.car?btn('Повикай колата',run(local.summon)):'',btn('Повикай буса',run(()=>api.transport('van'))))
   out+=heading('Две колела')+actions(...['BMX','Тротинетка','Мотор','Скутер'].map((t,i)=>btn(t,run(()=>local.twoWheels(i)))))
   out+=sub('Вземи от стойка в Западен парк или повикай до себе си. С Е слизаш и се качваш.')
   if(game.ride&&['car','van'].includes(game.ride.type)){
    out+=heading('Зад волана')+actions(...['Камера','Фарове','Ляв мигач','Десен мигач','Аварийни','Чистачки','Капак','Багажник','Сервиз · 10 €','Автомивка · 3 €'].map((t,i)=>btn(t,run(()=>local.vehicle(i)))))
   }
  }else if(tab==='radio'){
   out+=heading('Люлин 8 FM')+sub('Измислено квартално радио · '+(info.radio?'включено':'изключено'))+actions(btn(info.radio?'Изключи радиото':'Включи радиото',run(api.radio),'nd-go'),btn('Следваща новина',run(()=>local.call('radio'))))
   out+=heading('Светлина и време')+sub(clockText(local.hour)+' · '+weatherNames[local.weather])
   out+=actions(...['Изгрев','Обед','Залез','Нощ'].map((t,i)=>btn(t,run(()=>local.setHour([6,12,18,23][i])))),pick(local.cycle?'Спри часовника':'Пусни часовника',()=>local.cycle=info.cycle=!local.cycle))
   out+=actions(...weatherNames.map((t,i)=>btn(t,run(()=>local.setWeather(i)))),pick(info.forecast?'Постоянно време':'Променливо време',()=>info.forecast=!info.forecast))
   out+=sub('Когато звукът е изключен, радиото показва само текста. Рекламите и новините в играта са измислени.')
  }else if(tab==='tools'){
   out+=sub('Сили · '+Math.round(local.energy)+'%')+actions(...local.actions.map((t,i)=>btn(t,run(()=>local.doAction(i)))))
   out+=heading('Наблюдение')+actions(linkTab('Питай минувач','interview'),linkTab('Теренен репортаж','assign'),btn(game.investigating?'Край на разследването':'Режим „Разследване“',run(api.investigate)),btn('Фото режим',run(api.camera)),btn('Запис на повторение',run(api.replay)),go('help','Контроли'))
   out+=sub('Записът е по избор и остава само в паметта. Натисни отново за последните секунди. Работи в съвместими браузъри.')
   out+=actions(btn(info.camera?'Камерата е подобрена':'Подобри камерата · 25 €',()=>{
    if(!info.camera&&book.credit('Камера',-25)){info.camera=true;book.save();screen(tab)}else toast(info.camera?'Вече е подобрена.':'Недостатъчна сума.')
   }))+heading('Квартални случки')+sub('Избери среща на улицата. Докосни репликата над човека, за да отговориш.')+actions(...local.events.map((e,i)=>e&&btn(esc(e[0]),i===6?()=>screen('event',{i}):run(()=>local.meet(i)))).filter(Boolean))
  }else if(tab==='assign'||tab==='interview'){
   title=tab==='assign'?'Обекти за репортаж':'Разговор на улицата'
   const lead=tab==='interview'&&localLead(game,rows)
   if(lead){
    const r=ids[lead.id]
    out+=tile(badge('Измислен разговор · '+lead.who)+heading('„'+lead.line+'“')+sub(lead.question))+
     heading('Справка от СЕБРА')+sub(r.place+' · '+lead.distance+' м до маркера')+row(r)+actions(watch('site',lead.site,r.place))+challenge(r)
   }else{
    if(tab==='interview')out+=sub('Приближи минувач пеша, извън мисия и преследване. Можеш и сам да избереш обект.')
    const list=findRows(rows,{kind:'paid'})
    for(const s of nearby(game).filter(s=>s.visit&&list.some(r=>siteOf(r)===s.id)).slice(0,8)){
     const r=list.find(r=>siteOf(r)===s.id)
     out+=tile(badge(s.place+' · '+Math.round(dist(s.pin,game.player))+' м')+row(r)+
      btn('Избери за репортаж',()=>{info.lead=r.id;book.remember(r.id);screen('desk')}))
    }
   }
  }else if(tab==='event'){
   const e=local.events[page.i]
   title=e[0]
   out+=tile(badge('Случка в играта')+heading(e[1])+sub(e[2]))+actions(...e.slice(3).map(([answer,reply,action])=>btn(esc(answer),()=>local.resolve(page.i,reply,action,api))))
  }
  root.innerHTML=`<div class="nd">${tab==='phone'||tab==='board'?'':actions(linkTab('‹ Телефон','phone'),linkTab('Разходи','payments'),linkTab('Следя','watch'))}${warn()}<div role="status" data-news></div>${out}</div>`
  document.getElementById('heading').textContent=title
  for(const b of root.querySelectorAll('[data-nd]'))b.onclick=()=>{if(token===serial)commands[b.dataset.nd]()}
  attach()
 }
 function solved(r){return info.trophies.some(t=>t.id==='case'+r.id)}
 function assignments(){
  const leaders=new Map()
  for(const r of rows.filter(r=>isPayment(r)&&r.type==='district'&&r.year===years[0]&&firm(r)).sort(byAmount)){
   if(!leaders.has(firm(r)))leaders.set(firm(r),r)
  }
  return [...leaders.values()].slice(0,12)
 }
 function question(r){
  const values=new Set([valueText(r)]),choices=[r]
  for(const x of rows.filter(a=>isPayment(a)&&a.year===r.year&&a.type===r.type).sort((a,b)=>Math.abs(euros(a)-euros(r))-Math.abs(euros(b)-euros(r)))){
   if(!values.has(valueText(x))){values.add(valueText(x));choices.push(x)}
   if(choices.length===3)break
  }
  return choices.sort((a,b)=>a.id.localeCompare(b.id))
 }
 return {book,capture,show,mark,open(id){returnView='payments';api.panel('phone',{tab:'detail',id})},
  bySite(site){board={site:site.id};api.panel('phone',{tab:'payments'})}}
}
function nearby(game){
 return game.sites.filter(s=>s.pin).sort((a,b)=>dist(a.pin,game.player)-dist(b.pin,game.player))
}
function save(url,name){
 const a=document.createElement('a')
 a.href=url;a.download=name;a.click()
}
function exportRows(list){
 const cell=v=>'"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const text=[['Дата','Наредител','Получател','Предмет','Евро','Ориентир','Източник','Запис'],
  ...list.map(r=>[r.date,r.authority,r.company,r.title,euros(r).toFixed(2),r.place,sources[r.source].url,r.ref])].map(a=>a.map(cell).join(';')).join('\r\n')
 saveCSV(text)
}
function saveCSV(text){
 const blob=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/csv;charset=utf-8'}))
 save(blob,'lyulin-sebra.csv');setTimeout(()=>URL.revokeObjectURL(blob),5000)
}
function poster(r){
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1200
 const c=canvas.getContext('2d')
 c.fillStyle='#0a1e31';c.fillRect(0,0,1200,1200)
 const type=(text,y,size,color='#fffbec',max=1030)=>{
  c.fillStyle=color;c.font='800 '+size+'px Manrope,Arial';c.fillText(text,80,y,max)
 }
 c.fillStyle='#f9c548';c.fillRect(80,76,80,10)
 type('ЛЮЛИН  /  ПО ПУБЛИЧНИ ДАННИ',161,32,'#7fe4de')
 type(kindText(r)+'  ·  '+when(r)+'  '+(r.vat||''),281,44)
 type(valueText(r),422,115,'#ffcc4b')
 let line='',y=544
 c.font='800 44px Manrope,Arial'
 for(const word of r.title.split(' ')){
  if(c.measureText(line+' '+word).width>1015){
   type(line,y,44);y+=58;line=''
   if(y>700){line='…';break}
  }
  line+=(line?' ':'')+word
 }
 type(line,y,44)
 type('ОТ  /  '+r.authority,822,37,'#a9c7d4')
 if(r.company)type((isPayment(r)?'КЪМ':'ИЗПЪЛНИТЕЛ')+'  /  '+r.company,900,37)
 type(sources[r.source].title,1040,32,'#7fe4de')
 type(url(r).replace('https://',''),1115,30)
 save(canvas.toDataURL('image/png'),'lyulin-'+r.id+'.png')
}

// Local printable export. Embed only the validated image from the game.
// No scripts, remote media, unsolicited requests or automatic publication.
function printable(info,r,shot){
 const whenShot=new Date(shot.at).toLocaleDateString('bg-BG')
 const data=`<!doctype html><html lang="${bulgarian?'bg':'en'}"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
 <title>${esc(r.place)}${ui(' · Репортаж')}</title>
 <style>
 body{font:17px/1.48 system-ui;margin:4vh auto;max-width:760px;padding:0 6vw;color:#10243a;overflow-wrap:anywhere}
 h1,h2{line-height:1.13}h1{font-size:clamp(25px,5vw,39px);margin:16px 0}
 strong{display:block;color:#0b635f;font-size:clamp(27px,6vw,46px);letter-spacing:-.03em}
 small,a,header{font-weight:650;color:#125856}header{border-top:6px solid;padding-top:12px}
 img{width:100%;height:auto;max-height:400px;object-fit:contain;background:#10243a}
 figure{margin:18px 0;break-inside:avoid}aside{white-space:pre-wrap;border-left:4px solid #ca950e;padding-left:16px}
 a{display:block;margin:8px 0}@media print{body{font-size:12pt;margin:0;padding:0}img{max-height:280px}a:after{font:9pt system-ui;content:' ' attr(href)}}
 </style><header>${ui('ЛЮЛИН CITY ・ ЛИЧЕН РЕПОРТАЖ')}</header>
 <h1>${esc(r.title)}</h1>${esc(r.place)} · ${esc(when(r))}
 <strong>${esc(valueText(r))}</strong>${esc(ui(kindText(r)))} ${esc(ui(r.vat||''))}
 <p>${esc(r.authority||'')} → ${esc(company(r))}</p>
 <figure><img alt="${ui('Игрови кадър')}" src="${shot.src}"><figcaption>${ui('Илюстрация от 3D играта ·')} ${esc(whenShot)}${ui('. Кадърът не удостоверява състоянието на обекта.')}</figcaption></figure>
 <h2>${ui('Лична бележка на играча')}</h2><aside>${esc(info.notes[r.id])}</aside>
 <h2>${ui('Проверка по документи')}</h2>${esc(r.ref)}
 ${safe(url(r),ui('Запис в регистъра'))}${docs(r).map((href,i)=>safe(href,ui('Източник')+' '+(i+1))).join('')}</html>`
 const file=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}))
 save(file,'lyulin-report.html')
 setTimeout(()=>URL.revokeObjectURL(file),30000)
}
