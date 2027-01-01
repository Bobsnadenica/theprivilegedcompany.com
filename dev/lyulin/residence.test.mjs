import test from 'node:test'
import assert from 'node:assert/strict'
import {residence,moveHome,homeAction,talkAtHome,zone,approachHome,walkingHome,footing,guideOut,TOP,H,DOOR,FRONT,BACK,JAMB,flatDoorAngle} from './residence.js'
import {dist,rand} from './world.js'

const life={home:{brand:'123',x:10,z:-10,door:[20,0]}}
const start=()=>residence(life)
const step=(p,go=0,steer=0,dt=.025)=>moveHome(p,{go,steer},dt)
function goTo(p,k,value){
 const dir=Math.sign(value-p[k])
 for(let i=0;i<200&&(value-p[k])*dir>.033;i++){
  const y=p.y
  step(p,k==='z'?dir:0,k==='x'?dir:0)
  assert.ok(Math.abs(y-p.y)<.13)
 }
 assert.ok(Math.abs(p[k]-value)<.075,`stopped at ${p.x}, ${p.y}, ${p.z} aiming for ${k}=${value}`)
}
test('the street visit stops outside the correct block and requires walking in',()=>{
 const at=approachHome(life.home)
 assert.equal(walkingHome(at,life.home,{go:1,steer:0},Math.PI/4),false)
 const near={x:19,z:-1}
 assert.ok(walkingHome(near,life.home,{go:1,steer:0},Math.PI/4))
 assert.ok(!walkingHome(near,life.home,{go:-1,steer:0},Math.PI/4))
 assert.ok(!walkingHome(near,life.home,{go:0,steer:0},Math.PI/4))
})
test('one continuous walk uses the lift, meets mum and returns to the street',()=>{
 for(const dt of [.008,.025,.071,.11]){
  const p=start(),seen=new Set()
  for(let i=0;i<16/dt&&homeAction(p)!=='mother';i++){
   const h=p.y
   if(zone(p)==='floor-3'&&!p.route)guideOut(p)
   step(p,p.y===TOP?0:1,0,dt)
   if(p.y===TOP&&p.z>=BACK-.25&&p.z<=BACK+.42)assert.ok(Math.abs(p.x)>1.35)
   seen.add(zone(p))
   assert.ok(p.y>=h&&p.y-h<4.2*dt)
  }
  assert.deepEqual([...seen],['lobby','lift','floor-3','flat'])
  assert.equal(p.y,TOP)
  assert.equal(homeAction(p),'mother')
  const book={info:{bread:true},award(id){assert.equal(id,'bread');this.credit=(this.credit||0)+1},save(){}}
  talkAtHome(p,book)
  assert.equal(book.info.bread,false)
  assert.match(p.reply,/хляб/)
  talkAtHome(p,book)
  assert.equal(book.credit,1)
  goTo(p,'z',18.5)
  assert.equal(homeAction(p),'desk')
  guideOut(p)
  let exited=false
  for(let i=0;i<20/dt&&!exited;i++)exited=step(p,zone(p)==='lobby'?1:0,0,dt)
  assert.ok(exited)
  assert.equal(p.y,0)
 }
})
test('six stair flights connect the same living room, bedroom and kitchen without riding',()=>{
 const p=start(),x=v=>goTo(p,'x',v),z=v=>goTo(p,'z',v)
 z(1.7)
 for(let f=0;f<3;f++){
  x(5.1);z(7.5);assert.equal(p.y,(f+.5)*H)
  x(7.2);z(1.7);assert.equal(p.y,(f+1)*H)
 }
 x(-2.87);z(8.82);x(0);z(13.45)
 assert.equal(zone(p),'flat')
 x(-6.12);z(15.49)
 assert.equal(homeAction(p),'sleep')
 z(13.11);x(6.39)
 assert.equal(zone(p),'kitchen')
 x(0);z(8.82);x(-2.89);z(1.7)
 for(let f=3;f>0;f--){
  x(7.16);z(7.49);assert.equal(p.y,(f-.5)*H)
  x(5.13);z(1.7);assert.equal(p.y,(f-1)*H)
 }
 x(0);z(.4)
 assert.ok(step(p,-1))
})
test('no flight swapping midway and no shortcut through the ground-floor wall',()=>{
 const p=start()
 goTo(p,'z',1.68);goTo(p,'x',5.04);goTo(p,'z',4.73)
 for(let i=0;i<50;i++)step(p,0,1)
 assert.ok(p.x<5.85)
 goTo(p,'z',1.68);goTo(p,'x',-3.1)
 for(let i=0;i<200;i++)step(p,1)
 assert.equal(p.y,0)
 assert.ok(p.z<9.5)
 assert.equal(homeAction(p),undefined)
})

