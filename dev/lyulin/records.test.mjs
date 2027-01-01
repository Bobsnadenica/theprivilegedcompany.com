import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {answers,catalogue,findRows} from './records.js'
import {assessment,residentLabel} from './resident.js'
import {assignment,fieldRadius,tours,progress,scan,onGround,atLocation} from './fieldwork.js'
import {difference,findings} from './dispatch.js'
import {loadFinance} from './finance.js'
import {locateSites} from './sites.js'
import {Game} from './game.js'
import {dist,world,start as vanStart,walk} from './world.js'
import {roadNetwork,driveTo,itinerary} from './directions.js'
import {barriers} from './barriers.js'
import {Scene} from '../wreckshift/vendor/three.module.min.js'
import {plans} from './planning.js'
import {cityData} from './streetscape.js'
import {linkFunding} from './funding.js'
import {withPark} from './west-park.js'
import {transitData,placeTransit} from './transit.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const raw=withPark(cityData(...['district','features','relief','shops','streetscape'].map(read)),read('west-park'))
const city=world(transitData(raw,read('../public-money/data/mobility')))
placeTransit(city)
city.plans=plans(city,read('permits'))
const data=read('records')
const g=new Game(city)
const original=globalThis.fetch
try{
 globalThis.fetch=async url=>({ok:true,text:()=>readFileSync(url,'utf8')})
 g.sites=locateSites(g,await loadFinance())
}finally{globalThis.fetch=original}
linkFunding(city.data,g.sites)
const index=catalogue(data,g)
const byId=id=>index.find(r=>r.id===id)
const byKey=k=>index.find(r=>r.key===k)

test('price checks compare the original hall award and like-for-like reported playground contracts',()=>{
 const hall=byId(109553)
 assert.ok(hall.site.sportsHall)
 assert.equal(hall.site.visit.id,'hall-56')
 assert.equal(hall.agreed,3009437.25)
 assert.equal(hall.paid,null)
 assert.match(assessment(hall),/2,4–5,7%/)
 const lots=index.filter(d=>d.playgrounds)
 assert.equal(lots.length,8)
 assert.equal(lots.filter(d=>d.paid===29808.32).length,6)
 assert.equal(lots.filter(d=>d.paid===28121.05).length,2)
 assert.ok(lots.every(d=>d.report&&d.state==='Изпълнен'&&d.playgrounds.length===8))
 assert.match(assessment(byId(109563)),/горния край.*6,0%/)
 assert.match(assessment(byId(103614)),/по-евтините/)
 assert.equal(byId(46100).playgrounds,undefined)
})

test('archive uses the reported payment, including zero, never the agreed amount or the site ledger',()=>{
 for(const r of index.filter(d=>d.kind==='deal'&&d.report)){
  assert.match(residentLabel(r),/€ на жител/)
  assert.doesNotMatch(assessment(r),/NaN|undefined|^$/)
 }
 assert.equal(residentLabel(byId(222662)),'')
 assert.match(residentLabel(byId(96387)),/^0,00/)
 assert.match(assessment(byId(96387)),/нула/)
 assert.match(residentLabel(byId(104261)),/^0,69/)
 assert.match(assessment(byId(104261)),/13,55/)
})

test('distinct dated documents and signed contracts, no proximity or private person joins',()=>{
 assert.equal(new Set(index.map(r=>r.key)).size,600)
 assert.equal(data.tenders,84)
 assert.equal(data.deals.length,63)
 assert.equal(data.deals.filter(r=>r.record).length,19)
 assert.equal(data.deals.flatMap(r=>r.annexes).length,21)
 assert.equal(findRows(index,{kind:'deal',report:true}).length,25)
 assert.equal(findRows(index,{kind:'permits',year:'2026'}).length,63)
 assert.equal(findRows(index,{kind:'permits'}).length,404)
 assert.equal(findRows(index,{kind:'act16'}).length,133)
 assert.equal(index.filter(r=>r.plan).length,35)
 for(const d of data.documents){
  assert.match(d.slug,/^\d+-\d{8}(-\d+)?$/)
  assert.ok(['permits','act16'].includes(d.kind))
  assert.ok(!d.address&&!d.employer&&!d.company&&!d.paid&&!d.name)
  if(d.contract)assert.ok(byId(d.contract))
 }
 for(const r of data.deals){
  assert.ok(Number.isInteger(r.notice)&&Number.isInteger(r.tender))
  assert.ok(r.date<=data.checked)
  assert.equal(!!r.report,r.paid!=null)
  if(r.report)assert.ok(r.closed>=r.date&&r.closed<=data.checked)
  if(r.record&&r.agreed!=null&&byId(r.id).item&&!r.amended){
   const item=byId(r.id).item
   if(item.record.agreed!=null)assert.equal(r.agreed,item.amount)
  }
  if(byId(r.id).site)assert.ok(onGround(byId(r.id).site),r.id)
 }
})

