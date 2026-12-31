// Public evidence is read from the register on every load. Local progress
// only stores record IDs, notes, small previews and comparisons to the last visit.
import {sum,cents,fx,curFor,fields} from '../public-money/model.js'
import {normal} from '../public-money/flows.js'
export const ranks=['Безработен с мнение','Квартален наблюдател','Активен гражданин','Кошмарът на домоуправителя','Независим репортер','Разследващ журналист','Експерт по обществени поръчки','Причината да има извънредно заседание']
export const rankAt=xp=>Math.min(7,Math.floor(Math.max(0,xp)/100))
export const firm=r=>r.company&&normal(r.company)
export const siteOf=r=>r.type==='shared'?undefined:r.point?.[2]
export const isPayment=r=>!!r.month&&r.paid!=null
export const isContract=r=>!r.month&&['schoolDeal','award','metroBuild'].includes(r.type)
export const recordValue=r=>isPayment(r)?'paid':r.amended!=null?'amended':r.agreed!=null?'agreed':r.key
export const euros=(r,key=recordValue(r))=>key&&r[key]!=null?fx(r[key],curFor(r,key)):null
export function statement(list){
 const paid=[...new Map(list.filter(isPayment).map(r=>[r.id,r])).values()]
 const unplaced=paid.filter(r=>!siteOf(r))
 const amount=a=>cents(sum(a,'paid')||0)
 return {count:paid.length,total:amount(paid),unplaced:amount(unplaced),missing:unplaced.length}
}
export function findRows(list,{year,sector,kind,query='',unplaced,site,party,month,unnamed,category}={}){
 const words=query.trim().split(/\s+/).map(normal).filter(Boolean)
 return list.filter(r=>(!year||r.year===+year)&&(!sector||r.type===sector)&&
  (!kind|| (kind==='paid'?isPayment(r):kind==='deal'?isContract(r):kind==='change'?r.amended!=null:
   kind==='issue'?r.flags?.length:kind==='incoming'?r.received!=null:true))&&
  (!category||r.category===category)&&(!unnamed||!r.company)&&(!unplaced||!siteOf(r))&&(!site||siteOf(r)===site)&&(!party||firm(r)===party)&&(!month||r.month===month)&&
  (!words.length||words.every(q=>normal([r.search,r.id,r.company,r.authority,r.ref,r.title,r.invoice,r.date,r.place,r.contract,r.dossier?.local,r.category,r.eik].join(' ')).includes(q))))
  .sort((a,b)=>(b.date||String(b.year)).localeCompare(a.date||String(a.year))||a.id.localeCompare(b.id))
}
// The source identifiers encode the published settlement quarter. Do not
// truncate a quarter at the last individual transfer found in this district.
export function latestPeriod(list){
 let last=0
 for(const r of list){
  if(!isPayment(r))continue
  const tag=/^p-(\d{2})([1-4])$/.exec(r.source||'')
  const m=tag&&+tag[1]===r.year%100?+tag[2]*3:+r.month
  if(m)last=Math.max(last,r.year*12+m-1)
 }
 if(!last)return null
 const year=Math.floor(last/12),month=last%12+1
 const end=new Date(Date.UTC(year,month,0)).toISOString().slice(0,10)
 return {year,month,end}
}
export function activity(list,filter){
 const last=latestPeriod(list)
 const year=+filter.year
 if(!last||!year||filter.kind!=='paid')return null
 const span=year===last.year?last.month:12
 const chosen=filter.month?[+filter.month]:Array.from({length:span},(_,i)=>i+1)
 const part=y=>findRows(list,{...filter,year:y}).filter(r=>chosen.includes(+r.month))
 const current=part(year),previous=part(year-1)
 return {year,span,total:statement(current).total,prior:previous.length?statement(previous).total:null,
  series:chosen.map(m=>({m,...statement(current.filter(r=>+r.month===m))}))}
}
export function comparable(r,list){
 if(!isContract(r)||euros(r)==null)return []
 const words=x=>new Set(normalWords(x.title))
 const common=words(r)
 return list.filter(a=>a.id!==r.id&&isContract(a)&&a.type===r.type&&a.vat===r.vat&&recordValue(a)===recordValue(r)&&euros(a)!=null)
 .map(a=>({a,hits:[...words(a)].filter(w=>common.has(w)).length}))
 .filter(x=>x.hits>=2).sort((a,b)=>b.hits-a.hits).slice(0,4).map(x=>x.a)
}
function normalWords(s){
 return s.toLowerCase().split(/[^\p{L}]+/u).filter(w=>w.length>3&&!/^(люлин|район|обособена|позиция|софия|номер|както|договор|столична|община)$/.test(w))
}
function fingerprint(r){
 return JSON.stringify({date:r.date,company:r.company,paid:isPayment(r)?euros(r):null,
  details:[r.year,r.authority,r.title,r.status,r.contract,r.invoice,r.vat,r.source,r.ref,r.until,r.dossier?.until,
  ...Object.keys(fields).map(k=>euros(r,k)),r.completedOn,r.plannedEnd,r.end,r.dossier?.term,r.flags?.map(f=>[f.key,f.question]),r.dossier?.payments,r.note,r.category,r.point?.[2],r.url]})
}
export function snapshot(items){
 return Object.fromEntries(items.map(r=>[r.id,fingerprint(r)]))
}
export function changes(watch,items){
 const now=snapshot(items),then=watch.baseline
 return {added:Object.keys(now).filter(k=>!(k in then)),modified:Object.keys(now).filter(k=>k in then&&then[k]!==now[k]),
  removed:Object.keys(then).filter(k=>!(k in now))}
}
// A standing watch follows the payer across years, including payments
// with no mapped object. The display's month filter never limits a watch.
export function watched(w,list){
 if(w.type==='payer')return list.filter(r=>r.type===w.key&&isPayment(r))
 return list.filter(r=>w.type==='firm'?firm(r)===w.key:w.type==='site'?siteOf(r)===w.key:r.id===w.key)
}
export function earlierPayment(w,key){
 try{
  const {date,company,paid}=JSON.parse(w.baseline[key])
  if(Number.isFinite(paid))return {date,company,paid}
 }catch{}
 return null
}
export const changeCount=c=>c.added.length+c.modified.length+c.removed.length
const storageKey='lyulin.newsdesk.1'
export function notebook(storage){
 let state={},saved=true
 try{state=JSON.parse(storage.getItem(storageKey)||'{}')||{}}catch{saved=false}
 const info={xp:0,cash:40,trophies:[],watches:[],album:[],notes:{},clips:[],bank:[],chat:[],...state}
 for(const k of ['trophies','watches','album','clips','bank','chat'])if(!Array.isArray(info[k]))info[k]=[]
 info.watches=info.watches.filter(w=>w?.baseline&&typeof w.baseline==='object'&&typeof w.key==='string')
 function save(){
  try{storage.setItem(storageKey,JSON.stringify(info));saved=true}catch{saved=false}
  return saved
 }
 function credit(label,value){
  if(!Number.isFinite(value)||info.cash+value<0)return false
  info.cash+=value
  info.bank.unshift({label,value});info.bank.length=Math.min(24,info.bank.length)
  save();return true
 }
 function award(id,label,points=15,reward=5){
  if(info.trophies.some(t=>t.id===id))return false
  info.trophies.push({id,label,points})
  info.xp+=points
  credit(label,reward)
  return true
 }
 function follow(type,key,name,items){
  const w={type,key,name,at:Date.now()},i=info.watches.findIndex(x=>x.type===type&&x.key===key)
  if(i>=0)info.watches.splice(i,1)
  else{
   w.baseline=snapshot(watched(w,items))
   info.watches.push(w)
   award('follow','Първи следен запис')
  }
  save()
 }
 function remember(id){
  if(!info.clips.includes(id))info.clips.unshift(id)
  save()
 }
 return {info,save,follow,award,credit,remember,get saved(){return saved}}
}
