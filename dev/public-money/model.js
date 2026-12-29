export const $=s=>document.querySelector(s)
export const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const link=(url,title)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(title)} ↗</a>`
export const state={year:2025,cur:'BGN',base:'capital',mode:'tree'}
export const labels={capital:'София · капиталови разходи',district:'СЕБРА · районна администрация',school:'СЕБРА · училища и градини',city:'СЕБРА · Столична община',other:'СЕБРА · други наредители',award:'Район · договори с обща цена',notice:'Други поръчки и изменения',shared:'Общи договори за няколко района',report:'Район · годишен отчет',program:'Инвестиционна програма'}
export const fields={paid:'Платено',agreed:'Договорено',reported:'Отчетено',plan:'План',estimate:'Прогноза за поръчката',amended:'След анекси',unitPrice:'Единична цена',projectTotal:'Общо за проекта',future:'Бъдещи години',transfer:'Трансфер от МРРБ'}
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
export const unit=(c=state.cur)=>c==='BGN'?'лв.':'€'
export const fx=(x,c,to=state.cur)=>c===to?x:c==='BGN'?x/1.95583:x*1.95583
export const money=(x,c=state.cur,d=2)=>x==null?unknown:num(fx(x,c),d)+' '+unit()
export const curFor=(r,k)=>k==='amended'&&r.amendedCurrency||r.currency
export const native=(x,c)=>num(x)+' '+unit(c)
export const sum=(rows,k,to=state.cur)=>{
 const chunks=[...group(rows.filter(r=>r[k]!=null),r=>r.currency)]
 return chunks.length?chunks.reduce((a,[currency,list])=>a+fx(list.reduce((s,r)=>s+cents(r[k]),0)/100,currency,to),0):null
}
export const date=x=>x?x.split('-').reverse().join('.'):'непосочена'
export const data={},sources={},rows=[],ids={}
export const page=(id,n)=>sources[id].url+'#page='+n
export const jump=(id,text)=>`<button class="text" data-id="${esc(id)}">${esc(text)} ↗</button>`
export const docs=r=>[...new Set([r.scope?sources[r.source].url:r.url,r.scope?r.url:(!r.url?.startsWith(sources[r.source].url)?sources[r.source].url:null),r.orderUrl,r.mrrbRow&&sources['r-mrrb'].url].filter(Boolean))]
const landmarks={b179:'ДКЦ',b180:'ДКЦ','r-road-7':'Култура','r-road-8':'Матей','r-green-front':'Район','r-green-back':'Район','r-green-metro':'Метро',b13:'Метро',b10:'Стефана',b12:'310-та',b19:'Ганди',b21:'Ганди',b23:'Дражев',b24:'Дражев','r-90':'90С','r-79':'79С','r-56':'56С'}
const institutions=new Map()
function locate(r){
 const {blocks,sites}=data.places
 let site=landmarks[r.id]
 const address=r.scope==="school"?r.authority.replace("Средно училище","СУ").replace("Основно училище","ОУ").replace("Детска градина","ДГ"):r.address||(!r.scope?r.title:r.scope==='district'&&r.title.includes(' · ')?r.title:'')
 const block=r.id==='b163'?'234':address.match(/бл\.\s*0*(\d+[А-Я]?)/i)?.[1]?.toUpperCase()
 if(!site&&blocks[block]?.length===1){
  const pt=blocks[block][0]
  if(!r.micro||pt[3]===r.micro){r.point=pt;r.place='бл. '+block;r.micro??=pt[3]}
  return
 }
 const match=address.match(/(\d+)\.?\s+(СУ|ОУ|ДГ|СОУ)/)
 const reverse=address.match(/(ДГ|СУ|ОУ)\s*№?\s*(\d+)/)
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
 await Promise.all(['capital','contracts','report','payments','places','directory'].map(async name=>{
  const res=await fetch('data/'+name+'.json')
  if(!res.ok)throw Error(name)
  data[name]=await res.json()
 }))
 for(const r of data.payments.rows)if(r.scope==='school'&&r.micro){
  const n=r.authority.match(/\d+/)?.[0]
  if(n&&!r.authority.includes('ясла'))institutions.set(n+(r.authority.startsWith('Детска')?'Д':r.authority.split(' ')[1][0]),r.micro)
 }
 for(const name of ['capital','report','contracts','payments']){
  for(const s of data[name].sources)sources[s.id]=s
  for(const r of data[name].rows){
   r.type=r.scope||(name==='contracts'?(r.authority==='Столична община'?'shared':!r.exclude&&r.agreed!=null?'award':'notice'):r.projectId?'program':name)
   r.key=Object.keys(fields).find(k=>r[k]!=null)
   r.month=r.scope?r.date.slice(5,7):''
   locate(r)
   r.search=[r.type,r.title,r.company,r.address,r.place,r.order,r.eik,r.contract,r.category,r.authority,r.projectId,r.funding,r.subcategory,r.ref,r.status,r.note].filter(Boolean).join(' ').toLowerCase()
   ids[r.id]=r;rows.push(r)
  }
 }
}
export function subtotal(list){
 const totals=[]
 for(const [,rr] of group(list,r=>[r.year,r.type,r.currency,r.vat].join('|'))){
  const r=rr[0],keys={capital:['plan','reported'],award:['agreed'],program:['plan']}[r.type]||(r.scope?['paid']:[])
  for(const k of keys){
   const sumRows=rr.filter(x=>x[k]!=null)
   if(!sumRows.length)continue
   const x=sum(sumRows,k)
   totals.push(`<div class="pair"><span>${r.year} · ${labels[r.type]} · ${fields[k]} · ${r.currency} ${r.vat||''} (${sumRows.length})</span><strong>${money(x)}</strong></div>`)
  }
 }
 return totals.join('')+'<p>Сборове по години и оригинална валута. Описанията от районния отчет, споделените договори и поръчките без съпоставима обща цена остават извън тях.</p>'
}
