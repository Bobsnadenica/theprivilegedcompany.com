import {t as ui} from './language.js?v=morning1'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {impactAt,ease,pedalSite} from './street-stories.js?v=pedal2'

// One prop for the whole walk. Take the launch point from the animated palm.
// A short rebound and a smaller skip follow the first free flight.
export function flight(t,height){
 const gravity=9.81,initial=3.12
 const speed=Math.sqrt(initial**2+2*gravity*height)
 const first=(initial+speed)/gravity
 if(t<=first)return height+initial*t-gravity*t*t/2
 t-=first
 for(const rebound of [speed*.34,speed*.105]){
  const duration=2*rebound/gravity
  if(t<duration)return rebound*t-gravity*t*t/2
  t-=duration
 }
 return 0
}

export function handset(scene,hero){
 let prop,flightScene,inbox
 const palm=new T.Vector3(),release=new T.Vector3(),hand=new T.Quaternion()
 const grip=hero.userData.grip,vertical=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2)
 function make(){
  const shell=new T.Group()
  const box=new T.BoxGeometry()
  const block=(x,y,z,w,h,d,color)=>{
   const m=new T.Mesh(box,new T.MeshBasicMaterial({color}))
   m.scale.set(w,h,d);m.position.set(x,y,z);shell.add(m)
   return m
  }
  block(0,0,0,.098,.192,.017,0x151d27)
  block(0,0,.009,.094,.186,.004,0xf5a523)
  block(0,.005,-.009,.086,.165,.003,0x74d9f9)
  inbox=new T.Group()
  shell.add(inbox)
  inbox.add(block(0,.004,-.012,.086,.163,.001,0x193452))
  inbox.add(block(-.008,.043,-.013,.061,.031,.001,0x5480a0))
  inbox.add(block(.008,.002,-.013,.061,.022,.001,0x359079))
  inbox.add(block(-.012,-.036,-.013,.054,.03,.001,0x5480a0))
  for(const [x,y,w] of [[-.007,.049,.043],[-.015,.039,.027],[.007,.002,.038],[-.01,-.031,.037],[-.015,-.041,.025]]){
   inbox.add(block(x,y,-.014,w,.003,.001,0xe1f8ff))
  }
  block(0,-.061,-.012,.077,.029,.002,0x14223c)
  block(-.02,.054,.013,.046,.069,.012,0x1f2737)
  for(const y of [.039,.068])block(-.02,y,.02,.021,.021,.005,0x526d93)
  scene.add(shell)
  return shell
 }
 return story=>{
  const active=story?.kind==='message'?story.hold>.17:
   story?.kind==='photo'&&(story.hold>.02||story.kicked&&story.age<impactAt+2.28)
  if(!active){
   if(prop)prop.visible=false
   flightScene=null
   return
  }
  if(!prop)prop=make()
  prop.visible=true
  inbox.visible=story.kind==='message'
  grip.localToWorld(palm.set(-.018,-.073,.049))
  grip.getWorldQuaternion(hand).multiply(vertical)
  if(!story.kicked){
   prop.scale.setScalar(1)
   prop.position.copy(palm);prop.quaternion.copy(hand)
   if(inbox.visible)prop.rotateY(.24)
   release.copy(palm);flightScene=story
   return
  }
  if(flightScene!==story){release.copy(palm);flightScene=story}
  const t=story.age-impactAt,frac=1-Math.max(0,1-t/1.53)**2
  const yaw=story.yaw,sn=Math.sin(yaw),cs=Math.cos(yaw)
  const h=flight(t,Math.max(0,release.y-.024))
  const catchUp=ease((t-1.6)/.33)*story.scoop
  prop.position.set(release.x+frac*(.27*cs-.36*sn),h+.024,release.z-frac*(.27*sn+.36*cs))
  prop.position.lerp(palm,catchUp)
  prop.rotation.set(Math.PI*(5*frac-.5),yaw+frac*2*Math.PI,frac*3*Math.PI,'YXZ')
  prop.quaternion.slerp(hand,catchUp)
  prop.scale.setScalar((1+.23*ease(t/.18))*(1-ease((t-1.89)/.34)))
 }
}

// Screenshots contain the rendered city only. Never read a device camera
// or a real-world location. Keep a single photo in memory until replaced.
export function streetPhoto(canvas,pedal=false){
 const shot=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(canvas.width,canvas.height))
 shot.width=Math.round(canvas.width*scale);shot.height=Math.round(canvas.height*scale)
 const c=shot.getContext('2d',{alpha:false}),w=shot.width,h=shot.height
 c.drawImage(canvas,0,0,w,h)
 const size=Math.max(11,Math.min(w/27,h/23))
 const depth=(pedal?7:4)*size
 const shade=c.createLinearGradient(0,h-depth,0,h)
 shade.addColorStop(0,'#06142400')
 if(pedal)shade.addColorStop(.46,'#061424dc')
 shade.addColorStop(1,'#061424f7')
 c.fillStyle=shade;c.fillRect(0,h-depth,w,depth)
 if(pedal){
  shot.dataset.pedal='1'
  c.fillStyle='#73f4d0'
  c.fillRect(size,h-4.82*size,.19*size,2.18*size)
  c.font='bold '+size*.8+'px Arial, sans-serif'
  c.fillText(ui('„САМО ЗА ПЕТ МИНУТИ.“'),size*1.6,h-4.2*size,w-3*size)
  c.fillStyle='#fff'
  c.font='bold '+size*1.45+'px Arial, sans-serif'
  c.fillText(pedalSite,1.56*size,h-2.75*size,w-3*size)
 }
 c.font='900 '+size+'px Arial, sans-serif';c.fillStyle='#ffcb4b'
 c.fillText(ui('ЛЮЛИН CITY'),size,h-size*1.72,w*.41)
 c.font='600 '+size*.71+'px Arial, sans-serif';c.textAlign='right';c.fillStyle='#fff9e2'
 c.fillText(ui('КАДЪР ОТ ИГРАТА'),w-size,h-size*1.72,w*.41)
 c.font='500 '+Math.max(10,size*.6)+'px Arial, sans-serif'
 c.textAlign='left'
 c.fillText(ui('© Сътрудници на OpenStreetMap · openstreetmap.org/copyright'),size,h-size*.56,w-size*2)
 return shot
}
