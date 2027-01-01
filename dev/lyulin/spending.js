import {viewport} from './hud.js?v=fast1'
import {headline,spendingLines} from './walk-money.js?v=links51'
import {t} from './language.js?v=links51'
import {residentLabel} from './resident.js'
import {showStatement} from './site-statement.js?v=parks1'
import {dist} from './world.js'
import {colors,levels} from './sites.js?v=links51'
import {renderFinance} from './finance.js?v=parks1'
import {siteView} from '../public-money/site-view.js'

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
export function sharedURL(bg,id,site){
 const url=new URL('/share/lyulin/',location.origin)
 url.searchParams.set('lang',bg?'bg':'en')
 if(id)url.searchParams.set('project',id)
 else if(site)url.searchParams.set('site',site)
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
   nav.append(btn('pill',tr('← All sites','← Всички обекти'),()=>open({list:true})))
  }
  nav.append(btn('pill','Обзор и карти',()=>open({})),atlas)
  const overview=site&&!item
  const actions=el('div','budget-nav site-actions')
  if(!site)sheet.append(nav)
  if(site){
   const view=siteView((item||site.items[0]).point,site.place)
   if(overview){
    showStatement(sheet,site,open)
    const list=sheet.querySelector('.statement-list')
    // Keep a short statement visible on one phone screen.
    const after=list&&list.childElementCount<=3?list:sheet.querySelector('.statement-total')
    after.after(view)
   }
   else{
    const back=el('div','budget-nav back-to-site')
    back.append(btn('pill',tr('← At this site','← Плащания и документи'),()=>open({site})))
    if(site.pin)back.append(el('small','',metres(site)))
    sheet.append(back,view)
   }
   if(site.pin){
    actions.append(btn('primary',tr('Walk here','Виж на място'),()=>go(site,item)),
     btn('pill',tr('Directions','Маршрут'),()=>route(site,item)))
   }else sheet.append(el('p','budget-note',tr('Outside the playable area. The records are available here.','Извън терена на играта. Документите са достъпни тук.')))
   const share=btn('pill',tr('Share','Сподели'),async()=>{
    const url=sharedURL(bg,requested||item?.id,site.id)
    try{
     if(navigator.share){await navigator.share({title:site.place,url});return}
     await navigator.clipboard.writeText(url)
     share.textContent=tr('Copied','Копирано')
    }catch(e){if(e.name!=='AbortError')window.prompt(tr('Copy link','Копирай връзката'),url)}
   })
   actions.append(share)
  }
  if(item){
   visited.add(site.id)
   const article=el('div')
   if(site.funding?.records.some(r=>r.item===item)){
    const area=site.funding.area?'Обозначен е дворът по карта.':site.funding.blocks.length>1?'Обозначени са сградите в двора.':'Фасадата е осветена на картата.'
    sheet.append(el('p','budget-note',area+' Избери „Виж на място“ за 3D изглед.'))
   }
   sheet.append(article,actions,nav)
   renderFinance(article,item,bg,requested)
   return
  }
  const input=el('input')
  input.type='search';input.autocomplete='off';input.id='money-query'
  input.placeholder=tr('Site, company, invoice or contract','Обект, фирма, фактура или договор')
  input.setAttribute('aria-label',input.placeholder)
  const filter=el('div','budget-tabs'),amount=el('span','budget-count')
  amount.setAttribute('role','status')
  const intro=tr('Markers are approximate. Red indicates conflicting figures to check, not proof of wrongdoing.','Маркерите са ориентировъчни. Червеното показва разминаване в данните, което само по себе си не доказва нарушение.')
  const list=el('div','budget-list')
  const choices=(site?[site]:[...game.sites]).sort((a,b)=>dist(a,game.player)-dist(b,game.player))
  let level=page.level||''
  for(const key of ['',...(!site&&choices.some(s=>s.funding)?['buildings']:[]),...Object.keys(levels)]){
   const b=btn('pill','',()=>{level=key;fill()})
   b.dataset.level=key
   if(key==='buildings')b.textContent='Сгради'
   else if(key)marker(b,key,label(key))
   else b.textContent=tr('All','Всички')
   filter.append(b)
  }
  function fill(){
   for(const b of filter.children)b.setAttribute('aria-pressed',String(level===b.dataset.level))
   const q=normal(input.value)
   const entries=[]
   for(const s of choices){
    const candidates=level==='buildings'?(s.funding?.records||[]).map(r=>r.item):s.items
    for(const p of candidates){
     if(overview&&p.kind==='ledger')continue
     if(level&&level!=='buildings'&&level!==p.level)continue
     if(q&&!normal([p.id,p.search,s.place,p.authority,p.company,p.contract,p.year].join(' ')).includes(q))continue
     entries.push([s,p])
    }
   }
   list.replaceChildren()
   amount.textContent=entries.length+(entries.length===1?' запис':' записа')
   if(level==='buildings'){
    const count=new Set(entries.map(([s])=>s)).size
    amount.textContent=count+(count===1?' обект · ':' обекта · ')+amount.textContent
   }
   if(!entries.length)list.append(el('p','',tr('No matches','Няма съвпадения')))
   function more(start){
    for(const [s,p] of entries.slice(start,start+24)){
     const row=btn('budget-row','',()=>open({site:s,item:p}))
     row.dataset.project=p.id
     color(row,p.level);row.dataset.level=p.level
     const copy=el('div','budget-copy')
     const intro=overview?spendingLines(p).heading:[p.kind==='ledger'?tr('Payments','Преводи'):p.year,s.place,metres(s)].join(' · ')
     copy.append(el('small','',intro),el('strong','',p[lang]))
     if(overview&&p.company)copy.append(el('small','',p.company))
     const pricing=el('div','budget-price')
     // A document reports its own figure, never the site's full ledger.
     const transfers=p.kind==='ledger'||!overview&&p.scope==='metro'
     const value=transfers?p.paid:p.amount
     const title=transfers?'Преводи':[p.amountLabel[lang]||'Без отделна сума',p.record?.vat].filter(Boolean).join(' · ')
     if(p.level==='check')marker(pricing,p.level,label('check'))
     pricing.append(el('span','budget-basis',title))
     if(value!=null)pricing.append(el('b','',money.format(value)))
     if(transfers&&p.paid!=null)pricing.append(el('span','resident-share',residentLabel(p)))
     if(level==='buildings'){
      const proof=s.funding.records.find(r=>r.item===p)
      if(proof.paid){
       const paid=el('div','budget-price budget-transfer')
       paid.append(el('span','budget-basis',proof.grant?'Преводи за проекта':proof.label),el('b','',money.format(p.paid)),el('span','resident-share',residentLabel(p)))
       pricing.append(paid)
      }else if(p.level!=='check')marker(copy,p.level,'Договор')
     }else if(!overview&&!transfers&&p.level!=='check')marker(copy,p.level,label(p.level))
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
  if(overview){
   const docs=site.items.filter(p=>p.kind!=='ledger')
   if(docs.length){
    const records=el('section','address-docs')
    records.append(el('h3','','Документи и бюджет · '+docs.length))
    if(docs.length>6)records.append(input,filter,amount)
    records.append(list)
    sheet.append(records)
   }
   sheet.append(actions,nav)
  }else sheet.append(el('p','budget-note',intro),input,filter,amount,list)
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
 const price=new Intl.NumberFormat('bg-BG',{style:'currency',currency:'EUR'})
 const pool=Array.from({length:5},()=>{
  const b=btn('site-tag','',()=>open(b.site))
  b.hidden=true
  b.append(el('strong'),el('small'),el('small','tag-amount'));container.append(b)
  return b
 })
 return (sites,view,bg,focused)=>{
  const mobile=viewport.width<660,used=[],w=mobile?156:196
  // The beacon renderer already selected and sorted the visible sites.
  for(const s of sites){
   if(used.length>=(mobile?2:5))break
   const pt=view.project(s.pin,s.elevation)
   if(!pt.visible||pt.y>viewport.height*.8||pt.y<85||pt.x<24||pt.x>viewport.width-24)continue
   let x=Math.round(Math.min(viewport.width-w/2-9,Math.max(w/2+9,pt.x)))
   let y=Math.round(pt.y-Math.max(20,Math.min(viewport.height*.12,viewport.height*.98/Math.max(1,s.meters))))
   // Keep the address accessible beside the coin, away from the avatar,
   // when the open dossier would cover the full label.
   const compact=bottom>0&&x-w/2<edge+6&&y-82<bottom+6
   if(compact){
    const shift=viewport.width<380?82:94
    x=Math.round(pt.x+(pt.x+shift+53<viewport.width?shift:-shift))
    y=Math.round(pt.y+20)
    // Keep the focused shortcut just below a taller receipt on phones.
    // Hide distant pins instead of detaching their labels from the coin.
    if(mobile&&focused===s&&x-55<edge+5&&bottom-pt.y<50)y=Math.max(y,Math.ceil(bottom)+48)
    if(x<55||x+55>viewport.width||x-55<edge+5&&y-42<bottom+4)continue
   }
   const blocked=x-w/2<edge+6&&y<176
   if((blocked&&receipt.classList.contains('folded'))||y<=(viewport.height<480?86:s.funding&&!blocked?98:135)||used.some(r=>Math.abs(x-r.x)<w+12&&Math.abs(y-r.y)<98))continue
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
    const primary=s.funding?.primary
    const value=primary?.paid?record.paid:record.amount
    const label=primary?.label==='Платено по договор'?'Платено':primary?.label==='Преводи за обекта'?'За обекта':primary?.grant?'Получено':primary?.label
    const caption=primary&&value!=null?label+' · '+price.format(value):info.marker
    b.lastChild.textContent=same?(s.items.length===1?'Виж досието ›':s.items.length+' записа ›'):caption
    b.title=s.place+' · '+info.title+' · '+caption
    b.classList.toggle('funded',!!primary)
   }
   const sub=(s.funding&&s.level!=='check'?(s.funding.area?'Терен':'Сграда')+' · '+s.funding.primary.item.year:s.outline?'Контур по проект':s.level==='planned'?(bg?'Непотвърдено':'Unverified'):levels[s.level][bg?1:0])+' · '+Math.round(s.meters)+(bg?' м':' m')
   const label=t(sub)
   if(b.children[1].textContent!==label)b.children[1].textContent=label
   if(b.xPos!==x||b.yPos!==y){
    b.xPos=x;b.yPos=y
    b.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-100%)`
   }
   if(b.hidden)b.hidden=false
   used.push({x,y})
  }
  for(let i=used.length;i<pool.length;i++)if(!pool[i].hidden)pool[i].hidden=true
 }
}
