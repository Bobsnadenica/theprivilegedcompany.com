import * as T from '../wreckshift/vendor/three.module.min.js'

// Driver's view. Parts are placed in camera space. The dashboard, wheel,
// glass and instruments each take a single draw, regardless of switch count.
const dark=0x141923,slate=0x303940,silver=0x9ca5aa,black=0x090d12
const pairs=[-1,1]
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))

function parts(){
 const points=[],colors=[],tint=new T.Color()
 function vertex(p,c,v){
  tint.setHex(c).multiplyScalar(v)
  points.push(...p);colors.push(tint.r,tint.g,tint.b)
 }
 function quad(a,b,c,d,hue,v=1,w=v){
  vertex(a,hue,v);vertex(b,hue,v);vertex(c,hue,w)
  vertex(c,hue,w);vertex(d,hue,w);vertex(a,hue,v)
 }
 function box(x,y,z,w,h,d,c){
  w/=2;h/=2;d/=2
  const p=(a,b,k)=>[x+w*a,y+h*b,z+d*k]
  quad(p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1),c,.47,.86)
  quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),c,1.3,1.15)
  for(const s of pairs)quad(p(s,-1,-1),p(s,-1,1),p(s,1,1),p(s,1,-1),c,.32,.6)
 }
 function tube(r,R,z,c,segments=56,span=2*Math.PI,start=0){
  // Chrome bezels, tactile stitching and soft grips, shaded round the rim.
  const n=10,p=(i,j)=>{
   const a=start+i*span/segments,t=2*Math.PI*j/n,d=r+R*Math.cos(t)
   return [d*Math.sin(a),d*Math.cos(a),z+R*Math.sin(t)]
  }
  for(let i=0;i<segments;i++)for(let j=0;j<n;j++){
   const shade=k=>.29+.76*Math.max(0,Math.cos(2*Math.PI*k/n)*Math.cos(start+i*span/segments)+.65*Math.sin(2*Math.PI*k/n))
   quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c,shade(j),shade(j+1))
  }
 }
 function disk(x,y,z,r,c){
  for(let i=0;i<24;i++){
   const pt=(j,k)=>[x+r*Math.cos(j*Math.PI/12)*k,y+r*Math.sin(j*Math.PI/12)*k,z]
   quad(pt(i,0),pt(i,1),pt(i+1,1),pt(i+1,0),c,.88)
  }
 }
 function mesh(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false,fog:false}))
 }
 return {box,quad,tube,disk,mesh}
}
function dashboard(type){
 const tram=type==='tram',accent=tram?0xff8c32:type==='van'?0xffba36:0x50c9d2
 const b=parts(),{box,quad,disk}=b
 // Upper pad, defroster and stitched two-tone fascia.
 quad([-2,-.44,-.48],[2,-.44,-.48],[2,-.407,-.785],[-2,-.407,-.785],0x38404a,.88,.38)
 box(0,-.541,-.547,4,.208,.133,dark)
 box(0,-.443,-.497,4,.014,.035,0x535f69)
 box(0,-.47,-.487,4,.007,.026,accent)
 for(const s of pairs){
  // Black windshield wipers resting at the base of the screen.
  const a=[s*.04,-.394,-.797],v=[s*.724,-.375,-.828]
  quad(a,v,[v[0],v[1]+.01,v[2]],[a[0],a[1]+.01,a[2]],0x11161b)
  quad([s*.162,-.416,-.774],[s*.377,-.387,-.81],[s*.385,-.376,-.81],[s*.18,-.413,-.774],0x252731)
  for(let i=0;i<15;i++)box(s*(.19+i*.019),-.413,-.689,.011,.014,.069,black)
  box(s*.414,-.439,-.48,.21,.115,.034,0x53616e)
  box(s*.414,-.438,-.468,.197,.104,.033,black)
  if(tram){
   for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){
    const x=s*(.414+i*.056),y=-.418-j*.046
    box(x,y,-.447,.05,.04,.016,0x293644)
    box(x,y,-.438,.04,.034,.012,i===0&&j===0?0xc74831:slate)
    box(x,y+.008,-.431,.02,.004,.002,i===1?0x4bd590:0xffc248)
   }
  }else{
   for(let j=0;j<6;j++)box(s*.414,-.475+j*.015,-.448,.187,.005,.012,0x56606a)
   for(let j=-1;j<2;j++)box(s*.414+j*.06,-.438,-.45,.006,.09,.009,slate)
   box(s*.392,-.44,-.441,.045,.02,.012,silver)
  }
 }
 if(!tram){
  box(.62,-.451,-.48,.16,.098,.047,black)
  box(.62,-.451,-.456,.117,.037,.005,dark)
  for(let i=0;i<10;i++)box(.575+i*.01,-.451,-.451,.006,.007+(1+Math.sin(i*2))*.006,.006,accent)
  for(const j of [-1,1])box(.62+j*.058,-.451,-.444,.024,.024,.016,silver)
 }
 // Recessed instrument hood and lip. Solid sloping shoulders blend into the pad.
 const outline=[[-.34,-.486],[-.273,-.352],[-.23,-.32],[-.197,-.312],[.197,-.312],[.23,-.32],[.273,-.352],[.34,-.486]]
 for(let i=1;i<outline.length;i++){
  const [x,y]=outline[i-1],[u,v]=outline[i]
  quad([x,y,-.553],[u,v,-.553],[u*.83,v*.45-.255,-.725],[x*.83,y*.45-.255,-.725],slate,.98,.44)
  quad([x,-.532,-.553],[u,-.532,-.553],[u,v,-.553],[x,y,-.553],0x1b2029,.12,.8)
  quad([x,y,-.548],[u,v,-.548],[u,v+.006,-.548],[x,y+.006,-.548],0x626b73)
 }
 const controller=parts()
 if(tram){
  controller.box(0,.068,0,.03,.18,.03,silver)
  controller.box(0,.163,0,.09,.075,.075,dark)
  controller.box(0,.176,0,.09,.009,.076,accent)
  controller.box(0,.202,0,.058,.013,.052,0xe62e25)
  box(-.242,-.431,-.455,.14,.065,.132,slate)
  box(-.242,-.398,-.455,.054,.005,.121,black)
  for(let k=0;k<8;k++)box(-.201,-.395,-.495+k*.013,.019,.005,.004,k>5?0xf6482c:0xe6e1d3)
 }else{
  controller.tube(.216,.019,0,0x2d3037)
  controller.tube(.216,.0201,0,accent,2,.056,-.028)
  for(let k=0;k<42;k++)controller.tube(.204,.0017,.015,0x958779,1,.069,k*Math.PI/21)
  for(const s of pairs){
   controller.quad([s*.038,.016,.004],[s*.182,.093,.003],[s*.207,.063,.003],[s*.052,-.026,.004],slate,1.3,.6)
   controller.quad([s*.064,.032,.009],[s*.176,.09,.009],[s*.173,.078,.009],[s*.064,.024,.009],silver,.85,.43)
   controller.box(s*.131,.046,.006,.059,.034,.014,black)
   for(let i=-1;i<=1;i++)controller.box(s*.131+i*.016,.047,.015,.006,.003,.003,0xe7d8bf)
  }
  controller.tube(.067,.009,.006,0x535963)
  controller.disk(0,0,.008,.068,0x242832)
  controller.disk(0,.004,.013,.026,silver)
  controller.disk(0,.004,.014,.023,type==='car'?0x0d3347:0x192031)
  controller.quad([-.014,.008,.018],[0,.016,.018],[.014,.008,.018],[0,.001,.018],accent)
  controller.quad([-.014,.006,.018],[-.002,-.001,.018],[-.002,-.011,.018],[-.014,-.005,.018],accent)
  controller.quad([.014,.006,.018],[.002,-.001,.018],[.002,-.011,.018],[.014,-.005,.018],accent)
 }
 return {shell:b.mesh(),moving:controller.mesh()}
}
function frame(){
 const b=parts()
 for(const s of pairs){
  // Taller screen in portrait mode, with the same clear central field.
  const strip=(a,z,c,t=.166)=>{
   b.quad([s*a,-.55,-.56],[s*z,-.55,-.56],[s*(z-t),.62,-.56],[s*(a-t),.62,-.56],c,.85,.43)
  }
  strip(.593,.613,0x0a0c12)
  strip(.613,.662,0x58626d)
  strip(.662,.89,0x1d2630)
  strip(.59,.594,0x9da1a1)
  b.box(s*.275,.522,-.539,.484,.033,.05,0x282e37)
 }
 b.box(0,.578,-.559,1.48,.128,.045,0x262b32)
 b.box(0,.516,-.555,1.22,.012,.04,0x0d141a)
 return b.mesh()
}
function instruments(){
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=128
 const ctx=canvas.getContext('2d')
 ctx.scale(.5,.5)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 // Keep small text sharp through the final compositing pass and skip rebuilding
 // a mip chain for each new speed reading.
 map.generateMipmaps=false
 map.minFilter=T.LinearFilter
 const panel=new T.Mesh(new T.PlaneGeometry(.384,.114),new T.MeshBasicMaterial({map,toneMapped:false,fog:false}))
 panel.position.set(0,-.375,-.547)
 const text=(x,y,n,col,size)=>{
  ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle=col;ctx.fillText(String(n),x,y)
 }
 function render(type,speed){
  const tram=type==='tram',kph=Math.round(Math.abs(speed)*3.6),accent=type==='car'?'#81edf2':'#ffb747'
  const gear=speed<-.05?'R':Math.abs(speed)<.05?'N':'D'
  const grad=ctx.createLinearGradient(0,0,0,256)
  grad.addColorStop(0,'#1d222b');grad.addColorStop(.4,'#080c15');grad.addColorStop(1,'#141e2c')
  ctx.fillStyle=grad;ctx.fillRect(0,0,768,256)
  function dial(x,value,max,tag){
   const angle=t=>Math.PI*(.73+1.54*t)
   function arc(r,a,b,w,col){
    ctx.beginPath();ctx.arc(x,128,r,angle(a),angle(b));ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()
   }
   arc(113,0,1,8,'#465769');arc(104,0,1,3,'#f1f5ef')
   arc(101,.82,1,8,'#ee5336')
   for(let i=0;i<=40;i++){
    const a=angle(i/40),large=i%5===0
    const px=r=>x+r*Math.cos(a),py=r=>128+r*Math.sin(a)
    ctx.beginPath();ctx.moveTo(px(large?84:94),py(large?84:94));ctx.lineTo(px(102),py(102))
    ctx.strokeStyle='#e7e5cd';ctx.lineWidth=large?4:2;ctx.stroke()
    if(large)text(px(69),py(69),Math.round(max*i/40),'#f4f4e3',19)
   }
   text(x,184,tag,accent,18)
   const a=angle(clamp(value/max,0,1))
   ctx.beginPath();ctx.moveTo(x,128);ctx.lineTo(x+89*Math.cos(a),128+89*Math.sin(a));ctx.lineWidth=6;ctx.strokeStyle='#ff623c';ctx.stroke()
   ctx.beginPath();ctx.arc(x,128,12,0,2*Math.PI);ctx.fillStyle='#8495a5';ctx.fill()
  }
  dial(129,kph,tram?80:160,'km/h')
  dial(639,tram?kph*.94:1+Math.min(5,kph*.093),tram?80:8,tram?'A':'×1000')
  text(384,39,tram?'08   ·   ЛЮЛИН':type==='van'?'LYULIN EXPRESS':'SPORT','#e1e9ed',23)
  text(369,128,kph,'#fffae5',116)
  text(454,134,gear,accent,32)
  text(384,210,'km/h',accent,26)
  for(const x of [268,481]){
   ctx.fillStyle='#6adebe';ctx.fillRect(x,88,16,6)
   ctx.fillStyle='#f6a235';ctx.fillRect(x,156,16,6)
  }
  map.needsUpdate=true
 }
 return {panel,render}
}


