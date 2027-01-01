import {interior,tileFloor} from './indoor-kit.js?v=motors21'
import {money,ids} from '../public-money/model.js'
import {euros} from './notebook.js?v=city4'
import {rand} from './world.js'

// Fictional apartment, precinct and clinic share the collision model of shops.
// Only saved public documents are shown on the board. Personal notes stay in
// the private phone view and out of any in-game screenshots.
export function roomAtHome(place){
 const flat=place.room==='flat'
 const width=4.8,length=9.6
 const fixtures=[
  {x:0,z:8.7,w:3.72,d:1.04},{x:4.01,z:5.54,w:1.22,d:3},
  {x:-4.24,z:3.51,w:1.13,d:4.4},{x:3.82,z:8.39,w:1.61,d:2.33},
  {x:-3.86,z:8.46,w:1.84,d:2.02}
 ]
 const gates=[{type:'exit',x:0,z:0,width:1.32},{type:'board',x:0,z:9.33,width:2}]
 return {kind:place.room,place,personal:true,floor:flat?3:0,width,length,fixtures,gates,x:0,z:3.65,look:0,yaw:0,speed:0}
}
export function suite(room){
 const {place}=room,flat=room.kind==='flat',police=room.kind==='station'
 const kit=interior(flat?0xffdda2:0xecf5ff)
 const {box:b,sign,lit,tube,scene}=kit
 const oak=flat?0x96623e:0x435166,cream=0xe7d5b6,ink=0x203446
 const paint=flat?0x98b4ae:police?0x839dbd:0x9cbcb8
 const rng=rand(38),pi=Math.PI
 tileFloor(scene,0,4.8,9.7,9.62,flat?[144,111,85]:[155,166,178],.58,room.fixtures)
 for(const x of [-4.86,4.86])b(cream,x,2.1,4.8,.14,4.22,9.75)
 for(const z of [-.08,9.68]){
  b(paint,0,2.1,z,9.8,4.2,.15)
  b(oak,0,.2,z,.2,.4,.2)
 }
 b(0xefeee8,0,4.25,4.8,9.82,.18,9.84)
 for(const x of [-3.2,0,3.2]){
  tube(ink,x,3.98,5,.026,.55,.026)
  tube(oak,x,3.64,5,.66,.29,.66)
  lit(0xffe6a3,x,3.48,5,.34,.06,.34)
 }
 b(oak,0,1.38,.04,1.75,2.73,.11)
 sign('КЪМ УЛИЦАТА',0,2.14,.11,1.46,.24,0)
 b(0xd0a250,.69,1.15,.12,.19,.04,.11)
 for(const x of [-3.34,3.34]){
  b(oak,x,2.23,9.54,2.47,2.34,.1)
  for(const s of [-1,1]){
   lit(place.dark?0x234268:0x8db8ce,x+s*.54,2.23,9.46,1.03,2.17,.07)
   for(let j=0;j<3;j++){
    const u=x+s*(.18+j*.34),h=.5+rng()*.78
    b(0x485c71,u,1.14+h*.5,9.39,.31,h,.08)
    for(let i=0;i<h*4-1;i++)lit(i%2?0x67788b:0xffda97,u,1.31+i*.25,9.34,.15,.084,.03)
   }
  }
  b(cream,x,1.07,9.37,2.65,.084,.49)
  b(oak,x,.51,8.7,2.02,1.06,1.22)
  b(cream,x,1.06,8.7,2.11,.07,1.27)
 }
 // A warm corkboard and personal desk. The coloured pins and figures match
 // the saved documents and their amounts. The empty board is still usable.
 b(0x502e20,0,2.17,9.44,4.17,2.62,.12)
 b(0xb57d4d,0,2.17,9.355,4.05,2.51,.05)
 sign(place.name,0,3.16,9.3,3.71,.38,pi,'#153346','#ffc956')
 if(flat){
  for(let i=0;i<6;i++){
   const k=place.info.clips[i],r=Object.hasOwn(ids,k)?ids[k]:null
   const x=(i%3-1)*1.31,y=2.57-Math.floor(i/3)*.827
   b(r?0xfff7dd:0xdfba81,x,y,9.29,1.17,.68,.052)
   const caption=r?(r.company||r.title).slice(0,20):['ПРЕВОДИ','ФАКТУРИ','АНЕКСИ','СРОКОВЕ','ОБЕКТИ','СИГНАЛИ'][i]
   sign(caption,x,y+.107,9.25,1.11,.168,pi,'#fcf1d6','#183948')
   if(r)sign(euros(r)==null?'Документ':money(euros(r)),x,y-.122,9.25,1.12,.194,pi,'#155455')
   else for(let j=0;j<2;j++)b(0x9e7956,x,y-.09-j*.092,9.25,.78-j*.125,.023,.02)
   b(r?0xc2523f:0x295666,x,y+.302,9.23,.075,.075,.03)
  }
 }else{
  sign(police?'ГЛОБИ И ПАРКИНГ':'МЕДИЦИНСКА ПОМОЩ',0,2.39,9.28,3.29,.48,pi,police?'#172d55':'#12574d')
  sign('ПРИЕМНА',0,1.75,9.29,2.45,.31,pi)
 }
 b(oak,0,.87,8.63,3.72,.142,1.06)
 for(const x of [-1.62,1.62])b(ink,x,.41,8.63,.19,.83,.94)
 b(ink,.52,1.22,8.73,1.03,.582,.098)
 lit(0x184961,.52,1.22,8.679,.94,.46,.02)
 for(let i=0;i<6;i++)lit(0x57d8c6,.18+i*.135,1.06+i*.022,8.662,.074,.068+i*.044,.014)
 b(ink,.54,.97,8.31,.86,.041,.272)
 for(let j=0;j<8;j++)b(j===7?0xeed590:0xfff9f2,-.81,.962+j*.02,8.54,.41,.019,.55,0,rng()*.4)
 tube(0xf1dfbc,-1.34,1.064,8.42,.19,.222,.19)
 tube(0x4d3021,-1.34,1.179,8.42,.173,.006,.173)
 b(0x25535e,4.01,.36,5.61,1.23,.72,3.1)
 b(0x35646a,4.43,.88,5.61,.39,.66,3.1)
 for(let i=0;i<3;i++)b(0xdca250,4.17,.91,4.6+i,.45,.48,.62,0,.14)
 for(let j=0;j<5;j++)b(oak,-4.2,.15+j*.56,3.54,1.03,.074,4.32)
 for(let j=0;j<4;j++)for(let i=0;i<26;i++){
  const h=.23+rng()*.246
  b([0x816349,0x293f4d,0x9f4e3e,0x3c5960,0xefa942][i*j%5],-4,.19+j*.56+h*.5,1.65+i*.147,.43,h,.13)
 }
 for(let i=0;i<9;i++)b(i%2?0x9c4638:0xe6b676,0,.013,5.75-i*.27,3.6,.02,.271)
 kit.end()
 return {scene,doors:[]}
}
