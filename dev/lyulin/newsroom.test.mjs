import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadFinance} from './finance.js'
import {rows,ids,sources,docs} from '../public-money/model.js'
import {projectEvidence} from '../public-money/projects.js'
import {execution,projectTerms} from '../public-money/execution.js'
import {draft} from '../public-money/audit.js'
import {evidence,traceGroups,recipients} from '../public-money/trace.js'
import {statement,findRows,firm,euros,comparable,rankAt,isPayment,notebook,watched,changes,siteOf} from './notebook.js'
import {rideHeight,handling} from './ride-dynamics.js'
import {clockText,district} from './neighborhood.js'
import {Encounter} from './encounter.js'
import {earlierPayment} from './notebook.js'
import {Damage} from './damage.js'
import {fragments} from './wreckage.js'
import {terrace,pace} from './rooftop.js'
import {parkingPose,planStop} from './kerbside.js'
import {recoil} from './people.js'
import {neighbour,localLead,dossier} from './street-leads.js'
const original=globalThis.fetch
let sites
try{
 globalThis.fetch=async url=>({ok:true,text:()=>readFileSync(url,'utf8')})
 sites=await loadFinance()
}finally{globalThis.fetch=original}
const recent=findRows(rows,{year:2026,sector:'district',kind:'paid'})
const storage=()=>{let value;return {setItem(_,data){value=data},getItem(){return value}}}
test('a recipient address is distinct from a worksite and a proposed lead never allocates a payment',()=>{
 const {all,groups,missing,total,unplaced}=traceGroups([...rows,...rows])
 assert.deepEqual([all.length,total,missing.length,unplaced],[97,2174936.55,67,1791880.45])
 assert.equal(recipients(missing).length,32)
 assert.equal(new Set(groups.flatMap(g=>g.items)).size,all.length)
 for(const [key,n,amount] of [['site',3,240891.59],['recipient',27,142164.51],['area',3,30672.11]]){
  const g=groups.find(g=>g.key===key)
  assert.deepEqual([g.items.length,g.total],[n,amount])
 }
 const links=[]
 for(const r of all){
  const {key,question,lead}=evidence(r)
  assert.equal(!!r.point,key==='site'||key==='recipient')
  assert.ok(draft(r).body.includes(question))
  if(lead){
   assert.ok(ids[lead]&&!r.point)
   assert.ok(!projectEvidence(ids[lead]).direct?.includes(r))
   links.push(lead)
  }
 }
 assert.equal(links.length,4)
 assert.equal(evidence({...all[0],month:'10'}),undefined)
 assert.equal(evidence({...all[0],year:2025}),undefined)
})
test('payers, unplaced transfers and overlapping map records reconcile in euro cents for Q1–Q3',()=>{
 const until=rows.filter(r=>!r.month||r.date<'2026-10-01')
 const all=findRows(until,{year:2026,kind:'paid'})
 const district=all.filter(r=>r.type==='district')
 assert.equal(statement(all).count,677)
 assert.equal(statement(all).total,1067043618)
 assert.deepEqual(statement(district.concat(district)),{count:97,total:217493655,unplaced:179188045,missing:67})
 assert.equal(statement(findRows(district,{unplaced:true})).total,179188045)
 assert.equal(statement(findRows(district,{month:'12'})).count,0)
 const seen=new Set(sites.map(s=>s.site))
 for(const item of all.filter(siteOf))assert.ok(seen.has(siteOf(item)))
 assert.equal(statement(findRows(rows,{kind:'incoming'})).count,0)
 assert.equal(statement(findRows(rows,{kind:'deal'})).total,0)
})
test('documents with a verified link, terms, source and the correct mail recipient can be opened',()=>{
 const active=rows.filter(r=>projectEvidence(r).direct?.length)
 assert.ok(active.length>=15)
 for(const r of rows){
  const {direct}=projectEvidence(r)
  if(direct)assert.ok(direct.every(x=>x.month&&x.paid!=null))
  assert.ok(docs(r).length>0&&sources[r.source])
  assert.match(draft(r).to.email,/@/)
  if(r.dossier?.term)assert.match(projectTerms(execution(r)),/work-term/)
 }
 assert.ok(findRows(rows,{kind:'issue'}).length)
 assert.ok(findRows(rows,{kind:'change'}).length)
 assert.ok(findRows(rows,{kind:'deal'}).some(r=>comparable(r,rows).length))
})
test('search by invoice and payee respects the selected payer and period',()=>{
 const r=recent.find(r=>r.company&&r.invoice)
 assert.ok(r)
 assert.ok(euros(r)>0)
 assert.ok(findRows(recent,{query:r.invoice+' '+r.company.toLowerCase()}).includes(r))
 const docs=findRows(rows,{party:firm(r),kind:'paid'})
 assert.ok(docs.every(a=>isPayment(a)&&firm(a)===firm(r)))
 assert.ok(docs.includes(ids[r.id]))
 assert.ok(findRows(recent,{query:'нямасъвпадение'}).length===0)
})
test('watch snapshots flag additions, changed amounts, terms and removals, never silently acknowledge',()=>{
 const cache=storage(),book=notebook(cache),r=recent.find(r=>r.company)
 book.follow('firm',firm(r),r.company,[r])
 book.follow('row',r.id,'test',[r])
 book.remember(r.id)
 const other=notebook(cache)
 const w=other.info.watches[0],items=[r,{...r,id:'new'}]
 assert.deepEqual(changes(w,watched(w,items)),{added:['new'],modified:[],removed:[]})
 assert.deepEqual(changes(w,[{...r,paid:r.paid+1}]).modified,[r.id])
 assert.deepEqual(changes(w,[{...r,dossier:{term:'Две години'}}]).modified,[r.id])
 assert.deepEqual(changes(w,[]).removed,[r.id])
 other.follow('firm',firm(r),r.company,[r])
 assert.equal(notebook(cache).info.watches.length,1)
 assert.equal(other.info.clips[0],r.id)
 assert.equal(other.info.xp,15)
})
test('replaying the same investigation never pays a second time and storage errors are visible',()=>{
 const b=notebook(storage())
 for(let i=0;i<8;i++){assert.ok(b.award('mission'+i,'Проверка',90,35));assert.ok(!b.award('mission'+i,'Проверка',90,35))}
 assert.equal(b.info.cash,320)
 assert.ok(!b.credit('Недостиг',-330))
 assert.equal(rankAt(b.info.xp),7)
 assert.ok(!notebook(null).save())
 assert.equal(clockText(23.75),'23:45')
})
test('four independent damped contacts follow a curb and return to level',()=>{
 const c={type:'car',x:0,z:0,yaw:0,id:1}
 const city={street:(x,z)=>({w:7,d:z>1&&x<0?3.9:0,a:0,b:0,len:10})}
 for(let i=0;i<60;i++)rideHeight(c,city,1/60)
 assert.ok(c.springs[0].height>.07)
 assert.ok(c.springs[1].height<.02)
 assert.ok(c.bumpRoll<-.01)
 c.z=-5
 for(let i=0;i<60;i++)rideHeight(c,city,1/60)
 assert.ok(Math.abs(c.bumpRoll)<.01)
 assert.ok(handling(c).slip>handling({id:2}).slip)
})
test('a street conversation needs a reachable person, closes out of range and never spawns in a car',()=>{
 const book=notebook(storage()),person={x:0,z:0,speed:0,yaw:0}
 let wall=true
 const city={data:{},blocks:()=>wall,obstacle:()=>null,street:()=>({d:9,w:7})}
 const game={time:0,tram:{x:50,z:30},traffic:[],nearCars:()=>[],person,life:{home:person},
  encounter:{health:100,actors:[]},stories:{},dogs:[],city}
 const d=district(game,{say(){},book:()=>book,look:()=>0})
 assert.match(d.meet(0),/тротоар/)
 assert.equal(d.speaker,undefined)
 wall=false
 assert.equal(d.meet(0),undefined)
 const s=d.speaker
 assert.equal(s.i,0)
 assert.ok(s.z>3.6&&!s.ready)
 for(let i=0;i<110;i++)d.step(1/30,{})
 assert.ok(s.ready&&s.z<2.8&&s.z>1.5)
 assert.equal(d.event,0)
 wall=true
 d.step(.1,{})
 assert.equal(d.event,null)
 assert.equal(d.speaker,null)
 wall=false
 d.meet(2)
 person.z=-20
 d.step(.05,{})
 assert.equal(d.speaker,null)
 assert.equal(d.event,null)
 game.ride={type:'car'}
 assert.match(d.meet(0),/пеша/)
})
test('courier, tram and street action rewards require gameplay',()=>{
 const book=notebook(storage()),person={x:0,z:0,speed:0},tram={s:5,speed:0}
 const game={time:0,tram,player:person,person,life:{home:person},encounter:{health:100,actors:[]},stories:{},dogs:[],
  city:{stops:[{s:5},{s:25}],data:{}},sites:[{pin:{x:120,z:0},visit:{x:119,z:0},place:'Обект'}]}
 const d=district(game,{say(){},book:()=>book})
 d.delivery();game.nav=null;d.step(.02,{})
 assert.equal(book.info.cash,40)
 d.delivery();person.x=118;game.nav=null;d.step(.02,{})
 assert.equal(book.info.cash,52)
 game.ride=tram
 d.step(.02,{});d.step(.02,{});tram.s=25;d.step(.02,{});d.step(.02,{})
 assert.equal(book.info.cash,57)
 game.ride=null
 // At landing the previous frame is only a few cm above the ground.
 for(const y of [1.5,2.9,1.4,.07,0]){
  game.jumped=y;game.airborne=!!y;d.step(.02,{})
 }
 assert.equal(d.roll,.62)
 for(let i=0;i<60;i++)d.step(.02,{})
 for(const y of [1.93,.03,0]){
  game.jumped=y;game.airborne=!!y;d.step(.02,{})
 }
 assert.equal(d.roll,0)
})
test('a witness must see an assault, and a timed block requires energy and facing the attacker',()=>{
 const person={x:0,z:0,yaw:0},game={person,player:person,district:{energy:60,block:2},time:0,city:{blocks:()=>false,obstacle:()=>null},clearPath:()=>true,notify(){},sound(){}}
 const c=new Encounter(game)
 const target={x:0,z:.6,model:{visible:true},fight:{swing:{age:1,contact:.3}}}
 const witness={x:1,z:.6,noise:5,model:{visible:true}}
 c.actors=[target,witness];c.report(target,false)
 assert.ok(c.wanted&&witness.filming>0)
 c.receive(target)
 assert.equal(c.health,100);assert.equal(game.district.energy,52)
 c.reset();game.city.blocks=()=>true;c.report(target,false)
 assert.equal(c.wanted,false)
})
test('published quarters bound the comparison and clicking the month keeps the same payer',async()=>{
 const {activity,latestPeriod}=await import('./notebook.js')
 const limited=rows.filter(r=>!r.month||r.date<'2026-10-01')
 assert.deepEqual(latestPeriod(limited),{year:2026,month:9,end:'2026-09-30'})
 const filter={year:2026,sector:'district',kind:'paid'}
 const a=activity(limited,filter)
 assert.equal(a.series.length,9)
 assert.equal(a.series.reduce((s,m)=>s+m.total,0),217493655)
 assert.equal(a.prior,statement(findRows(limited,{...filter,year:2025}).filter(r=>r.month<='09')).total)
 assert.equal(activity(limited,{...filter,month:'09'}).total,a.series[8].total)
 assert.equal(activity(rows,{...filter,kind:'deal'}),null)
})

