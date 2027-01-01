import {transitFinish} from './transit-finish.js?v=life52'
import {seatFit} from './boarding.js?v=ride40'
import {roadModel,roadScale,fitRoadCar,skin} from './road-cars.js?v=ride40'
import {backgroundCar,carFinish} from './body-finish.js?v=life52'
import {collisionShell} from './bodywork.js?v=motors21'
import {doorway,blade} from './coachwork.js?v=real1'
import * as T from '../wreckshift/vendor/three.module.min.js'

import {models} from './motorpool.js?v=city20'
import {fitBody,cityBus,passengerCar,variant,profiles} from './fleet.js?v=life52'

// Metres, ground pivot, nose towards local +Z. One shared atlas for the fleet.
const paint = -1, ivory = 0xfff0cc, trim = 0x243344, tyre = 0x171f2a, chrome = 0xb9c6c7
const orange = 0xee5824, white = 0xffffff, sides = [-1,1]
const art = {
 plain:[1860,886,32,32], enamel:[1948,886,32,32], metal:[1860,960,32,32], rubber:[1948,960,32,32], glass:[24,8,400,200], driver:[432,8,400,200], side:[840,8,240,200],
 riders:[1088,8,384,200], mark:[16,236,756,320], windscreen:[780,236,324,218], vine:[780,462,324,94], compass:[1112,236,320,320],
 board:[8,566,560,112], eight:[576,566,112,112], grille:[704,566,600,108],
 plate:[8,694,288,64], stop:[1312,566,256,108], light:[1576,566,256,108],
 cabin:[1840,686,200,170], cargo:[1480,8,296,200], label:[1784,8,256,160], wear:[1440,236,600,320]
}
function atlas() {
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1024
 // The packed surface map uses linear green for roughness, blue for metalness.
 // Reuse the artwork's exact UVs for deposits on the paint and fluted lamp lenses.
 function dataLayer(scale=.5){
  const layer=document.createElement('canvas')
  layer.width=2048*scale; layer.height=1024*scale
  const ctx=layer.getContext('2d')
  ctx.scale(scale,scale)
  return ctx
 }
 const c=canvas.getContext('2d'),surface=dataLayer(),lit=dataLayer()
 const finish=(r,m=0)=>'rgb(0,'+Math.round(255*r)+','+Math.round(255*m)+')'
 surface.fillStyle=finish(.75)
 surface.fillRect(0,0,2048,1024)
 lit.fillStyle='black'
 lit.fillRect(0,0,2048,1024)
 function surfacePanel(id,r,m,gutter=0){
  const [x,y,w,h]=art[id]
  surface.fillStyle=finish(r,m)
  surface.fillRect(x-gutter,y-gutter,w+gutter*2,h+gutter*2)
 }
 function panel([x,y,w,h],draw) {
  for(const ctx of [c,surface,lit]){
   ctx.save();ctx.translate(x,y)
   ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
  }
  draw(w,h); c.restore(); surface.restore(); lit.restore()
 }
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function poly(color,...points){
  c.beginPath()
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.closePath();c.fillStyle=color;c.fill()
 }
 function label(msg,x,y,color,font='bold 80px Arial'){
  c.textAlign='center';c.font=font;c.fillStyle=color;c.fillText(msg,x,y)
 }
 function compass(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  c.beginPath();c.arc(0,-18,107,0,2*Math.PI);c.fillStyle='#172e43';c.fill()
  poly('#172e43',-93,36,93,36,0,140)
  label('€',0,40,'#ffb32a','bold 166px Arial')
  c.restore()
 }
 rect(0,0,2048,1024,'#fff')
 surfacePanel('enamel',.295,.21,18)
 surfacePanel('metal',.23,.72,18)
 surfacePanel('rubber',.86,0,18)
 surfacePanel('vine',.32,.19,2)
 for(const id of ['glass','side','driver','riders','cargo','cabin','windscreen'])surfacePanel(id,.11,.08,3)
 for(const id of ['board','eight','stop','light'])surfacePanel(id,.19,.04,3)
 for(const id of ['mark','compass'])surfacePanel(id,.38,.07,3)
 surfacePanel('grille',.49,.62,3)
 surfacePanel('wear',.31,.2,3)
 panel(art.label,(w,h)=>{
  rect(0,0,w,h,'#fff8e6')
  label('LX   ↑↑',w/2,52,'#172436','bold 46px Arial')
  for(let i=12;i<w-10;i+=8)rect(i,69,2+(i*19%5),72,'#172436')
 })
 panel(art.wear,(w,h)=>{
  rect(0,0,w,h,'#fff')
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#ccbbab00');grad.addColorStop(.8,'#99745937');grad.addColorStop(1,'#614a36ae')
  rect(0,0,w,h,grad)
  const grime=surface.createLinearGradient(0,0,0,h)
  grime.addColorStop(0,finish(.31,.2));grime.addColorStop(.7,finish(.42,.12));grime.addColorStop(1,finish(.75))
  surface.fillStyle=grime;surface.fillRect(0,0,w,h)
  surface.fillStyle=finish(.87)
  let seed=127
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<2900;i++){
   const x=random(),j=random(),y=h*(1-j*j*(.33+Math.abs(x-.5)))
   const width=random()*7+1,height=random()*4+1
   rect(x*w,y,width,height,i%3?'#3e2d243d':'#fff2dc75')
   if(i%3)surface.fillRect(x*w,y,width,height)
  }
 })
 transitFinish(c,lit,art,panel,rect)
 for (const id of ['glass','driver','side','cargo'])panel(art[id],(w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#2d4d62');grad.addColorStop(.52,'#678995');grad.addColorStop(.54,'#436275');grad.addColorStop(1,'#193247')
  rect(0,0,w,h,grad)
  for(const x of [w*.23,w*.77]){
   rect(x-28,90,56,48,'#2e4050')
   rect(x-45,132,90,70,'#243444')
  }
  if(id==='cargo'){
   rect(0,62,w,124,'#1c344b')
   for(const [x,y,d] of [[22,83,98],[127,104,155],[67,133,126]]){
    rect(x,y,d,78,'#705348');rect(x+5,y+4,d-10,74,'#856344')
    rect(x+d*.5,y,13,78,'#bea882');rect(x+12,y+10,29,17,'#d9b88c')
   }
   rect(0,0,w,h,'#16334fa1')
   for(let j=25;j<h;j+=21)rect(0,j,w,1,'#e1d4ae69')
  }else if(id!=='glass')for(const x of [w*(id==='driver'?.74:.48)]){
   const skin='#e6a777',coat='#1f565e'
   rect(x-15,110,30,30,skin)
   poly(coat,x-54,200,x-44,143,x-18,127,x+18,127,x+40,143,x+55,200)
   poly(skin,x-29,66,x+28,66,x+28,108,x+15,123,x-15,123,x-29,108)
   poly('#272736',x-34,87,x-35,65,x-20,49,x+19,50,x+34,66,x+31,91,x+18,73,x-22,72)
   if(id==='driver'){
    rect(x-30,85,60,8,'#152c40')
    for(const dx of [-26,4])rect(x+dx,86,22,12,'#152c40')
   }
   if(id==='side'){
    rect(x+10,80,22,25,'#272736')
    rect(x+2,83,14,16,skin)
    rect(x-33,96,10,9,skin)
   }
   if(id==='driver'){
    c.beginPath();c.arc(x,188,30,0,Math.PI*2);c.strokeStyle='#20262e';c.lineWidth=8;c.stroke()
    for(const dx of [-36,22])rect(x+dx,163,14,21,skin)
   }
  }
  rect(0,176,w,25,'#253c51')
  rect(0,0,w,14,'#1d334976');rect(0,h-6,w,6,'#b6d9d65c')
 })
 panel(art.mark,(w,h)=>{
  c.scale(w/1088,1)
  rect(0,0,1088,h,'#fff0cc')
  compass(180,160,1.09)
  for(let i=0;i<3;i++)rect(16+i*10,120+34*i,72,16,'#172e43')
  label('ЛЮЛИН',712,168,'#172e43','italic 1000 169px Arial')
  label('C  I  T  Y',697,267,'#bb3e1a','italic 1000 90px Arial')
 })
 panel(art.compass,(w,h)=>{rect(0,0,w,h,'#fff0cc');compass(160,160,1)})
 for(const name of ['board','eight'])panel(art[name],(w,h)=>{
  rect(0,0,w,h,'#171c26')
  label('8',56,91,'#ffd265','bold 96px monospace')
  if(name==='board')label('ЛЮЛИН 5',331,84,'#ffb62f','bold 76px Arial')
  for(let x=0;x<w;x+=5)rect(x,0,1,h,'#171c2666')
  for(let y=0;y<h;y+=5)rect(0,y,w,1,'#171c2688')
  lit.drawImage(canvas,...art[name],0,0,w,h)
 })
 panel(art.grille,(w,h)=>{
  rect(0,0,w,h,'#13202d')
  for(let y=8;y<h;y+=16)rect(0,y,w,5,'#465160')
 })
 for(let n=0;n<24;n++)panel(plate(n),(w,h)=>{
  rect(0,0,w,h,'#f8f2d8');rect(0,0,27,h,'#2464c0')
  label('BG',14,54,'#fff','bold 16px Arial')
  label('LX '+String(1000+(n*741+2571)%9000)+' XP',158,49,'#192a38','bold 44px Arial')
 })
 function lamp(ctx,tail,braking=false){
  const w=256,h=108
  const glow=ctx.createRadialGradient(w/2,h/2,1,w/2,h/2,140)
  glow.addColorStop(0,tail?(braking?'#ff1915':'#b51009'):'#ffec96')
  glow.addColorStop(.76,tail?(braking?'#f00d06':'#8c0204'):'#fa9636')
  glow.addColorStop(1,tail?'#650502':'#92511a')
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
  for(let x=6;x<w;x+=12){
   ctx.fillStyle='#00000044';ctx.fillRect(x,0,3,h)
  }
  ctx.fillStyle=tail?(braking?'#ff3426':'#c8180a'):'#fffbc8'
  for(const y of [26,67])ctx.fillRect(10,y,w-20,12)
 }
 for (const id of ['stop','light'])panel(art[id],(w,h)=>{
  const tail=id==='stop'
  const shield=c.createLinearGradient(0,0,0,h)
  for(const [at,color] of (tail?[[0,'#65110c'],[.17,'#941a0f'],[.5,'#c32116'],[1,'#690704']]:
   [[0,'#434951'],[.23,'#c2cdd1'],[.5,'#52595e'],[.86,'#e2e4dc'],[1,'#888988']]))shield.addColorStop(at,color)
  rect(0,0,w,h,shield)
  if(tail){
   rect(8,21,w-16,26,'#bc6847')
   rect(9,24,80,20,'#d7c6ba')
   rect(8,48,w-16,6,'#4e0907')
   for(let y=5;y<h;y+=5)rect(0,y,w,1,'#27030377')
   for(let x=4;x<w;x+=7)rect(x,0,1,h,'#efe0d442')
  }else{
   for(const [x,r] of [[61,44],[157,41]]){
    const lens=c.createRadialGradient(x+5,57,1,x,54,r)
    for(const [at,tone] of [[0,'#f9f8e9'],[.15,'#443f38'],[.31,'#afafac'],[.55,'#343c42'],
     [.77,'#8e9aa1'],[.9,'#eff0eb'],[.97,'#2d3237'],[1,'#5b6267']])lens.addColorStop(at,tone)
    c.fillStyle=lens;c.beginPath();c.arc(x,54,r,0,Math.PI*2);c.fill()
    rect(x-20,28,34,4,'#fcfffab8')
   }
   rect(216,18,31,77,'#d68c3b9c')
   for(let x=1;x<w;x+=5)rect(x,0,1,h,'#e2ebe831')
   rect(0,7,w,9,'#e2ebe892')
  }
  surface.fillStyle=finish(.22,.16)
  surface.fillRect(0,0,w,h)
  lamp(lit,tail)
 })
 function texture(image,colorSpace=T.NoColorSpace){
  const map=new T.CanvasTexture(image)
  map.colorSpace=colorSpace
  map.anisotropy=2
  return map
 }
 // Reserve HDR headroom for braking. One small alternate emission mask
 // lets the rear lights change on every model without extra meshes or draws.
 lit.fillStyle='rgba(0,0,0,.39)'
 lit.fillRect(0,0,2048,1024)
 const stopping=dataLayer(.25)
 stopping.drawImage(lit.canvas,0,0,2048,1024)
 stopping.translate(art.stop[0],art.stop[1])
 lamp(stopping,true,true)
 const map=texture(canvas,T.SRGBColorSpace),packed=texture(surface.canvas)
 const emissiveMap=texture(lit.canvas,T.SRGBColorSpace)
 return {map,roughnessMap:packed,metalnessMap:packed,emissiveMap,brakeMap:texture(stopping.canvas,T.SRGBColorSpace)}
}
function plate(n){
 const [x,y,w,h]=art.plate
 return [x+n%6*304,y+Math.floor(n/6)*78,w,h]
}