test('free play lasts until crossing the front threshold, even after waiting and using the desk',()=>{
 const p=residence({...life,flatSeed:1},true)
 assert.equal(zone(p),'flat')
 assert.equal(homeAction(p),'mother')
 for(let i=0;i<2400;i++)assert.equal(step(p,0,0),false)
 assert.ok(p.time>59)
 assert.equal(p.y,TOP)
 goTo(p,'z',18.57)
 assert.equal(homeAction(p),'desk')
 goTo(p,'z',14.1)
 goTo(p,'x',-6.6)
 assert.equal(zone(p),'bedroom')
 goTo(p,'x',6.44)
 assert.equal(zone(p),'kitchen')
 goTo(p,'x',0)
 goTo(p,'z',DOOR+.21)
 assert.equal(zone(p),'flat')
 assert.equal(step(p,0,0),false)
 assert.equal(step(p,-1,0,.1),'departure')
 assert.equal(p.z,DOOR)
 assert.equal(zone(p),'floor-3')
})
test('automatic walking is optional and can be interrupted without crossing the door',()=>{
 const p=residence({...life},true)
 guideOut(p)
 assert.ok(p.route)
 step(p,0,0)
 assert.ok(p.z<14.12)
 guideOut(p)
 assert.equal(p.route,null)
 guideOut(p);step(p,0,.5)
 assert.equal(p.route,null)
 const visit=residence(life)
 guideOut(visit)
 assert.equal(visit.route,null)
})
test('routes from all three rooms respect furniture, door jambs and mum at variable frame rates',()=>{
 const rng=rand(2171),rooms=new Set()
 for(let n=0;n<360;n++){
  const p=residence({...life,flatSeed:Math.floor(rng()*0x100000000)},true)
  do{p.x=rng()*17.24-8.62;p.z=DOOR+rng()*11.07}while(footing(p,p.x,p.z)!==TOP)
  rooms.add(zone(p))
  guideOut(p)
  assert.ok(p.route)
  let crossing=false
  for(let i=0;i<300&&!crossing;i++){
   const prev={x:p.x,z:p.z},dt=.008+.092*rng()
   crossing=step(p,0,0,dt)
   assert.ok(dist(p,prev)<=2.68*dt+.00001)
   assert.equal(footing(p,p.x,p.z),TOP)
  }
  assert.equal(crossing,'departure','layout '+p.plan.seed)
  assert.equal(p.z,DOOR)
 }
 assert.deepEqual([...rooms].sort(),['bedroom','flat','kitchen'])
})
test('one lift entrance, solid rear wall, clear landing and a single residential leaf',()=>{
 const p=residence({home:life.home},true)
 assert.equal(footing(p,0,FRONT,true),undefined)
 p.lift.door=1
 assert.equal(footing(p,0,FRONT,true),TOP)
 for(const camera of [false,true]){
  assert.equal(footing(p,0,BACK,camera),undefined)
  assert.equal(footing(p,0,BACK+1,camera),TOP)
  assert.equal(footing(p,JAMB,DOOR,camera),undefined)
 }
 assert.ok(JAMB*2<=1)
 for(const [x,z,r] of [[0,BACK,0],[1.3,DOOR,0],[0,DOOR,1.55]])assert.equal(flatDoorAngle({...p,x,z}),r)
})
test('a remote can be picked up at each of its surfaces, returned to mum and used on later visits',()=>{
 const rooms=new Set()
 for(const flatSeed of [1,2,3,43612,44309,44310]){
  const cast={home:life.home,flatSeed},p=residence(cast,true),book={info:{}}
  assert.equal(talkAtHome(p,book),'mother')
  assert.match(p.reply,/дистанционното/)
  const r=p.remote
  rooms.add(r.room)
  if(r.room==='flat'){
   goTo(p,'z',r.z)
   goTo(p,'x',Math.sign(r.x)*1.3)
  }else{
   goTo(p,'x',r.x)
   goTo(p,'z',r.z-.89)
  }
  assert.equal(zone(p),r.room)
  assert.equal(talkAtHome(p,book),'remote')
  assert.notEqual(homeAction(p),'remote')
  if(r.room==='flat')goTo(p,'x',0)
  goTo(p,'z',14.12)
  goTo(p,'x',0)
  assert.equal(talkAtHome(p,book,false),'mother')
  assert.match(p.reply,/Sherlock/)
  assert.equal(p.household.tv,true)
  const back=residence(cast)
  assert.equal(back.household.remote,'home')
  assert.equal(back.household.tv,true)
  Object.assign(back,{x:3.26*p.plan.mirror,z:17.28,y:TOP})
  assert.equal(talkAtHome(back,book),'tv')
  assert.equal(back.household.tv,false)
 }
 assert.deepEqual([...rooms].sort(),['bedroom','flat','kitchen'])
})
