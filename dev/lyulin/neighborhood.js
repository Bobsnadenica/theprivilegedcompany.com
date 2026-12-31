import {clamp,walk,dist} from './world.js'
import {toggleBike} from './bmx.js?v=city4'
import {approachSpeaker,speakerStep} from './street-speaker.js?v=street1'

export const weatherNames=['Ясно','Дъжд','Буря','Сняг']
export const clockText=h=>[Math.floor(h)%24,Math.floor(h*60)%60].map(n=>String(n).padStart(2,'0')).join(':')
const updates=[
 'Обява · Давам под наем туба за паркомясто. Южно изложение. Включено парно.',
 'Квартални новини · Днес откриха ново паркомясто. Табела уточнява, че е пешеходна пътека.',
 'Реклама · Кафе „Преди работа“. Сега с вкус на втори болничен.',
 'Прогноза · Край спирките се очакват локални превалявания от преминаващи автомобили.',
 'Обява · Разменям две плочки за тротоар за една, която не пръска.'
]
const stories=[
 ['Ти от телевизията ли си?','„Снимай и нашия вход.“','Баба Недка пази тетрадка с датите на три ремонта.','Прегледай договорите','Питай за точния обект и годината.','payments','Поискай рецептата за мекици','Записа я на гърба на протокола.','meal'],
 ['Мястото е мое','Туба пази паркомястото.','Върху нея някой е написал „Частна собственост на входа“.','Премести тубата','Отдолу пишеше „Резервирано“.','energy','Мини пеша','Бензинът пак поскъпна.','rest'],
 ['Ремонт на ремонта','„Това тук вече го разкопаваха.“','Съсед иска да провериш кой е получил парите.','Виж преводите','Провери по име на обект.','payments','Започни проверка','Избери сигнал и свери сумата.','mail'],
 ['Контрола!','„Билетчето, моля.“','Контрольорът те заговаря на спирката.','Вземи билет · 1 €','За следващото пътуване.','ticket','Продължи пеша','Този път ще спестиш един билет.','rest'],
 ['Домоуправителят','„Събираме за асансьора.“','Пликът е празен. До него пише „Фонд бъдеще“.','Дай 2 €','Асансьорът стига до втория.','dues','Поискай отчет','Касиерът спешно излезе в отпуск.','desk'],
 ['Не съм спрял','„Чакам човек.“','Колата е на аварийни от вчера.','Провери маршрута','Избери обход през картата.','map','Изчакай човека','Вече чакаш и ти.','rest'],
 ['Мама звъни','„И да вземеш хляб!“','Сирените заглушават списъка за пазаруване.','Вдигни','„Сложи си поне шапка като тичаш!“','rest','Пропусни','Ще ти остави бележка.','home'],
 ['Това куче не хапе','Кучето има друго мнение.','Погледът му е прикован в закуската ти.','Сподели закуската','Спечели приятел. Изгуби баничка.','energy','Отдалечи се бавно','Сега то разхожда теб.','rest'],
 ['Обществено обсъждане','Петима говорят едновременно.','„Парк!“ • „Гаражи!“ • „Магазин!“ • „Тишина!“ • „Кой ми запуши колата?“','Виж документите','Провери какво е записано.','desk','Избери сигнал','Провери твърдение по източник.','mail'],
 ['Знаеш ли кой съм аз?','„Колата я взех вчера!“','Водачът оглежда одрасканата броня.','Предложи сервиз','Запази адреса на сервиза.','car','Извини се','Прие извинението след дълга лекция.','rest']
].map(([t,q,s,a,b,c,x,y,z])=>[t,q,s,[a,b,c],[x,y,z]])
import {chassis} from './ride-dynamics.js?v=city4'
export {chassis}
export const drives=['Предно','Задно','4×4','Бус']
const serviceFee='Няма достатъчно игрови пари.'
export function district(game,api){
 const {say}=api,book=()=>api.book(),info=()=>book().info
 const d={hour:api.dusk?18:12,weather:api.rainy?1:0,energy:100,cycle:true,events:stories,say,
  actions:['Клек / изправяне','Претърколи се','Блокирай','Седни на пейка','Кафе · 2 €','Баничка · 3 €','Почивка за цигара','Шумна разходка','Избутай','Скрий се'],
  setHour(h){d.hour=h;api.light(h<8||h>16);say(clockText(h))},
  setWeather(i){d.weather=i;api.rain(i===1||i===2);say(weatherNames[i])},
  dress(i){alter(0x253136,[0x192039,0xdf9028,0x186253,0x90263c,0x86bdd9][i]);info().suit=i},
  hair(i){alter(0x251d1c,[0x181616,0x824227,0xb8b8b2][i]);info().hair=i},
  call(who){const line=who==='mum'?game.life.message:updates[news++%updates.length];log(line);say(line)},
  resolve(i,reply,action){
   const fee={ticket:1,dues:2}[action]
   if(fee&&!book().credit(stories[i][0],-fee)){say(serviceFee);api.resume();return}
   if(action==='meal'||action==='rest')d.energy= Math.min(100,d.energy+20)
   if(action==='energy')d.energy=Math.max(0,d.energy-10)
   if(d.event===i)d.event=null
   book().award('event'+i,stories[i][0],10,0)
   log(reply)
   if(action==='map')api.panel('map')
   else if(['desk','payments','mail','car','home'].includes(action))api.panel('phone',{tab:action})
   else{api.resume();say(reply)}
  },
  delivery(){
   if(game.nav?.courier){game.nav=null;delivery=null;say('Доставката е отменена.');return}
   if(game.nav)return 'Завърши текущия маршрут или го прекрати от паузата.'
   const pins=game.sites.filter(s=>s.pin&&s.visit&&dist(game.player,s.pin)>100).sort((a,b)=>dist(game.player,a.pin)-dist(game.player,b.pin))
   if(!pins.length)return 'Няма свободни поръчки.'
   const s=pins[deliveries++%Math.min(pins.length,5)]
   delivery=game.nav={...s.visit,courier:true,place:{bg:'Куриер · '+s.place}}
   say('Документи за '+s.place)
  },
  keep(){
   const v=game.ride
   if(v?.type!=='car')return 'Седни в автомобил, за да го запазиш.'
   if(game.encounter.wanted)return 'Първо приключи преследването.'
   remember(v);say('Автомобилът е запазен.')
  },
  buy(){
   if(unavailable())return unavailable()
   const v=available()
   if(!v)return 'Няма свободна кола.'
   if(info().cash<80)return serviceFee
   const error=d.summon(v)
   if(error)return error
   book().credit('Покупка на автомобил',-80)
   remember(v)
  },
  summon(buying){
   if(unavailable())return unavailable()
   const spec=buying?{id:buying.id,color:buying.color,name:'Покупката е готова.'}:info().car
   if(!spec)return 'Запази автомобил от гаража.'
   // Traffic and parked bodies have independent number spaces. Restore
   // the actual vehicle rather than changing the colour of a parked copy.
   const v=buying||(spec.body!=null
    ?[...game.taken,...game.traffic].find(c=>c.bodyNumber===spec.body&&!c.service&&!game.loose.has(c))
    :game.cars.find(c=>c.type==='car'&&c.id===spec.id))
   if(!v&&spec.body!=null)return 'Колата се движи в трафика. Избери запазена паркирана кола.'
   if(!v)return 'В момента няма свободен автомобил.'
   const road=game.city.street(game.person.x,game.person.z)
   const spot=Number.isFinite(road.d)&&[0,6,-6,12,-12,18,-18].map(k=>walk(road,road.yaw,k)).find(p=>
    game.space(p,road.yaw)&&dist(p,game.tram)>9&&game.nearCars(p,12).every(c=>c===v||dist(c,p)>5)&&game.traffic.every(c=>dist(p,c)>5))
   if(!spot)return 'Няма място за колата. Приближи свободна улица.'
   if(game.traffic.includes(v))game.releaseDriver(v)
   Object.assign(v,{...spot,yaw:road.yaw,claimed:true,color:spec.color,speed:0,curb:false})
   game.loose.delete(v);game.carIndex?.update(v)
   game.enter(v);api.align();say(spec.name)
  },
  twoWheels(i){
   if(unavailable())return unavailable()
   const p=game.person,old=game.parkedBike
   game.parkedBike={x:p.x,z:p.z,yaw:p.yaw,variant:i}
   if(!toggleBike(game)){game.parkedBike=old;return 'Премести се на свободно място.'}
   say(['BMX','Електрическа тротинетка','Мотор','Скутер'][i]+' · Е за слизане')
  },
  vehicle(i){
   const v=game.ride
   if(!v||!['car','van'].includes(v.type))return 'Качи се в кола или бус.'
   if(i>=6&&(Math.abs(v.speed)>.5||game.encounter.wanted))return 'Спри на безопасно място извън преследване.'
   if(i===0)d.cockpit=!d.cockpit
   if(i===1)v.lights=!(v.lights??(d.hour<7||d.hour>18))
   if(i>=2&&i<=4)v.blink=v.blink===i?0:i
   if(i===5)v.wipe=!(v.wipe??game.rainy)
   if(i===6)v.hood=!v.hood
   if(i===7)v.boot=!v.boot
   if(i===8){
    if(!book().credit('Ремонт',-10))return serviceFee
    Object.assign(v,{wear:0,crashed:null,damage:null,brokenWindow:0,flat:0,hood:false,boot:false})
    say('Колата е ремонтирана.')
   }
   if(i===9){
    if(!book().credit('Автомивка',-3))return serviceFee
    v.dirt=0;v.clean=true;say('Колата е измита.')
   }
  }
 }
 game.district=d
 let news=0,delivery,deliveries=0,rides=0,tramStop,clock=0,next=35,weatherTime=135,bulletin=47,priorWanted=false
 function log(line){info().chat.unshift(line);info().chat.length=Math.min(15,info().chat.length);book().save()}
 function unavailable(){
  if(game.encounter.wanted)return 'Изчакай края на преследването.'
  if(game.ride||game.carAction||game.bike||game.passage||game.vault||game.jumped||game.stories.active)return 'Застани на улицата пеша.'
 }
 function available(){return game.cars.find(v=>v.type==='car'&&!game.loose.has(v)&&!v.wear)}
 function remember(v){
  info().car={id:v.id,body:v.taken?v.bodyNumber:null,color:v.color,name:'Автомобил №'+(v.id??v.bodyNumber)+' · '+drives[chassis(v)]}
  book().save()
 }
 function alter(code,colour){
  const colours=new Map(game.life.colours)
  colours.set(code,colour)
  game.person.life=game.life={...game.life,colours}
 }
 d.init=()=>{
  d.cycle=info().cycle!==false
  if(Number.isInteger(info().suit))d.dress(info().suit)
  if(Number.isInteger(info().hair))d.hair(info().hair)
 }

 d.doAction=i=>{
  if(game.ride||game.bike||game.carAction||game.vault||game.jumped||game.stories.active||game.passage)return 'Застани на тротоара.'
  const p=game.person
  if(i===0){d.low=!d.low;say(d.low?'Приклекна · още веднъж за изправяне':'Изправи се');return}
  if(i===1){
   if(d.energy<12)return 'Почини си за момент.'
   d.roll=.62;d.energy-=12;return
  }
  if(i===2){d.block=3;say('Защита за три секунди');return}
  if(i===8){
   if(!game.encounter.free)return 'Приближи пеша.'
   d.push=.4;game.encounter.punch();return
  }
  if(i===9){
   const a=[0,1.57,3.14,-1.57].find(a=>{const q=walk(p,a,1.2);return game.city.blocks(q.x,q.z,.55)||game.city.obstacle(q.x,q.z,.55)})
   if(a==null)return 'Приближи плътна стена за прикритие.'
   d.low=true;p.yaw=a+Math.PI;say('Прикритие · тръгни за излизане')
  }
  const fee=i===4?2:i===5?3:0
  if(fee&&!book().credit(d.actions[i],-fee))return serviceFee
  if(i===7){d.low=false;game.sound('bell');say('„Свободен тротоар! Снимайте, докато го има!“');return}
  d.pose=i;d.rest=i===3||i===9?60:3
  if(i===3){
   const b=game.city.seats?.find(s=>!s.barrier?.broken&&dist(s,p)<3)
   if(!b){d.pose=null;d.rest=0;return 'Приближи пейка в парка или край улицата.'}
   d.seat=b;p.yaw=b.yaw
  }
  if(i===4||i===5){
   d.energy=100
   game.encounter.health=Math.min(100,game.encounter.health+(i===5?25:10))
  }
 }
 d.meet=i=>{
  if(i===6)return 'Мама ще се обади по телефона.'
  if(game.nav||game.stories.active||game.encounter.wanted||game.ride||game.carAction||game.bike||game.passage||game.jumped||game.vault)
   return 'Излез пеша на улицата и приключи текущата задача.'
  const speaker=approachSpeaker(game,i,api.look?.()??game.person.yaw)
  if(!speaker)return 'Застани на тротоар и погледни към свободно място.'
  speaker.life=game.life
  d.speaker=speaker;d.event=i;next=clock+75
  log('Случка · '+stories[i][0])
 }
 d.step=(dt,key)=>{
  const p=game.person,v=game.ride,c=game.encounter,foot=!v&&!game.bike
  clock+=dt
  if(d.cycle)d.hour=(d.hour+dt*.022)%24
  if(info().forecast&&clock>weatherTime){weatherTime=clock+135;d.setWeather((d.weather+1)%4)}
  if(info().radio&&clock>bulletin){bulletin=clock+70;d.call('radio')}
  if((game.completed||0)>rides){book().credit('Превоз на пътник',10);rides=game.completed}
  if(delivery&&game.nav!==delivery){
   if(dist(game.player,delivery)<11){book().credit('Куриер',12);say('Доставено · +12 €');book().award('delivery','Първа доставка',20,0)}
   delivery=null
  }
  if(v===game.tram&&Math.abs(v.speed)<.25){
   const s=game.city.stops.find(s=>Math.abs(v.s-s.s)<9)
   if(s&&s!==tramStop){
    if(tramStop){say('Спирка · +5 €');book().credit('Ватман',5)}
    tramStop=s
   }
  }else if(v!==game.tram)tramStop=null
  if(v&&['car','van'].includes(v.type)){
   const speed=Math.abs(v.speed)
   v.dirt=clamp((v.dirt||0)+speed*dt*(game.rainy?.0008:.00028),0,1)
   if(speed>4)v.hood=v.boot=false
   if((v.wear||0)>.76&&speed>3)v.wear=Math.min(1,v.wear+dt*.002)
   if(v.wear>.68&&!v.flat){v.flat=v.lean>0?1:-1;say('Спукана гума · Телефон → Гараж → Сервиз')}
   v.gear=v.speed<-.1?-1:Math.min(5,1+Math.floor(speed/7.6))
   v.rpm=900+Math.min(5500,speed*580/Math.abs(v.gear)+Math.abs(key.go)*680)
  }else d.cockpit=false
  for(const name of ['rest','roll','block','push','slow'])d[name]=Math.max(0,(d[name]||0)-dt)
  if(d.pose!=null&&(!d.rest||key.go||key.steer||!foot||game.carAction||game.jumped||c.locked)){
   if(d.pose===9)d.low=false
   d.pose=null;d.seat=null
  }
  if(!foot||game.vault||game.carAction||game.passage){d.roll=0;d.low=false;d.block=0}
  const run=foot&&!game.passage&&!game.nav?.course&&key.run&&p.speed>3.6
  d.energy=clamp(d.energy+dt*(run?-3:d.rest?12:5),0,100)
  if(d.energy<=.1)d.wind=true
  if(d.energy>24)d.wind=false
  if(d.wind&&foot&&!game.nav?.course)key.run=false
  if(d.roll){key.go=1;key.steer=0}
  if(foot&&game.city.data.park?.contains(p.x,p.z)&&!game.passage&&!game.jumped){
   d.swim=game.city.data.park.wet(p.x,p.z)
  }else d.swim=false
  if(clock>(d.gazeTime||0)){
   d.gazeTime=clock+.28
   const target=d.speaker||c.actors.find(a=>!a.dead&&a.model.visible&&dist(a,p)<4)||game.dogs.find(a=>dist(a,p)<6)
   d.glance=target?Math.atan2(target.x-p.x,target.z-p.z):null
  }
  const angle=(d.glance??p.yaw)-p.yaw
  const gaze=Math.atan2(Math.sin(angle),Math.cos(angle))
  d.gaze=(d.gaze||0)+((Math.abs(gaze)<1.55?gaze*.65:0)-(d.gaze||0))*(1-Math.exp(-dt*5))
  d.limp=c.health<32&&foot
  d.poseWeight=(d.poseWeight||0)+((d.low||d.pose===3?1:0)-(d.poseWeight||0))*(1-Math.exp(-dt*12))
  // Compare the peak with the landing surface, not with the last frame
  // before ground contact. A normal standing jump peaks at about 1.95 m.
  if(foot&&game.airborne&&!game.vault&&!game.passage)d.jumpHeight=Math.max(d.jumpHeight||0,game.jumped)
  else{
   if(foot&&d.jumpHeight>2.25&&!game.support&&!game.passage&&!game.vault&&!c.locked&&!c.over&&!game.nav?.course)d.roll=.62
   d.jumpHeight=0
  }
  if(!priorWanted&&c.wanted){d.event=6;next=clock+55}
  if(priorWanted&&!c.wanted)d.event=null
  priorWanted=c.wanted
  speakerStep(game,d,dt)
  if(v)d.arrivedBy=v.type
  if(clock>=next&&foot&&!game.nav&&!c.wanted&&!game.stories.active&&!game.passage){
   const i=d.arrivedBy==='bus'?3:d.arrivedBy==='car'?5:dist(game.life.home,p)<30?4:game.dogs.some(x=>dist(x,p)<8)?7:[0,1,2,8][Math.floor(clock/75)%4]
   if(d.meet(i))next=clock+4
   else d.arrivedBy=null
  }
 }
 return d
}
