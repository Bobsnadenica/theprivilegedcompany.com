import {loadFinance} from './finance.js'
import {locateSites,lookup,colors} from './sites.js'
import {spending,siteLabels,atlasURL} from './spending.js'
import {world,dist,turn,clamp} from './world.js'
import {cityData,approach} from './streetscape.js'
import {makeIndex,metroViews,shopTerms,shopMatcher,categoryOf,categories,streetView,satellite} from './places.js'
import {Game} from './game.js'
import {graphics,loadSky} from './scene.js'
import {navigator as mapUI} from './map.js'
import {createSound} from './sound.js'

const $=id=>document.getElementById(id)
const store={
 get(k){try{return localStorage.getItem('lyulin.'+k)}catch{return null}},
 set(k,v){try{localStorage.setItem('lyulin.'+k,v)}catch{}}
}
let bg=(new URLSearchParams(location.search).get('lang')||store.get('lang')||navigator.language.slice(0,2))==='bg'
const tr=(en,bul)=>bg?bul:en
const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value}
const labels={
 foot:['On foot','Пеша'],van:['Drive van','Карай буса'],car:['Drive car','Карай колата'],tram:['Drive tram','Карай трамвая'],pet:['Pet the dog','Погали кучето'],leave:['Get out','Слез'],board:['Board tram 8','Качи се на трамвай 8'],
 jump:['Jump','Скок'],brake:['Stop before getting out','Спри, преди да слезеш'],turn:['End of the line · Heading back','Крайна спирка · Обратен курс'],
 pedestrian:['Pedestrian hit · Slow down','Ударен пешеходец · Намали скоростта'],
 here:['Waypoint reached','Пристигна на мястото'],impact:['Collision · Check your surroundings','Сблъсък · Огледай се'],
 driveTram:['W / S to drive · H for bell','W / S за движение · H за звънец'],
 stolen:['Car taken','Качваш се в чужда кола'],steal:['Steal car','Открадни кола'],
 blockedExit:['No room to get out','Няма място за слизане'],
 station:['Tram stop','Спирка'],ready:['Ready','Готово']
}
const stopsEn={
 'ж.к. Люлин 5':'Lyulin 5','бл. 539 ж.к. Люлин 5':'Block 539 · Lyulin 5',
 'бул. Д-р Петър Дертлиев':'Dr. Petar Dertliev Blvd','Магазин Витоша':'Vitosha shop',
 'Община Люлин':'Lyulin district hall','метростанция Люлин':'Lyulin metro',
 'бул. Джавахарлал Неру':'Jawaharlal Nehru Blvd','бул. Луи Пастьор':'Louis Pasteur Blvd',
 'метростанция Западен парк':'Zapaden Park metro'
}
const say=key=>tr(...labels[key])
const touch=matchMedia('(pointer:coarse),(max-width:800px)')
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const sound=createSound()
const cameraMode={foot:store.get('eye.foot')==='1',ride:store.get('eye.ride')!=='0'}
let visitCamera=false,walks=[],destination=null
const eye=()=>!game.ride&&visitCamera||cameraMode[game.ride?'ride':'foot']
function switchView(){
 const key=game.ride?'ride':'foot'
 cameraMode[key]=!eye();visitCamera=false
 store.set('eye.'+key,eye()?'1':'0')
 align()
}
$('camera').onclick=switchView
let game,view,map,findPlace,mode='menu',look=0,tilt=0,drag=null,orbit=0,dirty=true,muted=store.get('silent')==='1'
let toastTimer,tick=0,closed=false
let dusk=store.get('lighting')!=='day'
let quality=['high','light'].includes(store.get('graphics'))?store.get('graphics'):'auto'
let rainy=store.get('rain')!=='off',financeError=false,nearest=null,active=null
const visited=new Set()
const tags=siteLabels($('beacons'),openSite)
const keys=new Set(),stick={x:0,y:0,id:null}
function notify(key,value){
 const suffix=key==='dog'&&value?' · '+value+'/'+game.dogs.length:''
 text('message',say(key)+suffix)
 $('message').classList.add('on')
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('message').classList.remove('on'),2450)
 if(!reduced&&key==='dog'){
  for(let i=0;i<24;i++){
   const el=document.createElement('i')
   el.style.cssText='position:fixed;left:50%;top:37%;width:7px;height:12px;background:'+['#ffca44','#f7724e','#51e4dd','#fff8dc'][i%4]
   $('hud').append(el)
   const x=(Math.random()-.5)*410
   el.animate([{transform:'scale(.25)'},{transform:`translate(${x*.6}px, ${-Math.random()*124}px) rotate(150deg)`},{transform:`translate(${x}px,230px) rotate(480deg)`,opacity:0}],{duration:900+Math.random()*400}).onfinish=()=>el.remove()
  }
 }
}
function language(){
 document.documentElement.lang=bg?'bg':'en'
 for(const el of document.querySelectorAll('[data-en]'))el.textContent=bg?el.dataset.bg:el.dataset.en
 document.title=tr('Lyulin Express · Sofia, Bulgaria','Lyulin Express · Люлин, София')
 text('language',tr('Български','English'))
 $('job').ariaLabel=tr('Browse public finances (I)','Разгледай публичните финанси (I)')
 text('play',view?tr('Start playing  →','Играй  →'):tr('Loading…','Зареждане…'))
 $('back').href='/dev/index.html?lang='+(bg?'bg':'en')
 $('how').ariaLabel=$('how').title=tr('How to play','Как се играе')
 for(const [id,en,bul] of [['pause','Pause','Пауза'],['atlas','Map','Карта'],['camera','Change camera (V)','Смени изгледа (V)'],['radar','Open map','Отвори картата'],['close','Close','Затвори'],['gas','Accelerate','Газ'],['reverse','Reverse','Назад'],['honk','Horn','Клаксон']]){
  $(id).ariaLabel=tr(en,bul);$(id).title=tr(en,bul)
 }
}
function toggle(){
 bg=!bg
 const url=new URL(location.href);url.searchParams.set('lang',bg?'bg':'en')
 history.replaceState(null,'',url);store.set('lang',bg?'bg':'en')
 language()
}
$('language').onclick=toggle
language()
function audio(){
 if(!muted&&mode==='play'&&!closed){if(!sound.enable(true))muted=true}
 else sound.enable(false)
 $('mute').innerHTML=`<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z${muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14'}"/></svg>`
 $('mute').ariaLabel=muted?tr('Enable sound','Включи звука'):tr('Mute sound','Спри звука')
 $('mute').title=$('mute').ariaLabel
}
$('mute').onclick=()=>{muted=!muted;store.set('silent',muted?'1':'0');audio()}
function clear(){
 drag=null;stick.id=null;stick.x=stick.y=0;keys.clear()
 $('stick').firstElementChild.style.transform=''
}
function align(){
 look=game.player.yaw;tilt=0;orbit=0;dirty=true
}
function resume(){
 $('panel').close();closed=false
 if(game){dirty=true;audio()}
 lastTime=performance.now()
}
function navigate(){
 if(game.ride===game.tram){game.tram.speed=0;game.leave();align()}
 resume()
}
function openSite(site){
 if(!site)return
 const item=site.items.length===1?site.items[0]:null
 panel('spending',{site,item})
}
function markProject(item){
 const url=new URL(location.href)
 url.searchParams.delete('place')
 if(item)url.searchParams.set('project',item.id)
 else url.searchParams.delete('project')
 history.replaceState(null,'',url)
}
function atSite(site,item){
 if(!site?.visit)return
 destination=null;active=site
 game.visit(site.visit)
 visitCamera=true;align();tilt=site.visit.tilt
 markProject(item)
 $('message').classList.remove('on')
 resume()
}
function routeSite(site,item){
 if(!site?.pin)return
 destination=null;active=site
 markProject(item)
 game.nav={...site.pin,place:{en:site.place,bg:site.place},site}
 navigate()
}
function startWalk(shop){
 active=null
 if(mode==='menu')enterCity()
 const url=new URL(location.href)
 url.searchParams.delete('project');url.searchParams.set('place',shop.id)
 history.replaceState(null,'',url)
 destination=approach(shop,game.city.data.shops)
 game.visit(destination);visitCamera=true
 align();tilt=destination.tilt??-.135
 if(destination.heading!=null)look=game.person.yaw=destination.heading
 $('message').classList.remove('on')
 resume()
}
function directory(html,gameOn){
 const shops=[...walks].sort((a,b)=>dist(a,game.player)-dist(b,game.player))
 const search=tr('Name, block number, street or service','Име, номер на блок, улица или услуга')
 const help=tr('Choose a place to visit on foot. Distances are straight-line estimates.','Избери място за разходка. Разстоянията са по права линия.')
 const popular=['Fantastico','Lidl','BILLA','West Mall',tr('Metro','Метро')]
 html.innerHTML=`<p>${help}</p>
  <input type="search" id="shopSearch" autocomplete="off" placeholder="${search}" aria-label="${search}" aria-controls="shopList">
  <div class="filters">${popular.map(name=>`<button aria-pressed="false" data-brand="${name}">${name}</button>`).join('')}</div>
  <div class="scope"><select id="category" aria-label="${tr('Category','Категория')}">
  <option value="">${tr('All places','Всички места')}</option>${Object.entries(categories).map(([id,label])=>`<option value="${id}">${tr(...label)}</option>`).join('')}</select>
  <span id="results" role="status"></span></div>
  <div id="shopList"></div>`
 const input=$('shopSearch'),list=$('shopList')
 const visit=tr('Walk here','Виж на място'),route=tr('Route','Маршрут')
 const category=$('category')
 const terms=shops.map(shopTerms)
 function show(offset=0){
  const raw=input.value.trim().toLowerCase()
  for(const button of html.querySelectorAll('[data-brand]'))button.setAttribute('aria-pressed',String(raw===button.dataset.brand.toLowerCase()))
  const match=shopMatcher(raw)
  const matches=shops.filter((s,i)=>(!category.value||categoryOf(s)===category.value)&&match(s,terms[i]))
  // A block number should open the block before nearby businesses.
  if(/^(?:(?:бл\.?|блок|block)\s*)?\d+[а-яa-z]?$/i.test(raw)){
   matches.sort((a,b)=>Number(b.category==='block')-Number(a.category==='block'))
  }
  if(!offset){list.replaceChildren();list.scrollTop=0}
  text('results',matches.length+tr(' places',' места'))
  if(!matches.length)text('shopList',tr('No matching place','Няма такова място'))
  const end=offset+28
  for(const s of matches.slice(offset,end)){
   const item=document.createElement('div')
   const [brand,...address]=tr(s.en,s.bg).split(' · ')
   const title=document.createElement('div'),name=document.createElement('b'),street=document.createElement('div')
   name.textContent=brand
   street.textContent=address.join(' · ')
   const source=document.createElement('a')
   source.href=s.source;source.target='_blank';source.rel='noopener noreferrer'
   source.textContent=tr('Source','Източник')+' ↗'
   source.ariaLabel=tr('Source for ','Източник за ')+tr(s.en,s.bg)
   const distance=document.createElement('small')
   distance.textContent=Math.round(dist(s,game.player))+tr(' m',' м')+' · '
   title.append(name,street,distance,source)
   const kind=document.createElement('span')
   kind.className='representation'
   kind.textContent=s.category==='block'?tr('Residential block','Жилищен блок'):s.pinOnly?tr('Map location','Само на картата'):
    s.indoor||s.mall?tr('Shared entrance','Общ вход'):
    s.brand==='Metro'?tr('Station entrance','Вход на метрото'):
    s.canopy?tr('Fuel station','Бензиностанция'):tr('Modeled exterior','Моделирана фасада')
   title.append(kind)
   const actions=document.createElement('div')
   const go=document.createElement('button')
   go.className='pill';go.textContent=s.pinOnly?tr('Go nearby','Наблизо'):s.indoor||s.mall?tr('Entrance','До входа'):visit;go.dataset.visit=s.id
   go.ariaLabel=go.textContent+' · '+tr(s.en,s.bg)
   go.onclick=()=>startWalk(s)
   actions.append(go)
   if(gameOn){
    const pin=document.createElement('button')
    pin.textContent=route;pin.dataset.route=s.id;pin.ariaLabel=route+' · '+tr(s.en,s.bg)
    pin.onclick=()=>{game.nav={x:s.x,z:s.z,place:s};navigate()}
    actions.append(pin)
   }
   item.append(title,actions)
   list.append(item)
  }
  if(end<matches.length){
   const more=document.createElement('button')
   more.className='pill';more.textContent=tr('Show more','Покажи още')
   more.onclick=()=>{
    const old=list.lastElementChild.previousElementSibling
    more.remove();show(end);old.nextElementSibling?.querySelector('a')?.focus({preventScroll:true})
   }
   list.append(more)
  }
 }
 for(const button of html.querySelectorAll('[data-brand]'))button.onclick=()=>{
  category.value=''
  input.value=button.getAttribute('aria-pressed')==='true'?'':button.dataset.brand
  show()
 }
 input.oninput=category.onchange=()=>show()
 input.onkeydown=e=>{
  if(e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();list.querySelector('button')?.focus()}
 }
 show()
}
function panel(which,page={}){
 if(!which){resume();return}
 clear();closed=true;audio()
 const dialog=$('panel')
 const html=$('sheet')
 const gameOn=mode==='play'
 const button=(key,en,bul,primary=false)=>`<button class="${primary?'primary':'pill'}" data-do="${key}">${tr(en,bul)}</button>`
 const row=(name,value)=>`<div class="row"><span>${name}</span><b>${value}</b></div>`
 const cancel=button('resume',gameOn?'Resume':'Got it',gameOn?'Продължи':'Ясно',true)
 const shuttle=button('van','Call van','Повикай буса')+button('tram','Drive tram 8','Карай трамвай 8')
 const help=tr('How to play','Как се играе')
 dialog.classList.toggle('map',which==='map')
 dialog.classList.toggle('directory',which==='shops')
 dialog.classList.toggle('budget',which==='spending')
 if(which==='spending'){
  text('heading',page.item?tr('Public record','Досие'):page.site?tr('At this location','На този адрес'):tr('Public finances','Публични финанси'))
  html.replaceChildren()
  spending({game,bg,open:p=>panel('spending',p),go:atSite,route:routeSite,visited,error:financeError})(html,page)
 }else if(which==='shops'){
  text('heading',tr('Explore Lyulin','Разгледай Люлин'))
  directory(html,gameOn)
 }else if(which==='map'){
  text('heading',tr('Lyulin','Люлин'))
  const p=game.player
  const road=game.city.street(p.x,p.z,true)
  const prompt=tr('Place, block or street','Място, блок или улица')
  html.innerHTML=`<div class="location"><span id="current"></span>
    <a id="satellite" href="${satellite(game.city.data.origin,p)}" target="_blank" rel="noopener noreferrer">${tr('Satellite','Сателит')} ↗</a>
    <a id="pano" href="${streetView(game.city.data.origin,p,look)}" target="_blank" rel="noopener noreferrer">Street View ↗</a></div>
   <div class="finder">${button('shops','Places','Места')}<input type="search" id="findPlace" autocomplete="off" placeholder="${prompt}" aria-label="${prompt}" aria-controls="matches"><div id="matches" aria-live="polite" hidden></div></div>
   <canvas id="atlasMap" width="1600" height="1280"></canvas>
   <p>${tr('Select a glowing point to inspect spending, or tap elsewhere to set a waypoint. Green squares are shops. V marks the van, orange dots are tram stops and hearts are dogs. Both links open your game location in Google Maps. Try Satellite if there’s no street panorama.','Избери светеща точка за разходите или друго място за маршрут. Зелените квадратчета са магазини. V е бусът. Оранжевите точки са спирки, сърцата са кучета. Двата линка отварят мястото в Google Карти. Ако няма панорама, избери „Сателит“.')}</p>
   <div class="actions">${cancel}${button('spending','Public finances','Публични финанси')+(game.nav?button('route','Clear route','Изчисти целта'):'')}${shuttle}</div>`
  text('current',tr(road.en||road.name,road.name)||tr('Lyulin · Sofia','Люлин · София'))
  const chart=$('atlasMap')
  if(!dialog.open)dialog.showModal()
  map.large(chart)
  chart.onclick=e=>{
   const rect=chart.getBoundingClientRect()
   const site=map.waypoint((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height,rect.width)
   if(site){openSite(site);return}
   navigate()
  }
  const input=$('findPlace'),results=$('matches')
  input.oninput=()=>{
   results.replaceChildren()
   results.hidden=!input.value.trim()
   if(results.hidden)return
   findPlace??=makeIndex(game.city)
   const places=findPlace(input.value).slice(0,5)
   if(!places.length)text('matches',tr('No match in the playable area','Няма съвпадение в района на играта'))
   for(const place of places){
    const button=document.createElement('button')
    button.textContent=tr(place.en,place.bg)
    const metres=document.createElement('small')
    metres.textContent=Math.round(dist(p,place.point))+tr(' m',' м')
    button.append(metres)
    button.onclick=()=>{
     game.nav={...game.city.clear(place.point,1),place}
     navigate()
    }
    results.append(button)
   }
  }
  input.onkeydown=e=>{
   if(e.key==='Enter'||e.key==='ArrowDown'){
    e.preventDefault()
    const first=results.querySelector('button')
    if(e.key==='Enter')first?.click()
    else first?.focus()
   }
  }
 }else if(which==='help'){
  text('heading',help)
  const controls=touch.matches?
   [row(tr('Walk, run or steer','Ходене, бягане и завой'),tr('Left stick','Ляв стик')),row(tr('Look around','Огледай се'),tr('Drag the view','Плъзни по екрана')),row(tr('Drive or reverse','Газ и заден ход'),'▲ / ▼')]:
   [row(tr('Move or drive','Движение и шофиране'),'W A S D · ↑ ← ↓ →'),row(tr('Look around','Огледай се'),tr('Drag or Q / C','Плъзни или Q / C')),row(tr('Enter, exit or pet','Качи се, слез или погали'),'E'),row(tr('Run · Jump or brake','Бягай · Скок или спирачка'),'Shift · Space'),row(tr('Map · Horn · Call van','Карта · Клаксон · Повикай буса'),'M · H · R'),row(tr('Finances · Nearby site','Финанси · Близък обект'),'I · F'),row(tr('Shops & blocks','Магазини и блокове'),'B'),row(tr('Pause','Пауза'),'Esc')]
  html.innerHTML=`<p>${tr('Select a glowing € marker, or use the top left button to browse spending. Yellow marks payments, orange marks records without verified transfers and red marks figures to check. Walk up to a parked car or take a slow-moving car.','Избери светещ знак € или отвори публичните финанси горе вляво. Жълто означава плащане, оранжево — запис без потвърден превод, червено — данни за проверка. Можеш да вземеш паркирана или бавно движеща се кола.')}</p>
   ${controls.join('')}${row(tr('First or third person','Изглед от първо или трето лице'),touch.matches?tr('Camera','Камера'):'V')}<p>${tr('Board tram 8 from the map, pet a dog or browse shops and blocks. Select a record to see amounts, parties and sources.','Качи се на трамвай 8 от картата, погали куче или разгледай магазините и блоковете. Отвори запис за сумите, участниците и източниците.')}</p>
   <p>${tr('Mapped streets and block numbers. Facades, traffic, lights and speed signs are for gameplay only. Compare the view from the map.','Реални улици и номера на блокове. Фасадите, движението и сигнализацията са игрова възстановка. Сравни с панорамата от картата.')} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap · ODbL</a></p>
   <details><summary>${tr('Landscape credits','Източници за пейзажа')}</summary><p><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen Terrain Tiles</a> · Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Sky · <a href="https://polyhaven.com/a/kloppenheim_03" target="_blank" rel="noopener">Greg Zaal / Poly Haven, CC0</a>.</p></details><div class="actions">${cancel}</div>`
 }else{
  text('heading',tr('Taking a break','Почивка'))
  html.innerHTML=`<div class="small">Lyulin Express</div>
   ${row(tr('Locations reviewed','Прегледани места'),visited.size+' / '+game.sites.length)}
   ${row(tr('Dogs greeted','Погалени кучета'),game.dogs.filter(d=>d.met).length+' / 5')}
   ${row(tr('Collisions','Сблъсъци'),game.hits)}
   <div class="quality"><label for="rain">${tr('Weather','Време')}</label>
    <select id="rain"><option value="rain">${tr('Rain','Дъжд')}</option><option value="clear">${tr('Clear','Ясно')}</option></select>
   </div>
   <div class="quality"><label for="lighting">${tr('Light','Светлина')}</label>
    <select id="lighting">
     <option value="day">${tr('Daylight','Дневна')}</option>
     <option value="sunset">${tr('Sunset','Залез')}</option>
    </select>
   </div>
   <div class="quality"><label for="quality">${tr('Graphics','Графика')}</label>
    <select id="quality">
     <option value="auto">${tr('Automatic','Автоматично')}</option>
     <option value="high">${tr('High detail','Висока детайлност')}</option>
     <option value="light">${tr('Performance','За по-слаби устройства')}</option>
    </select>
   </div>
   <div class="actions">${cancel}${button('shops','Places','Места')}${shuttle}${button('map','Map','Карта')}${button('help',help,help)}
   ${button('spending','Public finances','Публични финанси')}${button('restart','Reset city','Възстанови града')}${button('home','Back to the van','При буса')}
   <a class="pill" href="${atlasURL}">${tr('Public register','Публичен регистър')} ↗</a>
   ${button('lang','Български','English')}<a class="pill" href="${$('back').href}">${tr('Projects','Проекти')} ↗</a></div>`
  $('rain').value=rainy?'rain':'clear'
  $('rain').onchange=e=>{
   rainy=e.target.value==='rain';store.set('rain',rainy?'on':'off');view.rain(rainy)
  }
  $('lighting').value=dusk?'sunset':'day'
  $('lighting').onchange=e=>{
   store.set('lighting',e.target.value)
   dusk=e.target.value==='sunset'
   view.lighting(dusk)
  }
  $('quality').value=quality
  $('quality').onchange=e=>{
   quality=e.target.value
   store.set('graphics',quality)
   view.qualityMode(quality)
  }
 }
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
$('sheet').onclick=e=>{
 const key=e.target.closest('button')?.dataset.do
 if(!key)return
 if(key==='resume'){resume();return}
 if(key==='lang'){toggle();panel('pause');return}
 if(key==='help'||key==='map'||key==='shops'||key==='spending'){panel(key);return}
 resume()
 if(['home','restart','route'].includes(key)){
  visitCamera=false;destination=null;active=null
  const url=new URL(location.href)
  url.searchParams.delete('place');url.searchParams.delete('project')
  history.replaceState(null,'',url)
 }
 if(key==='route'){
  game.nav=null
  if(game.ride===game.tram){game.tram.speed=0;game.leave()}
 }else if(key==='restart')game.restart()
 else game.travel(key)
 align()
}
$('panel').oncancel=e=>{e.preventDefault();resume()}
$('close').onclick=resume
$('how').onclick=()=>panel('help')
$('shops').onclick=()=>panel('shops')
$('job').onclick=()=>panel('spending')
$('inspect').onclick=()=>openSite(nearest)
$('pause').onclick=()=>panel('pause')
$('radar').onclick=$('atlas').onclick=()=>panel('map')
function enterCity(){
 if(mode==='play')return
 mode='play';document.body.dataset.mode=mode
 $('hud').hidden=false;$('start').hidden=true
 align();audio();lastTime=performance.now()
}
function explore(){
 const first=game.sites.find(s=>s.visit&&s.items.some(r=>r.id==='c-538268'))||game.sites.find(s=>s.visit)
 if(first)atSite(first)
 else if(financeError)panel('spending')
}
$('play').onclick=()=>{
 if(!view||mode==='play')return
 enterCity()
 explore()
}
function interact(){
 const was=game.ride
 game.interact()
 if(was!==game.ride)align()
}
$('action').onclick=interact
function press(code){
 if(code==='KeyE')interact()
 if(code==='KeyI')panel('spending')
 if(code==='KeyF')openSite(nearest)
 if(code==='Space')game.jump()
 if(code==='KeyH')game.horn()
 if(code==='KeyV')switchView()
 if(code==='KeyR'){game.travel('van');align()}
 if(code==='KeyM')panel('map')
 if(code==='KeyB')panel('shops')
 if(code==='Escape'||code==='KeyP')panel('pause')
}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(closed){if(e.target.tagName!=='INPUT'&&e.code==='KeyM'&&$('panel').classList.contains('map'))resume();return}
 if(mode==='menu'){if(e.code==='Enter'&&document.activeElement===document.body)$('play').click();return}
 if((e.code==='Enter'||e.code==='Space')&&e.target.matches('button:focus-visible'))return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys.add(e.code)
 if(!e.repeat)press(e.code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',clear)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&!closed)panel('pause')})
window.addEventListener('resize',()=>{view?.resize();dirty=true})
for(const el of document.querySelectorAll('[data-key]')){
 const code=el.dataset.key
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);keys.add(code);press(code)}
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>keys.delete(code)
}
const pad=$('stick')
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick.id=e.pointerId;pad.onpointermove(e)}
pad.onpointermove=e=>{
 if(stick.id!==e.pointerId)return
 const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
 const scale=Math.max(40,Math.hypot(x,y))
 stick.x=x/scale;stick.y=y/scale
 pad.firstElementChild.style.transform=`translate(${stick.x*36}px,${stick.y*36}px)`
}
pad.onlostpointercapture=()=>{stick.id=null;stick.x=stick.y=0;pad.firstElementChild.style.transform=''}
const canvas=$('city')
canvas.onpointerdown=e=>{
 if(mode!=='play')return
 canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY}
}
canvas.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 look-=(e.clientX-drag.x)*.006
 tilt=clamp(tilt+(e.clientY-drag.y)*.004,-.18,.74)
 drag.x=e.clientX;drag.y=e.clientY;orbit=1.1
}
canvas.onpointerup=e=>{
 if(!drag||Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>8)return
 for(const s of game.sites){
  if(!s.shown)continue
  const p=view.project(s.pin,s.elevation)
  if(!p.visible)continue
  const r=clamp(innerHeight/Math.max(1,s.meters),23,86)
  if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<r){openSite(s);break}
 }
}
canvas.onlostpointercapture=()=>drag=null
canvas.oncontextmenu=e=>e.preventDefault()
const down=(...codes)=>Number(codes.some(c=>keys.has(c)))
function input(){
 const touchDrive=game.ride&&game.ride!==game.tram
 return {steer:clamp(down('KeyA','ArrowLeft')-down('KeyD','ArrowRight')-stick.x,-1,1),
 go:clamp(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')-(touchDrive?0:stick.y),-1,1),
 brake:!!down('Space'),run:down('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.82}
}


let lastMap=-1,previousAction='',prevType=''
function hud(){
 const {player:p}=game,ride=game.ride,rail=p===game.tram
 const act=game.action?.key||''
 if(act!==previousAction||dirty){
  previousAction=act
  $('action').hidden=!act
  if(act)$('action').innerHTML='<kbd>E</kbd>'+say(act)
 }
 if(p.type!==prevType||dirty){
  prevType=p.type
  document.body.dataset.ride=p.type
  document.body.dataset.view=eye()?'first':'follow'
  $('camera').setAttribute('aria-pressed',String(eye()))
  text('jump',ride?tr('Brake','Спри'):say('jump'))
  text('honk',rail?'🔔':tr('Horn','Сигнал'))
  $('hint').innerHTML=rail?tr('W / S  Accelerate or reverse　 Space  Brake　 H  Bell','W / S  Газ или назад　 Space  Спри　 H  Звънец'):ride?tr('WASD  Drive　 Space  Brake　 H  Horn　 M  Map','WASD  Карай　 Space  Спри　 H  Клаксон　 M  Карта'):tr('WASD  Move　 Shift  Run　 Space  Jump　 Drag to look','WASD  Движение　 Shift  Бягай　 Space  Скок　 Плъзни за оглед')
 }
 const speed=Math.abs(p.speed)
 text('speed',ride?Math.round(speed*3.6)+tr(' km/h',' км/ч'):'')
 text('timer',ride?'':tr('On foot','Пеша'))
 const goal=game.target
 if(tick>lastMap+.092||dirty){
  const nearby=game.sites.filter(s=>s.pin).sort((a,b)=>dist(p,a.pin)-dist(p,b.pin))
  nearest=nearby[0]
  if(active&&dist(active.pin,p)<45)nearest=active
 }
 tags(game.sites,view,bg)
 const inspect=$('inspect')
 inspect.hidden=!nearest||dist(p,nearest.pin)>48||nearest.shown&&Array.from($('beacons').children).some(b=>b.site===nearest&&!b.hidden)
 if(!inspect.hidden){
  text('inspect','€  '+tr('Inspect','Провери')+' · '+nearest.place)
  inspect.style.setProperty('--pin',colors[nearest.level])
 }
 const caption=tr('Public finances','Публични финанси')+'  ›'
 let hint=tr('Browse records','Разгледай записите')+' · '+visited.size+' / '+game.sites.length
 let name=nearest?nearest.place:tr('Spending register','Регистър на разходите')
 const progress=visited.size/Math.max(1,game.sites.length)
 if(game.nav){
  name=game.nav.place?tr(game.nav.place.en,game.nav.place.bg):tr('Waypoint','Избрана цел')
 }else if(rail){
  const stop=game.city.stops.reduce((a,b)=>Math.abs(a.s-p.s)<Math.abs(b.s-p.s)?a:b)
  name=tr('Tram 8','Трамвай 8')+' · '+tr(stopsEn[stop.name]||stop.name,stop.name)
 }else if(destination&&dist(destination,p)<18){
  name=tr(destination.en,destination.bg)
 }else if(nearest){
  name+=' · '+Math.round(dist(p,nearest.pin))+tr(' m',' м')
 }
 if(financeError)hint=tr('Register unavailable · Retry','Няма данни · Опитай пак')
 text('task',name);text('counter',caption);text('advice',hint)
 const width=(progress*100)+'%'
 if($('meter').style.width!==width)$('meter').style.width=width
 const aim=$('aim')
 aim.hidden=!goal
 if(goal){
  const screen=view.project(goal,rail?4:6.5)
  const angle=turn(look,Math.atan2(goal.x-p.x,goal.z-p.z))
  const visible=screen.visible&&Math.abs(angle)<1.56
  const w=innerWidth,h=innerHeight
  const x=visible?screen.x:angle>0?58:w-58,y=visible?screen.y:h*.47
  aim.style.left=clamp(x,68,w-68)+'px'
  const belowToast=touch.matches&&h>500&&$('message').classList.contains('on')
  aim.style.top=clamp(y,h<480?114:belowToast?h*.19+94:138,h*.62)+'px'
  const metres=dist(p,goal)
  const braking=ride&&speed>3&&metres<speed*speed/(rail?26:34)+speed*.31+1
  aim.classList.toggle('brake',!!braking)
  aim.firstElementChild.textContent=(braking?tr('Brake · ','Спри · '):'')+Math.round(metres)+tr(' m',' м')
  aim.lastElementChild.style.transform='rotate('+(-angle)+'rad)'
 }
 if(tick>lastMap+.092||dirty){
  map.small();lastMap=tick
  const street=game.city.street(p.x,p.z,true)
  const road=ride&&!rail?game.city.street(p.x,p.z):null
  const limit=road&&road.d<=road.w/2?road.limit:0
  $('limit').hidden=!limit
  if(limit)text('limit',String(limit))
  text('street',tr(street.en||street.name,street.name)||tr('Lyulin · Sofia','Люлин · София'))
 }
}
let lastTime=0
function animate(now){
 requestAnimationFrame(animate)
 if(document.hidden||closed||!view)return
 if(mode==='menu'&&!dirty&&(reduced||now-lastTime<44))return
 const dt=clamp((now-lastTime)/1000,.001,.1)
 lastTime=now;tick+=dt
 const menu=mode==='menu'
 const key=input()
 if(menu){
  game.flow(dt)
 }else{
  const rotate=down('KeyQ')-down('KeyC')
  if(rotate){look+=dt*rotate*2.35;orbit=1.1}
  orbit-=dt
  const bearing=game.player.yaw
  const steps=Math.ceil(dt*60)
  for(let i=0;i<steps;i++)game.step(dt/steps,key,look)
  const p=game.player
  if(game.ride&&eye())look+=turn(bearing,p.yaw)
  if(game.ride&&!drag&&orbit<=0){
   look+=turn(look,p.yaw)*(1-Math.exp(-dt*5.7))
   tilt*=Math.exp(-dt*2.1)
  }
  sound.update(dt,p.type,Math.abs(p.speed),Math.abs(key.go),0,rainy)
 }
 view.frame(tick,dt,look,tilt,mode,key.brake||key.go*game.player.speed<0,dirty,!menu&&eye()&&game.petTime<=0,key.steer)
 if(!menu)hud()
 dirty=false
}
async function boot(){
 const finance=loadFinance().catch(err=>{financeError=true;console.error('Spending register',err);return []})
 const [photo,district,features,relief,shops,detail]=await Promise.all([loadSky(),...['district','features','relief','shops','streetscape'].map(async name=>{
  const response=await fetch('./'+name+'.json')
  if(!response.ok)throw Error('Missing '+name)
  return response.json()
 })])
 game=new Game(world(cityData(district,features,relief,shops,detail)),notify,event=>sound.play(event))
 map=mapUI(game,$('radar').firstElementChild)
 view=graphics(canvas,game,matchMedia('(pointer:coarse)').matches||innerWidth<750,photo)
 walks=[...game.city.data.shops,...game.city.data.businesses,...game.city.data.blockViews,...metroViews(game.city)]
 if(quality!=='auto')view.qualityMode(quality)
 game.sites=locateSites(game,await finance)
 view.rain(rainy)
 if(dusk)view.lighting(true)
 align()
 animate(performance.now())
 $('shops').disabled=$('play').disabled=false
 language()
 const params=new URLSearchParams(location.search)
 const requested=walks.find(s=>s.id===params.get('place'))
 const project=params.get('project')
 if(requested||project||params.has('explore')){
  if(!navigator.userActivation?.isActive)muted=true
  enterCity()
  if(requested)startWalk(requested)
  else if(project){
   const item=lookup(game.sites.flatMap(s=>s.items),project)
   const site=item&&game.sites.find(s=>s.id===item.site)
   if(site?.pin)atSite(site,item)
   if(item&&project!==item.id)markProject({id:project})
   view.frame(tick,0,look,tilt,mode,false,true,eye(),0);hud()
   panel('spending',{site,item,requested:project,missing:!item})
  }else explore()
 }
}
canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault()
 closed=true;sound.enable(false)
 alert(tr('Graphics were interrupted. Reload to continue.','Графиката прекъсна. Презареди играта.'))
})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
boot().catch(err=>{
 console.error(err)
 text('error',tr('This view needs WebGL 2. ','За този изглед е нужен WebGL 2. '))
 const fallback=document.createElement('a')
 fallback.href=atlasURL
 fallback.textContent=tr('Open the public register ↗','Отвори публичния регистър ↗')
 $('error').append(fallback)
 $('play').disabled=false;text('play',tr('Reload','Презареди'));$('play').onclick=()=>location.reload()
})
