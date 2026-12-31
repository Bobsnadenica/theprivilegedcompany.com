import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {load,rows,ids,sum,docs,group} from '../public-money/model.js'
import {flows,rank,timeline,groups,heatName} from '../public-money/flows.js'
import {fundsLayer,neighborhoods} from '../public-money/district.js'

const fetch=globalThis.fetch
try{
 globalThis.fetch=async url=>({ok:true,text:()=>readFile(url,'utf8')})
 await load()
}finally{globalThis.fetch=fetch}
const other=async name=>JSON.parse(await readFile(new URL('../public-money/data/'+name+'.json',import.meta.url)))
const total=list=>sum(list,'paid').toFixed(2)
test('Quarter cutoffs and reviewed flows exclude incoming funds and unrelated project rows',()=>{
 for(const [period,n,value] of [['year',1198,'16567163.65'],['both',1875,'27237599.83'],['compare',721,'10403499.61'],['recent',677,'10670436.18']]){
  const list=flows(rows,{period})
  assert.equal(list.length,n)
  assert.equal(total(list),value)
  assert.equal(timeline(list,'paid',period).reduce((a,r)=>a+r.count,0),n)
  for(const key in groups)assert.equal(rank(list,'paid',key).reduce((a,r)=>a+r.count,0),n)
  assert.equal(new Set(list.map(r=>r.id)).size,n)
 }
 assert.equal(total(flows(rows,{sector:'district'})),'2174936.55')
 const income=flows(rows,{sector:'income'})
 assert.equal(sum(income,'received').toFixed(2),'6607515.38')
 assert.ok(income.every(r=>r.paid==null))
 assert.equal(flows(rows,{period:'both',sector:'income'}).length,26)
 const top=rank(flows(rows),'paid','company')[0]
 assert.equal(total(flows(rows,{selection:{key:'company',value:top.name}})),top.value.toFixed(2))
 assert.equal(flows(rows,{query:'p-263-76353'}).length,1)
 assert.equal(flows(rows,{query:'търсене без съвпадение'}).length,0)
})
test('Historic rows have their own date range, provenance and exact original totals',async()=>{
 const archive=await other('history')
 const sources=new Set(archive.sources.map(r=>r.id))
 assert.equal(sources.size,5)
 assert.equal(archive.rows.length,439)
 assert.equal(new Set(archive.rows.map(r=>r.id)).size,439)
 assert.ok(archive.rows.every(r=>!ids[r.id]&&r.type==='district'&&r.currency==='BGN'&&sources.has(r.source)&&r.ref))
 for(const [period,n,value] of [['y22',100,'4690538.89'],['y23',176,'8473770.91'],['y24',163,'5264930.31']]){
  const list=flows(archive.rows,{period,sector:'district'})
  assert.equal(list.length,n)
  assert.equal(sum(list,'paid','BGN').toFixed(2),value)
  assert.equal(timeline(list,'paid',period).reduce((a,r)=>a+r.count,0),n)
 }
 assert.equal(flows(archive.rows,{period:'both'}).length,0)
})
test('A school marker is only a payer reference and has both parcel and council evidence',()=>{
 const list=flows(rows,{period:'both',mapping:'yes'})
 const updated=list.filter(r=>r.institution)
 assert.equal(updated.length,69)
 assert.equal(total(updated),'319472.17')
 for(const r of updated){
  assert.equal(r.point[2],r.institution)
  assert.ok(docs(r).some(url=>url.includes('council.sofia.bg')))
 }
 assert.equal(list.length,1550)
 assert.equal(flows(rows,{period:'both',mapping:'no'}).length,325)
 assert.equal(fundsLayer().points.length,38)
 assert.equal(group(list,r=>r.place).size,38)
 const areas=neighborhoods().points
 assert.equal(areas.length,10)
 for(const point of areas){
  const rr=flows(rows,{period:'both',selection:{key:'micro',value:point.name}})
  assert.equal(total(rr),point.amount.toFixed(2))
 }
 const heat=flows(rows,{period:'both',selection:{key:'heat',value:heatName}})
 assert.equal(heat.length,185)
 assert.equal(total(heat),'1096043.90')
})
test('Public layers use bounded, attributed point samples and separate population series',async()=>{
 const m=await other('mobility'),h=await other('heating'),r=await other('residents')
 assert.equal(h.reported,6)
 assert.equal(h.points.length,h.reported)
 assert.equal(m.layers.flatMap(layer=>layer.points).length,803)
 for(const layer of [...m.layers,h])for(const point of layer.points){
  const [[south,west],[north,east]]=m.bounds
  assert.ok(point.lat>=south&&point.lat<=north&&point.lon>=west&&point.lon<=east)
  assert.ok(point.name&&point.info&&point.url.startsWith('https://'))
 }
 assert.deepEqual(r.series.map(x=>x.year),[2019,2020,2021,2022,2023,2024,2025])
 assert.equal(r.series.at(-1).value,100473)
})
