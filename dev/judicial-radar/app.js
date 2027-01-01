import {prepare,prepareOverview,stats,selectCases,measures,identifier,chronology,dateLabel,money,match,events,outcomes,roles} from './model.js'

const main=document.querySelector('main')
const overview=document.documentElement.dataset.edition==='overview'
const contact='contactus@theprivilegedcompany.com'
const esc=value=>String(value??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const paths={
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM16 16l6 6',
  arrow:'M4 12h16m-6-6 6 6-6 6',chev:'m9 6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
  reply:'M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M18 3l3 3-10 10-4 1 1-4Z',
  doc:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6',
  court:'m2 8 10-5 10 5v1H2ZM5 12v6m4.5-6v6m5-6v6m4.5-6v6M2 21h20',
  bail:'M2 5h20v14H2zM5 8h1m12 8h1M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  house:'m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9',
  scale:'M12 3v18M6 21h12M3 7l18-2M5 7l-4 8h8zm14-2-4 8h8zM1 15q4 5 8 0m6-2q4 5 8 0',
  more:'M3 5h18M3 12h18M3 19h11m5-2v4m-2-2h4',
  calendar:'M3 5h18v16H3zM3 10h18M7 3v4m10-4v4M7 14h1m4 0h1m4 0h1M7 17h1',
  external:'M14 3h7v7m0-7L10 14m0-9H4v15h15v-6',
  expand:'M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6',
  pin:'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z',
  info:'M12 11v5m0-9v.4M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z',
  person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21q0-7 8-7t8 7',
  mail:'M2 5h20v14H2zM2 5l10 8L22 5',copy:'M9 8h12v13H9zM5 16H3V3h12v2',
  link:'M8 11l-2 2a4 4 0 0 0 6 6l3-3M16 13l2-2a4 4 0 0 0-6-6L9 8m-1 8 8-8'
}
const icon=(name,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const ext=(url,title)=>`<a class="source" href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(title)} ${icon('external',15)}</a>`
const arrow=(url,text)=>`<a class="link" href="#${url}">${esc(text)} ${icon('arrow',17)}</a>`
const option=(id,title,selected)=>`<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(title)}</option>`
const date=(d,long=false)=>`<time datetime="${esc(d)}">${dateLabel(d,long)}</time>`
const note=s=>`<p class="notice">${icon('info',19)}<span>${esc(s)}</span></p>`
const noResults='Няма съвпадения в тази извадка.'
const limited='Извадката не обхваща всички дела. Нула означава, че няма потвърден запис тук.'
const collective='Решението е на съдебния състав. Участието на съдия не показва как е гласувал.'
const disclaimer='Обвинението не установява вина. Гаранцията не е оправдателна присъда. Последващо обвинение само по себе си не доказва пропуск на съда.'
let data,records,cases,profiles,totals
let query='',courtFilter='',metric='',judgeQuery='',selectedCity='',timelineYear='all'
const metrics=[['all','Съдебни актове','doc'],['bail','Парична гаранция','bail'],['house','Домашен арест','house'],['other','Други мерки','scale'],['subsequent','Нови твърдения или обвинения','more']]
const badge=(m)=>`<span class="badge ${m}">${esc(measures[m]||events[m])}</span>`
const source=id=>{const s=records.sources.get(id);return s?ext(s.url,s.label):''}
const act=a=>esc(a.kind)+' № '+esc(a.number)
const caseLink=c=>'#case/'+c.id
const crumb=(title,url='overview')=>`<a class="back link" href="#${url}">${icon('back',17)} ${esc(title)}</a>`
const statusBar=()=>`<div class="scope">${data.preview?'<a class="proof" href="#review">Редакторски преглед ↗ · Непубликувано</a>':''}<span>Към ${date(data.asOf)}</span></div>`
const article=(title,body,lead='',back=crumb('Обзор'))=>`<div class="wrap page">
  <div class="split before">${back}${statusBar()}</div><h1>${title}</h1>${lead?`<p class="lead">${lead}</p>`:''}${body}</div>`
const caseRow=c=>`<a class="case-row" href="${caseLink(c)}">
  <span class="caseicon">${icon('court',24)}</span>
  <span class="case-name"><strong>${identifier(c)}</strong><small>${esc(c.court.name)}</small></span>
  <span class="row-detail">${badge(c.result||(c.reversal?'reversal':c.current.measure))}${c.subsequent?'<small>Ново развитие</small>':''}<small>${date(c.current.date)}</small></span>${icon('chev',18)}</a>`
const judgeRow=j=>`<a class="case-row" href="#judge/${j.id}"><span class="caseicon">${icon('person',23)}</span><span class="case-name"><strong>${esc(j.name)}</strong><small>${esc(j.court.name)}</small></span><span class="row-detail">${overview?esc(j.division):j.timeline.length+(j.timeline.length===1?' акт':' акта')}</span>${icon('chev',18)}</a>`
function outcomePanel(count=totals,links=true){
  return `<section class="panel outcome"><h2>Изход по делата</h2><p class="muted">Общо дела в извадката · ${count.sample}</p>
   <div class="counts">${Object.entries({...outcomes,reversal:'Отменен акт',unknownResult:'Без потвърден изход'}).map(([m,t])=>{
     const tag=links?`a href="#cases/${m}"`:'div'
     return `<${tag}><span>${esc(t)}</span><b>${count[m]}</b></${links?'a':'div'}>`
   }).join('')}</div>
   <p class="muted">Отмяната на акт за мярката се отчита отделно от изхода по обвинението.</p></section>`
}
function mapView(full=false){
  const cities=[...new Set(records.courts.map(s=>s.city))]
  const pins=cities.map(city=>{
    const [x,y]=records.courts.find(s=>s.city===city).point
    const n=cases.filter(c=>c.court.city===city).length
    const tag=n?'button':'span'
    const props=n?`type="button" aria-label="${esc(city)}, дела в извадката – ${n}" aria-pressed="${selectedCity===city}"`:'aria-hidden="true"'
    return `<${tag} ${props} class="pin ${n?'active':''} ${x>490?'leftward':''}" style="left:${x/6.4}%;top:${y/3.9}%" title="${esc(city)}" data-city="${esc(city)}"><span>${esc(city)}</span></${tag}>`
  }).join('')
  return `<section class="panel geomap ${full?'large':''}" aria-label="Карта на съдилищата">
    ${full?'':`<div class="split"><h2>Карта на съдилищата</h2><a href="#courts" class="expand" aria-label="Отвори голяма карта">${icon('expand',22)}</a></div>`}
    <div class="map"><div class="canvas">${pins}</div></div>
    <div class="legend"><span>С дела в извадката</span><span>Само в указателя</span></div>
    <label class="sr" for="city">Изберете град</label>
    <select id="city">${option('',full?'Всички градове':'Изберете град',selectedCity)}${cities.map(c=>option(c,c,selectedCity)).join('')}</select>
    ${full?'':'<div id="cityInfo" aria-live="polite"></div>'}</section>`
}
function directory(city,full){
  if(!city&&!full) return ''
  return records.courts.filter(s=>!city||s.city===city).map(s=>{
    const found=cases.filter(c=>c.court.id===s.id)
    return `<div class="court-row">${ext(s.url,s.name)}
    ${found.length?found.map(c=>`<a href="${caseLink(c)}">${identifier(c)} ${icon('arrow',15)}</a>`).join(''):'<small>Няма включени дела</small>'}</div>`
  }).join('')
}
function bindMap(full){
  const info=document.getElementById('cityInfo')
  const select=document.getElementById('city')
  function choose(city){
    selectedCity=select.value=city
    for(const pin of main.querySelectorAll('.pin')){
      pin.classList.toggle('picked',city===pin.dataset.city)
      if(pin.matches('button'))pin.setAttribute('aria-pressed',String(city===pin.dataset.city))
    }
    info.innerHTML=directory(city,full)
  }
  select.onchange=()=>choose(select.value)
  const pins=[...main.querySelectorAll('.pin')]
  // The select covers every city. Offer keyboard shortcuts directly on highlighted entries.
  main.querySelector('.canvas').onclick=e=>{
    const p=e.target.closest('.pin')
    if(!p)return
    const distance=pin=>{
      const box=pin.getBoundingClientRect()
      return Math.hypot(box.x+box.width/2-e.clientX,box.y+box.height/2-e.clientY)
    }
    const point=p.matches('button')?p:pins.reduce((a,b)=>distance(a)<distance(b)?a:b)
    choose(point.dataset.city===selectedCity?'':point.dataset.city)
  }
  choose(selectedCity)
}
const allEvents=()=>cases.flatMap(c=>chronology(c).map(e=>({...e,c}))).sort((a,b)=>a.date.localeCompare(b.date))
function timeline(items,link=false){
  return `<ol class="timeline">${items.map(e=>`<li>${date(e.date)}<div>
    ${e.verified&&e.verified===data.asOf&&e.type!=='prior'?'<span class="proof">Ново потвърждение</span> ':''}
    <strong>${esc(e.title||events[e.type])}</strong>
    <p>${esc(e.summary)}</p>${link?arrow('case/'+e.c.id,identifier(e.c)+' · '+e.c.court.city):source(e.source)}</div></li>`).join('')}</ol>`
}
function home(){
  const years=[...new Set(allEvents().map(t=>t.date.slice(0,4)))]
  return `<section class="hero"><div class="wrap">
    <div class="engraving"></div>
    <div class="headline"><p class="kicker">Независим съдебен мониторинг</p>
    <h1>Мерки за неотклонение</h1>
    <p>Как съдът преценява риска при освобождаване от ареста и какво се случва след решението?</p>
    <form class="hero-search" role="search">${icon('search',22)}<input name="filter" type="search" aria-label="Търсене по дело, съд или съдия" placeholder="${overview?'Мярка, съд или съдия':'Дело, съд или съдия'}" maxlength="100"><button class="primary">Търси ${icon('arrow',18)}</button></form></div>
    </div></section>
    <section class="summary" aria-label="Статистика за проследените дела"><div class="wrap stats">${metrics.map(([m,label,i])=>`<a href="#cases/${m}"><span class="stat-icon">${icon(i,24)}</span><span><b>${totals[m]}</b><span>${label}</span></span></a>`).join('')}</div></section>
    <div class="wrap overview">
      <div class="row-info"><span>${icon('info',16)} Извадка от ${cases.length} дела${totals.unknown?` · Непотвърдена мярка по ${totals.unknown} ${totals.unknown===1?'дело':'дела'}`:''}</span>${statusBar()}</div>
      <div class="dashboard">
        <section class="panel recent"><div class="split"><h2>${overview?'Обобщения по дела':'Последно обновени'}</h2>${arrow('cases','Всички дела')}</div>
        ${cases.slice(0,4).map(caseRow).join('')||note(noResults)}
        <div class="detailsline">${icon('info',18)}<p>${overview?'Посочена е годината на акта. За защита на страните обобщенията са без номера на дела и точни дати.':'Актовете са подредени по последна проверка.'} Дата на фактическо освобождаване има при отделно потвърждение.</p></div></section>
        ${mapView()}
        <section class="panel"><div class="split"><h2>Хронология</h2><select id="year" aria-label="Година">${option('all','Всички години',timelineYear)}${years.map(y=>option(y,y,timelineYear)).join('')}</select></div><div id="chrono" aria-live="polite"></div></section>
        <div class="stack">${outcomePanel()}<section class="panel fine"><h2>Как да четете данните</h2><p>${disclaimer}</p><p>${limited}</p>${arrow('method','Методология и източници')}</section></div>
      </div>
    </div>`
}
function setupHome(){
  bindMap(false)
  const year=document.getElementById('year')
  const render=()=>{
    timelineYear=year.value
    const items=allEvents().filter(t=>timelineYear==='all'||t.date.startsWith(timelineYear))
    const panel=document.getElementById('chrono')
    panel.innerHTML=timeline(items.slice(0,5),true)+(items.length>5?`<button class="outline">Покажи още ${items.length-5} събития</button>`:'')
    const more=panel.querySelector('button')
    if(more) more.onclick=()=>{more.outerHTML=timeline(items.slice(5),true);panel.querySelector('ol + ol a')?.focus()}
  }
  render()
  year.onchange=render
  main.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    query=e.target.elements.filter.value.trim()
    courtFilter=metric=''
    location.hash='search'
  }
}
function catalogue(judges,combined){
  const val=judges?judgeQuery:query
  const types=[['all','Всички мерки'],...Object.entries(measures),['subsequent','Последващо твърдение или обвинение'],...Object.entries(outcomes),['reversal','Отменен акт'],['unknownResult','Без потвърден изход']]
  return article(judges?'Съдии':combined?'Търсене':'Съдебни дела',`
    <div class="filters">
      <label class="box">${icon('search')}<input id="query" type="search" aria-label="Търсене" placeholder="${judges?'Име на съдия или съд':overview?(combined?'Съд, съдия, мярка или година':'Съд, мярка или година'):'Номер на дело, съд или съдия'}" value="${esc(val)}" maxlength="100"></label>
      <select aria-label="Съд" id="court">${option('','Всички съдилища',courtFilter)}${records.courts.map(t=>option(t.id,t.name,courtFilter)).join('')}</select>
      ${judges?'':`<select aria-label="Мярка или развитие" id="measure">${types.map(([id,n])=>option(id,n,metric)).join('')}</select>`}
      <button class="link" id="clear">Изчисти</button>
    </div>
    <div id="results" class="stack" aria-live="polite"></div>
    ${note(judges?collective:limited)}`,overview&&judges?`Указател на наказателните отделения и колегии на три съдилища. Включването в списъка не означава участие в разглежданите дела.`:judges?'По азбучен ред. Показваме само участието в документираните състави.':'Търсене по служебни данни. Не се поддържа търсене по обвиняем или пострадал.')
}
function bindCatalogue(judges,combined){
  const input=document.getElementById('query')
  const court=document.getElementById('court')
  const measure=document.getElementById('measure')
  function update(){
    if(judges) judgeQuery=input.value
    else query=input.value
    courtFilter=court.value
    metric=measure?.value||'all'
    const found=selectCases(cases,{q:query,court:courtFilter,metric})
    const people=profiles.filter(j=>(!courtFilter||j.court.id===courtFilter)&&match(j.name+' '+j.court.name,input.value.trim())&&(judges||(overview?metric==='all':j.cases.some(c=>found.some(v=>v.id===c.id)))))
    const list=(name,rows,fn)=>`<section class="panel"><h2>${name} · ${rows.length}</h2>${rows.map(fn).join('')||`<p>${noResults}</p>`}</section>`
    document.getElementById('results').innerHTML=(!judges&&(!combined||found.length||!people.length)?list('Дела',found,caseRow):'')+(judges||combined&&people.length?list(overview?'Указател на съдии':'Съдии',people,judgeRow):'')
  }
  input.oninput=court.onchange=update
  if(measure)measure.onchange=update
  document.getElementById('clear').onclick=()=>{input.value=court.value='';if(measure)measure.value='all';update();input.focus()}
  update()
}
function actPanel(c,a){
  const lead=data.preview&&data.leads[c.id]
  return `<section class="panel decision">
    <div class="split"><h2>${act(a)}</h2>${date(a.date)}</div>
    <div class="comparison">
      <div><small>Предишна мярка</small><strong>${measures[a.previous]}</strong></div>${icon('arrow',22)}
      <div><small>Нова мярка</small><strong>${a.measure==='unknown'?'Непотвърдена':measures[a.measure]}</strong>${a.bail?`<b>${money(a.bail)}</b>`:''}</div>
    </div>
    ${lead?`<aside class="lead-flag"><strong>За проверка · ${measures[lead.measure]} · ${money(lead.bail)}</strong><p>${esc(lead.note)}</p></aside>`:''}
    ${a.terms?`<p>${esc(a.terms)}</p>`:''}
    <p><b>Фактическо освобождаване</b> · ${a.releasedOn?date(a.releasedOn):'Няма потвърдена дата.'}</p>
    <h3>Какво е било известно на съда</h3>
    ${data.charges.filter(ch=>ch.case===c.id).map(ch=>`<p>${esc(ch.summary)}</p>${source(ch.source)}`).join('')||'<p>Липсва потвърдено описание на обвинението.</p>'}
    <p class="muted">Обвинението подлежи на доказване. Този акт не установява вина.</p>
    <h3>Мотиви и оценка на риска</h3>
    <p>${esc(a.reason||'Не намерихме публикувани мотиви към акта. От публичната справка не може да се установи как съставът е оценил риска.')}</p>
    <div class="risk-pair"><div><small>Към ${date(a.date)}</small>
      <strong>${esc(a.risk||'Без потвърдена оценка на риска.')}</strong>${source(a.grounds||a.sources[0])}</div>
      <div><small>След акта · до ${date(data.asOf)}</small>${c.later.filter(e=>e.date>=a.date).map(e=>`<p><b>${date(e.date)} · ${events[e.type]}</b><br>${esc(e.summary)}</p>${source(e.source)}`).join('')||'<strong>Липсват потвърдени последващи събития в извадката.</strong>'}</div></div>
    <div class="positions"><div><h3>Прокуратура</h3><p>${esc(a.prosecution||'Позицията не е посочена в достъпните документи.')}</p></div>
    <div><h3>Защита</h3><p>${esc(a.defence||'Позицията не е посочена в достъпните документи.')}</p></div></div>
  </section>`
}
function summaryPage(c){
  return article(esc(c.title),`
    <div class="split casebar"><span>${icon('calendar',19)} Година на акта · ${date(c.current.date)}</span>
      <span class="tools"><button class="link copylink">${icon('link',18)} Копирай връзка</button>${arrow('reply/'+c.id,'Корекция')}</span></div>
    <div class="detail-grid"><div class="stack">
      <section class="panel decision"><h2>Как се променя мярката</h2>
        <div class="comparison"><div><small>Преди разглеждането</small><strong>${measures[c.current.previous]}</strong></div>${icon('arrow',22)}
        <div><small>След разглеждането</small><strong>${c.current.measure==='unknown'?'Непотвърдена':measures[c.current.measure]}</strong></div></div>
        <p>${esc(c.context)}</p>
        <h3>Какво е преценил съдът</h3><p>${esc(c.reason)}</p>
        <div class="risk-pair"><div><small>Оценка на риска към акта</small><strong>${esc(c.risk)}</strong></div>
        <div><small>Последващо развитие</small><strong>В извадката няма потвърдени нови обвинения или краен изход по делото.</strong></div></div>
        ${note(disclaimer)}
      </section>
    </div><div class="stack">
      <section class="panel"><h2>Какво е проверено</h2>
        <p>${esc(c.evidence)}</p><p class="muted">Последен преглед · ${date(data.asOf)}</p>
        <h3>Официални регистри</h3>
        <p>${ext(c.registry,c.court.name)}</p><p>${ext('https://ecase.justice.bg/Case','Електронни съдебни дела')}</p>
        <p class="muted">Връзките водят към справките на съдилищата. Номерата, точните дати и документите, които могат да разкрият страните, са извън публичното обобщение.</p>
      </section>
      <section class="panel prose"><h2>Има нов документ?</h2><p>Подайте официален източник за проверка или поискайте поправка.</p>${arrow('reply/'+c.id,'Право на отговор и корекция')}</section>
    </div></div>`,esc(c.court.name)+' · Анонимизирано обобщение',crumb('Дела','cases'))
}
function casePage(c){
  if(overview)return summaryPage(c)
  const sources=c.sources.map(id=>records.sources.get(id))
  const revisions=[...data.history,...data.corrections].filter(row=>row.case===c.id).sort((a,b)=>b.version-a.version)
  return article(identifier(c),`
    <div class="split casebar"><span>${icon('calendar',19)} Заседание · ${date(c.heard,true)}</span>
      <span class="tools"><button class="link copylink">${icon('link',18)} Копирай връзка</button>${arrow('reply/'+c.id,'Корекция')}</span>
    </div>
    ${c.later.length?`<section class="panel update"><h2>Последно развитие</h2>${timeline(c.later.slice(-1))}</section>`:''}
    <div class="detail-grid"><div class="stack">
    ${c.decisions.map(a=>actPanel(c,a)).join('')}
    <section class="panel"><h2>Какво е установено след това</h2>
      ${c.later.length?'':'<p>В прегледаните документи няма потвърдено следващо заседание, ново обвинение или окончателен изход. Не знаем дали рискът се е реализирал.</p>'}
      <h3>Статус към ${date(data.asOf)}</h3><p>${esc(c.status)}</p>
      ${note('По-късно твърдение или обвинение не установява вина. Действията на съда се преценяват спрямо известното към датата на акта.')}</section>
    <section class="panel" id="evidence"><h2>Документи и източници</h2>
      ${sources.map(s=>`<div class="source-row">${source(s.id)}<p>${esc(s.note)}</p><small>Прегледан на ${date(s.accessed)}</small></div>`).join('')}
      <p class="muted">Връзките се отварят в нов раздел. Външните регистри може да съдържат данни за страните.</p>
    </section>
    </div><div class="stack">
      ${c.decisions.map(a=>`<section class="panel"><h2>Съдебен състав</h2><p class="muted">${esc(a.panel.name)} · ${act(a)}</p>
        ${a.members.map(j=>`<a class="member" href="#judge/${j.id}"><span><strong>${esc(j.name)}</strong><small>${j.roles.map(r=>roles[r]).join(' и ').replace('и Докладчик','и докладчик')}</small></span>${icon('chev',16)}</a>`).join('')}
        <p class="muted">${collective}</p>${!a.members.some(j=>j.roles.includes('chair'))?'<p class="muted">Председател не е обозначен в справката.</p>':''}</section>`).join('')}
      <section class="panel"><h2>Хронология</h2>${timeline(chronology(c))}</section>
      <section class="panel"><h2>История и корекции</h2>
        ${revisions.map(v=>`<p>${date(v.date)} · Версия ${v.version}<br>${esc(v.note)}</p>${v.source?source(v.source):''}`).join('')}
        <p class="muted">${esc(data.reviews.find(r=>r.case===c.id&&r.version===data.version)?.scope)}</p>
        ${arrow('reply/'+c.id,'Право на отговор или премахване')}</section>
    </div></div>`,esc(c.court.name)+' · Въззивно частно наказателно дело',crumb('Дела','cases'))
}
function judgePage(j){
  if(overview)return article(esc(j.name),`<section class="panel prose"><h2>Служебна информация</h2>
    <p>${esc(j.division)} · ${esc(j.court.name)}</p>
    <p>${ext(j.url,'Официален състав на съда')}</p><p class="muted">Справка към ${date(data.asOf)}</p>
    ${note('Указателят показва служебната принадлежност. Не свързваме съдия с конкретно дело само по месторабота.')}
    ${arrow('reply','Сигнал за неточност')}</section>`,esc(j.court.name),crumb('Указател на съдии','judges'))
  const n=stats(j.cases)
  return article(esc(j.name),`
    <div class="detail-grid">
      <div class="stack"><section class="panel"><h2>Участие в съдебни състави</h2>
      ${j.timeline.map(a=>`<div class="source-row"><small>${date(a.date)} · ${esc(a.roles.map(r=>roles[r]).join(' · '))}</small><h3>${act(a)}</h3>
        <p>${arrow('case/'+a.c.id,identifier(a.c))}</p>
        <p>${badge(a.measure)} ${a.bail?money(a.bail):''}</p>
        <p>${esc(a.risk||'Към датата на справката липсват публично достъпни мотиви.')}</p>
        ${source(a.grounds||a.sources[0])}</div>`).join('')}
        </section>${note(collective+' Извадката не позволява оценка на работата на отделен съдия или сравнение със съдии от други състави.')}</div>
      <div class="stack"><section class="panel"><h2>Обхват на извадката</h2><div class="counts">
      ${[['all','Актове с участие'],...Object.entries(measures),['subsequent','Дела с последващи твърдения или обвинения']].map(([key,title])=>`<div><span>${title}</span><b>${n[key]}</b></div>`).join('')}
      </div></section>${outcomePanel(n,false)}</div>
    </div>`,esc(j.court.name)+' · Данни за участие в професионално качество',crumb('Всички съдии','judges'))
}
const resources=[
 ['https://ecase.justice.bg/','Единен портал за електронно правосъдие','Номер на дело, съд, заседания, състав и публикувани актове.'],
 ['https://legalacts.justice.bg/','Регистър на съдебните актове','Търсене на публикувани текстове и мотиви.'],
 ['https://webrand.justice.bg/','Случайно разпределение на делата','Проверка на разпределението. Съставът се сверява в самия акт.'],
 ['https://prb.bg/','Прокуратура на Република България','Официална позиция на обвинението. Съобщение за обвинение не е присъда.'],
 ['https://ecase.justice.bg/Home/Courts','Указател на съдилищата','Съдебни съобщения и връзки към институциите.'],
 ['https://www.justice.government.bg/home/normdoc/2135512224','Наказателно-процесуален кодекс','Вижте чл. 16 и чл. 56–65, включително чл. 61, ал. 6 за внасянето на гаранцията.'],
 ['https://eur-lex.europa.eu/legal-content/bg/ALL/?uri=CELEX%3A32016R0679','Общ регламент относно защитата на данните','Членове 5, 6 и 10 относно обработването на лични данни.'],
 ['https://www.naturalearthdata.com/','Natural Earth','Границите са ориентировъчни. Точките обозначават градове, а не адреси или съдебни райони.']
]
function methodology(){
  return article('Методология и източници',`<div class="detail-grid">
    <div class="stack"><section class="panel prose">
      <h2>Какво броим</h2>
      <p>Към ${date(data.asOf)} извадката обхваща ${totals.all} акта по ${cases.length} дела. Подбираме публични въззивни производства за промяна на мярката. Включваме и преходи от домашен арест към гаранция. Изборът зависи от достъпните документи и не е представителен.</p>
      <p>Всяка мярка се брои веднъж за съответния акт, независимо колко съдии са участвали. При липса на потвърдена мярка актът остава само в общия брой.</p>
      <p>Известна дата на фактическо освобождаване има за <b>${totals.released} от ${totals.all}</b> акта. При замяна на задържане с гаранция освобождаването зависи от внасянето ѝ. Сумите са във валутата на акта.</p>
      <h2>Кога свързваме събития</h2>
      <p>Приемаме само събития по същото дело или с изрична връзка в официален документ. Съвпадащи инициали, дати или номера от различни съдилища не са достатъчни. Не свързваме записи по лице. Подробните досиета изискват редакционна проверка, правна оценка по българското право и преглед по ОРЗД преди публикуване.</p>
      <p>По-късните твърдения и обвинения се броят по дела. Крайният изход се отчита само при потвърден влязъл в сила акт. Отмяната на мярка и отмяната на присъда са различни събития. Следим и оправданията и прекратяванията със същото внимание.</p>
      <h2>Граници на анализа</h2>
      <p>${collective} Няма класации на съдии. ${disclaimer} ${limited}</p>
      <p>${overview?'Публичните обобщения показват година, съд, вид мярка и общи мотиви. Указателят използва официалните списъци на съдилищата и е отделен от делата.':'Профилите са само за служебните роли в тези актове.'} Липсваща информация се обозначава изрично. Не възстановяваме заличена самоличност.</p>
    </section>
    <section class="panel prose"><h2>Проверки и корекции</h2><p>При разрешен достъп автоматичната проверка предлага за преглед нови актове или промени. Нищо не се публикува автоматично. Сверяваме текста с първоизточника, пазим датите и отбелязваме корекциите по делото. Не събираме публични коментари.</p>
    ${arrow('reply','Право на отговор, корекция или премахване')}</section></div>
    <section class="panel"><h2>Първоизточници</h2>${resources.map(([url,t,n])=>`<div class="source-row">${ext(url,t)}<p>${n}</p></div>`).join('')}</section>
    </div>`,'Независим проект в обществен интерес. Данните са за работата на съдебни състави в конкретни производства.')
}
function reply(c){
  return article('Право на отговор',`<div class="detail-grid">
    <form class="panel stack" id="replyForm"><h2>Подгответе имейл</h2>
    <label>Вид на искането<select name="action">${['Корекция','Право на отговор','Премахване','Нов съдебен документ'].map(t=>option(t,t)).join('')}</select></label>
    <label>За кое дело<select name="ref">${option('','Общо запитване')}${cases.map(t=>option(t.id,identifier(t)+' · '+t.court.city,c?.id)).join('')}</select></label>
    <label>Какво да проверим<textarea name="message" rows="5" maxlength="650" placeholder="Посочете поле и по възможност връзка към официален документ. Без лични данни."></textarea></label>
    <div class="tools"><a id="email" class="primary" href="mailto:${contact}">${icon('mail',19)} Отвори имейл</a>
    <button class="outline" type="button" id="copy">${icon('copy',18)} Копирай текста</button></div>
    <p class="muted">Писмото се отваря в пощенската ви програма. Изпращате го лично. Страницата не съхранява въведеното.</p></form>
    <section class="panel prose"><h2>Преглед на исканията</h2><p>Можете и да ни пишете директно на <a class="source" href="mailto:${contact}">${contact}</a>.</p><p>Не изпращайте имена на страни по делото, ЕГН, адреси, данни за деца или копия на лични документи.</p><p>При риск за нечия самоличност изберете „Премахване“. Редактор проверява източника и преценява дали записът да бъде скрит, поправен или допълнен. При корекция се отбелязват датата и промененото обстоятелство.</p></section>
  </div>`,'Поискайте поправка, отговор или премахване на информация.',c?crumb(identifier(c),'case/'+c.id):crumb('Обзор'))
}
async function copy(button,text){
  try{
    await navigator.clipboard.writeText(text)
    const previous=button.innerHTML
    button.textContent='Копирано'
    setTimeout(()=>button.innerHTML=previous,1600)
  }catch{window.prompt('Копирайте текста',text)}
}
function setupReply(){
  const form=document.getElementById('replyForm')
  form.onsubmit=e=>e.preventDefault()
  const link=document.getElementById('email')
  function refresh(){
    const c=cases.find(t=>t.id===form.elements.ref.value)
    const subject='Съдебен радар · '+form.elements.action.value+(c?' · '+identifier(c)+' · '+c.court.city:'')
    const body=subject+'\n\n'+form.elements.message.value.trim()
    link.href='mailto:'+contact+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
    document.getElementById('copy').onclick=e=>copy(e.currentTarget,body)
  }
  form.oninput=refresh
  refresh()
}
async function reviewView(){
  const area=main.querySelector('#review')
  const titles={baseline:'Първа справка',new_act:'Промяна в актовете',new_case:'Ново дело',listing_changed:'Промяна в справката'}
  const labels={pending:'За преглед',investigate:'За допълнителна проверка',duplicate:'Дубликат',dismiss:'Извън обхвата'}
  try{
    const r=await fetch('queue.json',{cache:'no-store'})
    if(!r.ok)throw Error('Queue unavailable')
    const {items,run}=await r.json()
    const pending=items.filter(i=>i.state==='pending')
    area.innerHTML=`<div class="panel"><div class="split"><h2>За преглед · ${pending.length}</h2><button class="outline" type="button" id="refresh">Обнови</button></div>
      ${run?`<p>Последна проверка · ${new Date(run.at).toLocaleString('bg')}<br>Нови записи · ${run.imported} &nbsp; Пропуснати заявки · ${run.skipped} &nbsp; Грешки · ${run.failed}</p>`:''}
      <p class="muted">При липса на разрешение за автоматичен достъп задачата обработва само локално подадени справки. Тук не се одобряват публикации.</p></div>
      ${items.map(i=>{
        const c=cases.find(t=>t.id===i.candidate)
        return `<section class="panel"><div class="split"><h2>${c?identifier(c):titles[i.kind]}</h2><span class="proof">${labels[i.state]}</span></div>
          <p>${c?esc(c.court.name)+' · ':''}${titles[i.kind]}</p>
          ${i.facts.kind?`<p>${esc(i.facts.kind)} · ${date(i.facts.date)}</p>`:''}
          <p class="tools">${ext(i.source,'Справка от съда')}${i.facts.document?ext(i.facts.document,'Документ'):''}${i.facts.reasons?ext(i.facts.reasons,'Мотиви'):''}${c?arrow('case/'+c.id,'Към делото'):''}</p>
          ${i.state==='pending'?`<details><summary>Отбележи преглед</summary>
            <form class="stack" data-queue="${i.id}">
              <label>Действие<select required name="decision"><option value="">Изберете</option>${Object.entries(labels).slice(1).map(([v,t])=>option(v,t)).join('')}</select></label>
              <label>Редакторски код<input name="reviewer" required minlength="2" maxlength="36" placeholder="Код без име или имейл" autocomplete="off"></label>
              <label>Основание<textarea name="reason" required minlength="2" maxlength="200" rows="2" placeholder="Кратка бележка без лични данни"></textarea></label>
              <button class="primary">Запиши само в дневника</button><span role="alert"></span>
            </form></details>`:`<p class="muted">Прегледано на ${new Date(i.at).toLocaleString('bg')}</p>`}
        </section>`
      }).join('')}`
    area.querySelector('#refresh').onclick=reviewView
    for(const form of area.querySelectorAll('form'))form.onsubmit=async e=>{
      e.preventDefault()
      const body=JSON.stringify({...Object.fromEntries(new FormData(form)),item:Number(form.dataset.queue)})
      const save=form.querySelector('button')
      save.disabled=true
      try{
        const reply=await fetch('review',{method:'POST',headers:{'Content-Type':'application/json','X-Radar-Review':'1'},body})
        if(!reply.ok)throw Error('Not saved')
        await reviewView()
        area.querySelector('#refresh')?.focus()
      }catch{
        save.disabled=false
        form.querySelector('[role=alert]').textContent='Проверете кода и обновете списъка преди нов опит.'
      }
    }
  }catch{area.textContent='Локалният дневник не е достъпен.'}
}
function render(){
  const [route='overview',arg]=location.hash.slice(1).split('/').filter(Boolean)
  const section=({case:'cases',search:'cases',judge:'judges'})[route]||route
  document.querySelectorAll('nav a').forEach(el=>{
    if(el.hash==='#'+section)el.setAttribute('aria-current','page')
    else el.removeAttribute('aria-current')
  })
  const c=cases.find(row=>row.id===arg),j=profiles.find(row=>encodeURIComponent(row.id)===arg)
  let bind
  if(route==='overview'){main.innerHTML=home();bind=setupHome}
  else if(route==='case'&&c){
    main.innerHTML=casePage(c)
    bind=()=>{main.querySelector('.copylink').onclick=e=>copy(e.currentTarget,location.href)}
  }else if(route==='judge'&&j)main.innerHTML=judgePage(j)
  else if(['search','cases','judges'].includes(route)){
    const judges=route==='judges',combined=route==='search'
    if(!combined){metric=arg||'all';courtFilter=judgeQuery=query=''}
    main.innerHTML=catalogue(judges,combined)
    bind=()=>bindCatalogue(judges,combined)
  }else if(route==='courts'){
    main.innerHTML=article('Карта на съдилищата',`${note(limited)}<div class="detail-grid">${mapView(true)}<section class="panel"><h2>Съдилища по градове</h2><div id="cityInfo" aria-live="polite"></div></section></div>`,`${records.courts.length} съдилища в ${new Set(records.courts.map(s=>s.city)).size} града. Изберете град, за да видите делата и официалните сайтове. Границите са на области.`)
    bind=()=>bindMap(true)
  }else if(route==='review'&&data.preview){
    main.innerHTML=article('Редакторски преглед','<div id="review" class="stack">Зареждане…</div>','Частна опашка за проверка на документи. Бележките остават на този компютър.')
    bind=reviewView
  }else if(route==='method')main.innerHTML=methodology()
  else if(route==='reply'){main.innerHTML=reply(c);bind=setupReply}
  else if(route==='content'){main.focus();return}
  else main.innerHTML=article('Няма такъв запис',arrow('overview','Към обзора'))
  bind?.()
  document.title=main.querySelector('h1').textContent+' · Съдебен радар'
  main.focus({preventScroll:true})
  window.scrollTo(0,0)
}
async function init(){
  const load=async file=>{const r=await fetch(file,{cache:'no-store'});if(!r.ok)throw Error('Missing register');return r.json()}
  const [d,courts]=await Promise.all([load(overview?'overview.json':'register.json'),load('courts.json')])
  if(overview)records=prepareOverview(d,courts)
  else{
    if(d.preview&&!['127.0.0.1','localhost'].includes(location.hostname))throw Error('Private preview')
    if(!d.preview&&(d.leads||!d.reviews.length||d.reviews.some(r=>r.stage!=='approved')||d.cases.some(c=>!d.reviews.some(r=>r.case===c.id&&r.version===d.version))))throw Error('Not released')
    records=prepare(d,courts)
  }
  data=d
  cases=records.cases
  profiles=records.profiles
  totals=stats(cases)
  document.querySelector('.reply').insertAdjacentHTML('afterbegin',icon('reply',17))
  window.addEventListener('hashchange',render)
  document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus()}
  render()
}
init().catch(()=>{
  main.innerHTML=`<div class="wrap page"><h1>Регистърът не е достъпен</h1><p>Данните не бяха заредени. Проверете в ${ext('https://ecase.justice.bg/','официалния портал')} или опитайте отново.</p><button class="primary">Зареди отново</button> <a class="outline" href="mailto:${contact}">Поискайте корекция</a></div>`
  main.querySelector('button').onclick=()=>location.reload()
})
