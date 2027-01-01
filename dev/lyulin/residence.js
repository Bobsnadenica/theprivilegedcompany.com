import {walk,turn,clamp,dist,rand} from './world.js'

// Dimensions in metres. Only the outside position belongs to the city map.
export const H=3.36,TOP=3*H,FRONT=4.5,BACK=7.6,DOOR=9.6
export const furniture=[
 ['sofa',-3.98,17.12,1.52,4.52],['table',-2.27,17.3,1.09,2.38],
 ['tv',4.49,17.28,.8,3.38],['desk',0,20.12,3.45,1.04],
 ['bed',-7,18.64,2.72,3.77],['wardrobe',-7,10.36,3.38,1.08],
 ['stove',8.37,16,1.04,8.35],['fridge',6.73,19.93,1.4,1.41],
 ['dining',6.33,16.9,1.5,1.78],['books',-3.49,10.2,2.67,.88]
]
// One fictional home per life. Leave the central path, doors and work desk
// clear. Both the renderer and the walk/camera collision tests use this plan.
export function apartmentPlan(seed=1105){
 const rng=rand(seed),mirror=rng()<.5?-1:1
 const lounge=rng()*1.28-.7
 const layout=furniture.map(([item,x,z,w,d])=>{
  if(['sofa','table','tv'].includes(item)){x*=mirror;z+=lounge}
  if(item==='books')x*=mirror
  if(item==='bed')x+=rng()*.52-.26
  if(item==='dining')z+=rng()*.75-.25
  if(item==='wardrobe')z+=rng()*.47
  return [item,x,z,w,d]
 })
 return {seed,mirror,lounge,layout,unit:9+Math.floor(rng()*4),palette:Math.floor(rng()*4)}
}
export function frontDoor(home){
 const [x,z]=home.door
 return {x,z,yaw:Math.atan2(x-home.x,z-home.z)}
}
export function approachHome(home){
 const door=frontDoor(home)
 return {...walk(door,door.yaw,-5),door:home.door,tilt:0,bg:'Дом · бл. '+home.brand}
}
export function walkingHome(p,home,key,look){
 const {x,z,yaw}=frontDoor(home),dx=p.x-x,dz=p.z-z
 const depth=-dx*Math.sin(yaw)-dz*Math.cos(yaw)
 return depth>-.24&&depth<1.8&&Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<1.15&&
  Math.hypot(key.go,key.steer)>.08&&Math.cos(look+Math.atan2(key.steer,key.go)-yaw)>.25
}

export function residence(life){
 return {kind:'residence',place:{name:'Дом · бл. '+life.home.brand},personal:true,plan:apartmentPlan(life.flatSeed),
  x:0,z:.83,y:0,yaw:0,look:0,speed:0,time:0,speech:0,reply:'',visits:0,
  mother:{x:6.92,z:14.15,yaw:1.6,speed:0},lift:{y:0,door:0,locked:false,trip:null}}
}
const floor=y=>Math.round(y/H)
export function zone(p){
 if(p.lift.trip?.rider)return 'lift'
 if(p.z>DOOR)return p.x>5?'kitchen':p.x< -5?'bedroom':'flat'
 if(p.x>4&&p.z>=3)return 'stairs'
 return floor(p.y)?'floor-'+floor(p.y):'lobby'
}
export function homeHint(p){
 if(p.lift.trip?.rider)return 'Асансьор '+(p.lift.trip.to?'↑ 3':'↓ П')+'  ·  '+(floor(p.y)||'П')
 if(p.z>DOOR)return p.x>5?'Кухня':p.x< -5?'Спалня · почивка':'Кухня вляво · спалня вдясно'
 if(p.x>4&&p.z>3){
  const level=Math.min(2,Math.floor(p.y/H))
  return 'Стълби · '+(level?'етаж '+level:'партер')+' ↔ '+(level+1)
 }
 if(p.lift.trip)return 'Асансьорът идва'
 if(p.lift.locked)return p.y?'Напред към дома':'Назад към улицата'
 if(p.y===TOP)return 'Етаж 3 · вкъщи през зелената врата'
 if(!p.y)return 'Асансьор ↑ 3 · стълби вляво'
 return 'Етаж '+floor(p.y)+' · още '+(3-floor(p.y))+' до дома'
}

