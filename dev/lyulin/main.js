import {setHidden,viewport} from './hud.js?v=fast1'
import {bg,t,latin,homeAddress,streetName} from './language.js?v=links51'
import {arcade} from './market.js?v=links51'
import {roomAtHome} from './flat.js?v=links51'
import {residence,moveHome,guideOut,walkingHome,approachHome,zone,homeHint,homeAction,talkAtHome} from './residence.js?v=real1'
import {materialRevision} from './finishes.js?v=links51'
import {homeScene} from './residence-scene.js?v=links51'
import {newsroom} from './pocket.js?v=life52'
import {pedalSite} from './street-stories.js?v=links51'
import {linkFunding} from './funding.js?v=street1'
import {linkPassages,fromPlatform,nearStall,passageGuide} from './passage.js?v=links51'
import {mapping} from './coordinates.js'
import {transitData,placeTransit,arrive} from './transit.js?v=links51'
import {extra,mountPulse} from '../public-money/pulse.js'
import {ids} from '../public-money/model.js'
import {loadFinance,renderFinance} from './finance.js?v=parks1'
import {metroLine,nearEntrance,enterMetro,metroZone,onIsland,axis,platformEnd,platformGuide,moveMetro,boardMetro,stationMenu,trainFrame} from './metro.js?v=links51'
import {underground} from './platform.js?v=links51'
import {retailDirectory,nearStore,walkingIn,roomFor,moveInside,nearGate,directoryPanel} from './interiors.js?v=halls42'
import {retailScene} from './retail-scene.js?v=links51'
import {paymentMap,paidPanel} from './paid-map.js?v=links51'
import {westernSites,locateSites,lookup,colors} from './sites.js?v=links51'
import {nearbySite,streetCard} from './walk-money.js?v=links51'
import {spending,siteLabels,atlasURL} from './spending.js?v=links51'
import {followRoad} from './chase.js?v=film50'
import {simulationSteps,frameCounter} from './quality.js?v=life22'
import {world,dist,turn,clamp,walk} from './world.js?v=life22'
import {planting} from './woodland.js'
import {Pedals} from './pedals.js?v=guide41'
import {nearbyBike,toggleBike} from './bmx.js?v=city4'
import {taxiToggle} from './rides.js'
import {withPark,startSprint,canSprint,gates} from './west-park.js?v=park1'
import {laneVisits} from './metro-parking.js?v=life52'
import {cityData,approach} from './streetscape.js?v=life52'
import {makeIndex,metroViews,shopTerms,shopMatcher,categoryOf,categories,streetView,satellite} from './places.js?v=halls42'
import {Game} from './game.js?v=life52'
import {castLife} from './life.js?v=morning1'
import {departureShot,windowView,leavingView,duration} from './departure.js?v=links51'
import {graphics,loadSky,preloadModels} from './scene.js?v=life52'
import {navigator as mapUI} from './map.js?v=links51'
import {createSound} from './sound.js?v=city4'
import {connect,board} from './service.js'
import {plans,approachPlan,planCard,nearbyPlan} from './planning.js?v=street2'
import {journeys} from './journeys.js'
import {assignment,fieldRadius,scan,onGround,tours,progress,atLocation} from './fieldwork.js?v=street1'

// Keep old bookmarks playable and make copying the address use the public preview.
// The document's <base> keeps assets under /dev/lyulin/ without a second load.
if(location.pathname==='/dev/lyulin/'||location.pathname==='/dev/lyulin/index.html'){
 const query=location.search
 history.replaceState(history.state,'','/share/lyulin/'+query+location.hash)
}

const $=id=>document.getElementById(id)
const store={
 get(k){try{return localStorage.getItem('lyulin.'+k)}catch{return null}},
 set(k,v){try{localStorage.setItem('lyulin.'+k,v)}catch{}}
}
const text=(id,value)=>{
 const node=$(id)
 // Menu text can change language in place. Localise the running HUD before
 // comparison so that a stationary player produces no repeated DOM writes.
 const label=bg||node.closest('#start')?String(value):t(String(value))
 if(node.textContent!==label)node.textContent=label
}
const metres=n=>n.toFixed(1).replace('.',',')+' м'
const seconds=n=>n.toFixed(1).replace('.',',')+' с'
const labels={
 passenger:'Пътникът се качи',cancelRide:'Курсът е прекратен',arrived:'Завършени курсове',noRide:'Няма свободен курс наблизо',
 bikeRace:'Старт · Велоспринт',bikeSpace:'Отдалечи се от препятствието',
 sprint:'Старт · Парков спринт',sprintCancel:'Спринтът е прекъснат',
 residentLost:'Загина минувач',officerLost:'Загина полицай',
 backup:'Полицаят повика подкрепление',moreBackup:'Идва още един патрул',
 escaped:'Избяга от полицията',released:'Отново си на свобода · Пред твоя блок',noTravel:'Не можеш да се телепортираш по време на преследване',
 bakery:'Вземи баница',flowers:'Вземи цветя за мама',books:'Прочети за метрото',coffee:'Вземи кафе',
 snack:'Топла баница. Айрянът свърши.',espresso:'Късо кафе. Дълъг подлез.',
 bouquet:'„За мен ли са, или пак си загазил?“ — Мама',
 plan:'Виж документа',works:'Виж източника',services:'Градски транспорт',request:'Слизам на следващата',requested:'Заявено слизане',
 dog:'Кучето се радва',
 foot:'Пеша',van:'Карай буса',car:'Качи се в колата',tram:'Карай трамвая',pet:'Погали кучето',leave:'Слез',board:'Качи се на трамвай 8',
 jump:'Скок',brake:'Спри, преди да слезеш',turn:'Крайна спирка · Обратен курс',
 pedestrian:'Ударен пешеходец · Намали скоростта',
 here:'Пристигна на мястото',impact:'Сблъсък · Огледай се',
 driveTram:'W / S за движение · H за звънец',
 keys:'Чужда кола. Твоя грижа.',steal:'Открадни колата',spotted:'Патрулът видя кражбата',
 wipers:'Вдигни чистачките',lowerWipers:'Свали чистачките',blockedWipers:'Приближи предното стъкло от свободната страна.',noPicture:'Снимката не се запази. Пробвай отново.',
 blockedCar:'Няма място тук. Опитай от другата страна.',
 driverChase:'Шофьорът те гони!',driverPull:'Шофьорът дърпа вратата! Потегли!',
 blockedExit:'Няма място за слизане',
 station:'Спирка',ready:'Готово'
}
const say=key=>labels[key]
const touch=matchMedia('(pointer:coarse),(max-width:800px)')
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const sound=createSound()
let highView=store.get('highView')==='1'
let walks=[],destination=null
let stations=[],hall=null,drawMetro,metroDossier
let retail,indoor=null,drawShop,streetDoor,drawHome
function enterHome(first=false){
 game.resetWalk()
 game.nav=null
 active=destination=null
 indoor=residence(game.life,first)
 streetHUD()
 document.body.dataset.ride='shop'
 document.body.dataset.residence=zone(indoor)
 $('atFlat').hidden=$('homeRoute').hidden=!first
 document.body.removeAttribute('data-metro-door')
 $('retail').hidden=false
 $('targetCue').hidden=$('action').hidden=$('directory').hidden=$('retailExit').hidden=true
 $('message').classList.remove('on')
 text('storeName',indoor.place.name)
 text('storeInfo',homeHint(indoor))
 text('hint','WASD  Разходка　 Q / C  Оглед　 E  Взаимодействие　 Esc  Пауза')
 previousAction=''
 drawHome??=homeScene(view.renderer,game.person,bg,game.district)
 sound.play('enter')
}
function guide(){
 if(!indoor||indoor.kind!=='residence'||$('homeRoute').hidden||closed)return
 $('atFlat').hidden=true
 guideOut(indoor)
}
$('homeRoute').onclick=guide
function flatHint(p,where){
 if(p.route)return bg?'Вървиш към изхода':'Walking to the door'
 if(p.household.remote==='found')return bg?'Занеси го на мама':'Take it to Mum'
 if(p.household.asked&&p.household.remote==='lost'){
  const rooms=bg?{flat:'масичката',bedroom:'леглото',kitchen:'кухнята'}:{flat:'coffee table',bedroom:'bed',kitchen:'kitchen'}
  return (bg?'Виж ':'Look by the ')+rooms[p.remote.room]
 }
 if(where==='flat')return bg?'Дневна · плъзни за оглед':'Living room · drag to look'
 return homeHint(p)
}
function homeFrame(key,dt){
 const lift=indoor.lift.trip
 const crossed=moveHome(indoor,key,dt)
 if(crossed==='departure')return departHome()
 if(crossed)return leaveShop()
 if(lift&&!indoor.lift.trip)sound.play('bell')
 const where=zone(indoor)
 if(document.body.dataset.residence!==where)document.body.dataset.residence=where
 const upstairs=where==='floor-3'||where==='flat'||where==='bedroom'||where==='kitchen'
 setHidden($('homeRoute'),!upstairs||!!indoor.lift.trip)
 const routeLabel=indoor.first?(bg?'Към изхода':'Walk to exit'):
  where==='floor-3'?(bg?'Към дома':'Walk home'):(bg?'Към асансьора':'Walk to lift')
 text('routeName',indoor.route?(bg?'Спри':'Stop'):routeLabel)
 if(indoor.first){
  if(indoor.time>8||indoor.speed>.1||down('KeyQ','KeyC'))setHidden($('atFlat'),true)
  text('storeInfo',flatHint(indoor,where))
 }else text('storeInfo',homeHint(indoor))
 const what=indoor.route?null:homeAction(indoor)
 const {remote,tv}=indoor.household
 const names={mother:phone.book.info.bread?'Дай хляба на мама':remote==='found'?(bg?'Дай на мама':'Give to Mum'):'Говори с мама',
  sleep:'Почини до сутринта',desk:'Моите разследвания',remote:bg?'Вземи дистанционното':'Take remote',
  tv:tv?(bg?'Изключи телевизора':'Turn TV off'):(bg?'Включи телевизора':'Turn TV on')}
 insideAction(names[what]||'')
 sound.update(dt,'foot',indoor.speed,0,0,false)
 drawHome(indoor,tick,null,shot=>{
  view.frame(tick,dt,look,0,'prologue',false,false,false,false,windowView(game.life.home,shot))
 })
}
function insideAction(label){
 if(previousAction===label)return
 previousAction=label
 $('action').classList.remove('lift-wipers','sprint')
 $('action').setAttribute('aria-keyshortcuts','E')
 $('action').hidden=!label
 $('action').innerHTML='<kbd>E</kbd>'
 $('action').append(label)
}
function streetEntrance(){
 if(game.bike||game.ride||game.passage||game.jumped>0||game.petTime>0||game.encounter.wanted||game.encounter.locked)return
 return nearStore(retail,game.person,(p,q)=>game.clearPath(p,q))
}
function insideScene(room,place){
 if(game.encounter.wanted||game.passage||game.carAction||game.ride||game.bike)return 'Избери на спокойно място пеша.'
 const market=room==='bazaar'
 const name=place?.name||{station:'Районно управление',clinic:'Спешен кабинет'}[room]
 if(market){
  if(!place?.door||place.category!=='marketplace')return 'Няма достъпен вход.'
  active=destination=null
  game.visit({x:place.door[0],z:place.door[1],door:[place.x,place.z]})
  markProject(null)
  align()
 }
 const p=game.person
 indoor=market?arcade({name,dark:phone.local.night>.5}):roomAtHome({room,name,info:phone.book.info,dark:phone.local.night>.5})
 clear()
 document.body.dataset.ride='shop'
 document.body.removeAttribute('data-metro-door')
 $('retail').hidden=false
 $('targetCue').hidden=$('action').hidden=$('directory').hidden=true
 $('message').classList.remove('on')
 text('storeName',name);text('storeInfo',market?'Игрова сцена · стигни до хлебаря':'Игрова сцена · приближи гишето')
 text('retailExit','Към улицата')
 text('hint','WASD  Разходка　 Плъзни за оглед　 E  Взаимодействие')
 previousAction=''
 drawShop??=retailScene(view.renderer,reduced,p)
 resume();sound.play('enter')
}
const shopLabel=place=>!bg&&place.site?.generic?place.site.brand:place.name
function showRoom(place,floor,from){
 clear()
 indoor=roomFor(place,floor,from)
 const host=place.parent||place
 document.body.dataset.ride='shop'
 document.body.removeAttribute('data-metro-door')
 document.body.removeAttribute('data-passage')
 $('retail').hidden=false
 $('targetCue').hidden=$('action').hidden=true
 $('message').classList.remove('on')
 text('storeName',shopLabel(place))
 const mall=host.site.category==='mall'
 const details=mall?(place.parent?host.name+' · ':'')+'Етаж '+indoor.floor:
  place.parent?.name||(bg?place.site.bg:place.site.en||place.site.bg).split(' · ').slice(1).join(' · ')
 const casino=indoor.kind==='casino'
 text('storeInfo',casino?(bg?'Скреч карти · Само демо кредити':'Scratch cards · Play credits only'):details)
 $('directory').hidden=!host.children.length
 text('directory',mall?'Магазини и етажи':'Още тук')
 text('retailExit',place.parent?'Към '+host.name:'Към улицата')
 if(casino)text('hint',bg?'WASD  Разходка　 E  Играй Aurelia　 Esc  Пауза':'WASD  Walk　 E  Play Aurelia　 Esc  Pause')
 else text('hint','WASD  Разходка　 Плъзни за оглед　 E  '+(indoor.kind==='mall'?'Магазини':'Изход')+'　 Esc  Пауза')
 const url=navigationURL()
 url.searchParams.set('place',place.site.id)
 url.searchParams.set('inside','1')
 if(mall&&!place.parent&&indoor.floor)url.searchParams.set('floor',String(indoor.floor))
 history.replaceState(null,'',url)
 previousAction=''
 drawShop??=retailScene(view.renderer,reduced,game.person)
 resume()
 sound.play('enter')
}
function enterShop(door,place=door.place,floor){
 if(pursuitBlocksTravel())return
 if(mode==='menu')enterCity()
 game.resetWalk()
 streetHUD()
 streetDoor=door
 showRoom(place,floor)
}
function visitInside(place,floor){
 if(pursuitBlocksTravel())return
 const door=place.door
 // Directory visits also start at a safe pavement position for the return.
 const q=game.landing({x:door.x+door.nx*3.61,z:door.z+door.nz*3.61})
 const at=q&&dist(door,q)<8?q:door.place.site
 game.visit({...at,door:[door.x,door.z]})
 const valid=place.site.category==='mall'&&place.children.some(t=>t.floor===floor)
 enterShop(door,place,valid?floor:place.floor)
}
function leaveShop(){
 if(indoor?.personal){
  if(indoor.kind==='residence'){
   game.visit(approachHome(game.life.home))
   game.person.yaw+=Math.PI
   delete document.body.dataset.residence
   $('message').classList.remove('on')
  }
  $('retailExit').hidden=false
  document.body.dataset.ride='foot'
  indoor=null;clear();align()
  $('action').hidden=$('retail').hidden=true
  resume();sound.play('exit')
  return
 }
 const {place,floor}=indoor
 if(place.parent)return showRoom(place.parent,floor,place)
 const {nx,nz}=streetDoor
 const yaw=Math.atan2(nx,nz)
 const p=game.person,depth=(p.x-streetDoor.x)*nx+(p.z-streetDoor.z)*nz
 // Give the follow camera enough space behind the walker after crossing the threshold.
 if(depth<3.61){
  const q={x:p.x+(3.61-depth)*nx,z:p.z+(3.61-depth)*nz}
  if(game.clearPath(p,q)&&!game.city.obstacle(q.x,q.z,.49)&&!game.city.blocks(q.x,q.z,.49)&&
   game.cars.every(c=>dist(c,q)>2.6)&&game.traffic.every(c=>dist(c,q)>4))Object.assign(p,q)
 }
 game.person.yaw=yaw
 game.resetWalk()
 destination={...place.site,x:game.person.x,z:game.person.z}
 markProject(null,'place='+place.site.id)
 active=indoor=streetDoor=null
 $('retail').hidden=true
 $('action').hidden=true
 clear();align();resume()
 sound.play('exit')
}
// Load the existing same-origin demo only on an explicit play action.
// The city and its current investigation remain paused in this room.
function openArcade(){
 if(closed)return
 const dialog=$('arcade')
 const frame=document.createElement('iframe')
 frame.title=bg?'Aurelia · Скреч карти':'Aurelia · Scratch cards'
 frame.src='/dev/aurelia/?lang='+(bg?'bg':'en')
 frame.onload=()=>{
  const doc=frame.contentDocument
  if(!doc||!dialog.open)return
  doc.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!doc.querySelector('dialog[open]')){
    e.preventDefault()
    dialog.close()
   }
  })
 }
 clear();closed=true;audio()
 text('leaveArcade',bg?'← Към залата':'← Back to hall')
 text('arcadeInfo',bg?'Без реални пари':'No real money')
 dialog.append(frame)
 dialog.onclose=()=>{
  frame.remove()
  dialog.onclose=null
  clear();resume()
 }
 dialog.showModal()
}
$('leaveArcade').onclick=()=>$('arcade').close()

