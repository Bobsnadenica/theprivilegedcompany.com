import {walk,dist} from './world.js'
// Dispatch only from the traffic and pedestrian pools that exist on screen.
// Distant cars still obey lights, tram priority and the ordinary collision grid.
export function cityWatch(game,book,say){
 const c=game.encounter,d=game.district
 let next=0,reply=0,handled,medical,patrol,lastHorn,stars=0
 const assign=(t,service)=>{t.service=service;t.serviceUntil=game.time+30;return t}
 const approaching=(t,p)=>dist(t,p)>8&&dist(t,p)<106&&dist(walk(t,t.yaw,5),p)<dist(t,p)
 const vehicle=p=>game.traffic.filter(t=>!t.parking&&!t.service&&!t.crashed&&!game.loose.has(t)&&approaching(t,p))
   .sort((a,b)=>dist(a,p)-dist(b,p))[0]
 function respond(point,role){
  const t=vehicle(point)
  if(t){assign(t,role);t.goal=point;return t}
 }
 function arrival(t){
  if(t.stopped||t.crashed||game.loose.has(t)||!t.goal||dist(t,t.goal)>22||game.city.transitLane?.(t,t.yaw))return
  t.stopped=true;t.hold=game.time+6
  if(t.service==='патрул'&&c.wanted){
   const landing=game.landing(walk(t,t.yaw,0,2.7))
   if(landing&&dist(t,landing)<6)c.dispatch?.(game.player,1+c.response.reserves,landing)
   if(c.level>=2)t.hold=game.time+10
  }else if(t.service==='линейка'){
   if(!c.wanted&&dist(game.person,t)<24&&!c.over){
    c.health=Math.min(100,c.health+35)
    say('Екип на място · първа помощ')
   }
  }else if(t.service==='помощ'){
   say('Пътна помощ · за ремонт отвори Гараж')
  }
 }
 return ()=>{
  const now=game.time,p=game.player
  if(c.arrest&&!handled){
   handled=true
   const info=book.info,fee=Math.min(info.cash,5+5*c.stars)
   if(fee)book.credit('Глоба при задържане',-fee)
   if(game.ride?.type==='car'){
    game.ride.claimed=false
    if(info.car&&(game.ride.taken?info.car.body===game.ride.bodyNumber:info.car.id===game.ride.id)){info.impound=info.car;delete info.car}
   }
   info.chat.unshift('Районно управление · глоба '+fee+' €'+(info.impound?' · колата е на наказателен паркинг.':''))
   book.save()
  }else if(!c.arrest)handled=false
  if(now<next)return
  next=now+.25
  const scene=d.rescue
  if(scene&&now-scene.at<16){
   if(!scene.vehicle)scene.vehicle=respond(scene,'помощ')
  }else if(scene)d.rescue=null
  if(c.health<44&&!c.over&&!medical)medical=respond({...point(p)},'линейка')
  if(c.health>58||!medical?.service)medical=null
  if(c.wanted&&!c.over){
   if(stars!==c.stars||!c.where)c.where=point(p)
   if(now>reply||stars<c.stars){
    const t=respond(c.where,'патрул')
    if(t)patrol=t
    reply=now+(t?16:2)
   }
  }else{
   if(stars&&patrol){patrol.goal=null;patrol.hold=0}
   const t=game.traffic.find(t=>t.bodyNumber===12&&!t.parking&&!t.service&&!t.crashed)
   if(t)assign(t,'патрул')
  }
  stars=c.stars
  for(const t of game.traffic){
   if(t.service){
    if(t.serviceUntil<now||t.taken||dist(p,t)>205){t.service=t.goal=t.hold=t.stopped=null;continue}
    if(t.goal)arrival(t)
    if(t.service==='патрул'&&c.wanted&&!game.passage&&dist(p,t)<25&&c.sees(t,p)){
     c.where=point(p);c.suspect=game.ride||c.suspect
     if(!t.stopped)t.goal=c.where
     if(c.suspect===game.ride&&game.ride)c.lost=0
    }
   }
   if(game.toot>0&&dist(p,t)<9&&now>(lastHorn||0)){
    lastHorn=now+12;t.angry=now+2
    say('Шофьор · „И моят работи!“')
   }
  }
  if(game.shock?.speed>8&&game.time-game.shock.time<.5){
   const a=c.actors.find(a=>!a.fight&&!a.hit&&!a.dead&&!a.officer&&a.model.visible&&dist(a,p)<14&&c.sees(a,p))
   if(a)a.filming=now+4
  }
 }
}
const point=p=>({x:p.x,z:p.z})
