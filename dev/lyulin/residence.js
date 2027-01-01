import {walk,turn,clamp,dist,rand} from './world.js'

// Dimensions in metres. Only the outside position belongs to the city map.
export const H=3.36,TOP=3*H,FRONT=4.5,BACK=6.54,DOOR=9.6
export const JAMB=.49,CAB=(FRONT+BACK)/2
export function flatDoorAngle(p){
 // Approach along the doorway, not past it or from inside the lift.
 const t=clamp((2.12-Math.hypot(p.z-DOOR,1.9*p.x,TOP-p.y))/1.51,0,1)
 return 1.55*t*t*(3-2*t)
}
export const furniture=[
 ['sofa',-3.98,17.12,1.52,4.52],['table',-2.27,17.3,1.09,2.38],
 ['tv',4.49,17.28,.8,3.38],['desk',0,20.12,3.45,1.04],
 ['bed',-7,18.4,2.72,3.34],['wardrobe',-7,10.36,3.38,1.08],
 ['stove',8.37,15.93,1.04,8.2],['fridge',6.38,10.43,1.4,1.41],
 ['dining',6.33,16.9,1.5,1.78],['books',-3.49,10.2,2.67,.88],
 ['cabinet',3.13,10.12,2.13,.72]
]
// One fictional home per life. Leave the central path, doors and work desk
// clear. Both the renderer and the walk/camera collision tests use this plan.
export function apartmentPlan(seed=1105){
 const rng=rand(seed),mirror=rng()<.5?-1:1
 // Leave a walkable gap between the coffee table and desk in every layout.
 const lounge=rng()*1.03-.7
 const layout=furniture.map(([item,x,z,w,d])=>{
  if(['sofa','table','tv'].includes(item)){x*=mirror;z+=lounge}
  if(item==='books'||item==='cabinet')x*=mirror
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

// The remote sits on a real piece of furniture in the current layout.
// Keep its state when the player goes out, but not across different lives.
function remotePlace(plan){
 const places=[['table',.627,.72,'flat'],['bed',.846,-1.32,'bedroom'],['dining',.897,-.61,'kitchen']]
 const [item,y,offset,room]=places[(plan.seed>>>0)%places.length]
 const [,x,z]=plan.layout.find(([name])=>name===item)
 return {x,z:z+offset,y,room}
}
export function residence(life,first=false){
 const plan=apartmentPlan(life.flatSeed),y=first?TOP:0
 const household=life.household??={remote:'lost',tv:false}
 return {kind:'residence',place:{name:'Дом · бл. '+life.home.brand},personal:true,plan,
  first,route:null,household,remote:remotePlace(plan),tilt:0,
  x:0,z:first?14.12:.83,y,yaw:first?.78:0,look:0,speed:0,time:0,speech:first?5:0,reply:'',visits:0,
  mother:first?{x:1.2,z:15.24,yaw:-2.32,speed:0}:{x:6.92,z:14.15,yaw:1.6,speed:0},
  lift:{y,door:0,locked:false,trip:null}}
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
 if(p.lift.locked)return p.y?'Излез към прозореца и заобиколи асансьора':'Към улицата през входа'
 if(p.y===TOP)return 'Етаж 3 · апартаментът е зад асансьора'
 if(!p.y)return 'Асансьор ↑ 3 · стълби вляво'
 return 'Етаж '+floor(p.y)+' · още '+(3-floor(p.y))+' до дома'
}

// Each return flight meets the other on a half-landing. Pick the nearest
// continuous surface, so crossing beneath a higher flight can't change floors.
export function footing(p,x,z,camera=false,pad=0){
 if(z>DOOR-.29){
  if(p.y!==TOP||Math.abs(x)>8.62||z>20.06)return
  if(z<DOOR+.3+pad&&Math.abs(x)>JAMB-.22-pad)return
  // The space behind the wardrobe is narrower than a person.
  if(x< -5&&z<10.36)return
  // The door opens inwards along the right jamb.
  if(z<DOOR+1.15+pad&&Math.abs(x-JAMB)<.23+pad)return
  if(Math.abs(Math.abs(x)-5)<.37+pad&&(z<13.02+pad||z>15.37-pad))return
  if(p.plan.layout.some(([item,a,b,w,d])=>{
   if(camera&&(item==='bed'||item==='table'||item==='dining'||item==='desk'||item==='cabinet'||item==='sofa'))return false
   return Math.abs(a-x)<w/2+.24+pad&&Math.abs(b-z)<d/2+.24+pad
  }))return
  if(!camera&&Math.hypot(x-p.mother.x,z-p.mother.z)<.64+pad)return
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
 if(z>FRONT-.24-pad&&z<BACK+.43+pad&&Math.abs(x)<1.36+pad){
  if(z>BACK-.26-pad||Math.abs(x)>.56-pad||p.lift.y!==p.y)return
  if(z<FRONT+.3+pad&&(Math.abs(x)>.29-pad||p.lift.door<.87))return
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
  if(t.rider){
   p.y=l.y;p.speed=0
   if(t.guided){
    p.look+=turn(p.look,Math.PI)*(1-Math.exp(-dt*2))
    p.yaw=p.look
   }
  }
  if(t.time>4.59){l.y=t.to;l.door=1;l.trip=null}
  return t.rider
 }
 const near=Math.abs(p.x)<1.52&&p.z>2.03&&p.z<BACK&&(p.y===0||p.y===TOP)
 const inside=p.z>FRONT-.24&&p.z<BACK&&Math.abs(p.x)<.61
 if(!inside)l.locked=false
 if(near&&p.y!==l.y){
  l.trip={from:l.y,to:p.y,time:0,rider:false}
 }else if(!l.locked&&inside&&Math.abs(p.z-CAB)<.15){
  l.trip={from:l.y,to:TOP-l.y,time:0,rider:true,guided:!!p.route}
  l.locked=true
  p.speed=0;p.route=null
  return true
 }else l.door=clamp(l.door+(near?1:-1)*dt*2.7,0,1)
 return false
}
function mother(p,dt){
 const m=p.mother,guest=p.z>=DOOR-.4&&Math.abs(p.x)<5
 const target=p.first?m.x:guest?1.38:4.7+2.42*Math.cos(p.time*.37)
 const dx=clamp(target-m.x,-1.23*dt,1.23*dt)
 const gap=Math.hypot(p.x-m.x-dx,p.z-m.z)
 const step=p.speech>0||gap<.81?0:dx
 m.x+=step
 m.speed=Math.abs(step)/dt
 const face=p.z>DOOR&&dist(p,m)<4?Math.atan2(p.x-m.x,p.z-m.z):step?Math.sign(step)*Math.PI/2:Math.PI
 m.yaw+=turn(m.yaw,face)*Math.min(1,dt*6)
}
// One short path search per request. Test the same furniture, jambs and
// people as manual walking, then cut out redundant grid steps in open rooms.
function clearPath(p,a,b){
 const n=Math.ceil(dist(a,b)/.05)
 // Half a sample of extra clearance prevents a diagonal grazing a corner
 // differently at 30 and 60 fps. Short cardinal grid moves need no padding.
 for(let i=1;i<n;i++){
  if(footing(p,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,false,.026)!==TOP)return false
 }
 return true
}
export function guideOut(p){
 if(p.y!==TOP||p.lift.trip||p.route){p.route=null;return}
 const leaving=p.z>DOOR
 // On a return visit walk around the blind back of the shaft. Plan through
 // the front gate, which opens on approach, but never through the shaft.
 const plan=p.first?p:{...p,lift:{...p.lift,y:TOP,door:1}}
 const door={x:0,z:p.first?DOOR-.12:leaving?CAB:13.9}
 const queue=[{x:p.x,z:p.z,i:0,j:0}],seen=new Set([0])
 for(let k=0;k<queue.length;k++){
  const at=queue[k]
  if(dist(at,door)<3&&clearPath(plan,at,door)){
   const route=[door]
   for(let v=at;v.prev;v=v.prev){
    if(!clearPath(plan,v.prev,route[0]))route.unshift(v)
   }
   p.route=route
   return
  }
  for(const [di,dj] of [[0,-1],[1,0],[-1,0],[0,1]]){
   const i=at.i+di,j=at.j+dj,id=i+200*j
   if(seen.has(id))continue
   const x=p.x+i*.2,z=p.z+j*.2
   if((p.first?z>=DOOR:x<3.65)&&footing(plan,x,z)===TOP){
    if(Math.hypot(x-p.mother.x,z-p.mother.z)<.85&&
       Math.hypot((x+at.x)*.5-p.mother.x,(z+at.z)*.5-p.mother.z)<.642)continue
    queue.push({x,z,i,j,prev:at})
   }
   seen.add(id)
  }
 }
}
export function moveHome(p,key,dt){
 if(dt<=0)return
 p.time+=dt;p.speech=Math.max(0,p.speech-dt)
 mother(p,dt)
 if(!p.first&&elevator(p,dt))return
 let move=Math.min(1,Math.hypot(key.go,key.steer)),a=p.look+Math.atan2(key.steer,key.go)
 if(move>.01)p.route=null
 const target=p.route?.[0]
 if(target){
  a=Math.atan2(target.x-p.x,target.z-p.z)
  p.look+=clamp(turn(p.look,a)*(1-Math.exp(-7*dt)),-dt*4.8,dt*4.8)
  p.tilt*=Math.max(0,1-dt*7)
  move=Math.min(1,dist(p,target)/(2.68*dt))
 }
 if(move>.01)p.yaw+=turn(p.yaw,a)*Math.min(1,dt*15)
 const q=walk(p,a,move*(key.run&&!target?4.7:2.68)*dt),{x,z}=p
 const steps=Math.max(1,Math.ceil(dist(q,p)/.074))
 const attempt=(a,b)=>{
  const y=footing(p,a,b)
  if(y!==undefined&&Math.abs(y-p.y)<.16){p.x=a;p.z=b;p.y=y}
 }
 for(let i=0;i<steps;i++){
  if(target)attempt(p.x+(q.x-x)/steps,p.z+(q.z-z)/steps)
  else{
   // Ease a shoulder past the jamb when walking almost straight at a
   // narrow door. Sideways movement and the collision boundary still win.
   const gate=p.y===TOP&&p.z>BACK?DOOR:FRONT
   if(Math.abs(p.x)<.88&&Math.abs(q.x-x)<Math.abs(q.z-z)*.26&&
      Math.abs(p.z-gate)<1.36&&(gate-p.z)*(q.z-z)>0)
    attempt(p.x*Math.exp(-dt*9/steps),p.z)
   attempt(p.x+(q.x-x)/steps,p.z)
   attempt(p.x,p.z+(q.z-z)/steps)
  }
  if(p.first&&p.z<=DOOR){p.z=DOOR;p.route=null;p.speech=0;return 'departure'}
  if(!p.lift.locked&&Math.abs(p.x)<.6&&Math.abs(p.z-CAB)<.11)break
 }
 p.speed=Math.hypot(p.x-x,p.z-z)/dt
 if(target){
  if(dist(p,target)<.001){
   p.route.shift()
   if(!p.route.length)p.route=null
  }
  else if(p.speed<.01&&!p.lift.trip&&!(Math.abs(p.x)<.38&&Math.abs(p.z-FRONT)<.4&&p.lift.door<.87))p.route=null
 }
 return p.y===0&&p.z<.48&&q.z<z&&Math.abs(p.x)<1.04
}
export function homeAction(p){
 if(p.z<=DOOR)return
 if(p.household.remote==='lost'&&zone(p)===p.remote.room&&dist(p,p.remote)<1.43)return 'remote'
 if(p.household.remote==='home'&&Math.abs(p.x-4.49*p.plan.mirror)<1.74&&Math.abs(p.x)<5&&
  Math.abs(p.z-17.28-p.plan.lounge)<1.65)return 'tv'
 if(dist(p,p.mother)<2.57)return 'mother'
 if(p.x< -5.23&&p.z>14.94)return 'sleep'
 if(Math.abs(p.x)<2.23&&p.z>18.13)return 'desk'
}
export function talkAtHome(p,book,bg=true){
 p.route=null
 const action=homeAction(p)
 const h=p.household
 if(action==='remote'){
  h.remote='found'
  p.reply=bg?'Намери дистанционното! Занеси го на мама.':'You found the remote! Take it to Mum.'
 }else if(action==='tv'){
  h.tv=!h.tv
  p.reply=h.tv?(bg?'Люлин днес':'Lyulin Today'):(bg?'Телевизорът е изключен.':'TV off.')
 }else if(action==='mother'){
  if(book.info.bread){
   book.info.bread=false
   book.award('bread','И един хляб на връщане',25,5)
   book.save()
   p.reply='Мама · „Браво, донесе хляб! А кисело мляко?“'
  }else if(h.remote==='found'){
   h.remote='home'
   h.tv=true
   p.reply=bg?'Мама · „Браво, Шерлок! А сега да видим новините.“':'Mum · “Well done, Sherlock! Now let’s watch the news.”'
  }else if(p.first&&h.remote==='lost'&&!h.asked){
   h.asked=true
   p.reply=bg?'Мама · „Преди да намериш милионите, намери ми дистанционното.“':'Mum · “Before you find the missing millions, find my remote.”'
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