function useGate(gate){
 if(indoor?.personal){
  const kind=indoor.kind
  const talk=Math.hypot(indoor.x+2.64,indoor.z-6.57)<1.9
  if(kind==='bazaar'){
   if(gate?.type==='vendor'){
    leaveShop()
    panel('phone',{tab:'bread'})
   }else if(gate?.type==='exit')leaveShop()
  }else if(gate?.type==='board'||talk){
   leaveShop()
   panel('phone',{tab:kind==='station'?'car':kind==='clinic'?'clinic':talk?'mail':'desk'})
  }else if(gate?.type==='exit')leaveShop()
  return
 }
 if(gate?.type==='tenant')return showRoom(gate.tenant)
 if(gate?.type==='lift')return panel('tenants')
 if(gate?.type==='exit')return leaveShop()
 if(indoor.kind==='casino')return openArcade()
 if(indoor.kind==='mall')panel('tenants')
 else leaveShop()
}
function retailFrame(key,dt){
 if(indoor.route&&down('KeyQ','KeyC'))indoor.route=null
 indoor.look+=dt*2.35*(down('KeyQ')-down('KeyC'))
 if(indoor.kind==='residence')return homeFrame(key,dt)
 const crossed=moveInside(indoor,key,dt)
 if(crossed){useGate(crossed);return}
 const gate=nearGate(indoor)
 const office=indoor.personal
 const label=indoor.kind==='casino'?(gate?.type==='exit'?'Изход':bg?'Играй Aurelia':'Play Aurelia'):
  indoor.kind==='bazaar'?(gate?.type==='vendor'?'Говори с хлебаря':gate?.type==='exit'?'Изход':''):office?(gate?.type==='board'?'На гишето':
  Math.hypot(indoor.x+2.64,indoor.z-6.57)<1.9?'Разговор':gate?.type==='exit'?'Изход':''):gate?.type==='tenant'?'Влез · '+gate.tenant.name:gate?.type==='lift'?'Асансьор':''
 insideAction(label)
 sound.update(dt,'foot',indoor.speed,0,0,false)
 drawShop(indoor,tick)
}
$('retailExit').onclick=leaveShop
$('directory').onclick=()=>panel('tenants')

