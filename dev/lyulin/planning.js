import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,clamp} from './world.js'
import {startedParcel,gymWay,yard} from './tarnovo.js?v=street1'

// The two layers have different meanings. An administrative area is not
// a surveyed building footprint, and neither is evidence of public spending.
export function plans(city,permits){
 const all=[]
 function add(item,ring){
  const vertices=ring.slice(0,-1)
  const x=vertices.reduce((v,p)=>v+p[0],0)/vertices.length
  const z=vertices.reduce((v,p)=>v+p[1],0)/vertices.length
  if(!city.inside({x,z}))return
  const radius=Math.max(...vertices.map(([a,b])=>Math.hypot(x-a,z-b)))
  const uncertain=!!item.parcel&&vertices.some(([a,b],i)=>{
   const [c,d]=ring[i+1],steps=Math.ceil(Math.hypot(c-a,d-b))
   for(let j=0;j<steps;j++){
    const s=city.street(a+(c-a)*j/steps,b+(d-b)*j/steps)
    if(s.d<s.w/2-.5)return true
   }
   return false
  })
  all.push({...item,ring,flat:ring.flat(),x,z,radius,uncertain})
 }
 for(const p of permits?.items||[]){
  const started=p.parcel===startedParcel&&p.number==='48/11.03.2025'
  add({...p,id:p.parcel,started,name:(started?'Открита площадка · ':'')+'РС № '+p.number},p.ring)
 }
 for(const [key,fact] of Object.entries(city.data.facts)){
  if(fact.kind!=='construction'||!fact.way)continue
  const [,,, ...xy]=city.data.blocks[key]
  const ring=[]
  for(let i=0;i<xy.length;i+=2)ring.push([xy[i],xy[i+1]])
  ring.push(ring[0])
  const hall=fact.way===gymWay&&fact.hall
  add({id:'osm-'+fact.way,hall,name:hall?'Спортна зала · 56. СУ':'Строеж по карта',way:fact.way,levels:fact.levels},ring)
 }
 return all
}

// A player can discover a site by walking up to its edge, including
// parcels where the centre lies well beyond the interaction distance.
export function nearbyPlan(city,player){
 let best,limit=8
 for(const q of city.plans){
  if(q.uncertain||dist(q,player)>q.radius+limit)continue
  for(let i=1;i<q.ring.length;i++){
   const [x,z]=q.ring[i-1],[a,b]=q.ring[i],dx=a-x,dz=b-z
   const f=clamp(((player.x-x)*dx+(player.z-z)*dz)/(dx*dx+dz*dz||1),0,1)
   const gap=Math.hypot(player.x-x-f*dx,player.z-z-f*dz)
   if(gap<limit){best=q;limit=gap}
  }
 }
 return best
}