export function createCabin(camera){
 const root=new T.Group(),panelGroup=new T.Group(),rim=frame(),layouts=new Map()
 const {panel,render}=instruments()
 root.visible=false
 root.name='Driver cabin'
 root.add(panelGroup,rim);panelGroup.add(panel)
 camera.add(root)
 let active,steering=0,previous='',elapsed=0
 return function update(type,speed,steer,dt,aspect){
  root.visible=!!type
  if(!type)return
  const tram=type==='tram'
  if(type!==active){
   if(active){
    const old=layouts.get(active)
    panelGroup.remove(old.shell,old.moving)
   }
   if(!layouts.has(type))layouts.set(type,dashboard(type))
   const {shell,moving}=layouts.get(type)
   panelGroup.add(shell,moving)
   active=type
   steering=0
  }
  const scale=Math.tan(camera.fov*Math.PI/360)
  root.scale.set(scale,scale,1)
  rim.scale.x=aspect
  const dense=Math.min(1,aspect/.9)
  panelGroup.scale.set(dense,dense,1)
  // Vertical offset proportional to depth keeps the wheel aligned with the dials.
  panelGroup.matrixAutoUpdate=false
  panelGroup.updateMatrix()
  panelGroup.matrix.elements[9]=.63*(1-dense)
  elapsed+=dt
  const vibration=Math.sin(elapsed*27)*Math.min(.001,Math.abs(speed)*.00008)
  const {moving}=layouts.get(type)
  steering+=(steer-steering)*(1-Math.exp(-dt*9))
  if(tram){
   moving.position.set(-.242,-.507,-.42)
   moving.rotation.x=-.22-clamp(speed*.025,-.35,.35)
  }else{
   moving.position.set(0,-.445+vibration,-.423)
   moving.rotation.order='XYZ'
   moving.rotation.set(-.36,0,steering*.54)
  }
  const key=type+Math.round(Math.abs(speed)*3.6)+(Math.abs(speed)<.05?0:Math.sign(speed))
  if(key!==previous){render(type,speed);previous=key}
 }
}
