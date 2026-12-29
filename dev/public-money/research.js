import {$,esc,link,jump,ids,rows,data,sources,money,num,date,sum,group} from './model.js'
import {badge} from './audit.js'
import {revisions,school} from './projects.js'

const topics=[
 ['metro','Метро','Терени и строителство','M6 17 3 21m15-4 3 4M5 8h14M5 4q0-2 7-2t7 2v10q0 3-3 3H8q-3 0-3-3ZM8 12h1m6 0h1',metro],
 ['schools','Училища','Финансиране и преводи','m2 8 10-5 10 5-10 5zM6 10v7q6 5 12 0v-7m4-2v8',schools],
 ['plans','Промени в бюджета','От план до отчет','M4 20V4m0 16h17M9 15V9m5 6V5m5 10v-4',plans],
 ['civic','Граждански бюджет','Гласове и изпълнение','m8 6 3 3 6-7M6 9l-3 5v7h18v-7l-3-5M4 14h16',civic]
]
export function highlights(){
 return `<div class="invest-links">${topics.map(([id,title,sub,icon])=>`<a href="#contracts?topic=${id}"><svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icon}"/></svg><span>${title}<small>${sub} →</small></span></a>`).join('')}</div>`
}
export function investigation(query){
 const topic=topics.find(t=>t[0]===new URLSearchParams(query).get('topic'))
 $('#projects').hidden=$('#archive').hidden=!!topic
 $('#topicTabs').innerHTML=[['','Всички проекти'],...topics].map(([id,title])=>
  `<a href="#contracts${id?'?topic='+id:''}"${(topic?.[0]||'')===id?' aria-current="page"':''}>${title}</a>`).join('')
 $('#investigation').innerHTML=topic?topic[4]():''
 const box=$('#parcel')
 if(box)box.oninput=()=>{
  const q=box.value.trim()
  const items=$('#lots').querySelectorAll('details')
  let count=0
  for(const el of items){
   el.hidden=!el.dataset.parcel.includes(q)
   if(!el.hidden)count++
  }
  $('#parcelCount').textContent=count?'Имоти · '+count:'Няма имот с този номер в извадката.'
 }
}
const source=(id,t)=>link(sources[id].url,t)
const amount=(r,k)=>jump(r.id,money(r[k],r.currency))
const stat=(key,value)=>`<div><small>${key}</small><b>${value}</b></div>`
const stats=(...values)=>'<div class="invest-stats">'+values.join('')+'</div>'
const cards=content=>'<div class="invest-cards">'+content+'</div>'
const tagged=r=>data.payments.rows.filter(t=>r.projectId===t.projectId&&t.paid!=null)
function metro(){
 const paid=rows.filter(t=>t.metroParcel)
 const inside=paid.filter(t=>t.metroInternal)
 const lots=[...group(paid,t=>t.metroParcel)].sort((a,b)=>sum(b[1],'paid')-sum(a[1],'paid'))
 const works=rows.filter(r=>r.type==='metroBuild')
 const builds=works.filter(r=>r.id!=='metro-c273624')
 const size=lots.reduce((total,[,list])=>total+list[0].metroArea,0)
 return `<div class="kicker">Метро · от „Люлин“ до Околовръстния път</div>
 <h3>Колко е преведено за терени?</h3>
 ${stats(stat('Преводи за имоти · '+paid.length,money(sum(paid,'paid'))),stat('От тях вътрешни · '+inside.length,money(sum(inside,'paid'))),stat('Площ на '+lots.length+' имота',num(size,0)+' м²'))}
 <p>През 2025 г. са преведени ${money(sum(paid.filter(r=>r.year===2025),'paid'))}, а до края на септември 2026 г. още ${money(sum(paid.filter(r=>r.year===2026),'paid'))}. При вътрешните преводи получател е самата община. Последващо плащане на собствениците не е потвърдено.</p>
 <div class="links">${source('metro-land','Обявление за имотите')} ${link(ids['metro-extension'].url,'План · решение № 539')} <a href="#records?type=city&amp;category=Метро">Преводи и CSV →</a></div>
 <details class="lot-details"><summary>Провери по имот · ${lots.length} имота</summary>
 <p>Площта е за целия имот. Преводът може да е за дял. Отделихме четири движения по сметка 1724 заради риска от двойно броене.</p>
 <label for="parcel">Кадастрален идентификатор или част от него</label>
 <input id="parcel" type="search" placeholder="Например ${esc(lots[0][0])}"><small role="status" id="parcelCount"></small>
 <div id="lots">${lots.map(([id,list])=>`<details data-parcel="${id}"><summary><span>${id}<small>${num(list[0].metroArea,0)} м² · преводи ${list.length}</small></span><b>${money(sum(list,'paid'))}</b></summary>
 ${list.map(r=>`<div class="pj-ref"><span>${date(r.date)} · ${r.metroInternal?'Вътрешен превод':esc(r.company||'Без публикувано име')}</span>${amount(r,'paid')}</div>`).join('')}</details>`).join('')}</div></details>
 <h3>Какво е договорено за двете станции?</h3>
 <p>Проектирането и строителството по двата участъка са за <b>${money(sum(builds,'agreed'))} без ДДС</b>. Надзорът е по отделен договор. Нямаме потвърдена разбивка на плащанията към изпълнителите.</p>
 ${works.map(r=>`<div class="pj-ref"><div>${jump(r.id,r.title)}<small>${esc(r.company)} · ${date(r.date)} · C${esc(r.contract)}</small></div><div><strong>${money(r.agreed,r.currency)}</strong><small>${esc(r.vat)} · ${source(r.source,'ЦАИС')}</small></div></div>`).join('')}
 <p>${source('metro-stations','Столична община · трасето и станциите')}</p>`
}
function schools(){
 const stem=data.grants.rows.filter(r=>r.id.startsWith('stem-'))
 const other=data.grants.rows.filter(r=>!stem.includes(r))
 const more=data.payments.rows.filter(t=>t.stemSchool)
 const tile=r=>{
  const extra=r.id.startsWith('stem-')?more.filter(t=>t.stemSchool===parseInt(r.authority)):[]
  const transfers=tagged(r)
  const paid=sum(transfers,'paid')
  return `<article><div>${jump(r.id,r.title)} ${badge(r)}</div>
   <small>${esc(r.projectId)} · ${source(r.source,'OPData')}</small>
   <div class="pair"><span>Общо за проекта</span><b>${money(r.projectTotal)}</b></div>
   <div class="pair"><span>Изплатено финансиране</span><b>${r.grantPaid==null?'Без данни':money(r.grantPaid)}</b></div>
   <div class="pair"><span>Преводи по проекта${transfers.length?' · '+transfers.length:''}</span>${transfers.length?jump(r.id,money(paid)):'<b>Без данни</b>'}</div>
   ${extra.length?`<div class="pair"><span>Други STEM преводи · ${extra.length}</span>${jump(r.id,money(sum(extra,'paid')))}</div>`:''}
   ${paid>r.projectTotal?'<small class="follow-up">Преводите са над посочената стойност. Нужно е уточнение за обхвата и съфинансирането.</small>':''}</article>`
 }
 return `<div class="kicker">Училища · европейски проекти</div>
 <h3>STEM центрове в ${stem.length} училища</h3>
 ${stats(stat('Общо по проектите',money(sum(stem,'projectTotal'))),stat('Изплатено финансиране',money(sum(stem,'grantPaid'))),stat('СЕБРА · преводи по проектите',money(sum(stem.flatMap(tagged),'paid'))))}
 <p>Първите две суми са за целия срок по данни на OPData от ИСУН. Третата показва преводи от училищата в СЕБРА от януари 2025 до септември 2026 г. Проектът е посочен в превода или в свързания договор. Периодите и финансирането може да се различават. Сумите не се събират.</p>
 <p>Отделно намерихме ${more.length} други STEM превода за ${money(sum(more,'paid'))}. Те са за същите училища, но без потвърдена връзка с конкретния проект. Отвори училището за списък по дати.</p>
 <div class="links"><a href="#map?type=schoolGrant">Училищата на картата →</a><a href="#records?type=schoolDeal">Училищни договори →</a></div>
 ${cards(stem.map(tile).join(''))}
 <h3>Превенция на насилието в училище</h3>
 ${cards(other.map(tile).join(''))}
 <h3>Кой превод с кой договор е свързан?</h3>
 <p>Провери по номер, дата, получател, проект и фактура. При липсващ номер връзката е косвена. Възможните съвпадения са отделени за сравнение.</p>
 ${Object.entries(school).map(([id,transfer])=>{
  const r=ids[id],t=ids[transfer]
  return `<div class="pj-ref"><div>${jump(id,r.title)}<small>${esc(r.company)} · ${link(t.orderUrl,'ЦАИС · C'+r.contract)}</small></div><div>${amount(t,'paid')}<small>${esc(t.contract)}</small></div></div>`
 }).join('')}
 ${data.matches.items.map(item=>{
  const r=ids[item.id],pp=item.payments.map(id=>ids[id])
  return `<div class="pj-ref"><div>${jump(r.id,r.title)} ${badge(r)}<small>${esc(r.company)} · ${source(item.source,'ЦАИС · C'+r.contract)}</small></div><span>${pp.length?jump(r.id,money(sum(pp,'paid'))):'Само за сравнение'}<small>Свързани преводи · ${pp.length}</small></span></div>`
 }).join('')}`
}

