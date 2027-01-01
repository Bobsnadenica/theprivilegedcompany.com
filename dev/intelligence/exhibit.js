// Five original scientific illustrations. The still layers are painted once.
// Their sampled coordinates form a shared point field for each transition.
const TAU=Math.PI*2, W=720,H=586
const titles=['Artificial neuron','Neural network','Machine strategy','Protein structure','Mathematical proof']
const links=['artificial-neurons','backpropagation','deep-blue','alphafold-2','riemann']
const colors=['#48eaff','#4bc2ff','#779bff','#9d83ff','#cb98ff']
function generator(n){
 return ()=>((n=(1664525*n+1013904223)>>>0)/4294967296)
}
function buffer(w,h){
 if(typeof document==='undefined')return new OffscreenCanvas(w,h)
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el
}
const light=buffer(80,80)
{
 const ctx=light.getContext('2d')
 const g=ctx.createRadialGradient(40,40,0,40,40,40)
 for(const [k,a] of [[0,1],[.06,1],[.14,.42],[.34,.14],[.6,.045],[1,0]])g.addColorStop(k,'rgba(120,214,255,'+a+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,80,80)
}
function drawScene(which,ratio){
 const surface=buffer(Math.round(W*ratio),Math.round(H*ratio))
 const c=surface.getContext('2d'),rand=generator(365+which),points=[],nodes=[],routes=[]
 c.scale(ratio,ratio)
 c.globalCompositeOperation='lighter'
 const pick=x=>colors[Math.min(4,Math.max(0,Math.floor((x-86)/110+rand()*.82-.41)))]
 function halo(x,y,r,color,strength){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  c.fillStyle=g;c.globalAlpha=strength;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function star(x,y,r=1,k=1,flare=false){
  const color=pick(x)
  halo(x,y,r*10,color,k*.18)
  halo(x,y,r*4,color,k*.42)
  c.fillStyle='#edfeff';c.globalAlpha=k
  c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  if(flare){
   c.fillStyle=color;c.globalAlpha=k*.55;c.fillRect(x-r*5,y-.29,r*10,.58)
   c.fillRect(x-.28,y-r*4,.56,r*8)
  }
  if(r>1.3)nodes.push([x,y,r])
 }
 function dot(x,y,s,k,z=0){
  c.globalAlpha=k;c.fillStyle=pick(x);c.fillRect(x-s/2,y-s/2,s,s)
  if(k>.25)points.push([x,y,z])
 }
 function stroke(pts,color,k,w,glide=false){
  c.beginPath()
  pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.strokeStyle=color;c.lineWidth=w;c.globalAlpha=k;c.stroke()
  if(glide)routes.push(pts)
 }
 function fibers(points,k=.5,w=.7){
  stroke(points,pick(points[0][0]),k,w)
  for(const [x,y,z] of points)dot(x,y,.5+rand(),rand()*.6+.22,z)
 }
 function web(pts,distance,alpha){
  const bins=new Map()
  for(const p of pts){
   const [x,y,z=0]=p,i=Math.floor(x/distance),j=Math.floor(y/distance)
   let n=0
   for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
    for(const q of bins.get(a*100+b)||[]){
     if(n>=6)break
     const d=Math.hypot(q[0]-x,q[1]-y,(z-(q[2]||0))*.44)
     if(d>distance)continue
     stroke([p,q],pick(x),alpha*(1-d/distance)*(.46+rand()),.32+rand()*.52)
     n++
    }
   }
   const key=i*100+j
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push(p)
  }
 }
 // Flatten the absolute line and Bézier commands in the drawings without a
 // DOM. Walk the resulting lengths once for evenly spaced particle samples.
 function pathPoints(d,space=2.3){
  const pts=[],tokens=d.match(/[MLCQTSZ]|-?\d+(?:\.\d+)?/g)
  let i=0,x=0,y=0,gap=space,control
  const pair=()=>[Number(tokens[i++]),Number(tokens[i++])]
  while(i<tokens.length){
   const op=tokens[i++]
   if(op==='M'){
    ;[x,y]=pair();pts.push([x,y]);continue
   }
   const p=[[x,y]]
   if(op==='Q'||op==='C')p.push(pair())
   if(op==='T'||op==='S')p.push([2*x-control[0],2*y-control[1]])
   if(op==='C'||op==='S')p.push(pair())
   control=p.at(-1)
   p.push(op==='Z'?pts[0]:pair())
   const steps=p.length>2?36:1
   for(let j=1;j<=steps;j++){
    const t=j/steps,v=1-t
    const weights=p.length===4?[v*v*v,3*t*v*v,3*v*t*t,t*t*t]:p.length===3?[v*v,2*t*v,t*t]:[v,t]
    let a=0,b=0
    for(let k=0;k<p.length;k++){a+=weights[k]*p[k][0];b+=weights[k]*p[k][1]}
    const len=Math.hypot(a-x,b-y)
    while(gap<=len&&len>0){
     pts.push([x+(a-x)*gap/len,y+(b-y)*gap/len])
     gap+=space
    }
    gap-=len;x=a;y=b
   }
  }
  pts.push([x,y])
  return pts
 }
 function bundle(d,strength=1,width=1){
  const p=pathPoints(d,2.1)
  routes.push(p)
  for(let a=0;a<8;a++){
   const off=(a-3.5)*1.6*width,phi=rand()*6.28
   const curve=p.map(([x,y],i)=>{
    const [x1,y1]=p[Math.min(i+1,p.length-1)]
    const t=i/p.length,o=off+width*(Math.sin(t*7+phi)*4+Math.sin(t*28+phi)*1.7)
    return [x-(y1-y)*o*.5,y+(x1-x)*o*.5,o]
   })
   stroke(curve,pick(curve[0][0]),(.09+rand()*.29)*strength,.45+rand()*.35)
   for(const [x,y] of curve){
    if(rand()>.36)continue
    dot(x+rand()*2-1,y+rand()*2-1,.54+rand()*1.08,(.24+rand()*.7)*strength)
    if(rand()<.018)star(x,y,.6+rand()*.65,.75)
   }
  }
 }
 function neuron(){
  const cx=349,cy=273
  halo(cx,cy,177,'#2cbff9',.18)
  function branch(x,y,angle,len,r,steps){
   let a=angle,pts=[[x,y]]
   const n=Math.ceil(len/3)
   for(let i=1;i<=n;i++){
    a+=(rand()-.5)*.43+(angle-a)*.16
    x+=Math.cos(a)*len/n;y+=Math.sin(a)*len/n
    pts.push([x,y])
    for(let j=0;j<r*3;j++)dot(x+(rand()-.5)*r*3,y+(rand()-.5)*r*3,.65+rand(),.35+rand()*.55)
   }
   stroke(pts,pick(x),.8,Math.max(.5,r*.32),true)
   stroke(pts,pick(x),.1,r*2.7)
   star(x,y,.96+rand()*1.6,.95,steps>=2)
   if(steps>0)for(let k of [-1,1])branch(x,y,a+k*(.25+rand()*.78),len*(.47+rand()*.27),r*.62,steps-1)
  }
  for(let i=0;i<10;i++){
   const phi=i*TAU/10
   branch(cx,cy,phi,84+Math.abs(Math.cos(phi))*30,4.7,3)
  }
  const nerve=[]
  for(let i=0;i<3400;i++){
   const t=rand()*TAU,r=(.74+.26*rand())*(49+12*Math.sin(5*t)+7*Math.cos(8*t))
   const x=cx+Math.cos(t)*r,y=cy+Math.sin(t)*r
   dot(x,y,rand()*1.5,.4+rand()*.57)
   if(i%15===0)nerve.push([x,y])
  }
  web(nerve,33,.6);star(cx,cy,8,1,true)
 }
 function brain(){
  // Lateral view. Each region has its own outline, sulci and fibre direction.
  const cortex='M123 328 C92 321 75 292 88 261 Q75 226 103 203 Q100 175 136 155 Q144 126 186 122 Q202 97 234 97 Q260 74 298 84 Q333 62 370 81 Q406 68 432 90 Q464 81 493 111 Q538 112 555 151 Q588 157 595 203 Q636 222 626 260 Q649 295 627 327 Q623 369 584 370 Q561 395 515 376 Q475 394 440 371 Q398 376 372 396 Q337 417 311 407 C260 420 233 389 241 346 Q217 337 188 343 Q147 352 123 328Z'
  const hind='M408 387 Q450 369 478 385 C518 382 550 402 550 431 Q548 456 523 458 Q509 480 475 465 Q435 471 415 441 Q396 421 408 387Z'
  const stem='M341 404 Q381 390 406 391 Q398 435 427 488 Q413 505 392 498 C386 456 354 456 341 404Z'
  halo(220,243,235,'#037cbf',.21);halo(495,230,222,'#5432c3',.28)
  const mask=buffer(W,H).getContext('2d')
  for(const d of [cortex,hind,stem])mask.fill(new Path2D(d))
  const pixels=mask.getImageData(0,0,W,H).data
  const inside=(x,y)=>pixels[4*(Math.floor(y)*W+Math.floor(x))+3]>128
  const cloud=[],knots=[]
  for(let i=0;i<41000;i++){
   const x=75+rand()*569,y=65+rand()*447
   if(!inside(x,y))continue
   const z=100*Math.sqrt(Math.max(0,1-((x-351)/302)**2-((y-251)/213)**2))
   const fold=Math.sin(x*.044+y*.018+2*Math.sin(y*.064))+Math.cos(y*.04-x*.039+Math.cos(.073*x))
   const h=z+fold*13
   if(i%12===0)cloud.push([x,y,h])
   const density=.46+fold*.18
   dot(x,y,.42+rand()**3*1.52,density*(.28+rand()*.97),h)
   if(i%70===0)knots.push([x,y,h])
  }
  web(cloud,28,.46);web(knots,85,.43)
  const folds=[
   'M96 267 Q126 207 161 226 T217 222 Q246 189 269 210 T277 251 Q256 278 209 260 T125 280',
   'M122 318 Q121 276 162 290 T224 292 Q235 281 255 294',
   'M153 332 Q179 321 181 294',
   'M111 199 Q148 184 167 196 T205 190 Q212 167 242 158 T282 164 Q302 165 313 139 T304 87',
   'M147 146 Q171 123 199 141 L237 122 Q255 106 269 123',
   'M159 179 Q219 175 210 139',
   'M305 249 Q317 204 294 189 Q345 189 348 158 C355 131 315 126 343 78',
   'M381 87 Q395 130 371 159 Q344 187 363 207 T351 252',
   'M425 98 Q432 125 403 154 C364 198 411 194 392 236 Q378 251 399 270',
   'M430 216 Q420 188 455 159 Q465 143 458 107',
   'M480 204 Q469 187 494 156 Q496 134 520 126',
   'M537 143 Q512 172 534 201 Q572 213 566 174',
   'M591 213 Q553 242 519 217 T472 228 Q455 251 427 240',
   'M620 264 Q592 245 546 261 Q505 292 476 264 Q447 250 442 288',
   'M613 329 C614 284 577 291 548 295 S512 331 489 309 Q458 285 430 316',
   'M557 373 C559 341 608 339 586 314',
   'M510 370 Q544 365 527 337 Q506 322 476 350 T427 341',
   'M245 348 Q257 291 331 280 Q381 260 400 289 T447 291',
   'M261 381 Q278 332 323 326 T386 312 Q412 310 420 330',
   'M285 399 Q303 358 337 363 C361 373 379 332 402 348',
   'M333 403 Q359 382 391 381',
   'M360 407 Q370 435 388 449 T407 493'
  ]
  for(const d of folds)bundle(d,.87,1.18)
  for(let i=0;i<8;i++)bundle(`M${411+i*4} ${396+i*7} Q${464+i*2} ${383+i*13} ${510+Math.sin(i*.48)*32} ${395+i*8}`,.45,.43)
  for(const d of [cortex,stem,hind])bundle(d,1.14,.77)
  for(const [i,[x,y]] of knots.entries()){
   if(i%6===0)star(x,y,1.35+rand()**2*2.15,.88,i%13===0)
   else star(x,y,.6+rand()*.8,.79)
  }
 }
 function chess(){
  const project=(x,y)=>[351+(x-4)*((y+13)*3.3),263+y*27+(x-4)*(3-y*.8)]
  for(let i=0;i<9;i++){
   for(let f=0;f<2;f++){
    const p=Array.from({length:101},(_,j)=>project(...(f?[j*.08,i]:[i,j*.08])))
    fibers(p,.65,.82);routes.push(p)
   }
   for(let j=0;j<9;j++){
    const [x,y]=project(i,j)
    if(j<8&&i<8&&(j+i)%2)for(let k=0;k<200;k++)dot(...project(i+rand(),j+rand()),1.2,.35+rand()*.58)
    star(x,y,1.24,.8)
   }
  }
  const knight='M272 363 Q259 357 273 342 L295 334 C284 283 355 260 350 193 Q319 193 299 213 Q281 245 248 219 L244 199 Q274 159 286 140 L293 120 L313 110 L303 73 L336 99 L362 85 L363 106 Q498 137 439 335 L462 346 Q473 366 451 370 Q345 389 272 363Z'
  c.fillStyle='#07132b';c.globalAlpha=.95;c.globalCompositeOperation='source-over';c.fill(new Path2D(knight));c.globalCompositeOperation='lighter'
  bundle(knight,1.36,.74)
  const pts=pathPoints(knight,2)
  for(let i=0;i<10;i++)bundle(`M${343+i*2} 118 C${457+i*7} 171 ${239+i*24} 317 ${309+i*13} 334`,.63,.61)
  bundle('M258 204 Q284 200 301 169 T360 148',1,.5)
  bundle('M279 345 Q368 368 450 344',1,.5)
  star(311,145,4,1,true);web(pts.filter((p,i)=>i%6===0),45,.25)
 }
 function protein(){
  // A ribbon following a helical backbone, with perspective and depth shading.
  const pts=[]
  for(let i=0;i<=800;i++){
   const t=i/800*TAU,rad=147+71*Math.cos(3*t),a=2*t
   const x=rad*Math.cos(a),y=rad*Math.sin(a),z=87*Math.sin(3*t)
   const f=1/(1-z/690)
   pts.push([360+(x*1.12-y*.22)*f,274+(y*.88+x*.17+z*.66)*f,z])
  }
  for(let j=-15;j<=15;j++){
   const q=pts.map(([x,y,z],i)=>{
    const [u,v]=pts[(i+1)%800]
    const a=Math.atan2(v-y,u-x)+Math.PI/2,r=(j*1.4)*Math.cos(i*.063)+2*Math.sin(i*.4)
    return [x+Math.cos(a)*r,y+Math.sin(a)*r,z+14*Math.sin(i*.063)]
   })
   if(j%9===0)routes.push(q)
   for(let i=1;i<q.length;i++){
    const [x,y,z]=q[i]
    if(rand()<.67)dot(x,y,1.3+z*.006,.64+z*.003,z)
    stroke([q[i-1],q[i]],pick(x),(.32+z*.0016)*(j%7===0?2:1),.6)
    if(i%32===0&&j%10===0)star(x,y,1.5,.77)
   }
  }
 }
 function math(){
  // Plot a continuous wave surface, then sample typeset notation for the foreground.
  for(let j=-16;j<=16;j++){
   const q=Array.from({length:181},(_,i)=>{
    const x=(i-90)/23,z=j/5
    return [360+61*x+16*z,331+z*28+Math.sin(x-.36*z)*Math.cos(z+x*.4)*63,z*16]
   })
   fibers(q,.46,.74);if(j%7===0)routes.push(q)
  }
  const m=buffer(720,580).getContext('2d')
  m.font='italic 142px Georgia, serif';m.textAlign='center'
  m.fillText('∑   π   ∫',360,236)
  const data=m.getImageData(0,0,720,580).data
  for(let i=0;i<130000;i++){
   const x=Math.floor(110+rand()*500),y=Math.floor(80+rand()*210)
   if(data[4*(y*720+x)+3]>80){
    dot(x+rand()*2,y+rand()*2,1.75,.87)
    if(rand()<.006)star(x,y,2)
   }
  }
 }
 ;[neuron,brain,chess,protein,math][which]()
 const samples=Array.from({length:3100},()=>points[Math.floor(rand()*points.length)])
 return {surface,points:samples,nodes,routes}
}
// Build the next scene off the animation thread and transfer its pixels once.
if(typeof document==='undefined'&&typeof self!=='undefined'){
 self.onmessage=({data:{n,ratio}})=>{
  const layer=drawScene(n,ratio)
  layer.surface=layer.surface.transferToImageBitmap()
  self.postMessage({n,ratio,layer},[layer.surface])
 }
}
export function exhibition(root){
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d')
 if(!ctx)return
 const rand=generator(4321)
 const orbit=buffer(W*2,H*2),o=orbit.getContext('2d')
 o.scale(2,2)
 // Thin inclined paths give the stationary observer a sense of space.
 for(const [a,b,t] of [[333,178,-.38],[317,234,.18],[328,156,.41]]){
  o.save();o.translate(359,277);o.rotate(t)
  o.strokeStyle='#89b9fa41';o.lineWidth=.75
  if(b===234)o.setLineDash([1,5])
  o.beginPath();o.ellipse(0,0,a,b,0,0,TAU);o.stroke();o.restore()
 }
 for(let i=0;i<1180;i++){
  const x=rand()*W,y=rand()*H
  if(rand()>Math.min(x,y,W-x,H-y)/82)continue
  const r=rand()**5
  o.fillStyle=rand()<.3?'#ac96ff':'#8accff'
  o.globalAlpha=.2+r*.45;o.fillRect(x,y,.52+r,.52+r)
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),selector=root.querySelector('.selector')
 const pause=root.querySelector('#pause-art'),title=root.querySelector('#scene-title')
 const cache=new Map(),progress=[2100,14000,8100,7700,7600]
 let visible=false,playing=!motion.matches,cur=playing?0:1,elapsed=0,last=0,frame=0,clock=0,from=null,phase=0
 let ratio,aimX=0,aimY=0,x=0,y=0
 function remember(n,layer){
  if(cache.size>=3){
   const oldest=[...cache.keys()].find(id=>id!==cur&&cache.get(id)!==from)
   cache.delete(oldest)
  }
  cache.set(n,layer)
 }
 let worker,building=-1
 if(typeof OffscreenCanvas!=='undefined'&&typeof Worker!=='undefined'){
  try{
   worker=new Worker(import.meta.url,{type:'module'})
   worker.onmessage=({data})=>{
    building=-1
    if(data.ratio===ratio&&!cache.has(data.n))remember(data.n,data.layer)
    else data.layer.surface.close()
   }
   worker.onerror=e=>{e.preventDefault();worker.terminate();worker=null;building=-1}
  }catch{worker=null}
 }
 function get(n){
  if(!cache.has(n))remember(n,drawScene(n,ratio))
  return cache.get(n)
 }
 const controls=titles.map((name,i)=>{
  const b=document.createElement('button')
  b.type='button';b.setAttribute('aria-label','View '+name.toLowerCase());b.title=name
  b.onclick=()=>{playing=false;choose(i);wake()}
  selector.append(b);return b
 })
 function label(){
  controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(cur===i)))
  title.innerHTML=`<a href="#${links[cur]}"><b>0${cur+1}</b> ${titles[cur]}</a>`
  pause.setAttribute('aria-label',playing?'Pause animation':'Play animation')
  pause.querySelector('use').setAttribute('href',playing?'#pause':'#play')
 }
 function choose(i){
  if(i!==cur){
   from=motion.matches?null:get(cur);phase=0
   cur=i;elapsed=0
  }
  label()
 }
 function toggle(){
  playing=!playing
  if(!playing&&from)from=null
  label();wake()
 }
 pause.onclick=toggle
 let down
 canvas.onpointerdown=e=>{down=e.clientX}
 canvas.onpointerup=e=>{
  if(down===undefined)return
  const dx=e.clientX-down
  down=undefined
  if(Math.abs(dx)>25){playing=false;choose((cur+(dx<0?1:4))%5);wake()}
  else if(e.pointerType==='mouse'&&Math.abs(dx)<6){playing=false;choose((cur+1)%5);wake()}
 }
 canvas.onpointercancel=()=>{down=undefined}
 canvas.onpointermove=e=>{
  if(!playing||e.pointerType!=='mouse')return
  const r=canvas.getBoundingClientRect()
  aimX=(e.clientX-r.left)/r.width-.5;aimY=(e.clientY-r.top)/r.height-.5
 }
 canvas.onpointerleave=()=>{aimX=aimY=0}
 function paint(now){
  frame=0
  const dt=last?Math.min(now-last,66):0
  last=now
  if(playing){
   elapsed+=dt;clock+=dt
   const next=(cur+1)%titles.length
   if(worker&&building===-1&&!cache.has(next)){
    building=next
    worker.postMessage({n:next,ratio})
   }
   if(elapsed>=progress[cur]&&!from&&(building!==next||cache.has(next)))choose(next)
   x+=(aimX-x)*.065;y+=(aimY-y)*.065
  }
  const layer=get(cur)
  const t=clock/1000,dx=14*x,dy=11*y+3.4*Math.sin(.71*t)
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
  ctx.clearRect(0,0,W,H)
  ctx.globalAlpha=1
  ctx.drawImage(orbit,-dx*.32,-dy*.33,W,H)
  for(const [a,b,r,s,k] of [[333,178,-.38,3.54,.07],[317,234,.18,4.68,-.08],[328,156,.41,6,.06],[333,178,-.38,2.51,.045],[317,234,.18,.4,-.038]]){
   const u=a*Math.cos(s+t*k),v=b*Math.sin(s+t*k),xx=359+u*Math.cos(r)-v*Math.sin(r)-dx*.32,yy=277+v*Math.cos(r)+u*Math.sin(r)-dy*.33
   ctx.drawImage(light,xx-12,yy-12,24,24)
   ctx.fillStyle=b===178?'#ffd69f':'#e4faff'
   ctx.beginPath();ctx.arc(xx,yy,b===178?2.45:1.75,0,TAU);ctx.fill()
  }
  ctx.translate(dx,dy)
  ctx.globalCompositeOperation='lighter'
  if(from){
   phase=Math.min(1,phase+dt/1370)
   const f=phase*phase*(3-2*phase),k=Math.sin(Math.PI*f)
   ctx.globalAlpha=(1-f)**2;ctx.drawImage(from.surface,0,0,W,H)
   for(let j=0;j<3100;j++){
    const [u,v,z]=from.points[j*47%from.points.length],[a,b,w]=layer.points[j*101%layer.points.length]
    const ox=Math.cos(j*2.39+f*2.1)*k*(31+(w||0)*.47),oy=Math.sin(j*2.39+f*2.1)*k*(35+(z||0)*.42)
    ctx.globalAlpha=k*(j%10+1)*.094;ctx.fillStyle=colors[j%5]
    ctx.fillRect(u+(a-u)*f+ox,v+(b-v)*f+oy,1.64,1.64)
   }
   ctx.globalAlpha=f*f
   if(phase===1)from=null
  }
  const intensity=ctx.globalAlpha
  ctx.drawImage(layer.surface,0,0,W,H)
  for(let i=0;i<layer.nodes.length;i+=2){
   const [u,v,r]=layer.nodes[i],size=7+r*5
   ctx.globalAlpha=intensity*(.52+.48*Math.sin(t*2.26+i*.94))
   ctx.drawImage(light,u-size,v-size,2*size,2*size)
  }
  layer.routes.forEach((p,i)=>{
   const [u,v]=p[Math.floor(((t*(.09+i%5*.028)+i*.613)%1)*p.length)]
   ctx.globalAlpha=intensity*.97;ctx.drawImage(light,u-13,v-13,26,26)
  })
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
  if(playing||from)frame=requestAnimationFrame(paint)
 }
 function wake(){
  cancelAnimationFrame(frame);last=0
  if(visible&&!document.hidden)frame=requestAnimationFrame(paint)
 }
 function size(){
  const target=Math.min(2,Math.max(1,Math.ceil(canvas.clientWidth*devicePixelRatio/W*2)/2))
  if(target===ratio)return
  ratio=target;canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
  cache.clear();from=null;wake()
 }
 label();size()
 root.querySelector('figcaption').hidden=false
 new ResizeObserver(size).observe(canvas)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(root)
 document.addEventListener('visibilitychange',wake)
 motion.addEventListener('change',()=>{playing=!motion.matches;from=null;label();wake()})
}
