import {mountPulse,registerList} from './pulse.js'
import {$,esc,link,jump,load,state,ids,rows,data,sources,page,date,group,num,money,sum,fx,shareURL,docs,euroRow} from './model.js'
import {register,showRegister,detail,download} from './register.js?v=trace1'
import {mountTrace,traceState} from './trace.js'
import {audit,flags,issueBox,draft,mailURL,addressInfo,badge} from './audit.js'
import {initProjects,paidStatus} from './projects.js'
import {investigation} from './research.js'
import {overview,stages,saveView} from './charts.js'

const icons=['M2 7h20v13H2zM3 11h18m-6 5h4M5 7V4h12v3','M2 20h20M4 20V9l8-6 8 6v11m-10 0v-7h4v7','M5 3h14v18H5zM8 8h8M8 12h8M8 16h4','M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20','M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6M7 10l2 2 4-4','M2 5h20v14H2zM2 5l10 8L22 5']
function editorial(){
 const awards=rows.filter(r=>r.type==='award')
 const amended=awards.filter(r=>r.amended!=null)
 const from2025=x=>money(x,'BGN')
 const paid=rows.filter(r=>r.type==='district')
 const without=(year,key)=>{
  const items=paid.filter(r=>r.year===year&&(key==='company'?!r.company||r.partialName:r.category==='Други плащания'))
  const query=new URLSearchParams({year,type:'district',[key]:key==='company'?'hidden':'Други плащания'})
  return `<a href="#records?${esc(query)}">${items.length} превода · ${money(sum(items,'paid'))} →</a>`
 }
 $('#notice').innerHTML=`<i aria-hidden="true">!</i> ${flags.length} несъответствия →`
 $('#checks').innerHTML=`<h2>Какво се разминава?</h2>
 <p>Сравни числата и отвори оригиналните документи. Разликата може да е в обхвата, периода или начина на отчитане. Тя сама по себе си не доказва нарушение.</p>
 <div class="issueGrid">${flags.map(item=>issueBox(item)).join('')}</div>
 <p><a href="#records?flag=yes">Записи с несъответствия →</a></p>
 <h3>Други въпроси по документите</h3>
 <details id="parking"><summary>Колко е разрешено за 14-те паркинга?</summary>
 <p>Районът е поискал ${jump('d-306-request',money(ids['d-306-request'].estimate))} с ДДС. На ${jump('d-306-committee','28 април')} комисията предлага по-нисък таван и удължаване на срока до 31.12.2027 г. Общинският съвет разрешава до ${jump('d-306',money(ids['d-306'].plan))} с ДДС. Разликата е ${money(ids['d-306-request'].estimate-ids['d-306'].plan)}. Това е разлика между искане и одобрен лимит. От решението не става ясно колко е платено.</p>
 <p>Съпоставихме 10 от 14 адреса с позиции по ${link('https://app.eop.bg/today/616925','поръчка 616925')}. За тях прогнозата е ${money(sum(rows.filter(r=>r.id.startsWith('c-616925-')),'estimate'))} без ДДС. Не сравняваме пряко с тавана за 14 обекта с ДДС. Няма потвърден превод по тези позиции.</p>
 <div class="addresses">${rows.filter(r=>/^d-306-\d+$/.test(r.id)).map(r=>{
  const lot=[1,3,5,7,8,9,10,11,12,13].indexOf(+r.id.split('-').pop())+1
  const notice=ids['c-616925-'+lot]
  return '<div>'+jump(r.id,r.address)+'<small>'+(notice?jump(notice.id,'Прогноза · '+money(notice.estimate)+' без ДДС'):'Няма съвпадение в тази поръчка')+'</small></div>'
 }).join('')}</div>
 <p>${link(ids['d-306-request'].url,'Виж доклада')} · ${link(ids['d-306-committee'].url,'Протокол № 74')} · ${link(ids['d-306'].url,'Решение № 306')} · <a href="#map?type=decision&amp;category=Паркинги">Паркинги на картата →</a> · <a href="#records?type=decision">Всички решения и доклади →</a></p></details>
 <details><summary>Какво показва по-ранният бюджет за ДГ № 64 и 79 СУ?</summary>
 <p>През 2024 г. в ${link(page('d-src-49',6),'бюджета на София, с. 6')} е записано увеличение с ${from2025(700000)} за конструктивно укрепване на ДГ № 64. Виж и ${jump('c-478421','по-късния договор и анекса')}. Това са различни етапи. От тези числа не може да се изчисли преразход.</p>
 <p>На ${link(page('d-src-49',7),'с. 7')} е предвидено увеличение с ${from2025(1600000)} за спортна зала в 79 СУ. В отчета за 2025 г. ${jump('b1','спортната площадка')} и ${jump('b5','дворът')} са различни обекти. Сумите от 2024 г. са само за сравнение.</p></details>
 <details><summary>Два реда за един тротоар на ул. „Индира Ганди“</summary><p>Един и същ участък е описан на ${jump('b19','с. 110 · '+from2025(2500))} и ${jump('b21','с. 117 · '+from2025(76117))} в столичния отчет. Възможно е да са различни дейности. За сравнение трябват количествени сметки и протоколи за приемане.</p></details>
 <details><summary>Как се променят цените след анекси?</summary>${amended.map(r=>`<p>${jump(r.id,r.title)} · ${money(r.agreed,r.currency)} → ${money(r.amended,r.amendedCurrency)} без ДДС. Изменение от ${num((r.amended/fx(r.agreed,r.currency,r.amendedCurrency)-1)*100)}% спрямо първоначалната цена след превалутиране. ${esc(r.note)}</p>`).join('')}
 <p>${jump('c-195020-context','Доставка на храна')} · индексацията от 2,8% засяга остатъка по договора. Не я прилагаме върху цялата му стойност.</p></details>
 <details><summary>Една оферта, повторни възлагания и валута</summary>
 <p>По една оферта е посочена за ${awards.filter(r=>r.offers===1).map(r=>jump(r.id,r.title)).join(', ')}. Броят не обяснява условията за участие. За самосвала и ${jump('c-546188','игровата зона')} се среща еднакво число за прогнозата в различни валути. Затова не изчисляваме икономия спрямо него.</p>
 <p>${[...group(awards.filter(r=>r.eik),r=>r.eik)].filter(([,rr])=>rr.length>1).map(([eik,rr])=>`${esc(rr[0].company)} (ЕИК ${eik}) · ${rr.length} от ${awards.length} договора с обща цена за двете години. ${rr.map(r=>jump(r.id,r.order)).join(' ')}`).join('<br>')} Отделно има договор без обща цена за ${jump('c-517814','доставка на ток')}. Включително с него районът има 16 установени договора с 14 различни изпълнители по наименование. Това е брой в извадката. Не включва пазарен дял или участия чрез обединения.</p></details>
 <details><summary>Колко струва квадратен метър?</summary><p>${jump('c-546188','Игрова зона')} · 52 663,06 € без ДДС ÷ 100 м² ≈ 526,63 €/м². Средната цена включва целия предмет. За сравнение на настилки трябват еднакви материали и обхват. За ${jump('r-loan','6 700 м² тротоари')} не е доказана точна сума за площта.</p></details>
 <details><summary>Общи услуги без разбивка за „Люлин“</summary><p>За ${rows.filter(r=>r.type==='shared').length} записа от общи поръчки, включително сметосъбиране, сумите са за няколко района. Показваме ги само при изрично избран вид. Не включваме общата цена в разходите за „Люлин“. <a href="#records?type=shared">Виж общите поръчки →</a></p></details>
 <a href="#trace" class="tr-launch">Кои преводи нямат точен адрес? <span>По получател и основание · 2026 →</span></a>
 <h3>Какво все още не знаем?</h3>
 <p>При част от преводите на районната администрация липсва ясно наименование на получателя или конкретна дейност. Отвори сумата, за да видиш кои записи влизат в нея.</p>
 <div class="gaps">${[2025,2026].map(y=>`<div><b>${y===2025?'2025 г.':'Януари – септември 2026 г.'}</b><small>Липсващо или непълно име</small>${without(y,'company')}<small>Без уточнена дейност в регистъра</small>${without(y,'category')}</div>`).join('')}</div>
 <small>Двете групи може да се застъпват. Непълните имена завършват с многоточие. Някои имена са заличени или са с неясна правна форма. Категорията „Други плащания“ е наша преценка за конкретността на описанието.</small>
 <p>Няма единна връзка между бюджетен ред, договор, фактура и превод. Затова не можем да изчислим надеждно процент на проследимост или сума без разбивка. Липсват отделни плащания под прага, пълни данни за заплати, гаранции и приемане на обектите. Изтекъл срок без протокол не доказва закъснение.</p>
 <details id="letter"><summary>Преглед на запитването</summary>
 <p id="recipient"></p>
 <p>Провери получателя и допълни данните си в пощата. Сайтът не изпраща и не съхранява запитването.</p>
 <textarea id="request" aria-label="Текст на запитването" rows="10" autocomplete="off"></textarea>
 <div class="links"><a id="compose" class="mailButton">Отвори пощата ↗</a><button id="copyLetter" class="outline">Копирай текста</button><button id="save" class="text">Изтегли като текст</button></div></details>`
 prepareLetter(ids[flags[0].recordIds[0]],flags[0])
 $('#save').onclick=()=>download('spravka.txt',$('#request').value)
 $('#copyLetter').onclick=async e=>{
  try{await navigator.clipboard.writeText($('#request').value);e.target.textContent='Копирано'}
  catch{$('#request').select();e.target.textContent='Копирай избрания текст'}
 }
 $('#sources').innerHTML=`<h2>Откъде да проверя?</h2><p>Избери въпрос за пример и пряк достъп до публичната справка.</p>${[...group(data.directory,d=>d.question)].map(([q,items],i)=>`<details><summary><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${icons[i]}"/></svg>${esc(q)}</summary>${items.map(d=>`<article><h3>${link(d.url,d.name)}</h3><div>${esc(d.info)}<p>${esc(d.example)}</p><small>${esc(d.limit)}</small></div></article>`).join('')}</details>`).join('')}`
 $('#sources').insertAdjacentHTML('beforeend',`<h3>Още публични документи</h3><div class="pulse">${registerList([...data.registers.groups,data.areas])}</div>`)
 const ledger=Object.values(sources)
 $('#method').innerHTML=`<h2>Как събрахме данните?</h2>
 <p>${rows.filter(r=>r.type!=='shared').length} записа за района и ${rows.filter(r=>r.type==='shared').length} общи поръчки за сравнение · ${ledger.length} позиции в описа на източниците · версия от 29.12.2026 г. Датата на проверка не е дата на разхода. Извадката не покрива целия бюджет на района.</p>
 <p>Отделно в <a href="#numbers?period=y24">архива на администрацията</a> има 439 изходящи превода с код 4221002120 от юли 2022 до декември 2024 г. Тези записи са извън основния регистър и неговите изтегляния.</p>
 <details><summary>Каква е разликата между сумите?</summary><p>Планът показва предвиденото. Прогнозата е предварителна оценка. Получените трансфери показват постъпления, за които последващото разходване се проверява отделно. Договорът показва поет ангажимент. Анексът може да го промени. Плащането е превод към получател. Отчетеното изпълнение е запис в отчет, който може да обобщава няколко превода.</p>
 <p>Водещата сума в регистъра е първата налична по реда на полетата — увеличение или намаление на бюджета, получено, платено, договорено, отчетено, план, прогноза, предложен таван, след анекси, единична цена, обща стойност за проекта, изплатено финансиране, гражданско предложение, бъдещи години, трансфер. Избери вид стойност за сравними филтри. Празните полета не са нули.</p>
 <p>Показваме само евро, включително в изтеглените справки. Събираме първо в оригиналната валута. Сумите в предишната валута делим на ${link(sources.ecb.url,'фиксирания курс 1,95583')}. Закръгляме сбора накрая. Сборът от вече закръглените редове може да се различава с няколко цента. При изгледа „От 100 €“ разпределяме оставащите центове по най-големите дробни остатъци.</p></details>
 <details><summary>Как избрахме обектите и проверихме отчетите?</summary>
 <p>В приложението към ${link(sources.decision.url,'Решение № 726')} разпознахме текста на сканираните таблици и сверихме визуално редовете за „Люлин“, колони 6 и 7. Изключихме общи стойности за няколко района. За ЦАИС ЕОП отвори досието и потърси номера F в обявленията или C при анексите. Възможни са пропуски при нечетлив текст или обекти без посочен район. Описанията са съкратени. Един обект може да има няколко разхода.</p>
 <p>Не включваме суми само по името на териториална служба. Например ${link('https://asp.government.bg/uploaded/files/8804-ustrojstvenpravilniknaagenciqtazasocialnopodpomagane.pdf#page=38','дирекция „Социално подпомагане“ – Люлин')} обслужва и Банкя. Системата ${link('https://data.egov.bg/data/view/57f1e2e7-b235-45e8-94c4-4d69f0b1a690','СЕБРА')} не дава пълна разбивка на всички плащания за всеки адрес.</p>
 <p>За училищата сверяваме кода на проекта и ЕИК в OPData, вторичен източник по ИСУН. При договорите в тези справки използваме само номера и дати поради неясноти в означената валута. Цените по договори са от отделни документи. За връзките между договори и преводи виж <a href="#contracts?topic=schools">разбивката за училищата</a>. В ${rows.filter(r=>r.invoiceDate).length} превода открихме дата на фактура, а в ${rows.filter(r=>r.invoice).length} от тях и номер. Това са данни от преводите. Самите фактури се изискват отделно. Номера на фактури показваме само ако се четат изцяло в основанието на превода към юридическо лице.</p>
 <p>За училищните договори можеш да използваш както ЦАИС, така и СИГМА. Някои портали ограничават автоматизираните заявки или изискват JavaScript. Ако пряката връзка не се отвори, използвай втория източник и номера на поръчката.</p>
 <p>В изометричния изглед използваме същите координати и реалните очертания на сградите. Височините са приблизителни. Радиусът се изчислява по географски координати и изглежда като елипса при наклон.</p>
 <p>Картата е от ${link(data.places.source,'OpenStreetMap чрез BBBike')} към ${date(data.places.timestamp.slice(0,10))}. Адресите са по документи и районни справки. Търсенето по улица използва ориентир на един участък. При училища и градини точката е при институцията, не непременно на мястото на доставката.</p>
 ${[...data.report.notes,...data.contracts.notes,...data.payments.notes,...data.decisions.notes,...data.eu.notes].map(t=>'<p>'+esc(t.replace('г..','г.'))+'</p>').join('')}</details>
 <details><summary>Опис на документите и справките (${ledger.length})</summary>${ledger.map(s=>`<article><b>${link(s.url,s.title)}</b><div>${esc(s.org)}<br>Документ · ${date(s.date)} · Проверен на ${date(s.accessed)}<br>${esc(s.ref)} ${s.secondary?link(s.secondary,'Вторична справка'):''}</div></article>`).join('')}</details>
 <details><summary>Данни за изтегляне и история</summary><p>29.12.2026 г. · първа публикация за район „Люлин“ и разширение с решения, договори на училищата, европейски проекти, получени трансфери и проверка на подписаните договори. Добавени са отчуждаването и договорите за метрото, гражданските предложения, промените в бюджета и финансирането на училищата. За отделна справка избери филтри в регистъра и „Изтегли CSV“.</p>
 <div class="links"><button id="json">Всички записи в евро ↓ JSON</button>${link('/dev/public-money/data/places.json','Геоданни · ODbL')} ${link('/dev/public-money/data/directory.json','Справки')}</div></details>`
 $('#json').onclick=()=>download('lyulin-eur.json',JSON.stringify(rows.map(euroRow),null,2),'application/json')
}

