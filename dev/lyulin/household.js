import * as T from '../wreckshift/vendor/three.module.min.js'
import {texture,batch} from './indoor-kit.js?v=finish1'
import {rand} from './world.js'
import {TOP} from './residence.js?v=morning1'
import {finish,swatch} from './finishes.js?v=finish1'

// Woven runner with stepped diamonds, rows of hooked leaves and a wool nap.
// No external rug, product photos or resident possessions.
export function kilim({scene,box},plan,center,rug,trim){
 const map=texture(1536,1024,(c,W,H)=>{
  const navy='#172935',cream='#ead4aa',rust='#a45b3e',sage='#688278'
  const field='#'+new T.Color(rug).getHexString(),gold='#'+new T.Color(trim).getHexString()
  function diamond(x,y,r,ink){
   c.fillStyle=ink
   for(let j=-10;j<=10;j++){
    const step=r/10.5,h=(10.5-Math.abs(j))*step
    c.fillRect(x-h,y+(j-.5)*step,h*2,step+1)
   }
  }
  for(const [a,ink] of [[0,navy],[9,cream],[13,rust],[26,navy],[92,gold],[96,cream],[110,navy],[117,field]]){
   c.fillStyle=ink;c.fillRect(a,a,W-a*2,H-a*2)
  }
  for(let i=0;i<4;i++){
   const length=i%2?H:W
   c.save();c.translate(i===1||i===2?W:0,i>1?H:0);c.rotate(i*Math.PI/2)
   for(let j=60;j<length-32;j+=64){
    diamond(j,58,27,j%128===60?gold:cream)
    diamond(j,58,15,rust);diamond(j,58,7,navy)
    diamond(j+32,58,9,sage);diamond(j+32,104,5,navy)
   }
   c.restore()
  }
  for(const x of [345,768,1191]){
   const k=x===768?1.31:1
   for(const [r,ink] of [[224,navy],[206,cream],[190,field],[175,navy],[151,gold],[143,rust],[123,navy],[71,sage],[55,cream],[38,field],[19,navy]])diamond(x,512,r*k,ink)
   for(const a of [-1,1])for(const b of [-1,1]){
    diamond(x+53*a*k,512+53*b*k,27*k,cream)
    diamond(x+53*a*k,512+53*b*k,17*k,field)
    for(let i=0;i<5;i++){
     const u=x+a*(22+i*40),v=512+b*(337-37*i)
     diamond(u,v,31,navy);diamond(u,v,20,cream);diamond(u,v,10,rust)
    }
   }
  }
  for(const x of [134,555,981,1402])for(const y of [187,837]){
   for(const [r,ink] of [[58,navy],[41,cream],[31,rust],[14,navy]])diamond(x,y,r,ink)
  }
  for(const [,x,z,w,d] of plan.layout){
   c.fillStyle='#160f0995';c.shadowBlur=97;c.shadowColor='#080504'
   c.fillRect((.5+(x-w/2)/7)*W,(.5+(z-d/2-center)/4.62)*H,w*W/7,d*H/4.62)
  }
 })
 const mat=new T.MeshBasicMaterial({map})
 const fibre=swatch('cloth')
 mat.onBeforeCompile=shader=>{
  shader.uniforms.fibre=fibre
  shader.fragmentShader='uniform sampler2D fibre;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float yarn=texture2D(fibre,vMapUv*vec2(9.,6.)).r;
   float light=.48+.45*smoothstep(.15,.83,1.-vMapUv.y);
   outgoingLight*=vec3(1.,.945,.84)*clamp(1.+(yarn-.44)*3.2,.37,1.67)*light;
   #include <opaque_fragment>`)
 }
 const carpet=new T.Mesh(new T.PlaneGeometry(7,4.62),mat)
 carpet.rotation.x=-Math.PI*.5;carpet.position.set(0,TOP+.024,center);scene.add(carpet)
 const rng=rand(708)
 for(const s of [-1,1])for(let i=0;i<138;i++)box(0xcab889,s*3.54,TOP+.013,center-2.28+i*.033,.07+rng()*.07,.008,.021)
}

