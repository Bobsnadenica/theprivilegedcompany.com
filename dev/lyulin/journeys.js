import {dist} from './world.js'
import {connections} from './service.js'
import {esc} from '../public-money/model.js'

export function journeys(html,game,chart,ride,go,from){
 const city=game.city
 const nearby=from||connections(city,game.player,42)
 const ordered=city.lines.map(route=>{
  let start=0
  route.stops.slice(0,-1).forEach(({pole},i)=>{
   if(dist(game.player,pole)<dist(game.player,route.stops[start].pole))start=i
  })
  return {route,index:start}
 })
 const first=nearby?.choices[0]||ordered[0]
 if(!first){html.textContent='Маршрутите не са заредени. Опитай да презаредиш играта.';return}
 const options=new Map(ordered.map(t=>[t.route,t]))
 for(const t of nearby?.choices||[])options.set(t.route,t)
 const lines=[...new Set(city.lines.map(r=>r.label))]
 html.innerHTML=`<div class="city-caption">${nearby?esc(nearby.pole.name)+' · '+nearby.pole.source.ref:'Избери линия и посока'}</div>
 <div class="line-select">${lines.map(n=>`<button data-line="${n}">${n}</button>`).join('')}</div>
 <label class="direction">Посока<select id="direction"></select></label>
 <canvas id="routePreview" width="1600" height="1280" aria-label="Трасе в Люлин"></canvas>
 <label class="direction">Качване<select id="firstStop"></select></label>
 <div id="nextStop" aria-live="polite"></div>
 <div class="actions"><button id="embark" class="primary">Пътувай</button><button class="pill" id="toStop">До спирката</button></div>
 <p class="city-source">Курс в рамките на играта. Избери „Слизам на следващата“, докато се движиш. Маршрути и спирки от <a href="https://www.sofiatraffic.bg/bg/info-center/danni" target="_blank" rel="noopener">ЦГМ ↗</a> · 29.12.2026 г. Часовете и превозните средства са симулирани.</p>`
 const find=s=>html.querySelector(s)
 const direction=find('#direction'),origin=find('#firstStop')
 let route,index
 function selectStop(i){
  index=i;origin.value=String(i)
  const next=route.stops[i+1].pole
  find('#nextStop').textContent='Следваща · '+next.name+'  →  '+route.stops.at(-1).pole.name
  find('#embark').textContent='Качи се на '+route.label
  chart.large(find('#routePreview'),{route,index})
 }
 function select(r){
  route=r
  const lines=ordered.filter(t=>t.route.label===r.label)
  for(const btn of html.querySelectorAll('[data-line]')){
   btn.setAttribute('aria-pressed',String(btn.dataset.line===r.label))
   btn.onclick=()=>{
    const same=t=>t.route.label===btn.dataset.line
    select((nearby?.choices.find(same)||ordered.find(same)).route)
   }
  }
  direction.replaceChildren(...lines.map(({route:q})=>new Option(q.terminal,q.id)))
  direction.value=r.id
  origin.replaceChildren(...r.stops.slice(0,-1).map(({code,pole},i)=>new Option(code+' · '+pole.name,i)))
  selectStop(options.get(r).index)
 }
 direction.onchange=()=>select(city.lines.find(r=>r.id===direction.value))
 origin.onchange=()=>selectStop(+origin.value)
 find('#embark').onclick=()=>ride(route,index)
 find('#toStop').onclick=()=>go(route.stops[index].pole.source)
 select(first.route)
}
