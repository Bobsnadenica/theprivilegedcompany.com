import {headline,spendingLines} from './walk-money.js'
import {dist} from './world.js'
import {colors,levels} from './sites.js'
import {renderFinance} from './finance.js'

const el=(tag,cls,label)=>{
 const node=document.createElement(tag)
 if(cls)node.className=cls
 if(label!=null)node.textContent=label
 return node
}
const btn=(cls,label,run)=>{
 const node=el('button',cls,label)
 node.onclick=run
 return node
}
const color=(node,level)=>node.style.setProperty('--pin',colors[level])
export const atlasURL='/share/public-money/#map?layer=projects'
export function sharedURL(bg,id){
 const url=new URL('/share/lyulin/',location.origin)
 url.searchParams.set('lang',bg?'bg':'en')
 if(id)url.searchParams.set('project',id)
 return url.href
}
const normal=s=>s.toLowerCase().replace(/блок(?=\s*\d)/g,'бл').replace(/[^\p{L}\p{N}]+/gu,'')
export function spending({game,bg,open,go,route,visited,error}){
 const tr=(en,bul)=>bg?bul:en
 const lang=bg?'bg':'en'
 const label=level=>tr(...levels[level])
 const money=new Intl.NumberFormat(bg?'bg-BG':'en-IE',{style:'currency',currency:'EUR'})
 const metres=s=>Math.round(dist(s,game.player))+tr(' m',' м')
 const atlas=el('a','atlas-link',tr('Full register ↗','Целият регистър ↗'))
 atlas.href=atlasURL;atlas.target='_blank';atlas.rel='noopener'
 const marker=(parent,level,text)=>{
  const pill=el('span','budget-chip',text)
  color(pill,level)
  parent.append(pill)
 }
 function view(sheet,page){
  const {site,item,requested}=page
  if(error){
   sheet.append(el('p','',tr('The spending register could not load. You can still explore the city.','Регистърът не се зареди. Можеш да продължиш разходката.')),
    btn('pill',tr('Retry','Опитай отново'),()=>location.reload()),atlas)
   return
  }
  if(page.missing)sheet.append(el('p','',tr('Record unavailable. Search the register instead.','Записът не е намерен. Потърси в регистъра.')))
  const nav=el('div','budget-nav')
  if(site){
   const ref=item||site.items[0]
   const id=ref.record?.id||ref.payments[0]?.id
   if(id){
    atlas.href='/share/public-money/#map?focus='+encodeURIComponent(id)
    atlas.textContent=tr('Show on 3D map ↗','На 3D картата ↗')
   }
  }
  if(site){
   nav.append(btn('pill',tr('← All sites','← Всички обекти'),()=>open({list:true})))
   if(item&&site.items.length>1)nav.append(btn('pill',tr('At this site','На този адрес')+' · '+site.items.length,()=>open({site})))
  }
  nav.append(btn('pill','Обзор и карти',()=>open({})),atlas)
  sheet.append(nav)
  if(site){
   const actions=el('div','budget-nav site-actions')
   const address=el('div','site-address',site.place+(site.pin?' · '+metres(site):''))
   sheet.append(address)
   if(site.pin){
    actions.append(btn('primary',tr('Walk here','Виж на място'),()=>go(site,item)),
     btn('pill',tr('Directions','Маршрут'),()=>route(site,item)))
   }else sheet.append(el('p','budget-note',tr('Outside the playable area. The records are available here.','Извън терена на играта. Документите са достъпни тук.')))
   const share=btn('pill',tr('Share','Сподели'),async()=>{
    const url=sharedURL(bg,requested||item?.id||site.items[0].id)
    try{
     if(navigator.share){await navigator.share({title:site.place,url});return}
     await navigator.clipboard.writeText(url)
     share.textContent=tr('Copied','Копирано')
    }catch(e){if(e.name!=='AbortError')window.prompt(tr('Copy link','Копирай връзката'),url)}
   })
   actions.append(share);sheet.append(actions)
  }
  if(item){
   visited.add(site.id)
   const article=el('div')
   sheet.append(article)
   renderFinance(article,item,bg,requested)
   return
  }
  const input=el('input')
  input.type='search';input.autocomplete='off';input.id='money-query'
  input.placeholder=tr('Site, company, invoice or contract','Обект, фирма, фактура или договор')
  input.setAttribute('aria-label',input.placeholder)
  const filter=el('div','budget-tabs'),amount=el('span','budget-count')
  amount.setAttribute('role','status')
  const intro=site?tr('Each line is a separate document or payment list. Amounts can overlap.','Всеки ред е документ или списък с плащания. Сумите могат да се припокриват.'):
   tr('Markers are approximate. Red indicates conflicting figures to check, not proof of wrongdoing.','Маркерите са ориентировъчни. Червеното показва разминаване в данните, което само по себе си не доказва нарушение.')
  const list=el('div','budget-list')
  const choices=(site?[site]:[...game.sites]).sort((a,b)=>dist(a,game.player)-dist(b,game.player))
  let level=page.level||''
  for(const key of ['',...Object.keys(levels)]){
   const b=btn('pill','',()=>{level=key;fill()})
   b.dataset.level=key
   if(key)marker(b,key,label(key))
   else b.textContent=tr('All','Всички')
   filter.append(b)
  }
  function fill(){
   for(const b of filter.children)b.setAttribute('aria-pressed',String(level===b.dataset.level))
   const q=normal(input.value)
   const entries=[]
   for(const s of choices){
    const hits=s.items.filter(p=>(!level||level===p.level)&&(!q||normal([p.id,p.search,p.place,p.authority,p.company,p.contract,p.year].join(' ')).includes(q)))
    for(const p of hits)entries.push([s,p])
   }
   list.replaceChildren()
   amount.textContent=entries.length+tr(' records',' записа')
   if(!entries.length)list.append(el('p','',tr('No matches','Няма съвпадения')))
   const displayed=new Set()
   function more(start){
    for(const [s,p] of entries.slice(start,start+24)){
     const row=btn('budget-row','',()=>open({site:s,item:p}))
     row.dataset.project=p.id
     color(row,p.level);row.dataset.level=p.level
     const copy=el('div','budget-copy')
     copy.append(el('small','',[(p.kind==='ledger'?tr('Payments','Преводи'):p.year),s.place,site?'':metres(s)].filter(Boolean).join(' · ')),
      el('strong','',p[lang]))
     const pricing=el('div','budget-price')
     // Distinct documents can refer to the same payment set. Show the
     // document figure instead of repeating a payment total in the list.
     const key=p.payments.map(t=>t.id).sort().join(',')
     const showPaid=p.paid!=null&&(!displayed.has(key)||p.kind==='ledger')
     if(showPaid)displayed.add(key)
     const title=showPaid?(p.scope==='site'?tr('Paid at site','Платено за обекта'):p.scope==='ledger'?tr('Transfers','Преводи'):tr('Paid','Платено')):p.amountLabel[lang]
     const value=showPaid?p.paid:p.amount
     marker(pricing,p.level,p.level==='check'?label('check'):title||label(p.level))
     if(value!=null)pricing.append(el('b','',money.format(value)))
     if(p.level==='check'&&value!=null)pricing.append(el('small','',title))
     row.append(copy,pricing)
     list.append(row)
    }
    const end=start+24
    if(end<entries.length){
     const b=btn('pill',tr('Show more','Покажи още'),()=>{
      b.remove();const prev=list.lastElementChild;more(end);prev.nextElementSibling?.focus()
     })
     list.append(b)
    }
   }
   more(0)
  }
  input.value=page.query||''
  sheet.append(el('p','budget-note',intro),input,filter,amount,list)
  input.oninput=fill
  fill()
 }
 return view
}