export function windows(kit,accent){
 const {scene,paint,wood,box,tube,steel}=kit,y=TOP
 const linen=finish('cloth',true)
 linen.side=T.DoubleSide
 const curtain=new T.PlaneGeometry(1,1,46,6)
 const attr=curtain.attributes.position
 for(let i=0;i<attr.count;i++){
  const x=attr.getX(i),v=attr.getY(i)
  attr.setXYZ(i,x*(1.07-v*.14),v,Math.sin(36*x+v*.35)*.067+Math.cos(9*x+v)*.026)
 }
 curtain.computeVertexNormals()
 // The front of the sill is at 20.36. Allow 9.3 cm for the deepest pleat.
 const rail=20.22
 const folds=batch(scene,linen,curtain)
 const voile=texture(256,512,(c,w,h)=>{
  const light=c.createLinearGradient(0,0,w,0)
  for(let i=0;i<=48;i++)light.addColorStop(i/48,'rgba(249,242,219,'+(.35+.23*Math.cos(i*Math.PI/6)+.093*Math.cos(i*Math.PI/3))+')')
  c.fillStyle=light;c.fillRect(0,0,w,h)
  c.fillStyle='#fff9e885'
  for(const j of [451,456,473,496,499])c.fillRect(0,j,w,2)
  for(let i=0;i<16;i++){
   c.beginPath();c.arc(8+i*16,467,4,0,Math.PI*2);c.fill()
  }
 })
 const veils=batch(scene,new T.MeshBasicMaterial({map:voile,transparent:true,side:T.DoubleSide,depthWrite:false}),new T.PlaneGeometry())
 for(const u of [-6.9,-3.39,3.39,6.9]){
  for(const k of [-1,0,1])paint(0xfffaf0,u+k*1.35,y+1.89,20.86,.066,2.29,.17)
  for(const k of [.8,2.53,3.02])paint(0xfff7e4,u,y+k,20.86,2.82,.076,.17)
  for(const k of [-1,1]){
   const x=u+.67*k
   for(const a of [-1,1]){
    box(0x584d43,x+a*.612,y+1.67,20.791,.012,1.66,.018)
    box(0x584d43,x,y+1.665+a*.82,20.791,1.23,.013,.018)
   }
   tube(0xfaf5e9,u+k*.054,y+1.6,20.742,.028,.157,.028)
   folds(accent,u+k*1.26,y+1.56,rail,.68,2.97,1)
   veils(0xfff9f1,u+k*.65,y+1.94,20.57,1.316,2.12,.1)
   for(let i=0;i<7;i++)tube(0x827668,u+k*(.98+i*.088),y+3.09,rail,.027,.093,.027)
  }
  wood(0xc59865,u,y+3.144,rail,3.13,.061,.061)
  paint(0xf3ebdb,u,y+.78,20.64,2.92,.1,.56)
  // Cast-iron radiator, valve, feed and return.
  for(const h of [.16,.616])tube(0xb2aaa0,u,y+h,20.68,.056,2.28,.056,Math.PI/2)
  for(let i=-9;i<=9;i++){
   paint(0xe4ddcd,u+i*.104,y+.387,20.66,.087,.55,.189)
   box(0xc5c1b6,u+i*.104,y+.63,20.631,.058,.032,.18)
  }
  steel(0xbfb9a5,u+1.068,y+.564,20.68,.126,.14,.118)
 }
 folds.end();veils.end()
}


