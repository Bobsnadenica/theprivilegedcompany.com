import {$,ids,esc,link,state,group,num,money,sum,data,rows,sources,page,jump,months} from './model.js'

import {highlights} from './research.js'
const colors=['#006851','#245182','#bc7225','#704b92','#308394','#9e521e','#6b5590','#805266','#52605a','#2e6241','#6b6931','#8c4840']
const drill=(filters,html,attr='')=>`<button data-filter="${esc(JSON.stringify(filters))}" ${attr}>${html}</button>`
const split=(a)=>a.reduce((n,r)=>n+r.value,0)
// Partition along the long axis. Nothing is rounded until the label is drawn.
function tree(a,x=0,y=0,w=100,h=100){
 if(!a.length)return ''
 if(a.length===1){
  const r=a[0],label=esc(r.name)+' '+r.text
  return drill(r.filter,w>21&&h>15?`<b>${esc(r.name)}</b> ${w>28&&h>24?'<span>'+r.text+'</span>':''}`:'',`class="cell" aria-label="${label}" title="${label}" style="top:${y}%;left:${x}%;width:${w}%;height:${h}%;background:${r.color}"`)
 }
 const total=split(a)
 let i=1,n=a[0].value
 while(i<a.length-1&&n+a[i].value/2<total/2)n+=a[i++].value
 const p=n/total,l=a.slice(0,i),r=a.slice(i)
 return w*1.6>h?tree(l,x,y,w*p,h)+tree(r,x+w*p,y,w*(1-p),h):tree(l,x,y,w,h*p)+tree(r,x,y+h*p,w,h*(1-p))
}
const resize=new ResizeObserver(([entry])=>{
 for(const cell of entry.target.children){
  const name=cell.querySelector('b'),value=cell.querySelector('span')
  if(!name)continue
  name.hidden=false
  if(value)value.hidden=false
  if(value&&(value.scrollWidth>cell.clientWidth-4||cell.scrollHeight>cell.clientHeight))value.hidden=true
  if(name.scrollWidth>cell.clientWidth-4||name.offsetHeight>cell.clientHeight-5){
   name.hidden=true
   if(value)value.hidden=true
  }
 }
})
export const stages={
 paid:['Платено','Преводи към получатели от избрания наредител в СЕБРА. Включени са само публикуваните записи.'],
 plan:['Планирано','Предвидени средства. Парите може още да не са изразходвани.'],
 agreed:['Договорено','Първоначални цени за целия срок без ДДС. Включени са договорите с обща цена, без анексите.'],
 reported:['Отчетено','Изпълнение според капиталовия отчет на София. Един ред може да обобщава няколко плащания.'],
 received:['Получено','Входящи преводи към района от Агенцията за социално подпомагане. Разходването им се проверява отделно.']
}
const payersList={district:'Районна администрация',school:'Училища, градини и ясли',city:'Столична община и звена',social:'Център „Свети Димитър“',other:'Комплекс по детско хранене'}
const capital='Капиталови разходи на София в Люлин'
const bases={paid:payersList,plan:{capital,program:'Инвестиционна програма'},agreed:{award:'Договори на района',schoolDeal:'Договори на училищата',metroBuild:'Метро · строителство и надзор'},reported:{capital},received:{income:'Агенция за социално подпомагане'}}
export function saveView(){
 if(state.year===2025&&state.stage==='paid'&&state.base==='district'&&!location.hash)return
 const params=new URLSearchParams({year:state.year,stage:state.stage})
 if(state.base)params.set('base',state.base)
 history.replaceState(null,'','#tablo?'+params)
}
function ring(parts,total,center){
 let angle=0
 const segments=parts.slice(0,5).map(r=>[r.value,r.color])
 if(parts.length>5)segments.push([split(parts.slice(5)),'#bdcfce'])
 const stops=segments.filter(([n])=>n>0).map(([v,color])=>{
  const start=angle
  angle+=360*v/total
  const gap=segments.length>1?Math.min(.9,(angle-start)*.08):0
  return `${color} ${start}deg ${angle-gap}deg, var(--bg) ${angle-gap}deg ${angle}deg`
 })
 return `<div class="donut" style="background:conic-gradient(${stops.join(',')})"><div>${center}</div></div>`
}
function chart(list,type,key,options){
 const total=sum(list,key),percent=state.mode==='hundred'
 const field=type==='schoolDeal'?'company':'category'
 const parts=[...group(list,r=>r[field])].map(([name,rr])=>({name:name||'Без показано име',value:sum(rr,key),filter:{type,metric:key,[field]:name||'hidden'}})).sort((a,b)=>b.value-a.value)
 // Largest remainders preserve exactly 100.00 in the proportional display.
 const hundred=parts.map(r=>r.value/total*10000),shares=hundred.map(Math.floor)
 const order=hundred.map((s,i)=>[i,s-shares[i]]).sort((a,b)=>b[1]-a[1])
 const remainder=10000-shares.reduce((a,b)=>a+b,0)
 for(let i=0;i<remainder;i++)shares[order[i][0]]++
 parts.forEach((r,i)=>{
  r.color=state.mode==='tree'&&i%colors.length===2?'#9b5518':colors[i%colors.length]
  r.text=percent?num(shares[i]/100)+' €':money(r.value)
 })
 const isTree=state.mode==='tree'
 const legend=parts.map((r,i)=>drill(r.filter,`<i style="background:${!isTree&&i>=5?'#bdcfce':r.color}"></i><span>${esc(r.name)}</span><b>${r.text}</b><small>${num(shares[i]/100)}%</small>`))
 const title=type==='program'&&state.year===2026?'Прогнозен план':stages[key][0]
 const count=key==='paid'||key==='received'?'превода':key==='agreed'?'договора':'записа'
 const center=`<span>${title}</span><strong>${money(total)}</strong>${drill({type,metric:key},list.length+' '+count+' →','class="text" id="seeAll"')}`
 const more=parts.length>5?`<details><summary>Още ${parts.length-5} · ${percent?money(shares.slice(5).reduce((a,b)=>a+b,0)/100):money(split(parts.slice(5)))}</summary>${legend.slice(5).join('')}</details>`:''
 const scope=type==='program'?`${state.year===2026?'Прогнозен план за 5 от 9 проекта.':'Програмата включва 9 проекта.'} Сроковете и трансферите са по обекти.`:stages[key][1]
 return `<div class="basis">
  <label>${key==='paid'?'Кой плаща':'Източник'} <select id="base">${options.map(([k,t])=>`<option value="${k}" ${type===k?'selected':''}>${t}</option>`).join('')}</select></label>
  <div class="switch" role="group" aria-label="Графика">${[['ring','Дялове'],['tree','Площи'],['hundred','От 100 €']].map(([k,t])=>`<button data-mode="${k}" aria-pressed="${state.mode===k}">${t}</button>`).join('')}</div>
 </div>
 <p class="scope">${scope} ${type==='capital'?link(page('b-1',73),'Приложение 5 · колона '+(key==='plan'?6:7)):''}</p>
 ${percent?'<p class="note">Разпределение на всеки 100 € от общата сума. Отвори категория за действителните стойности.</p>':''}
 ${isTree?'<div class="treeSum">'+center+'</div>':''}
 <div class="chart ${isTree?'':'radial'}">${isTree?'<div class="tree">'+tree(parts.filter(r=>r.value>0))+'</div>':ring(parts,total,center)}
  <div class="legend"><div class="legendTitle">${field==='company'?'Изпълнител':'Направление'} <span>${percent?'От 100 €':title}</span><span>Дял</span></div>${legend.slice(0,5).join('')}${more}</div>
 </div>`
}

