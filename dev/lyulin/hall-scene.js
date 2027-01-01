import * as T from '../wreckshift/vendor/three.module.min.js'
import {interior,texture} from './indoor-kit.js?v=links51'

const gold=0xffce73,ink=0x171323,burgundy=0x782038,brass=0xb48044
const tau=2*Math.PI

// One repeated woven motif, with pools of warm light beneath the ceiling.
function rug(scene,{width,length,fixtures}){
 const map=texture(1024,1024,(c,w,h)=>{
  c.fillStyle='#45172e';c.fillRect(0,0,w,h)
  for(let i=0;i<17;i++)for(let j=0;j<17;j++){
   c.save();c.translate(i*64,j*64);c.rotate(Math.PI/4)
   c.strokeStyle='#ac6149';c.lineWidth=1.5
   c.strokeRect(-22,-22,44,44)
   c.strokeStyle='#984859';c.strokeRect(-19,-19,38,38)
   for(let k=0;k<4;k++){
    c.rotate(tau/4);c.beginPath();c.arc(10,10,7,0,tau);c.stroke()
   }
   c.fillStyle=(i+j)%2?'#dd9b47':'#66a79e';c.fillRect(-3,-3,6,6)
   c.restore()
  }
  for(const z of [.2,.53,.82]){
   const g=c.createRadialGradient(w/2,h*z,5,w/2,h*z,265)
   g.addColorStop(0,'#ffb05050');g.addColorStop(1,'#ffb05000')
   c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  // Bake contact shadows into the carpet. Keep the scene free of
  // extra shadow maps and lights on phones.
  function shade(x,z,rx,rz){
   c.save()
   c.translate((.5+x/(2*width))*w,z/length*h)
   c.scale(w*rx/(2*width),h*rz/length)
   const g=c.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,'#0e0618f5');g.addColorStop(.58,'#100714ac');g.addColorStop(1,'#10071400')
   c.fillStyle=g;c.fillRect(-1,-1,2,2)
   c.restore()
  }
  for(const f of fixtures){
   if(f.type==='cabinet'){
    const side=Math.sign(f.x)
    shade(f.x+side*.54,f.z,1.4,1.28)
    shade(f.x-side*.6,f.z,.64,.65)
   }else if(f.type==='wheel')shade(0,f.z,2.38,2.38)
   else shade(0,f.z,5.5,1.45)
  }
 })
 const floor=new T.Mesh(new T.PlaneGeometry(2*width,length),new T.MeshBasicMaterial({map}))
 floor.position.set(0,0,length/2);floor.rotation.x=-Math.PI/2;scene.add(floor)
}

function lamps({lit,tube},x,z,r,tone){
 const count=Math.floor(22*r)
 tube(ink,x,4.14,z,2*r,.15,2*r)
 for(let row=0;row<3;row++){
  const radius=r*(.92-row*.23),y=4.048-row*.079
  tube(row===1?0x975121:0x176455,x,y,z,radius*2,.085,radius*2)
  for(let i=0;i<count;i++){
   const a=tau*i/count,b=radius*(.91+.045*Math.cos(8*a))
   lit(row===1?tone:0xffe6ab,x+b*Math.sin(a),y-.07,z+b*Math.cos(a),.11,.095,.11,0,a)
  }
 }
}

// All sixteen cabinets share the same screen texture and draw call.
function cabinets(kit,fixtures){
 const {box,lit,tube,scene}=kit
 const map=texture(256,320,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#062136');g.addColorStop(.58,'#047669');g.addColorStop(1,'#101124')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.textAlign='center';c.fillStyle='#ffde97';c.font='bold 34px Georgia';c.fillText('AURELIA',128,55)
  for(let i=0;i<3;i++){
   c.fillStyle='#ffeaca';c.fillRect(14+i*78,84,72,148)
   c.fillStyle=i===1?'#ba304d':'#137469';c.font='bold 78px Georgia';c.fillText(['♦','7','♣'][i],50+i*78,181)
  }
  for(let i=0;i<9;i++){c.fillStyle='#f0b955';c.fillRect(27+i*23,267,16,5)}
 })
 const screens=new T.InstancedMesh(new T.PlaneGeometry(.86,1.04),new T.MeshBasicMaterial({map}),fixtures.length)
 for(const [i,{x,z}] of fixtures.entries()){
  const s=Math.sign(x),rim=[0x4becff,0xff6694,0xffcb61,0x68f9d5][i%4]
  const u=s*6.97
  box(ink,u,1.17,z,.92,2.34,1.13)
  box(ink,u-s*.22,.91,z,1.23,.26,1.13)
  for(const k of [-1,1]){
   lit(rim,u-s*.475,1.69,z+k*.48,.04,1.25,.042)
   lit(rim,u-s*.849,.91,z+k*.48,.032,.18,.04)
  }
  screens.setMatrixAt(i,new T.Matrix4().makeRotationY(-s*Math.PI/2).setPosition(u-s*.475,1.68,z))
  lit(gold,u-s*.5,2.31,z,.06,.052,.99)
  for(let j=0;j<5;j++)lit(j===2?gold:rim,u-s*.68,1.054,z-.31+j*.155,.09,.032,.09)
  tube(ink,x-s*.6,.035,z,.57,.07,.57)
  tube(brass,x-s*.6,.36,z,.11,.68,.11)
  tube(burgundy,x-s*.6,.69,z,.62,.14,.62)
  box(burgundy,x-s*.88,.96,z,.13,.61,.54)
  box(brass,x-s*.88,1.21,z,.15,.035,.56)
 }
 scene.add(screens)
}

