import {designDetails} from './designs.js'
import {trailNote} from './trace.js'
import {siteView} from './site-view.js'
import {badge,issueBox,ask} from './audit.js'
import {breakdown,paidStatus,bills,projectEvidence} from './projects.js'
import {$,curFor,esc,state,rows,labels,months,fields,unknown,unit,fx,money,sum,shareURL,date,sources,ids,data,link,group,subtotal,docs,jump} from './model.js'

const f=$('#filters').elements
const near=$('#near').elements
let filtered=[],start=0,center=null,map,pins,caption
const limit=24
const opts=(entries,first='Всички')=>`<option value="">${first}</option>`+entries.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')
const selectedKey=r=>f.metric.value||r.key
const val=r=>r[selectedKey(r)]==null?null:Math.round(fx(r[selectedKey(r)],curFor(r,selectedKey(r)))*100)/100
const show=r=>val(r)==null?unknown:money(val(r))
const clean=s=>s.toLowerCase().replace(/блок(?=\s*\d)/g,'бл').replace(/[\s.„“",№–-]/g,'')
const shownDate=x=>/^\d{4}-\d\d-\d\d$/.test(x)?date(x):x
const point=p=>p.slice(0,2)
const positions=new Map()
let iso,flat,is3D=false,focusRecord,drawNames
const mapStart=[42.7195,23.2506]
const overviewCenter=[42.718,23.254]
const display=coord=>iso?iso.transform(point(coord)):point(coord)
function fitRadius(){
 if(!map||!center)return
 if(iso)iso.fit(center,+near.radius.value)
 else map.fitBounds(L.latLng(center).toBounds(+near.radius.value*2))
}
function walkURL(id){
 const route='/share/lyulin/?lang=bg&'
 // Multi-district contracts are not priced as projects at this address.
 const row=ids[id]
 if(row?.type==='shared'){
  const ref=row.place?.match(/^бл\. (\d+[А-Я]?)$/)?.[1]
  return route+(ref?'place=block-'+encodeURIComponent(ref):'explore=1')
 }
 return route+(id?'project='+encodeURIComponent(id):'explore=1')
}
function popup(rr,single){
 // Lead with flagged documents and project records even at a busy address.
 const sorted=[...rr].sort((a,b)=>Number(b===focusRecord)-Number(a===focusRecord)||Number(!!b.flags)-Number(!!a.flags)||Number(!!a.month)-Number(!!b.month))
 const head=single?esc(rr[0].place):'Близки места'
 const panel=document.createElement('div')
 const paid=single&&rr.every(x=>x.month&&x.paid!=null)
 const dates=paid?[...new Set(rr.map(x=>x.year))].sort().join('–'):''
 const total=paid?`<small class="pin-total">Платено · ${dates==='2026'?'I–IX 2026':dates} г. <b>${money(sum(rr,'paid'))}</b></small>`:''
 panel.innerHTML=`<b>${head}</b>${total}<div class="scroll" tabindex="0" role="region" aria-label="Записи за мястото"></div>`
 const list=panel.lastChild
 function more(i){
  list.querySelector('.morePins')?.remove()
  list.insertAdjacentHTML('beforeend',sorted.slice(i,i+12).map(x=>`<div>${badge(x)}${jump(x.id,x.month&&projectEvidence(x).group?.site?.[x.id]||x.title)}
   ${x.design?'<small><b>Проектен контур · строителният етап не е потвърден</b></small>':''}
   <small>${x.date?date(x.date):x.year+' г.'} · ${fields[selectedKey(x)]||'Без сума'}${val(x)==null?'':' · '+show(x)} ${esc(x.vat)}</small>
   ${x.month?'':paidStatus(x)}
   ${x.company?'<small>'+esc(x.company)+'</small>':''}
   ${link(docs(x)[0],'Документ')} · <a href="${walkURL(x.id)}">Виж в 4D →</a></div>`).join(''))
  if(i+12<sorted.length){
   const b=document.createElement('button')
   b.className='morePins';b.textContent='Още записи ↓';b.onclick=()=>more(i+12);list.append(b)
  }
 }
 more(0)
 return panel
}
function renderMap(){
 const visible=filtered.filter(r=>r.point)
 $('#mapinfo').textContent=`С ориентир · ${visible.length} от ${filtered.length} записа${center?' до '+near.radius.value+' м по права линия':''}`
 if(!map||$('#map').hidden)return
 pins.clearLayers()
 if(center){
  const ring={color:'#1264b9',weight:2,fillOpacity:.08,interactive:false}
  const area=iso?iso.circle(center,+near.radius.value,ring):L.circle(center,{...ring,radius:+near.radius.value})
  area.addTo(pins)
  L.circleMarker(display(center),{radius:6,color:'white',fillColor:'#1962ad',fillOpacity:1,interactive:false}).addTo(pins)
 }
 for(const r of visible){
  if(!r.design)continue
  L.polygon(r.design.ring.map(display),{
   color:'#ba183a',weight:2.5,dashArray:'6 4',fillOpacity:.17,className:'design-outline'
  }).addTo(pins).bindPopup(()=>popup([r],true),{maxWidth:Math.min(290,map.getSize().x-65)})
 }
 const clusters=[]
 let focusPin
 for(const records of group(visible,r=>r.point[2]).values()){
  const xy=map.project(display(records[0].point))
  const hit=clusters.find(c=>c.xy.distanceTo(xy)<37)
  if(hit)hit.records.push(...records)
  else clusters.push({xy,records})
 }
 for(const {records:rr} of clusters){
  const r=rr[0],places=new Set(rr.map(x=>x.point[2]))
  const cluster=places.size>1&&map.getZoom()<map.getMaxZoom()
  const red=rr.some(t=>t.flags)
  const txt=(cluster?rr.length+' записа · '+places.size+' места · приближи':r.place+' · '+rr.length+(rr.length===1?' запис':' записа'))+(red?' · има несъответствие':'')
  const className='pin'+(cluster?' cluster':'')+(red?' flagged':'')
  const pin=L.marker(display(r.point),{title:txt,zIndexOffset:1000,icon:L.divIcon({className,iconSize:[32,32],html:String(rr.length)})}).addTo(pins)
  pin.getElement().setAttribute('aria-label',txt)
  if(cluster)pin.on('click',()=>map.setView(display(r.point),map.getZoom()+1))
  else pin.bindPopup(()=>popup(rr,places.size===1),{maxWidth:Math.min(290,map.getSize().x-65),minWidth:Math.min(232,map.getSize().x-65),autoPanPadding:[10,14]})
  if(!cluster&&matchMedia('(hover: hover)').matches){
   const lead=rr.find(x=>x.flags)||rr.find(x=>!x.month&&x.bills)||r
   pin.bindTooltip(()=>`<small>${esc(lead.place)}</small>${esc(lead.title)}${lead.month?'<small>'+date(lead.date)+' · '+show(lead)+'</small>':paidStatus(lead)}${rr.length>1?'<small>И още '+(rr.length-1)+' на това място</small>':''}`,
    {direction:'auto',className:'pinPreview',offset:[16,0],opacity:1})
   pin.getElement().removeAttribute('title')
  }
  if(focusRecord&&rr.includes(focusRecord))focusPin=pin
 }
 drawNames?.()
 return focusPin
}
function showFocus(){
 if(!focusRecord||!map||$('#map').hidden)return
 map.setView(display(focusRecord.point),18,{animate:false})
 renderMap()?.openPopup()
}
async function initMap(){
 const p=data.places
 // A pending Leaflet zoom would redraw the pins after a 3D switch or a
 // deep link and close the newly focused dossier. Apply each zoom atomically.
 map=L.map('canvas',{zoomAnimation:false,fadeAnimation:false,maxBounds:p.bounds,minZoom:13,maxZoom:18,zoomControl:false,scrollWheelZoom:false,attributionControl:false}).setView(mapStart,16)
 L.control.zoom({zoomInTitle:'Приближи',zoomOutTitle:'Отдалечи'}).addTo(map)
 flat=L.imageOverlay('/dev/public-money/data/lyulin.webp',p.bounds,{alt:'Карта на „Люлин“'})
 caption=L.layerGroup().addTo(map)
 pins=L.layerGroup().addTo(map)
 function names(){
  caption.clearLayers()
  const bounds=map.getBounds(),z=map.getZoom(),occupied=[]
  pins.eachLayer(layer=>{
   if(layer instanceof L.Marker)occupied.push(map.latLngToLayerPoint(layer.getLatLng()))
  })
  function label(coord,t,style){
   const pos=display(coord)
   if(!bounds.contains(pos))return
   const xy=map.latLngToLayerPoint(pos)
   if(occupied.some(v=>Math.abs(v.y-xy.y)<25&&Math.abs(v.x-xy.x)<(style==='block'?34:80)))return
   occupied.push(xy)
   L.marker(pos,{keyboard:false,interactive:false,zIndexOffset:-1000,icon:L.divIcon({className:'caption '+style,iconSize:[84,18],html:esc(t)})}).addTo(caption)
  }
  for(const z of p.zones)label(z,'Люлин '+z[3],'')
  if(z>=15)for(const [k,v] of Object.entries(p.streets))if(v.length>2)label(v[Math.floor(v.length/2)],k,'street')
  if(z>=17)for(const [k,v] of Object.entries(p.blocks))for(const b of v)label(b,k,'block')
 }
 drawNames=names
 map.on('moveend',names).on('zoomend',renderMap)
 let attempted=false
 function switchMode(on){
  attempted=true
  is3D=on
  $('#iso').setAttribute('aria-pressed',String(on))
  $('#flat').setAttribute('aria-pressed',String(!on))
  $('#canvas').classList.toggle('isometric',on)
  if(on){
   flat.remove()
   $('#mapBusy').textContent='Рисуваме града…'
   iso.enable().then(()=>{if(is3D)$('#mapBusy').textContent=''})
  }else{
   iso?.disable();flat.addTo(map)
   $('#mapBusy').textContent=''
  }
  renderMap();fitRadius();showFocus()
 }
 function fallback(){
  switchMode(false)
  $('#mapBusy').textContent='3D изгледът не се зареди. Показваме плоската карта.'
 }
 $('#flat').onclick=()=>switchMode(false)
 $('#iso').disabled=true
 $('#mapBusy').textContent='Зареждаме града…'
 try{
  const {createIsometric}=await import('./isometric.js')
  iso=createIsometric(map,p)
  map.on('isoerror',fallback)
  $('#iso').disabled=false
  $('#iso').onclick=()=>switchMode(true)
  if(!attempted)switchMode(true)
 }catch{fallback()}
}

function resetPlace(){
 focusRecord=null;center=null;$('#near').reset();near.address.setCustomValidity('');$('#all').hidden=true
 map?.setView(display(mapStart),16,{animate:false})
}
function advanced(open){
 $('#extra').hidden=!open
 $('#more').setAttribute('aria-expanded',open)
 $('#more').textContent=open?'− По-малко филтри':'+ Още филтри'
}
export function filter(values={}){
 $('#filters').reset()
 f.year.value=state.year
 for(const el of $('#filters').querySelectorAll('[name]'))if(Object.hasOwn(values,el.name))el.value=values[el.name]
 advanced([...$('#extra').querySelectorAll('[name]')].some(el=>el.value))
 resetPlace()
 if(values.focus&&ids[values.focus]?.point){
  focusRecord=ids[values.focus]
  f.layer.value=focusRecord.month?'paid':'projects'
 }else if(values.around&&positions.has(values.around)){
  near.address.value=values.around;center=point(positions.get(values.around))
  if(['250','500','1000'].includes(values.radius))near.radius.value=values.radius
  $('#all').hidden=false
 }
 update()
}
function syncFilters(){
 const route=location.hash.slice(1).split('?')[0]
 if(!['map','records'].includes(route))return
 const params=new URLSearchParams()
 for(const [k,v] of new FormData($('#filters')))if(v)params.set(k,v)
 if(focusRecord)params.set('focus',focusRecord.id)
 if(center){params.set('around',near.address.value);params.set('radius',near.radius.value)}
 const url=new URL(location.href)
 $('#alternate').href=(route==='map'?'#records':'#map')+(params.size?'?'+params:'?year=')
 if(params.size||url.hash.includes('?')){
  url.hash=route+(params.size?'?'+params:'')
  if(url.href!==location.href)history.replaceState(null,'',url)
 }
}
export function showRegister(view,query){
 if(query)filter({year:'',...Object.fromEntries(new URLSearchParams(query))})
 else filter({year:'',layer:view==='map'?'projects':''})
 const onMap=view==='map'
 $('#map').hidden=!onMap;$('#records').hidden=onMap
 $('#mapOptions').hidden=!onMap;$('#intro').hidden=onMap
 $('#filters').hidden=onMap&&$('#mapFilters').getAttribute('aria-expanded')!=='true'
 updateFilterLabel()
 $('#alternate').href=onMap?'#records':'#map'
 $('#alternate').textContent=onMap?'В списък →':'На карта →'
 $('#viewTitle').textContent=onMap?'Около моя блок':'Регистър на разходите'
 $('#intro').textContent=onMap?'Избери блок или улица и радиус. Числата върху картата отварят записи и документи.':'Търси по адрес, дейност, получател, ЕИК, договор или номер на фактура. Избери ред, за да провериш сумите и документите.'
 if(onMap&&map){map.invalidateSize();fitRadius();renderMap();showFocus()}
 syncFilters()
}
function updateFilterLabel(){
 const params=new FormData($('#filters'))
 params.delete('layer')
 for(const b of document.querySelectorAll('[data-layer]'))b.setAttribute('aria-pressed',String(b.dataset.layer===f.layer.value))
 const count=[...params.values()].filter(Boolean).length
 const more=$('#mapFilters').getAttribute('aria-expanded')==='true'
 $('#mapFilters').textContent=(more?'− Скрий филтрите':'+ Филтри')+(count?' ('+count+')':'')
 $('#clearMap').hidden=!count
}
function update(){
 $('#open4d').href=walkURL(focusRecord?.id)
 updateFilterLabel()
 const code=clean(f.q.value)
 const contract=/^рлн\d{2}дг55\d+$/.test(code)
 const terms=f.q.value.trim().replace(/блок\s*(?=\d)/gi,'бл.').split(/\s+/).map(clean).filter(Boolean),q=terms.length,m=f.metric.value
 filtered=rows.filter(r=>{
  if(f.flag.value&&!r.flags)return false
  if(f.layer.value==='projects'&&r.month||f.layer.value==='paid'&&(!r.month||r.paid==null))return false
  if(r.type==='shared'&&f.type.value!=='shared')return false
  if(f.year.value&&r.year!=f.year.value)return false
  if(contract&&clean(r.dossier?.local||r.contract||'')!==code)return false
  if(q&&!terms.every(t=>r.normalized.includes(t)))return false
  if(f.micro.value&&f.micro.value!==(r.micro||'unknown'))return false
  for(const k of ['category','company','type','month'])if(k==='company'&&f.company.value==='hidden'?!!r.company&&!r.partialName:f[k].value&&f[k].value!==r[k])return false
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
 const s=subtotal(filtered,m)
 $('#sums').innerHTML=s
 const active=[...$('#filters').querySelectorAll('select,input')].filter(el=>el.value).map(el=>el.selectedOptions?.[0]?.textContent||el.value)
 $('#summary').textContent=filtered.length+(filtered.length===1?' запис':' записа')+(active.length?' · '+active.join(' · '):'')+(center?' · '+near.address.value+' до '+near.radius.value+' м':'')
 $('#sumBox').hidden=!s.includes('class="pair"')
 $('#sumBox').open=$('#sums').querySelectorAll('.pair').length===1&&!!(f.type.value||q||f.category.value||f.company.value||f.micro.value||f.min.value||f.max.value||f.month.value||f.metric.value||center)
 $('#export').disabled=!filtered.length
 renderMap();table();syncFilters()
}
function table(){
 $('#table').innerHTML=filtered.length?`<table><thead><tr><th>Обект или дейност</th><th>Изпълнител / получател</th><th>Дата / година</th><th>Стойност, ${unit()}</th><th>Източник</th></tr></thead><tbody>
 ${filtered.slice(start,start+limit).map(r=>`<tr><td>${badge(r)}${jump(r.id,r.title)}<small>${labels[r.type]}${r.micro?' · Люлин '+r.micro:''}</small></td>
 <td>${esc(r.company||unknown)}</td><td>${r.date?date(r.date):r.year+' г.'}</td><td><span class='stageTag ${selectedKey(r)}'>${fields[selectedKey(r)]||'Без сума'}</span><strong>${show(r)}</strong><small>${r.vat||''}${r.type==='shared'?' · за всички райони':''}</small>${r.month?'':paidStatus(r)}</td><td>${link(docs(r)[0],'Документ')}</td></tr>`).join('')}</tbody></table>`:'<p>Няма съвпадения. Промени филтрите или провери друга година.</p>'
 $('#pages').innerHTML=filtered.length>limit?`<button class="outline" data-step="-1" ${start?'':'disabled'}>← Назад</button>${start+1} – ${Math.min(filtered.length,start+limit)} от ${filtered.length}<button class="outline" data-step="1" ${start+limit>=filtered.length?'disabled':''}>Още →</button>`:''
}
export function download(name,content,type='text/plain'){
 const el=document.createElement('a')
 el.href=URL.createObjectURL(new Blob([type==='application/json'?'':'\ufeff',content],{type:type+';charset=utf-8'}))
 el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)
}
export function csv(){
 const cols={id:'Запис',year:'Година',title:'Дейност',projectId:'Проект',category:'Категория',authority:'Организация',address:'Адрес',micro:'Микрорайон',place:'Ориентир',company:'Получател или изпълнител',eik:'ЕИК',order:'Поръчка',contract:'Договор',invoice:'Фактура №',invoiceDate:'Дата на фактурата',stemSchool:'Друг STEM превод · училище №',metroParcel:'Поземлен имот',metroArea:'Площ на целия имот в м²',metroInternal:'Вътрешен превод',votes:'Гласове',schoolEik:'ЕИК на училището',date:'Дата',currency:'Валута',vat:'ДДС',...fields,quantity:'Количество',funding:'Финансиране',status:'Статус',start:'Начало',end:'Край',note:'Бележка',ref:'Препратка'}
 const lines=[[...Object.values(cols),'Източници','Вид','Ширина','Дължина','Линк','Номер в района','Досие','Бележка към досието','Свързани преводи','Само за сравнение','Различен номер на превода','Несъответствия']]
 for(const r of filtered){
  const values=Object.keys(cols).map(k=>k==='currency'?'EUR':Object.hasOwn(fields,k)&&r[k]!=null?fx(r[k],curFor(r,k)).toFixed(2):r[k])
  const d=r.dossier||r.match
  lines.push([...values,[...docs(r),...(r.permit?[sources[r.permit].url,sources[r.permit].secondary]:[])].join(' '),labels[r.type],r.point?.[0],r.point?.[1],location.origin+'/share/public-money/?id='+r.id,d?.local,d?.ref,d?.note,d?.payments.join(' '),d?.comparison?.join(' '),d?.conflicts?.join(' '),r.flags?.map(v=>v.title).join(' / ')])
 }
 const quote=v=>'"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"'
 download('lyulin.csv',lines.map(row=>row.map(quote).join(';')).join('\r\n'),'text/csv')
}
export function evidence(r){
 const item=r.dossier||r.signed||r.differentNumber
 if(!item)return ''
 const contract=ids[item.id],pp=item.payments.map(id=>ids[id])
 return `<div class="evidence"><h3>${r.differentNumber?'Различни номера':r.signed?'Съвпадащ договор':'Подписан договор'} · ${esc(item.local)}</h3>
 ${r!==contract?jump(contract.id,contract.title):''}
 <p>${esc(item.note)}</p>
 ${r!==contract&&pp.length?`<b>${pp.length} проверени превода · ${money(sum(pp,'paid'))}</b>${pp.map(x=>`<div>${jump(x.id,date(x.date)+' · '+money(x.paid,x.currency))}</div>`).join('')}`:''}
 ${item.conflicts.map(id=>`<div>${jump(id,'Сравни с превод № '+ids[id].contract+' · '+money(ids[id].paid,ids[id].currency))}</div>`).join('')}
 <small>${link(sources[item.source].url,'ЦАИС ЕОП')} · ${esc(item.ref)}</small></div>`
}
const dlg=$('#detail')
export function detail(id){
 const r=ids[id]
 if(!r?.id)return
 const src=sources[r.source],pt=r.point,permit=sources[r.permit]
 const related=rows.filter(t=>r!==t&&(r.order&&t.order===r.order))
 if(/^d-306(?:-|$)/.test(id))related.push(...data.decisions.rows.filter(t=>/^d-306(?:-|$)/.test(t.id)&&r!==t))
 const pairs=entries=>entries.map(([k,v])=>`<div class="pair"><span>${esc(k)}</span><b>${esc(v??unknown)}</b></div>`).join('')
 const selectedPrice=r.contract&&r.agreed!=null&&r.type!=='shared'
 const amounts=Object.entries(fields).filter(([k])=>r[k]!=null&&!(selectedPrice&&k===(r.amended!=null?'amended':'agreed')))
 const summary=r.month||selectedPrice
 const caption=r.month?labels[r.type]:r.year+' · '+labels[r.type]
 const values=amounts.length?pairs(amounts.map(([k,label])=>[k==='agreed'&&r.amended!=null?'Първоначална цена':label,money(r[k],curFor(r,k))])):summary||r.dossier?'':'<b>Няма отделна сума в документа.</b>'
 $('#sheet').innerHTML=`<div class="kicker">${esc(caption)}</div><h2 id="name">${esc(r.title)}</h2>
 ${summary?'':'<p class="work-kind">'+esc(r.status)+' · '+esc(r.category)+'</p>'}
 ${summary?'':values}
 ${breakdown(r)}
 ${trailNote(r,lead=>jump(lead.id,lead.title))}
 ${(r.flags||[]).map(issue=>issueBox(issue,true)).join('')}
 ${r.type==='shared'?'<p class="note">Общ обхват на няколко района. Отделната сума за „Люлин“ е неизвестна.</p>':''}
 ${summary&&!r.month?values:''}
 ${r.note?`<p class="note">${esc(r.note)}</p>`:''}
 ${r.grantContracts?.length?`<details><summary>Договори в OPData · ${r.grantContracts.length}</summary><small>Идентификатори и дати от вторичната справка.</small>${pairs(r.grantContracts.map(c=>[c.code,date(c.date)]))}</details>`:''}
 ${ask(r)}
 ${bills(r)}
 ${evidence(r)}
 ${r.id==='c-478421'?`<p>${link(sources['d-src-49'].url+'#page=6','Предходен бюджет за укрепване на ДГ 64 · 2024 г., с. 6')}</p>`:''}
 ${pairs([['Организация',r.authority],['Изпълнител / получател',r.company],['ЕИК',r.eik],['ЕИК на училището',r.schoolEik],['Гласове',r.votes],['Фактура №',r.invoice],['Дата на фактурата',r.invoiceDate&&date(r.invoiceDate)],['Поземлен имот',r.metroParcel],['Площ на имота',r.metroArea&&r.metroArea+' м²'],['ДДС',r.vat],[r.month?'Дата на превода':['decision','civic'].includes(r.type)?'Дата на документа':'Дата на договора',r.date&&date(r.date)],['Приключване',shownDate(r.completedOn)],['Поръчка',r.order],['Договор',r.contract],['Финансиране',r.funding],['Количество',r.quantity],[r.contract?'Начало на договора':'Начало',shownDate(r.start)],[r.contract?'Планиран край':'Край на периода',shownDate(r.plannedEnd||r.end)],['Анекс',r.amendedDate&&date(r.amendedDate)],['Гаранция',r.warranty],['Адрес',r.address],['Микрорайон',r.micro&&'Люлин '+r.micro],['Проект',r.projectId],['Оферти',r.offers]].filter(([k,v])=>v!=null||k==='Изпълнител / получател'&&!!r.paid))}
 ${pt?`<p><a href="#map?focus=${r.id}" data-place>Виж на картата →</a> · <a href="${walkURL(r.id)}">Виж в 4D →</a><br>Ориентир · ${esc(r.place)} · ${r.design?link(r.design.links[0][1],'Проект · '+point(pt).join(', ')):r.institution?link(sources[r.institution].locationUrl,'Имот на наредителя · '+point(pt).join(', ')):pt[2].startsWith('parcel-')?link(permit.secondary,point(pt).join(', ')):link('https://www.openstreetmap.org/'+(pt[2][0]==='n'?'node':'way')+'/'+pt[2].slice(1),point(pt).join(', '))}</p>`:''}
 ${permit?`<div class="note"><b>${link(permit.url,permit.title)}</b><p>${esc(permit.ref)} ${link(permit.secondary,'BGPermit · вторичен източник')}</p>Свързано по обект.</div>`:''}
 <h3>Откъде знаем?</h3><p>${esc(src.org)} · ${esc(src.title)}<br><b>${esc(r.ref)}</b><br>Дата на документа · ${date(src.date)} · Проверен на ${date(src.accessed)}</p>
 <div class="links">${docs(r).map(url=>link(url,url.includes('mrrb.bg')?'МРРБ · XLSX':url.includes('app.eop')?'Досие в ЦАИС':url.includes('data.egov.bg')?'СЕБРА · изходен файл':url.includes('sigma.midt')?'СИГМА':url.includes('reshava.sofia')?'Решава София':url.includes('lyulin.sofia')?(r.type==='school'||r.type==='schoolDeal'?'Адрес на институцията':'Документ на района'):url.includes('opdata')?'OPData · вторичен източник':url.includes('dv.parliament')?'Държавен вестник':'Оригинален документ')).join('')}</div>
 ${related.length?'<h3>Свързани записи по поръчка или решение</h3>'+related.map(t=>jump(t.id,t.year+' · '+t.title+(t.month?' · '+date(t.date):'')+(t.key?' · '+money(t[t.key],curFor(t,t.key)):''))).join('<br>'):''}
 <div class="links"><button id="copy">Копирай връзка</button></div>`
 if(pt)$('#name').after(siteView(pt,r.place))
 if(r.design)$('#name').after(designDetails(r.design))
 if(!dlg.open)dlg.showModal()
 else dlg.querySelector('form button').focus({preventScroll:true})
 dlg.scrollTop=0
 $('#copy').onclick=async e=>{
  try{await navigator.clipboard.writeText(shareURL());e.target.textContent='Копирано'}catch{window.prompt('Копирай връзката',shareURL())}
 }
}
export function register(){
 for(const r of rows)r.normalized=clean(r.search)
 $('#more').onclick=()=>advanced($('#extra').hidden)
 f.type.innerHTML=opts(Object.entries(labels))
 f.metric.innerHTML=opts(Object.entries(fields),'Всички етапи')
 for(const b of document.querySelectorAll('[data-layer]'))b.onclick=()=>{
  focusRecord=null
  f.layer.value=b.dataset.layer
  if(f.layer.value){
   const transfers=['district','school','city','other','social']
   if(f.layer.value==='projects'?[...transfers,'income'].includes(f.type.value):!transfers.includes(f.type.value))f.type.value=''
   if(f.layer.value==='projects'?['received','paid'].includes(f.metric.value):f.metric.value!=='paid')f.metric.value=''
  }
  update()
 }
 f.month.innerHTML=opts(months.map((m,i)=>[String(i+1).padStart(2,'0'),m]))
 f.micro.innerHTML=opts(Array.from({length:10},(_,i)=>[i+1,'Люлин '+(i+1)]).concat([['unknown','Неуточнен микрорайон']]))
 for(const k of ['company','category'])f[k].innerHTML=opts([...new Set(rows.map(r=>r[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'bg')).map(n=>[n,n]))
 const p=data.places
 for(const [k,v] of Object.entries(p.blocks))v.forEach((b,i)=>positions.set('бл. '+k+(v.length>1?' · '+(i+1):''),b))
 for(const [k,v] of Object.entries(p.streets))positions.set(k,v[Math.floor(v.length/2)])
 for(const [,pt] of Object.entries(p.sites))if(pt[3])positions.set(pt[3],pt)
 for(const permit of data.permits.sources)if(permit.landmark)positions.set(permit.landmark[3],permit.landmark)
 $('#addresses').innerHTML=[...positions.keys()].map(k=>`<option value="${esc(k)}"></option>`).join('')
 f.company.add(new Option('Липсващо или непълно име','hidden'),1)
 $('#near').onsubmit=e=>{
  e.preventDefault()
  const name=near.address.value.trim(), matches=[...positions].filter(([k])=>clean(k).includes(clean(name)))
  const pt=positions.get(name)||positions.get('бл. '+name)||matches.find(([k])=>clean(k)===clean(name))?.[1]||(matches.length===1&&matches[0][1])
  if(!pt){near.address.setCustomValidity('Избери блок, улица или обект от списъка.');near.address.reportValidity();return}
  near.address.value=[...positions].find(([,v])=>v===pt)[0]
  focusRecord=null;center=point(pt);$('#all').hidden=false;update()
  fitRadius()
 }
 near.address.oninput=()=>{near.address.setCustomValidity('');if(center){center=null;$('#all').hidden=true;update()}}
 near.radius.onchange=()=>{if(center)$('#near').requestSubmit()}
 $('#all').onclick=()=>{resetPlace();update();map?.setView(display(overviewCenter),14)}
 $('#districtMap').onclick=()=>{
  resetPlace();update()
  const corners=data.places.bounds
  const [[a,b],[d,e]]=corners
  map?.fitBounds([[a,b],[a,e],[d,b],[d,e]].map(display))
 }
 $('#clearMap').onclick=$('#clear').onclick=()=>filter({year:''})
 $('#mapFilters').onclick=()=>{
  $('#filters').hidden=!$('#filters').hidden
  $('#mapFilters').setAttribute('aria-expanded',!$('#filters').hidden)
  updateFilterLabel()
 }
 $('#filters').onsubmit=e=>e.preventDefault()
 $('#filters').oninput=e=>{
  focusRecord=null
  if(['metric','type'].includes(e.target.name))f.layer.value=''
  update()
 };$('#sort').onchange=update
 $('#export').onclick=csv
 $('#pages').onclick=e=>{
  if(!e.target.dataset.step)return
  start+=limit*Number(e.target.dataset.step);table()
  $('#table').scrollIntoView()
  $('#table button')?.focus({preventScroll:true})
 }
 dlg.onclose=()=>{const u=new URL(location.href);u.searchParams.delete('id');history.replaceState(null,'',u)}
 dlg.onclick=e=>{
  if(e.target.closest('[data-place]')){
   e.preventDefault()
   const hash=e.target.closest('[data-place]').hash
   dlg.close()
   if(location.hash===hash)showFocus()
   else location.hash=hash
  }else if(e.target===dlg&&e.clientX)dlg.close()
 }
 filter({year:''})
 const observer=new IntersectionObserver(items=>{
  if(items.some(i=>i.isIntersecting)){observer.disconnect();initMap()}
 },{rootMargin:'500px'})
 observer.observe($('#canvas'))
}
