import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {loadFinance} from './finance.js'
import {paymentMap} from './paid-map.js'
import {locateSites,westernSites} from './sites.js'
import {world} from './world.js'
import {Game} from './game.js'
import {figures,siteTransfers} from './site-statement.js'
import {assessment,basis,residentLabel,residents} from './resident.js'
import {purpose} from './finance-detail.js'
import {nearbySite,spendingLines,headline} from './walk-money.js'
import {cents,rows,sources} from '../public-money/model.js'
import {linkFunding,buildingEvidence} from './funding.js'
import {footprints,snapshot} from './footprints.js'
import {cityData} from './streetscape.js'
import {siteViews} from '../public-money/site-view.js'
import {additionalBuildings,reference} from '../public-money/landmarks.js'
import {surroundings} from '../public-money/surroundings.js'

const district=JSON.parse(await readFile(new URL('./district.json',import.meta.url)))
const paths=new Set()
const original=globalThis.fetch
let entries
try{
 globalThis.fetch=async url=>{
  assert.equal(url.protocol,'file:')
  assert.match(url.pathname,/\/dev\/public-money\/data\/[a-z]+\.json$/)
  assert.ok(!paths.has(url.href),'Asset fetched twice '+url)
  paths.add(url.href)
  return {ok:true,text:()=>readFile(url,'utf8')}
 }
 const [a,b]=await Promise.all([loadFinance(district.origin),loadFinance()])
 assert.equal(a.length,b.length)
 entries=a
}finally{
 globalThis.fetch=original
}
const at=id=>entries.find(p=>p.id===id)
const address=id=>({id,items:entries.filter(p=>p.site===id)})

test('all register locations have a visual reference and a georeferenced model or area',async()=>{
 const map=JSON.parse(await readFile(new URL('../public-money/data/iso-lyulin.json',import.meta.url)))
 const features=new Set(Object.keys(surroundings))
 for(const [,,seed,x,z] of map.blocks){
  const look=reference(seed,x,z)
  if(look)features.add(look.id)
 }
 for(const {look} of additionalBuildings(map))features.add(look.id)
 const seen=new Set()
 for(const r of rows){
  const links=siteViews(r.point,r.place)
  if(!r.point){assert.deepEqual(links,[]);continue}
  assert.ok(features.has(r.point[2]),r.id)
  seen.add(r.point[2])
  const image=new URL(links[0][1])
  assert.equal(image.hostname,'www.google.com')
  assert.equal(image.searchParams.get('basemap'),'satellite')
  assert.equal(image.searchParams.get('center'),r.point.slice(0,2).join(','))
  assert.ok(links.every(([,url])=>new URL(url).protocol==='https:'))
 }
 assert.equal(seen.size,88)
 assert.equal(new Set(entries.map(r=>r.site)).size,87)
 assert.equal(at('c-468878'),undefined)
})

test('per-resident amounts track actual transfers and the evidence selected for review',()=>{
 assert.equal(residents,100473)
 for(const p of entries){
  if(p.paid==null){
   assert.equal(residentLabel(p),'')
   if(!['c-317967-context','b77','d-475-56','d-202-56'].includes(p.id))assert.equal(assessment(p),'')
  }else{
   assert.match(residentLabel(p),/€ на жител/)
   assert.doesNotMatch(assessment(p),/undefined|NaN|^$/)
  }
 }
 const garden=siteTransfers(address('parcel-68134.4360.425'))
 const selection=payments=>({payments,paid:figures(payments).total})
 assert.match(residentLabel(selection(garden)),/^2,78/)
 assert.match(assessment(selection(garden)),/93%.*аванс/)
 assert.match(assessment(selection(garden.slice(1))),/Надзорът/)
 assert.match(assessment(at('eu-c240837')),/0060/)
 const metro=at('metro-extension')
 assert.equal(basis(metro),1755834.36)
 assert.match(residentLabel(metro),/^17,48.*без вътрешните/)
 assert.equal(residentLabel(selection(metro.payments.filter(t=>t.metroInternal))),'')
 assert.match(residentLabel({paid:.01}),/^< 0,01/)
 assert.match(residentLabel({paid:1004.73}),/^0,01/)
})