export function casinoRoom(room){
 const kit=interior(0xffd69f),{scene,box,lit,tube,sign}=kit
 const {width:w,length:l}=room
 rug(scene,room)
 box(0xe3bc8c,0,4.29,l/2,2*w,.2,l)
 for(const s of [-1,1]){
  box(0x653f3c,s*(w+.07),2.1,l/2,.14,4.2,l)
  box(0x31212a,0,2.1,(1+s)*l/2+s*.07,w*2,4.2,.14)
  for(let i=0;i<12;i++){
   const x=(i-5.5)*1.25,z=s>0?l:0
   box(0x774439,x,1.95,z-s*.04,1.17,3.8,.08)
   lit(0xeabb76,x-.58,1.96,z-s*.09,.018,3.8,.04)
  }
  for(let j=1;j<12;j++)lit(0xffda86,s*5.7,4.13,j*1.41,.2,.08,.2)
  box(0x201c24,s*.81,1.4,.15,1.62,2.8,.12)
  lit(gold,s*.81,2.77,.23,1.6,.03,.055)
  box(brass,s*.14,1.31,.27,.055,.6,.1)
  box(0x35222f,s*7.04,2.82,l/2,1.08,.72,l)
  for(const y of [2.54,3.12])lit(gold,s*6.49,y,l/2,.04,.055,l)
  for(const z of [4,8.5,13])lamps(kit,s*3.99,z,1.32,s>0?0xff89b6:0x61dfe6)
 }
 for(const z of [4,9,14])lamps(kit,0,z,z===9?2.45:1.75,0x42ffb2)
 sign('←   EXIT   /   ИЗХОД',0,3.2,.17,3.14,.55,0,'#155448')
 box(ink,0,2.49,l-.2,8.6,2.16,.22)
 sign('A U R E L I A',0,2.54,l-.335,7.3,1.56,Math.PI,'#171323','#ffda86')
 for(const y of [1.46,3.52])lit(gold,0,y,l-.33,8.66,.047,.061)
 for(const f of room.fixtures){
  if(f.type==='desk'){
   box(ink,0,.54,f.z,f.w,1.08,f.d)
   box(brass,0,1.11,f.z,f.w,.09,f.d)
   for(let i=-16;i<=16;i++)box(brass,i*.224,.54,f.z-.63,.046,.83,.03)
  }
  if(f.type==='wheel'){
   tube(ink,0,.48,f.z,2.9,.96,2.9)
   tube(brass,0,.92,f.z,3.76,.18,3.76)
   tube(0x0b7056,0,1.035,f.z,3.65,.066,3.65)
   for(let i=0;i<37;i++){
    const a=i/37*tau
    box(i===0?0x43b795:i%2?ink:0xb62b32,1.12*Math.sin(a),1.08,f.z+1.12*Math.cos(a),.17,.04,.38,0,a)
   }
   tube(brass,0,1.09,f.z,1.88,.08,1.88)
   tube(ink,0,1.15,f.z,1.73,.085,1.73)
   tube(gold,0,1.31,f.z,.22,.35,.22)
   box(gold,0,1.45,f.z,.8,.053,.065)
  }
 }
 cabinets(kit,room.fixtures.filter(f=>f.type==='cabinet'))
 kit.end()
 return {scene,doors:[]}
}
