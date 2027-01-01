import {illustration,chart,wireNeuron} from './illustrations.js'
import {exhibition} from './exhibit.js'

const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'o').replace(/[-–—]/g,' ')
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const base=location.href.split('#')[0].split('?')[0]
let hideToast
async function share(btn){
 const id=btn.dataset.copy
 const url=base+(id==='top'?'':'#'+id)
 const title=id==='top'?document.title:document.getElementById(id).querySelector('h3').textContent
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){
  try{await navigator.share({title,url});return}catch(err){if(err.name==='AbortError')return}
 }
 try{
  await navigator.clipboard.writeText(url)
  clearTimeout(hideToast)
  $('#toast').textContent='Link copied'
  hideToast=setTimeout(()=>$('#toast').textContent='',2400)
 }catch{
  const dialog=$('dialog')
  dialog.showModal();dialog.querySelector('input').value=url;dialog.querySelector('input').select()
 }
}
$('dialog button').onclick=()=>$('dialog').close()
function menu(on){
 $('#menu').setAttribute('aria-expanded',String(on))
 $('header').classList.toggle('open',on)
 $('#menu use').setAttribute('href',on?'#cross':'#list')
}
function topics(on){
 $('#filters').setAttribute('aria-expanded',String(on))
 $('#selection').hidden=!on
}
$('#menu').onclick=()=>menu(!$('header').classList.contains('open'))
$('#filters').onclick=()=>topics($('#selection').hidden)
document.addEventListener('click',e=>{
 const target=e.target.closest('button[data-copy]')
 if(target)share(target)
 if(!e.target.closest('.topics'))topics(false)
 if(!e.target.closest('#menu'))menu(false)
})
document.addEventListener('keydown',e=>{
 if($('dialog').open)return
 if(e.key==='Escape'){
  if(!$('#selection').hidden){topics(false);$('#filters').focus()}
  if($('header').classList.contains('open')){menu(false);$('#menu').focus()}
 }
 if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.target.tagName!=='INPUT'){
  e.preventDefault();$('#timeline').scrollIntoView();$('#search').focus({preventScroll:true});$('#search').select()
 }
})
document.addEventListener('focusin',e=>{
 if(!e.target.closest('.topics'))topics(false)
 if(!e.target.closest('header'))menu(false)
})
const month=['January','February','March','April','May','June','July','August','September','October','November','December']
function date(m){
 if(m.dateLabel)return m.dateLabel
 const [year,mo,day]=m.date.split('-')
 return [day?Number(day):'',month[Number(mo)-1],year+(m.endDate?'–'+m.endDate:'')].filter(Boolean).join(' ')
}
const year=m=>parseInt(m.date,10)
const yearEnd=m=>parseInt(m.endDate||m.date,10)+((m.endDate||m.date).endsWith('s')?9:0)
// Precision is part of the record. An undated month or day remains absent.
const order=(a,b)=>a.date.replace(/s$/,'').localeCompare(b.date.replace(/s$/,''))
const decades=[1940,1950,1960,1970,1980,1990,2000,2010,2020,2026]
const period=m=>Math.max(0,decades.findLastIndex(d=>d<=year(m)))
function reference(m){
 return `<div class="refs">${m.sources.map(({label,url})=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label} ${icon('external')}</a>`).join('')}</div>`
}
function card(m){
 const full=m.featured,front=m.era===7
 const stamp=date(m),yr=m.date.endsWith('s')?m.date:String(year(m))
 const detail=`<div class="explanation">${!full?`<p>${m.summary}</p>`:''}
   <div class="why"><h4>Why it matters</h4><p>${m.significance}</p></div>
   <div class="byline">${m.people.join(' · ')}</div>
   <div class="citations"><span>${icon('book')} ${m.sources.length>1?'Sources':'Source'}</span>${reference(m)}</div>
  </div>`
 const graphic=chart(m),art=graphic&&full?'':illustration(m)
 return `<article class="event ${full?'feature':'minor'}${front?' frontier':''}" id="${m.id}" tabindex="-1">
  <div class="year" aria-hidden="true">${yr}</div>
  <div class="sheet">
   <div class="event-meta">
     <span class="stamp">${stamp}</span>${full?`<span class="land">${icon('star')} Landmark</span>`:''}
     <span class="tag">${m.categories[0]}</span>
     <button data-copy="${m.id}" class="minilink" aria-label="Share ${m.title}" title="Share link">${icon('chain')}</button>
   </div>
   ${full?`<div class="feature-body"><div class="story">
    <h3>${m.title}</h3>
    ${front?`<p class="question">${m.question}</p>`:''}
    <p>${m.summary}</p></div><div class="visual">${graphic||art}</div></div>
    <div class="outcome"><span>${m.result}</span><span class="badge">${m.evidence}</span></div>
    ${detail}`:`<details><summary><div class="compact">${art}
      <div><h3>${m.title}</h3>${front?`<p class="question">${m.question}</p>`:`<p>${m.result}</p>`}</div>
      ${icon('chevron')}</div>${front||m.id==='ai-winters'?`<span class="badge">${m.evidence}</span>`:''}</summary>
      <div class="expansion">${graphic}
       ${front?`<div class="outcome">${m.result}</div>`:m.id==='ai-winters'?'':`<span class="badge">${m.evidence}</span>`}
       ${detail}</div>
     </details>`}
  </div>
 </article>`
}
function dashboard(problems){
 const options=['All','Active','Unsolved','Solved']
 const buttons=$('#problem-filter')
 const dial=document.createElement('div')
 dial.className='dial'
 dial.setAttribute('aria-hidden','true')
 // Each loop represents one problem in the same order as the list.
 dial.innerHTML=`<svg viewBox="-168 -168 336 336">
   <circle r="151" stroke-dasharray="1 6" opacity=".36"/>
   <circle r="71" stroke-dasharray="1 4" opacity=".48"/>
   ${problems.map(({status},i)=>`<g data-status="${status}" transform="rotate(${i*360/problems.length})">
    ${Array.from({length:12},(_,k)=>`<ellipse rx="${18+k*1.52}" ry="${48+k*.82}" cy="-81" transform="rotate(${k*1.35-7} 0 -81)" opacity="${.21+.018*k}"/>`).join('')}
    <circle cy="-138" r="4.3" fill="currentColor"/><circle cy="-138" r="8" opacity=".29"/>
   </g>`).join('')}
  </svg>`
 $('#millennium .wrap').prepend(dial)
 buttons.innerHTML=options.map((name,i)=>`<button aria-pressed="${!i}">${name} <b>${problems.filter(p=>!i||p.status===name).length}</b></button>`).join('')
 $('.problems').innerHTML=problems.map(p=>`<details class="problem" data-status="${p.status}">
  <summary><span class="badge">${p.status}</span><span>${p.name}</span>${icon('chevron')}</summary>
  <div><h3>${p.question}</h3><p>${p.detail}</p><div class="refs">
  ${p.id?`<a href="#${p.id}">View milestone ${icon('arr')}</a>`:''}
  <a href="${p.url}" target="_blank" rel="noopener">Clay Mathematics Institute ${icon('external')}</a></div></div>
 </details>`).join('')
 ;[...buttons.children].forEach((b,i)=>{
  b.onclick=()=>{
   for(const btn of buttons.children)btn.setAttribute('aria-pressed',String(btn===b))
   $$('.problem').forEach(el=>{el.hidden=i>0&&el.dataset.status!==options[i]})
   $$('.dial g').forEach(el=>el.classList.toggle('dim',i>0&&el.dataset.status!==options[i]))
  }
 })
}
async function load(){
 const response=await fetch('milestones.json')
 if(!response.ok)throw Error('Exhibition data unavailable')
 const {milestones,eras,problems,categories}=await response.json()
 dashboard(problems)
 const items=milestones.sort(order)
 const content=$('#events'), dates=$('.dates'), row=$('.date-row'), slider=$('.dates input')
 const selected=new Set()
 let featured=false,search='',shown=[],anchors=[],marker=[],active=-1,tick=0
 const forYear=q=>/^\d{4}$/.test(q)
 const index=items.map(m=>fold([m.title,m.date,m.endDate,m.dateLabel,m.id,m.result,m.significance,m.summary,m.evidence,m.question,...m.categories,...m.people,...m.sources.map(s=>s.label)].join(' ')))
 content.replaceChildren()
 const eraEls=eras.map((era,i)=>{
  const el=document.createElement('section')
  el.className='era'
  el.style.setProperty('--tone',['#76e4fc','#c4abff','#90bbff','#91e4f0','#c8aeff','#80cfff','#ffdb95'][i])
  el.innerHTML=`<div class="era-intro"><div class="era-label">Era 0${i+1} <span></span> ${era.range}</div><h2>${era.title}</h2><p>${era.description}</p></div>`+
    items.filter(m=>m.era===era.id).map(card).join('')
  content.append(el)
  return el
 })
 const cards=items.map(m=>document.getElementById(m.id))
 if($('.neuron'))wireNeuron($('.neuron'))
 const jump=(node,behavior='instant')=>{
  node.scrollIntoView({block:'start',behavior:motion.matches?'instant':behavior})
 }
 const decadeButtons=decades.map((d,i)=>{
  const b=document.createElement('button')
  b.innerHTML=i===9?'2026':`<span>${String(d).slice(0,2)}</span>${String(d).slice(2)}s`
  b.title='Go to '+d+(i===9?'':'s')
  b.onclick=()=>{
   const first=shown.find(n=>period(items[n])===i)
   if(first==null)return
   const target=cards[first],section=target.parentElement
   jump(section.querySelector('.event:not([hidden])')===target?section:target)
  }
  row.append(b);return b
 })
 function position(){
  const {left,width}=row.getBoundingClientRect()
  const ticks=decadeButtons.map(el=>{const box=el.getBoundingClientRect();return box.left-left+box.width/2})
  const start=ticks[0],length=ticks.at(-1)-start
  if(width<1||length<1)return
  dates.style.setProperty('--left',start+'px')
  dates.style.setProperty('--span',length+'px')
  marker=ticks.map(n=>(n-start)/length)
  anchors=[]
  for(let i=0;i<decades.length;i++){
   const many=shown.filter(n=>period(items[n])===i)
   // Extend the last decade to the cutoff. The final stop marks the end
   // of 2026, so late-year proposals remain individually scrubbable.
   const cutoff=marker.length-1
   const divide=marker[cutoff-1]+(1-marker[cutoff-1])*.61
   const here=i===cutoff?divide:marker[i]
   const next=i===cutoff-1?divide:(marker[i+1]??1)
   const count=i===cutoff?Math.max(1,many.length-1):many.length
   many.forEach((n,j)=>anchors.push(here+(next-here)*j/count))
  }
  slider.max=String(Math.max(1,shown.length-1))
  slider.disabled=shown.length<2
  active=-1
  update()
 }
 function update(){
  tick=0
  const hide=$('.filters').getBoundingClientRect().bottom>=0||$('#millennium').getBoundingClientRect().top<innerHeight*.44
  if($('.find-again').hidden!==hide) $('.find-again').hidden=hide
  if(!shown.length){
   dates.style.setProperty('--progress','0%')
   slider.value=0;slider.setAttribute('aria-valuetext','No milestones')
   return
  }
  const boundary=$('#decades').offsetHeight+Math.min(innerHeight*.25,210)
  let a=0,b=shown.length
  while(a+1<b){
   const mid=(a+b)>>1
   if(cards[shown[mid]].getBoundingClientRect().top<=boundary)a=mid
   else b=mid
  }
  const p=period(items[shown[a]])
  if(a!==active){
   active=a
   slider.value=a
   slider.setAttribute('aria-valuetext',date(items[shown[a]])+' · '+items[shown[a]].title)
   decadeButtons.forEach((btn,i)=>i===p?btn.setAttribute('aria-current','date'):btn.removeAttribute('aria-current'))
  }
  const start=cards[shown[a]].getBoundingClientRect().top
  const stop=cards[shown[a+1]]?.getBoundingClientRect().top??start+1
  const r=Math.min(1,Math.max(0,(boundary-start)/(stop-start||1)))
  const amount=anchors[a]+((anchors[a+1]??1)-anchors[a])*r
  dates.style.setProperty('--progress',amount*100+'%')
  dates.style.setProperty('--distance',amount*parseFloat(dates.style.getPropertyValue('--span'))+'px')
 }
 function frame(){if(!tick)tick=requestAnimationFrame(update)}
 // Native range semantics for keyboard/assistive input. Pointer coordinates
 // follow decade ticks rather than the uneven number of events per decade.
 function scrub(e){
  const box=slider.getBoundingClientRect()
  const u=Math.min(1,Math.max(0,(e.clientX-box.left)/box.width))
  let i=anchors.findLastIndex(v=>v<=u+.002)
  if(u>=.993)i=shown.length-1
  if(shown.length){
   const n=shown[Math.max(i,0)]
   $('#current').textContent=date(items[n])+' · '+items[n].title
   jump(cards[n])
  }
 }
 slider.oninput=()=>{if(shown[+slider.value]!=null)jump(cards[shown[+slider.value]])}
 slider.onlostpointercapture=()=>{$('#current').textContent=''}
 slider.onpointerdown=e=>{
  if(e.button!==0||slider.disabled)return
  e.preventDefault();slider.focus({preventScroll:true});slider.setPointerCapture(e.pointerId);scrub(e)
 }
 slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))scrub(e)}
 const topicButtons=categories.map(name=>{
  const btn=document.createElement('button')
  btn.type='button';btn.textContent=name
  btn.onclick=()=>{selected.has(name)?selected.delete(name):selected.add(name);apply()}
  $('#selection').append(btn);return btn
 })
 const clear=document.createElement('button')
 clear.textContent='Clear topics'
 clear.onclick=()=>{selected.clear();apply()}
 $('#selection').append(clear)
 function reset(){
  $('#search').value='';selected.clear();featured=false
  apply()
 }
 function apply(){
  search=fold($('#search').value.trim())
  const words=search.split(/\s+/)
  shown=[]
  for(const [i,m] of items.entries()){
   const matches=(!featured||m.featured)&&(!selected.size||m.categories.some(c=>selected.has(c)))&&
     words.every(q=>forYear(q)?(year(m)<=Number(q)&&yearEnd(m)>=Number(q)):index[i].includes(q))
   cards[i].hidden=!matches
   // Keep the search terms visible when the match is in a collapsed note.
   const more=cards[i].querySelector('details')
   if(more&&matches&&search&&!words.every(q=>forYear(q)||fold(m.title+' '+m.result).includes(q))){
    if(!more.open){more.open=true;more.dataset.search=''}
   }else if(more?.hasAttribute('data-search')){more.open=false;delete more.dataset.search}
   if(matches)shown.push(i)
  }
  eraEls.forEach(el=>el.hidden=!el.querySelector('.event:not([hidden])'))
  decadeButtons.forEach((btn,i)=>{
   btn.disabled=!shown.some(n=>period(items[n])===i)
   btn.removeAttribute('aria-current')
  })
  $('#all').setAttribute('aria-pressed',String(!featured))
  $('#featured').setAttribute('aria-pressed',String(featured))
  $('#filters span').textContent=selected.size?'Topics · '+selected.size:'Topics'
  topicButtons.forEach(btn=>btn.setAttribute('aria-pressed',String(selected.has(btn.textContent))))
  const filtered=featured||search||selected.size
  $('#summary').innerHTML=filtered?`<span>${shown.length?shown.length+' of '+items.length+' milestones':'No matching milestones'}</span>${[...selected].map(name=>`<button aria-label="Remove ${name}" data-remove="${name}">${name} ×</button>`).join('')}<button id="clear">Clear all</button>`:''
  if(filtered){
   $('#clear').onclick=()=>{reset();$('#search').focus({preventScroll:true})}
   $$('#summary [data-remove]').forEach(btn=>btn.onclick=()=>{selected.delete(btn.dataset.remove);apply();$('#filters').focus({preventScroll:true})})
  }
  position()
 }
 $('#search').oninput=apply
 $('.find-again').onclick=()=>$('#search').focus({preventScroll:true})
 $('#featured').onclick=()=>{featured=true;apply()}
 $('#all').onclick=()=>{featured=false;apply()}
 window.addEventListener('scroll',frame,{passive:true})
 new ResizeObserver(position).observe(row)
 content.addEventListener('toggle',frame,true)
 apply()
 function address(){
  const id=location.hash.slice(1),el=document.getElementById(id)
  if(!el)return
  if(el.classList.contains('event')){
   if(el.hidden)reset()
   const more=el.querySelector('details')
   if(more)more.open=true
   el.focus({preventScroll:true})
   jump(el)
  }else if(['timeline','top','millennium','methodology'].includes(id))jump(el)
 }
 window.addEventListener('hashchange',address)
 document.addEventListener('click',e=>{
  const a=e.target.closest('a')
  if(a?.hash&&a.hash===location.hash&&a.pathname===location.pathname){e.preventDefault();address()}
 })
 address()
}
load().catch(err=>{
 console.error(err)
 $('#events').innerHTML='<p>The timeline could not load. <button onclick="location.reload()">Try again</button></p>'
})
try{exhibition($('#exhibit'))}catch(err){console.error(err)}