const period=y=>data.payments.sources.filter(s=>s.id.startsWith('p-'+String(y).slice(-2))).map(s=>+s.id.at(-1))
const coverage=y=>{
 const a=period(y)
 if(a.join()==='1,2,3')return 'януари – септември'
 return a.length===4?'януари – декември':a.length?a.map(q=>['яну – мар','апр – юни','юли – сеп','окт – дек'][q-1]).join(', '):'без проверени тримесечия'
}
function monthly(list){
 const quarters=period(state.year)
 const sums=months.map((_,i)=>sum(list.filter(r=>Number(r.month)===i+1),'paid'))
 const high=Math.max(...sums)
 const other=state.year===2025?2026:2025
 const match=quarters.filter(q=>period(other).includes(q))
 const comparable=match.length?[2025,2026].map(y=>{
  const rr=rows.filter(r=>r.type==='district'&&r.year===y&&match.includes(Math.ceil(+r.month/3)))
  return y+' г. · '+money(sum(rr,'paid'))
 }).join(' / '):''
 return `<div><h3>Плащания по месеци</h3><div class="months">${sums.map((x,i)=>{
  const label=months[i]+' · '+(x==null?(quarters.includes(1+Math.floor(i/3))?'без записи':'без данни'):money(x))
  return drill({type:'district',month:String(i+1).padStart(2,'0')},`<i style="height:${x?x/high*100:0}%"></i><span>${months[i]}</span>`,`aria-label="${label}" data-hint="${label}" ${x==null?'disabled':''}`)
 }).join('')}</div><output id="hint">${months[sums.indexOf(high)]} · ${money(high)} · най-висока сума</output>
 <small>Чертичка означава липса на записи в извадката. ${comparable?'Еднакви тримесечия ('+match.join(', ')+') по години в евро, без корекция за инфлация. '+comparable:''}</small></div>`
}
function ranking(list){
 const firms=[...group(list.filter(r=>r.company),r=>r.company)].map(([name,rr])=>({name,value:sum(rr,'paid')})).sort((a,b)=>b.value-a.value)
 const masked=list.filter(r=>!r.company),rest=sum(masked,'paid')
 return `<div><h3>Кой получава най-много?</h3>${firms.slice(0,5).map(f=>drill({type:'district',company:f.name},`<span>${esc(f.name)}</span><b>${money(f.value)}</b><i style="width:${f.value/firms[0].value*100}%"></i>`,'class="rank"')).join('')}
 <small>Първите пет по изписване на името. Вариантите без потвърден ЕИК са разделени. ${rest?drill({type:'district',company:'hidden'},'Без показано име · '+masked.length+' превода за '+money(rest)+' →','class="text"'):''}</small></div>`
}
function sankey(list){
 // One flow per selected transfer. Vertical widths at every node use the same scale.
 const top=list.filter(r=>r.company&&r.category!=='Други плащания').sort((a,b)=>b.paid-a.paid).slice(0,5)
 if(!top.length)return ''
 const total=sum(top,'paid',top[0].currency),scale=Math.min(148/total,46/top[0].paid)
 let y=(280-total*scale)/2
 return `<h3>Пътят на парите</h3><p>Петте най-големи превода с посочени получател и конкретна дейност. Ширината следва сумата. Последната колона показва какво е записано в основанието.</p>
 <div class="flow" tabindex="0" role="region" aria-label="Потоци на избраните преводи"><div>
 <svg viewBox="0 0 1000 280" aria-hidden="true">${top.map((r,i)=>{
  const w=r.paid*scale,mid=y+w/2,end=i*56+28;y+=w
  return `<path d="M5 ${mid} H195 C305 ${mid} 312 ${end} 440 ${end}H990" stroke="${colors[i]}" stroke-width="${w}" fill="none" opacity=".22"/><path d="M5 ${mid}h6 M190 ${mid}h6 M430 ${end}h6 M706 ${end}h6 M985 ${end}h6" stroke="${colors[i]}" stroke-width="${w}"/>`
 }).join('')}</svg>
 <b>СЕБРА<br>${top[0].ref.match(/422\d{7}/)?.[0]||''}</b><b>Район<br>„Люлин“</b>
 <div>${top.map(r=>`<button data-id="${r.id}"><span>${esc(r.company)}<br>${money(r.paid,r.currency)}</span><span>${esc(r.title)} ↗</span></button>`).join('')}</div>
 </div></div><small>СЕБРА е системата за плащания. Бюджетното перо и отделният обект често липсват. Отвори потока за дата и номер на реда.</small>`
}
function zones(selected){
 const counts=group(selected,r=>r.micro||'unknown')
 const places=Array.from({length:10},(_,i)=>String(i+1)).concat('unknown')
 return `<h3>Записи по микрорайони</h3><div class="zones">${places.map(m=>drill({micro:m},`<span>${m==='unknown'?'Неуточнено':'Люлин '+m}</span><b>${counts.get(m)?.length||0}</b>`)).join('')}</div><small>Брой записи, включително различни документи за един обект. Микрорайонът е по документа или по адреса на посочения ориентир.</small>`
}
function payers(of){
 const groups=Object.entries(payersList)
 const max=Math.max(...groups.map(([k])=>sum(of(k),'paid')))
 return groups.map(([type,name])=>{
  const rr=of(type),total=sum(rr,'paid')
  return drill({type},`<span>${name} <small>${rr.length} превода</small></span><i><i style="width:${total/max*100}%"></i></i><b>${money(total)} ↗</b>`,'class="payer"')
 }).join('')
}
export function overview(){
 const y=state.year,key=state.stage
 const all=rows.filter(r=>r.year===y&&r.type!=='shared'),of=t=>all.filter(r=>r.type===t)
 const cap=of('capital'),paid=of('district'),awards=of('award'),program=of('program')
 const options=Object.entries(bases[key]).filter(([k])=>of(k).some(r=>r[key]!=null))
 if(!options.some(([k])=>k===state.base))state.base=options[0]?.[0]||''
 const list=of(state.base).filter(r=>r[key]!=null)
 const reported=sum(cap,'reported'),plan=sum(cap,'plan'),agreed=sum(awards,'agreed')
 $('#period').textContent=['paid','received'].includes(key)?'СЕБРА · '+coverage(y)+' '+y+' г.':y+' г. · '+stages[key][0]
 $('#overview').innerHTML=`<section class="summaryChart">
 <div class="stages" role="group" aria-label="Вид на сумите">${Object.entries(stages).map(([k,[name]])=>`<button data-stage="${k}" aria-pressed="${key===k}">${name}</button>`).join('')}</div>
 ${list.length?chart(list,state.base,key,options):'<p class="note">За тази година нямаме капиталов отчет за Люлин. Липсата на данни не означава нулев разход. <button class="text" data-year="2025">Виж 2025 г. →</button></p>'}
 ${state.base==='city'&&y===2025?`<p class="note">Включени са вътрешни преводи за ${money(sum(list.filter(r=>r.metroInternal),'paid'))}. <a href="#contracts?topic=metro">Виж имотите за метрото →</a></p>`:''}
 <div class="footLinks"><a href="#contracts">Разбивка по проекти →</a><a href="#records?year=${y}&amp;metric=estimate">Прогнози по поръчки →</a><a href="#method">Как четем сумите?</a></div>
 </section>
 ${highlights()}
 <details><summary>${new Set(program.map(r=>r.projectId)).size} проекта по инвестиционната програма · ${new Set(awards.map(r=>r.company)).size} изпълнители по договори${cap.length?' · '+money(reported/data.capital.population)+' отчетени на жител':''}</summary>
 <p>Пълният одобрен бюджет само на районната администрация не е потвърден. ${link(sources[y===2025?'budget':'budget26'].url,'Бюджет на цяла София')}.</p>
 ${cap.length?`<p>За тези пера са усвоени ${num(100*reported/plan,1)}% от уточнения план. Делим отчетеното на ${num(data.capital.population,0)} жители към 31.12.2025 г. ${link(page('nsi',10),'НСИ, таблица 3')}</p>`:''}
 <p>Първоначални суми без ДДС · ${money(agreed)}. Изпълнителите са по наименование на основната страна по договора. ${drill({type:'program'},'Виж проектите по идентификатор →','class="text"')}</p></details>
 ${y===2025?`<details><summary>Пример от квартала · Как да проследя парите за „Люлин градина“?</summary>
 <p>Потърси едно и също място в три различни документа. Отвори всяка стъпка, за да провериш оригинала.</p>
 <div class="case">
 <div>План и изпълнение през 2025 г.<br>${jump('b17',money(ids.b17.reported,'BGN'))}<small>Капиталов отчет на София, с. 103. Двете колони съвпадат.</small></div>
 <div>Договор от 03.11.2025 г.<br>${jump('c-538268',money(ids['c-538268'].agreed,'BGN'))}<small>„Софекострой“ ЕАД · пълна първоначална цена без ДДС.</small></div>
 <div>Превод на 01.12.2025 г.<br>${jump('p-254-142739',money(ids['p-254-142739'].paid,'BGN'))}<small>Получател „Софекострой“ ЕАД · отделно плащане по СЕБРА.</small></div></div>
 <p>Преводът съвпада с отчетеното след закръгляне до цяло число в оригинала. Името на обекта е общо. Без номер на договора в платежния запис не можем да докажем, че това е вноска по него, или да изчислим остатъка.</p></details>`:''}
 <details class="payers"><summary>Кой нарежда преводите? · Виж всички институции и микрорайони</summary>
 <p>Плащания за „Люлин“ през ${coverage(y)} ${y} г. Избери наредител, за да видиш получателите и сумите по дати.</p>
 ${payers(of)}
 <div class="received"><div><b>Получени средства от Агенцията за социално подпомагане</b><small>Входящи преводи към района за лична помощ и „Топъл обяд“. Показваме ги отделно от разходите.</small></div>
 ${drill({type:'income'},money(sum(of('income'),'received'))+' →','class="text"')}</div>
 ${zones(all)}</details>
 <details id="districtCharts"><summary>Плащания на районната администрация · по месеци и получатели</summary><div class="heading"><h2>Кой получава парите?</h2>${drill({type:'district'},'Всички преводи →','class="outline"')}</div>
 <p>Район „Люлин“ · ${coverage(y)} ${y} г. · само преводите в публикувания набор. Училищата, детските градини и централната община са отделно в регистъра.</p>
 ${paid.length?`<div class="two">${monthly(paid)}${ranking(paid)}</div>${sankey(paid)}`:''}
 </details>`
 resize.disconnect();if($('.tree'))resize.observe($('.tree'))
 if($('#base'))$('#base').onchange=e=>{state.base=e.target.value;overview();saveView();$('#base').focus({preventScroll:true})}
 for(const el of document.querySelectorAll('[data-hint]'))el.onfocus=el.onmouseenter=()=>$('#hint').textContent=el.dataset.hint
}
