import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {mapping} from './coordinates.js'
import {crossingPaint} from './streets.js'
import {dist,world} from './world.js'

const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const city=world({...read('district'),...read('features')})
const records=read('../public-money/data/mobility').layers.find(layer=>layer.id==='crossings').points
const crossings=city.junctions.filter(p=>p.cross)

test('all mapped crossings match the public layer without moving footways onto a road',()=>{
 assert.equal(records.length,428)
 assert.equal(crossings.length,427)
 const key=(x,z)=>Math.round(2*x)+','+Math.round(2*z)
 const rows=new Map(city.data.crossings.map(r=>[key(...r),r]))
 for(const point of records){
  const {x,z}=mapping([point.lat,point.lon],city.data.origin)
  const id=key(x,z)
  assert.deepEqual(rows.get(id)?.slice(2),[point.signal,point.markings,point.onRoad],point.url)
  rows.delete(id)
  const road=crossings.find(p=>key(p.x,p.z)===id)
  assert.equal(!!road,point.onRoad,point.url)
  if(road){
   assert.equal(road.signal,point.signal)
   assert.equal(road.markings,point.markings)
  }else assert.ok(point.url.endsWith('/node/13284993579'))
 }
 assert.equal(rows.size,0)
 assert.equal(crossings.filter(p=>p.signal).length,117)
 // A separate light about 3.6 m from an unmarked crossing must not change its tags.
 assert.ok(crossings.some(p=>p.x===174&&p.z===-129&&!p.signal&&p.markings==='no'))
 assert.ok(city.data.signals.every(([x,z])=>city.junctions.some(j=>j.signal&&dist({x,z},j)<4.4)))
})

test('near and distant paint uses only explicit, known patterns and fits the road',()=>{
 let zebras=0,dashes=0
 for(const p of crossings){
  const bars=[]
  crossingPaint(p,(side,ahead,width,length)=>{
   assert.ok(Math.abs(side)+width/2<=p.w/2)
   bars.push({side,ahead,width,length})
  })
  if(p.markings==='zebra'){
   assert.ok(bars.length&&bars.every(b=>b.ahead===0&&b.length>b.width))
   zebras++
  }else if(p.markings==='dashes'){
   assert.ok(bars.length&&bars.every(b=>Math.abs(b.ahead)>1&&b.width>b.length))
   assert.equal(bars.filter(b=>b.ahead>0).length,bars.length/2)
   dashes++
  }else assert.equal(bars.length,0)
 }
 assert.deepEqual({zebras,dashes},{zebras:123,dashes:52})
})
