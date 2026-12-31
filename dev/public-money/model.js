import {designs} from './designs.js'
export const $=s=>document.querySelector(s)
export const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const link=(url,title)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(title)} ↗</a>`
export const state={year:2025,base:'district',mode:'ring',stage:'paid'}
export const labels={metroLand:'Метро · терени',metroBuild:'Метро · договори',schoolGrant:'Финансиране на училищата',civic:'Граждански бюджет',social:'СЕБРА · център „Свети Димитър“',income:'Получено от АСП',decision:'Решения и доклади на СОС',schoolDeal:'Договори на училищата',project:'Европейски проекти',capital:'София · капиталови разходи',district:'СЕБРА · районна администрация',school:'СЕБРА · училища, градини и ясли',city:'СЕБРА · Столична община',other:'СЕБРА · детско хранене',award:'Район · договори с обща цена',notice:'Други поръчки и изменения',shared:'Общи договори за няколко района',report:'Район · годишен отчет',program:'Инвестиционна програма'}
export const fields={increase:'Увеличение на бюджета',decrease:'Намаление на бюджета',received:'Получено от района',paid:'Платено',agreed:'Договорено',reported:'Отчетено',plan:'План',estimate:'Прогнозна стойност',proposed:'Предложен таван',amended:'След анекси',unitPrice:'Единична цена',projectTotal:'Общо за проекта',grantPaid:'Изплатено финансиране',suggestion:'Поискано от граждани',future:'Бъдещи години',transfer:'Трансфер от МРРБ'}
export const months='яну фев мар апр май юни юли авг сеп окт ное дек'.split(' ')
export const unknown='Не е потвърдено'
export const group=(list,key)=>list.reduce((map,r)=>{
 const k=key(r)
 if(!map.has(k))map.set(k,[])
 map.get(k).push(r)
 return map
},new Map())
export const cents=x=>Math.round(x*100)
export const num=(x,d=2)=>x.toLocaleString('bg-BG',{minimumFractionDigits:d,maximumFractionDigits:d})
export const unit=()=>'€'
export const fx=(x,c,to='EUR')=>c===to?x:c==='BGN'?x/1.95583:x*1.95583
export const money=(x,c='EUR',d=2)=>x==null?unknown:num(fx(x,c),d)+' '+unit()
export const curFor=(r,k)=>k==='amended'&&r.amendedCurrency||r.currency
export const sum=(rows,k,to='EUR')=>{
 const chunks=[...group(rows.filter(r=>r[k]!=null),r=>curFor(r,k))]
 return chunks.length?chunks.reduce((a,[currency,list])=>a+fx(list.reduce((s,r)=>s+cents(r[k]),0)/100,currency,to),0):null
}
export const date=x=>x?x.split('-').reverse().join('.'):'непосочена'
export const data={},sources={},rows=[],ids={}
export const page=(id,n)=>sources[id].url+'#page='+n
export const jump=(id,text)=>`<button class="text" data-id="${esc(id)}">${esc(text)} ↗</button>`
export const sharePath='/share/public-money/'
export const shareURL=()=>location.origin+sharePath+location.search+location.hash
export function docs(r){
 const src=sources[r.source].url
 return [...new Set([r.scope?src:r.url,r.scope?r.url:(!r.url?.startsWith(src)?src:null),r.orderUrl,
  r.mrrbRow&&sources['r-mrrb'].url,r.amendedSource&&sources[r.amendedSource]?.url,
  r.contextSource&&sources[r.contextSource].url,r.id==='stem-33'&&sources.school33.url,
  r.match&&sources[r.match.source].url,r.schoolMatch&&sources[r.schoolMatch.source].url,
  r.institution&&sources[r.institution].url,r.institution&&sources[r.institution].locationUrl,
  r.dossier&&sources[r.dossier.source].url,r.type==='schoolDeal'&&sources['eu-schools'].url].filter(Boolean))]
}
// Convert amounts embedded in editorial descriptions too. Keep numeric source
// fields untouched for reconciliation, grouping and exact original-unit sums.
function euroText(key,text){
 if(typeof text!=='string'||/currency|url/i.test(key))return text
 return text.replaceAll('хил. лв. × 1 000','хиляди единици × 1 000')
  .replaceAll('в хиляди левове','в хиляди единици по първоначалната валута')
  .replaceAll('прогнозата е в BGN','прогнозата е в предишната валута')
  .replace(/(\d{1,3}(?:[ \u00a0]\d{3})+|\d+)(?:[.,](\d+))?\s*(?:лв\.|BGN)/g,
   (_,whole,fraction)=>money(Number(whole.replace(/\s/g,'')+'.'+(fraction||0)),'BGN'))
}
const landmarks={'metro-extension':'Метро','b142':'41Я','d-475-41':'41Я','c-317967-context':'56С','c-611058':'Район',b179:'ДКЦ',b180:'ДКЦ','r-road-7':'Култура','r-road-8':'Матей','r-green-front':'Район','r-green-back':'Район','r-green-metro':'Метро',b13:'Метро',b10:'Стефана',b12:'310-та',b19:'Ганди',b21:'Ганди',b23:'Дражев',b24:'Дражев','r-90':'90С','r-79':'79С','r-56':'56С'}
const institutions=new Map()
function locate(r){
 const {blocks,sites}=data.places
 let site=landmarks[r.id]
 if((r.recipientSite||r.company)==='ЧИТАЛИЩЕ ПЛАМЪК 1984')site='Пламък'
 if(r.company==='ЧИТАЛИЩЕ КОНСТАНТИН ВЕЛИЧКОВ')site='Величков'
 if(r.company==='КУЛТУРЕН ЦЕНТЪР ЛЮЛИН')site='Култура'
 if(r.authority.includes('детска ясла № 128'))site='128Я'
 const address=r.type==="school"?r.authority.replace("Средно училище","СУ").replace("Основно училище","ОУ").replace("Детска градина","ДГ"):r.address||(!r.scope?r.title:r.scope==='district'&&r.title.includes(' · ')?r.title:'')
 const block=r.id==='b163'?'234':address.match(/бл\.\s*0*(\d+[А-Я]?)/i)?.[1]?.toUpperCase()
 if(!site&&blocks[block]?.length===1){
  const pt=blocks[block][0]
  if(!r.micro||pt[3]===r.micro){r.point=pt;r.place='бл. '+block;r.micro??=pt[3]}
  return
 }
 const match=address.match(/(\d+)\.?\s+(СУ|ОУ|ДГ|СОУ)/)
 // Contract identifiers such as РЛН25-ДГ55-10 are not kindergarten addresses.
 const reverse=address.match(/(?:^|[\s(,])(ДГ|СУ|ОУ)\s*№?\s*(\d+)(?![\d-])/)
 if(!site&&r.kind!=='дейност'&&!/(\d+\s*(и|,)\s*\d+|няколко района)/.test(address)){
  if(match)site=match[1]+match[2][0]
  else if(reverse)site=reverse[2]+reverse[1][0]
 }
 if(site)r.micro??=institutions.get(site)
 if(!sites[site])return
 r.point=sites[site];r.place=r.point[3]
 r.micro??=({'90С':'2','79С':'7','56С':'8'})[site]
}
export async function load(){
 await Promise.all(['capital','contracts','report','payments','places','directory','inboxes','eu','decisions','dossiers','evidence','permits','research','grants','matches','metro','civic','institutions','registers','areas'].map(async name=>{
  const res=await fetch(new URL('data/'+name+'.json',import.meta.url),name==='payments'?{cache:'no-cache'}:undefined)
  if(!res.ok)throw Error(name)
  data[name]=JSON.parse(await res.text(),euroText)
 }))
 for(const r of data.payments.rows)if(r.scope==='school'&&r.micro){
  const n=r.authority.match(/\d+/)?.[0]
  if(n&&!r.authority.includes('ясла'))institutions.set(n+(r.authority.startsWith('Детска')?'Д':r.authority.split(' ')[1][0]),r.micro)
 }
 for(const name of ['capital','report','contracts','payments','eu','decisions','dossiers','evidence','permits','research','grants','matches','metro','civic','institutions']){
  for(const s of data[name].sources)sources[s.id]=s
  for(const r of data[name].rows||[]){
   r.type=name==='eu'?(r.scope==='school'?'schoolDeal':'project'):name==='decisions'?'decision':r.scope||(name==='contracts'?(r.authority==='Столична община'?'shared':!r.exclude&&r.agreed!=null?'award':'notice'):r.projectId?'program':name)
   r.key=Object.keys(fields).find(k=>r[k]!=null)
   r.month=name==='payments'?r.date.slice(5,7):''
   locate(r)
   r.search=[r.id,r.type,labels[r.type],r.title,r.company,r.address,r.place,r.order,r.eik,r.contract,r.category,r.authority,r.projectId,r.schoolEik,...(r.grantContracts||[]).map(d=>d.code),r.invoice,r.invoiceDate,r.invoiceDate&&date(r.invoiceDate),r.funding,r.subcategory,r.ref,r.status,r.note].filter(Boolean).join(' ').toLowerCase()
   ids[r.id]=r;rows.push(r)
  }
 }
 const talent=ids['eu-p-talent']
 talent.grantPaid=talent.reported
 delete talent.reported
 talent.key='projectTotal'
 for(const extra of data.grants.context){
  const r=ids[extra.id]
  r.contextSource=extra.source
  if(extra.projectId===r.projectId){
   r.grantPaid=extra.grantPaid
   r.note+=' Изплатеното финансиране е за целия проект по данни на OPData. СЕБРА обхваща само част от периода.'
  }else{
   r.note+=' Предишната регистрация '+extra.projectId+' е прекратена по данни на OPData.'
   r.search+=' '+extra.projectId.toLowerCase()
  }
 }
 for(const item of data.matches.items){
  const r=ids[item.id]
  r.match=item
  if(item.projectId)r.projectId=item.projectId
  r.search+=' '+[item.note,item.ref,item.projectId].join(' ').toLowerCase()
  for(const id of item.payments){
   ids[id].schoolMatch=item
   ids[id].search+=' '+item.note.split(' г.')[0].toLowerCase()
  }
  for(const id of item.comparison)ids[id].candidate=item
 }
 for(const design of designs){
  const r=ids[design.id]
  if(!r||r.order!==design.order)continue
  r.design=design
  r.point=[...design.center,'design-'+design.id,design.label]
  r.place=design.label
  r.search+=' '+design.parcel+' '+design.label.toLowerCase()
 }
 for(const permit of data.permits.sources){
  for(const id of permit.ids){
   const r=ids[id]
   r.permit=permit.id
   if(permit.landmark){
    r.point=permit.landmark.slice(0,4)
    r.place=permit.landmark[3]
    r.micro=permit.landmark[4]
   }
   r.search+=' '+permit.ref.toLowerCase()+' '+permit.title.toLowerCase()
  }
 }
 // Link only reviewed settlement IDs to the payer's campus. This does
 // not identify where goods were delivered or where construction took place.
 for(const source of data.institutions.sources){
  for(const id of source.ids){
   const r=ids[id]
   if(!r?.month||r.type!=='school'||r.authority!==source.authority)continue
   r.institution=source.id
   r.point=source.landmark.slice(0,4)
   r.place=source.landmark[3]
   r.micro=source.landmark[4]
   r.search+=' '+r.place.toLowerCase()+' '+source.parcel
  }
 }
 for(const item of data.dossiers.links){
  const r=ids[item.id]
  r.dossier=item
  r.search+=' '+item.local.toLowerCase()+' '+item.note.toLowerCase()
  for(const id of item.payments)ids[id].signed=item
  for(const id of item.conflicts)ids[id].differentNumber=item
 }
 for(const item of data.evidence.items)for(const id of item.ids){
  const r=ids[id]
  ;(r.bills??=[]).push(item)
  r.search+=' '+item.title.toLowerCase()
 }
}
export function subtotal(list,metric){
 const totals=[]
 for(const [,rr] of group(list,r=>[r.year,r.type,r.vat].join('|'))){
  const r=rr[0],keys={capital:['plan','reported'],award:['agreed'],program:['plan'],income:['received'],schoolDeal:['agreed'],metroBuild:['agreed']}[r.type]||(r.paid!=null?['paid']:[])
  for(const k of keys){
   if(metric&&metric!==k||r.type==='shared')continue
   const sumRows=rr.filter(x=>x[k]!=null)
   if(!sumRows.length)continue
   const x=sum(sumRows,k)
   totals.push(`<div class="pair"><span>${r.year} · ${labels[r.type]} · ${fields[k]} ${r.vat||''} (${sumRows.length})</span><strong>${money(x)}</strong></div>`)
  }
 }
 return totals.join('')+'<p>Отделни сборове за всяка година и вид. Не ги събирай помежду им. Описателните записи, решенията, многогодишните проекти и общите договори за няколко района са извън тези суми.</p>'
}

export function euroRow(r){
 const {search,normalized,key,month,amendedCurrency,currency,...copy}=r
 for(const field of Object.keys(fields))if(r[field]!=null)copy[field]=Number(fx(r[field],curFor(r,field)).toFixed(2))
 return {...copy,currency:'EUR',source:sources[r.source].title,urls:r.permit?[...docs(r),sources[r.permit].url,sources[r.permit].secondary]:docs(r)}
}
