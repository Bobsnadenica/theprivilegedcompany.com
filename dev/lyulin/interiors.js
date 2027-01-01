import {walk,turn,clamp} from './world.js'

// The map supplies the actual frontage or shared entrance. Interior plans
// are compact, pedestrian game spaces, not measured building plans.
export function retailDirectory(data){
 const places=new Map(),entrances=[]
 const malls=data.businesses.filter(b=>b.category==='mall')
 const place=s=>({site:s,name:s.name||s.brand,children:[],floor:0})
 for(const front of data.fronts){
  if(front.pinOnly||front.canopy||!front.outside||!front.door)continue
  const mall=malls.find(m=>m.block===front.block&&(m===front||!m.front))
  const root=place(mall||front)
  places.set(root.site.id,root)
  const [x,z]=front.door,[nx,nz]=front.outside
  const big=!front.category||mall
  const add=offset=>entrances.push({place:root,x:x+offset*nz,z:z-offset*nx,nx,nz,width:mall?2.45:big?1.67:.87})
  add(0)
  root.door=entrances.at(-1)
  if(front.mall){
   // West Mall has a second set of doors at the midpoint of the glass wall.
   const [a,b,c,d]=front.front
   add(((a+c)/2-x)*nz-((b+d)/2-z)*nx)
  }
  if(!big)continue
  const shared=data.businesses.filter(b=>b.indoor&&b.block===front.block)
  if(mall&&front!==mall)shared.unshift(front)
  for(const s of shared){
   // BILLA in West Mall is on -1 in the mall's published directory.
   const floor=s.mall?-1:Number(s.bg.match(/Етаж (-?\d+)/)?.[1]||0)
   const tenant={...place(s),parent:root,floor,door:root.door}
   root.children.push(tenant);places.set(s.id,tenant)
  }
 }
 // The small mall also has shops with their own street doors. Keep those
 // independent streetside visits while exposing the two doors in its arcade.
 for(const mall of malls.filter(s=>s.front)){
  const parent=places.get(mall.id)
  for(const s of data.businesses.filter(s=>s.front&&s.block===mall.block&&s!==mall)){
   parent.children.push({...places.get(s.id),parent})
  }
 }
 return {places,entrances}
}

export function nearStore(retail,p,clear){
 let best,range=4.8
 for(const door of retail.entrances){
  const {x,z,nx,nz}=door,dx=p.x-x,dz=p.z-z
  if(Math.abs(dx)>range||Math.abs(dz)>range)continue
  const depth=dx*nx+dz*nz,side=Math.abs(dx*nz-dz*nx),d=Math.hypot(dx,dz)
  if(depth<.05||side>door.width+1.52||d>range)continue
  if(clear&&!clear(p,{x:x+nx*.8,z:z+nz*.8}))continue
  best={door,side,depth};range=d
 }
 return best
}
export function walkingIn(near,key,look){
 if(!near||near.depth>1.63||near.side>near.door.width)return false
 const {nx,nz}=near.door
 const q=walk({x:0,z:0},look+Math.atan2(key.steer,key.go),Math.min(1,Math.hypot(key.go,key.steer)))
 return q.x*nx+q.z*nz<-.38
}