function prepareLetter(r,issue){
 const {to,subject,body}=draft(r,issue)
 $('#recipient').innerHTML=addressInfo(to)
 const box=$('#request')
 box.value=body
 $('#copyLetter').textContent='Копирай текста'
 box.oninput=()=>{$('#compose').href=mailURL(to,subject,box.value)}
 box.oninput()
}
function contracts(){
 const signed=data.dossiers.links.map(item=>ids[item.id]).sort((a,b)=>b.date.localeCompare(a.date))
 const schools=rows.filter(r=>r.type==='schoolDeal')
 const district=signed.filter(r=>r.date>='2025-01-01')
 const all=[...district,...schools]
 const projects=rows.filter(r=>r.type==='project')
 const pair=ids['c-388081'],payments=pair.dossier.payments.map(id=>ids[id])
 $('#contracts').innerHTML=`<h2>Плащания по проекти</h2>
 <div id="topicTabs" role="group" aria-label="Теми"></div>
 <div id="investigation"></div><div id="projects"></div>
 <details id="archive"><summary>Преглед по документи и възложители</summary>
 <div class="case catalog">
 <div><a href="#records?type=schoolDeal">${schools.length} училищни договора →</a><small>${new Set(schools.map(r=>r.order)).size} поръчки на ${new Set(schools.map(r=>r.authority)).size} училища · 2025 и 2026 г.</small></div>
 <div><a href="#records?type=program">${new Set(rows.filter(r=>r.type==='program').map(r=>r.projectId)).size} инвестиционни проекта →</a><small>Разчети за обектите по години</small></div>
 <div><a href="#records?type=decision">Решения и доклади →</a><small>Паркинги, чистота, социални услуги и щат</small></div>
 </div>
 <details><summary>Колко изпълнители са установени?</summary>
 <p>В ${all.length} договора от 2025 и 2026 г. на района и училищата има ${new Set(all.map(r=>r.eik).filter(Boolean)).size} различни ЕИК на изпълнители. ${all.filter(r=>!r.eik).length} договора са без показан ЕИК. Не броим отделно членовете на обединения.</p>
 <p>${link(sources['eu-schools'].url,'Списък на училищата')} · <a href="#records?type=schoolDeal">Училищни договори</a> · <a href="#records?type=award">Районни договори с обща цена</a> · ${jump('c-517814','Електроенергия без обща цена')}</p></details>
 <div class="trace">
 <div class="kicker">От договор до плащане</div><h3>Поддръжка на зелените площи</h3>
 <p>${jump(pair.id,pair.dossier.local)} · ${esc(pair.company)} · ${date(pair.date)} г. Три превода съвпадат по номер, дата на договора и получател. За отделните градинки няма разбивка.</p>
 <div class="steps">${payments.map(r=>`<div><small>${date(r.date)}</small>${jump(r.id,money(r.paid,r.currency))}</div>`).join('')}<div><small>Общо по тези записи</small><b>${money(sum(payments,'paid'))}</b></div></div></div>
 <h3>${signed.length} проверени договора на района</h3>
 <p>Включени са и три по-стари договора с изменения. Показаната цена е от обявлението. Отвори договора за подписания текст, анексите и проверката по номер.</p>
 <div class="dealList">${signed.map(r=>`<div>
 <div><small>${esc(r.dossier.local)} · ${date(r.date)}</small>${badge(r)}${jump(r.id,r.title)}
 <small>${esc(r.company)}${r.dossier.conflicts.length?' · Различен номер в СЕБРА':r.dossier.payments.length?' · 3 проверени превода':''}</small></div>
 <div><b>${r.agreed!=null?money(r.agreed,r.currency):'Виж условията'}</b><small>${r.agreed!=null?esc(r.vat):''} ${link(docs(r)[0],'ЦАИС')}</small>${paidStatus(r)}</div></div>`).join('')}</div>
 <h3>${projects.length} европейски проекта</h3><p>Бюджет за целия срок. Използваме и вторични справки от OPData по ИСУН.</p>
 <div class="dealList">${projects.map(r=>`<div><div>${jump(r.id,r.title)}<small>${esc(r.contract||r.projectId)} · ${esc(sources[r.source].org)}</small></div><div><small>За целия проект</small><b>${money(r.projectTotal,r.currency)}</b>${paidStatus(r)}</div></div>`).join('')}</div></details>`
}
function refresh(){
 overview()
 for(const b of document.querySelectorAll('[data-year]'))b.setAttribute('aria-pressed',String(b.dataset.year)===String(state.year))
}
let unmount
const trace=traceState()
function route(hash=location.hash){
 unmount?.();unmount=null
 const [target,query]=hash.slice(1).split('?')
 const view=({letter:'checks',method:'sources',explore:'records'})[target]||target
 if(target==='tablo'&&query){
  const params=new URLSearchParams(query)
  if(['2025','2026'].includes(params.get('year')))state.year=+params.get('year')
  if(Object.hasOwn(stages,params.get('stage')))state.stage=params.get('stage')
  state.base=params.get('base')||''
  refresh()
 }
 const tab=['numbers','records','map','contracts','checks','sources','trace'].includes(view)?view:'tablo'
 const explore=tab==='records'||tab==='map'
 for(const el of document.querySelectorAll('nav a')){
  if(el.hash==='#'+tab)el.setAttribute('aria-current','page')
  else el.removeAttribute('aria-current')
 }
 for(const id of ['numbers','tablo','home','explore','contracts','checks','sources','method','trace']){
  $('#'+id).hidden=!(id===tab||id==='home'&&tab==='tablo'||id==='explore'&&explore||id==='method'&&tab==='sources')
 }
 if(tab==='numbers')unmount=mountPulse($('#pulse'),new URLSearchParams(query))
 if(tab==='trace'&&!$('#trace .tr-hero'))mountTrace($('#trace .tr-ledger'),rows,trace,openDocument,text=>download('lyulin-2026.csv',text,'text/csv'))
 if(tab==='contracts')investigation(query)
 if(explore)showRegister(tab,query)
 if(tab==='tablo')saveView()
 if(target==='letter')$('#letter').open=true
 if(target==='letter'||target==='method')$('#'+target).scrollIntoView({behavior:'instant'})
 else window.scrollTo({top:0,behavior:'instant'})
}
async function share(){
 const url=shareURL()
 if(navigator.share){
  try{await navigator.share({title:document.title,url});return}
  catch(e){if(e.name==='AbortError')return}
 }
 try{
  await navigator.clipboard.writeText(url)
  $('#share span').textContent='Копирано'
  setTimeout(()=>$('#share span').textContent='Сподели',2200)
 }catch{window.prompt('Копирай връзката',url)}
}
function openDocument(id){
 const u=new URL(location.href)
 u.searchParams.set('id',id);history.replaceState(null,'',u);detail(id)
}
async function start(){
 $('#share').onclick=share
 await load()
 const hash=location.hash
 if(hash==='#tablo?year=2026'){state.year=2026;state.base='district'}
 $('#content').hidden=false
 audit();contracts();initProjects();register();refresh();editorial()
 $('#loading').hidden=true
 route(hash)
 window.addEventListener('hashchange',()=>route())
 document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  const d=button.dataset
  if(Object.hasOwn(d,'letter')){
   prepareLetter(ids[d.letter],flags.find(v=>v.key===d.question))
   $('#detail').close()
   $('#letter').open=true
   if(location.hash==='#letter')route()
   else location.hash='letter'
  }else if(d.id){
   openDocument(d.id)
  }else if(d.filter){
   location.hash='records?'+new URLSearchParams({year:state.year,...JSON.parse(d.filter)})
  }else if(d.year){
   state.year=+d.year;refresh();saveView()
  }else if(d.stage){
   state.stage=d.stage;refresh();saveView()
   $('button[data-stage="'+d.stage+'"]').focus({preventScroll:true})
  }else if(d.mode){
   state.mode=d.mode;overview();$('button[data-mode="'+d.mode+'"]').focus({preventScroll:true})
  }
 })
 const id=new URL(location.href).searchParams.get('id')
 if(id&&Object.hasOwn(ids,id))detail(id)
}
start().catch(e=>{console.error(e);$('#loading').hidden=false;$('#loading').innerHTML='Не успяхме да заредим данните. <a href="./">Опитай отново</a>.'})