// The Three.js markers also have keyboard and touch targets. Only place a
// label when its rectangle fits the viewport without covering another one.
export function siteLabels(container,open,receipt){
 let edge=0,bottom=0
 const measure=()=>{
  const rect=receipt.getBoundingClientRect()
  edge=rect.right;bottom=rect.height>5?rect.bottom:0
 }
 new ResizeObserver(measure).observe(receipt)
 window.addEventListener('resize',measure)
 const pool=Array.from({length:5},()=>{
  const b=btn('site-tag','',()=>open(b.site))
  b.hidden=true
  b.append(el('strong'),el('small'),el('small','tag-amount'));container.append(b)
  return b
 })
 return (sites,view,bg,focused)=>{
  const mobile=innerWidth<660,used=[],w=mobile?156:196
  for(const s of sites.filter(s=>s.shown).sort((a,b)=>a.meters-b.meters)){
   if(used.length>=(mobile?2:5))break
   const pt=view.project(s.pin,s.elevation)
   if(!pt.visible||pt.y>innerHeight*.8||pt.y<85||pt.x<24||pt.x>innerWidth-24)continue
   let x=Math.round(Math.min(innerWidth-w/2-9,Math.max(w/2+9,pt.x)))
   let y=Math.round(pt.y-Math.max(20,Math.min(innerHeight*.12,innerHeight*.98/Math.max(1,s.meters))))
   // Keep the address accessible beside the coin, away from the avatar,
   // when the open dossier would cover the full label.
   const compact=bottom>0&&x-w/2<edge+6&&y-82<bottom+6
   if(compact){
    const shift=innerWidth<380?82:94
    x=Math.round(pt.x+(pt.x+shift+53<innerWidth?shift:-shift))
    y=Math.round(pt.y+20)
    if(x<55||x+55>innerWidth||x-55<edge+5&&y-42<bottom+4)continue
   }
   if(y<=(innerHeight<480?86:135)||used.some(r=>Math.abs(x-r.x)<w+12&&Math.abs(y-r.y)<98))continue
   const b=pool[used.length]
   const same=bottom>0&&focused===s
   if(b.site!==s||b.bg!==bg||b.compact!==compact||b.same!==same){
    b.compact=compact;b.same=same
    b.classList.toggle('compact',compact)
    b.site=s;b.bg=bg;color(b,s.level);b.dataset.site=s.id
    b.firstChild.textContent=compact?(s.items.length===1?'Досие':s.items.length+' записа')+' ›':s.place
    const record=headline(s)
    const info=spendingLines(record)
    b.ariaLabel=s.place+' · '+s.items.length+' записа'
    b.lastChild.textContent=same?(s.items.length===1?'Виж досието ›':s.items.length+' записа ›'):info.marker
    b.title=s.place+' · '+info.title+' · '+info.marker
   }
   const sub=(s.outline?'Контур по проект':s.level==='planned'?(bg?'Непотвърдено':'Unverified'):levels[s.level][bg?1:0])+' · '+Math.round(s.meters)+(bg?' м':' m')
   if(b.children[1].textContent!==sub)b.children[1].textContent=sub
   b.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-100%)`
   b.hidden=false;used.push({x,y})
  }
  for(let i=used.length;i<pool.length;i++)pool[i].hidden=true
 }
}
