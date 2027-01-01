import * as T from '../wreckshift/vendor/three.module.min.js'
import {batch,walker} from './indoor-kit.js?v=motors21'
import {axis,run,rise,gate,booth,hallLength,beltSpeed} from './metro.js?v=morning1'
import {clamp} from './world.js'

// One continuous walkable space from the threshold to the tracks.
// Positive local v always points out towards the street, on either end.
import {paving,rounded,finish} from './finishes.js?v=motors21'
const pi=Math.PI,brass=0xe6b94c,stone=0xc9c5b9,metal=0xa9b8bf,ink=0x203342
export function entranceHall(kit,station,style,exit){
 const {scene,box,lit,sign,glass,tube,grid,stone:slab,steel}=kit
 const s=exit.sign,Z=v=>s*(station.edge+v),X=u=>axis+u
 const inward=s>0?0:pi,back=inward+pi
 const Y=rise,roof=Y+3.86
 const ribs=station.name==='Сливница',lyulin=station.name==='Люлин'
 const accent=lyulin?0x684693:style.seat
 const hallFloor=new T.Group()
 hallFloor.position.y=Y;scene.add(hallFloor)
 paving(hallFloor,axis,0,Z((run+hallLength)/2),11.14,hallLength-run+.08,'hall',[
  ...Array.from({length:6},(_,i)=>({x:X((i-2.5)*1.5),z:Z(gate),w:.31,d:1.55})),
  ...[-1,1].map(side=>({x:X(side*3.92),z:Z(booth+1),w:3.24,d:5.25}))
 ])
 box(0x70685c,axis,Y-.26,Z((run+hallLength)/2),11.15,.49,hallLength-run)
 // High landing, low vestibule and a clear street sightline through the doors.
 box(0x343a3b,axis,roof+.07,Z(hallLength/2),11.36,.16,hallLength)
 if(!ribs)grid(lyulin?0x494549:0x8c9290,axis,roof-.046,Z(12),11.31,.1,24)
 else for(let i=0;i<32;i++)box(ribs?0xcbb58a:0x938e82,axis,roof-.047,Z(.38+i*.75),11.23,.093,.704)
 for(let i=-7;i<=7;i++)steel(0x4c4a49,X(i*.75),roof-.10,Z(12),.03,.08,24)
 for(const x of [-3.35,0,3.35])for(let i=0;i<8;i++){
  const z=Z(1.33+i*3)
  box(ink,X(x),roof-.13,z,1.34,.16,1.35)
  lit(0xfff9e3,X(x),roof-.233,z,1.21,.06,1.23)
  for(const a of [-.48,-.32,-.16,0,.16,.32,.48])box(0x929690,X(x)+a,roof-.274,z,.019,.02,1.23)
 }
 for(const side of [-1,1]){
  const x=X(side*5.65)
  box(0x444642,x,roof/2,Z(12),.2,roof,24)
  for(let i=0;i<24;i++)for(let row=0;row<9;row++){
   const y=.5+row*.96
   if(i>10&&y<Y)continue
   slab(lyulin?(i%2?0xa2a7af:0x969da4):stone,x-side*.1,y,Z(i+.5),.05,.947,.985)
  }
  for(let i=0;i<24;i+=2)steel(0x484742,x-side*.139,roof*.5,Z(i),.04,roof,.055)
  slab(0x474e51,X(side*3.54),Y+1.94,Z(hallLength-.07),4,3.88,.18)
  slab(0x858783,X(side*4.77),Y/2,Z(run/2),1.26,Y,run)
  box(0x647177,X(side*4.77),Y/2+1.05,Z(run/2),1.29,.17,run)
  slab(0xb9c2c1,X(side*4.34),Y+1.88,Z(run),2.37,3.69,.13)
  // Ticket counter with granite plinth, glass, till and a lit fare display.
  const k=X(side*3.92)
  slab(0x646467,k,Y+2.6,Z(booth+1),3.12,.52,4.91)
  slab(0x646467,k,Y+1.7,Z(booth+2.46),3.12,1.42,2.01)
  slab(0x646467,k,Y+1.7,Z(booth-1.42),3.12,1.42,.09)
  slab(0x868988,k,Y+.53,Z(booth+1),3.24,1.06,5)
  for(let i=0;i<4;i++)slab(0x919598,X(side*2.28),Y+.53,Z(booth-.76+i*1.29),.021,.98,1.24)
  const pane=X(side*2.295)
  lit(0xe4ddbb,X(side*4.32),Y+1.75,Z(booth),.055,1.28,2.97)
  glass(0xa9dfef,pane-side*.14,Y+1.86,Z(booth),.08,1.47,3)
  for(const j of [-1,1])box(metal,pane-side*.152,Y+1.8,Z(booth+j*1.44),.06,1.52,.083)
  box(0x303636,pane,Y+1.07,Z(booth),.49,.11,3.31)
  box(ink,pane-side*.08,Y+1.24,Z(booth-.61),.3,.24,.63)
  lit(0x7affbb,pane-side*.247,Y+1.28,Z(booth-.61),.02,.105,.4)
  sign('КАСА    /    TICKETS',X(side*2.24),Y+2.58,Z(booth),3.38,.54,-side*pi/2,'#0e4770')
  sign('БИЛЕТИ',k,Y+2.55,Z(booth+3.51),2.76,.49,inward,'#145886')
  for(const j of [-1,1]){
   const x=X(side*(3.25+j*.52))
   steel(0x41678d,x,Y+1.07,Z(booth+3.57),.88,2.13,.37)
   box(ink,x,Y+1.42,Z(booth+3.765),.7,.64,.04)
   lit(0xd3e0d9,x,Y+1.42,Z(booth+3.79),.59,.48,.02)
   sign('ИЗБЕРИ БИЛЕТ',x,Y+1.6,Z(booth+3.809),.54,.086,inward,'#16476b')
   for(const a of [-.1,0,.1])lit(0x3f7b95,x,Y+1.367+a,Z(booth+3.806),.5,.07,.012)
   steel(0xb8b3a5,x+.21,Y+.98,Z(booth+3.787),.11,.16,.07)
   box(ink,x,Y+.76,Z(booth+3.79),.51,.072,.05)
  }
  // Accessible bypass rail and the bank of turnstiles.
  for(let j=0;j<=4;j++)tube(accent,X(side*(3.75+j*.44)),Y+.49,Z(gate),.052,.98,.052)
  for(const h of [.42,.97])box(accent,X(side*4.6),Y+h,Z(gate),1.85,.06,.062)
 }
 // Cashiers sit inside recessed service windows, behind the counter.
 const clerk=walker(32)
 const barriers=[]
 const housing=batch(scene,finish('steel'),rounded(.09))
 for(let i=0;i<6;i++){
  const u=(i-2.5)*1.5,x=X(u)
  box(0x444c4d,x,Y+.105,Z(gate),.34,.21,1.54)
  housing(metal,x,Y+.55,Z(gate),.3,.98,1.56)
  box(0x273337,x,Y+1.04,Z(gate),.33,.16,1.6)
  for(const dir of [-1,1]){
   lit(0x7bffb5,x,Y+.92,Z(gate+dir*.795),.18,.083,.026)
   housing(0x365977,x,Y+1.27,Z(gate+dir*.57),.28,.32,.13)
   lit(0x79f6ae,x,Y+1.29,Z(gate+dir*.65),.21,.14,.026)
  }
  if(i===5)continue
  const arm=new T.Group();scene.add(arm)
  arm.position.set(x+.15,Y+.76,Z(gate))
  const bar=batch(arm,finish('steel'),new T.CylinderGeometry(.5,.5,1,16))
  bar(metal,.55,0,0,.055,1.1,.055,pi/2)
  bar(brass,.94,0,0,.057,.25,.057,pi/2)
  bar.end()
  barriers.push({arm,x:x+.75})
 }
 housing.end()
 for(const side of [-1,1])for(let i=0;i<21;i++){
  box(i%2?0xa38d4c:0xe5c061,X(side*.82),Y+.009,Z(run+.24+i*.627),.128,.014,.61)
 }
 // Curved handrail returns and black comb-edged aluminium steps.
 const teeth=32,pitch=run/teeth,step=Y/teeth
 const conveyor=new T.Group();scene.add(conveyor)
 const treads=batch(conveyor)
 for(let i=0;i<teeth;i++){
  const v=(i+.5)*pitch,h=(i+1)*step
  treads(0x4c555a,axis,h-.105,Z(v),2.46,.21,pitch)
  treads(0xedbc42,axis,h+.003,Z(v-pitch*.42),2.43,.008,.035)
  for(let j=-13;j<=13;j++)treads(0x889299,X(j*.088),h+.002,Z(v),.018,.006,pitch*.78)
  for(const side of [-1,1]){
   slab(i%2?0xbcb8ad:0xc9c5ba,X(side*2.85),h/2,Z(v),2.69,h,pitch+.001)
   box(0x545450,X(side*2.85),h+.004,Z(v-.13),2.64,.008,.04)
   if(i%4===0)box(metal,X(side*4.12),h+.45,Z(v),.052,.9,.052)
  }
 }
 treads.end()
 const slope=Math.atan2(Y,run)
 for(const side of [-1,1]){
  const trim=X(side*1.39)
  for(const [x,h,d,c] of [[trim,.38,.16,metal],[trim,1,.173,0x151d23],[X(side*4.12),1,.067,metal]]){
   steel(c,x,Y/2+h,Z(run/2),Math.hypot(run,Y),h<.5?1.06:.089,d,slope,-s*pi/2)
  }
  for(const v of [0,run]){
   const y=v?Y:0
   box(0x22292c,trim,y+.46,Z(v),.31,.91,.38)
   lit(0x56ec9f,trim,y+.77,Z(v),.324,.11,.408)
   box(0xfbc44b,X(side*2.85),y+.024,Z(v),2.51,.03,.13)
  }
 }
 // Original geometric frieze and direction bands above the inclined opening.
 {
  const v=17.1
  box(ink,axis,Y+2.79,Z(v),5.08,.65,.14)
  for(const x of [-2,2])box(metal,X(x),Y+3.31,Z(v),.05,.71,.05)
  sign('M1  M4    ·    ВЛАКОВЕ   ↓',axis,Y+2.79,Z(v+.079),5,.59,inward,'#105282')
  sign('↑  ИЗХОДИ   '+exit.label,axis,Y+2.79,Z(v-.079),5,.59,back,'#f8cb53','#182435')
 }
 sign('ПОДЛЕЗ   ·   '+exit.label,axis,Y+2.84,Z(hallLength-.2),4.56,.54,back,'#ffca4b','#152338')
 const cross=exit.paths[0]
 for(const side of [-1,1]){
  const d=side*s>0?cross.a:cross.b
  sign((s*side>0?'←  ':'')+d.label+(s*side<0?'  →':''),X(side*3.57),Y+2.12,Z(hallLength-.177),3.45,.53,back)
  if(d.street)sign(d.street,X(side*3.57),Y+1.66,Z(hallLength-.177),3.45,.39,back,'#f3d170','#14293b')
 }
 // A visible continuation into the public passage rather than a black wall.
 slab(stone,axis,Y-.12,Z(25.5),4,.24,3.2)
 slab(0x8c928b,axis,Y+1.61,Z(27),4.6,3.23,.12)
 box(0x363f42,axis,Y+3.22,Z(25.5),5,.09,3.1)
 sign('←   ПОДЛЕЗ   →',axis,Y+1.65,Z(26.9),3.21,.45,back)
 let shift=0,last=0
 return (hall,t,reduced)=>{
  const d=(hall.z*s-station.edge),dir=d<run/2?1:-1
  const speed=hall.belt&&d>=0&&d<=run?hall.belt:dir
  shift=(shift+(reduced?0:speed)*beltSpeed*Math.min(.08,t-last)+pitch)%pitch;last=t
  conveyor.position.set(0,(shift-pitch*.5)*Y/run,s*(shift-pitch*.5))
  for(const {arm,x} of barriers){
   const open=clamp((2.30-Math.abs(d-gate))*1.07,0,1)*clamp((1.22-Math.abs(hall.x-x))*2,0,1)
   arm.rotation.y=s*open*pi*.47
  }
  clerk(scene,X(2.73),Y-.04,Z(booth),-pi/2,reduced?0:t,0,Math.abs(d-booth)<23)
 }
}
