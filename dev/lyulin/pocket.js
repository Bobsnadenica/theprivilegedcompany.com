import {t} from './language.js?v=morning1'
import {setHidden} from './hud.js?v=fast1'
import {terrace,pace} from './rooftop.js?v=city4'
import {roofStructure} from './buildings.js?v=motors21'
import {neighbour} from './street-leads.js?v=city4'
import {cityWatch} from './city-watch.js?v=city4'
import {speakers} from './street-speaker.js?v=street1'
import {reporter} from './newsroom.js?v=morning1'
import {district,drives,chassis,clockText} from './neighborhood.js?v=street1'
import {dist,walk} from './world.js'
import {money,ids} from '../public-money/model.js'
import {statement} from './notebook.js?v=city4'
import {taxiToggle} from './rides.js'
const el=id=>document.getElementById(id)
function clips(canvas,say){
 let jobs=[],timer,stream,active=false
 function start(){
  const recorder=new MediaRecorder(stream,{videoBitsPerSecond:1500000}),chunks=[]
  const job={recorder}
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  recorder.onstop=()=>{
   if(!job.save||!chunks.length)return
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}))
   a.download='lyulin.'+(recorder.mimeType.includes('mp4')?'mp4':'webm')
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  recorder.start()
  jobs.push(job)
  if(jobs.length>2){const r=jobs.shift().recorder;if(r.state!=='inactive')r.stop()}
 }
 function schedule(){
  clearInterval(timer)
  timer=setInterval(()=>{try{start()}catch{stop(false)}},6000)
 }
 function stop(save){
  clearInterval(timer);timer=null
  jobs.forEach((job,i)=>{job.save=save&&!i;if(job.recorder.state!=='inactive')job.recorder.stop()})
  stream?.getTracks().forEach(t=>t.stop())
  jobs=[];active=false;el('handset').classList.remove('recording')
 }
 window.addEventListener('pagehide',()=>stop(false))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(false)})
 return {toggle(){
  if(active){stop(true);say('Записът е спрян.');return}
  if(!canvas.captureStream||!window.MediaRecorder)return 'Записът не се поддържа в този браузър.'
  try{
   stream=canvas.captureStream(24)
   start();active=true;schedule()
   el('handset').classList.add('recording')
   say('Запис на играта · натисни отново за сваляне')
  }catch{stop(false);return 'Записът не е достъпен на това устройство.'}
 },pause(hold){
  if(!active)return
  if(hold){clearInterval(timer);timer=null}
  else if(timer==null)schedule()
  for(const {recorder:r} of jobs){
  if(hold&&r.state==='recording')r.pause()
  if(!hold&&r.state==='paused')r.resume()
 }}}
}
export function newsroom(game,api){
 const {panel,say,canvas}=api
 let phone,track,station,played=false
 const movies=clips(canvas,say)
 const local=district(game,{...api,book:()=>phone.book})
 const blocked=()=>game.encounter.wanted?'Изчакай края на преследването.':game.carAction||game.passage?'Първо излез на улицата.':''
 const transport=kind=>{
  if(blocked())return blocked()
  game.travel(kind);api.align()
 }
 const camera=()=>{
  if(game.encounter.wanted||game.passage||game.carAction)return 'Намери спокойно място навън.'
  game.lens={zoom:1,up:0,back:0}
  el('focusZoom').value=1
  el('focusUp').value=0
  document.body.dataset.photo='1'
  api.align()
 }
 const roof=()=>{
  if(blocked())return blocked()
  const home=game.life.home
  // A block can have multiple roof levels. Use a real upper section,
  // never a terrace floating above a lower wing or inside a taller one.
  const shells=game.city.shells?.get(home.block)
  const deck=shells?.length?[...shells].sort((a,b)=>b.top-a.top).map(s=>terrace(s,home)).find(Boolean):
   terrace(roofStructure(game.city.data,home.block),home)
  if(!deck)return 'Няма достъпна тераса на този блок.'
  api.goHome()
  const err=camera()
  if(err)return err
  game.lens.deck=deck
  if(!phone.book.info.trophies.some(t=>t.id==='press'))deck.prize=walk(deck,deck.heading,deck.size-.85,.46)
  document.body.dataset.photo='roof'
  api.face(deck.heading)
  say(deck.prize?'Тераса · открий златната прескарта':'Панорама · бл. '+home.brand)
 }
 const end=()=>{delete game.lens;delete document.body.dataset.photo;api.align()}
 const listen=enabled=>{
  movies.pause(!enabled.playing)
  played=enabled.sound&&enabled.playing
  tune()
 }
 const tune=()=>{
  if(!phone?.book.info.radio||!played){track?.pause();return}
  const name=game.encounter.wanted?'pursuit':'casework'
  if(name!==station){
   track?.pause();station=name
   track=new Audio('./'+name+'.mp3')
   track.loop=true;track.volume=.34
  }
  if(track.paused)track.play().catch(()=>{station=null;played=false;say('За радиото включи звука от иконата.')})
 }
 phone=reporter(game,{...api,transport,camera,roof,replay:movies.toggle,
  snap(pedal=false){
   if(!game.stories.available||game.stories.active||game.bike)return 'Изчакай свободен момент на улицата, пеша.'
   const car=pedal&&game.stories.parkingTarget
   if(pedal&&!car)return 'Приближи се пеша до паркирана кола.'
   game.stories.picture(api.look(),car)
  },
  taxi(){
   if(game.ride?.type!=='car'||game.encounter.wanted||game.nav&&!game.nav.taxi)return 'Седни в автомобил без активен маршрут или преследване.'
   taxiToggle(game)
  },
  callTaxi(){
   if(blocked())return blocked()
   if(!phone.book.credit('Такси до дома',-5))return 'Недостатъчна сума.'
   api.goHome();say('Такси до дома · 5 €')
  },
  apartment(){
   if(blocked())return blocked()
   api.arriveHome()
  },
  radio(){
   phone.book.info.radio=!phone.book.info.radio
   phone.book.save()
   if(phone.book.info.radio){api.unmute();local.call('radio')}
   else say('Радиото е изключено.')
  },
  investigate(){
   game.investigating=!game.investigating
   say(game.investigating?'Разследване · докосни сумата за документите':'Край на наблюдението')
  }
 })
 local.init()
 const city=cityWatch(game,phone.book,say)
 const hint=el('nd-event'),meter=el('nd-power'),lookout=el('nd-find')
 const open=()=>panel('phone')
 el('handset').onclick=open
 hint.onclick=()=>{if(prior==='talk')panel('phone',{tab:'interview'});else if(local.event!=null)panel('phone',{tab:'event',i:local.event})}
 el('focusZoom').oninput=e=>game.lens.zoom=+e.target.value
 el('focusUp').oninput=e=>game.lens.up=+e.target.value
 el('focusDone').onclick=end
 el('focusShoot').onclick=()=>{game.captureRequest=true}
 let scanTime=-1,expected,focus,prior,nextChat=0,passer
 function step(dt,key){
  local.step(dt,key);city()
  if(!game.ride&&game.encounter.wanted&&game.encounter.over)game.investigating=false
  if(played&&phone.book.info.radio&&station!==(game.encounter.wanted?'pursuit':'casework'))tune()
 }
 function hud(){
  phone.capture()
  const v=game.ride
  if(game.lens&&game.captureRequest===false){game.captureRequest=null;say('Кадърът е в телефона.')}
  const power=Math.round(local.energy)
  setHidden(meter,!!(v||power>96||game.passage||game.bike))
  if(!meter.hidden&&meter.value!==power){meter.value=power;meter.title=t('Сили · '+power+'%')}
  if(game.investigating&&game.time>=nextChat){nextChat=game.time+.32;passer=neighbour(game)}
  const resident=local.speaker
  const active=local.event??(game.investigating&&passer&&!game.encounter.wanted&&!v?'talk':null)
  setHidden(hint,active==null||!!(game.passage||game.nav||game.encounter.over||game.stories.active||game.bike))
  const speaking=resident&&active===resident.i
  if(speaking){
   const point=api.project(resident,2.1)
   hint.hidden||=!resident.ready||!point.visible
   hint.dataset.speaker=speakers[active][0]
   hint.style.setProperty('--who-x',Math.round(point.x)+'px')
   hint.style.setProperty('--who-y',Math.round(point.y)+'px')
  }else if(hint.hasAttribute('data-speaker'))hint.removeAttribute('data-speaker')
  if(!hint.hidden&&prior!==active){
   prior=active;hint.textContent=speaking?speakers[active][1]+'  ›':prior==='talk'?'Питай минувач  ›':'✉  '+local.events[prior][0]+'  ›'
  }
  const car=el('nd-dash')
  setHidden(car,!(v&&local.cockpit))
  if(!car.hidden){
   const label=clockText(local.hour)+'  ·  '+drives[chassis(v)]+'   '+(v.gear===-1?'R':v.gear||1)+'  /  '+Math.round(Math.abs(v.speed)*3.6)+' км/ч   ·  '+Math.round((v.rpm||0)/100)*100+' об/мин'+(v.flat?'  ⚠ Гума':'')
   if(car.textContent!==t(label))car.textContent=t(label)
  }
  setHidden(lookout,!game.investigating||!!(game.passage||game.encounter.wanted||game.encounter.over||game.nav?.field))
  if(document.body.hasAttribute("data-investigating")===lookout.hidden)document.body.toggleAttribute("data-investigating",!lookout.hidden)
  if(!lookout.hidden&&game.time>scanTime){
   scanTime=game.time+.24
   const list=game.sites.filter(s=>s.pin&&dist(s.pin,game.player)<320)
   const top=list.sort((a,b)=>dist(a.pin,game.player)-dist(b.pin,game.player))[0]
   if(expected!==top||!focus){
    expected=top
    lookout.onclick=top?()=>phone.bySite(top):()=>panel('phone',{tab:'payments'})
    const rows=top?Object.values(ids).filter(r=>r.type!=='shared'&&r.point?.[2]===top.id):[]
    const sum=statement(rows)
    const years=[...new Set(rows.filter(r=>r.month&&r.paid!=null).map(r=>r.year))].sort().join('–')
    focus=top?top.place+' · '+(sum.count?'СЕБРА '+years+' · '+money(sum.total/100):'Документи'):'Избери обект'
    lookout.style.borderColor=top?.level==='check'?'#ff646b':sum.count?'#ffdb59':'#ffa444'
   }
   lookout.textContent=(top?Math.round(dist(top.pin,game.player))+' м  /  ':'')+focus+'  ›'
  }
 }
 function panorama(dt,key,look){
  const deck=game.lens?.deck
  if(deck&&pace(deck,key,dt,look)&&phone.book.award('press','Златна прескарта',35,10))say('Златна прескарта · +35 точки')
 }
 return {...phone,step,hud,listen,end,home:open,local,panorama}
}
