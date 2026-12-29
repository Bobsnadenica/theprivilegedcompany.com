import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {loadFinance} from './finance.js'
import {nearbySite,spendingLines,headline} from './walk-money.js'
import {rows} from '../public-money/model.js'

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
 assert.equal(all.length,1538)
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