test('a payer watch spans every year, including unmapped transfers, and keeps the previous amount',()=>{
 const cache=storage(),book=notebook(cache)
 book.follow('payer','district','Район „Люлин“',rows)
 const w=notebook(cache).info.watches[0], matches=watched(w,rows)
 assert.ok(matches.length>97&&matches.every(r=>isPayment(r)&&r.type==='district'))
 assert.equal(matches.filter(r=>!siteOf(r)&&r.year===2026).length,67)
 const item=matches.find(r=>r.company&&r.date),next={...item,id:'next',year:2027}
 const fresh=matches.map(r=>r===item?{...r,paid:r.paid+15}:r).concat(next,{...next,id:'school',type:'school'})
 assert.deepEqual(changes(w,watched(w,fresh)),{added:['next'],modified:[item.id],removed:[]})
 assert.deepEqual(earlierPayment(w,item.id),{company:item.company,date:item.date,paid:euros(item)})
})
test('overturned street bins spill a bounded debris set, stop blocking and reset on restart',()=>{
 const sim=new Damage(),segment={a:1,b:0,c:1,d:1,surface:'bin',tint:0x366625}
 const hit={segment,x:1,z:.5,nx:1,nz:0}
 assert.equal(sim.contact(0,hit,1.3,1.35),0)
 assert.ok(sim.contact(1,hit,9,1.35)>0)
 assert.ok(segment.broken)
 assert.equal(sim.contact(1,hit,9,1.35),0)
 const bits=fragments(sim.events[0],true)
 assert.equal(bits.filter(p=>p.solid).length,8)
 assert.ok(bits.length<=13)
 assert.equal(bits[0].color,segment.tint)
 assert.ok(bits.every(p=>Number.isFinite(p.bounce)&&p.contact>0))
 sim.reset()
 assert.equal(segment.broken,false)
})
test('restoring a car with a fresh suspension resets the road sample clock',()=>{
 const v={type:'car',x:0,z:0,yaw:0,sample:.026}
 rideHeight(v,{street:()=>({d:4,w:7})},1/60)
 assert.ok(Number.isFinite(v.lift)&&v.springs.every(s=>Number.isFinite(s.height)))
})