test('56 SU compares the original hall award with estimates without treating the disputed transfer as payment',()=>{
 const item=at('c-317967-context'),ledger=at('ledger-w17340575')
 const transfer=ledger.payments.find(t=>t.id==='p-253-80392')
 assert.equal(ledger.payments.length,57)
 assert.equal(basis(ledger),1755222.67)
 assert.equal(transfer.contract,'РЛН23-ДГ55-17')
 assert.equal(item.record.dossier.local,'РЛН23-ДГ55-77')
 assert.deepEqual(item.record.dossier.conflicts,[transfer.id])
 assert.equal(item.record.bills[0].total,3009437.25)
 assert.equal(item.record.bills[0].lines.at(-1).eur,273585.2)
 assert.equal(basis(item),null)
 assert.equal(residentLabel(item),'')
 const payments=siteTransfers(address(ledger.site))
 const selected=list=>assessment({payments:list,paid:figures(list).total})
 assert.match(assessment(item),/висока, но в разумни граници/)
 assert.match(assessment(ledger),/2,4–5,7%/)
 assert.equal(selected([transfer]),assessment(item))
 assert.equal(selected(payments),assessment(item))
 assert.doesNotMatch(selected(payments.filter(t=>t.year===2026)),/зала с трибуни/)
 assert.doesNotMatch(assessment(at('stem-56')),/зала с трибуни/)
})

test('Lyulin Garden shows three dated payments once, separately from its four documents',()=>{
 const garden=address('parcel-68134.4360.425')
 const list=siteTransfers(garden)
 assert.equal(garden.items.length,5)
 const stats=figures(list)
 assert.equal(stats.count,3)
 assert.deepEqual(stats.payers,['Район „Люлин“'])
 assert.equal(stats.period,'01.12.2025 – 29.09.2026')
 assert.equal(cents(stats.total),27953484)
 assert.equal(cents(figures(list.filter(t=>t.date.startsWith('2025'))).total),25867884)
 assert.equal(cents(figures(list.filter(t=>t.date.startsWith('2026'))).total),2085600)
 assert.deepEqual(list.map(t=>[t.id,t.date,t.company,purpose(t),cents(figures([t]).total)]),[
  ['p-254-142739','2025-12-01','СОФЕКОСТРОЙ ЕАД','Аванс',25867884],
  ['p-262-101004','2026-05-07','СУПЕР К ООД','Надзор',1488000],
  ['p-263-77407','2026-09-29','АРНАУДОВ АРХИТЕКТИ ЕООД','Инвеститорски контрол',597600]
 ])
 assert.equal(figures([list[0]]).period,'01.12.2025')
 assert.equal(stats.internal,null)
})

test('Site totals count only located transfers or reviewed metro parcels, including internal transfers once',()=>{
 const sites=[...new Set(entries.map(p=>p.site))].map(address)
 const all=sites.flatMap(siteTransfers)
 const mapped=rows.filter(t=>t.month&&t.paid!=null&&(t.point||t.metroParcel))
 assert.deepEqual(all.map(t=>t.id).sort(),mapped.map(t=>t.id).sort())
 assert.equal(new Set(all.map(t=>t.id)).size,1620)
 assert.ok(all.every(t=>purpose(t)&&t.date&&sources[t.source]?.url))
 assert.equal(sites.filter(s=>siteTransfers(s).length).length,39)
 const metro=siteTransfers(address(at('metro-extension').site))
 assert.equal(metro.length,70)
 assert.equal(metro.filter(t=>t.metroInternal).length,12)
 assert.ok(figures(metro).internal>0)
 assert.equal(cents(figures(metro).total),195460183)
 assert.equal(figures(siteTransfers(address(at('c-619962').site))).total,null)
 assert.equal(figures([]).period,'')
 assert.equal(figures([{...all[0],paid:0}]).total,0)
 const project={scope:'project',payments:[all[0]]}
 assert.deepEqual(siteTransfers({id:'another-location',items:[project]}),[])
})

test('Game geography mirrors every mapped project record and separately indexes the mapped settlements',()=>{
 const projects=entries.filter(p=>p.kind!=='ledger')
 const ledgers=entries.filter(p=>p.kind==='ledger')
 const all=ledgers.flatMap(p=>p.payments)
 assert.deepEqual(projects.map(p=>p.id),rows.filter(r=>r.point&&!r.month&&r.type!=='shared').map(r=>r.id))
 assert.deepEqual(all.map(r=>r.id).sort(),rows.filter(r=>r.point&&r.month&&r.paid!=null).map(r=>r.id).sort())
 assert.equal(new Set(entries.map(p=>p.id)).size,entries.length)
 assert.equal(new Set(entries.map(p=>p.site)).size,87)
 assert.equal(projects.length,386)
 assert.equal(ledgers.length,38)
 assert.equal(all.length,1550)
 for(const p of entries){
  assert.ok(p.bg&&p.en&&p.place&&p.site&&p.year&&Number.isFinite(p.x)&&Number.isFinite(p.z),p.id)
  assert.ok(p.payments.every(t=>p.relatedIds.includes(t.id)),p.id)
  if(p.amount!=null)assert.ok(p.amountLabel.en&&p.amountLabel.bg,p.id)
  if(p.level==='check')assert.ok(p.flags.every(f=>f.proof.length&&f.left&&f.right&&f.question)&&p.flags.length,p.id)
  else assert.equal(p.level,p.paid==null?'planned':'paid',p.id)
 }
 assert.ok(Math.hypot(at('b169').x+588,at('b169').z-626)<1)
 // Keep western institutions in the directory without moving their map pins.
 const [west,north,east,south]=district.bounds
 const outside=entries.filter(p=>p.x<west||p.x>east||p.z<north||p.z>south)
 assert.deepEqual([...new Set(outside.map(p=>p.site))].sort(),['w1082690684','w871648517'])
})

