import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare,prepareOverview,stats,selectCases,chronology} from '../judicial-radar/model.js'
const courts=JSON.parse(readFileSync(new URL('../judicial-radar/courts.json',import.meta.url)))
const court=courts[0].id
const data={
  cases:[{id:'one',court,ref:'1/2001',opened:'2001-02-01',heard:'2001-02-03',updated:'2001-02-05',sources:['s']}],
  judges:[{id:'j',court,name:'Тест'},{id:'k',court,name:'Пример'}],
  panels:[{id:'team',members:[{judge:'j',roles:['chair','reporter']},{judge:'k',roles:['member']}]}],
  decisions:[{id:'first',case:'one',date:'2001-02-05',panel:'team',number:'9',kind:'Определение',measure:'unknown',sources:['s']}],
  corrections:[],sources:[],events:[]
}
const event=(type,day)=>({case:'one',type,date:'2001-02-'+day,verified:'2001-02-'+day})
const publicSource=readFileSync(new URL('../judicial-radar/overview.json',import.meta.url),'utf8')
const publicData=JSON.parse(publicSource)
test('public edition contains only year-level summaries and independent professional directories',()=>{
  assert.doesNotMatch(publicSource,/CaseDetail|guid=|№|@|BGN|EUR|€|\d+\/\d{4}|(?:ЕГН|ЛНЧ|ж\.к\.|ул\.|бул\.)\s/i)
  for(const record of publicData.summaries){
    assert.deepEqual(Object.keys(record).sort(),'id year court title previous measure context reason risk evidence registry'.split(' ').sort())
    assert.match(record.registry,/^https:\/\/[a-z-]+\.justice\.bg\/bg\/\d+$/)
  }
  for(const roster of publicData.rosters){
    assert.deepEqual(Object.keys(roster).sort(),['court','division','names','url'])
    assert.match(roster.url,/^https:\/\/[a-z-]+\.justice\.bg\/bg\/\d+$/)
    for(const name of roster.names) assert.match(name,/^[А-Яа-я -]+$/u)
  }
  for(const prop of ['charges','review','preview','leads','cases','panels','events']){
    assert.throws(()=>prepareOverview({...publicData,[prop]:[]},courts))
  }
})
test('directory matches cannot imply a ruling in the public view',()=>{
  const {cases,profiles}=prepareOverview(publicData,courts)
  assert.equal(profiles.length,40)
  assert.equal(new Set(profiles.map(t=>t.id)).size,profiles.length)
  assert.deepEqual(cases.map(c=>c.current.measure),['unknown','bail','house'])
  assert.equal(stats(cases).released,0)
  for(const judge of profiles){
    assert.equal(selectCases(cases,{q:judge.name}).length,0)
    assert.ok(!judge.cases&&!judge.timeline)
  }
  assert.equal(chronology(cases[0])[0].date,'2026')
})
test('public project is listed with an accessible large sharing card',()=>{
  const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
  assert.match(read('../index.html'),/href="judicial-radar\/"/)
  const page=read('../judicial-radar/index.html')
  assert.match(page,/data-edition="overview"/)
  assert.ok(page.includes('https://www.theprivilegedcompany.com/dev/judicial-radar/cover.jpg'))
  assert.equal(read('../../robots.txt').split('Allow: /dev/judicial-radar/').length,3)
  assert.ok(read('../../sitemap.xml').includes('/dev/judicial-radar/'))
})
test('directory has court and city coverage, without counting seats as cases',()=>{
  assert.equal(courts.length,33)
  assert.equal(new Set(courts.map(s=>s.city)).size,27)
  for(const s of courts){
    assert.ok(s.point[0]>0&&s.point[0]<640&&s.point[1]>0&&s.point[1]<390)
    assert.match(s.url,/^https:\/\/[a-z-]+\.justice\.bg\/$/)
  }
})
test('panel size, dual roles, missing measure and unknown outcome do not inflate totals',()=>{
  const {cases,profiles}=prepare(data,courts)
  assert.equal(profiles.length,2)
  assert.equal(profiles.find(j=>j.id==='j').timeline.length,1)
  assert.equal(stats(cases).all,1)
  for(const key of ['bail','released','subsequent','conviction','dismissal'])assert.equal(stats(cases)[key],0)
  assert.equal(stats(cases).unknownResult,1)
  assert.equal(selectCases(cases,{q:'тесТ 2001'}).length,1)
  assert.equal(selectCases(cases,{q:'несъществуващ'}).length,0)
})
test('additional allegation stays separate from guilt, overturned final result is withdrawn',()=>{
  const events=[event('allegation','07'),event('charge','09')]
  const report=()=>stats(prepare({...data,events},courts).cases)
  assert.equal(report().subsequent,1)
  assert.equal(report().conviction,0)
  events.push(event('conviction','11'),event('annulment','12'))
  assert.equal(report().conviction,0)
  assert.equal(report().reversal,1)
  assert.equal(report().unknownResult,1)
  events.push(event('acquittal','13'))
  assert.equal(report().acquittal,1)
  assert.equal(report().unknownResult,0)
  assert.equal(report().reversal,1)
})
test('one case, two decisions, ordered hearings, no inference of physical release',()=>{
  const decisions=[...data.decisions,{...data.decisions[0],number:'10',measure:'house',date:'2001-02-06'}]
  const {cases}=prepare({...data,decisions,events:[event('dismissal','21'),event('hearing','10')]},courts)
  assert.equal(stats(cases).sample,1)
  assert.equal(stats(cases).all,2)
  assert.equal(stats(cases).released,0)
  assert.equal(stats(cases).dismissal,1)
  assert.deepEqual(chronology(cases[0]).map(e=>e.date.slice(-2)),['01','03','05','06','10','21'])
  assert.deepEqual(selectCases(cases,{metric:'house'}),cases)
})