// Each return flight meets the other on a half-landing. Pick the nearest
// continuous surface, so crossing beneath a higher flight can't change floors.
export function footing(p,x,z,camera=false){
 if(z>DOOR-.29){
  if(p.y!==TOP||Math.abs(x)>8.62||z>20.67)return
  if(z<DOOR+.3&&Math.abs(x)>1.03)return
  if(Math.abs(Math.abs(x)-5)<.37&&(z<13.02||z>15.37))return
  if(p.plan.layout.some(([,a,b,w,d])=>Math.abs(a-x)<w/2+.24&&Math.abs(b-z)<d/2+.24))return
  if(!camera&&Math.hypot(x-p.mother.x,z-p.mother.z)<.64)return
  return TOP
 }
 if(x< -4.46||x>8.06||z<.16||z<.35&&(p.y!==0||Math.abs(x)>1.04))return
 if(z>2.7&&Math.abs(x-4)<.31)return
 if(x>4&&z>3){
  if(z<6.87&&Math.abs(x-6.18)<.34)return
  const half=clamp((z-3)/3.6,0,1)/2,offset=x<6.18?half:1-half
  const y=(Math.round(p.y/H-offset)+offset)*H
  if(y<0||y>TOP)return
  return y
 }
 if(z>FRONT-.24&&z<BACK+.24&&Math.abs(x)<1.86){
  if(Math.abs(x)>1.14||p.lift.y!==p.y)return
  if(!camera&&p.lift.door<.87)return
 }
 return floor(p.y)*H
}
function elevator(p,dt){
 const l=p.lift
 if(l.trip){
  const t=l.trip
  t.time+=dt
  const f=clamp((t.time-.43)/3.7,0,1)
  l.y=t.from+(t.to-t.from)*f*f*(3-2*f)
  l.door=clamp(Math.max(1-t.time/.43,(t.time-4.13)/.46),0,1)
  if(t.rider){p.y=l.y;p.speed=0}
  if(t.time>4.59){l.y=t.to;l.door=1;l.trip=null}
  return t.rider
 }
 const near=Math.abs(p.x)<1.86&&p.z>2.03&&p.z<9.5&&(p.y===0||p.y===TOP)
 const inside=p.z>FRONT-.24&&p.z<BACK+.24&&Math.abs(p.x)<1.2
 if(!inside)l.locked=false
 if(near&&p.y!==l.y){
  l.trip={from:l.y,to:p.y,time:0,rider:false}
 }else if(!l.locked&&inside&&Math.abs(p.z-(FRONT+BACK)/2)<.15){
  l.trip={from:l.y,to:TOP-l.y,time:0,rider:true}
  l.locked=true
  p.speed=0
  return true
 }else l.door=clamp(l.door+(near?1:-1)*dt*2.7,0,1)
 return false
}
function mother(p,dt){
 const m=p.mother,guest=p.z>=DOOR-.4&&Math.abs(p.x)<5
 const target=guest?1.38:4.7+2.42*Math.cos(p.time*.37)
 const dx=clamp(target-m.x,-1.23*dt,1.23*dt)
 const gap=Math.hypot(p.x-m.x-dx,p.z-m.z)
 const step=p.speech>0||gap<.81?0:dx
 m.x+=step
 m.speed=Math.abs(step)/dt
 const face=p.z>DOOR&&dist(p,m)<4?Math.atan2(p.x-m.x,p.z-m.z):step?Math.sign(step)*Math.PI/2:Math.PI
 m.yaw+=turn(m.yaw,face)*Math.min(1,dt*6)
}
export function moveHome(p,key,dt){
 if(dt<=0)return
 p.time+=dt;p.speech=Math.max(0,p.speech-dt)
 mother(p,dt)
 if(elevator(p,dt))return
 const move=Math.min(1,Math.hypot(key.go,key.steer)),a=p.look+Math.atan2(key.steer,key.go)
 if(move>.01)p.yaw+=turn(p.yaw,a)*Math.min(1,dt*15)
 const q=walk(p,a,move*(key.run?4.7:2.68)*dt),{x,z}=p
 const steps=Math.max(1,Math.ceil(dist(q,p)/.074))
 const attempt=(a,b)=>{
  const y=footing(p,a,b)
  if(y!==undefined&&Math.abs(y-p.y)<.16){p.x=a;p.z=b;p.y=y}
 }
 for(let i=0;i<steps;i++){
  attempt(p.x+(q.x-x)/steps,p.z)
  attempt(p.x,p.z+(q.z-z)/steps)
  if(!p.lift.locked&&Math.abs(p.x)<1.15&&Math.abs(p.z-(FRONT+BACK)/2)<.11)break
 }
 p.speed=Math.hypot(p.x-x,p.z-z)/dt
 return p.y===0&&p.z<.48&&q.z<z&&Math.abs(p.x)<1.04
}
export function homeAction(p){
 if(p.z<=DOOR)return
 if(dist(p,p.mother)<2.57)return 'mother'
 if(p.x< -5.23&&p.z>14.94)return 'sleep'
 if(Math.abs(p.x)<2.23&&p.z>18.13)return 'desk'
}
export function talkAtHome(p,book){
 const action=homeAction(p)
 if(action==='mother'){
  if(book.info.bread){
   book.info.bread=false
   book.award('bread','И един хляб на връщане',25,5)
   book.save()
   p.reply='Мама · „Браво, донесе хляб! А кисело мляко?“'
  }else{
   const lines=['Сядай да ядеш, че и супата чака обществена поръчка.','Провери кой ни ремонтира входа. На хартия е чуден.','Сине, намери ли парите? Аз намерих чорапа.']
   p.reply='Мама · „'+lines[p.visits++%lines.length]+'“'
  }
  p.speech=4.6
 }else if(action==='sleep'){
  p.speech=3;p.reply='Добро утро! 07:00 · Енергия 100%'
 }
 return action
}
