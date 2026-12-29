import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene} from '../wreckshift/vendor/three.module.min.js'
import {mapping} from './coordinates.js'
import {dist,world} from './world.js'
import {Game} from './game.js'
import {cityData} from './streetscape.js'
import {transitData,placeTransit,arrive} from './transit.js'
import {makeIndex} from './places.js'
import {playparks} from './playparks.js'
import {pointQuery} from '../public-money/district.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const raw=cityData(read('district'),read('features'),null,read('shops'),read('streetscape'))
const mobility=read('../public-money/data/mobility')
const city=world(transitData(raw,mobility))
placeTransit(city)
const project=p=>mapping([p.lat,p.lon],raw.origin)
const points=key=>mobility.layers.find(l=>l.id===key).points

test('The register and game address one physical stop per OSM node, including unnamed stops',()=>{
 assert.equal(city.transit.size,169)
 assert.equal(city.poles.length,124)
 assert.equal(city.stops.length,18)
 const codes=new Set()
 const search=makeIndex(city)
 for(const p of [...points('stops'),...points('metro')]){
  const t=city.transit.get(p.url)
  assert.ok(t,p.url)
  if(p.mode==='metro'){
   assert.ok(city.data.entrances.some(([x,z,,entry])=>entry.station===p.station&&dist({x,z},t.point)<.01))
  }else if(p.mode==='entrance')assert.ok(dist(project(p),t.point)<.01)
  else{
   if(p.ref){
    codes.add(p.ref)
    assert.equal(search(p.ref)[0].source.url,p.url)
    assert.equal(pointQuery('stops',p),'stop='+p.ref)
   }
   assert.ok(dist(project(p),t.point)<4,p.url)
  }
 }
 assert.equal(codes.size,140)
 const pair=['1717','1718'].map(code=>search(code)[0])
 assert.ok(dist(...pair.map(t=>t.point))>130)
 assert.ok(pair.every(t=>t.bg.includes('Община Люлин')))
 assert.equal(transitData(raw,{date:'2000-01-01'}),raw)
})
test('Every tram stop can be reached and boarded independently on the playable line',()=>{
 const game=new Game(city)
 for(const t of city.transit.values()){
  assert.ok(arrive(game,t),t.bg)
  assert.ok(dist(game.person,t.point)<12,t.bg)
  if(!t.stop)continue
  assert.ok(['tram','board'].includes(game.action?.key),t.bg)
  game.interact()
  assert.equal(game.ride,game.tram)
  assert.ok(Math.abs(game.tram.s-t.stop.s)<10,t.bg)
 }
})
test('The game renders play equipment inside all 76 mapped public playgrounds',()=>{
 playparks(new Scene(),city,true)
 const set=new Map(city.playgroundViews.map(p=>[p.id,p]))
 assert.equal(set.size,76)
 for(const p of points('playgrounds')){
  const id=Number(p.url.split('/').at(-1))
  assert.ok(set.has(id),p.url)
  assert.ok(dist(project(p),set.get(id))<6,p.url)
  assert.equal(pointQuery('playgrounds',p),'point=playgrounds-'+id)
 }
})