function plans(){
 const steps=[['ДГ № 64','64'],['Люлин градина','garden'],['Паркинг до бл. 540 и 534','parking']]
 const adopted=rows.filter(r=>r.id.startsWith('d-475-')&&r.plan!=null)
 const bar=(label,r,k,max)=>`<div class="invest-bar"><span>${label}</span>${amount(r,k)}<i aria-hidden="true"><i style="width:${100*r[k]/max}%"></i></i></div>`
 return `<div class="kicker">Бюджет на София · обекти в „Люлин“</div>
 <h3>Какво се променя през 2026 г.?</h3>
 <p>Временният разчет през март е част от годишната програма. Последната колона показва само промяната през декември. Всеки документ описва отделен етап. Плащанията се проверяват в СЕБРА.</p>
 ${steps.map(([name,id])=>{
  const march=ids['d-202-'+id],sept=ids['d-727-'+id],dec=ids['d-952-'+id]
  return `<div class="budget-steps"><b>${name}</b>
   ${stat('Март · разчет',march?amount(march,'plan'):'Без данни')}
   ${stat('Септември · план',amount(sept,'plan'))}
   ${stat('Декември · промяна',jump(dec.id,(dec.increase?'+ ':'− ')+money(dec.increase??dec.decrease)))}</div>`
 }).join('')}
 <h3>От първи план до отчет за 2025 г.</h3>
 <p>В приетия през юни бюджет намерихме ${adopted.length} пера за ${money(sum(adopted,'plan'))} с предвидено финансиране. За ${revisions.length} от тях показваме и уточнения план и отчета. Всяка графика е със собствен мащаб. Избери сума за документа.</p>
 <div class="links">${link(ids['d-475-56'].url,'Първоначална програма')} <a href="#records?type=decision&amp;q=d-475">Всички пера →</a></div>
 ${cards(revisions.map(([key,id])=>{
  const r=ids[key],original=ids[id]
  const max=Math.max(original.plan,r.plan,r.reported)
  return `<article><b>${esc(r.title)}</b>${bar('Юни · план',original,'plan',max)}${bar('Уточнен план',r,'plan',max)}${bar('Отчетено',r,'reported',max)}</article>`
 }).join(''))}
 <p>Две прогнози без осигурени средства през юни · ${jump('d-475-957','паркинг при бл. 957')} и ${jump('d-475-yard56','двор на 56 СУ')}. По-късно е отчетен разход за ${jump('b164','проектиране на паркинга')}. Това не доказва изграждането му.</p>`
}
function civic(){
 const reports={'civic-266':'b4','civic-237':'b158'}
 return `<div class="kicker">Граждански бюджет · „Решава София“</div>
 <h3>Какво избраха жителите на „Люлин“?</h3>
 <p>Подредихме районните предложения по гласове. Бюджетът в предложението е поисканата сума. За два проекта има отчетени разходи. За конкретните преводи към изпълнители са нужни още документи.</p>
 ${[2026,2025].map(year=>{
  const selected=data.civic.rows.filter(r=>r.year===year)
  const rest=data.civic.proposals.filter(r=>r.year===year).sort((a,b)=>b.votes-a.votes)
  return `<h3>${year} г. · ${selected.length+rest.length} предложения</h3>
   <div class="links">${source('civic-'+(year-1),'Гласуване през '+(year-1)+' г.')} ${year===2025?source('civic-ranked','Класиране на района'):''}</div>
   ${selected.map(r=>{
    const report=ids[reports[r.id]]
    return `<article class="vote-result"><div class="votes"><b>${r.votes}</b>гласа</div>
     <div>${jump(r.id,r.title)}<small>${esc(r.status)} · ${link(r.url,'Предложение')}</small></div>
     ${stat('Поискано',money(r.suggestion))}${stat('Отчетено за '+year+' г.',report?amount(report,'reported'):'Без данни')}</article>`
   }).join('')}
   <details><summary>Други предложения · ${rest.length}</summary>
    ${rest.map(t=>`<div class="pj-ref"><span>${t.votes} ${t.votes===1?'глас':'гласа'} · ${link(t.url,t.title)}</span><strong>${money(t.suggestion)}</strong></div>`).join('')}</details>`
 }).join('')}
 <p>Гласовете са по проекти. Един човек може да подкрепи повече от едно предложение. Част от връзките водят към общия списък за района. Платформата може да изисква проверка при отваряне.</p>`
}
