import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chart,illustration} from '../intelligence/illustrations.js'
const read=name=>readFileSync(new URL('../intelligence/'+name,import.meta.url),'utf8')
const {eras,problems,categories,milestones,cutoff}=JSON.parse(read('milestones.json'))
const html=read('index.html')
const lookup=id=>milestones.find(m=>m.id===id)

test('Each milestone has a stable, distinct anchor, evidence, illustration and source',()=>{
 const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]))
 assert.equal(eras.length,7)
 assert.equal(categories.length,11)
 for(const m of milestones){
  assert.match(m.id,/^[a-z][a-z0-9-]+$/)
  assert.ok(!ids.has(m.id),m.id)
  ids.add(m.id)
  for(const key of ['date','title','summary','result','significance','evidence','illustration']){
   assert.ok(m[key].trim(),m.id+' missing '+key)
   assert.doesNotMatch(m[key],/[<>]/)
  }
  assert.equal(typeof m.featured,'boolean')
  assert.ok(m.people.length&&m.people.every(p=>p.trim()))
  assert.ok(m.categories.length&&m.categories.every(c=>categories.includes(c)))
  assert.ok(m.sources.length)
  for(const {label,url} of m.sources){
   const link=new URL(url)
   assert.equal(link.protocol,'https:')
   assert.ok(label&&!link.searchParams.has('utm_source'))
  }
  if(m.era===7)assert.ok(m.question?.endsWith('?'))
  assert.match(illustration(m),/<svg /)
 }
 assert.equal(lookup('ai-winters').evidence,'Historical context')
 assert.ok(!lookup('ai-winters').featured)
 for(const c of categories)assert.ok(milestones.some(m=>m.categories.includes(c)))
})

test('Milestones are ordered within the seven eras with original date precision',()=>{
 assert.equal(cutoff,'2026-12-31')
 let previous=''
 const valid=/^\d{4}(s|-(0[1-9]|1[0-2])(-([0-2]\d|3[01]))?)?$/
 for(const m of milestones){
  const first=m.date.replace(/s$/,'')
  assert.match(m.date,valid)
  assert.ok(first>=previous,m.id)
  previous=first
  if(m.endDate){assert.match(m.endDate,valid);assert.ok(m.endDate>=first)}
  const [start,end]=eras[m.era-1].range.split('–').map(Number)
  const year=parseInt(first,10)
  assert.ok(year>=start&&year<=(end||start)&&first<=cutoff,m.id)
 }
 assert.equal(lookup('artificial-neurons').date,'1943')
 assert.equal(lookup('alphaproof-code').date,'2026-12-16')
 for(let y=1940;y<2030;y+=10)assert.ok(milestones.some(m=>m.date.startsWith(String(y/10))))
})

test('Benchmark graphics preserve their scores, units and denominators',()=>{
 for(const [id,max,values] of [['deep-blue',6,[3.5,2.5]],['alphago',5,[4,1]],['alexnet',30,[15.3,26.2]]]){
  const m=lookup(id)
  assert.deepEqual(m.chart.values,values)
  assert.equal(m.chart.max,max)
  for(const n of values)assert.ok(chart(m).includes('>'+n+(id==='alexnet'?'%':'')+'</b>'))
 }
 for(const [id,value,max] of [['imo-silver',28,42],['imo-gold',35,42],['alphageometry',25,30]]){
  const graphic=chart(lookup(id))
  assert.equal(graphic.match(/<i class=/g).length,max)
  assert.equal(graphic.match(/class="on"/g).length,value)
 }
 assert.equal(lookup('protein-atlas').chart.value,200)
 assert.equal(lookup('protein-atlas').chart.unit,'million')
 assert.equal(lookup('alphafold-kinome').chart,undefined)
})

test('Clay status is separate from evidence and the award decision',()=>{
 assert.equal(problems.length,7)
 const active=problems.filter(p=>p.status==='Active')
 assert.deepEqual(active.map(p=>p.id),['navier-stokes','riemann','birch-swinnerton-dyer'])
 for(const p of active)assert.match(lookup(p.id).evidence,/review pending/)
 assert.equal(problems.filter(p=>p.status==='Unsolved').length,3)
 const solved=problems.filter(p=>p.status==='Solved')
 assert.equal(solved.length,1)
 assert.match(solved[0].detail,/Perelman/)
 assert.match(solved[0].detail,/declined/)
})

test('Preview and static links are local to the published project',()=>{
 const base='https://www.theprivilegedcompany.com/dev/intelligence/'
 for(const prop of ['og:url','og:image','twitter:image'])assert.ok(html.includes(prop+'" content="'+base))
 assert.ok(html.includes('name="twitter:card" content="summary_large_image"'))
 const image=readFileSync(new URL('../intelligence/cover.jpg',import.meta.url))
 assert.equal(image.readUInt16BE(0),0xffd8)
 const sof=image.indexOf(Buffer.from([0xff,0xc0]))
 assert.ok(sof>=0)
 assert.equal(image.readUInt16BE(sof+5),630)
 assert.equal(image.readUInt16BE(sof+7),1200)
})
