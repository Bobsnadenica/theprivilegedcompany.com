import * as T from '../wreckshift/vendor/three.module.min.js'
import {interior,tileFloor,batch} from './indoor-kit.js?v=motors21'
import {rand} from './world.js'

// The two public-market pins come from streetscape.json. Stalls, traders,
// produce, hours and dialogue are a fictional scene, not a trader directory.
export function arcade(place){
 const gates=[{type:'exit',x:0,z:0,width:1.55},{type:'vendor',x:0,z:15.28,width:2.05}]
 const fixtures=[{x:0,z:15.85,w:4.7,d:2.9}]
 for(const s of [-1,1])fixtures.push({x:s*4.65,z:9.2,w:3.74,d:15.7})
 return {kind:'bazaar',personal:true,width:6.5,length:17.2,place,gates,fixtures,x:0,z:3.48,look:0,yaw:0,speed:0}
}
export function courtyard(room){
 const kit=interior(),{box:b,tube,sign,scene}=kit
 const rng=rand(643)
 const fruit=batch(scene,new T.MeshLambertMaterial(),new T.IcosahedronGeometry(.5,0))
 const frame=0x284539,oat=0xffefcd,sky=room.place.dark?0x18283a:0xb5c9d7
 scene.background.setHex(sky)
 scene.fog.color.setHex(sky)
 tileFloor(scene,0,8.5,13.3,17.4,[144,142,133],.72,room.fixtures)
 for(const x of [-10.2,10.2]){
  for(let i=0;i<5;i++){
   const h=7+rng()*14,z=-2+5.5*i
   b(i%2?0xb7aca2:0xb9b8b2,x,h*.5,z,4,h,5.48)
   for(let j=0;j<h/3-1;j++){
    const u=Math.sign(x)*8.14,y=2.91+j*2.85
    for(const k of [-1,1])b(0x54606b,u,y,z+k*1.15,.18,1.42,1.8)
    b(0x9d8b73,u,y-.91,z,.29,.12,4.71)
   }
  }
 }
 for(const z of [-2,19.65]){
  b(0xbaad96,0,5.38,z,18,10.8,2)
  for(let row=0;row<3;row++)for(let i=-4;i<=4;i++)b(0x4d6370,i*1.9,2.4+row*3,z<0?-.95:18.58,1.26,1.6,.15)
 }
 b(frame,0,3.54,16.9,12.7,.58,.21)
 sign(room.place.name.toUpperCase(),0,3.51,16.76,4.99,.53,Math.PI)
 sign('ИЗХОД',0,2.74,.35,1.92,.34)
 const shades=[0xad4030,0x307e58,0xb97727,0x29627f]
 const products=[0xba2a14,0xf7911a,0x85a536,0x6a382f,0x924454,0xdeaf5b,0x397533,0xffdb43]
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const z=3.36+3.89*i,x=4.62*s,cloth=shades[(i+(s>0?1:0))%4]
  for(const d of [-1,1])for(const k of [-1,1])b(frame,x+k*1.52,1.38,z+d*1.79,.059,2.76,.054)
  for(let j=-5;j<=5;j++){
   const c=j%2?oat:cloth
   b(c,x,2.8,z+j*.351,3.86,.084,.359,s*.144)
   b(c,2.72*s,2.394,z+j*.351,.074,.31,.359)
  }
  b(0x9a7148,3.44*s,.445,z,1.17,.83,3.46)
  b(oat,3.44*s,.9,z,1.25,.1,3.58)
  sign(['ДОМАТИ','ЯБЪЛКИ','ЧУШКИ','КРУШИ'][i],2.65*s,2.16,z,1.69,.325,-s*Math.PI/2,'#315a38')
  for(let j=-1;j<2;j++){
   const u=z+j*1.117
   b(0x704126,3.4*s,1.05,u,.91,.221,1.078)
   for(let m=-2;m<=2;m++)for(let n=-2;n<=2;n++){
    const r=.132+rng()*.052
    const fx=3.4*s+m*.159,fz=u+n*.191,fy=1.179+rng()*.052
    fruit(products[(i*3+j+8)%8],fx,fy,fz,r,r*1.14,r,rng()*.52)
    if((n+m)%3===0)b(0x4c7621,fx,fy+.08,fz,.015,.045,.02,rng()-.5)
   }
  }
 }
 b(0x356956,0,.49,15.07,4.23,.99,1.13)
 b(oat,0,1.03,15.07,4.28,.13,1.16)
 sign('ПРИ МАЙСТОРА',0,.66,14.48,2.92,.43,Math.PI,'#763c28')
 for(let i=-3;i<=3;i++)fruit(0xcf8b36,i*.43,1.19,15.06,.39,.273,.69)
 fruit.end()
 kit.end()
 return {scene,doors:[]}
}