test('Unknown is distinct from zero, an adopted plan, reported spending and a contract price',()=>{
 assert.equal(at('b2').amount,0)
 assert.equal(at('b2').paid,null)
 assert.equal(at('r-op25-3009').amountLabel.en,'Planned')
 assert.equal(at('b169').amount,89363.08)
 assert.equal(at('b169').amountLabel.en,'Reported')
 const deal=at('c-453574')
 assert.equal(deal.amount,101917.53)
 assert.equal(deal.paid,null)
 assert.ok(!deal.relatedIds.includes('p-254-142781'))
 assert.match(deal.search,/три евро/)
 assert.match(deal.search,/рлн25-дг55-26/)
 assert.equal(at('c-317967-context').level,'check')
 assert.equal(at('c-317967-context').paid,null)
})

test('Use reviewed payment relationships and convert the source-currency sum only once',()=>{
 const site=at('c-478421')
 assert.equal(site.scope,'site')
 assert.equal(site.amount,1126757.90)
 assert.equal(site.paid,445455.67)
 assert.equal(site.payments.length,3)
 assert.equal(site.level,'check')
 assert.equal(at('c-538268').paid,279534.84)
 assert.equal(at('eu-c240837').level,'check')
 assert.equal(at('eu-c240837').paid,136781.48)
 assert.equal(at('eu-c243996').paid,null)
 assert.equal(at('stem-33').payments.length,9)
 assert.equal(at('eu-c214956').payments.length,1)
 assert.equal(at('eu-c214956').paid,26903.33)
 const metro=at('metro-extension')
 assert.equal(metro.scope,'metro')
 assert.equal(metro.payments.length,70)
 assert.equal(metro.paid,1954601.83)
 assert.ok(metro.payments.some(t=>t.metroInternal))
})

test('The tender uses the surveyed slab, without creating a payment or a permit',()=>{
 const plan=at('c-619962')
 assert.equal(plan.record.order,plan.record.design.order)
 assert.equal(plan.record.design.parcel,'68134.4358.288')
 assert.equal(plan.record.permit,undefined)
 assert.equal(plan.level,'planned')
 assert.equal(plan.paid,null)
 assert.equal(plan.amount,2100000)
 assert.equal(plan.outline.length,8)
 assert.ok(Math.hypot(plan.x-833.29,plan.z-219.44)<.1)
 const [a,b,c]=plan.outline
 assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-16.61)<.12)
 assert.ok(Math.abs(Math.hypot(b.x-c.x,b.z-c.z)-102.18)<.35)
})

test('Walking view shows one source at a time, with actual scope, VAT, period and missing values',()=>{
 const park=at('c-538268')
 assert.equal(headline({items:entries.filter(r=>r.site===park.site)}),park)
 const row=spendingLines(park)
 assert.match(row.heading,/Обществена поръчка.*2025/)
 assert.match(row.note,/СОФЕКОСТРОЙ/)
 assert.match(row.label,/без ДДС/)
 assert.match(row.transfer,/за обекта.*2025–2026/)
 assert.equal(row.paid.replace(/\s/g,''),'279534,84€')
 assert.equal(row.amount.replace(/\s/g,''),'1185611,38€')
 assert.equal(spendingLines(at('b2')).amount.replace(/\s/g,''),'0,00€')
 assert.equal(spendingLines(at('b2')).paid,'')
 assert.match(spendingLines(at('c-619962')).transfer,/Без потвърден превод/)
 assert.match(spendingLines(at('r-op25-3009')).label,/План/)
 assert.match(spendingLines(at('metro-extension')).note,/вътрешни/)
 assert.equal(spendingLines(at('eu-c240837')).check,true)
 for(const p of entries){
  const lines=spendingLines(p)
  assert.equal(lines.paid.includes('€'),p.paid!=null)
  assert.equal(lines.amount.includes('€'),p.amount!=null)
  assert.doesNotMatch(Object.values(lines).join(' '),/undefined|NaN/)
 }
})