test('filters and cross references keep amounts, amended deadlines and conflicting parcels separate',()=>{
 assert.equal(findRows(index,{kind:'deal',q:'40 СУ'}).at(0).id,104261)
 assert.equal(byId(104261).paid,69604.26)
 assert.equal(byId(104261).agreed,69617.81)
 assert.equal(byId(96387).paid,0)
 assert.equal(byId(264421).paid,null)
 assert.equal(byId(222662).until,'2027-05-03')
 assert.equal(byId(222662).previous,'2026-11-03')
 assert.equal(byId(222662).paid,null,'park transfers are not assigned to a contractor')
 assert.equal(byId(202323).amended,1126757.90)
 assert.equal(byId(68389).agreed,undefined)
 assert.equal(byKey('permits-43-17082023').contract,109563)
 assert.equal(byKey('act16-1299-10112023').contract,undefined)
 assert.equal(byKey('act16-1303-10112023').contract,109559)
 assert.equal(byKey('act16-1233-06112026').site,byId(189160).site)
 assert.equal(byKey('permits-113-31072026').plan.parcel,'68134.4360.425')
 assert.ok(!byId(252906).site)
})

test('all eight reporting assignments have a road approach from the van and a separate walk',()=>{
 const network=roadNetwork(city)
 for(const t of tours){
  const {goal}=assignment(t,byId(t.id).site,city)
  const route=driveTo(network,goal)
  const guide=route(vanStart)
  assert.ok(guide?.metres>0&&guide.gap<110,t.name)
  for(const leg of guide.legs){
   // Heading down the correct lane must not trigger a detour.
   const car={...walk(leg.from,leg.yaw,leg.length/2,leg.road.one?0:leg.road.w*.2),yaw:leg.yaw,speed:14}
   const step=route(car)
   assert.ok(step&&Math.abs(step.metres+leg.at+leg.length/2-guide.metres)<14,t.name)
   assert.notEqual(step.cue.type,'return',t.name)
  }
  assert.equal(route({...guide.stop,speed:0}).cue.type,'walk')
  assert.equal(guide.points.at(-1),goal)
 }
})

test('the 40 and 56 school approaches lead through exterior gates to clear reporting points',()=>{
 const district=world(city.data)
 barriers(new Scene(),district,false)
 const network=roadNetwork(district)
 for(const id of [104261,109553]){
  const task=tours.find(t=>t.id===id)
  const {goal}=assignment(task,byId(id).site,district)
  const {gate}=driveTo(network,goal)(vanStart)
  assert.ok(gate)
  const player={...walk(gate,gate.yaw,-3),type:'foot',yaw:gate.yaw,speed:0}
  const path=itinerary({city:district,player,target:goal})
  assert.equal(path.view().gate,gate)
  Object.assign(player,walk(gate,gate.yaw,3))
  assert.equal(path.view().gate,undefined)
  const heading=Math.atan2(goal.x-gate.x,goal.z-gate.z)
  for(let i=-3;i<dist(gate,goal);i+=.3){
   const q=walk(gate,i<0?gate.yaw:heading,i)
   assert.ok(!district.blocks(q.x,q.z,.34)&&!district.obstacle(q.x,q.z,.34),task.name)
  }
 }
})

test('eight field assignments are reachable on foot and scored from the displayed figures',()=>{
 assert.equal(new Set(tours.map(t=>t.id)).size,8)
 for(const t of tours){
  const r=byId(t.id),site=r.site
  assert.equal(atLocation(site),t)
  assert.equal(g.sites.filter(s=>atLocation(s)===t).length,1)
  const options=answers(t,index)
  assert.equal(new Set(options.map(a=>a.label)).size,3)
  assert.equal(options.filter(a=>a.correct).length,1)
  const {start,goal}=assignment(t,site,city)
  g.visit(start)
  g.nav=goal
  assert.ok(dist(g.person,g.nav)>fieldRadius)
  const yaw=g.person.yaw
  for(let n=0;n<340&&dist(g.person,g.nav)>2;n++)g.step(1/60,{go:1,steer:0,run:true},yaw)
  assert.ok(dist(g.person,g.nav)<=fieldRadius,t.name)
  assert.equal(scan(g,.5),false)
  for(let n=0;n<35;n++)g.step(1/60,{go:0,steer:0},yaw)
  for(const reason of [{ride:g.van},{passage:{}},{encounter:{wanted:true}},{jumped:.8}]){
   assert.equal(scan({...g,...reason},2),false)
   assert.equal(g.nav.progress,0)
  }
  assert.equal(scan(g,.9),false)
  assert.equal(scan(g,.31),true)
  assert.equal(scan(g,1),false)
 }
 assert.deepEqual([...progress('6533,123,6533,nan')],[6533])
 assert.equal(progress(null).size,0)
})
test('evidence uses matched net figures, dates, amendments and the exact closing report',()=>{
 assert.equal(difference(69617.81,69604.26),13.55)
 assert.equal(difference(915356.97,785529.42),129827.55)
 assert.match(findings(byId(104261)).result,/13,55.*по-малко/)
 assert.match(findings(byId(104261)).evidence,/F-424816 · IV\.6/)
 assert.match(findings(byId(96387)).paid,/^0,00/)
 assert.equal(findings(byId(222662)).paid,'Няма данни')
 assert.match(findings(byId(222662)).result,/03\.11\.2026.*03\.05\.2027/)
 assert.match(findings(byId(189160)).result,/129.827,55/)
 assert.match(findings(byId(49863)).status,/27\.10\.2022/)
 for(const task of tours){
  const r=byId(task.id)
  assert.ok(task.lead&&r.agreed!=null)
  assert.ok(r.report||r.paid==null,'unmatched transfers do not enter field reports')
  assert.match(findings(r).evidence,new RegExp('C'+r.id+'\\b'))
 }
})