// The pinned papers are illustrative headings and linework only. The actual
// evidence still opens in the desk UI, with its amounts and primary sources.
export function study(kit){
 const {scene,wood,box,steel,tube,lit}=kit
 const y=TOP
 function print(map,x,h,z,w,d){
  const sheet=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map}))
  sheet.position.set(x,y+h,z);sheet.rotation.y=Math.PI
  scene.add(sheet)
 }
 const papers=texture(1280,672,(c,w,h)=>{
  const random=rand(302)
  c.fillStyle='#775239';c.fillRect(0,0,w,h)
  for(let i=0;i<56000;i++){
   c.fillStyle=i%2?'#24181430':'#edd4a936'
   c.fillRect(random()*w,random()*h,random()*6,random()*4)
  }
  for(const [i,title] of ['ОБЕКТИ','ДОГОВОРИ','ПЛАЩАНИЯ','КАРТА','ПРОВЕРКА','БЕЛЕЖКИ','ИЗТОЧНИЦИ','АРХИВ'].entries()){
   const x=139+310*(i%4)+random()*23,b=163+312*Math.floor(i/4)
   c.save();c.translate(x,b);c.rotate((random()-.5)*.24)
   c.shadowColor='#250f06a8';c.shadowBlur=15;c.shadowOffsetY=9
   c.fillStyle=i===4||i===2?'#dec899':'#e5e2d5';c.fillRect(-104,-130,208,262)
   c.shadowColor='transparent'
   c.fillStyle='#49484a';c.font='bold 17px Arial';c.fillText(title,-81,-90)
   c.fillRect(-80,-78,158,3)
   if(i%3===0){
    c.fillStyle='#b4c5bd';c.fillRect(-79,-63,155,91)
    for(let j=0;j<10;j++){
     c.fillStyle=j%3?'#7b8986':'#b68369'
     c.fillRect(-70+(j%5)*30,-54+Math.floor(j/5)*41,12+random()*11,25)
    }
   }
   for(let j=i%3?0:8;j<14;j++){
    c.fillStyle=j%3?'#84857e':'#656462'
    c.fillRect(-79,j*12-59,78+random()*77,3)
   }
   c.fillStyle='#913029';c.beginPath();c.arc(0,-122,9,0,Math.PI*2);c.fill()
   c.fillStyle='#f9b89a';c.fillRect(-4,-128,5,4)
   c.restore()
  }
  for(let i=0;i<3;i++){
   c.fillStyle=['#d0a259','#ece093','#91b3a5'][i]
   c.fillRect(230+306*i,244+i*36,119,107)
   for(let j=0;j<4;j++){
    c.fillStyle='#555655'
    c.fillRect(241+306*i,268+i*36+14*j,49+random()*38,3)
   }
  }
 })
 wood(0x754830,0,y+2.27,20.78,3.04,1.56,.075)
 print(papers,0,2.27,20.726,2.94,1.46)
 const monitor=texture(768,432,(c,w,h)=>{
  c.fillStyle='#162435';c.fillRect(0,0,w,h)
  c.fillStyle='#b8d7dc';c.font='bold 30px Arial'
  c.fillText('Люлин в числа',39,58)
  for(let i=0;i<6;i++)c.fillRect(419+i*53,43,35,6)
  c.fillStyle='#273d53';c.fillRect(32,100,704,266)
  for(let i=0;i<5;i++){
   c.fillStyle='#43596b';c.fillRect(49,141+i*46,660,1)
  }
  for(let i=0;i<15;i++){
   const h=65+Math.sin(i*2.7)*31+i*6
   c.fillStyle=i===12?'#ffc878':'#6aa6a6'
   c.fillRect(65+42*i,321-h,29,h)
  }
  c.fillStyle='#638194';c.fillRect(0,394,w,38)
  for(let i=0;i<11;i++){c.fillStyle=i%2?'#ead590':'#b5dce1';c.fillRect(227+i*28,403,16,16)}
 })
 steel(0x272426,0,y+1.314,20.33,1.17,.688,.053)
 print(monitor,0,1.315,20.294,1.12,.634)
 steel(0x382f2a,0,y+.975,20.355,.14,.15,.091)
 steel(0x292a2b,0,y+.912,20.272,.519,.03,.24)
 box(0x2a2a27,-.11,y+.912,19.794,.72,.034,.235)
 for(let j=0;j<4;j++)for(let i=0;i<15;i++)box(j===0?0x605e58:0x454644,-.43+i*.046,y+.939,19.715+j*.049,.04,.021,.042)
 for(let i=0;i<6;i++)box(i%2?0xceb08d:0xf8efd8,1.07,y+.921+.025*i,20.13,.558,.024,.68,0,i*.05)
 // Adjustable reading lamp, pencil tin and document folders.
 tube(0x363836,-1.34,y+.935,20.37,.32,.067,.32)
 tube(0x424341,-1.379,y+1.274,20.37,.03,.69,.03,.129)
 tube(0x424341,-1.209,y+1.692,20.37,.027,.449,.027,-1.14)
 tube(0x41493e,-1.012,y+1.685,20.37,.306,.16,.306,.47)
 lit(0xffedb5,-.976,y+1.603,20.37,.265,.022,.256,.47)
 tube(0x815234,-.841,y+1.015,20.25,.158,.24,.158)
 for(let i=-2;i<3;i++)tube(i%2?0xc38f29:0x31464b,-.846+i*.027,y+1.173,20.25,.012,.22+i*.021,.012,-i*.16)
 wood(0x60412e,1.136,y+.078,20.17,.816,.156,.86)
 for(let j=0;j<3;j++){
  const h=y+.27+j*.242
  wood(0x966340,1.136,h,20.17,.867,.23,.915)
  steel(0x594330,1.136,h,19.682,.256,.041,.067)
 }
}

