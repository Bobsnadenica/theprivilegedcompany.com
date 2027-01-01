import test from 'node:test'
import assert from 'node:assert/strict'
import {frameBudget,renderRatio,interiorRatio} from './quality.js'
import {terrainWindow} from './streets.js'

test('mobile auto reduces fill rate, explicit high and desktop keep their resolution',()=>{
 const phone=(mode,level=0)=>renderRatio(390,700,3,true,mode,level)
 assert.equal(phone('auto'),1.35)
 assert.equal(phone('high',2),1.6)
 assert.equal(phone('light'),1.35*.85)
 assert.equal(renderRatio(900,500,2,false,'auto',0),2)
 assert.ok(phone('auto',2)<phone('auto',1))
 for(const [w,h] of [[430,936],[936,430],[1280,920]])assert.ok(w*h*renderRatio(w,h,3,true,'auto',0)**2<=540001)
})
test('indoor detail has a separate pixel budget, respects light mode and fits landscape as well',()=>{
 for(const [w,h] of [[390,844],[844,390],[430,926],[1280,920]]){
  const ratio=(mode,level=0)=>interiorRatio(w,h,3,true,mode,level)
  assert.ok(ratio('auto')>renderRatio(w,h,3,true,'auto',0))
  assert.ok(ratio('auto',3)<ratio('auto'))
  assert.ok(ratio('auto')**2*w*h<=1680001)
  assert.ok(ratio('high')**2*w*h<=3200001)
  assert.equal(ratio('high'),ratio('high',3))
  assert.equal(ratio('light'),renderRatio(w,h,3,true,'light',0))
 }
})
test('budget ignores isolated stalls, adapts to sustained load and resets on request',()=>{
 const b=frameBudget()
 const run=(frames,dt)=>Array.from({length:frames},()=>b.sample(dt)).filter(Boolean)
 assert.deepEqual(run(1,.1),[])
 assert.deepEqual(run(100,1/60),[])
 b.reset()
 assert.deepEqual(run(110,1/36),[1,2])
 assert.deepEqual(run(60,1/28),[3])
 b.reset()
 assert.deepEqual(run(24,1/12),[2,3])
})

test('phone terrain streams one far tile per frame and refreshes immediately after a jump',()=>{
 const tiles=Array.from({length:9},()=>({}))
 const painted=[]
 const draw=terrainWindow(tiles,178,(tile,x,z)=>{
  Object.assign(tile,{x,z})
  painted.push([x,z])
 },true)
 const changed=(x,z,snap=false)=>{
  painted.length=0
  draw(x,z,snap)
  return painted.length
 }
 assert.equal(changed(177,89),9)
 assert.equal(changed(178,89),1)
 assert.deepEqual(painted,[[356,0]])
 assert.equal(changed(179,89),1)
 assert.equal(changed(180,89),1)
 assert.equal(changed(181,89),0)
 assert.equal(changed(177,89),1)
 assert.equal(changed(179,89),1) // rapid reversal cancels pending tiles
 assert.equal(changed(179,89),0)
 assert.equal(changed(177,89,true),3)
 assert.equal(changed(-800,1080),9)
 assert.ok(tiles.every(t=>t.x<0&&t.z>0))
})