export function format(s){
 if(s.category==='casino')return 'casino'
 if(s.category==='mall')return 'mall'
 const id=s.category,n=s.name||s.brand
 if(['BILLA','Fantastico','Lidl','Kaufland','T MARKET','HIT Max'].includes(s.brand)||id==='supermarket')return 'market'
 if(['cafe','bar','fast_food','restaurant','bakery','pastry','coffee'].includes(id)||/KFC|Domino|Papa Johns|pizza|subway|McDonald|HAPPY|сладкарница|Turkish House|Sweet Corn|Fish a Chick|JUST ASIA/i.test(n))return 'food'
 if(['telecommunication','computer','mobile_phone_accessories','electronics_repair'].includes(id)||/Techno|ЗОРА|Yettel|^A1$|PhonePlay/i.test(s.brand))return 'tech'
 if(['clothes','shoes','second_hand','fabric','tailor'].includes(id)||/sports?|DEPOT|H&M|CCC|KiK|PEPCO|PUMA|Tom Tailor|Teodor|Triumph|Kappa|Half Price|LC WAIKIKI|Sinsay|JUNONA|Mat Star|Sunday Habit/i.test(n))return 'fashion'
 if(['pharmacy','chemist','cosmetics','nutrition_supplements'].includes(id)||/pharmacy|^dm$|Douglas|Parfen|HealthStore/i.test(n))return 'health'
 if(['convenience','dairy','butcher','deli','alcohol','nuts','seafood','confectionery','marketplace'].includes(id)||/Berezka|Minimart/i.test(n))return 'grocer'
 if(['bank','post_office','insurance','payment_centre','clinic','veterinary','estate_agent','beauty','hairdresser','hotel','car_repair','car_wash','employment_agency','driving_school','money_lender','car_rental','fitness_centre','sports_centre','funeral_directors','repair','shoe_repair'].includes(id)||/bank|банка|Easy Pay|Fitness|SDI|кино|WashDepot|Обменно бюро/i.test(n))return 'lobby'
 return 'goods'
}

// One source of truth for the models, the camera and the player's collisions.
export function roomFor(place,floor=place.floor,returnFrom=null){
 const kind=format(place.site),mall=kind==='mall',large=kind==='market'
 const tenants=mall?place.children.filter(s=>s.floor===floor):[]
 const width=mall?8.3:large?10.6:kind==='lobby'?5.4:7.6
 const length=mall?Math.max(23,10+Math.ceil(tenants.length/2)*6):large?28:17
 const fixtures=[],gates=[]
 const put=(type,x,z,w,d)=>fixtures.push({type,x,z,w,d})
 gates.push({type:'exit',x:0,z:0,width:1.55})
 if(mall){
  for(const [i,tenant] of tenants.entries()){
   const side=i%2?-1:1
   gates.push({type:'tenant',x:side*width,z:7+Math.floor(i/2)*6,width:1.15,tenant})
  }
  if(place.children.some(s=>s.floor!==0))gates.push({type:'lift',x:0,z:length,width:1.32})
  for(let z=10;z<length-5;z+=12){
   put('island',2.52,z,1.58,4.1)
   put('plant',-2.52,z,.98,.98)
  }
 }else{
  if(kind==='casino'){
   for(const side of [-1,1])for(const z of [3.2,4.6,6,7.4,9.6,11,12.4,13.8])put('cabinet',side*6.42,z,2.1,1.26)
   put('wheel',0,9,3.8,3.8)
   put('desk',0,15.2,7.6,1.25)
  }else if(kind==='lobby'){
   put('desk',0,12.6,6.6,1.04)
   for(const side of [-1,1]){put('sofa',side*4.22,7.58,.91,3.8);put('plant',side*4.33,4,.93,.93)}
  }else if(kind==='food'){
   put('desk',0,13.3,11.4,1.19)
   for(const x of [-5.59,-2.36,2.36,5.59])for(const z of [4,8.52])put('table',x,z,1.64,2.54)
  }else{
   const rack=kind==='tech'?'devices':kind==='fashion'?'clothes':'shelf'
   for(const side of [-1,1]){
    for(const z of large?[10.6,18.72]:[10.64]){
     for(const x of large?[2.17,5.47,8.6]:[2.12,5.32]){
      let type=rack
      if(large&&z<12){
       if(x<3)type=side===1&&place.site.brand==='Lidl'?'bread':'produce'
       if(x>4&&x<6&&side===1&&place.site.brand!=='Lidl')type='bread'
       if(x>7&&place.site.brand==='Fantastico')type='produce'
      }
      put(type,x*side,z,1.26,large?6.4:5.72)
     }
    }
    put('till',side*(large?5.2:3.98),3.7,1.56,2.95)
    put('plant',side*(width-1.21),2.02,.92,.92)
   }
  }
 }
 if(['market','grocer','health','food'].includes(kind))put('wall',0,length-.58,large?19.12:13.6,1.2)
 const returning=gates.find(g=>g.tenant&&g.tenant===returnFrom)
 const x=returning?Math.sign(returning.x)*(width-3.46):0,z=returning?.z??4
 const look=returning?-Math.sign(x)*Math.PI/2:0
 return {place,kind,floor,width,length,fixtures,gates,x,z,look,yaw:look,speed:0}
}