// Utility risers, wall-mounted meter boxes and neighbouring flats are
// shallow relief. Keep the playable landing and the lift shaft clear.
export function landings({paint,box,wood,steel,tube,sign,lit},H){
 for(let f=0;f<=3;f++){
  const y=f*H
  for(const a of [-4.56,-4.41]){
   tube(0xc5c1ae,a,y+H/2,.287,.091,H,.091)
   for(const h of [.3,1.34,2.87])tube(0x757770,a,y+h,.287,.126,.055,.126)
  }
  for(const a of [-3.02,4.78]){
   const w=a<0?3.62:7.09
   for(const h of [.062,1.358])paint(0x3e4f49,a,y+h,.179,w,h<1?.124:.043,.044)
   box(0xf1dfbe,a,y+2.98,.139,w,.053,.051)
  }
  for(let i=0;i<3;i++){
   const x=-3.729+i*.691
   steel(0x818682,x,y+1.73,.208,.666,.87,.113)
   steel(0xabb0a8,x,y+1.73,.277,.605,.793,.048)
   box(0x353c3e,x,y+1.834,.313,.283,.177,.019)
   lit(0xb7af8e,x,y+1.82,.33,.198,.083,.01)
   for(let j=0;j<4;j++)box(0x555755,x,y+1.47+j*.032,.31,.33,.012,.012)
   tube(0x444345,x+.219,y+1.676,.318,.04,.04,.04)
  }
  steel(0x92928a,-2.61,y+2.57,.156,.054,.795,.055)
  const x=-4.61
  wood(0x563c2b,x-.04,y+1.19,3.922,.158,2.395,1.341)
  wood(f%2?0x905638:0x876b55,x+.06,y+1.167,3.922,.07,2.29,1.167)
  for(const h of [.668,1.665])wood(0x67452e,x+.109,y+h,3.92,.025,.767,.888)
  steel(0xba935a,x+.171,y+1.028,3.57,.064,.043,.221)
  sign(f===3?'ЗВЪНЕЦ':f?'АП. '+(f*4-1):'МАЗЕ',x+.139,y+1.693,3.922,.501,.116,Math.PI/2,'#483426','#ffe3a9')
  box(0x544134,-4.126,y+.012,3.92,.694,.021,1.044)
  for(const side of [-1,1]){
   const z=side===1?7.731:4.381
   steel(0x555453,-1.546,y+1.28,z,.206,.375,.047)
   tube(0xc9bd93,-1.546,y+1.28,z+side*.041,.091,.052,.091,Math.PI/2,Math.PI/2)
  }
 }
}


