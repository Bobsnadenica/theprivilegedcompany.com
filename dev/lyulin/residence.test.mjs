import test from 'node:test'
import assert from 'node:assert/strict'
import {residence,moveHome,homeAction,talkAtHome,zone,approachHome,walkingHome,TOP,H} from './residence.js'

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
   step(p,1,0,dt)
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
  let exited=false
  for(let i=0;i<20/dt&&!exited;i++)exited=step(p,-1,0,dt)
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