test('the home terrace stays within the roof footprint and the hidden pass can only be collected once',()=>{
 const shape={top:24,points:[{x:0,y:0},{x:0,y:10},{x:20,y:10},{x:20,y:0}]}
 const deck=terrace(shape,{x:10,z:16})
 assert.equal(terrace({...shape,rise:3},{x:10,z:16}),undefined)
 const key={go:1,steer:0,run:true}
 deck.prize={x:deck.x,z:deck.z+1}
 let hits=0
 for(let i=0;i<200;i++){
  if(pace(deck,key,1/60,deck.heading))hits++
  assert.ok(deck.z<10&&deck.z>0&&deck.x<20&&deck.x>0)
 }
 assert.equal(hits,1)
 assert.ok(deck.speed<1e-8)
})
test('interviews require a free local witness and give a mapped lead, with no made-up testimony in the evidence',()=>{
 const r=recent.find(siteOf),site=siteOf(r)
 const person={x:0,z:0},a={model:{visible:true},x:0,z:1,noise:3}
 const encounter={actors:[a],free:true,sees:()=>true}
 const game={person,stories:{},encounter,time:5,sites:[{id:site,pin:{x:12,z:0},visit:{}}]}
 assert.equal(neighbour(game),a)
 assert.equal(localLead(game,[r]).id,r.id)
 assert.ok(a.chatUntil>game.time)
 encounter.sees=()=>false
 assert.equal(localLead(game,[r]),undefined)
 const info={clips:[r.id],notes:{[r.id]:'Провери срока'},album:[{site:'elsewhere',src:'data:image/jpeg;base64,QQ=='}]}
 assert.ok(!dossier(info,r).ready)
 info.album[0].site=site
 assert.ok(dossier(info,r).ready)
 info.album[0].src='data:text/html,test'
 assert.ok(!dossier(info,r).ready)
})
test('curb parking bends away from the lane, brakes straight and leaves the transit envelope clear',()=>{
 const edge={from:{x:0,z:0},yaw:0,w:8,len:24}
 const v={x:0,z:1,edge,yaw:0,offset:1,speed:5}
 const game={city:{data:{},blocks:()=>false,street:()=>({d:5.12,w:8}),track:{closest:()=>({d:12})}},
  loose:new Set(),space:()=>true,nearCars:()=>[],player:{x:0,z:40},clearPath:()=>true}
 const path=planStop(game,v,1.55)
 assert.ok(path)
 const end=parkingPose(edge,10,path)
 assert.equal(end.yaw,0)
 assert.ok(Math.abs(end.x+5.12)<1e-5)
 assert.ok(parkingPose(edge,6,path).yaw<0)
 game.city.transitLane=()=>true
 assert.equal(planStop(game,v,1.55),undefined)
})
test('limb recoil has a second contact impulse and settles independently of the display rate',()=>{
 assert.equal(recoil(0,.41,1,13),0)
 assert.notEqual(recoil(.5,.41,.8,13),recoil(.5,.67,.8,13))
 assert.equal(recoil(3,.41,1,13),0)
})

test('parking scripts cannot be triggered from the phone or by leaving a car, speakers walk away',()=>{
 const person={x:0,z:0,speed:0,yaw:0}
 const city={data:{},blocks:()=>false,obstacle:()=>null,street:()=>({d:7,w:6})}
 const game={time:0,tram:{x:50,z:30},traffic:[],nearCars:()=>[],person,life:{home:person},
  encounter:{health:100,actors:[]},stories:{},dogs:[],city}
 const book=notebook(storage()),d=district(game,{say(){},book:()=>book,look:()=>0})
 for(const i of [1,5,9]){assert.equal(d.events[i],null);assert.ok(d.meet(i));assert.ok(!d.speaker)}
 d.meet(0)
 for(let i=0;i<120;i++)d.step(1/30,{})
 const s=d.speaker
 assert.ok(s.ready)
 d.event=null
 for(let i=0;i<300;i++)d.step(1/30,{})
 assert.ok(s.leaving&&!s.ready&&d.speaker===s&&s.z>s.origin.z+2)
})
