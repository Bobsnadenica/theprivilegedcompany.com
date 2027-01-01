import test from 'node:test'
import assert from 'node:assert/strict'
import {TOP,DOOR,FRONT,BACK,footing,residence,apartmentPlan,homeAction,moveHome,guideOut} from './residence.js'
import {duration,departureShot,windowView,leavingView} from './departure.js'
import {dist,rand} from './world.js'

const home={brand:'123',door:[55,40],x:55,z:70}
test('a visit and a new life use their own home layout for furniture and collision',()=>{
 const rng=rand(63),styles=new Set(),units=new Set()
 for(let n=0;n<128;n++){
  const flatSeed=Math.floor(rng()*0x100000000),life={home,flatSeed}
  const p=residence(life)
  assert.deepEqual(p.plan,apartmentPlan(flatSeed))
  const {palette,mirror,unit,layout}=p.plan
  styles.add(palette*10+mirror);units.add(unit)
  for(const [,x,z] of layout)assert.equal(footing({...p,y:TOP},x,z),undefined)
  for(let i=0;i<600&&homeAction(p)!=='mother';i++){
   if(p.y===TOP&&!p.lift.trip&&!p.route)guideOut(p)
   moveHome(p,{go:p.y===TOP?0:1,steer:0},.025)
  }
  assert.equal(homeAction(p),'mother')
  assert.deepEqual(residence(life).plan,p.plan)
 }
 assert.equal(styles.size,8);assert.equal(units.size,4)
})
test('walk from the flat to the landing, look out, ride down and leave the same block',()=>{
 for(const aspect of [.46,1.8]){
  const p=residence({home,flatSeed:33407},true)
  p.x=aspect<1?-.82:.67
  for(let n=0;n<120;n++){
   if(moveHome(p,{go:-1,steer:0},1/40)==='departure')break
  }
  assert.equal(p.z,DOOR)
  const crossing={x:p.x,yaw:p.yaw}
  const stages=new Set(),floors=new Set()
  let prev
  for(let i=0;i<=duration*60;i++){
   const shot=departureShot(p,i/60,aspect)
   stages.add(shot.stage)
   if(!i){assert.equal(p.x,crossing.x);assert.equal(p.yaw,crossing.yaw)}
   if(shot.stage==='street'){
    const view=leavingView(home,shot.exitProgress,aspect<1)
    assert.equal(view.actor.x,home.x)
    assert.ok(view.actor.z>40&&view.actor.z<home.z)
    continue
   }
   if(prev)assert.ok(dist(prev,p)<.08,'walk remains continuous at frame '+i)
   prev={x:p.x,z:p.z}
   if(shot.stage==='lift'){
    assert.ok(p.z>FRONT&&p.z<BACK)
    assert.equal(p.lift.y,p.y)
    floors.add(shot.floor)
   }else if(p.z>=.35){
    assert.equal(footing(p,p.x,p.z),p.y,'walkable frame '+i)
   }
   if(shot.outside){
    const lens=windowView(home,shot)
    // A clipped exterior pass shares the lobby lens behind the facade.
    assert.ok(lens.eye[2]+(lens.portal||0)*.91>40&&lens.aim[2]>lens.eye[2])
    assert.equal(lens.eye[1],shot.eye[1]+p.y)
   }
  }
  assert.deepEqual([...stages],['landing','window','board','lift','lobby','street'])
  assert.deepEqual([...floors],[3,2,1,0])
 }
})

test('lobby and street share camera, ground stride and foot phase at the seam',()=>{
 const p=residence({home,flatSeed:33407},true)
 let prior
 for(let n=14000;n<duration*1000;n+=2){
  const shot=departureShot(p,n/1000,.46)
  if(shot.stage!=='street'){prior=windowView(home,shot);continue}
  const out=leavingView(home,shot.exitProgress,true)
  assert.ok(Math.hypot(...out.eye.map((v,i)=>v-prior.eye[i]))<.01)
  assert.ok(Math.hypot(...out.aim.map((v,i)=>v-prior.aim[i]))<.01)
  assert.ok(Math.abs(out.actor.gait-p.exitGait)<.01)
  assert.equal(leavingView(home,1,true).actor.speed,0)
  return
 }
 assert.fail('street was never reached')
})