function enterStation(trip,key){
 game.encounter.reset()
 document.body.removeAttribute('data-pursuit')
 $('pursuit').hidden=$('targetCue').hidden=true
 hall=enterMetro(trip.path.a,trip.s-trip.path.length/2)
 // Continue a held turn through the doorway. Forward is now down the hall.
 hall.approach=Math.atan2(key.steer,key.go)
 $('train').hidden=true
 $('action').hidden=true
 previousAction=''
 game.resetWalk()
 streetHUD()
 document.body.removeAttribute('data-passage')
 document.body.removeAttribute('data-metro-door')
 drawMetro??=underground(view.renderer,reduced,game.person)
 document.body.removeAttribute('data-junction')
 document.body.dataset.ride='metro'
 $('underground').hidden=false
 $('message').classList.remove('on')
 sound.play('enter')
}
function walkOut(end,key){
 const {trip,x,z,yaw}=fromPlatform(end,-end.sign*(hall.x-axis))
 game.resetWalk()
 game.passage=trip
 Object.assign(game.person,{x,z,yaw,strideYaw:yaw})
 look=yaw-Math.atan2(key.steer,key.go)
 active=hall=null;dirty=true;tilt=orbit=0
 delete document.body.dataset.metroZone
 document.body.dataset.ride='foot'
 $('underground').hidden=true
 sound.play('exit')
}
function departure(station){
 if(!boardMetro(hall,station,reduced))return
 clear();resume()
 sound.play('bell')
}
function metroFrame(key,dt){
 if(!hall.ride)hall.look+=dt*2.35*(down('KeyQ')-down('KeyC'))
 if(hall.approach!=null){
  const force=Math.hypot(key.go,key.steer)
  if(force<.1||Math.abs(turn(hall.approach,Math.atan2(key.steer,key.go)))>.48)delete hall.approach
  else key={go:Math.min(force,1),steer:0,run:key.run}
 }
 const ticket=hall.ticket
 if(moveMetro(hall,key,dt)){
  clear();sound.play('stop')
  delete $('journey').dataset.stage
 }
 if(ticket!==hall.ticket)sound.play(hall.ticket==='issued'?'enter':'bell')
 const zone=metroZone(hall)
 if(document.body.dataset.metroZone!==zone)document.body.dataset.metroZone=zone
 $('train').hidden=!onIsland(hall)
 const {station,ride}=hall
 const frame=ride&&trainFrame(ride)
 if(!ride&&Math.abs(hall.z)>station.end-.61){
  walkOut(platformEnd(hall),key)
  return
 }
 text('stationName',station.name)
 text('stationInfo',ride?'Пътуване с метро':platformGuide(hall))
 const validated=hall.ticket==='inside'
 $('ticket').hidden=!(validated||hall.ticket==='issued')
 text('ticket',bg?validated?'Билет ✓':'Билет':validated?'Ticket ✓':'Ticket')
 text('hint',onIsland(hall)?'WASD  Разходка　 Плъзни за оглед　 E  Качи се　 Esc  Пауза':'WASD  Върви　 Q / C  Оглед　 Esc  Пауза')
 $('journey').hidden=!ride
 $('underground').classList.toggle('moving',!!ride)
 if(ride){
  if($('journey').dataset.stage!==frame.stage){
   $('journey').dataset.stage=frame.stage
   if(frame.stage==='stop'||frame.stage==='exit')sound.play('bell')
  }
  const action=bg?{board:'Качване',travel:'Следваща спирка',stop:'Междинна спирка',exit:'Слизане'}:
   {board:'Boarding',travel:'Next stop',stop:'Intermediate stop',exit:'Getting off'}
  text('arriving',action[frame.stage]+' · '+t(frame.stage==='board'?station.name:frame.next.name))
  text('journeyRoute',[ride.from,...ride.stops].map(s=>t(s.name)).join('  →  '))
  const progress=ride.elapsed/ride.duration
  $('journeyTime').value=progress
  $('journey').style.setProperty('--fade',frame.dim)
 }
 sound.update(dt,ride?'tram':'foot',ride?15:hall.speed,0,0,false)
 drawMetro(hall,tick,frame)
}
$('train').onclick=()=>{if(hall&&onIsland(hall))panel('train')}
function switchView(){
 highView=!highView
 store.set('highView',highView?'1':'0')
 dirty=true
}
$('camera').onclick=switchView
let phone,game,view,map,findPlace,mode='menu',look=0,tilt=0,drag=null,orbit=0,dirty=true,muted=store.get('silent')==='1'
let toastTimer,tick=0,closed=false
let dusk=store.get('lighting')==='sunset'
const fps=frameCounter(),meter=$('frameMeter')
meter.hidden=(new URLSearchParams(location.search).get('fps')??store.get('fps'))!=='1'
let quality=['high','light'].includes(store.get('graphics'))?store.get('graphics'):'auto'
let rainy=store.get('rain')==='on',financeError=false,nearest=null,active=null
const visited=new Set()
const tags=siteLabels($('beacons'),openSite,$('receipt'))
const card=streetCard($('receipt'),openSite,atSite)
let preferredRecord
const pedals=new Pedals(),keys=new Set(),stick={x:0,y:0,id:null}
function notify(key,value){
 const suffix=(key==='snack'||key==='espresso')&&value?'  +'+value+' здраве':key==='arrived'?' · '+value:key==='dog'&&value?' · '+value+'/'+game.dogs.length:''
 if(key==='wheelie'||key==='bikeJump'){
  const best=Number(store.get(key))
  if(value>best)store.set(key,String(value))
  text('message',(key==='wheelie'?'Задна гума':'Скок')+' · '+metres(value)+(value>best?' · Рекорд!':''))
 }else if(key==='finish'||key==='bikeFinish'){
  const record=key==='finish'?'parkSprint':'bikeSprint'
  const best=Number(store.get(record))
  if(!best||value<best)store.set(record,String(value))
  text('message',(!best||value<best?'Личен рекорд':'Финал')+' · '+seconds(value))
 }else text('message',say(key)+suffix)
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
function controls(){
 $('job').ariaLabel='Разгледай публичните финанси (I)'
 const done=progress(store.get('fieldwork'))
 const next=tours.find(t=>!done.has(t.id))
 text('headline',next?'Репортер · '+next.name+'  /  '+next.topic:'София · Район „Люлин“')
 text('lead',next?next.lead+' Спри в синия кръг за снимка и провери обществената поръчка по документи.':'Всички проверки са готови! Избери нов маршрут от картата или повтори любимия си репортаж.')
 text('reportStart',view?(next?done.size?'Продължи проверките  →':'Започни проверка  →':'Всички проверки  →'):'Зареждане…')
 for(const [id,title] of Object.entries({how:'Как се играе',pause:'Пауза',atlas:'Карта',camera:'Висока камера (V)',radar:bg?'Карта на плащанията и метрото':'Payment and metro map',close:'Затвори',gas:'Газ',reverse:'Задръж за спиране и заден ход',honk:'Клаксон'})){
  $(id).ariaLabel=title;$(id).title=title
 }
}
controls()
function audio(){
 if(!muted&&(mode==='play'||mode==='prologue')&&!closed){if(!sound.enable(true))muted=true}
 else sound.enable(false)
 phone?.listen({sound:!muted,playing:mode==='play'&&!closed})
 $('mute').innerHTML=`<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z${muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14'}"/></svg>`
 $('mute').ariaLabel=muted?'Включи звука':'Спри звука'
 $('mute').title=$('mute').ariaLabel
}
$('mute').onclick=()=>{muted=!muted;store.set('silent',muted?'1':'0');audio()}
function clear(){
 drag=null;stick.id=null;stick.x=stick.y=0;keys.clear();pedals.clear()
 document.querySelectorAll('.touch .held').forEach(el=>el.classList.remove('held'))
 $('stick').firstElementChild.style.transform=''
}
function align(){
 look=game.player.yaw;tilt=0;orbit=0;dirty=true
}
let unmount
function resume(){
 unmount?.();unmount=null
 $('panel').close();closed=false
 if(game){dirty=true;audio()}
 lastTime=performance.now()
}
function navigate(){
 if(game.ride===game.tram){game.tram.speed=0;game.leave();align()}
 resume()
}
function openSite(site,record){
 if(!site)return
 if(record?.archiveKey){panel('records',{key:record.archiveKey});return}
 const item=record||(site.items.length===1&&site.items[0].kind!=='ledger'?site.items[0]:null)
 panel('spending',{site,item})
}
function navigationURL(){
 const url=new URL(location.href)
 for(const key of ['project','site','place','stats','layer','point','stop','explore','permit','line','inside','floor','records','missions','phone'])url.searchParams.delete(key)
 return url
}
function markProject(item,query){
 const url=navigationURL()
 if(item?.archiveKey)url.searchParams.set('records',item.archiveKey)
 else if(item)url.searchParams.set('project',item.id)
 if(query)for(const [k,v] of new URLSearchParams(query))url.searchParams.set(k,v)
 history.replaceState(null,'',url)
}
function pursuitBlocksTravel(){
 if(!game.encounter.wanted)return false
 if(closed)resume()
 notify('noTravel')
 return true
}
let viewingFacade=null
function atSite(site,item,lookAround=false){
 if(pursuitBlocksTravel())return
 if(site?.hall&&['c-317967-context','b77'].includes(item?.id))site=site.hall
 if(!site?.visit)return
 destination=null;active=site;preferredRecord=item
 game.visit(site.visit)
 // On a narrow display let the visitor see the building after reading
 // its dossier. Bring the receipt back on moving or opening the fold.
 const receipt=$('receipt'),fold=lookAround&&(innerWidth<=600||innerHeight<480)
 if(receipt.classList.contains('folded')!==fold)receipt.querySelector('[data-fold]').click()
 viewingFacade=fold?{x:game.person.x,z:game.person.z,site}:null
 align();tilt=site.outline ? .025 : site.visit.tilt
 markProject(item)
 $('message').classList.remove('on')
 resume()
}
function routeSite(site,item){
 if(site?.hall&&['c-317967-context','b77'].includes(item?.id))site=site.hall
 if(!site?.pin)return
 destination=null;active=site
 preferredRecord=item
 markProject(item)
 game.nav={...site.pin,place:{en:site.place,bg:site.place},site}
 navigate()
}
function startWalk(shop,share=true){
 if(pursuitBlocksTravel())return
 active=null
 if(mode==='menu')enterCity()
 // A personal return point must not become a destination for the next life.
 markProject(null,share?new URLSearchParams({place:shop.id}):null)
 destination=approach(shop,game.city.data.shops)
 game.visit(destination)
 align();tilt=destination.tilt??-.135
 if(destination.heading!=null)look=game.person.yaw=destination.heading
 if(shop.brand==='Metro')tilt=0
 // Open the street panorama unobstructed. The live sums return on the
 // first few steps, or immediately if the player unfolds the receipt.
 if(shop.brand==='Metro'||shop.category==='casino'||shop.category==='street'&&shop.id!=='hall-56'){
  const receipt=$('receipt')
  if(!receipt.classList.contains('folded')){
   receipt.querySelector('[data-fold]').click()
   viewingFacade={x:game.person.x,z:game.person.z,metro:shop.brand==='Metro'}
  }
 }
 $('message').classList.remove('on')
 resume()
}
function directory(html,gameOn){
 const shops=[...walks].sort((a,b)=>dist(a,game.player)-dist(b,game.player))
 const search='Име, номер на блок, улица или услуга'
 const help='До всяка точка в Западен парк има BMX. От Западна порта се състезаваш пеша или с колело. За магазините избери „Влез“. Интериорите са игрови.'
 const popular=['Западен парк','Fantastico','Lidl','BILLA','West Mall','Метро','Aurelia']
 html.innerHTML=`<p>${help}</p>
  <input type="search" id="shopSearch" autocomplete="off" placeholder="${search}" aria-label="${search}" aria-controls="shopList">
  <div class="filters">${popular.map(name=>`<button aria-pressed="false" data-brand="${name}">${name}</button>`).join('')}</div>
  <div class="scope"><select id="category" aria-label="Категория">
  <option value="">Всички места</option>${Object.entries(categories).map(([id,label])=>`<option value="${id}">${label[bg?1:0]}</option>`).join('')}</select>
  <span id="results" role="status"></span></div>
  <div id="shopList"></div>`
 const input=$('shopSearch'),list=$('shopList')
 const visit='Виж на място',route='Маршрут'
 const category=$('category')
 const terms=shops.map(shopTerms)
 function show(offset=0){
  const raw=input.value.trim().toLowerCase()
  for(const button of html.querySelectorAll('[data-brand]'))button.setAttribute('aria-pressed',String(raw===button.dataset.brand.toLowerCase()))
  const match=shopMatcher(raw)
  const matches=shops.filter((s,i)=>(!category.value||categoryOf(s)===category.value)&&match(s,terms[i]))
  if(category.value==='park'||raw==='западен парк')matches.sort((a,b)=>
   Number(b.id==='west-park')-Number(a.id==='west-park')||Number(b.category==='park')-Number(a.category==='park'))
  // A block number should open the block before nearby businesses.
  if(/^(?:(?:бл\.?|блок|block)\s*)?\d+[а-яa-z]?$/i.test(raw)){
   matches.sort((a,b)=>Number(b.category==='block')-Number(a.category==='block'))
  }
  if(!offset){list.replaceChildren();list.scrollTop=0}
  text('results',matches.length===1?'1 място':matches.length+' места')
  if(!matches.length)text('shopList','Няма такова място')
  const end=offset+28
  for(const s of matches.slice(offset,end)){
   const item=document.createElement('div')
   const label=bg?s.bg:s.en||s.bg
   const [brand,...address]=label.split(' · ')
   const title=document.createElement('div'),name=document.createElement('b'),street=document.createElement('div')
   name.textContent=s.category==='park'?address[0]:brand
   street.textContent=s.category==='park'?brand:address.join(' · ')
   const source=document.createElement('a')
   source.href=s.source;source.target='_blank';source.rel='noopener noreferrer'
   source.textContent='Източник ↗'
   source.ariaLabel=(bg?'Източник за ':'Source for ')+label
   const distance=document.createElement('small')
   distance.textContent=Math.round(dist(s,game.player))+' м · '
   title.append(name,street,distance,source)
   if(s.directory){
    const directory=document.createElement('a')
    directory.href=s.directory;directory.target='_blank';directory.rel='noopener noreferrer'
    directory.textContent=bg?'Пазари Запад ↗':'Market directory ↗'
    title.append(document.createElement('br'),directory)
   }
   if(s.panorama||s.generic){
    const compare=document.createElement('a')
    compare.href=s.panorama||streetView(game.city.data.origin,s,Math.atan2(s.door[0]-s.x,s.door[1]-s.z));compare.target='_blank';compare.rel='noopener noreferrer'
    compare.textContent='Сравни със Street View ↗'
    title.append(document.createElement('br'),compare)
   }
   const kind=document.createElement('span')
   kind.className='representation'
   kind.textContent=s.category==='park'?(s.id==='west-park'?'Спринт пеша или с BMX':s.id==='park-lake'?'BMX · Има участък през тревата':'Разходка и BMX'):s.category==='block'?'Жилищен блок':s.shelters?(bg?'Пазар на открито':'Open-air market'):s.pinOnly?'Само на картата':
    s.indoor||s.mall?'Общ вход':
    s.category==='casino'?(bg?'Игрална зала · Демо':'Arcade · Demo'):s.category==='school'?'Училищен двор':s.category==='street'?'Улична гледка':s.brand==='Metro'?'Вход на метрото':
    s.canopy?'Бензиностанция':s.generic?(bg?'Тип обект по карта':'Mapped shop type'):'Моделирана фасада'
   title.append(kind)
   const actions=document.createElement('div')
   const go=document.createElement('button')
   go.className='pill';go.textContent=s.category==='park'?'Отиди':s.pinOnly?'Наблизо':s.indoor||s.mall?'До входа':visit;go.dataset.visit=s.id
   go.ariaLabel=t(go.textContent)+' · '+label
   go.onclick=()=>startWalk(s)
   const place=retail.places.get(s.id)
   if(place){
    const enter=document.createElement('button')
    enter.className='pill';enter.textContent='Влез';enter.dataset.enter=s.id
    enter.ariaLabel=t('Влез')+' · '+label
    enter.onclick=()=>visitInside(place)
    actions.append(enter)
    go.className=''
   }
   actions.append(go)
   if(gameOn){
    const pin=document.createElement('button')
    pin.textContent=route;pin.dataset.route=s.id;pin.ariaLabel=t(route)+' · '+label
    pin.onclick=()=>{game.nav={x:s.x,z:s.z,place:s};navigate()}
    actions.append(pin)
   }
   item.append(title,actions)
   list.append(item)
  }
  if(end<matches.length){
   const more=document.createElement('button')
   more.className='pill';more.textContent='Покажи още'
   more.onclick=()=>{
    const old=list.lastElementChild.previousElementSibling
    more.remove();show(end);old.nextElementSibling?.querySelector('a')?.focus({preventScroll:true})
   }
   list.append(more)
  }
 }
 for(const button of html.querySelectorAll('[data-brand]'))button.onclick=()=>{
  input.value=button.getAttribute('aria-pressed')==='true'?'':button.dataset.brand
  category.value=input.value==='Западен парк'?'park':''
  show()
 }
 category.onchange=()=>show()
 input.oninput=()=>{
  if(category.value==='park'&&input.value!=='Западен парк')category.value=''
  show()
 }
 input.onkeydown=e=>{
  if(e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();list.querySelector('button')?.focus()}
 }
 show()
}
function visitPoint(p,query=''){
 if(pursuitBlocksTravel())return
 const city=game.city
 const site=p.amount&&game.sites.find(s=>s.id===p.id&&s.visit)
 if(site){atSite(site);return true}
 const transit=city.transit.get(p.url)
 const park=p.url?.includes('/way/')&&city.playgroundViews?.find(q=>q.id===Number(p.url.split('/').at(-1)))
 const target=transit||(park?{point:park}:null)
 const arrived=target?arrive(game,target):game.teleport(mapping([p.lat,p.lon],city.data.origin),look)
 if(!arrived)return false
 active=null;destination={...game.person,bg:transit?.bg||p.name,stop:transit&&p.ref?p:null}
 if(!query&&transit&&!p.station&&p.ref)query='stop='+p.ref
 markProject(null,query);align()
 if(transit)tilt=-.15
 resume();notify('here')
 return true
}
function travelLine(route,index){
 if(pursuitBlocksTravel())return
 if(!board(game,route,index))return
 destination=active=null
 markProject(null,new URLSearchParams({line:route.id,stop:route.stops[index].code}))
 align();resume()
}
function visitPlan(plan){
 if(pursuitBlocksTravel())return
 if(!approachPlan(game,plan))return
 destination={...game.person,bg:plan.name,plan}
 active=null
 markProject(null,new URLSearchParams({permit:plan.id}))
 align();tilt=plan.started?-.235:-.12;resume()
}
function files(html,page){
 // Keep the historical archive and search off the game startup path.
 let live=true
 text('heading',page.missions||page.task?'На терен':'Строежи и сделки')
 html.innerHTML='<p role="status">Зареждане на документите…</p>'
 import('./records.js?v=links51').then(async mod=>{
  const data=await mod.records()
  if(!live)return
  mod.mountFiles(html,data,game,page,{
   store,resume,award:task=>phone.book.award('mission'+task.id,'Проверка · '+task.name,90,35),heading:title=>text('heading',title),
   address:(key,value)=>markProject(null,new URLSearchParams({[key]:value})),
   plan:visitPlan,visit:atSite,route:routeSite,openPlan:plan=>panel('plan',{plan}),
   map:()=>panel('map',{plans:true}),site:openSite,
   preview:(task,site)=>map.preview(assignment(task,site,game.city).goal),
   begin(task,site,jump){
    if(jump&&pursuitBlocksTravel())return
    active=site;destination=null;preferredRecord=null
    const {start,goal}=assignment(task,site,game.city)
    if(jump){game.visit(start);align();tilt=start.tilt??-.11}
    game.nav=goal
    markProject(null,'missions='+task.id)
    navigate()
   },
   stop(){if(game.nav?.field)game.nav=null;markProject(null);resume()}
  })
 }).catch(err=>{
  if(!live)return
  console.error('Field archive',err)
  html.innerHTML='<p>Документите не се заредиха. Можеш да продължиш разходката.</p><button class="pill">Опитай отново</button>'
  html.querySelector('button').onclick=()=>panel('records',page)
 })
 return ()=>{live=false}
}
// Keep the same choice available inside the station and at home.
function graphicsSettings(sheet){
 sheet.querySelector('.actions').insertAdjacentHTML('beforebegin',`<div class="quality"><label for="quality">Графика</label>
    <select id="quality">
     <option value="auto">Автоматично</option>
     <option value="high">Висока детайлност</option>
     <option value="light">За по-слаби устройства</option>
    </select>
   </div><label class="quality" for="fpsToggle">${bg?'Показвай FPS на миникартата':'Show FPS on the minimap'}
    <input id="fpsToggle" type="checkbox" ${meter.hidden?'':'checked'}>
   </label><p><a href="./models/credits.html" rel="noopener" target="_blank">${bg?'Модели и движения · Автори и лицензи':'Models and motion · Credits and licenses'}</a></p>`)
 $('fpsToggle').onchange=e=>{
  meter.hidden=!e.target.checked
  store.set('fps',meter.hidden?'0':'1')
  fps.reset()
  meter.textContent=''
 }
 $('quality').value=quality
 $('quality').onchange=e=>{
  quality=e.target.value
  store.set('graphics',quality)
  view.qualityMode(quality)
 }
}

function panel(which,page={}){
 if(game?.encounter.over)return
 unmount?.();unmount=null
 if(!which){resume();return}
 clear();closed=true;audio()
 const dialog=$('panel')
 const html=$('sheet')
 const gameOn=mode==='play'
 const button=(key,bul,primary=false)=>`<button class="${primary?'primary':'pill'}" data-do="${key}">${bul}</button>`
 const row=(name,value)=>`<div class="row"><span>${name}</span><b>${value}</b></div>`
 const cancel=button('resume',gameOn?'Продължи':bg?'Ясно':'Got it',true)
 const shuttle=button('van','Повикай буса')+button('tram','Карай трамвай 8')
 const help='Как се играе'
 dialog.classList.toggle('map',which==='map')
 dialog.classList.toggle('directory',which==='shops')
 dialog.classList.toggle('budget',which==='spending'||which==='metroMoney'||which==='records')
 dialog.classList.toggle('newsroom',which==='phone')
 if(which==='phone'){
  html.replaceChildren()
  phone.show(html,page)
 }else if(which==='records'){
  unmount=files(html,page)
 }else if(which==='tenants'&&indoor){
  text('heading',(indoor.place.parent||indoor.place).name)
  directoryPanel(html,indoor,showRoom)
 }else if(which==='pause'&&indoor){
  text('heading',indoor.place.name)
  if(indoor.kind==='residence'){
   indoor.route=null
   if(indoor.first){
    const help=bg?'Разгледай стаите. Плъзни по екрана за оглед. Говори с мама, погледни разследванията на бюрото или си почини в спалнята. Когато си готов, мини през кафявата входна врата или избери „Към изхода“ (F). Движението спира автоматичното ходене.':
     'Explore the rooms. Drag to look around. Talk to Mum, review your investigations at the desk or rest in the bedroom. Walk through the brown front door when ready, or choose “Walk to exit” (F). Move to take back control.'
    html.innerHTML='<p>'+help+'</p><div class="actions">'+cancel+'</div>'
   }else html.innerHTML='<p>Мама те чака на третия етаж. Влез в асансьора и застани в средата или поеми по стълбите вляво от входа. За връщане слез до партера и излез през двойната врата.</p><div class="actions">'+cancel+'</div>'
   graphicsSettings(html)
  }else html.innerHTML='<p>Движи се със стрелките или джойстика. За изход мини през вратите или използвай бутона. Интериорите са игрова възстановка.</p><div class="actions">'+cancel+
   ($('directory').hidden?'':button('tenants',$('directory').textContent))+button('outside','Изход')+'</div>'
 }else if(which==='train'){
  text('heading','Пътувай с метрото')
  stationMenu(html,hall,stations,departure,metroDossier?()=>panel('metroMoney'):null,bg)
 }else if(which==='metroMoney'){
  text('heading','Разширение на метрото')
  html.replaceChildren()
  renderFinance(html,metroDossier,true)
 }else if(which==='pause'&&hall){
  text('heading','Метро · '+hall.station.name)
  html.innerHTML='<p>Мини покрай касата за безплатен билет в играта. Турникетът се отваря, когато го доближиш. Стъпи на ескалатора или избери стълбите. От перона можеш да пътуваш или да се върнеш през някой от двата вестибюла. Два изхода на „Сливница“ и подземните пространства са игрова възстановка.</p><div class="actions">'+cancel+
   (hall.ride?'':(onIsland(hall)?button('train','Пътувай'):'')+(metroDossier?button('metroMoney','€ Досие за метрото'):''))+'</div>'
  graphicsSettings(html)
 }else if(which==='journeys'){
  text('heading','Градски транспорт')
  journeys(html,game,map,travelLine,visitPoint,page.from)
 }else if(which==='plan'){
  text('heading',page.plan.started?'Открита строителна площадка':page.plan.parcel?'Разрешение за строеж':'Обект в строеж')
  planCard(html,page.plan,visitPlan,()=>panel('map',{plans:true}))
  if(page.plan.hall){
   const hall=document.createElement('button')
   hall.className='primary';hall.textContent='Договор и анекси · 56. СУ'
   hall.onclick=()=>panel('records',{key:'c109553'})
   html.querySelector('.actions').prepend(hall)
  }
  if(page.plan.parcel==='68134.4360.425'){
   const park=document.createElement('button')
   park.className='pill';park.textContent='Договор за парка'
   park.onclick=()=>panel('records',{key:'c222662'})
   html.querySelector('.actions').append(park)
  }
 }else if(which==='spending'){
  text('heading',page.item?'Досие':page.site?.place||'Публични финанси')
  html.replaceChildren()
  if(!page.site&&!page.list&&!financeError&&(!page.missing||ids[page.requested]?.month)){
   const wrap=document.createElement('div')
   if(game.sites.some(s=>s.funding)){
    const buildings=document.createElement('button')
    buildings.className='pill funding-list'
    buildings.textContent='Сгради с договори и финансиране  ›'
    buildings.onclick=()=>panel('spending',{list:true,level:'buildings'})
    html.append(buildings)
   }
   html.insertAdjacentHTML('beforeend',button('records','Строежи и сделки'))
   html.insertAdjacentHTML('beforeend',button('payments','Следи преводи и фирми'))
   html.append(wrap)
   const params=new URLSearchParams({view:page.view||'overview',layer:page.layer||'funds'})
   if(page.requested)params.set('transfer',page.requested)
   unmount=mountPulse(wrap,params,{
    sites:()=>panel('spending',{list:true}),travel:visitPoint,
    site:id=>{
     const item=lookup(game.sites.flatMap(s=>s.items),id)
     const site=game.sites.find(s=>s.id===item?.site)
     if(site)panel('spending',{site,item,requested:id})
    }
   })
  }else{
   spending({game,bg,open:p=>panel('spending',p),go:(s,item)=>atSite(s,item,true),route:routeSite,visited,error:financeError})(html,page)
   if(page.site){
    const follow=document.createElement('button')
    follow.className='pill nd-from-site'
    const id=page.requested||page.item?.id
    const single=id&&Object.hasOwn(ids,id)
    follow.textContent=single?'Следи и запази документа  ›':'Телефон · проследи обекта  ›'
    follow.onclick=()=>single?phone.open(id):phone.bySite(page.site)
    html.prepend(follow)
   }
   if(onGround(page.site)){
    const history=document.createElement('button')
    history.className='pill field-history'
    history.textContent='Договори на района за този обект  ›'
    history.onclick=()=>panel('records',{site:page.site})
    const follow=html.querySelector('.nd-from-site')
    if(follow&&!page.requested&&!page.item){
     const bar=document.createElement('div')
     bar.className='nd-site-nav'
     history.title=history.textContent
     history.textContent='Договори  ›'
     follow.textContent='Следи обекта  ›'
     bar.append(history,follow)
     html.prepend(bar)
    }else html.prepend(history)
    const task=atLocation(page.site)
    if(task){
     const lead=document.createElement('button')
     lead.className='field-lead'
     lead.textContent='На терен · '+task.topic+'  ›'
     lead.onclick=()=>panel('records',{task})
     const transfers=html.querySelector('.statement-list')
     if(transfers)transfers.after(lead)
     else (history.closest(".nd-site-nav")||history).after(lead)
    }
   }
  }
 }else if(which==='shops'){
  text('heading','Разгледай Люлин')
  directory(html,gameOn)
 }else if(which==='paid'){
  text('heading',bg?'Къде е платено?':'Where did the money go?')
  if(!dialog.open)dialog.showModal()
  paidPanel(html,game,map,walks,{bg,latin,atSite,openSite,startWalk,all:()=>panel('map')})
 }else if(which==='map'){
  text('heading','Люлин City')
  const p=game.player
  const road=game.city.street(p.x,p.z,true)
  const prompt='Парк, блок, улица или спирка'
  html.innerHTML=`<div class="location"><span id="current"></span>
    <a id="satellite" href="${satellite(game.city.data.origin,p)}" target="_blank" rel="noopener noreferrer">Сателит ↗</a>
    <a id="pano" href="${streetView(game.city.data.origin,p,look)}" target="_blank" rel="noopener noreferrer">Панорама ↗</a></div>
   <div class="finder">${button('shops','Места')}<input type="search" id="findPlace" autocomplete="off" placeholder="${prompt}" aria-label="${prompt}" aria-controls="matches"><div id="matches" aria-live="polite" hidden></div></div>
   <div id="mapModes" role="group" aria-label="Действие върху картата">
    <button data-map-mode="jump" aria-pressed="true">Телепорт</button>
    <button data-map-mode="route" aria-pressed="false">Маршрут</button>
    <button data-map-mode="inspect" aria-pressed="false">Досиета</button>
    <button data-map-mode="plans" aria-pressed="false">Строежи</button>
   </div>
   <div id="parkMap">
    <button data-do="paid">€ ${bg?'Платено':'Payments'}</button>
    <button id="cityView" aria-pressed="false" aria-controls="atlasMap">3D изглед</button>
    <button id="parkToggle"></button><button id="gateJump">Западна порта ↗</button>
    <div id="skylineControls" hidden>
     <select aria-label="Изглед към място" id="skylinePlace"></select>
     <button aria-label="Отдалечи">−</button><button aria-label="Приближи">+</button>
     <button aria-label="Завърти на 90 градуса">↻</button>
    </div>
   </div>
   <canvas id="atlasMap" width="1600" height="1280" aria-label="Карта на Люлин. Избери точка или потърси място по име."></canvas>
   <p id="mapHelp" role="status"></p>
   <div id="constructionList" hidden></div>
   <div class="actions">${cancel}${button('journeys','Градски транспорт')}${button('spending','Публични финанси')+button('layers','Тематични карти')+(game.nav?button('route','Изчисти целта'):'')}${shuttle}</div>`
  const here=game.city.data.park.contains(p.x,p.z)
  html.querySelector('.actions').insertAdjacentHTML('afterbegin',button('records','Строежи и сделки')+button('missions','Мисии'))
  text('current',here?'Западен парк':streetName(road))
  const plan=game.sites.find(s=>s.outline&&s.pin)
  if(plan){
   const b=document.createElement('button')
   b.textContent='Контур по проект · '+plan.place
   b.className='pill plan-link'
   b.onclick=()=>openSite(plan)
   html.querySelector('.actions').append(b)
  }
  const chart=$('atlasMap')
  if(!dialog.open)dialog.showModal()
  let extended=here,skyline=null
  const toggle=$('cityView'),toolbar=$('skylineControls')
  const redraw=()=>{
   if(skyline)return skyline.draw(action)
   text('parkToggle',extended?'Само Люлин':'+ Западен парк')
   map.large(chart,{extended,plans:action==='plans'})
  }
  $('parkToggle').onclick=()=>{extended=!extended;redraw()}
  $('gateJump').onclick=()=>startWalk(game.city.data.park.visits[0])
  let action='jump'
  redraw()
  const tips={
   jump:'Посочи място или избери резултат от търсенето. Ще се озовеш пеша на най-близкото свободно място.',
   route:'Избери цел за маршрут. Б е бусът, 8 е трамваят, сърцата са кучета, а зелените квадрати са магазини.',
   plans:'Червено · разрешение по имот. Оранжево · открита площадка или строеж по карта. Избери точка за документите и източника.',
   inspect:'Избери цветна точка за документи и плащания. Жълто — има превод, оранжево — договор или план, червено — за проверка.'
  }
  const help=()=>{
   text('mapHelp',skyline?'Плъзни за оглед или използвай стрелките. '+({
    jump:'Докосни блок или улица за телепорт.',
    route:'Избери цел за маршрут.',
    inspect:'Избери точка или оцветен покрив. Жълто — плащане, оранжево — договор или план, червено — за проверка.',
    plans:tips.plans
   })[action]:tips[action])
   if(!skyline)return
   const osm=document.createElement('a')
   osm.href='https://www.openstreetmap.org/copyright'
   osm.target='_blank';osm.rel='noopener noreferrer';osm.textContent='© OpenStreetMap'
   const note=document.createElement('a')
   note.href='https://urbandata.sofia.bg/dataset/buildings-gross-floor-area-800-m'
   note.target='_blank';note.rel='noopener noreferrer';note.textContent='Софияплан, 2019 г. ↗'
   $('mapHelp').append(document.createElement('br'),osm,' · ',note,document.createElement('br'),'Част от височините и цветовете са приблизителни.')
  }
  help()
  unmount=()=>{
   skyline?.close()
   const url=new URL(location.href)
   if(url.searchParams.get('view')==='city'){
    url.searchParams.delete('view')
    history.replaceState(null,'',url)
   }
  }
  toggle.onclick=async()=>{
   toggle.disabled=true
   try{
    if(skyline){skyline.close();skyline=null}
    else{
     const {birdseye}=await import('./birdseye.js?v=links51')
     if(!chart.isConnected||!dialog.open)return
     skyline=birdseye(game,chart,toolbar,select)
    }
    redraw()
    help()
   }catch(error){
    console.error(error)
    skyline?.close();skyline=null
    redraw()
    text('mapHelp','3D изгледът не се зареди. Можеш да използваш обикновената карта.')
   }finally{
    toolbar.hidden=!skyline
    if(chart.isConnected){
     $('parkToggle').hidden=$('gateJump').hidden=!!skyline
     toggle.setAttribute('aria-pressed',String(!!skyline))
     toggle.textContent=skyline?'2D карта':'3D изглед'
     toggle.disabled=false
    }
   }
  }
  const input=$('findPlace'),results=$('matches')
  for(const control of $('mapModes').children)control.onclick=()=>{
   action=control.dataset.mapMode
   for(const b of $('mapModes').children)b.setAttribute('aria-pressed',String(b===control))
   results.hidden=true
   input.disabled=['inspect','plans'].includes(action)
   const list=$('constructionList')
   list.hidden=action!=='plans'
   redraw()
   if(!list.hidden&&!list.childElementCount){
    const select=document.createElement('select')
    select.ariaLabel='Избери имот или контур'
    select.append(new Option('Избери обект · '+game.city.plans.length,''))
    for(const plan of game.city.plans)select.append(new Option(plan.parcel?plan.name+' · '+plan.parcel:
     plan.name+' · '+(game.city.street(plan.x,plan.z,true).name||'Люлин')+' · '+Math.round(dist(plan,p))+' м',plan.id))
    select.onchange=()=>{
     const plan=game.city.plans.find(s=>s.id===select.value)
     if(plan)panel('plan',{plan})
    }
    list.append(select)
   }
   input.value=''
   help()
  }
  if(page.plans)html.querySelector('[data-map-mode="plans"]').click()
  if(page.city)toggle.click()
  function select(point,site,place,selectedPlan){
   if(action==='plans'){
    if(skyline){
     if(selectedPlan)panel('plan',{plan:selectedPlan})
     else text('mapHelp','Избери червена или оранжева точка или ползвай списъка.')
     return
    }
    const plan=game.city.plans.filter(q=>dist(q,point)<Math.max(61,52000/chart.clientWidth)).sort((a,b)=>dist(a,point)-dist(b,point))[0]
    if(plan)panel('plan',{plan})
    else text('mapHelp','Избери червена или оранжева точка или ползвай списъка.')
    return
   }
   if(action==='inspect'){
    if(site)openSite(site,site.sportsHall?site.funding.primary.item:null)
    else text('mapHelp','Тук няма светеща точка. Избери цветен маркер или отвори „Публични финанси“.')
    return
   }
   if(action==='route'){
    if(site)return routeSite(site)
    if(!game.city.inside(point))return text('mapHelp','Избери цел в Люлин или в Западен парк.')
    game.nav={...game.city.clear(point,1),place}
    navigate()
    return
   }
   if(site?.visit)return atSite(site)
   if(place?.shop)return startWalk(place.shop)
   if(place?.source){
    if(!visitPoint(place.source))text('mapHelp','Няма свободно място до спирката.')
    return
   }
   if(pursuitBlocksTravel())return
   if(!game.teleport(point,look)){
    text('mapHelp','Не открих свободно място наблизо. Избери друга точка.')
    return
   }
   active=null
   destination=place?{...game.person,bg:place.bg}:null
   markProject(null)
   align()
   resume()
   notify('here')
  }
  chart.onclick=e=>{
   if(skyline)return
   const rect=chart.getBoundingClientRect()
   const {point,site,visit}=map.pick((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height,chart,action==='jump')
   if(visit&&(action==='jump'||action==='route'))select(visit,null,{bg:visit.bg,shop:visit})
   else if(action==='route'&&!game.city.inside(point))text('mapHelp','Избери цел в Люлин или в Западен парк.')
   else select(point,site)
  }
  input.oninput=()=>{
   results.replaceChildren()
   results.hidden=!input.value.trim()
   if(results.hidden)return
   findPlace??=makeIndex(game.city)
   const places=findPlace(input.value).slice(0,5)
   if(!places.length)text('matches','Няма съвпадение в района на играта')
   for(const place of places){
    const button=document.createElement('button')
    button.textContent=bg?place.bg:place.en||place.bg
    const metres=document.createElement('small')
    metres.textContent=Math.round(dist(p,place.point))+' м'
    button.append(metres)
    button.onclick=()=>select(place.point,null,place)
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
   [row('Ходене и бягане','Ляв стик'),row('Завой с кола','← / →'),row('Огледай се','Плъзни по екрана'),row('Газ','▲'),row('Спиране и заден ход','Задръж ▼ R'),row('Курс с пътник','Стани максимче')]:
   [row('Движение и шофиране','W A S D · ↑ ← ↓ →'),row('Спиране и заден ход','Задръж S или ↓'),row('Огледай се','Плъзни или Q / C'),row('Поглед назад при шофиране','Задръж X или огледалото'),row('Стани максимче · започни или откажи курс','T в лека кола'),row('Качи се или слез · кола, BMX и транспорт','E'),row('Бягай · Скочи или прескочи ограда','Shift · Space'),row('Ръчна спирачка в кола','Space'),row('Карта · Клаксон · Повикай буса','M · H · R'),row('Телефон · Разследване','Y · U'),row('Клек · Претъркулване · Защита','K · L · O'),row('Финанси · Близък обект','I · F'),row('Магазини и блокове','B'),row('Пауза','Esc')]
  html.innerHTML=`<p><b>Телефон</b> · От иконата горе отвори „Разходи“. Избери документ, натисни „Следи“ и го запази в редакцията. „Сигнали“ предлага задачи по истински преводи. В „Действия“ включи разследване за суми до теб. Точките, услугите и разговорите са игрови.</p><p>Докато вървиш, виждаш най-близкия обект и сумите по документи. Избери знак € за всички записи. Докосни светеща фасада за договора или финансирането на обекта. При училища и градини контурът обозначава сградите в двора. Жълто означава плащане, оранжево — договор или план, червено — данни за проверка. Можеш да караш всяка лека кола. Приближи се до паркиран автомобил или спри до изчакващ шофьор. Избери „Открадни колата“. Ако патрул види кражбата, тръгва след теб. От картата можеш и да повикаш буса.</p>
   ${controls.join('')}${row('Висок или близък изглед от трето лице',touch.matches?'Камера':'V')}<p>Отвори „Карта“ → „3D изглед“. Избери микрорайон и докосни блок за телепорт или задай маршрут. В „Досиета“ докосни точка или оцветен покрив за сумите и документите.</p>
   ${row('Мисии „На терен“',touch.matches?'Карта → Мисии':'N')}
   ${row('Снимка пеша · до паркирана кола „Снимай за ПЕДАЛ“',touch.matches?'Фотоапарат':'X')}
   ${row('Вдигни или свали чистачките',touch.matches?'Бутон до паркирана кола':'Z')}
   <p>До метрото се огледай за кола върху тротоара. Приближи се и избери „Вдигни чистачките“. Собственикът може да те снима с телефона си в играта. При кражба героят чупи страничното стъкло, отваря вратата и сяда зад волана.</p>
   <p>До паркирана кола избери „Снимай за ПЕДАЛ“. За обикновена снимка отвори „Телефон“ → „Кадри“ → „Снимай“. Ако някой се засили към телефона, отстъпи. Докосни миниатюрата, за да свалиш снимката. Всичко се случва в играта. Не се изпращат сигнали.</p>
   <p><b>Репортер</b> · Влез пеша в синия кръг. Когато спреш, играта заснема изгледа пред теб. Провери договора и отчета, отговори на въпроса и свали репортажа с кадъра. Можеш да повториш снимката. Камерата на телефона не се използва.</p>
   ${row('Строежи и сделки',touch.matches?'Карта → Строежи и сделки':'J')}
   <p>Докосни името на мисията горе вляво, за да я отвориш отново.</p>
   ${row('Велосипед в Западен парк',touch.matches?'BMX':'E')}
   ${row('Старт на спринт пеша или с BMX',touch.matches?'Старт':'Enter')}
   <p>Потърси тюркоазеното колело до всяка от шестте точки в парка. Избери BMX, за да го вземеш. От Западна порта можеш да се състезаваш до фонтаните. Времето с колело се пази отделно от спринта пеша.</p>
   <p>${touch.matches?'Плъзни джойстика напред за газ и назад за спиране. За по-бързо каране го изтегли докрай. Докосни „Скок“ или задръж „Задна гума“ в движение.':'W за педали, Shift за ускорение, A и D за завой, S за спиране, H за звънец. Натисни Space за скок или задръж G в движение за каране на задна гума.'} Слез, за да продължиш пеша. Колелото те чака там.</p>
   ${row('Удар с юмрук',touch.matches?'Бутон „Удар“':'G')}
   <p>Обърни се към минувач и го приближи. Натисни за един удар или задръж за серия срещу същия противник. Серията спира при пропуск или падане. Патрулите са отбелязани с „П“ на малката карта. Очевидец може да сигнализира на полицията. Пунктираният кръг показва мястото на издирването.</p>
   <p><b>Здраве</b> · Сърцето до картата показва твоето здраве. Над противника виждаш неговото. Отдръпни се при замах. При нула здраве героят загива. Следващият съсед поема разследването. Завършените проверки се запазват. Извън бой и преследване здравето ти започва да се възстановява след 10 секунди.</p>
   <p><b>Задържане</b> · Полицаят трябва да е до теб и да останеш на място 3 секунди. Помръдни или отвърни с удар, за да прекъснеш броенето. След арест се връщаш пред своя блок.</p>
   <p><b>Издирване</b> · Една звезда при нападение или кражба на кола пред патрул, две при удар по полицай, три при повален полицай или загинал минувач пред патрул. При загинал полицай получаваш четири звезди, а при втори в същото преследване — пет. Важи и при сблъсък с кола.</p>
   <p>Излез от полезрението на патрулите. Звездите ще пулсират, докато те търсят. Времето за укриване расте от 6 до 20 секунди.</p>
   <p><b>Щети</b> · При удар се огъват ламарини, пукат се стъкла и падат брони. До скоростта виждаш колко е повредена колата. При сериозни щети губиш мощност. За ремонт или изглед от купето отвори „Гараж“ в телефона. Можеш да събориш колчета, огради и части от зидове. „Възстанови града“ поправя щетите.</p>
   <p><b>Метро</b> · За да пресечеш отдолу, слез по стълбите и следвай жълтата линия. За влаковете завий при „М · Каси“. Билетът е безплатен в играта. Мини през турникет и слез по стълбите или с ескалатора. Стълбите в двата края на перона водят до свързани подлези. Следвай номерата на табелите до улицата. Подлезите са игрова възстановка.</p>
   <p><b>Магазини</b> · Върви към вратата или избери „Влез“ в „Места“ (B). В мола влез в магазин или смени етажа от „Магазини и етажи“. Интериорите са игрови.</p>
   <p>Реални улици и номера на блокове. Фасадите, движението и сигнализацията са игрова възстановка. Сравни с панорамата от картата. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap · ODbL</a></p>
   <details><summary>Източници за пейзажа</summary>
   <p>Осем допълнителни контура при 96. СУ и детски градини № 47, 55, 68 и 122 · <a href="https://github.com/microsoft/GlobalMLBuildingFootprints" target="_blank" rel="noopener">© Microsoft Global ML Building Footprints</a> · ODbL 1.0. Височините и фасадите са приблизителни.</p>
   <p><a href="?place=vladigerov-51">Бул. „Панчо Владигеров“ 51</a> · Контурът е от <a href="https://www.openstreetmap.org/way/914158154" target="_blank" rel="noopener">OpenStreetMap</a>. Виж панорамата в „Места“ → „Архитектура“ и <a href="https://www.oink.bg/biz/ekont_ofis_sofiya112619" target="_blank" rel="noopener">снимките при входа на Еконт</a>. Височините и фасадата към двора са приблизителни.</p>
   <p><a href="?place=school-40">40. СУ „Луи Пастьор“</a> · Дворът следва <a href="https://www.openstreetmap.org/way/17340273" target="_blank" rel="noopener">картата</a> и <a href="https://40-su.com/" target="_blank" rel="noopener">снимките на училището</a>. Кадрите са илюстрации. Договорът се отнася до училището, без да посочваме конкретно игрище.</p>
   <p><a href="?place=school-56">56. СУ „Проф. Константин Иречек“</a> · Оградата, входовете и <a href="?place=zlatoplast-56">паркингът на „Златопласт“</a> са по <a href="https://spasisofia.org/wp-content/uploads/2025/05/5-uchilishta-patna-bezopasnost.pdf#page=28" target="_blank" rel="noopener">план на района</a> и <a href="https://commons.wikimedia.org/wiki/File:56-th_high_school,_Sofia,_BG_(1).JPG" target="_blank" rel="noopener">архивна снимка</a>. <a href="?place=loop-56">Обръщалото на автобус 42</a> е до спирка 2397, на ул. „Търново“. <a href="?place=hall-56">Залата</a> следва <a href="https://citybuild.bg/news/parvata-ot-mnogofunkcionalnite-uchenicheski-sportni-zali-v-sofiya-se-izgrajda-v-rayon-lyulin-v-56-su" target="_blank" rel="noopener">публикувания проект</a>. Положението в двора и етапът са приблизителни. <a href="?records=c109553">Договор и анекси</a></p>
   <p><a href="?place=tarnovo-46">Ул. „Търново“ 46</a> · <a href="https://www.openstreetmap.org/way/642877460" target="_blank" rel="noopener">Блокът</a> и <a href="https://www.openstreetmap.org/node/13059297170" target="_blank" rel="noopener">къщата</a> са моделирани по карта. Цветовете и тротоарите са интерпретация. За <a href="?permit=68134.4357.560">откритата строителна площадка</a> виж протоколите в <a href="https://nag.sofia.bg/RegisterInfo/Info?url=trRURZ_5Rjg%3D" target="_blank" rel="noopener">НАГ</a>.</p>
   <p>Метрото · По снимки на „Метрополитен“ от <a href="https://www.metropolitan.bg/shema/galeriya-virtualna-razxodka/galeriya/liniya-1-snimki/lyulin" target="_blank" rel="noopener">„Люлин“</a>, <a href="https://www.metropolitan.bg/shema/galeriya-virtualna-razxodka/galeriya/liniya-1-snimki/slivnicza" target="_blank" rel="noopener">„Сливница“</a> и <a href="https://www.metropolitan.bg/shema/galeriya-virtualna-razxodka/galeriya/liniya-1-snimki/zapaden-park" target="_blank" rel="noopener">„Западен парк“</a>. 24 входа са по данни на OpenStreetMap. Две стълбища при „Сливница“ към „Обеля“ са добавени за играта. Връзките под земята, касите и ескалаторите са игрова възстановка. За пътуване следвай указателите на място.</p>
   <p>Между блоковете · Виж <a href="https://architexturez.net/file/block-69-2-jpg" target="_blank" rel="noopener">панелен блок в Люлин</a> и <a href="https://stolica.bg/raion-liulin/vhod-za-primer-v-stolichniya-kvartal-lyulin" target="_blank" rel="noopener">снимки на квартала</a>. Цветовете на отделните апартаменти, градинките пред входовете и част от дърветата са художествена възстановка.</p>
   <p>Тротоари · За участъците с известна настилка използваме <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>. За останалите се ориентираме по <a href="https://stolica.bg/raion-liulin/nad-8000-kv-m-trotoari-se-remontirat-v-stolichniya-lyulin" target="_blank" rel="noopener">снимки от Люлин</a>. Шахтите, кръпките и износването са игрови детайли. За ремонти и плащания виж документите към обекта.</p>
   <p>Западен парк · <a href="https://www.openstreetmap.org/way/179145803" target="_blank" rel="noopener">OpenStreetMap</a> и <a href="https://archinova.bg/winner/701" target="_blank" rel="noopener">„Западна порта“</a>. Дърветата, паркираните коли и част от мостчетата са игрова възстановка. Зеленият пунктир до езерото показва преминаване през тревата в играта.</p><p><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen Terrain Tiles</a> · Европейски релеф по данни на Copernicus, финансирани от ЕС (EU-DEM). Глобален релеф от U.S. Geological Survey (GMTED2010 и SRTM). Небе · <a href="https://polyhaven.com/a/kloppenheim_03" target="_blank" rel="noopener">Greg Zaal / Poly Haven, CC0</a>.</p></details><div class="actions">${cancel}</div>`
 }else{
  text('heading','Почивка')
  html.innerHTML=`<div class="small" id="resident"></div>
   <p id="address"></p>
   ${game.nav||game.encounter.wanted?'':button('block','Върни се пред блока')}
   ${row('Прегледани места',visited.size+' / '+game.sites.length)}
   ${row('Погалени кучета',game.dogs.filter(d=>d.met).length+' / 5')}
   ${row('Сблъсъци',game.hits)}
   <details class="parkBests"><summary>Лични рекорди · Западен парк и BMX</summary>
   ${[['Спринт пеша','parkSprint',seconds],['Велоспринт','bikeSprint',seconds],['Скок с BMX','bikeJump',metres],['Задна гума','wheelie',metres]]
     .map(([label,key,format])=>row(label,Number(store.get(key))>0?format(Number(store.get(key))):'—')).join('')}
   </details>
   <div class="quality"><label for="rain">Време</label>
    <select id="rain"><option value="rain">Дъжд</option><option value="clear">Ясно</option></select>
   </div>
   <div class="quality"><label for="lighting">Светлина</label>
    <select id="lighting">
     <option value="day">Дневна</option>
     <option value="sunset">Залез</option>
    </select>
   </div>
   <div class="actions">${cancel}${button('phone','Телефон и разходи')}${button('shops','Места')}${shuttle}${button('map','Карта')}${button('help',help)}
   ${button('missions','Мисии')}${button('records','Строежи и сделки')}${button('spending','Публични финанси')}${button('restart','Възстанови града')}${button('home','При буса')}
   <a class="pill" href="${atlasURL}">Публичен регистър ↗</a>
   <a class="pill" href="${$('back').href}">Проекти ↗</a></div>`
  text('resident',(bg?game.life.name:latin(game.life.name))+' · '+game.life.age+' г. · Живот '+game.life.number)
  text('address','Люлин, '+homeAddress(game.life,game.city))
  $('rain').value=rainy?'rain':'clear'
  $('rain').onchange=e=>{
   rainy=e.target.value==='rain';phone.local.weather=rainy?1:0;store.set('rain',rainy?'on':'off');view.rain(rainy)
  }
  $('lighting').value=dusk?'sunset':'day'
  $('lighting').onchange=e=>{
   store.set('lighting',e.target.value)
   dusk=e.target.value==='sunset';phone.local.hour=dusk?18:12
   view.lighting(dusk)
  }
  graphicsSettings(html)
 }
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
$('sheet').onclick=e=>{
 const key=e.target.closest('button')?.dataset.do
 if(!key)return
 if(indoor&&key==='outside'){leaveShop();return}
 if(indoor&&key==='tenants'){panel('tenants');return}
 if(hall&&key!=='resume'){panel(key);return}
 if(key==='phone'||key==='payments'){if(!phone)return;enterCity();panel('phone',{tab:key});return}
 if(key==='layers'){panel('spending',{view:'maps'});return}
 if(key==='resume'){resume();return}
 if(key==='block'){startWalk(game.life.home,false);return}
 if(key==='missions'||key==='records'){panel('records',{missions:key==='missions'});return}
 if(key==='help'||key==='journeys'||key==='map'||key==='paid'||key==='shops'||key==='spending'){panel(key);return}
 resume()
 if(['home','van','tram'].includes(key)&&pursuitBlocksTravel())return
 if(['home','restart','route'].includes(key)){
  destination=null;active=null
  markProject(null)
 }
 if(key==='route'){
  game.nav=null
  if(game.ride===game.tram){game.tram.speed=0;game.leave()}
 }else if(key==='restart'){
  game.restart()
  startLife('restart')
  return
 }
 else game.travel(key)
 align()
}
$('panel').oncancel=e=>{e.preventDefault();resume()}
$('close').onclick=resume
$('how').onclick=()=>panel('help')
$('shops').onclick=()=>panel('shops')
$('numbers').onclick=()=>{enterCity();panel('spending')}
$('projectStart').onclick=()=>{enterCity();panel('spending',{list:true})}
$('records').onclick=()=>{enterCity();panel('records')}
$('missions').onclick=()=>{enterCity();panel('records',{missions:true})}
$('reportStart').onclick=()=>startLife('report')
$('job').onclick=()=>game.nav?.field?panel('records',{task:game.nav.field}):panel('spending')
$('inspect').onclick=()=>openSite(nearest)
$('pause').onclick=()=>panel('pause')
$('radar').onclick=()=>panel('paid')
$('atlas').onclick=()=>panel('map')
function enterCity(){
 if(mode==='play')return
 mode='play';document.body.dataset.mode=mode
 $('hud').hidden=false;$('start').hidden=true
 align();tilt=destination?.tilt??0
 audio();lastTime=performance.now()
}
$('play').onclick=()=>startLife('walk')
let chapter,sceneTime=0,opening
function startLife(reason){
 if(!view||mode==='prologue')return
 clear()
 const fresh=reason==='death'||reason==='restart'
 const life=fresh?castLife(game):game.life
 chapter=reason
 active=nearest=preferredRecord=viewingFacade=null
 enterCity()
 enterHome(true)
 fightHUD()
 document.body.removeAttribute('data-story')
 if(fresh){
  for(const car of game.cars){car.claimed=car.wipers=false;car.brokenWindow=0}
  game.stories.newLife()
  $('lastShot').querySelector('canvas')?.remove()
 }
 sound.dialogue(null)
 text('lifeCount','Живот '+String(life.number).padStart(2,'0'))
 text('lifeIntro',fresh?'Сега си':'Ти си')
 text('lifeName',bg?life.name:latin(life.name))
 $('lifeTitle').classList.toggle('long',life.name.length>7)
 text('lifeAge',life.age)
 text('lifeBlock',homeAddress(life,game.city))
 text('lifeFlat',bg?'Етаж 3, ап. '+indoor.plan.unit+' · Още живееш с мама.':'Floor 3, flat '+indoor.plan.unit+' · Still living with Mum.')
 text('lifeMessage',life.message)
 $('beginLife').firstElementChild.textContent=bg?'Тръгни от бл. '+life.home.brand:'Start at block '+latin(String(life.home.brand))
 $('lifeTitle').focus({preventScroll:true})
 lastTime=performance.now()
}
function departHome(){
 opening=indoor
 indoor=null
 destination=game.life.home
 mode=document.body.dataset.mode='prologue'
 sceneTime=0
 clear();align()
 $('retailExit').hidden=false
 $('atFlat').hidden=$('homeRoute').hidden=$('retail').hidden=$('action').hidden=$('hud').hidden=true
 $('message').classList.remove('on')
 delete document.body.dataset.residence
 document.body.dataset.ride='foot'
 const screen=$('prologue')
 screen.dataset.stage='landing'
 screen.style.setProperty('--played','0')
 screen.style.opacity='1'
 screen.hidden=false
 $('beginLife').focus({preventScroll:true})
 sound.play('exit')
 lastTime=performance.now()
}
function beginLife(){
 if(mode!=='prologue')return
 // Continue on the precise last footfall, including skip and reduced motion.
 Object.assign(game.person,leavingView(game.life.home,1,innerWidth/innerHeight<.94).actor)
 destination=null
 opening=null
 clear()
 $('prologue').hidden=true
 enterCity()
 if(chapter==='report')panel('records',{quick:true})
}
$('beginLife').onclick=beginLife
let openingMaterials=-1
function openingFrame(dt){
 if(reduced&&!dirty&&openingMaterials===materialRevision)return
 openingMaterials=materialRevision
 // Hide/show and slow frames must not skip the send-off or any camera cut.
 if(!reduced){sceneTime+=dt;tick+=dt}
 if(sceneTime>=duration)return beginLife()
 const aspect=innerWidth/innerHeight
 const shot=departureShot(opening,sceneTime,aspect)
 const screen=$('prologue'),changed=screen.dataset.stage!==shot.stage
 if(changed){
  screen.dataset.stage=shot.stage
  if(shot.stage==='board'||shot.stage==='lobby')sound.play('bell')
  if(shot.stage==='street')sound.play('exit')
 }
 if(shot.stage==='lift')text('floorDial','↓  '+(shot.floor||(bg?'П':'G')))
 if(shot.stage==='street')screen.style.opacity=String(Math.min(1,(1-shot.exitProgress)*2.5))
 screen.style.setProperty('--played',sceneTime/duration)
 if(shot.outside||shot.stage==='street'){
  const home=game.life.home
  const lens=shot.outside?windowView(home,shot):leavingView(home,shot.exitProgress,aspect<.94)
  if(lens.actor)Object.assign(game.person,lens.actor)
  view.frame(tick,dt,lens.actor?.yaw??look,0,mode,false,changed||dirty,false,false,lens)
 }
 if(shot.stage!=='street')drawHome(opening,tick,shot)
 dirty=false
}
$('atHome')?.remove() // Older cached title screens offered a second start location.
function currentAction(shop=streetEntrance()){
 if(game.encounter.locked||game.carAction||game.jumped)return
 if(game.bike)return canSprint(game)?{key:'bikeRace'}:null
 if(game.passage){
  const {visited}=game.passage
  const stall=nearStall(game.passage)
  if(stall&&!visited?.has(stall)){
   const key=['bakery','flowers','books','coffee'][stall.index]
   if(key!=='books'||metroDossier)return {key,stall}
  }
  return null
 }
 if(!game.ride&&destination?.plan&&dist(destination,game.person)<16)return {key:destination.plan.parcel?'plan':'works',item:destination.plan}
 // A stop link may put the traveller beside a kiosk. Keep boarding on
 // the action button there. Walking through the doorway still works.
 if(shop&&!game.ride&&destination?.stop&&dist(game.person,destination)<2.1){
  const service=game.action
  if(service?.key==='services')return service
 }
 if(shop)return {key:'shop',item:shop.door}
 if(canSprint(game))return {key:'sprint'}
 const act=game.action
 if(act)return act
 const item=nearbyPlan(game.city,game.person)
 if(item)return {key:item.parcel?'plan':'works',item}
}
// The keyboard, button labels and touch targets share one choice. In a
// crowded spot keep E on the closest vehicle and expose the other action
// independently. A sprint cannot steal the dismount key mid-race.
function bindings(shop){
 let action=currentAction(shop)
 const available=!game.carAction&&!game.jumped&&!game.vault&&!game.encounter.locked
 const parked=available&&game.stories.wiperTarget
 // Preserve a shop entrance, stop or other interaction beside a parked
 // car. These use Enter while E and Z act on the same selected car.
 if(parked&&(!action||action.key==='car'||action.key==='steal')){
  action={key:parked.wipers?'lowerWipers':'wipers',item:parked}
 }
 const act=action?.key
 const wipers=act==='wipers'||act==='lowerWipers'
 const car=parked||available&&game.stories.active?.kind!=='photo'&&game.nearbyCar
 const spot=available&&nearbyBike(game)
 const bike=!!game.bike||!!(spot&&(!car||dist(spot,game.person)<game.vehicleGap(car,game.person)))
 const take=!bike&&car
 const primary=act==='car'||act==='steal'
 const secondary=act==='sprint'||act==='bikeRace'||(take||bike)&&!primary
 const key=wipers?'KeyZ':secondary?'Enter':'KeyE'
 return {action:bike&&primary?null:action,key,bike,take,parked,alternate:(!primary||game.stories.active)&&take}
}
function interact(code){
 if(game.carAction)return
 if((indoor||hall)&&code&&code!=='KeyE')return
 if(indoor?.kind==='residence'){
  $('atFlat').hidden=true
  const action=talkAtHome(indoor,phone.book,bg)
  if(action==='desk')return panel('phone',{tab:'board'})
  if(action==='sleep'){phone.local.energy=100;phone.local.setHour(7)}
  if(action)announce(indoor.reply)
  return
 }
 if(indoor){useGate(nearGate(indoor));return}
 if(game.encounter.locked)return
 if(hall){
  if(!onIsland(hall))return
  panel('train')
  return
 }
 const {action:act,key,bike,take,parked}=bindings()
 if(code==='KeyZ'){
  if(parked){game.adjustWipers(parked);if(game.carAction)clear()}
  return
 }
 if(code==='KeyE'&&bike){
  if(toggleBike(game)){clear();align();$('bmx').blur()}
  return
 }
 if(code==='KeyE'&&take){
  game.takeCar(take)
  if(game.carAction)clear()
  return
 }
 if((code&&code!==key)||!act||document.body.hasAttribute('data-story'))return
 if(act?.stall){
  if(act.key==='books'){panel('metroMoney');return}
  const visited=game.passage.visited??=new Set()
  visited.add(act.stall)
  if(act.key==='flowers'){notify('bouquet');return}
  const f=game.encounter,before=Math.ceil(f.health)
  f.health=Math.min(100,f.health+(act.key==='bakery'?15:5))
  notify(act.key==='bakery'?'snack':'espresso',Math.ceil(f.health)-before)
  return
 }
 if(act?.key==='sprint'||act?.key==='bikeRace'){startSprint(game);return}
 if(act?.key==='shop'){enterShop(act.item);return}
 if(act?.key==='plan'||act?.key==='works'){panel('plan',{plan:act.item});return}
 if(act?.key==='services'){panel('journeys',{from:act.item});return}
 if(game.passage)return
 const was=game.ride
 if(act.key==='leave'&&(was?.type==='van'||was?.type==='car')&&Math.abs(was.speed)>.35){
  pedals.stop(was)
  return
 }
 game.interact()
 if(game.carAction){clear();return}
 if(was!==game.ride){
  if(stick.id!==null||document.querySelector('.touch .held'))clear()
  if(was?.type==='bus')markProject(null)
  align()
 }
}
$('action').onclick=()=>interact($('action').classList.contains('lift-wipers')?'KeyZ':undefined)
$('otherWipers').onclick=()=>press('KeyZ')
$('takeCar').onclick=()=>press('KeyE')
$('bmx').onclick=()=>press('KeyE')
$('ring').onclick=()=>press('KeyH')
$('taxi').onclick=()=>taxiToggle(game)
$('snap').onclick=()=>press('KeyX')
$('lastShot').onclick=()=>{
 const image=game.stories.photo
 if(!image)return
 const a=document.createElement('a')
 a.download=(image.dataset.pedal?'lyulin-pedal-':'lyulin-')+Date.now()+'.jpg'
 a.href=image.toDataURL('image/jpeg',.92)
 a.click()
}
function press(code){
 if(game.encounter.over)return
 if(game.lens){
  if(code==='Escape'||code==='KeyY')phone.end()
  if(code==='KeyX'||code==='Space')game.captureRequest=true
  return
 }
 if(code==='KeyE'||code==='KeyZ'||code==='Enter'){interact(code);return}
 if(indoor){
  if(code==='KeyF')guide()
  if(code==='Escape'||code==='KeyP')panel('pause')
  if((code==='KeyM'||code==='KeyB')&&!$('directory').hidden)panel('tenants')
  return
 }
 if(hall){
  if(code==='Escape'||code==='KeyP')panel('pause')
  if(onIsland(hall)&&code==='KeyM')panel('train')
  if(!hall.ride&&code==='KeyI'&&metroDossier)panel('metroMoney')
  return
 }
 if(code==='KeyY'&&!game.passage)phone.home()
 if(code==='KeyU')game.investigating=!game.investigating
 if(['KeyK','KeyL','KeyO'].includes(code)){
  const result=phone.local.doAction(['KeyK','KeyL','KeyO'].indexOf(code))
  if(result)announce(result)
 }
 if(code==='KeyI')panel('spending')
 if(code==='KeyN')panel('records',{missions:true})
 if(code==='KeyJ')panel('records')
 if(code==='KeyX'&&!game.ride&&!game.bike&&!game.carAction)game.stories.picture(look,game.stories.parkingTarget)
 if(code==='KeyF'&&!game.passage){
  if(game.nav?.field)panel('records',{task:game.nav.field})
  else openSite(nearest)
 }
 if(code==='Space')game.jump()
 if(code==='KeyG'&&!game.bike)game.encounter.punch()
 if(code==='KeyH')game.horn()
 if(code==='KeyT')taxiToggle(game)
 if(code==='KeyV')switchView()
 if(code==='KeyR'&&!pursuitBlocksTravel()){game.travel('van');align()}
 if(code==='KeyM')panel('map')
 if(code==='KeyB')panel('shops')
 if(code==='Escape'||code==='KeyP')panel('pause')
}
window.addEventListener('keydown',e=>{
 if($('arcade').open)return
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(mode==='prologue'){
  if(e.repeat){e.preventDefault();return}
  if(e.code==='Escape'||e.code==='KeyE'||(e.code==='Enter'&&!e.target.closest('button'))){
   e.preventDefault();beginLife()
  }
  return
 }
 if(closed){if(e.target.tagName!=='INPUT'&&e.code==='KeyM'&&$('panel').classList.contains('map'))resume();return}
 if(mode==='menu'){if(e.code==='Enter'&&document.activeElement===document.body)$(view?'reportStart':'play').click();return}
 if((e.code==='Enter'||e.code==='Space')&&e.target.matches('button:focus-visible'))return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys.add(e.code)
 if(!e.repeat){pedals.press(e.code,e.code,game);press(e.code)}
})
window.addEventListener('keyup',e=>{keys.delete(e.code);pedals.release(e.code)})
window.addEventListener('blur',clear)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&!closed)panel('pause')})
window.addEventListener('resize',()=>{view?.resize();dirty=true})
for(const el of document.querySelectorAll('[data-key]')){
 const code=el.dataset.key
 const fingers=new Set()
 el.onpointerdown=e=>{
  if(closed||mode!=='play')return
  el.setPointerCapture(e.pointerId)
  fingers.add(e.pointerId)
  pedals.press(e.pointerId,code,game)
  keys.add(code);el.classList.add('held');press(code)
 }
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
  if(!fingers.delete(e.pointerId))return
  pedals.release(e.pointerId,e.type!=='pointerup')
  if(!fingers.size){keys.delete(code);el.classList.remove('held')}
 }
}
$('punch').onclick=e=>{if(!e.detail&&!closed&&mode==='play')press('KeyG')}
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
 if(hall||indoor){
  if(indoor?.kind==='residence'){
   indoor.route=null
   $('atFlat').hidden=true
   indoor.tilt=clamp(indoor.tilt+(e.clientY-drag.y)*.004,-.55,.65)
  }
  if(indoor)indoor.look-=(e.clientX-drag.x)*.006
  else if(!hall.ride)hall.look-=(e.clientX-drag.x)*.006
  drag.x=e.clientX;drag.y=e.clientY
  return
 }
 look-=(e.clientX-drag.x)*.006
 tilt=clamp(tilt+(e.clientY-drag.y)*.004,game.ride||game.passage?-.18:-.67,.74)
 drag.x=e.clientX;drag.y=e.clientY;orbit=1.1
}
canvas.onpointerup=e=>{
 if(game.lens||indoor||hall||game.encounter.over||game.passage||!drag||Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>8)return
 for(const s of game.sites){
  if(!s.shown)continue
  const p=view.project(s.pin,s.elevation)
  if(!p.visible)continue
  const r=clamp(innerHeight/Math.max(1,s.meters),23,86)
  if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<r){openSite(s);return}
 }
 const building=view.pick(e.clientX,e.clientY)
 if(building)openSite(building,building.funding.primary.item)
}
canvas.onlostpointercapture=()=>drag=null
canvas.oncontextmenu=e=>e.preventDefault()
const down=(...codes)=>Number(codes.some(c=>keys.has(c)))
function input(){
 const touchDrive=game.ride&&game.ride!==game.tram
 return {steer:clamp(down('KeyA','ArrowLeft')-down('KeyD','ArrowRight')-stick.x,-1,1),
 go:touchDrive?pedals.read(game,down('Space')):clamp(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')-stick.y,-1,1),
 manual:!!game.bike&&!!down('KeyG'),
 punchHeld:!game.bike&&!!down('KeyG'),
 stop:pedals.stopping(game.ride),brake:!!down('Space'),run:down('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.82}
}


let lastMap=-1,previousAction='',prevType=''
function fightHUD(){
 const f=game.encounter
 const target=game.stories.active&&!f.wanted?null:f.target()
 const cue=$('targetCue')
 $('punch').classList.toggle('ready',!!target&&!f.locked)
 const hp=Math.ceil(f.health)
 const health=$('health')
 setHidden(health,f.over||!(hp<100||f.wanted||f.guardTime>0||target||f.displayTime))
 if($('hitPoints').textContent!==String(hp)){
  text('hitPoints',String(hp))
  health.style.setProperty('--life',hp+'%')
  health.classList.toggle('low',hp<=30)
  $('radar').ariaDescription='Здраве '+hp+' от 100'
 }
 const hurt=$('wound')
 setHidden(hurt,f.over||!f.impact||reduced)
 if(!hurt.hidden)hurt.style.opacity=String(Math.min(1,f.impact*2.7))
 const last=f.displayTime>0&&f.lastTarget
 const other=target||(!game.ride&&!game.passage&&last?.model?.visible&&dist(game.person,last)<8?last:null)
 const fallen=other?.dead||other?.fight?.down?.age>.38
 const mark=other&&view.project(other,fallen ? .77 : 2.08)
 setHidden(cue,!mark?.visible||f.over)
 if(!cue.hidden){
  const remaining=other.health??100
  const mayHit=target&&!f.locked
  const incoming=other.fight?.swing&&!other.fight.swing.done
  const title=other.dead?'Загинал':other.fight?.down?'Повален':incoming?'Отстъпи':mayHit?
   (touch.matches?'':'G · ')+(other.officer?'Удар по полицай':'Удар'):other.officer?'Полицай':other.fight?.driver?'Шофьор':'Минувач'
  text('strikeLabel',title+(remaining?' · '+remaining:''))
  cue.style.setProperty('--life',remaining+'%')
  cue.classList.toggle('danger',!!incoming||!!other.dead)
  const pad=other.officer?94:63
  cue.style.left=clamp(mark.x,pad,viewport.width-pad)+'px';cue.style.top=clamp(mark.y,65,viewport.height-35)+'px'
 }
 const badge=$('pursuit')
 setHidden(badge,!f.wanted||!!f.death)
 setHidden($('defeat'),!f.death)
 if(f.death)text('respawn','Следващият съсед поема случая след '+Math.ceil(f.death)+' с')
 const status=f.death?'death':f.arrest?'arrest':f.pin>0?'hold':f.lost>.25||!Number.isFinite(f.range)?'search':f.wanted?'chase':''
 if((document.body.dataset.pursuit||'')!==status){
  if(status&&!document.body.dataset.pursuit&&!$('receipt').classList.contains('folded'))$('receipt').querySelector('[data-fold]').click()
  if(status)document.body.dataset.pursuit=status
  else if(document.body.hasAttribute('data-pursuit'))document.body.removeAttribute('data-pursuit')
 }
 const stars=f.arrest?0:f.stars
 if(badge.dataset.stars!==String(stars)){
  badge.dataset.stars=String(stars)
  const bar=$('wantedStars')
  bar.setAttribute('aria-label','Издирване · '+stars+' от 5 звезди')
  for(let i=0;i<bar.children.length;i++)bar.children[i].classList.toggle('earned',i<stars)
 }
 if(!status||f.death)return
 if(badge.dataset.level!==String(f.level))badge.dataset.level=String(f.level)
 if(status==='hold'){
  text('alertTitle',game.ride?'Потегли!':'Раздвижи се!')
  text('alertValue','Арест след '+f.countdown.toFixed(1).replace('.',',')+' с')
  badge.style.setProperty('--pin-time',String(f.progress))
 }else if(status==='arrest'){
  text('alertTitle','Арестуван')
  text('alertValue',(bg?'Към бл. ':'Back to block ')+game.life.home.brand+' · '+Math.ceil(f.arrest)+(bg?' с':' s'))
 }else if(status==='search'){
  text('alertTitle','Полицията те издирва')
  text('alertValue',f.remaining+' с')
 }else{
  const title=f.pursuers>1?'Преследват те '+f.pursuers+' полицаи':'Полицията те преследва'
  text('alertTitle',title)
  text('alertValue',Math.ceil(f.range)+' м')
 }
}
function wiperCue(car,primary){
 const arrow=$('wiperAim'),button=$('otherWipers')
 const camera=$('snap'),pedal=!!car&&!camera.hidden
 if(camera.classList.contains('pedal')!==pedal){
  camera.classList.toggle('pedal',pedal)
  const label=pedal?'Снимай за ПЕДАЛ':'Направи снимка'
  camera.querySelector('span').textContent=label
  camera.setAttribute('aria-label',label)
  camera.title=label+' (X)'
 }
 setHidden(button,!car||primary)
 if(!button.hidden){
  const label=say(car.wipers?'lowerWipers':'wipers')
  if(button.lastElementChild.textContent!==t(label))button.lastElementChild.textContent=t(label)
 }
 if(!car){setHidden(arrow,true);return}
 // Mark the windscreen, especially in densely parked rows.
 const point=view.project(walk(car,car.yaw,.92),1.55)
 setHidden(arrow,!point.visible||point.x<11||point.x>viewport.width-11||point.y<74||point.y>viewport.height*.83)
 if(!arrow.hidden)arrow.style.transform='translate3d('+Math.round(point.x-12)+'px,'+Math.round(point.y-12)+'px,0)'
}
function doorCue(p,act){
 const cue=$('entranceCue')
 const selected=game.nav?game.nav.place:destination
 const door=retail.places.get(selected?.id)?.door
 if(!door||game.ride||game.passage||game.encounter.wanted||act==='shop'||dist(p,door)>50){
  setHidden(cue,true);return
 }
 const front=(p.x-door.x)*door.nx+(p.z-door.z)*door.nz
 const point=view.project(door,3.55)
 setHidden(cue,front<.25||!point.visible||point.x<44||point.x>viewport.width-44||point.y<95||point.y>viewport.height*.72)
 if(!cue.hidden){
  cue.style.left=point.x+'px';cue.style.top=point.y+'px'
 }
}
let subtitle,creditUntil=0
function streetHUD(){
 const kind=game.carAction?.kind
 if(kind!==document.body.dataset.carAction){
  if(kind)document.body.dataset.carAction=kind
  else document.body.removeAttribute('data-car-action')
 }
 const {active,line,photo,available}=game.stories
 const scene=!!active?.lines.length&&dist(game.person,active.origin)<1.9
 if(document.body.hasAttribute('data-story')!==scene)document.body.toggleAttribute('data-story',scene)
 setHidden($('snap'),!available||!!active)
 const show=active?.kind==='photo'&&active.age<.79
 setHidden($('shutter'),!show)
 $('shutter').classList.toggle('exposed',!!show&&active.shot)
 const latest=$('lastShot')
 setHidden(latest,!photo||!available)
 const credit=$('pedalSaved')
 if(photo&&latest.firstElementChild!==photo){
  latest.replaceChildren(photo,latest.querySelector('svg'))
  creditUntil=photo.dataset.pedal?game.time+2.9:0
  credit.lastElementChild.textContent=pedalSite
 }
 setHidden(credit,latest.hidden||game.time>=creditUntil)
 sound.dialogue(line)
 if(line===subtitle)return
 subtitle=line
 const caption=$('dialogue')
 setHidden(caption,!line)
 if(!line)return
 caption.firstElementChild.textContent=line[1]
 caption.lastElementChild.textContent=line[2]
 if(!reduced)caption.animate([{opacity:.3,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:115})
}
const turnIcons={
 left:'M24 28V16Q24 10 18 10H4M11 3L4 10L11 17',
 right:'M8 28V16Q8 10 14 10H28M21 3L28 10L21 17',
 straight:'M16 28V4M6 14L16 4L26 14',
 return:'M25 28V13A9 9 0 0 0 7 13V21M2 16L7 22L13 16',
 walk:'M20 5a1 1 0 1 0 .1 0M6 15L11 10L17 10L21 16H27M16 11L13 18L20 21L21 28M13 18L10 25L5 28',
 arrival:'M7 29V4L25 9L7 16'
}
const turnNames={
 left:['Наляво','Turn left'],right:['Надясно','Turn right'],straight:['Направо','Straight'],
 return:['Обърни','Turn around'],walk:['Пеша','On foot'],arrival:['Цел','Destination']
}
function routeCue(guide){
 const box=$('maneuver')
 setHidden(box,!guide)
 if(!guide)return
 const {type,distance,slow,road}=guide.cue
 const icon=turnIcons[type]
 if(box.dataset.turn!==type){
  box.dataset.turn=type
  box.querySelector('path').setAttribute('d',icon)
 }
 box.classList.toggle('slow',slow)
 const name=turnNames[type][bg?0:1]
 const metres=Math.round(distance)+(bg?' м':' m')
 const destination=type==='walk'||type==='arrival'
 const advice=destination?(bg?'Спри':'Stop'):(bg?'Намали':'Slow down')
 const fullName=road?.name?streetName(road):''
 const street=viewport.width<380?fullName.replace(/^(бул\.|ул\.) /,'').replace(/ (Blvd|St)\.?$/,''):fullName
 text('nextTurn',name+(distance>0?' · '+metres:''))
 text('turnRoad',slow?advice:street)
}
function driveLabel(ride){
 if(Math.abs(ride.speed)>.35)return pedals.stopFor===ride?(bg?'Спирам…':'Stopping…'):(bg?'Спри плавно':'Slow to stop')
 return bg?'Слез':ride.type==='van'?'Exit van':'Exit car'
}
function hud(shop){
 streetHUD()
 fightHUD()
 const {player:p}=game,ride=game.ride,rail=p===game.tram
 const riding=p.type==='bus'
 const trip=game.passage
 if(!trip)document.body.removeAttribute('data-junction')
 const passage=trip?(trip.path.inner?'link':'crossing'):undefined
 if(passage!==document.body.dataset.passage){
  if(passage)document.body.dataset.passage=passage
  else document.body.removeAttribute('data-passage')
  dirty=true
 }
 const bike=game.bike,control=$('bmx')
 if(document.body.hasAttribute('data-bike')!==!!bike||!control.title){
  document.body.toggleAttribute('data-bike',!!bike)
  control.setAttribute('aria-pressed',String(!!bike))
  control.querySelector('span').textContent=bike?'Слез':'BMX'
  control.title=bike?'Слез от колелото (E)':'Качи се на BMX (E)'
  dirty=true
 }
 const {action,key,bike:showBike,alternate,parked}=bindings(shop),act=action?.key||''
 const stationDoor=!ride&&!trip&&!bike&&nearEntrance(stations,p)
 document.body.toggleAttribute('data-metro-door',!!stationDoor)
 wiperCue(parked,key==='KeyZ')
 setHidden(control,!showBike)
 const take=$('takeCar')
 setHidden(take,!alternate)
 if(alternate){
  const prompt=say(alternate.claimed?'car':'steal')
  if(take.lastElementChild.textContent!==t(prompt))take.lastElementChild.textContent=t(prompt)
 }
 doorCue(p,act)
 const driving=p.type==='car'||p.type==='van'
 const guide=driving&&!game.lens?map.guidance():null
 routeCue(guide)
 const label=act==='leave'&&driving?driveLabel(p):act==='shop'?'Влез · '+shopLabel(action.item.place):say(act)
 const shortcut=key==='Enter'?'Enter':key.slice(-1)
 if(label!==previousAction||dirty||$('action').getAttribute('aria-keyshortcuts')!==shortcut){
  $('action').setAttribute('aria-keyshortcuts',shortcut)

  $('action').classList.toggle('sprint',act==='sprint'||act==='bikeRace')
  $('action').classList.toggle('lift-wipers',key==='KeyZ')
  previousAction=label
  setHidden($('action'),!act)
  if(act){
   $('action').innerHTML='<kbd>'+shortcut+'</kbd>'
   $('action').append(label)
  }
 }
 if(p.type!==prevType||dirty){
  prevType=p.type
  document.body.dataset.ride=p.type
  document.body.dataset.view=highView?'high':'follow'
  $('camera').setAttribute('aria-pressed',String(highView))
  text('jump',ride?'Спри':say('jump'))
  text('honk',rail?'🔔':'Сигнал')
  $('hint').textContent=bike?'W / S  Педали / стоп　 Shift  Ускори　 Space  Скок　 G  Задна гума　 H  Звънец':riding?'E　Слизане на спирка　　 M　Карта':rail?'W / S  Газ или назад　 Space  Спри　 H  Звънец':ride?'← →  Завой　↑ ↓  Газ / назад　Space  Ръчна　X  Огледало　H  Сигнал　M  Карта':'WASD  Движение　 Shift  Бягай　 Space  Скок / ограда　 N  Проверки'
 }
 const speed=Math.abs(p.speed)
 text('speed',ride||bike?(p.speed<-.12?'R · ':'')+Math.round(speed*3.6)+' км/ч':'')
 const wear=ride&&['car','van'].includes(p.type)?Math.round((p.wear||0)*100):0
 text('wear',bike?.lift>.24?metres(bike.manual):wear?'Щети '+wear+'%':'')
 const taxi=game.nav?.taxi
 setHidden($('taxi'),p.type!=='car'||!!game.encounter.wanted||!!game.nav&&!taxi)
 setHidden($('rear'),!['car','van'].includes(p.type))
 text('taxi',taxi?'Отказ':'Стани максимче')
 const title=t(taxi?'Откажи курса (T)':'Вземи пътник (T)')
 if($('taxi').title!==title)$('taxi').title=title
 const race=game.nav?.course
 const mission=game.nav?.field
 const framing=mission&&!game.nav.scanned&&game.nav.progress>0
 setHidden($('finder'),!framing)
 setHidden($('briefing'),!mission||!!trip||!!game.encounter.wanted||!!ride||!!bike)
 if(!$('briefing').hidden){
  text('byline',mission.name+'  /  '+mission.topic)
  text('leadQuestion',mission.lead)
  text('instruction',game.nav.scanned?'Отвори задачата горе вляво':framing?'Снимам…':dist(p,game.nav)>40?'Следвай маршрута до обекта':'Спри в синия кръг за снимка')
 }
 if(document.body.hasAttribute('data-mission')!==!!mission){
  document.body.toggleAttribute('data-mission',!!mission)
  $('job').ariaLabel=mission?'Виж мисията':'Разгледай публичните финанси (I)'
  text('stamp',mission?'◎':'€')
  dirty=true
 }
 text('timer',ride||bike?'':'Пеша')
 if(trip){
  const {s,path,forward}=trip
  const info=passageGuide(trip,look)
  document.body.toggleAttribute('data-junction',!path.inner&&Math.abs(s-path.length/2)<.55)
  const remaining=forward?path.length-s:s
  text('counter','Метро · '+info.station.name+'  ›')
  text('task',info.task)
  text('advice',info.hint)
  text('street',info.street)
  text('hint','W / S  Напред и назад　 A / D  Встрани　 Q / C  Оглед　 Shift  Бягай')
  $('meter').style.width=((1-remaining/path.length)*100)+'%'
  if(tick>lastMap+.092||dirty){map.small();lastMap=tick}
  return
 }
 const goal=game.target
  if(tick>lastMap+.092||dirty){
  nearest=nearbySite(game.sites,p,nearest,active)
  if(nearest&&game.city.data.park.contains(p.x,p.z)&&dist(p,nearest.pin)>100)nearest=null
  // Keep the spending of a neighbouring school off a private permit.
  if(destination?.plan?.parcel&&dist(destination,p)<18)nearest=null
  card(mission?null:nearest,p,!!game.nav||destination&&dist(destination,p)<18,active===nearest?preferredRecord:null)
  if(viewingFacade){
   const receipt=$('receipt')
   if(!receipt.classList.contains('folded'))viewingFacade=null
   else if((viewingFacade.site&&viewingFacade.site!==nearest)||(viewingFacade.metro?!stationDoor:dist(p,viewingFacade)>2)||ride||mission){
    viewingFacade=null
    receipt.querySelector('[data-fold]').click()
   }
  }
  if((active===nearest&&!ride)||game.nav?.site!==active)preferredRecord=null
 }
 tags(mission||viewingFacade||stationDoor?[]:view.pins,view,bg,ride?null:nearest)
 const inspect=$('inspect')
 setHidden(inspect,!!mission||!ride||!nearest||dist(p,nearest.pin)>48||nearest.shown&&Array.from($('beacons').children).some(b=>b.site===nearest&&!b.hidden))
 if(!inspect.hidden){
  text('inspect','€  Провери · '+nearest.place)
  inspect.style.setProperty('--pin',colors[nearest.level])
 }
 let caption=viewport.width<365?'€  Разходи  ›':'Публични финанси  ›'
 let hint='Разгледай записите · '+visited.size+' / '+game.sites.length
 let name=nearest?nearest.place:'Регистър на разходите'
 let progress=visited.size/Math.max(1,game.sites.length)
 if(riding){
  const next=p.route.stops[p.dwell?p.next-1:p.next]
  name=p.route.label+' · '+next.pole.name
  hint=p.dwell?'Спирка '+next.code+' · Можеш да слезеш':'Следваща спирка · '+next.code
 }else if(game.nav){
  name=game.nav.place?(bg?game.nav.place.bg:game.nav.place.en||game.nav.place.bg):'Избрана цел'
  if(taxi)hint='Спри в кръга · Курсове '+(game.completed||0)
 }else if(rail){
  const stop=game.city.stops.reduce((a,b)=>Math.abs(a.s-p.s)<Math.abs(b.s-p.s)?a:b)
  name='Трамвай 8 · '+stop.name+(stop.source?.ref?' · '+stop.source.ref:'')
 }else if(destination&&dist(destination,p)<18){
  const placeName=bg?destination.bg:destination.en||destination.bg
  name=destination.category==='street'?placeName.split(' · ')[0]:placeName
  if(destination.stop&&!destination.stop.station){
   name=destination.stop.ref+' · '+destination.stop.name
   const lines=game.city.poles.find(p=>p.source===destination.stop)?.lines
   hint=lines?.join('  ·  ')||destination.bg.split(' · ')[0]
  }else if(destination.plan){
   const plan=destination.plan
   if(plan.started)name='Строеж · РС № '+plan.number.split('/')[0]
   hint=plan.parcel?'Имот '+plan.parcel+' · НАГ':'По карта · OpenStreetMap'
  }
 }else if(nearest){
  name+=' · '+Math.round(dist(p,nearest.pin))+' м'
 }
 if(stationDoor){
  hint='Слез по стълбите · следвай М за касите'
  if(!game.nav)name='Метро · '+stationDoor.station.name+' · Изход '+stationDoor.ref
 }
 if(financeError)hint='Няма данни · Опитай пак'
 if(race){
  name=(bike?'BMX ':'Спринт ')+(game.nav.index+1)+'/'+gates.length+' · '+seconds(game.time-game.nav.start)
  hint=bike?'През 8 точки до фонтаните':'Следвай маркерите пеша'
  progress=game.nav.index/gates.length
 }else if(act==='sprint'||act==='bikeRace'){
  const best=Number(store.get(bike?'bikeSprint':'parkSprint'))
  name=best?'Рекорд · '+seconds(best):'Западна порта'
  hint=bike?'До фонтаните · 8 точки с BMX':'До фонтаните · 8 точки пеша'
 }else if(!game.nav&&!ride&&game.city.data.park.contains(p.x,p.z)&&!nearest){
  if(!destination||dist(destination,p)>18)name='Западен парк'
  hint=bike?'Набери скорост за скок':control.hidden?'Карта → Западна порта за спринт':'Вземи колелото с BMX'
 }
 if(mission){
  const distance=dist(p,goal)
  const gate=!ride&&map.gate()
  const remaining=Math.ceil(guide?guide.metres+guide.gap:gate?dist(p,gate)+dist(gate,goal):distance)
  const place=viewport.width<(bg?365:600)?'':' · '+mission.name
  caption='Мисия '+(tours.indexOf(mission)+1)+'/'+tours.length+place+'  ›'
  name=goal.scanned?'Отвори въпроса  ›':distance>fieldRadius?'До кръга · '+remaining+' м':
   ride||bike?'Слез и спри в кръга':game.encounter.wanted?'Изчакай края на гонитбата':
    goal.progress?'Снимка · '+Math.floor(100*goal.progress)+'%':'Спри в кръга'
  if(guide?.cue.type==='walk'&&distance>fieldRadius){
   name=bg?'Слез и продължи пеша':'Park and walk'
  }
  hint=guide?.cue.type==='walk'?mission.lead:'Докосни тук за задачата'
  progress=goal.progress
 }
 text('task',name);text('counter',caption);text('advice',hint)
 const width=(progress*100)+'%'
 if($('meter').style.width!==width)$('meter').style.width=width
 const aim=$('aim')
 setHidden(aim,!goal||!!guide&&guide.cue.type!=='arrival'||!!mission&&dist(p,goal)<=fieldRadius)
 if(!aim.hidden){
  const gate=mission&&!ride&&map.gate()
  const point=gate||goal
  const screen=view.project(point,gate?2.45:mission?3.7:rail?4:6.5)
  const angle=turn(look,Math.atan2(point.x-p.x,point.z-p.z))
  const visible=screen.visible&&Math.abs(angle)<1.56
  const w=viewport.width,h=viewport.height
  const x=visible?screen.x:angle>0?58:w-58,y=visible?screen.y:h*.47
  aim.style.left=clamp(x,68,w-68)+'px'
  const belowToast=touch.matches&&h>500&&$('message').classList.contains('on')
  aim.style.top=clamp(y,h<480?114:belowToast?h*.19+94:138,h*.62)+'px'
  const metres=dist(p,point)
  const braking=taxi&&metres<10||ride&&speed>3&&metres<speed*speed/(rail?26:34)+speed*.31+1
  aim.classList.toggle('brake',!!braking)
  const distance=gate?(bg?'Вход · ':'Gate · ')+Math.ceil(metres)+(bg?' м':' m'):t((braking?'Спри · ':'')+(mission?Math.ceil(metres):Math.round(metres))+' м')
  if(aim.firstElementChild.textContent!==distance)aim.firstElementChild.textContent=distance
  aim.lastElementChild.style.transform='rotate('+(-angle)+'rad)'
 }
 if(tick>lastMap+.092||dirty){
  map.small();lastMap=tick
  const street=game.city.street(p.x,p.z,true)
  const road=ride&&!rail?game.city.street(p.x,p.z):null
  const limit=road&&road.d<=road.w/2?road.limit:0
  setHidden($('limit'),!limit)
  if(limit)text('limit',String(limit))
  text('street',game.city.data.park.contains(p.x,p.z)?'Западен парк':streetName(street))
 }
}
let lastTime=0
function animate(now){
 requestAnimationFrame(animate)
 if(document.hidden||closed||!view||mode==='menu'){
  fps.reset()
  return
 }
 if(!meter.hidden){
  const rate=fps.sample(now)
  if(rate!==undefined)meter.textContent=rate+' FPS'
 }
 let dt=clamp((now-lastTime)/1000,.001,.1)
 lastTime=now
 const intro=mode==='prologue'
 // A static opening frame must survive even on a low-refresh display.
 view.roomView(intro||!!hall||indoor?.kind==='residence'||!!game.passage,intro&&reduced?0:dt)
 if(intro)return openingFrame(dt)
 tick+=dt
 game.rainy=rainy
 const key=input()
 if(indoor){retailFrame(key,dt);return}
 if(hall){metroFrame(key,dt);return}
 if(!reduced&&phone.local.slow>0)dt*=.45
 if(!game.lens)phone.step(dt,key)
 const rotate=down('KeyQ')-down('KeyC')
 if(rotate){look+=dt*rotate*2.35;orbit=1.1}
 orbit-=dt
 const passenger=game.ride?.type==='bus',priorRide=game.ride
 if(game.lens?.deck)phone.panorama(dt,key,look)
 const beforeTurn=game.player.yaw
 const steps=game.lens?0:simulationSteps(dt)
 for(let i=0;i<steps;i++){
  game.step(dt/steps,key,look)
  if(game.encounter.returning){
   const died=game.encounter.returning==='death'
   clear();markProject(null)
   if(died){startLife('death');return}
   // Return to the same doorstep and outward heading used by the introduction.
   // visit() can still shift the player clear of a newly parked vehicle.
   const home=game.life.home,exit=leavingView(home,1,innerWidth/innerHeight<.94).actor
   startWalk({...home,x:exit.x,z:exit.z,heading:exit.yaw,tilt:-.12},false);notify('released')
   break
  }
  look+=game.cameraTurn||0
  game.cameraTurn=0
  if(game.passage?.platform){
   enterStation(game.passage,key)
   return
  }
 }
 if(game.crossed){
  const door=game.crossed
  game.crossed=active=null
  destination={x:door.x,z:door.z,bg:door.station.name+' · '+door.label}
  if(!game.nav)markProject(null,door.source?.url?'point=metro-'+door.source.url.split('/').at(-1):'')
  dirty=true
 }
 const shop=streetEntrance()
 if(!game.lens&&!game.ride&&!game.bike&&!game.passage&&game.jumped<=.05&&game.petTime<=0&&!game.carAction&&
   !game.encounter.wanted&&!game.encounter.locked&&walkingHome(game.person,game.life.home,key,look))return enterHome()
 if(!game.lens&&walkingIn(shop,key,look)){enterShop(shop.door);return}
 const p=game.player
 if(priorRide!==game.ride&&(priorRide?.type==='car'||game.ride?.type==='car')){clear();align()}
 if(passenger&&!game.ride){align();markProject(null)}
 if(!game.lens&&(game.ride||game.bike)&&!drag&&orbit<=0){
  if(priorRide===game.ride&&(p.type==='car'||p.type==='van')){
   look=followRoad(look,beforeTurn,p.yaw,p.speed,dt)
  }else look+=turn(look,p.yaw)*-Math.expm1(-dt*5.7)
  tilt*=Math.exp(-dt*2.1)
 }
 sound.update(dt,game.bike?'bike':p.type,Math.abs(p.speed),Math.abs(key.go),0,rainy&&!game.passage,game.person.gait,p.rpm,game,look)
 // Ease the view down the connecting tunnel on a sustained lateral turn.
 // Retain the world bearing for held movement, and yield to manual orbit.
 const trip=game.passage
 if(trip){
  let angle=0
  if(trip.path.inner&&!drag&&orbit<=0&&!reduced){
   const tangent=trip.path.sample(trip.s).yaw+(trip.forward?0:Math.PI)
   const change=turn(look,tangent)
   const reach=Math.min(trip.s,trip.path.length-trip.s)
   if(Math.abs(change)<1.86)angle=change*clamp((reach-1.1)/3.2,0,1)
  }
  trip.bend=((trip.bend||0)-angle)*Math.exp(-dt*5)+angle
 }
 const rear=down('KeyX')&&(p.type==='car'||p.type==='van')
 const inspected=!game.lens&&scan(game,dt)
 view.frame(tick,dt,look+(trip?.bend||0)+(rear?Math.PI:0),tilt,mode,key.stop||key.brake||key.go*game.player.speed<0,dirty,highView,inspected)
 hud(shop||null)
 phone.hud()
 dirty=false
 if(inspected)panel('records',{task:game.nav.field})
}
function announce(t){
 text('message',t)
 $('message').classList.add('on')
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('message').classList.remove('on'),3600)
}
// Allow the browser to present the menu between CPU-heavy stages. A hidden
// tab should still finish starting even when animation frames are suspended.
function stage(label){
 text('reportStart',label)
 return new Promise(ok=>{
  if(document.hidden)setTimeout(ok,0)
  else requestAnimationFrame(()=>setTimeout(ok,0))
 })
}
async function boot(){
 const start=$('reportStart')
 let loaded=0
 function progress(){start.style.setProperty('--loaded',++loaded/10)}
 preloadModels()
 text('reportStart',bg?'Карта на Люлин…':'Loading map…')
 const finance=loadFinance().catch(err=>{financeError=true;console.error('Spending register',err);return []})
 const western=fetch('./west-sites.json?v=links51').then(r=>r.ok?r.json():null).catch(()=>null)
 const paymentHistory=extra('history').catch(()=>null)
 const mobilityData=extra('mobility').catch(()=>null)
 const services=extra('services').catch(()=>null)
 const groves=fetch('./groves.json').then(r=>r.ok?r.json():null).catch(()=>null)
 const permits=fetch('./permits.json').then(r=>r.ok?r.json():null).catch(()=>null)
 const greenery=fetch('./greenery.json?v=parks1').then(r=>r.ok?r.json():null).catch(()=>null)
 const [photo,district,features,relief,shops,detail,park]=await Promise.all([loadSky().then(photo=>{progress();return photo}),...['district','features','relief','shops','streetscape','west-park'].map(async name=>{
  const response=await fetch('./'+name+'.json'+(name==='streetscape'?'?v=life52':''))
  if(!response.ok)throw Error('Missing '+name)
  const data=await response.json()
  progress()
  return data
 })])
 await stage(bg?'Улици и сгради…':'Building streets…')
 const raw=withPark(cityData(district,features,relief,shops,detail),park)
 westernSites(raw,await western)
 const plantingPlan=await greenery
 if(plantingPlan?.timestamp===district.timestamp)raw.greenery=plantingPlan
 raw.park.planting=planting(raw.park,await groves)
 const mobility=await mobilityData
 const city=world(transitData(raw,mobility))
 placeTransit(city)
 connect(city,await services)
 city.plans=plans(city,await permits)
 game=new Game(city,notify,event=>sound.play(event))
 retail=retailDirectory(city.data)
 progress()
 await stage(bg?'Подготовка на града…':'Preparing city…')
 map=mapUI(game,$('radar').firstElementChild)
 view=graphics(canvas,game,matchMedia('(pointer:coarse)').matches||innerWidth<750,photo,map.guidance)
 destination=castLife(game).home
 walks=[...game.city.data.shops,...game.city.data.businesses,...game.city.data.blockViews,...metroViews(game.city),...laneVisits,...raw.park.visits]
 if(city.data.school)walks.push(city.data.school.visit)
 if(city.data.tarnovo)walks.push(...city.data.tarnovo.visits)
 walks.push(...city.data.godech)
 if(city.data.pasteur)walks.push(city.data.pasteur.visit)
 if(city.data.corner)walks.push(city.data.corner.visit)
 if(quality!=='auto')view.qualityMode(quality)
 progress()
 await stage(bg?'Данни за обектите…':'Loading records…')
 game.sites=locateSites(game,await finance)
 game.paidMap=paymentMap(game.sites,await paymentHistory)
 phone=newsroom(game,{panel,resume,store,align,canvas,dusk,rainy,insideScene,say:announce,look:()=>look,active:()=>active,project:view.project,openSite,atSite,routeSite,
  goHome:()=>startWalk(game.life.home,false),face(a){look=a;tilt=.12},
  arriveHome(){startWalk(approachHome(game.life.home),false)},
  routeHome(){
   const door=approachHome(game.life.home)
   game.nav={x:door.x,z:door.z,place:{bg:door.bg,en:'Home'}}
   navigate()
  },
  unmute(){muted=false;store.set('silent','0')},
  rain(on){rainy=on;store.set('rain',on?'on':'off');view.rain(on)},
  light(on){dusk=on;view.lighting(on)}
 })
 linkFunding(city.data,game.sites)
 stations=metroLine(city)
 city.passages=linkPassages(stations)
 metroDossier=game.sites.flatMap(s=>s.items).find(r=>r.kind==='metroLand')
 progress()
 $('records').disabled=$('missions').disabled=$('projectStart').disabled=false
 view.rain(rainy)
 if(dusk)view.lighting(true)
 align()
 animate(performance.now())
 $('numbers').disabled=$('shops').disabled=$('reportStart').disabled=$('play').disabled=false
 controls()
 const params=new URLSearchParams(location.search)
 const requested=walks.find(s=>s.id===params.get('place'))
 const project=params.get('project'),address=params.get('site')
 const stop=params.get('stop'),point=params.get('point')
 const layer=stop?'stops':point?.split('-')[0]
 const target=layer&&mobility?.layers.find(l=>l.id===layer)?.points.find(p=>
  stop?p.ref===stop:point===layer+'-'+p.url.split('/').at(-1))
 const permit=params.get('permit'),line=params.get('line')
 if(params.has('phone')){
  const tab=params.get('phone')
  muted=true;enterCity()
  panel('phone',{tab:['watch','payments','trace','desk','mail','car','tools','photos','home','radio','work'].includes(tab)?tab:'phone'})
 }else if(params.has('missions')||params.has('records')){
  if(!navigator.userActivation?.isActive)muted=true
  enterCity()
  markProject(null,params.has('missions')?'missions=1':'records=1')
  const task=tours.find(t=>t.id===Number(params.get('missions')))
  panel('records',{task,missions:params.has('missions')&&!task,key:params.get('records')})
 }else if(permit||line||requested||project||address||layer||params.has('explore')||params.has('stats')){
  if(!navigator.userActivation?.isActive)muted=true
  enterCity()
  if(permit){
   const plan=city.plans.find(q=>q.id===permit)
   if(plan)visitPlan(plan)
   else panel('map',{plans:true})
  }else if(line){
   const route=city.lines.find(r=>r.id===line)
   const index=route?.stops.findIndex(t=>t.code===stop)
   if(route&&index>=0&&index<route.stops.length-1)travelLine(route,index)
   else panel('journeys')
  }else if(requested&&params.get('inside')==='1'&&retail.places.has(requested.id)){
   visitInside(retail.places.get(requested.id),Number(params.get('floor')))
  }else if(requested){
   startWalk(requested)
   if(params.get('view')==='city')panel('map',{city:true})
  }else if(project){
   const item=lookup(game.sites.flatMap(s=>s.items),project)
   const site=item&&game.sites.find(s=>s.id===item.site)
   if(site?.pin)atSite(site,item)
   if(item&&project!==item.id)markProject({id:project})
   view.frame(tick,0,look,tilt,mode,false,true,highView);hud()
   panel('spending',{site,item,requested:project,missing:!item})
  }else if(address){
   const site=game.sites.find(s=>s.id===address)
   if(site?.visit)atSite(site,null,true)
   markProject(null,new URLSearchParams({site:address}))
   view.frame(tick,0,look,tilt,mode,false,true,highView);hud()
   panel('spending',{site,missing:!site})
  }else if(layer){
   if(!target||!visitPoint(target,new URLSearchParams(stop?{stop}:{point})))panel('spending',{view:'maps',layer})
  }else if(params.has('stats'))panel('spending',{view:params.get('stats'),layer:params.get('layer')})
  else panel('spending',{list:true})
 }
}
canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault()
 closed=true;sound.enable(false)
 alert(t('Графиката прекъсна. Презареди играта.'))
})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
boot().catch(err=>{
 console.error(err)
 text('error','За този изглед е нужен WebGL 2. ')
 const fallback=document.createElement('a')
 fallback.href=atlasURL
 fallback.textContent='Отвори публичния регистър ↗'
 $('error').append(fallback)
 $('reportStart').hidden=true
 $('play').disabled=false;text('play','Презареди');$('play').onclick=()=>location.reload()
})
