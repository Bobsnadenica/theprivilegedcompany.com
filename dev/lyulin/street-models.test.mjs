import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../wreckshift/vendor/three.module.min.js'
import {createPerson} from './people.js'
import {doorway} from './coachwork.js'
import {models} from './motorpool.js'
import {passengerCar,fitBody,carSurface,variant} from './fleet.js'

test('handsets move with the fingers in the crowd and in the scripted encounter',()=>{
 const prop='Recording phone'
 let common
 for(const [seed,shopping,owner] of [[4,false,false],[36,true,false],[37,false,true]]){
  const actor=createPerson(seed,shopping,false,owner?'owner':null)
  const skin=actor.children.find(m=>m.isSkinnedMesh)
  assert.ok(skin.geometry.index.count<6000*3)
  const tick=(t,film)=>actor.userData.tick(t,1.3,false,true,.2,null,null,owner?{film:+film}:null,!owner&&film)
  tick(1,false)
  assert.equal(actor.getObjectByName(prop),undefined,'talking alone is not recording')
  for(let i=1;i<=16;i++){
   tick(1+i/12,true)
   actor.position.set(7+i*.1,1.3,-4+i*.06)
   actor.rotation.y=.33*i
   actor.updateMatrixWorld(true)
   const phone=actor.getObjectByName(prop)
   assert.ok(phone.visible&&phone.parent.isBone)
   assert.equal(phone.material,skin.material)
   common??=phone.geometry
   assert.equal(phone.geometry,common)
   const grip=phone.getWorldPosition(new Vector3())
   const joints=skin.geometry.attributes.skinIndex
   let gap=Infinity
   for(let v=0;v<joints.count;v++)if(joints.getX(v)===phone.parent.i){
    const finger=skin.getVertexPosition(v,new Vector3()).applyMatrix4(skin.matrixWorld)
    gap=Math.min(gap,finger.distanceTo(grip))
   }
   assert.ok(gap<.037,'hand is '+gap+'m from grip')
  }
  tick(3,false)
  for(let i=1;i<=12;i++)tick(3+i/12,false)
  assert.equal(actor.getObjectByName(prop).visible,false)
  tick(5,true)
  actor.userData.stopRecording()
  assert.equal(actor.getObjectByName(prop).visible,false)
 }
})

test('all three models keep the roof aligned and expose the same vehicle actions parked and driving',()=>{
 const expected={saloon:1.415,hatch:1.444,sedan:1.427}
 assert.deepEqual(Object.keys(models).sort(),Object.keys(expected).sort())
 for(const [name,height] of Object.entries(expected)){
  const batch=Array.from({length:7},(_,i)=>i).find(i=>variant(i)===name)
  assert.ok(Math.abs(carSurface({x:0,z:0,yaw:0,batch},0,0)-height)<.001)
  for(const cheap of [true,false]){
   const panels=[],sides=[],arches=[],roof=[]
   const m={
    box(){},beam(){},quad(){},
    shell(rows){roof.push(...rows.map(r=>r[0]))},
    end(...args){panels.push(args)},
    side(...args){sides.push(args)}
   }
   passengerCar(m,name,cheap,(...a)=>arches.push(a))
   const root={scale:new Vector3()}
   fitBody(root,name)
   assert.ok(Math.abs(Math.max(...roof)*root.scale.y-height)<.001)
   assert.equal(arches.length,1)
   const screens=panels.filter(p=>p[7]==='driver')
   assert.equal(screens.length,1)
   assert.ok(screens[0][8]<0&&screens[0][4]>1.31)
   assert.equal(panels.filter(p=>p[7]==='plate').length,2)
   for(const s of [-1,1]){
    assert.equal(sides.filter(p=>p[0]===s&&p[4]>.5&&p[7]===(s===1?'side':'glass')).length,1)
   }
  }
 }
})

test('side mouldings split at both door seams instead of extending past the raised door',()=>{
 for(const s of [-1,1])for(const length of [1.802,3.456]){
  const fixed=[],swung=[]
  const record=parts=>({box(_x,_y,z,_w,_h,d){parts.push([z-d/2,z+d/2])}})
  const m=doorway(record(fixed),record(swung),s)
  m.box(s*.913,.53,0,.018,.048,length,0)
  assert.equal(fixed.length,2)
  assert.equal(swung.length,1)
  assert.ok(Math.abs(swung[0][0]+.365)<1e-8)
  assert.ok(Math.abs(swung[0][1]-m.hinge[2])<1e-8)
 }
})
