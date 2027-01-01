import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {loadRoadCars,roadModel,decodeCar,skin,roadScale} from './road-cars.js?v=ride40'
import {damagedBody} from './bodywork.js'
import {frameBudget,frameCounter} from './quality.js'
import {createPerson} from './people.js'
import {boardPosition,seatFit} from './boarding.js'
import {variants,carSurface,variant} from './fleet.js'

const read=file=>readFileSync(new URL('./models/'+file,import.meta.url))
const authors=JSON.parse(read('credits.json'))
const credits=read('credits.html').toString()
const bytes=name=>Uint8Array.from(gunzipSync(read(name+'.bin'))).buffer

test('The five licensed bodies have credits, lightweight road meshes, lamps and two detachable doors',()=>{
 assert.equal(Object.keys(authors).length,5)
 let bytesTotal=0
 for(const [name,{author,title,source,license}] of Object.entries(authors)){
  assert.ok(credits.includes(author.split(' (')[0])&&credits.includes(source)&&credits.includes(title))
  assert.match(license,/^CC-BY-4.0 /)
  bytesTotal+=read(name+'.bin').length
  const {middle,close}=decodeCar(bytes(name))
  assert.ok(middle.index.length<close.index.length*.25)
  assert.ok(close.index.length<15000*3)
  for(const body of [middle,close]){
   const materials=new Set(body.surface)
   for(const kind of [1,2,4,5])assert.ok(materials.has(kind),name+' material '+kind)
   assert.ok(body.position.every(n=>Number.isFinite(n)&&Math.abs(n)<2.26))
  }
  for(const side of [16,32]){
   assert.ok(close.surface.includes(side+1)&&close.surface.includes(side+2),name+' active door '+side)
   // Each breakable pane includes its curved upper edge. A vertical cut
   // used to leave a strip of fixed glass just above the driver's eyes.
   const crown={avant:1.35,e34:1.28,golf:1.47,q7:1.44,passat:1.31}
   let top=0
   close.surface.forEach((s,i)=>{if(s===side+2)top=Math.max(top,close.position[3*i+1])})
   assert.ok(top>=crown[name],name+' roof channel '+side)
  }
 }
 assert.ok(bytesTotal<850000)
})

test('A damaged transfer cannot send invalid indices to WebGL',()=>{
 const data=bytes('golf')
 assert.throws(()=>decodeCar(data.slice(0,-2)),/Incomplete/)
 new DataView(data).setUint16(data.byteLength-2,65535,true)
 assert.throws(()=>decodeCar(data),/Invalid/)
})

test('One optional load per model, shared road shells, articulated glass and independent dents',async t=>{
 const fetch=t.mock.method(globalThis,'fetch',async url=>new Response(read(url.pathname.split('/').pop())))
 await Promise.all([loadRoadCars(),loadRoadCars()])
 assert.equal(fetch.mock.callCount(),5)
 assert.equal(roadModel('tram'),undefined)
 assert.equal(roadModel('van'),undefined)
 const atlas=Object.fromEntries(['plain','enamel','glass','metal','stop','light','rubber'].map(k=>[k,[0,0,10,10]]))
 const g=new T.BoxGeometry(.4,.1,.02)
 g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(24*3).fill(1),3))
 for(const type of variants){
  const mesh=roadModel(type).close
  const batch=Array.from({length:23},(_,i)=>i+1).find(n=>variant(n)===type)
  const car={x:0,z:0,yaw:0,batch}
  const roof=carSurface(car,0,0)
  assert.ok(roof>1.3&&roof<1.8)
  const bonnet=carSurface(car,0,1.72)
  assert.ok(bonnet<roof)
  assert.equal(carSurface({...car,yaw:Math.PI/2},1.72,0),bonnet)
  const make=(side,broken,door=false)=>skin({g,panels:[]},mesh,atlas,side,broken,door)
  const closed=make(0,0)
  for(const side of [-1,1]){
   const shell=make(side,0),door=make(side,0,true),broken=make(side,side,true)
   assert.equal(shell.g.index.count+door.g.index.count,closed.g.index.count+g.index.count)
   assert.ok(broken.g.index.count<door.g.index.count&&broken.slots.length)
   for(const part of [shell,door,broken]){
    const {index,attributes}=part.g
    assert.ok(index.array.every(i=>i<attributes.position.count))
    assert.ok(attributes.uv.array.every(Number.isFinite))
   }
  }
  const position=closed.g.attributes.position.array.slice()
  const impact=damagedBody(closed.g,closed,[{force:.73,x:.12,z:1.55}],type)
  assert.ok(impact.cracks.length>0&&impact.cracks.every(p=>p.toArray().every(Number.isFinite)),type+' glass')
  const dent=damagedBody(closed.g,closed,[{bumper:1,force:.91,x:.6,z:2.08}],type).g
  assert.ok(dent.index.count<closed.g.index.count)
  assert.equal(dent.index.count%3,0)
  assert.ok(dent.index.array.every(i=>i<dent.attributes.position.count))
  assert.ok(dent.attributes.position.array.every(Number.isFinite))
  assert.deepEqual(position,closed.g.attributes.position.array)
 }
})

test('Auto notices regularly missed refreshes before the rate falls to 42 fps',()=>{
 const budget=frameBudget()
 const levels=Array.from({length:48},(_,i)=>budget.sample(i%4===0?1/30:1/60)).filter(Boolean)
 assert.deepEqual(levels,[1])
})


test('The optional FPS display uses browser timestamps and ignores pauses',()=>{
 const fps=frameCounter()
 for(let n=0;n<60;n++)assert.equal(fps.sample(n*1000/60),undefined)
 assert.equal(fps.sample(1000),60)
 fps.sample(1033)
 fps.reset()
 for(let n=0;n<25;n++)assert.equal(fps.sample(30000+n*40),undefined)
 assert.equal(fps.sample(31000),25)
})

test('either door ends at the driver seat, including tilt and a pitched or moving chassis',()=>{
 const hero=createPerson(),cabin=new T.Group()
 const shoe=new T.Vector3(),world=new T.Vector3()
 const person={x:0,z:0,yaw:0}
 for(const style of [...variants,'fallback']){
  const fit=cabin.userData.seatFit=seatFit(style,style!=='fallback')
  cabin.scale.set(...(roadScale[style]||[1,1,1]))
  cabin.rotation.set(.039,.63,-.064,'YXZ')
  cabin.position.set(121,.118,-85)
  for(const side of [-1,1]){
   const action={kind:'steal',side,seat:1,slide:1,door:0}
   boardPosition(hero,cabin,action,person,false)
   world.copy(hero.position)
   boardPosition(hero,cabin,action,person,true)
   assert.ok(world.distanceTo(hero.position)<1e-6,'continuous boarding '+style)
   hero.userData.tick(0,0,false,false,0,0,{},null,action)
   hero.updateMatrixWorld(true)
   for(const foot of hero.userData.soles){
    for(const z of [-.045,.08,.157]){
     shoe.set(0,-.093,z).applyMatrix4(foot.matrixWorld)
     cabin.worldToLocal(shoe)
     assert.ok(shoe.x>.13&&shoe.x<.66&&shoe.z>.42&&shoe.z<.98,style+' footwell')
     assert.ok(shoe.y>fit[1]-.29,style+' heel above floor pan')
    }
   }
  }
 }
})
