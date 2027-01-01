import {docs,sources,sum} from '../public-money/model.js'
import {dist} from './world.js'

// One pin per verified location. Project, contract and grant totals overlap
// these transfers. Never turn a payee's address into a work site.
export function paymentMap(sites,archive){
 const points=[],seen=new Set(),dates=[]
 const older=new Map(archive?.sources.map(s=>[s.id,s.url]))
 for(const site of sites){
  if(!site.visit||!site.pin)continue
  const record=site.items.find(r=>r.kind==='ledger')
  const rows=[],history=[]
  function add(row,url,archived=false){
   if(!(row.paid>0)||!row.date||!row.id||seen.has(row.id)||!/^https:\/\//.test(url))return
   if(archived)history.push({row,url})
   seen.add(row.id)
   rows.push(row)
   dates.push(row.date)
  }
  for(const row of record?.payments||[]){
   if(row.point?.[2]===site.id&&sources[row.source])add(row,docs(row)[0])
  }
  // The earlier district files have one explicit object name in the payment
  // description. Require the exact reviewed row, title and parcel together.
  if(site.id==='parcel-68134.4360.425'&&site.place==='Люлин градина'){
   const row=archive?.rows.find(r=>r.id==='hist-244-133368'&&r.title==='Обект „Люлин градина“')
   if(row)add(row,older.get(row.source),true)
  }
  if(!rows.length)continue
  rows.sort((a,b)=>a.date.localeCompare(b.date))
  points.push({site,record,rows,history,total:sum(rows,'paid')})
 }
 dates.sort()
 return {points,count:seen.size,first:dates[0],last:dates.at(-1),archive:!!archive}
}

export function paidPanel(root,game,map,visits,{bg,latin,atSite,openSite,startWalk,all}){
 const {points,count,first,last,archive}=game.paidMap
 const day=date=>date.split('-').reverse().join('.')
 const money=new Intl.NumberFormat(bg?'bg-BG':'en-IE',{style:'currency',currency:'EUR'})
 const coins=v=>money.format(v)
 const title=site=>bg?site.place:latin(site.place)
 function add(parent,tag,text,cls){
  const node=document.createElement(tag)
  if(text)node.textContent=text
  if(cls)node.className=cls
  parent.append(node)
  return node
 }
 function action(parent,text,click){
  const b=add(parent,'button',text,'pill')
  b.onclick=click
  return b
 }
 root.replaceChildren()
 const box=add(root,'div',null,'paid-atlas')
 const top=add(box,'div',null,'paid-overview')
 const side=add(box,'div',null,'paid-browser')
 const meta=add(top,'div',null,'paid-range')
 add(meta,'b',bg?`${points.length} места · ${count} превода`:`${points.length} places · ${count} transfers`)
 if(count)add(meta,'span',day(first)+' – '+day(last))
 const chart=add(top,'canvas')
 chart.width=1600;chart.height=1280
 chart.setAttribute('aria-label',bg?'Платени обекти и метро. Същите места са в списъка.':'Payment sites and metro. All destinations are listed.')
 const hint=add(top,'p',bg?'Натисни € за телепорт до обекта или М за метро.':'Tap € to visit a site or M for the metro.')
 hint.setAttribute('role','status')
 const stations=add(top,'div',null,'paid-buttons')
 const stops=game.city.data.metro.map(([x,z,name])=>{
  const visit=visits.find(v=>v.brand==='Metro'&&v.bg.split(' · ')[1]===name)
  if(visit)action(stations,'M · '+(bg?name:visit.en.split(' · ')[1]),()=>startWalk(visit))
  return {x,z,visit}
 })
 const note=add(top,'details')
 add(note,'summary',bg?'Обхват и източници':'Coverage and sources')
 add(note,'p',bg?'Само преводи от СЕБРА с документ и установено място. Включени са районът, училища и социални услуги. При училищата точката може да е адресът на платеца. Периодът е от първия до последния показан превод.':'Documented treasury transfers with a verified location, including district, school and social service spending. A school may be the payer’s location. Dates refer to the first and last mapped transfers.')
 add(note,'p',archive?(bg?'Архивът от юли 2022 г. е проверен по описанието на преводите. Останалите записи са в регистъра.':'The district archive from July 2022 was checked against payment descriptions. Other entries are in the register.'):(bg?'По-старият архив не е зареден.':'Older archive unavailable.'))
 const a=add(note,'a',bg?'Отвори регистъра ↗':'Open register ↗')
 a.href='/share/public-money/';a.target='_blank';a.rel='noopener'
 const tools=add(top,'div',null,'paid-buttons')
 action(tools,bg?'Градска карта':'City map',all)
 if(game.nav)action(tools,bg?'Изчисти целта':'Clear destination',null).dataset.do='route'
 const find=add(side,'input')
 find.type='search';find.placeholder=bg?'Търси обект или получател':'Find a site or payee'
 find.setAttribute('aria-label',find.placeholder)
 const list=add(side,'div',null,'paid-results')
 const ordered=points.slice().sort((a,b)=>dist(a.site,game.player)-dist(b.site,game.player))
 const cards=ordered.map(({site,record,rows,history,total})=>{
  const card=add(list,'article')
  const headline=add(card,'div',null,'paid-range')
  add(headline,'b',title(site))
  add(headline,'strong',coins(total))
  const span=rows.length===1?day(rows[0].date):day(rows[0].date)+' – '+day(rows.at(-1).date)
  add(card,'small',span+' · '+(bg?'Преводи: ':'Transfers: ')+rows.length)
  const buttons=add(card,'div',null,'paid-buttons')
  action(buttons,bg?'Телепорт':'Teleport',()=>atSite(site,record))
  if(record)action(buttons,history.length?(bg?'СЕБРА · ':'Treasury · ')+coins(record.paid):bg?'Документи':'Documents',()=>openSite(site,record))
  for(const {row,url} of history){
   const evidence=add(card,'a',(bg?'Архив · ':'Archive · ')+day(row.date)+' · '+coins(sum([row],'paid'))+' · '+(bg?row.company:latin(row.company))+' ↗')
   evidence.href=url;evidence.target='_blank';evidence.rel='noopener'
  }
  const keywords=[title(site),site.place,...rows.map(r=>r.company)].join(' ').toLowerCase()
  return {card,site,keywords:keywords+' '+latin(keywords).toLowerCase()}
 })
 const none=add(list,'p',count?(bg?'Няма съвпадения':'No matches'):(bg?'Няма заредени преводи с адрес.':'No mapped payments loaded.'))
 let shown
 function draw(){
  const q=find.value.toLowerCase().trim()
  shown=[]
  for(const {card,site,keywords} of cards){
   card.hidden=!keywords.includes(q)
   if(!card.hidden)shown.push(site)
  }
  none.hidden=!!shown.length
  map.large(chart,{paid:shown})
 }
 find.oninput=draw
 chart.onclick=e=>{
  const rect=chart.getBoundingClientRect()
  const {site,point}=map.pick((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height,chart,false,shown)
  const station=stops.find(s=>s.visit&&dist(s,point)<Math.max(58,41000/rect.width))
  if(station&&(!site||dist(station,point)<dist(site,point)))return startWalk(station.visit)
  if(site)return atSite(site,points.find(p=>p.site===site).record)
  hint.textContent=bg?'Избери жълта точка или ползвай списъка.':'Choose a gold marker or use the list.'
 }
 draw()
}
