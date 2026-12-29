// One settlement, one row. Never flatten the many-to-many project links here.
import {date,fx,group,months,sum} from './model.js'

export const shortPeriods={recent:'01–09.2026',compare:'01–09.2025',year:'2025',both:'01.25 – 09.26',y24:'2024 · архив',y23:'2023 · архив',y22:'07–12.2022'}
export const periods={
 recent:'януари – септември 2026',compare:'януари – септември 2025',year:'цялата 2025',
 both:'2025 – септември 2026', y24:'архив · 2024',y23:'архив · 2023',y22:'архив · юли – дек. 2022'
}
export const sectors={all:'Всички наредители',district:'Район „Люлин“',school:'Училища, ДГ и ясли',
 city:'Столична община',social:'Център „Св. Димитър“',other:'Детско хранене',income:'Получено от АСП'}
export const groups={company:'На кого?',category:'За какво?',authority:'От кого?',micro:'Къде?',place:'Обект'}
export const measure=sector=>sector==='income'?'received':'paid'
export const missing='Без посочено име в справката'
export const normal=s=>String(s).toLowerCase().replace(/[^\p{N}\p{L}]+/gu,'')
export const heatName='Топлофикация София'
const heatRecipients=new Set(['ТОПЛОФИКАЦИЯ СОФИЯ ЕАД','ТОПЛОФИКАЦИЯ СОФИЯ АД','ТОПЛОФИКАЦИЯ СОФИЯ'])
export const locationLabel=r=>r.micro?'Люлин '+r.micro:'Без микрорайон'
export const label=(r,key)=>key==='heat'?(heatRecipients.has(r.company)?heatName:null):key==='micro'?locationLabel(r):key==='company'?r.company||missing:
 key==='place'?r.place||'Без ориентир':r[key]
export function inPeriod(r,period){
 if(period==='both')return r.year===2025||r.year===2026&&+r.month<=9
 if(period==='recent'||period==='compare')return r.year===(period==='recent'?2026:2025)&&+r.month<=9
 if(period==='year')return r.year===2025
 return period==='y'+String(r.year).slice(-2)
}
export function flows(records,{period='recent',sector='all',mapping='',query='',selection}={}){
 const key=measure(sector)
 const tokens=query.trim().split(/\s+/).map(normal).filter(Boolean)
 return records.filter(r=>r.month&&r[key]!=null&&inPeriod(r,period)
  &&(sector==='all'||r.type===sector)
  &&(!mapping||Boolean(r.point)===(mapping==='yes'))
  &&(!selection||label(r,selection.key)===selection.value)
  &&(!tokens.length||matches(r,key,tokens)))
}
function matches(r,key,tokens){
 const text=normal([r.search,r.id,r.company,r.authority,r.ref,r.title,r.invoice,r.category,r.contract,r.eik,
  locationLabel(r),date(r.date),fx(r[key],r.currency).toFixed(2)].join(' '))
 return tokens.every(t=>text.includes(t))
}
export function rank(list,key,by){
 return Array.from(group(list,r=>label(r,by)),([name,items])=>({name,count:items.length,value:sum(items,key)}))
  .sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name,'bg'))
}
export function timeline(list,key,period){
 const table=group(list,r=>r.date.slice(0,7))
 const length=({both:21,year:12,recent:9,compare:9,y22:6})[period]||12
 return Array.from({length},(_,index)=>{
  const m=index+(period==='y22'?6:0)
  const year=period==='recent'?2026:period.startsWith('y')&&period!=='year'?+('20'+period.slice(1)):2025+Math.floor(m/12)
  const month=String(m%12+1).padStart(2,'0')
  const id=year+'-'+month,items=table.get(id)||[]
  return {id,name:months[m%12],year,count:items.length,value:sum(items,key)}
 })
}