export function blocked(room,x,z,pad=.3){
 return Math.abs(x)>room.width-pad||z<pad||z>room.length-pad||
  room.fixtures.some(f=>Math.abs(x-f.x)<f.w/2+pad&&Math.abs(z-f.z)<f.d/2+pad)
}
export function nearGate(room,threshold=2.65){
 return room.gates.find(g=>g.type==='tenant'?
  Math.abs(room.x-g.x)<threshold&&Math.abs(room.z-g.z)<g.width+.36:
  Math.abs(room.z-g.z)<threshold&&Math.abs(room.x)<g.width+.36)
}
export function moveInside(room,key,dt){
 const move=Math.min(1,Math.hypot(key.go,key.steer))
 const direction=room.look+Math.atan2(key.steer,key.go)
 if(move>.01)room.yaw+=turn(room.yaw,direction)*Math.min(1,dt*15)
 const q=walk(room,direction,move*(key.run?5.5:2.65)*dt)
 const {x,z}=room
 const steps=Math.max(1,Math.ceil(Math.hypot(q.x-x,q.z-z)/.15))
 for(let i=1;i<=steps;i++){
  const u=x+(q.x-x)*i/steps,v=z+(q.z-z)*i/steps
  if(!blocked(room,u,room.z))room.x=u
  if(!blocked(room,room.x,v))room.z=v
 }
 room.speed=Math.hypot(room.x-x,room.z-z)/dt
 const gate=nearGate(room,.78)
 if(!gate)return
 const toward=gate.type==='tenant'?(q.x-x)*Math.sign(gate.x):gate.type==='lift'?q.z-z:z-q.z
 if(toward>.25*dt)return gate
}

export function directoryPanel(root,room,go){
 const host=room.place.parent||room.place
 const mall=host.site.category==='mall'
 const floors=[...new Set(host.children.map(p=>p.floor))].sort((a,b)=>a-b)
 const list=document.createElement('div')
 list.className='metro-list room-list'
 const controls=document.createElement('div')
 controls.className='floors'
 const intro=document.createElement('p')
 intro.textContent=mall?'Избери етаж за разходка или влез направо в магазин. Разположението е игрово.':'Места с общ вход. Избери къде да влезеш.'
 root.replaceChildren(intro,controls,list)
 if(floors.length>1){
  for(const n of floors){
   const b=document.createElement('button')
   b.dataset.floor=n;b.className='pill'
   b.textContent='Етаж '+n
   b.setAttribute('aria-pressed',String(n===room.floor))
   b.onclick=()=>go(host,n)
   controls.append(b)
  }
 }
 const options=[...host.children].sort((a,b)=>Number(b.floor===room.floor)-Number(a.floor===room.floor)||a.floor-b.floor||a.name.localeCompare(b.name,'bg'))
 if(host!==room.place)options.unshift(host)
 for(const p of options){
  const button=document.createElement('button'),name=document.createElement('b'),info=document.createElement('span')
  name.textContent=p.name
  info.textContent=p===room.place?'Тук си':p===host?'Назад':floors.length>1?'Етаж '+p.floor+'  →':'Влез  →'
  button.className='metro-option'
  button.dataset.tenant=p.site.id
  button.disabled=p===room.place
  button.append(name,info)
  button.onclick=()=>p===host?go(host,room.floor,room.place):go(p)
  list.append(button)
 }
}