// Virtual inspection boards on the outline. Use one texture per layer and
// put the board on a long edge, away from the mapped carriageway.
function notice(permit,started=false){
 const c=document.createElement('canvas')
 c.width=512;c.height=256
 const g=c.getContext('2d')
 const color=permit?'#ff6473':'#ffb640'
 g.fillStyle='#061826'
 g.beginPath();g.roundRect(4,4,504,184,22);g.fill()
 g.lineWidth=7;g.strokeStyle=color;g.stroke()
 g.fillStyle=color
 g.beginPath();g.moveTo(222,186);g.lineTo(256,246);g.lineTo(290,186);g.fill()
 g.beginPath();g.roundRect(25,31,104,121,12);g.fill()
 g.strokeStyle='#102138';g.lineWidth=8
 g.beginPath();g.moveTo(48,133);g.lineTo(48,53);g.lineTo(91,53);g.lineTo(107,69)
 g.lineTo(107,133);g.closePath();g.moveTo(61,85);g.lineTo(95,85);g.moveTo(61,104);g.lineTo(86,104);g.stroke()
 g.fillStyle='#fff9ef';g.font='800 44px Arial';g.fillText(permit?'Разрешение':'Строеж',153,86)
 g.fillStyle=color;g.font='bold 30px Arial'
 g.fillText(started?'ПЛОЩАДКА · НАГ':permit?'ИМОТ · НАГ':'ПО КАРТА · OSM',155,133)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.SpriteMaterial({map,depthWrite:false,toneMapped:false})
}
function anchor(plan,city){
 let best,score=-Infinity
 for(let i=1;i<plan.ring.length;i++){
  const [a,b]=plan.ring[i-1],[u,v]=plan.ring[i]
  const x=(a+u)/2,z=(b+v)/2
  const road=city.street(x,z)
  const weight=Math.min(9,Math.hypot(u-a,v-b))-Math.max(0,road.d-road.w/2)*.7
  if(weight>score&&!city.blocks(x,z,.1,2)){best={x,z};score=weight}
 }
 return best
}
export function blueprint(scene,city){
 const edge=new T.MeshBasicMaterial({color:0xff2439,transparent:true,vertexColors:true,
  side:T.DoubleSide,depthWrite:false,toneMapped:false})
 edge.forceSinglePass=true
 const ink=new T.LineDashedMaterial({color:0xff4653,dashSize:1.55,gapSize:.73,toneMapped:false})
 const fence=new T.LineDashedMaterial({color:0xffb546,dashSize:1,gapSize:.64,toneMapped:false})
 const boards=[notice(false),notice(true),notice(false,true)]
 const lines=(city.plans||[]).map(plan=>{
  // Do not paint a guessed parcel boundary through a carriageway.
  if(plan.uncertain)return null
  const geom=new T.BufferGeometry().setFromPoints(plan.ring.map(([x,z])=>new T.Vector3(x,plan.parcel?.29:.48,z)))
  const mesh=new T.Line(geom,plan.parcel&&!plan.started?ink:fence)
  mesh.computeLineDistances()
  if(plan.parcel&&!plan.started){
   // A low, fading boundary for the permit area, never a guessed building height.
   const xyz=[],rgba=[],idx=[]
   for(const [x,z] of plan.ring){
    const j=xyz.length/3
    if(j)idx.push(j-2,j-1,j,j-1,j+1,j)
    xyz.push(x,.07,z,x,1.48,z)
    rgba.push(1,1,1,.6,1,1,1,0)
   }
   const band=new T.BufferGeometry()
   band.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   band.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
   band.setIndex(idx)
   mesh.add(new T.Mesh(band,edge))
  }
  const post=anchor(plan,city)
  let sign
  if(post){
   sign=new T.Sprite(boards[plan.started?2:Number(!!plan.parcel)])
   sign.position.set(post.x,2.55,post.z)
   mesh.add(sign)
  }
  scene.add(mesh)
  return {mesh,plan,post,sign}
 }).filter(Boolean)
 return (p,hide)=>{
  for(const {mesh,plan,post,sign} of lines){
   mesh.visible=!hide&&(p.x-plan.x)**2+(p.z-plan.z)**2<(168+plan.radius)**2
   if(!mesh.visible||!sign)continue
   const range=dist(post,p)
   sign.visible=range<64&&range>2
   if(sign.visible){
    const w=clamp(.19*range,1.9,6.6)*Math.min(1,(64-range)/12,(range-2)/2)
    sign.scale.set(w,w/2,1)
   }
  }
 }
}
export function approachPlan(game,plan){
 // Frame the work from the open side of the plot. A centroid view from
 // the short rear edge shows only the site's side fence on a phone.
 if(plan.started&&game.city.data.tarnovo){
  const [x,z]=yard(1,19)
  const approach=game.landing({x,z})
  if(approach&&dist(approach,{x,z})<4){
   game.visit({...approach,door:yard(-6,-4)})
   return true
  }
 }
 if(plan.hall&&game.city.data.tarnovo){
  game.visit(game.city.data.tarnovo.visits.find(p=>p.id==='hall-56'))
  return true
 }
 const paths=plan.ring.slice(1).map(([x,z],i)=>{
  const [u,v]=plan.ring[i]
  return {x:(u+x)/2,z:(v+z)/2}
 })
 let nearest,least=Infinity
 for(const q of paths){
  const d=dist(q,plan)||1
  const p=game.landing({x:q.x+(q.x-plan.x)/d*9,z:q.z+(q.z-plan.z)/d*9})
  if(!p)continue
  const score=Math.abs(dist(p,q)-9)+(game.clearPath(p,q)?0:13)+Math.max(0,d-dist(p,plan))*2
  if(score<least){least=score;nearest=p}
 }
 if(!nearest)return false
 game.visit({...nearest,door:[plan.x,plan.z]})
 return true
}

export function planCard(html,p,go,back){
 const link=(url,title)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`
 const info=p.parcel?`<div class="city-caption">Имот ${p.parcel}</div>
  <h3>${p.title}</h3>
  <p>Разрешение № ${p.number.replace('/',' от ')} г. · В сила от ${p.effective.split('-').reverse().join('.')} г.</p>
  <p>${p.started?'Открита строителна площадка. В НАГ са публикувани протокол обр. 2 за откриването и акт обр. 3 за съответствие. Моделът е илюстративен. Текущата височина и напредъкът не са потвърдени.':(p.uncertain?'Контурът се застъпва с улица в модела. Показваме само ориентир.':'Червеният пунктир очертава приблизително имота.')+' Етапът на строителството на място е неизвестен.'}</p>
  <div class="city-links">${link(p.register,'НАГ')} ${link(p.record,'Акт 16 Тракер')} ${link('https://kais.cadastre.bg/bg/Map','Кадастър')}</div>
  <p class="city-source">Акт 16 Тракер (akt16.org) по данни на НАГ — Столична община · 30.12.2026 г. Обхват от ${link('https://bgpermit.info/','BGPermit')} · 14.09.2026 г.</p>`:p.hall?
  `<h3>Спортна зала · 56. СУ</h3><p>Договор C109553 · РЛН23-ДГ55-77. Виж първоначалната цена, анексите и проверката на преводите.</p>
   <p>Фасадата следва проекта. Мястото в двора и етапът са пресъздадени ориентировъчно.</p>
   <div class="city-links">${link('https://www.openstreetmap.org/way/'+p.way,'Контур по карта')} ${link('https://citybuild.bg/news/parvata-ot-mnogofunkcionalnite-uchenicheski-sportni-zali-v-sofiya-se-izgrajda-v-rayon-lyulin-v-56-su','Визуализация и снимка')}</div>`:
  `<h3>Строителен контур</h3><p>На 26.12.2026 г. този обект е отбелязан като строеж в картата.${p.levels?' Посочени етажи · '+p.levels+'.':''} Това не удостоверява издадено разрешение, текущ етап или общински разход.</p>
   <div class="city-links">${link('https://www.openstreetmap.org/way/'+p.way,'OpenStreetMap · '+p.way)}</div>`
 html.innerHTML=info+'<div class="actions"><button id="toPlan" class="primary">Отиди на място</button><button id="backPlans" class="pill">Всички строежи</button></div>'
 html.querySelector('#toPlan').onclick=()=>go(p)
 html.querySelector('#backPlans').onclick=back
}