test('Street dossier changes on approach without oscillating between neighbouring places',()=>{
 const a={pin:{x:1,z:0}},b={pin:{x:30,z:0}},sites=[a,b,{}]
 assert.equal(nearbySite(sites,{x:6,z:0}),a)
 assert.equal(nearbySite(sites,{x:16,z:0},a),a)
 assert.equal(nearbySite(sites,{x:25,z:0},a,a),b)
 assert.equal(nearbySite([],{x:25,z:0}),undefined)
})

test('Lit buildings use mapped premises and specific works or disbursed grants',async()=>{
 const read=async n=>JSON.parse(await readFile(new URL('./'+n+'.json',import.meta.url)))
 const data=cityData(district,await read('features'),null,await read('shops'),await read('streetscape'))
 assert.equal(snapshot,data.timestamp)
 for(const refs of Object.values(footprints)){
  for(const [idx,way] of refs)assert.equal(data.blocks[idx][2],way%997)
 }
 const sites=[...new Set(entries.map(p=>p.site))].map(id=>({...address(id),pin:true}))
 linkFunding(data,sites)
 const lit=sites.filter(s=>s.funding)
 assert.equal(lit.length,15)
 assert.equal(lit.filter(s=>s.funding.blocks.length).length,13)
 const proof=id=>lit.find(s=>s.id===id).funding
 const school=lit.find(s=>s.id==='w17340575'),hall=school.hall
 assert.equal(hall.funding.primary.item.id,'c-317967-context')
 assert.equal(hall.funding.primary.paid,false)
 assert.notEqual(school.funding.primary.item.id,hall.funding.primary.item.id)
 assert.deepEqual(hall.funding.blocks,[data.school.hall.block])
 assert.equal(nearbySite(sites,hall.pin),hall)
 assert.equal(hall.items,school.items)
 const price=spendingLines(headline(hall),true)
 assert.equal(price.amount.replace(/\s/g,''),'3009437,25€')
 assert.match(price.label,/Първоначална цена/)
 assert.equal(price.paid,'')
 assert.deepEqual(proof('w26667686').blocks,[871])
 assert.equal(proof('w26667686').primary.label,'Договор')
 assert.equal(proof('w16781455').primary.label,'Платено по договор')
 assert.equal(proof('w16781147').primary.label,'Преводи за обекта')
 assert.equal(proof('w17262498').primary.paid,false)
 assert.ok(proof('w17262498').area.length>3)
 for(const id of ['c-317967-context','c-453574','c-571290','eu-c194527','metro-extension']){
  assert.equal(buildingEvidence(at(id)),null,id)
 }
 assert.equal(buildingEvidence(at('stem-79')).label,'Финансиране')
 const newBuilding={bg:'Строителство на нова сграда',kind:'award',contract:'example',paid:null}
 assert.equal(buildingEvidence(newBuilding).label,'Договор')
 assert.equal(buildingEvidence({...newBuilding,kind:'notice'}),null)
 assert.equal(buildingEvidence({...newBuilding,contract:null}),null)
})

test('paid radar covers every mapped settlement once, with walkable landings in the western extension',async()=>{
 const read=async n=>JSON.parse(await readFile(new URL('./'+n+'.json',import.meta.url)))
 const data=cityData(district,await read('features'),null,await read('shops'),await read('streetscape'))
 westernSites(data,await read('west-sites'))
 const game=new Game(world(data),()=>{},()=>{})
 const sites=locateSites(game,entries)
 const archive=await read('../public-money/data/history')
 const paid=paymentMap(sites,archive)
 assert.equal(paid.points.length,38)
 assert.equal(paid.count,1551)
 const expected=rows.filter(r=>r.paid>0&&r.point&&r.type!=='shared').map(r=>r.id)
 expected.push('hist-244-133368')
 assert.deepEqual(paid.points.flatMap(s=>s.rows.map(r=>r.id)).sort(),expected.sort())
 assert.equal(paid.first,'2024-12-17')
 assert.equal(paid.last,'2026-09-29')
 for(const {site,record,rows} of paid.points){
  assert.ok(site.pin&&site.visit&&game.city.inside(site.visit))
  assert.ok(!game.city.blocks(site.visit.x,site.visit.z,.43))
  assert.equal(record.kind,'ledger')
  assert.ok(rows.every(r=>r.paid>0&&r.source&&r.date))
 }
 const sample=paid.points[0],row=sample.rows.at(-1)
 const fake={...sample.site,items:[{kind:'ledger',payments:[row,row,
  {...row,id:'negative',paid:-3},{...row,id:'zero',paid:0},{...row,id:'noLink',source:null},
  {...row,id:'noLocation',point:null},{...row,id:'wrongLocation',point:[0,0,'other']}]}]}
 assert.equal(paymentMap([fake]).count,1)
 assert.equal(paymentMap(sites).count,1550)
})
