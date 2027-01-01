import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Matrix4} from '../wreckshift/vendor/three.module.min.js'
import {driveTo,itinerary,roadNetwork} from './directions.js'
import {roadGuide} from './road-guide.js'
import {Pedals} from './pedals.js'
import {Game} from './game.js'

const city={inside:()=>true,data:{
 streets:['Test Avenue','Cross Street','Bypass'],
 roads:[
  [8,1,0,0,0,0,80,0,160],
  [7,0,1,-80,80,0,80,80,80],
  [8,1,2,0,160,80,160,80,80,80,0,0,0],
  [4,0,2,51,96,66,96], // Isolated private aisle.
  [2,0,2,0,0,60,106] // A footpath is not drivable.
 ]
}}
const network=roadNetwork(city)
const start={x:0,z:30,yaw:0,speed:14,type:'car'}
const goal={x:60,z:96,field:{}}

test('drive to an approach, keep the walking tail and distinguish each side of the junction',()=>{
 const route=driveTo(network,goal)
 const left=route(start)
 assert.equal(left.metres,110)
 assert.deepEqual([left.stop.x,left.stop.z,left.gap],[60,80,16])
 assert.equal(left.cue.type,'left')
 assert.equal(left.cue.road.name,'Cross Street')
 assert.equal(left.cue.distance,50)
 assert.ok(!left.cue.slow)
 assert.equal(route({...start,z:69}).cue.slow,true)
 assert.equal(driveTo(network,{x:-62,z:80})(start).cue.type,'right')
 assert.equal(route({...start,z:80,x:57,yaw:Math.PI/2}).cue.type,'walk')
 assert.equal(route({...start,z:80,x:66,yaw:Math.PI/2}).cue.type,'walk')
 assert.equal(route({...start,x:-30,z:30}),null)
})

test('a missed turn follows one-way streets around the block and returns on the new approach',()=>{
 const route=driveTo(network,goal)
 const after=route({...start,z:107})
 assert.equal(after.cue.type,'left')
 assert.equal(after.cue.road.name,'Bypass')
 assert.equal(after.legs[0].to.z,160)
 assert.equal(after.metres,53+80+80+20)
 assert.equal(route({...start,yaw:Math.PI}).cue.type,'return')
 const taxi=driveTo(network,{x:0,z:60,taxi:'pickup'})
 assert.equal(taxi({...start,z:64}).cue.type,'arrival')
})

test('route preview and live guide agree, returning to foot resets guidance',()=>{
 const game={city:{...city,routes:t=>p=>[p,t]},player:{...start},target:goal}
 const route=itinerary(game)
 assert.equal(route.preview(goal).metres,route.view().guide.metres)
 const initial=route.view()
 assert.equal(route.view(),initial)
 game.player.z+=18
 assert.equal(route.view().guide.metres,92)
 game.player.type='foot'
 assert.equal(route.view().guide,null)
 assert.equal(route.view().points.length,2)
 game.player.type='van'
 assert.equal(route.view().guide.metres,92)
 game.target=null
 assert.deepEqual(route.view().points,[])
 assert.equal(route.view().guide,null)
})

test('road paint stays anchored as the camera moves, stops at the curb and clears on exit',()=>{
 const scene=new Scene(),draw=roadGuide(scene),route=driveTo(network,goal)
 draw(route(start))
 const mesh=scene.children[0]
 assert.ok(mesh.visible&&mesh.count>1&&mesh.count<=14)
 const m=new Matrix4()
 const positions=()=>Array.from({length:mesh.count},(_,i)=>{
  mesh.getMatrixAt(i,m)
  assert.ok(m.elements[14]<=80+7/2&&m.elements[12]<=60)
  return [m.elements[12],m.elements[14]]
 })
 const initial=positions()
 draw(route({...start,z:39}))
 // Advancing reveals new marks at the far clip. The ones still in
 // both views must not slide up the road.
 const moved=positions()
 assert.deepEqual(moved.filter(([x])=>x<=initial.at(-1)[0]),initial.filter(([,z])=>z>=39+7))
 draw(null)
 assert.equal(mesh.visible,false)
 assert.equal(scene.children.length,1)
})

test('controlled stop does not reverse or exit the car and gas overrides it',()=>{
 const pedals=new Pedals()
 for(const speed of [16,-6]){
  const ride={...start,speed,steering:0,slide:0}
  const game={ride,city:{street:()=>({d:0,w:8}),blocks:()=>false,inside:()=>true,obstacle:()=>null,
   railContact:()=>null},traffic:[],nearCars:()=>[],time:1,tram:{x:800,z:800}}
  pedals.press(1,'ArrowUp',game)
  pedals.stop(ride)
  assert.equal(pedals.read(game,false),0)
  for(let i=0;i<120;i++){
   Game.prototype.drive.call(game,1/60,{steer:0,stop:pedals.stopping(ride),go:0})
   assert.ok(ride.speed*speed>=0)
  }
  assert.equal(ride.speed,0)
  assert.equal(game.ride,ride)
  assert.ok(!pedals.stopping(ride))
  ride.speed=10
  pedals.stop(ride)
  pedals.press(2,'KeyW',game)
  assert.ok(!pedals.stopping(ride))
  assert.equal(pedals.read(game,false),1)
 }
})
