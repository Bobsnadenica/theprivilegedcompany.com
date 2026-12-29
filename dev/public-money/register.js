import {$,curFor,esc,state,rows,labels,months,fields,unknown,unit,fx,money,sum,native,date,sources,ids,data,link,group,subtotal,docs,jump} from './model.js'

const f=$('#filters').elements
const near=$('#near').elements
let filtered=[],start=0,center=null,map,pins,caption
const limit=24
const opts=(entries,first='Всички')=>`<option value="">${first}</option>`+entries.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')
const selectedKey=r=>f.metric.value||r.key
const val=r=>r[selectedKey(r)]==null?null:Math.round(fx(r[selectedKey(r)],curFor(r,selectedKey(r)))*100)/100
const show=r=>val(r)==null?unknown:money(val(r))
const clean=s=>s.toLowerCase().replace(/[\s.„“",–-]/g,'')
const point=p=>p.slice(0,2)
const positions=new Map()
function renderMap(){
 const visible=filtered.filter(r=>r.point)
 $('#mapinfo').textContent=`На картата · ${visible.length} от ${filtered.length} записа. ${center?'Разстояние по права линия от избрания ориентир.':'Останалите нямат еднозначен ориентир.'}`
 if(!map)return
 pins.clearLayers()
 if(center){
  L.circle(center,{radius:+near.radius.value,color:'#1962ad',weight:2,fillOpacity:.08}).addTo(pins)
  L.circleMarker(center,{radius:6,color:'white',fillColor:'#1962ad',fillOpacity:1}).addTo(pins)
 }
 const clusters=[]
 for(const records of group(visible,r=>r.point[2]).values()){
  const xy=map.project(point(records[0].point))
  const hit=clusters.find(c=>c.xy.distanceTo(xy)<34)
  if(hit)hit.records.push(...records)
  else clusters.push({xy,records})
 }
 for(const {records:rr} of clusters){
  const r=rr[0],places=new Set(rr.map(x=>x.point[2]))
  const txt=places.size>1?places.size+' места · приближи':r.place+' · '+rr.length+' записа'
  const pin=L.marker(point(r.point),{title:txt,icon:L.divIcon({className:'pin',iconSize:[32,32],html:String(rr.length)})}).addTo(pins)
  pin.getElement().setAttribute('aria-label',txt)
  if(places.size>1&&map.getZoom()<map.getMaxZoom()){
   pin.getElement().classList.add('cluster')
   pin.on('click',()=>map.setView(point(r.point),map.getZoom()+1))
   continue
  }
  pin.bindPopup(()=>`<b>${places.size===1?esc(r.place):'Близки места'}</b><div class="scroll">${rr.map(x=>`<div>${jump(x.id,x.title)}<br>${x.key?fields[x.key]+' · '+money(x[x.key],x.currency):unknown}<br>${esc(x.company||'Няма данни за фирма')} · ${esc(x.status)}<br>${link(docs(x)[0],'Документ')}</div>`).join('')}</div>`,{maxWidth:276})
 }
}
function initMap(){
 const p=data.places
 map=L.map('canvas',{maxBounds:p.bounds,minZoom:13,maxZoom:18,zoomControl:false,scrollWheelZoom:false,attributionControl:false}).setView([42.718,23.254],14)
 L.control.zoom({zoomInTitle:'Приближи',zoomOutTitle:'Отдалечи'}).addTo(map)
 L.imageOverlay('data/lyulin.webp',p.bounds,{alt:'Карта на „Люлин“'}).addTo(map)
 caption=L.layerGroup().addTo(map)
 function names(){
  caption.clearLayers()
  function label(coord,t,style){
   if(map.getBounds().contains(point(coord)))L.marker(point(coord),{keyboard:false,interactive:false,icon:L.divIcon({className:'caption '+style,iconSize:[84,18],html:esc(t)})}).addTo(caption)
  }
  for(const z of p.zones)label(z,'Люлин '+z[3],'')
  if(map.getZoom()>=15)for(const [k,v] of Object.entries(p.streets))if(v.length>2)label(v[Math.floor(v.length/2)],k,'street')
  if(map.getZoom()>=17)for(const [k,v] of Object.entries(p.blocks))for(const b of v)label(b,k,'block')
 }
 map.on('moveend',names);names()
 pins=L.layerGroup().addTo(map)
 map.on('zoomend',renderMap)
 renderMap()
}
function resetPlace(){
 center=null;$('#near').reset();near.address.setCustomValidity('');$('#all').hidden=true
 map?.setView([42.718,23.254],14)
}
export function filter(values={}){
 $('#filters').reset()
 f.year.value=state.year
 for(const [key,val] of Object.entries(values))f[key].value=val
 resetPlace();update()
}
function update(){
 const q=clean(f.q.value),m=f.metric.value
 filtered=rows.filter(r=>{
  if(f.year.value&&r.year!=f.year.value)return false
  if(q&&!clean(r.search).includes(q))return false
  if(f.micro.value&&f.micro.value!==(r.micro||'unknown'))return false
  for(const k of ['category','company','type','month'])if(k==='company'&&f.company.value==='hidden'?!!r.company:f[k].value&&f[k].value!==r[k])return false
  if(m&&r[m]==null)return false
  if(f.min.value||f.max.value){
   const amount=val(r)
   if(amount==null||f.min.value&&amount<+f.min.value||f.max.value&&amount>+f.max.value)return false
  }
  return !center||r.point&&L.latLng(center).distanceTo(point(r.point))<=+near.radius.value
 })
 start=0
 const order=$('#sort').value
 filtered.sort((a,b)=>{
  if(order==='date')return (b.date||String(b.year)).localeCompare(a.date||String(a.year))
  if(['title','company'].includes(order))return (a[order]||'яЯ').localeCompare(b[order]||'яЯ','bg')
  const x=val(a),y=val(b)
  return x==null||y==null?(x==null)-(y==null):(x-y)*(order==='desc'?-1:1)
 })
 const s=subtotal(filtered)
 $('#sums').innerHTML=s
 const active=[...$('#filters').querySelectorAll('select,input')].filter(el=>el.value).map(el=>el.selectedOptions?.[0]?.textContent||el.value)
 $('#summary').textContent=filtered.length+' записа · '+active.join(' · ')+(center?' · '+near.address.value+' до '+near.radius.value+' м':'')
 $('#sumBox').open=filtered.length>0&&!!(f.type.value||q||f.category.value||f.company.value||f.micro.value||f.min.value||f.max.value||f.month.value||f.metric.value||center)
 $('#export').disabled=!filtered.length
 renderMap();table()
}
function table(){
 $('#table').innerHTML=filtered.length?`<table><thead><tr><th>Обект или дейност</th><th>Изпълнител / получател</th><th>Дата / година</th><th>Стойност, ${unit()}</th><th>Източник</th></tr></thead><tbody>
 ${filtered.slice(start,start+limit).map(r=>`<tr><td>${jump(r.id,r.title)}<small>${labels[r.type]}${r.micro?' · Люлин '+r.micro:''}</small></td>
 <td>${esc(r.company||unknown)}</td><td>${r.date?date(r.date):r.year+' г.'}</td><td><strong>${show(r)}</strong><small>${fields[selectedKey(r)]||'Без сума'} ${r.vat||''}${r.type==='shared'?' · за всички райони':''}</small></td><td>${link(docs(r)[0],'Документ')}</td></tr>`).join('')}</tbody></table>`:'<p>Няма съвпадения. Промени филтрите или провери друга година.</p>'
 $('#pages').innerHTML=filtered.length>limit?`<button class="outline" data-step="-1" ${start?'':'disabled'}>← Назад</button>${start+1} – ${Math.min(filtered.length,start+limit)} от ${filtered.length}<button class="outline" data-step="1" ${start+limit>=filtered.length?'disabled':''}>Още →</button>`:''
}
export function download(name,content,type='text/plain'){
 const el=document.createElement('a')
 el.href=URL.createObjectURL(new Blob(['\ufeff',content],{type:type+';charset=utf-8'}))
 el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)
}
function csv(){
 const cols={id:'Запис',year:'Година',title:'Дейност',category:'Категория',authority:'Организация',address:'Адрес',micro:'Микрорайон',place:'Ориентир',company:'Получател или изпълнител',eik:'ЕИК',order:'Поръчка',contract:'Договор',date:'Дата',currency:'Оригинална валута',vat:'ДДС',amendedCurrency:'Валута след анекс',...fields,quantity:'Количество',funding:'Финансиране',status:'Статус',start:'Начало',end:'Край',note:'Бележка',ref:'Препратка'}
 const lines=[[...Object.values(cols),'Източници','Вид','Ширина','Дължина','Линк']]
 for(const r of filtered)lines.push([...Object.keys(cols).map(k=>r[k]),docs(r).join(' '),labels[r.type],r.point?.[0],r.point?.[1],location.origin+location.pathname+'?id='+r.id])
 const quote=v=>'"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"'
 download('lyulin.csv',lines.map(row=>row.map(quote).join(';')).join('\r\n'),'text/csv')
}
const dlg=$('#detail')
export function detail(id){
 const r=ids[id]
 if(!r?.id)return
 const src=sources[r.source],pt=r.point
 const samePlace=[['b17','r-garden','c-538268','p-254-142739'],['b181','c-436483'],['p-254-142744','p-254-142796','p-263-77397','c-478421'],['b19','b21'],['b169','r-op25-1287','r-op26-1287']].find(a=>a.includes(r.id))?.filter(k=>k!==r.id).map(k=>ids[k])||[]
 const related=rows.filter(t=>r!==t&&(r.projectId&&t.projectId===r.projectId||r.order&&t.order===r.order))
 const pairs=entries=>entries.map(([k,v])=>`<div class="pair"><span>${esc(k)}</span><b>${esc(v??unknown)}</b></div>`).join('')
 const amounts=Object.entries(fields).filter(([k])=>r[k]!=null||['paid','agreed','plan','reported','estimate','amended'].includes(k))
 $('#sheet').innerHTML=`<div class="kicker">${r.year} · ${labels[r.type]}</div><h2 id="name">${esc(r.title)}</h2>
 <p>${esc(r.status)} · ${esc(r.category)}</p>
 ${pairs(amounts.map(([k,label])=>[label,r[k]==null?unknown:native(r[k],curFor(r,k))+(state.cur!==curFor(r,k)?' ≈ '+money(r[k],curFor(r,k)):'')]))}
 <p class="note">${esc(r.note||'Сумите са по документа. Категорията е редакционно обобщение.')}</p>
 ${pairs([['Организация',r.authority],['Изпълнител / получател',r.company],['ЕИК',r.eik],['ДДС',r.vat],[r.scope?'Дата на превода':'Дата на договора',r.date&&date(r.date)],['Поръчка',r.order],['Договор',r.contract],['Финансиране',r.funding],['Количество',r.quantity],['Начало',r.start],['Срок',r.end],['Анекс',r.amendedDate&&date(r.amendedDate)],['Гаранция',r.warranty],['Адрес',r.address],['Микрорайон',r.micro&&'Люлин '+r.micro],['Проект',r.projectId],['Оферти',r.offers]].filter(([k,v])=>v!=null||(!r.scope&&!['Проект','Оферти','Анекс'].includes(k))||['Изпълнител / получател','ЕИК','ДДС'].includes(k)))}
 ${pt?`<p>Ориентир · ${esc(r.place)} · ${link('https://www.openstreetmap.org/'+(pt[2][0]==='n'?'node':'way')+'/'+pt[2].slice(1),point(pt).join(', '))}</p>`:''}
 <h3>Откъде знаем?</h3><p>${esc(src.org)} · ${esc(src.title)}<br><b>${esc(r.ref)}</b><br>Дата на документа · ${date(src.date)} · Проверен на ${date(src.accessed)}</p>
 <div class="links">${docs(r).map(url=>link(url,url.includes('mrrb.bg')?'МРРБ · XLSX':url.includes('app.eop')?'Досие в ЦАИС':url.includes('lyulin.sofia')?(r.scope?'Адрес на институцията':'Отчет на района'):url.includes('dv.parliament')?'Държавен вестник':'Оригинален документ')).join('')}</div>
 ${samePlace.length?'<h3>Сходно място в други документи</h3><p>Общият ориентир не потвърждава общ договор или плащане по него.</p>'+samePlace.map(t=>jump(t.id,t.year+' · '+t.title+' · '+labels[t.type])).join('<br>'):''}
 ${related.length?'<h3>Същият номер на проект или поръчка</h3>'+related.map(t=>jump(t.id,t.year+' · '+t.title)).join('<br>'):''}
 <div class="links"><button id="copy">Копирай връзка</button><button class="outline" id="ask">Поискай информация</button></div>`
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
 $('#copy').onclick=async e=>{
  try{await navigator.clipboard.writeText(location.href);e.target.textContent='Копирано'}catch{window.prompt('Копирай връзката',location.href)}
 }
 $('#ask').onclick=()=>{
  dlg.close()
  $('#letter').open=true;$('#request').value=letter(r)
  $('#letter').scrollIntoView()
 }
}
export function letter(r){
 return `До ${r?(r.scope?r.authority:r.authority.split(' · ')[0]):'Район „Люлин“, Столична община'}

Заявление за достъп до обществена информация

Моля да предоставите в електронен вид наличните документи за ${r?r.title+' ('+r.year+' г., '+[r.order,r.contract,r.projectId,r.ref].filter(Boolean).join(', ')+')':'инвестициите на район „Люлин“ през 2025 г. по направленията на с. 31 от годишния отчет'}.

Моля за одобрения и уточнения бюджет по обекти, договорите с приложенията и измененията, количествено-стойностните сметки, приемателните протоколи, гаранционните срокове и справка за плащанията по договор, дата, сума, ДДС и получател. ${r?'':'Моля и за разбивка, която обяснява разликата между сбора на петте направления и общата сума на с. 31.'}

Моля личните данни и банковите сметки да бъдат заличени.

Име на заявителя и адрес за кореспонденция [попълнете преди изпращане]`
}
export function currency(old){
 for(const el of [f.min,f.max])if(el.value)el.value=fx(+el.value,old).toFixed(2)
 document.querySelectorAll('.unit').forEach(el=>el.textContent=unit())
 update()
}
export function register(){
 f.type.innerHTML=opts(Object.entries(labels))
 f.metric.innerHTML=opts(Object.entries(fields),'Водеща сума')
 f.month.innerHTML=opts(months.map((m,i)=>[String(i+1).padStart(2,'0'),m]))
 f.micro.innerHTML=opts(Array.from({length:10},(_,i)=>[i+1,'Люлин '+(i+1)]).concat([['unknown','Без район']]))
 for(const k of ['company','category'])f[k].innerHTML=opts([...new Set(rows.map(r=>r[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'bg')).map(n=>[n,n]))
 const p=data.places
 for(const [k,v] of Object.entries(p.blocks))v.forEach((b,i)=>positions.set('бл. '+k+(v.length>1?' · '+(i+1):''),b))
 for(const [k,v] of Object.entries(p.streets))positions.set(k,v[Math.floor(v.length/2)])
 $('#addresses').innerHTML=[...positions.keys()].map(k=>`<option value="${esc(k)}"></option>`).join('')
 f.company.add(new Option('Без показано име','hidden'),1)
 $('#near').onsubmit=e=>{
  e.preventDefault()
  const name=near.address.value.trim(), matches=[...positions].filter(([k])=>clean(k).includes(clean(name)))
  const pt=positions.get(name)||positions.get('бл. '+name)||matches.find(([k])=>clean(k)===clean(name))?.[1]||(matches.length===1&&matches[0][1])
  if(!pt){near.address.setCustomValidity('Избери точен блок или улица от списъка.');near.address.reportValidity();return}
  center=point(pt);$('#all').hidden=false;update()
  map?.fitBounds(L.latLng(center).toBounds(+near.radius.value*2))
 }
 near.address.oninput=()=>{near.address.setCustomValidity('');if(center){center=null;update()}}
 near.radius.onchange=()=>{if(center)$('#near').requestSubmit()}
 $('#all').onclick=()=>{resetPlace();update()}
 $('#clear').onclick=()=>filter({year:''})
 $('#filters').onsubmit=e=>e.preventDefault()
 $('#filters').oninput=update;$('#sort').onchange=update
 $('#export').onclick=csv
 $('#pages').onclick=e=>{
  if(!e.target.dataset.step)return
  start+=limit*Number(e.target.dataset.step);table()
  $('#table').scrollIntoView()
  $('#table button')?.focus({preventScroll:true})
 }
 dlg.onclose=()=>{const u=new URL(location.href);u.searchParams.delete('id');history.replaceState(null,'',u)}
 dlg.onclick=e=>{if(e.target===dlg&&e.clientX)dlg.close()}
 currency(state.cur)
 const observer=new IntersectionObserver(items=>{
  if(items.some(i=>i.isIntersecting)){observer.disconnect();initMap()}
 },{rootMargin:'500px'})
 observer.observe($('#canvas'))
}