// Batch the body, glazing, trim and lamps into one geometry.
function builder(){
 const pos=[],uv=[],rgb=[],ix=[],painted=[],plates=[],driver=[],panels=[],windshield={},tone=new T.Color()
 function quad(a,b,c,d,color,texture='plain',u0=0,u1=1){
  if(texture==='plain'){
   if(color===chrome)texture='metal'
   else if(color===paint||color===ivory||color===orange)texture='enamel'
   else if(color===tyre)texture='rubber'
  }
  const i=pos.length/3, [x,y,w,h]=art[texture]
  if(color===paint)painted.push(i)
  if(texture==='plate')plates.push(i)
  if(['driver','glass','side','stop','light'].includes(texture))panels.push({i,glass:texture!=='stop'&&texture!=='light'})
  if(texture==='driver'||texture==='side')driver.push(i)
  tone.setHex(color===paint?white:color)
  for(const p of [a,b,c,d]){pos.push(...p);rgb.push(tone.r,tone.g,tone.b)}
  const l=(x+2)/2048,r=(x+w-2)/2048,lo=1-(y+h-2)/1024,hi=1-(y+2)/1024
  const a0=l+(r-l)*u0,a1=l+(r-l)*u1
  uv.push(a0,lo,a1,lo,a1,hi,a0,hi)
  ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 function box(x,y,z,w,h,d,color){
  w/=2;h/=2;d/=2
  const p=(a,b,c)=>[x+w*a,y+h*b,z+d*c]
  for(const s of sides){
   quad(p(-s,-1,s),p(s,-1,s),p(s,1,s),p(-s,1,s),color)
   quad(p(s,-1,s),p(s,-1,-s),p(s,1,-s),p(s,1,s),color)
   quad(p(-1,s,s),p(1,s,s),p(1,s,-s),p(-1,s,-s),color)
  }
 }
 function beam(a,b,w,color){
  const u=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
  const v=new T.Vector3().crossVectors(u,Math.abs(u.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize().multiplyScalar(w/2)
  const l=new T.Vector3().crossVectors(u,v)
  const p=(o,j,k)=>new T.Vector3().fromArray(o).addScaledVector(v,j).addScaledVector(l,k).toArray()
  for(const s of sides){
   quad(p(b,-s,s),p(b,s,s),p(a,s,s),p(a,-s,s),color)
   quad(p(b,s,s),p(b,s,-s),p(a,s,-s),p(a,s,s),color)
  }
 }
 function shell(rows,color,opening){
  const rings=rows.map(([y,x,b,f,r])=>[[-x+r,y,f],[x-r,y,f],[x,y,f-r],[x,y,b+r],[x-r,y,b],[-x+r,y,b],[-x,y,b+r],[-x,y,f-r]])
  for(let j=1;j<rings.length;j++){
   const a=rings[j-1],b=rings[j]
   for(let i=0;i<8;i++){
    const k=(i+1)%8
    if(opening&&i===(opening.side>0?2:6))opening.split(a[i],a[k],b[k],b[i],opening.upper)
    else quad(a[i],a[k],b[k],b[i],color)
   }
  }
  if(opening&&!opening.upper)return
  const cap=rings.at(-1)
  for(let i=1;i<7;i+=2)quad(cap[0],cap[i],cap[i+1],cap[i+2],color)
 }
 function end(s,x,y,z,w,h,color,tex,dz=0,dw=0){
  if(tex==='driver')Object.assign(windshield,{y,z,slope:dz/h})
  const p=(j,k)=>[x+s*j*(w+k*dw)/2,y+k*h,z+k*dz]
  quad(p(-1,0),p(1,0),p(1,1),p(-1,1),color,tex)
 }
 function side(s,x,y,b,f,h,color,tex,dx=0,db=0,df=0){
  const p=(j,k)=>[s*(x+dx*k),y+k*h,j*s>0?f+k*df:b+k*db]
  quad(p(1,0),p(-1,0),p(-1,1),p(1,1),color,tex)
 }
 function finish(roundPaint=false){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  if(roundPaint)blendPanels(g.attributes.normal,pos,painted)
  return {g,painted,plates,driver,panels}
 }
 return {box,shell,side,end,beam,quad,finish,windshield}
}

// The atlas requires separate UVs per quad. Smooth only contiguous,
// similarly angled painted panels once per template, preserving creases.
function blendPanels(normal,pos,painted){
 const seams=new Map()
 for(const start of painted)for(let i=start;i<start+4;i++){
  const k=3*i,key=pos[k]+','+pos[k+1]+','+pos[k+2]
  if(!seams.has(key))seams.set(key,[])
  seams.get(key).push([i,new T.Vector3().fromBufferAttribute(normal,i)])
 }
 const sum=new T.Vector3()
 for(const seam of seams.values())if(seam.length>1)for(const [i,n] of seam){
  sum.copy(n)
  for(const [j,m] of seam)if(i!==j&&m.dot(n)>.58)sum.add(m)
  sum.normalize()
  normal.setXYZ(i,sum.x,sum.y,sum.z)
 }
}

function wheels(model,x,y,z,r,cheap,rail=false,faces=sides,style=''){
 const alloy=!rail&&r<=.352
 const spokes=style==='saloon'?8:style==='suv'?6:style==='tourer'||style==='taxi'?7:5
 const coach=r===.47
 const n=coach?(cheap?16:32):alloy?(cheap?12:style?spokes*(spokes>5?4:6):30):cheap?10:16,step=2*Math.PI/n
 for(const s of faces){
  const pt=(off,rad,i)=>[s*(x+off*r),y+r*rad*Math.cos(step*i),z+r*rad*Math.sin(step*i)]
  for(let i=0;i<n;i++){
   const j=i+s
   function ring(offset,r1,end,r2,color){
    model.quad(pt(offset,r1,i),pt(offset,r1,j),pt(end,r2,j),pt(end,r2,i),color)
   }
   if(alloy)ring(-.64,0,-.64,1,tyre)
   ring(-.64,1,-.12,1,tyre)
   if(alloy&&!cheap){
    ring(-.12,1,-.048,.972,0x1d1d1d)
    ring(-.048,.972,0,.91,0x212123)
   }else ring(-.12,1,0,.91,rail?chrome:0x24252a)
   ring(0,.91,0,.64,tyre)
   if(alloy){
    if(!cheap){
     ring(0,.64,.019,.607,0x899096)
     ring(.019,.607,.011,.578,chrome)
     ring(.011,.578,-.046,.525,0x161b22)
     ring(-.046,.525,-.044,.437,0x333237)
     ring(-.044,.437,-.044,.185,0x6a6865)
     ring(.048,.184,.048,.095,0x919195)
     ring(.048,.095,.048,0,0x25282c)
     if(style&&style!=='sedan'&&style!=='estate'){
      // Deep-dish alloy, polished lip and inset brake rotor. The number
      // and taper of the spokes follow the class of vehicle.
      if(i%(n/spokes)===0){
       const w=style==='hatch'?.98:style==='saloon'?.42:.652
       model.quad(pt(.021,.605,i-s*w),pt(.021,.605,i+s*w),
        pt(.053,.151,i+s*1.58),pt(.053,.151,i-s*1.58),0xadb3b4)
       model.quad(pt(.024,.598,i-s*w),pt(.024,.598,i-s*w*.63),
        pt(.057,.172,i-s*.65),pt(.057,.172,i-s*1.48),chrome)
      }
     }else if(i%6===0){
      for(const d of [-1,1]){
       const u=i+d*1.35
       model.quad(pt(.018,.606,u-s*.32),pt(.018,.606,u+s*.32),
        pt(.052,.15,i+d*.58+s*1.06),pt(.052,.15,i+d*.58-s*1.06),chrome)
      }
      ring(.054,.153,.054,.107,0x343338)
     }
     continue
    }
    ring(0,.64,.023,.562,0xacb5c3)
    ring(.013,.562,.013,0,0x293039)
    if(i%2===0){
     const u=s*.45
     model.quad(pt(.031,.58,i-u),pt(.031,.58,i+u),pt(.054,.109,i+u*1.7),pt(.054,.109,i-u*1.7),0xc9ccd1)
    }
    continue
   }
   if(coach){
    ring(0,.64,.023,.585,chrome)
    ring(.023,.585,-.044,.47,0x64676a)
    ring(-.044,.47,.018,.28,0x92979a)
    ring(.018,.28,.053,.204,chrome)
    ring(.053,.204,.053,0,0x78797b)
    if(i%(n/8)===0){
     const dot=(radius,half,depth,color)=>{
      const w=half/radius/step
      model.quad(pt(depth,radius+half,i-s*w),pt(depth,radius+half,i+s*w),
       pt(depth,radius-half,i+s*w),pt(depth,radius-half,i-s*w),color)
     }
     dot(.476,.051,-.017,0x262b30)
     if(!cheap)dot(.29,.027,.035,0x403f3c)
    }
    continue
   }
   ring(0,.64,.024,.51,chrome)
   ring(.024,.51,.024,0,cheap?0x8594a1:i%2?trim:chrome)
   if(!cheap)ring(.045,.22,.045,0,0x899aa3)
  }
 }
}
function wheelArch(model,x,y,z,r,half,cheap,rounded=false){
 // The inset chassis leaves space for each tyre. Bridge the cutouts with a lip.
 for(const s of sides){
  let back=-half
  for(const center of [-z,z]){
   const edge=center-r
   model.side(s,x,y,back,edge,r+.02,paint,'wear')
   for(let i=0;i<10;i++){
    const a=i*Math.PI/10,b=(i+1)*Math.PI/10
    const pt=(angle,rad)=>[s*x,y+rad*Math.sin(angle),center-rad*Math.cos(angle)]
    const p=pt(a,r),q=pt(b,r)
    const v=[p,q,[s*x,y+r+.02,q[2]],[s*x,y+r+.02,p[2]]]
    const strip=[pt(a,r-.032),pt(b,r-.032),q,p]
    if(s>0){v.reverse();strip.reverse()}
    model.quad(...v,paint)
    if(!cheap)model.quad(...strip,trim)
   }
   back=center+r
  }
  model.side(s,x,y,back,half,r+.02,paint,'wear')
  model.box(s*(x-.06),y,0,.115,.07,2*(z-r),trim)
 }
 model.box(0,y+.105,0,(x-.24)*2,.36,half*2,tyre)
 if(rounded)return
 for(const s of sides)model.box(0,y+r/2+.011,s*(half-.135),x*2-.005,r+.021,.28,paint)
}

function van(m,cheap){
 const {side,end,box,shell}=m
 wheelArch(m,.976,.365,1.461,.442,2.211,cheap)
 shell([[.826,.976,-2.318,2.313,.103],[1.195,.984,-2.32,2.312,.12],[1.276,.972,-2.31,2.295,.114]],paint)
 shell([[1.265,.977,-2.314,2.305,.118],[2.109,.937,-2.266,2.024,.131]],ivory)
 shell([[2.102,.967,-2.296,2.065,.123],[2.19,.952,-2.271,2.026,.149],[2.272,.836,-2.154,1.942,.168]],ivory)
 end(1,0,1.313,2.308,1.718,.739,trim,'plain',-.246,-.131)
 end(1,0,1.352,2.3,1.635,.663,white,'driver',-.221,-.13)
 end(-1,0,1.328,-2.329,1.625,.659,trim,'plain',.038,-.049)
 for(const s of sides){
  side(s,.991,1.317,.72,2.159,.733,trim,'plain',-.034,0,-.254)
  side(s,.993,1.355,.763,2.122,.657,white,s>0?'side':'glass',-.029,0,-.226)
  side(s,.991,1.307,-2.113,.576,.766,white,'mark',-.035)
  side(s,.989,1.207,-2.19,2.175,.032,0xe25d23)
  side(s,.989,.96,-2.19,2.175,.052,ivory)
  side(s,.994,.817,-.091,.23,.321,white,'compass')
  end(-1,s*.398,1.368,-2.336,.733,.569,white,'cargo',.033,-.009)
  end(-1,s*.831,.712,-2.352,.126,.055,ivory)
  box(0,.461,s*2.32,1.918,.167,.138,trim)
  box(0,.547,s*2.331,1.909,.059,.139,chrome)
  end(1,s*.675,.736,2.327,.319,.276,trim)
  end(1,s*.675,.768,2.334,.265,.211,white,'light')
  end(1,s*.683,1.054,2.327,.23,.069,0xff841f)
  end(-1,s*.831,.67,-2.344,.129,.428,white,'stop')
  end(-1,s*.831,.96,-2.351,.127,.097,0xff9f28)
  if(!cheap){
   box(s*.984,.869,.648,.021,.807,.016,trim)
   box(s*.996,1.09,.868,.04,.055,.186,trim)
   box(s*.997,1.09,.468,.04,.055,.186,trim)
   box(s*1.011,1.401,1.951,.24,.046,.048,trim)
   box(s*1.132,1.524,1.944,.154,.289,.115,trim)
   box(s*1.132,1.524,1.882,.122,.251,.014,chrome)
   box(s*.739,2.324,-.302,.069,.083,3.817,trim)
   for(const z of [-1.983,-.523,1.463])box(s*.739,2.269,z,.078,.115,.1,trim)
   box(0,2.359,s*.89-.517,1.66,.063,.071,chrome)
   m.beam([s*.695,1.392,2.311],[s*.049,1.429,2.3],.024,trim)
   m.beam([s*.758,1.35,-2.353],[s*.229,1.475,-2.353],.021,tyre)
   m.beam([s*.592,1.412,-2.361],[s*.084,1.464,-2.361],.016,tyre)
   box(s*.838,1.473,-2.303,.017,1.222,.031,0x635748)
   box(s*.892,.309,-1.943,.175,.332,.034,tyre)
   end(-1,s*.892,.181,-1.964,.156,.145,0x51545d,'wear')
   box(s*.569,.449,-2.399,.258,.049,.021,tyre)
   end(-1,s*.569,.436,-2.414,.201,.026,0xff5238)
   for(const [y,z] of [[1.222,-2.336],[1.874,-2.309]]){
    box(s*.831,y,z,.182,.056,.073,trim)
    box(s*.831,y,z-.012,.166,.037,.067,chrome)
    box(s*.864,y,z-.03,.042,.078,.043,chrome)
   }
   box(s*.513,1.168,-2.357,.204,.048,.045,chrome)
   box(s*.827,2.134,-2.297,.106,.043,.041,0xff9033)
   box(s*.742,2.37,-2.176,.059,.139,.071,chrome)
   for(const z of [-1.679,-.834,.043,.855,1.69])box(s*.984,.862,z,.023,.042,.109,0xffb039)
  }
 }
 end(1,0,.766,2.33,.795,.239,white,'grille')
 end(1,0,1.052,2.33,.184,.174,white,'compass')
 end(-1,0,.739,-2.341,.993,.301,white,'mark')
 end(-1,0,1.089,-2.346,1.424,.167,trim)
 end(-1,0,1.115,-2.35,.49,.108,white,'plate')
 end(1,0,.426,2.396,.49,.108,white,'plate')
 box(0,1.666,-2.336,.04,.839,.033,ivory)
 end(-1,0,2.047,-2.306,.478,.044,white,'stop')
 if(!cheap){
  end(-1,0,.582,-2.325,1.462,.224,paint,'wear')
  box(0,.381,-2.395,1.388,.052,.134,tyre)
  for(let i=-9;i<=9;i++)box(i*.071,.41,-2.42,.032,.011,.062,0x525864)
  box(0,2.39,-2.179,1.509,.048,.061,trim)
  box(0,2.362,-2.19,1.394,.027,.059,chrome)
  // The field van carries a roof survey rig, a sealed case and radio aerial.
  box(0,2.391,-.54,1.42,.056,2.42,trim)
  for(const x of [-.51,.51]){
   box(x,2.541,-1.07,.375,.264,.931,0x405366)
   box(x,2.668,-1.07,.39,.04,.96,chrome)
   for(const z of [-1.42,-.75])box(x,2.574,z,.414,.255,.041,tyre)
   m.beam([x,2.394,-.49],[0,2.864,.01],.045,chrome)
   m.beam([x,2.394,.529],[0,2.864,.01],.045,chrome)
  }
  m.beam([.62,2.406,-1.706],[.62,3.019,-1.88],.018,tyre)
  box(0,2.86,0,.409,.15,.38,trim)
  box(0,2.945,0,.425,.036,.394,0xffb839)
  box(0,3.055,0,.279,.184,.284,0x263e52)
  box(0,3.157,0,.291,.031,.298,chrome)
  for(const side of [-1,1])box(.142*side,3.046,0,.01,.095,.135,0x6291a4)
 }
}

function tram(m,cheap){
 const {side,end,box,shell,beam}=m
 box(0,.622,0,1.614,.602,11.19,tyre)
 shell([[.566,1.027,-5.88,5.88,.234],[.897,1.14,-6,6,.25],[1.542,1.166,-6,6,.246]],orange)
 shell([[1.542,1.166,-6,6,.246],[2.833,1.125,-5.791,5.791,.235],[3.047,1.023,-5.696,5.696,.24]],ivory)
 shell([[3.048,1.055,-5.725,5.725,.203],[3.173,.935,-5.61,5.61,.216]],chrome)
 box(0,3.257,.36,1.37,.166,3.927,0x69767b)
 box(0,3.248,-3.527,1.41,.2,2.24,0x9ca5a3)
 const windows=[-4.392,-3.036,-1.684,-.332,1.02,2.372,3.724,5.076]
 for(const s of sides){
  for(const [i,z] of windows.entries()){
   if(s===-1&&[0,3,6].includes(i)){
    box(-1.155,1.544,z,.044,2.232,1.249,trim)
    for (const d of sides){
     const u=z+d*.299
     side(s,1.189,.476,u-.277,u+.277,2.158,orange)
     side(s,1.194,1.015,u-.2,u+.2,1.497,white,'cabin')
     side(s,1.197,.698,u-.17,u+.17,.041,ivory)
    }
    box(-1.172,.442,z,.123,.056,1.239,chrome)
   }else{
    side(s,1.177,1.577,z-.65,z+.65,1.048,trim,'plain',-.033)
    side(s,1.184,1.621,z-.608,z+.608,.956,white,i===7?(s>0?'side':'glass'):i%3===1?'riders':'cabin',-.03)
    side(s,1.186,2.338,z-.613,z+.613,.039,0x203446,'plain',-.027)
    if(i===7)side(s,1.185,2.043,z-.564,z-.125,.419,white,'eight')
    if(!cheap){
     side(s,1.166,1.384,z-.665,z+.665,.066,ivory,'plain',.003)
     side(s,1.158,1.022,z-.665,z+.665,.023,0xb33e25,'plain',.003)
    }
   }
  }
  end(s,0,1.539,6.021*s,1.793,1.122,trim,'plain',-.183*s,-.072)
  end(s,0,1.588,6.021*s,1.696,1.013,white,s>0?'driver':'glass',-.159*s,-.079)
  end(s,0,2.673,5.84*s,1.478,.344,white,'board',-.086*s)
  box(0,.834,6.032*s,1.793,.152,.206,trim)
  box(0,.669,6.133*s,.409,.194,.265,tyre)
  end(s,0,1.052,6.028*s,.472,.231,white,'eight')
  for(const j of sides){
   end(s,j*.649,1.018,s*6.034,.34,.262,trim)
   end(s,j*.649,1.041,s*6.046,.28,.192,white,s>0?'light':'stop')
   if(!cheap){
    beam([j*.154,1.551,s*6.082],[j*.453,2.164,s*5.985],.026,trim)
    beam([j*.496,1.876,s*6.038],[j*.381,2.496,s*5.947],.035,tyre)
    box(j*.853,2.829,s*5.824,.092,.057,.063,0xffaf31)
    box(j*.634,.752,6.113*s,.304,.029,.03,chrome)
    end(s,j*.627,.621,5.917*s,.422,.186,orange,'wear',s*.074)
    box(s*1.17,.633,j*3.667,.021,.214,2.253,trim)
    box(j*.914,2.484,s*5.758,.902,.046,.071,trim)
    box(j*1.278,2.298,s*5.751,.112,.391,.174,trim)
    box(j*1.278,2.298,s*5.656,.082,.351,.026,chrome)
   }
  }
  const x=s*.375
  beam([x,3.286,-2.14],[x,4.225,-3.921],.078,trim)
  beam([x,4.225,-3.921],[x,5.27,-1.93],.059,trim)
  beam([x,3.286,-1.76],[x,4.225,-3.451],.044,trim)
  beam([x,4.225,-3.451],[x,5.27,-1.752],.043,trim)
 }
 box(0,4.204,-3.914,.948,.095,.105,trim)
 box(0,5.264,-1.88,1.578,.072,.317,trim)
 if(!cheap){
  for(let i=-8;i<=8;i++)box(0,3.349,.32+i*.177,1.302,.041,.067,trim)
  for(const s of sides){
   beam([s*.37,3.356,-1.933],[-s*.37,4.201,-3.859],.036,trim)
   beam([s*.763,5.261,-1.88],[s*.967,5.12,-1.88],.041,chrome)
   for(let i=0;i<5;i++)box(s*.369,3.336+i*.024,-2.09,.207,.014,.194,chrome)
  }
 }
}
const indicators=new Map()
let displayGeometry
export function busDisplay(model,route){
 const key=[route.id,route.number,route.terminal].join(':')
 if(!indicators.has(key)){
  const board=document.createElement('canvas')
  board.width=1024;board.height=176
  const p=board.getContext('2d')
  p.scale(2,2)
  p.fillStyle='#10171c';p.fillRect(0,0,512,88)
  p.fillStyle='#ffcb48';p.textAlign='center'
  p.font='bold 73px monospace';p.fillText(route.number,69,69,119)
  p.font='bold 49px Arial';p.fillText(route.terminal.toUpperCase().replace(' - УХО',''),320,60,361)
  p.fillStyle='#04080f77'
  for(let i=0;i<512;i+=5)p.fillRect(i,0,1.2,88)
  for(let i=0;i<88;i+=5)p.fillRect(0,i,512,1.2)
  const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  indicators.set(key,new T.MeshBasicMaterial({map,toneMapped:false}))
 }
 displayGeometry??=makeDisplayGeometry()
 model.add(new T.Mesh(displayGeometry,indicators.get(key)))
}
function makeDisplayGeometry(){
 // Front, rear and kerb-side destination displays in a single draw.
 const vertices=[],uv=[],indices=[]
 function display(x,y,z,w,yaw,tilt=0){
  const start=vertices.length/3,h=w*88/512
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const a=(u-.5)*w,b=(v-.5)*h,c=b*Math.sin(tilt)
   vertices.push(x+a*Math.cos(yaw)+c*Math.sin(yaw),y+b*Math.cos(tilt),z-a*Math.sin(yaw)+c*Math.cos(yaw))
   uv.push(u,v)
  }
  for(const i of [0,1,2,0,2,3])indices.push(start+i)
 }
 display(0,2.636,5.921,1.761,0,-.086)
 display(0,2.682,-5.985,1.791,Math.PI)
 display(-1.282,2.373,1.791,1.331,-Math.PI/2)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 return g
}
const templates=new Map(),finishes=new Map()
let body,brake,parked
function template(type,cheap,broken,raised,swing,stationary=false){
 const spec=cheap!==2&&roadModel(type)
 const key=[type,!!spec,stationary,cheap,broken,raised,swing].join(':')
 if(!templates.has(key)){
  if(cheap===2){
   const far=builder()
   backgroundCar(far,type,profiles[type])
   templates.set(key,far.finish(true))
   return templates.get(key)
  }
  const door=swing&&builder(),shell=builder()
  const m=swing&&!spec?doorway(shell,door,swing,broken):shell
  const bus=type==='bus'||type==='trolley'
  const [radius,width,axles]=bus?[.47,1.29,[-3.35,3.09]]:type==='tram'?[.358,.654,[-4.37,-2.99,2.99,4.37]]:
   type==='van'?[.365,.958,[-1.461,1.461]]:spec?[spec.wheel[0],spec.wheel[1],spec.wheel.slice(2)]:[.33,.896,[-1.31,1.31]]
  let pivots,arm
  if(bus)cityBus(m,type==='trolley',cheap)
  else if(type==='tram')tram(m,cheap)
  else if(type==='van')van(m,cheap)
  else{
   if(spec)fitRoadCar(m,door,spec,type,swing,broken,seatFit(type,spec))
   else passengerCar(m,type,cheap,wheelArch)
   const {y,z,slope}=m.windshield
   if(cheap){
    // The parked fleet draws a shared, single-piece body. Three strips
    // per side follow the angle of this model's windscreen, with a bright
    // edge on the blade. No extra meshes or per-frame updates.
    for(const s of sides){
     const point=(u,h)=>[s*(.655-u),y+h,z+.024+h*slope]
     const strip=(a,b,h,k,w,color)=>{
      const q=[point(a,h),point(b,k),point(b,k+w),point(a,h+w)]
      if(s>0)q.reverse()
      m.quad(...q,color)
     }
     const h=s>0?.108:.062
     strip(0,.4,.017,h,.023,0x29323a)
     strip(.165,.686,h-.025,h+.012,.032,0x101a24)
     strip(.165,.686,h+.007,h+.044,.011,0x96a6b0)
    }
   }else{
    pivots=sides.map(s=>{
     const h=s>0?.039:.009
     return [s*.655,y+h,z+.024+h*slope]
    })
    if(raised){
     const wiper=builder()
     blade(wiper,1,0,0,0,slope)
     arm=wiper.finish().g
    }else pivots.forEach((pivot,i)=>blade(m,sides[i],...pivot,slope))
   }
  }
  let wheel,front
  if(cheap||stationary)for(const z of axles)wheels(m,width,radius,z,radius,cheap,type==='tram',sides,spec?type:'')
  else {
   const axle=builder()
   wheels(axle,width,0,0,radius,false,type==='tram')
   wheel=axle.finish().g
   if(!bus&&type!=='tram')front=sides.map(side=>{
    const tyre=builder()
    wheels(tyre,.31*radius,0,0,radius,false,false,[side],spec?type:'')
    return {shape:tyre.finish().g,x:side*(width-.31*radius)}
   })
  }
  const roundPaint=!!models[type]
  let frame=m.finish(roundPaint),flap=door&&door.finish(roundPaint)
  if(spec){
   frame=skin(frame,cheap?spec.middle:spec.close,art,swing,broken)
   if(flap)flap=skin(flap,spec.close,art,swing,broken,true)
  }
  templates.set(key,{...frame,radius,axles,wheel,front,flap,hinge:m.hinge,pane:m.pane,pivots,arm})
 }
 return templates.get(key)
}
function finish(base,color,n,occupied){
 const {painted,plates,driver,g}=base
 if(!base.slots&&!painted.length&&!plates.length&&occupied)return g
 const out=new T.BufferGeometry()
 out.setIndex(g.index)
 for(const [key,attr] of Object.entries(g.attributes))out.setAttribute(key,attr)
 if(painted.length||base.slots){
  const rgb=g.attributes.color.clone(),tint=new T.Color(color)
  for(const start of painted)for(let i=start;i<start+4;i++)rgb.setXYZ(i,tint.r,tint.g,tint.b)
  if(base.slots)for(const i of base.slots)rgb.setXYZ(i,tint.r,tint.g,tint.b)
  out.setAttribute('color',rgb)
 }
 if(plates.length||!occupied){
  const uv=g.attributes.uv.clone(),[x,y]=plate(n)
  for(const start of plates)for(let i=start;i<start+4;i++){
   uv.setXY(i,uv.getX(i)+(x-art.plate[0])/2048,uv.getY(i)-(y-art.plate[1])/1024)
  }
  if(!occupied){
   const [u,v,w,h]=art.glass
   for(const i of driver){
    for(let k=0;k<4;k++)uv.setXY(i+k,(u+([1,2].includes(k)?w-2:2))/2048,1-(v+(k>=2?2:h-2))/1024)
   }
  }
  out.setAttribute('uv',uv)
 }
 out.boundingSphere=g.boundingSphere
 return out
}
function prepareMaterials(){
 if(!body){
  const {brakeMap,...maps}=atlas()
  body=new T.MeshStandardMaterial({...maps,vertexColors:true,metalness:1,roughness:1,
   emissive:0xffffff,emissiveIntensity:9.5})
  parked=body.clone();parked.emissiveIntensity=0
  brake=body.clone();brake.emissiveMap=brakeMap
  for(const m of [body,parked,brake])carFinish(m)
 }
}

export function vehicleSkin(type,number){
 return roadModel(type==='car'?variant(number):type)
}
function fit(root,style,spec){
 if(!spec)return fitBody(root,style)
 root.scale.set(...roadScale[style])
}

// A stationary car is one instance at each distance. Reuse the parked
// atlas and the actual roof profile, omitting all moving parts and rigs.
export function parkedBody(batch,color,tier){
 prepareMaterials()
 const style=variant(batch),root=new T.Group()
 if(style==='taxi')color=0xffc620
 const spec=tier&&roadModel(style)
 fit(root,style,spec)
 if(tier===1||spec){
  const base=template(style,tier===1,0,false,0,true)
  return {scale:root.scale,geometry:finish(base,color,batch%24,false),material:parked}
 }
 const m=builder()
 if(tier===0)backgroundCar(m,style,profiles[style])
 else{
  passengerCar(m,style,false,wheelArch)
  const {y,z,slope}=m.windshield
  for(const side of sides){
   const h=side>0?.039:.009
   blade(m,side,side*.655,y+h,z+.024+h*slope,slope)
  }
  for(const axle of [-1.31,1.31])wheels(m,.896,.33,axle,.33,false)
 }
 return {scale:root.scale,geometry:finish(m.finish(true),color,batch%24,false),material:parked}
}
export function createVehicle(type,color,number=1,cheap=false,broken=0,raised=false,swing=broken){
 prepareMaterials()
 if(type==='car')type=variant(number)
 if(type==='taxi')color=0xffc620
 const root=new T.Group(),base=template(type,cheap,broken,raised,swing)
 const spec=cheap!==2&&roadModel(type)
 fit(root,type,spec)
 root.userData.seatFit=seatFit(type,spec)
 function add(g){
  const mesh=new T.Mesh(g,body)
  mesh.castShadow=!cheap;mesh.receiveShadow=true
  root.add(mesh)
  return mesh
 }
 const n=Math.abs(number|0)%24
 const tint=color??(type==='van'?0xffad29:0xcb483a)
 function chassis(occupied){
  const key=[type,!!spec,cheap,type==='tram'?0:tint,type==='tram'?0:n,occupied,broken,raised,swing].join(':')
  if(!finishes.has(key))finishes.set(key,finish(base,tint,n,occupied))
  return finishes.get(key)
 }
 const frame=add(chassis(true))
 let flap,reshapeDoor
 if(base.flap){
  const key=['door',!!spec,type,cheap,tint,broken,swing].join(':')
  if(!finishes.has(key))finishes.set(key,finish(base.flap,tint,n,true))
  // Evaluate dents in the same coordinates on both sides of the seam.
  // Only the hinge transform moves the door out of the closed position.
  const hinge=new T.Group(),panel=finishes.get(key)
  hinge.position.set(...base.hinge)
  root.add(hinge)
  flap=add(panel)
  hinge.add(flap)
  flap.position.copy(hinge.position).negate()
  const dent=collisionShell(flap,base.flap,type)
  reshapeDoor=marks=>dent(panel,marks)
  root.userData.pane=base.pane
  root.userData.door=angle=>{hinge.rotation.y=-swing*angle}
 }
 if(base.arm){
  const arms=base.pivots.map((p,i)=>{
   const mesh=add(base.arm)
   mesh.position.set(...p)
   mesh.scale.x=sides[i]
   return mesh
  })
  root.userData.wipers=(first,second)=>{
   for(let i=0;i<arms.length;i++){
    const lift=i?second:first
    arms[i].rotation.set(.89*lift,0,-sides[i]*1.3*lift)
   }
  }
 }
 // Deform only this vehicle's shell. The shared fleet template stays intact.
 const reshape=collisionShell(frame,base,type)
 let lastMarks
 root.userData.damage=marks=>{
  if(lastMarks===marks)return
  lastMarks=marks
  reshape(chassis(running),marks)
  reshapeDoor?.(marks)
 }
 let running=true
 root.userData.setOccupied=occupied=>{
  running=occupied||type==='tram'
  frame.geometry=chassis(Boolean(occupied))
  if(lastMarks)lastMarks=undefined
  frame.material=running?body:parked
 }
 root.name=spec?.name||models[type]||'Lyulin '+type
 const axles=cheap?[]:base.axles.flatMap(z=>{
  if(base.front)return base.front.map(({shape,x})=>{
   const tyre=add(shape)
   tyre.position.set(x,base.radius,z)
   tyre.rotation.order='YXZ'
   return tyre
  })
  const rear=add(base.wheel)
  rear.position.set(0,base.radius,z)
  return [rear]
 })
 root.userData.tick=(distanceDelta,braking,steer=0,v)=>{
  const s=v?.springs
  for(const axle of axles)if(s){
   const wheel=s[(axle.position.z>0?0:2)+(axle.position.x>0?1:0)]
   axle.position.y=base.radius+wheel.road-v.lift+v.bumpPitch*axle.position.z-v.bumpRoll*axle.position.x
  }
  for(const axle of axles){
   axle.rotation.y=axle.position.z>0?steer:0
   axle.rotation.x=(axle.rotation.x+distanceDelta/base.radius)%(2*Math.PI)
  }
  frame.material=running?(braking?brake:v?.lights===false?parked:body):parked
  if(flap)flap.material=frame.material
 }
 return root
}
