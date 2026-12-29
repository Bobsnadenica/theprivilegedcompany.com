import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,clamp} from './world.js'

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
  all.push({...item,ring,x,z,radius,uncertain})
 }
 for(const p of permits?.items||[])add({...p,id:p.parcel,name:'РС № '+p.number},p.ring)
 for(const [key,fact] of Object.entries(city.data.facts)){
  if(fact.kind!=='construction'||!fact.way)continue
  const [,,, ...xy]=city.data.blocks[key]
  const ring=[]
  for(let i=0;i<xy.length;i+=2)ring.push([xy[i],xy[i+1]])
  ring.push(ring[0])
  add({id:'osm-'+fact.way,name:'Строеж по карта',way:fact.way,levels:fact.levels},ring)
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

export function blueprint(scene,city){
 const edge=new T.MeshBasicMaterial({color:0xff2439,transparent:true,vertexColors:true,
  side:T.DoubleSide,depthWrite:false,toneMapped:false})
 edge.forceSinglePass=true
 const ink=new T.LineDashedMaterial({color:0xff4653,dashSize:1.55,gapSize:.73,toneMapped:false})
 const fence=new T.LineDashedMaterial({color:0xffb546,dashSize:1,gapSize:.64,toneMapped:false})
 const lines=(city.plans||[]).map(plan=>{
  // Do not paint a guessed parcel boundary through a carriageway.
  if(plan.uncertain)return null
  const geom=new T.BufferGeometry().setFromPoints(plan.ring.map(([x,z])=>new T.Vector3(x,plan.parcel?.29:.48,z)))
  const mesh=new T.Line(geom,plan.parcel?ink:fence)
  mesh.computeLineDistances()
  if(plan.parcel){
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
  scene.add(mesh)
  return {mesh,plan}
 }).filter(Boolean)
 return p=>{
  for(const {mesh,plan} of lines)mesh.visible=dist(plan,p)<168+plan.radius
 }
}
export function approachPlan(game,plan){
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
  <p>${p.uncertain?'Контурът се застъпва с улица в модела. Показваме само ориентир.':'Червеният пунктир очертава приблизително имота. Не знаем точното място на сградата в него.'} Етапът на място и финансирането са неизвестни.</p>
  <div class="city-links">${link(p.register,'НАГ')} ${link(p.record,'Акт 16 Тракер')} ${link('https://kais.cadastre.bg/bg/Map','Кадастър')}</div>
  <p class="city-source">Акт 16 Тракер (akt16.org) по данни на НАГ — Столична община · 29.12.2026 г. Обхват от ${link('https://bgpermit.info/','BGPermit')} · 14.09.2026 г.</p>`:
  `<h3>Строителен контур</h3><p>На 26.12.2026 г. този обект е отбелязан като строеж в картата.${p.levels?' Посочени етажи · '+p.levels+'.':''} Това не удостоверява издадено разрешение, текущ етап или общински разход.</p>
   <div class="city-links">${link('https://www.openstreetmap.org/way/'+p.way,'OpenStreetMap · '+p.way)}</div>`
 html.innerHTML=info+'<div class="actions"><button id="toPlan" class="primary">Отиди на място</button><button id="backPlans" class="pill">Всички строежи</button></div>'
 html.querySelector('#toPlan').onclick=()=>go(p)
 html.querySelector('#backPlans').onclick=back
}