// Light on the Vitosha foothills. Render once, with a different skyline per home.
export function entryway({scene,wood,box,steel,tube},side,rng,leaf,pot){
 const y=TOP
 wood(0x563526,side,y+.34,10.12,2.13,.68,.72)
 wood(0x966546,side,y+.694,10.12,2.19,.056,.78)
 for(let i=-1;i<=1;i++){
  const x=side+.693*i
  wood(0x885a40,x,y+.358,10.488,.676,.552,.04)
  steel(0xb69b6b,x,y+.559,10.54,.191,.026,.034)
  for(const s of [-1,1])steel(0xa4864f,x+s*.085,y+.559,10.52,.022,.028,.052)
 }
 const px=side+Math.sign(side)*.622
 pot(0x9c5e40,px,y+.865,10.21,.331,.289,.331)
 tube(0x4a3728,px,y+1.009,10.21,.344,.022,.344)
 for(let i=0;i<18;i++){
  const angle=i*2.4,a=.42+rng()*.97,h=.22+rng()*.15
  const spread=h*Math.sin(a)*.5
  leaf(i%2?0x527346:0x36592d,px+Math.cos(angle)*spread,y+1.022+.45*h*Math.cos(a),
   10.21-Math.sin(angle)*spread,.053,h,.111,-a,angle)
 }
 const map=texture(864,540,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h*.68)
  sky.addColorStop(0,'#677f95');sky.addColorStop(.58,'#ebc8a9');sky.addColorStop(1,'#ffb772')
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.fillStyle='#ffeed1';c.beginPath();c.arc(w*.648,h*.357,35,0,Math.PI*2);c.fill()
  for(const [i,tint] of ['#ad9290','#807782','#575c6c','#374855','#1a303c'].entries()){
   const phase=3*i+rng()
   let noise=0
   c.fillStyle=tint
   for(let x=0;x<w;x++){
    noise=.95*noise+3*(rng()-.5)
    const z=238+i*59+noise+51*Math.cos(.006*x+phase)+12*Math.cos(x*.033+phase)
    c.fillRect(x,z,1,h)
    if(i>1&&rng()<.23){
     const t=(i-1)*rng()*17
     for(let j=0;j<4;j++){
      const a=z-t+j*t*.206
      c.beginPath();c.moveTo(x,a);c.lineTo(x-t*.13,a+t*.44);c.lineTo(x+t*.13,a+t*.44);c.fill()
     }
    }
   }
  }
  for(let i=0;i<24000;i++){
   c.fillStyle=i&1?'#ffffff0d':'#291a180a'
   c.fillRect(rng()*w,rng()*h,2,2)
  }
 })
 wood(0x56392c,side,y+1.981,9.713,1.97,1.316,.092)
 box(0xe5d6b8,side,y+1.981,9.761,1.861,1.214,.013)
 const frame=new T.Mesh(new T.PlaneGeometry(1.686,1.054),new T.MeshBasicMaterial({map,color:0xdfd5c6}))
 frame.position.set(side,y+1.981,9.772);scene.add(frame)
}

export function library({wood,box},x,z,w,d,rng){
 const y=TOP,front=z+d*.5
 const covers=[0x3e5559,0xc0ad87,0x793627,0x524432,0x273b4a,0x757863,0x965333,0xd4c699]
 wood(0x412b20,x,y+1.3,z-d*.42,w,2.6,.083)
 for(const s of [-1,1])wood(0x885637,x+s*(w/2-.055),y+1.3,z,.11,2.6,d)
 for(let row=0;row<5;row++){
  const base=y+.126+row*.606
  wood(0x8c5836,x,base-.047,z,w-.19,.092,d)
  if(row===4)break
  let left=x-w/2+.116
  const end=x+w/2-.109
  for(let n=0;n<28&&left<end-.075;n++){
   const width=Math.min(.058+.087*rng(),end-left)
   const height=.313+.182*rng(),face=front-.036-.081*rng()
   const u=left+width/2
   box(covers[Math.floor(rng()*covers.length)],u,base+height*.5,face-.208,width-.005,height,.416)
   const gold=rng()<.5?0xc0a469:0xdbccba
   if(rng()<.76){
    for(const delta of [.029,.053,height-.057])box(gold,u,base+delta,face+.002,width*.83,.009,.006)
    box(gold,u,base+height*.58,face+.002,width*.49,.076,.006)
   }
   left+=width
  }
 }
}
