import {rows,data,group,sum,money,esc,date,num,link} from './model.js'
import {extra} from './pulse.js'
import {normal,heatName} from './flows.js'

export async function loadLayers(view){
 if(view==='people')return Promise.all([extra('residents'),extra('mobility')])
 if(!window.L)await import('./vendor/leaflet.js')
 return Promise.all([extra('mobility'),extra('heating'),extra('services').catch(()=>null)])
}
const credit=m=>link('https://www.openstreetmap.org/copyright',m.license)+' · '+date(m.date)
export function population([p,m]){
 const last=p.series.at(-1),max=Math.max(...p.series.map(r=>r.value))
 return `<div class="p-highlight"><div class="p-stat"><div>Население · 31.12.${last.year}</div><strong>${num(last.value,0)}</strong> жители</div>
 <div class="p-months p-res">${p.series.map(r=>`<a href="${esc(r.url)}" target="_blank" rel="noopener" title="${r.year} · ${num(r.value,0)} жители"><span><i style="height:${100*r.value/max}%"></i></span>${r.year}</a>`).join('')}</div></div>
 <div class="p-facts">${p.facts.map(f=>`<a href="${esc(f.url)}" target="_blank" rel="noopener"><b>${esc(f.value)} ↗</b>${esc(f.name)}<small>${esc(f.info)}</small></a>`).join('')}</div>
 <details><summary>${esc(p.title)} · НСИ</summary>${p.series.map(r=>`<div class="p-source">${link(r.url,r.year+' г. · '+num(r.value,0)+' жители')}</div>`).join('')}</details>
 <div class="p-sub">${esc(p.note)}</div>
 <details><summary>Какви данни има за общностите?</summary><div class="p-sub">${link('https://www.nsi.bg/infostat/2025','Преброяване 2021 · НСИ')} публикува доброволно заявената етническа принадлежност по общини. За София тази разбивка е обща за Столична община. Тя не позволява да се обозначат квартали или адреси.</div></details><h3>В границите на играта</h3>
 <div class="p-sub">Обекти, отбелязани в картата към ${date(m.date)} г. Теренът обхваща част от района. Картата се допълва от доброволци.</div>
 ${m.stats.map(r=>`<div class="p-pair">${esc(r.name)}<b>${num(r.value,0)}</b></div>`).join('')}
 <div class="p-links">${credit(m)} <button data-p-view="maps">Към картите →</button></div>`
}
export function fundsLayer(){
 const list=rows.filter(r=>r.month&&r.point&&r.paid!=null)
 const points=Array.from(group(list,r=>r.point[2]),([id,rr])=>{
  const [lat,lon]=rr[0].point,amount=sum(rr,'paid')
  return {lat,lon,name:rr[0].place,amount,id,info:money(amount)+' · '+rr.length+' бр. · '+rr[0].authority+
   (new Set(rr.map(x=>x.authority)).size>1?' и други наредители':'')}
 }).sort((a,b)=>b.amount-a.amount)
 return {id:'funds',name:'Плащания',points,hint:`${num(list.length,0)} превода с ориентир · 01.2025 – 09.2026 г. По-голям кръг означава по-голяма сума. Адресът може да е на наредителя.`}
}
export function neighborhoods(){
 const assigned=rows.filter(r=>r.month&&r.paid!=null&&r.micro)
 const list=group(assigned,r=>r.micro)
 const points=data.places.zones.map(([lat,lon,,key])=>{
  const rr=list.get(key)||[]
  return {lat,lon,name:'Люлин '+key,amount:sum(rr,'paid'),info:money(sum(rr,'paid'))+' · '+rr.length+' превода'}
 }).sort((a,b)=>b.amount-a.amount)
 return {id:'areas',name:'Микрорайони',points,hint:`${num(assigned.length,0)} превода с известен микрорайон · 01.2025 – 09.2026 г. Част от сумите са по адрес на институция. Кръговете са в центровете на микрорайоните.`}
}
const colors={areas:'#006452',funds:'#ae480a',heat:'#ca3131',metro:'#3159ba',crossings:'#9b5b00',playgrounds:'#227753',intersections:'#682b8f',stops:'#055a85'}
export function pointQuery(id,p){
 if(!p.url||!['metro','playgrounds','stops','crossings','intersections'].includes(id))return ''
 const key=id==='stops'&&p.ref?'stop':'point'
 return new URLSearchParams({[key]:key==='stop'?p.ref:id+'-'+p.url.split('/').at(-1)}).toString()
}
export function showLayers(host,[mobility,heat,services],s,travel,action){
 const layers=[fundsLayer(),neighborhoods(),heat,...mobility.layers.map(layer=>{
  if(layer.id!=='stops'||services?.map!==mobility.date)return layer
  return {...layer,points:layer.points.map(p=>{
   const codes=services.signs[p.ref]
   return codes?{...p,info:p.info+' · '+codes.join('  '),service:true}:p
  })}
 })]
 const layer=layers.find(l=>l.id===s.layer)||layers[0],{id,points}=layer
 const funds=id==='funds'||id==='areas'
 const [[south,west],[north,east]]=mobility.bounds
 const inside=p=>p.lat>=south&&p.lat<=north&&p.lon>=west&&p.lon<=east
 host.innerHTML=`<div class="p-layers">${layers.map(l=>`<button data-layer-id="${l.id}" aria-pressed="${l===layer}">${esc(l.name)} <b>${l.points.length}</b></button>`).join('')}</div>
 <div class="p-sub"><i class="p-dot" style="background:${colors[id]}"></i> ${esc(layer.hint)}</div>
 ${id==='heat'?`<div class="p-links">${link(heat.plan,'Топлопреносна мрежа · ОУП 2009')} ${link(heat.service,'Спирания днес')}<button data-heating>Преводи към „Топлофикация София“ →</button></div>`:''}
 <div class="p-city" role="region" aria-label="Карта · ${esc(layer.name)}"></div>
 <div class="p-attribution">${credit(mobility)}</div>
 <div class="p-chosen" aria-live="polite"></div>
 <input data-locate type="search" aria-label="Търси в слоя" placeholder="Търси в слоя по име или описание…">
 <div class="p-results"></div>
 <div class="p-links">${id==='heat'?link(heat.method,'Методика')+' '+link(heat.overview,'Данни по райони'):funds?link('/share/public-money/#map?layer=projects','Всички проекти на карта'):link(mobility.source,'Данни за София · PBF')}</div>`
 const find=q=>host.querySelector(q)
 for(const b of host.querySelectorAll('[data-layer-id]'))b.onclick=()=>action({layer:b.dataset.layerId})
 if(id==='heat')find('[data-heating]').onclick=()=>action({key:'heat',name:heatName})
 const canvas=find('.p-city')
 const map=L.map(canvas,{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,
  attributionControl:false,zoomControl:false,scrollWheelZoom:false,preferCanvas:true,
  minZoom:12,maxZoom:18,zoomSnap:.25,maxBounds:data.places.bounds})
 L.control.zoom({zoomInTitle:'Приближи',zoomOutTitle:'Отдалечи'}).addTo(map)
 L.imageOverlay('/dev/public-money/data/lyulin.webp',data.places.bounds,{pane:'tilePane',alt:'Карта на „Люлин“'}).addTo(map)
 const pins=L.layerGroup().addTo(map),selected=find('.p-chosen'),results=find('.p-results')
 const current=L.circleMarker([0,0],{color:'#101e2b',weight:3,fill:false,interactive:false})
 const coords=p=>[p.lat,p.lon]
 const radius=p=>id==='areas'?10+8*Math.sqrt(p.amount/points[0].amount):funds?5+12*Math.sqrt(p.amount/points[0].amount):id==='heat'?10:points.length>80?5:7
 const labels=map.createPane('labels')
 labels.style.zIndex=id==='areas'?450:390;labels.style.pointerEvents='none'
 if(id!=='areas')for(const [lat,lon,,zone] of data.places.zones){
  L.marker([lat,lon],{icon:L.divIcon({className:'p-zone',html:'Люлин '+esc(zone),iconSize:[62,20]}),
   interactive:false,keyboard:false,pane:'labels'}).addTo(map)
 }
 function pick(p,move){
  current.setLatLng(coords(p)).setRadius(radius(p)+4).addTo(map).bringToFront()
  if(move)map.setView(coords(p),Math.max(16,map.getZoom()),{animate:false})
  const query=pointQuery(id,p)
  selected.innerHTML=`<strong>${esc(p.name)}</strong><div>${esc(p.info)}</div><div class="p-links">
   ${p.service?link(services.source,'ЦГМ · '+date(services.date)):''}
   ${funds?'<button data-rows>Виж преводите →</button>':link(p.url,'Източник')}
   ${query&&!travel?link('/share/lyulin/?'+query,'Виж в играта'):''}
   ${travel&&inside(p)?'<button data-go>Отиди тук →</button>':''}</div>`
  if(funds)find('[data-rows]').onclick=()=>action({key:id==='areas'?'micro':'place',name:p.name})
  if(find('[data-go]'))find('[data-go]').onclick=()=>{
   if(!travel(p,query))selected.append(' Не открих свободно място наблизо.')
  }
 }
 function render(){
  current.remove();pins.clearLayers()
  const input=find('[data-locate]').value
  const tokens=input.trim().split(/\s+/).map(normal)
  // A numbered district query must not match digits in transaction amounts.
  const zone=id==='areas'&&normal(input).match(/^(?:люлин)?(\d{1,2})$/)
  const visible=points.filter(p=>zone?p.name==='Люлин '+Number(zone[1]):tokens.every(t=>normal(p.name+' '+p.info).includes(t)))
  selected.textContent=visible.length?'Избери точка на картата или от списъка.':'Няма съвпадения в този слой.'
  for(const p of visible){
   if(id==='areas'){
    const number=esc(p.name.slice('Люлин '.length))
    L.marker(coords(p),{icon:L.divIcon({className:'p-number',html:number,iconSize:[24,24]}),
     interactive:false,keyboard:false,pane:'labels'}).addTo(pins)
   }
   L.circleMarker(coords(p),{radius:radius(p),color:'#fff',weight:1.6,fillColor:colors[id],fillOpacity:.9})
    .on('click',()=>pick(p,false)).addTo(pins)
  }
  if(visible.length)map.fitBounds(visible.map(coords),{padding:[22,22],maxZoom:16,animate:false})
  if(visible.length===1)pick(visible[0],false)
  let count=0
  results.replaceChildren()
  function more(){
   const end=Math.min(count+12,visible.length)
   for(;count<end;count++){
    const p=visible[count],b=document.createElement('button')
    b.innerHTML=`<b>${esc(p.name)}</b><small>${esc(p.info)}</small>`
    b.onclick=()=>{pick(p,true);selected.scrollIntoView({block:'end',behavior:'instant'})}
    results.append(b)
   }
   if(end<visible.length){
    const b=document.createElement('button')
    b.textContent='Още места · '+end+' от '+visible.length
    b.onclick=()=>{b.remove();more()};results.append(b)
   }
  }
  more()
 }
 find('[data-locate]').oninput=render
 render()
 const resize=new ResizeObserver(()=>map.invalidateSize({animate:false}))
 resize.observe(canvas)
 return ()=>{resize.disconnect();map.remove()}
}
