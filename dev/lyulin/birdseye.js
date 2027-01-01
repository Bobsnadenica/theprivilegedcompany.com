import {t as ui,bg as bulgarian} from './language.js?v=links51'
// The atlas borrows the street renderer’s vector layers, surveyed shells
// and parked vehicles. No extra map tiles, 3D scene or graphics context.
import {ShapeUtils} from '../wreckshift/vendor/three.module.min.js'
import {roofSections} from '../public-money/landmarks.js'
import {pitchFaces,roofFrame} from './roofing.js?v=skyline1'
import {colors} from './sites.js?v=links51'
import {rand,clamp} from './world.js'

const tilt=.71,up=Math.sqrt(1-tilt*tilt)
export function projection({x,z},angle){
 const c=Math.cos(angle),s=Math.sin(angle)
 const project=(a,b,h=0)=>[(a-x)*c+(b-z)*s,((b-z)*c-(a-x)*s)*tilt-h*up]
 const ground=(u,v)=>({x:x+c*u-s*v/tilt,z:z+s*u+c*v/tilt})
 return {project,ground,c,s}
}
const ink=(n,k=1)=>'rgb('+[n>>16,n>>8&255,n&255].map(t=>Math.round(t*k)).join(',')+')'
function polygon(points){
 const path=new Path2D()
 for(const [a,b] of points)path.lineTo(a,b)
 path.closePath()
 return path
}
function fill(ctx,color,path,line,w=.22){
 ctx.fillStyle=color;ctx.fill(path)
 if(line){ctx.strokeStyle=line;ctx.lineWidth=w;ctx.stroke(path)}
}

// A small reusable canopy atlas. Light falls from the same corner as on
// the pitched roofs. Trees in West Park use the game's woodland mask.
function crown(index){
 const canvas=document.createElement('canvas'),r=rand(index+193)
 canvas.width=canvas.height=96
 const c=canvas.getContext('2d')
 const [sun,leaf,shade]=[
  ['#cbcf6e','#86a148','#325848'],['#bed573','#779b45','#285445'],
  ['#b2c966','#658c41','#244b3e'],['#d2da75','#85ad48','#355f3a'],
  ['#9dc77a','#629350','#1e5143'],['#e1cf73','#a0ac4c','#386348']
 ][index]
 function tuft(x,y,radius){
  const g=c.createRadialGradient(x-.43*radius,y-.53*radius,0,x,y,radius)
  g.addColorStop(0,sun);g.addColorStop(.52,leaf);g.addColorStop(1,shade)
  c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fillStyle=g;c.fill()
 }
 tuft(48,48,38)
 for(let i=0;i<45;i++){
  const a=r()*6.28,d=r()**.48*35
  c.globalAlpha=.44+r()*.45
  tuft(48+Math.cos(a)*d,48+Math.sin(a)*d,4+10*r())
 }
 c.globalAlpha=1
 const wash=c.createLinearGradient(36,15,62,88)
 wash.addColorStop(0,'#fcf48246');wash.addColorStop(.5,'#47633012');wash.addColorStop(1,'#0e352bbb')
 c.globalCompositeOperation='source-atop';c.fillStyle=wash;c.fillRect(0,0,96,96)
 return canvas
}
const groundColors={
 '#75954e':'#94ad56','#799649':'#a0b85d','#91a15b':'#b8bf70','#98a05b':'#babe6e','#7e8d55':'#9eaf61',
 '#879452':'#b8bd65','#687943':'#91a64c','#6a9c60':'#90b878','#818585':'#b7b0a7',
 '#b5b1a7':'#e2c6af','#a8aba0':'#cebfae','#54575b':'#777680','#727475':'#a39b92',
 '#746547':'#ead5b6','#3f4347':'#938976','#76914b':'#9ab368','#526f3f':'#699059'
}
// A world-anchored dapple keeps the grass, paving and flat roofs from
// flickering when you move the map. One small texture per open atlas.
function grain(ctx){
 const t=document.createElement('canvas'),r=rand(718)
 t.width=t.height=384
 const g=t.getContext('2d')
 g.fillStyle='#ffcf7233';g.fillRect(0,0,t.width,t.height)
 for(let i=0;i<62000;i++){
  const size=i<150?27:i<1100?6:1
  g.fillStyle=r()<.45?'#613d410f':'#fff49621'
  g.fillRect(r()*t.width,r()*t.height,size,size)
 }
 return ctx.createPattern(t,'repeat')
}
function pavement(ctx,game,center,radius,{c,s}){
 const {x,z}=center
 ctx.save()
 ctx.transform(c,-s*tilt,s,c*tilt,-c*x-s*z,tilt*(s*x-c*z))
 ctx.fillStyle='#d3c577';ctx.fillRect(x-radius,z-radius,2*radius,2*radius)
 for(const f of game.city.cartography){
  if(f.l>x+radius||f.t>z+radius||f.r<x-radius||f.b<z-radius)continue
  if(f.fill){ctx.fillStyle=groundColors[f.fill]||f.fill;ctx.fill(f.p)}
  if(f.stroke){
   ctx.lineCap=f.cap;ctx.strokeStyle=groundColors[f.stroke]||f.stroke
   ctx.setLineDash(f.dash);ctx.lineWidth=f.width;ctx.stroke(f.p)
  }
 }
 ctx.setLineDash([]);ctx.lineCap='round'
 for(const [k,a,b,u,v] of game.city.data.gardens){
  if(Math.abs(x-a)>radius||Math.abs(z-b)>radius)continue
  ctx.lineWidth=k===1?.58:.93;ctx.strokeStyle=k===1?'#8a795f':'#698849'
  ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(u,v);ctx.stroke()
 }
 for(const entrance of game.city.metroViews){
  const {x,z,yaw,length}=entrance
  ctx.save();ctx.translate(x,z);ctx.rotate(-yaw)
  ctx.fillStyle='#e6dccd';ctx.fillRect(-2,0,4,length)
  ctx.fillStyle='#324a61';ctx.fillRect(-1.64,.15,3.28,length-.45)
  ctx.fillStyle='#a2aab3'
  for(let k=.1;k<length-1;k+=.57)ctx.fillRect(-1.64,k,3.28,.25)
  ctx.fillStyle='#1063af';ctx.fillRect(-2,.1,4,.65);ctx.restore()
 }
 for(const cars of [game.cars,game.traffic])for(const car of cars){
  if(Math.abs(car.x-x)>radius||Math.abs(car.z-z)>radius||!Number.isFinite(car.yaw))continue
  ctx.save();ctx.translate(car.x,car.z);ctx.rotate(-car.yaw)
  ctx.fillStyle='#24282f66';ctx.fillRect(-1.06,-2.16,2.1,4.52)
  ctx.fillStyle=ink(car.color??0xadb4bc);ctx.fillRect(-.9,-2.13,1.8,4.19)
  ctx.fillStyle='#334352';ctx.fillRect(-.8,-1.47,1.6,2.77)
  ctx.fillStyle=ink(car.color??0xadb4bc,1.18);ctx.fillRect(-.75,-1.04,1.5,1.69)
  ctx.fillStyle='#ffffffb8';ctx.fillRect(-.85,-1.86,.19,3.8);ctx.restore()
 }
 ctx.restore()
}

// Coordinates along the wall are measured in metres. Only the two
// outward-facing elevations are visible in an orthographic view.
function facade(ctx,s,e,a,b,height){
 const dx=b[0]-a[0],dy=b[1]-a[1]
 if(dx<=.03)return
 const w=e.len,step=height/s.floors,shade=dy<0?1.03:.78
 ctx.save()
 ctx.transform(dx/w,dy/w,0,1,a[0],a[1]-height)
 ctx.fillStyle=ink(s.paint,shade);ctx.fillRect(0,0,w,height)
 if(e.blind&&s.fact.godech){
  ctx.fillStyle=ink(s.accent,shade)
  ctx.fillRect(0,0,Math.min(1.34,w*.12),height)
  ctx.fillRect(0,0,w,step*.57)
 }else if(e.blind&&(s.panel||s.tower)&&!s.fact.colour&&!s.fact.look&&s.core<2){
  ctx.fillStyle=ink(s.accent,shade)
  ctx.fillRect(s.core===0?0:w*.79,0,w*.21,height)
  ctx.fillRect(0,0,w,.91)
 }
 ctx.fillStyle='#4b4c4a49';ctx.fillRect(0,height-.53,w,.53)
 if(!s.canopy&&!s.garage&&!s.serviceBox&&!e.blind&&w>2.3){
  const n=Math.max(1,Math.round(w/(s.industrial?5.4:3.26))),bay=w/n
  for(let i=0;i<n;i++){
   const l=i*bay,balcony=s.home&&(i%4===0||i%4===1)
   if(balcony){ctx.fillStyle=ink(s.accent,shade);ctx.globalAlpha=.55;ctx.fillRect(l,0,bay,height);ctx.globalAlpha=1}
   for(let j=0;j<s.floors;j++){
    const y=step*(j+.19),k=(i*73+j*91+s.seed)%7
    ctx.fillStyle=k===0?'#b4b8b2':dy<0?'#706d6d':'#4a505c'
    ctx.fillRect(l+bay*.15,y,bay*.7,step*.51)
    ctx.fillStyle='#fff9e089'
    ctx.fillRect(l+bay*.46,y,.13,step*.55)
    if(balcony){
     ctx.fillStyle=k===3?'#ac7556':'#e6dcc5';ctx.fillRect(l,y+step*.48,bay,step*.26)
     ctx.fillStyle='#35221662';ctx.fillRect(l,y+step*.74,bay,.17)
    }
   }
  }
  for(const entry of e.entries||[]){
   ctx.fillStyle=ink(s.accent,shade);ctx.fillRect(entry-1.42,0,2.84,height)
   if(s.home){
    const glass=[.96,1.18,.74,1.04][s.core]
    ctx.fillStyle='#567381'
    for(let i=0;i<s.floors-1;i++)ctx.fillRect(entry-glass,step*(i+.1),glass*2,step*.78)
   }
   ctx.fillStyle='#334c60';ctx.fillRect(entry-.72,height-1.6,1.44,1.6)
  }
 }
 ctx.fillStyle='#3329235e';ctx.fillRect(0,0,w,.27)
 ctx.fillStyle='#fff6d2';ctx.fillRect(0,0,w,.13)
 ctx.restore()
}
function roof(ctx,s,project,top){
 const trim='#ffffe4b5'
 if(s.rise){
  const edge=s.sides[s.main],frame=roofFrame(s.points,edge)
  const {a,dx,dz}=edge
  pitchFaces(frame,ShapeUtils.triangulateShape(s.points,[]),s.pitch,s.rise,(poly,n,end)=>{
   const p=polygon(poly.map(([u,v,h])=>project(a.x+dx*u-dz*v,a.y+dz*u+dx*v,s.top+h)))
   const paint=end?ink(s.paint,.86):ink(s.fact.roofColour?s.roof:0xcf7853,.86+.18*Math.sign(n[0]+n[2]))
   fill(ctx,paint,p,paint,.12)
  })
  return
 }
 fill(ctx,ink(s.roof,1.12),top)
 if(s.bands)for(const {ring,colour} of roofSections(s.points.map(p=>[p.x,p.y]),s.bands)){
  fill(ctx,colour==='#9b504d'?'#d4553c':colour,polygon(ring.map(([x,z])=>project(x,z,s.top))),trim,.16)
 }
 ctx.strokeStyle=trim;ctx.lineWidth=.35;ctx.stroke(top)
 if(s.floors<3&&!s.industrial&&!s.education&&!s.retail)return
 ctx.save();ctx.clip(top)
 const edge=s.sides[s.main]
 const service=(u,d)=>project(edge.a.x+u*edge.dx+edge.dz*d,edge.a.y+u*edge.dz-edge.dx*d,s.top)
 for(let u=3.1;u<s.longest-2;u+=6.5){
  const [x,y]=service(u,1.9+(s.seed%5)*.51)
  ctx.fillStyle='#3d344b69';ctx.fillRect(x+.1,y+.14,1.69,1.13)
  ctx.fillStyle='#f9e3ce';ctx.fillRect(x,y-.8,1.13,1.07)
  ctx.fillStyle='#6b6260';ctx.fillRect(x+.18,y-.62,.76,.52)
 }
 if(!s.home){ctx.restore();return}
 for(const e of s.sides)for(const d of e.entries||[]){
  const pos=(a,b,h)=>project(e.a.x+e.dx*(d+a)+e.dz*b,e.a.y+e.dz*(d+a)-e.dx*b,s.top+h)
  const corners=[[-2,1.2],[2,1.2],[2,4.3],[-2,4.3]]
  const rim=h=>polygon(corners.map(([a,b])=>pos(a,b,h)))
  ctx.save();ctx.translate(1.46,.92);fill(ctx,'#33253d85',rim(0));ctx.restore()
  fill(ctx,'#545253',rim(0));fill(ctx,'#cebdab',rim(1.35),'#f8f2e7')
 }
 ctx.restore()
}

function cityModel(ctx,game,state,view,sprites){
 const {city}=game,{data,crowns}=city,{project}=view
 const {span,center}=state
 const items=[],buildings=[],labels=[]
 const visible=(u,v,r=0)=>Math.abs(u)<span*.5+r&&Math.abs(v)<span*.4+r
 const far=span*.89+65
 pavement(ctx,game,center,far,view)
 // Stretch a shadow from the footprint. A single compound path per
 // building avoids double shading at corners of concave outlines.
 for(const [id,parts] of city.shells){
  let label
  for(const s of parts){
   const {x,y}=s.points[0]
   if(Math.hypot(x-center.x,y-center.z)>far+s.longest+s.area/s.longest)continue
   const base=s.points.map(p=>project(p.x,p.y)),h=s.top*up
   const us=base.map(p=>p[0]),vs=base.map(p=>p[1])
   const left=Math.min(...us),right=Math.max(...us),back=Math.min(...vs),front=Math.max(...vs)
   if(right+s.top<span*-.5||left>span*.5||front+h<span*-.4||back-h>span*.4)continue
   const top=polygon(base.map(([u,v])=>[u,v-h]))
   const u=(left+right)*.5,v=(front+back)*.5
   const shadow=polygon(base),dx=h*.78,dy=h*.51
   for(let i=0;i<base.length;i++){
    const [a,b]=base[i],[c,d]=base[(i+1)%base.length]
    if((c-a)*dy<=(d-b)*dx)continue
    shadow.moveTo(a,b);shadow.lineTo(a+dx,b+dy);shadow.lineTo(c+dx,d+dy);shadow.lineTo(c,d)
    shadow.closePath()
   }
   fill(ctx,'#1c1e4865',shadow)
   items.push({id,s,base,top,h,v})
   if(s.fact.ref&&s.home&&(!label||label.area<s.area))label={u,v:v-h,area:s.area,text:s.fact.ref}
  }
  if(label&&visible(label.u,label.v,0))labels.push(label)
 }
 function tree(x,z,width){
  const [u,v]=project(x,z)
  if(!visible(u,v,16))return
  const k=Math.abs(Math.round(x*193+z*109))
  const r=width?width*.76:2.4+(k%33)/10
  ctx.fillStyle='#213b3248';ctx.beginPath()
  ctx.ellipse(u+r*.74,v+r*.42,r*1.25,r*.65,.46,0,Math.PI*2);ctx.fill()
  items.push({u,v,r,k})
 }
 for(let i=0;i<crowns.length;i+=3){
  if(Math.abs(crowns[i]-center.x)<far&&Math.abs(crowns[i+1]-center.z)<far)tree(crowns[i],crowns[i+1],crowns[i+2])
 }
 data.park.planting?.each(center.x,center.z,far,(x,z)=>tree(x,z))
 items.sort((a,b)=>a.v-b.v)
 for(const item of items){
  const {s,u,v,r,k,base,h,top}=item
  if(!s){
   ctx.fillStyle='#58432f';ctx.fillRect(u-.2,v-r,.4,r)
   ctx.drawImage(sprites[k%sprites.length],u-r,v-r*2.33,r*2,r*2.17)
   continue
  }
  const hit=new Path2D(top)
  for(const [i,e] of s.sides.entries()){
   const a=base[i],b=base[(i+1)%base.length]
   if(b[0]<=a[0])continue
   facade(ctx,s,e,a,b,h)
   hit.moveTo(...a);hit.lineTo(...b);hit.lineTo(b[0],b[1]-h);hit.lineTo(a[0],a[1]-h);hit.closePath()
  }
  roof(ctx,s,project,top)
  const site=state.mode==='inspect'&&state.evidence.get(item.id)
  if(site){
   const color=colors[site.level]
   fill(ctx,color+'5c',top,color,Math.max(.7,state.span/300))
  }
  buildings.push({id:item.id,hit,site})
 }
 ctx.save()
 ctx.transform(view.c,-view.s*tilt,view.s,view.c*tilt,0,0)
 ctx.translate(-center.x,-center.z);ctx.scale(.41,.41)
 ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.64;ctx.fillStyle=state.grain
 ctx.fillRect((center.x-far)/.41,(center.z-far)/.41,far*2/.41,far*2/.41)
 ctx.restore()
 return {labels,buildings}
}

// Choose the longest visible straight run of each named street. Labels
// rotate with the road and stay upright through all four viewing angles.
function streetNames(ctx,data,project,unit,w,h,taken){
 const best=new Map()
 for(const road of data.roads){
  const [width,,id]=road
  if(width<6||!id)continue
  const title=data.streets[id]
  for(let i=3;i<road.length-2;i+=2){
   const [x,y]=project(road[i],road[i+1]),[u,v]=project(road[i+2],road[i+3])
   const a=(x+u)/2/unit,b=(y+v)/2/unit
   if(Math.abs(a)>w/2||Math.abs(b)>h/2)continue
   const len=Math.hypot(u-x,v-y)/unit
   if(len<72||len<=(best.get(title)?.len||0))continue
   best.set(title,{a,b,len,angle:Math.atan2(v-y,u-x)})
  }
 }
 ctx.font='bold 11px system-ui'
 for(const [title,{a,b,len,angle}] of best){
  const half=ctx.measureText(title).width/2+5
  if(len<half*1.72||Math.abs(a)+half*Math.abs(Math.cos(angle))>w/2-5||
   Math.abs(b)+half*Math.abs(Math.sin(angle))>h/2-7)continue
  if(taken.some(([x,y])=>Math.hypot(x/unit-a,y/unit-b)<half+5))continue
  ctx.save();ctx.translate(a,b);ctx.rotate(Math.cos(angle)<0?angle+Math.PI:angle)
  ctx.lineWidth=3.1;ctx.strokeStyle='#343342c9';ctx.fillStyle='#fff9ea'
  ctx.strokeText(ui(title),0,0);ctx.fillText(ui(title),0,0);ctx.restore()
  taken.push([a*unit,b*unit])
 }
}

function overlay(ctx,game,state,view,labels,unit){
 const {project,c,s}=view,{span,mode}=state
 const markers=[],taken=[]
 function dot(point,color,r,site,plan){
  const [x,y]=project(point.x,point.z)
  if(Math.abs(x)>span*.5||Math.abs(y)>span*.4)return
  ctx.beginPath();ctx.arc(x,y,r*unit,0,Math.PI*2)
  ctx.strokeStyle='#132838';ctx.lineWidth=unit*3.4;ctx.stroke()
  ctx.strokeStyle='#ffffff';ctx.lineWidth=unit*1.4;ctx.stroke()
  ctx.fillStyle=color;ctx.fill()
  taken.push([x,y])
  if(site||plan)markers.push({x,y,site,plan})
 }
 const plans=mode==='plans'
 if(plans){
  for(const plan of game.city.plans){
   const color=plan.parcel&&!plan.started?'#ff5d63':'#ffb13b'
   if(!plan.uncertain){
    const pts=[]
    for(let i=0;i<plan.flat.length;i+=2)pts.push(project(plan.flat[i],plan.flat[i+1]))
    fill(ctx,color+'48',polygon(pts),color,unit*1.6)
   }
   dot(plan,color,5,null,plan)
  }
 }else{
  for(const site of game.sites)if(site.pin)dot(site.pin,colors[site.level],mode==='inspect'?6.5:4,site)
 }
 if(!plans&&mode!=='inspect')dot(game.player,'#00cbf4',6)
 ctx.save()
 ctx.scale(unit,unit);ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='bold 11px system-ui';ctx.lineJoin='round'
 const w=span/unit,h=.8*w
 if(!plans){
  for(const [x,z,name] of game.city.data.metro){
   const [u,v]=project(x,z),a=u/unit,b=v/unit
   const width=ctx.measureText(name).width+29
   if(Math.abs(a)+width/2>w/2-4||Math.abs(b)>h/2-14)continue
   const t=b+(taken.some(([x,y])=>Math.abs(u-x)<width*unit*.52&&Math.abs(v-y)<20*unit)?-24:0)
   ctx.fillStyle='#123e76';ctx.beginPath();ctx.roundRect(a-width/2,t-9,width,18,6);ctx.fill()
   ctx.fillStyle='#fff';ctx.fillText(ui('М · '+name),a,t)
   taken.push([u,t*unit])
  }
 }
 for(const {text,u,v} of labels.sort((a,b)=>b.area-a.area)){
  if(taken.some(([x,y])=>Math.abs(x-u)<30*unit&&Math.abs(y-v)<18*unit))continue
  taken.push([u,v])
  ctx.lineWidth=3.3;ctx.strokeStyle='#192d3bcd';ctx.fillStyle='#fffef1'
  ctx.strokeText(ui(text),u/unit,v/unit);ctx.fillText(ui(text),u/unit,v/unit)
 }
 if(mode==='jump'||mode==='route')streetNames(ctx,game.city.data,project,unit,w,h,taken)
 ctx.translate(w/2-24,-h/2+24)
 ctx.fillStyle='#142d3ad9';ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.fill()
 ctx.rotate(Math.atan2(-s,c*tilt))
 fill(ctx,'#fffbea',polygon([[0,-12],[7,8],[0,4],[-7,8]]))
 fill(ctx,'#f3af4d',polygon([[0,-12],[0,4],[-7,8]]))
 ctx.restore()
 const m=unit<.69?20:unit<1.6?50:100
 ctx.save();ctx.translate(-span/2+12*unit,span*.4-11*unit)
 ctx.scale(unit,unit)
 ctx.fillStyle='#102839dc';ctx.beginPath();ctx.roundRect(-5,-18,m/unit+10,23,4);ctx.fill()
 ctx.fillStyle='#fff';ctx.fillRect(0,0,m/unit,1.8);ctx.textAlign='center'
 ctx.font='bold 11px system-ui';ctx.fillText(m+(bulgarian?' м':' m'),m/unit/2,-4)
 ctx.restore()
 return markers
}

function choices(game){
 const {city}=game,{quarters,school,park}=city.data
 const places=[['Тук',game.player]]
 for(const name of new Set(city.metroViews.map(p=>p.name))){
  places.push(['М · '+name,city.metroViews.find(p=>p.name===name)])
 }
 const number=name=>Number(name.match(/\d+/)?.[0]||0)
 for(const [x,z,name] of quarters.slice().sort((a,b)=>number(a[2])-number(b[2]))){
  places.push([name.replace('ж.к. ','').replace(' - ',' '),{x,z}])
 }
 if(school)places.push(['56. СУ',school.visit])
 places.push(['Западен парк',park.visits[0]])
 return places
}

export function birdseye(game,canvas,toolbar,select){
 const ctx=canvas.getContext('2d')
 const places=choices(game)
 // Never colour a roof from proximity alone. Use the same reviewed
 // building links as the street view, including the separate sports hall.
 const evidence=new Map()
 for(const site of game.sites){
  for(const q of [site,site.hall])for(const id of q?.funding?.blocks||[])evidence.set(id,q)
 }
 const state={center:game.player,angle:.49,span:410,mode:'jump',grain:grain(ctx),evidence}
 const sprites=Array.from({length:6},(_,i)=>crown(i))
 const jump=toolbar.querySelector('select')
 const [minus,plus,turn]=toolbar.querySelectorAll('button')
 const byId=new Map(game.city.data.blockViews.map(visit=>[visit.block,visit]))
 let view,unit,buildings,markers,start,frame
 function draw(mode=state.mode){
  state.mode=mode
  const {center,span,angle}=state
  view=projection(center,angle)
  const scale=canvas.width/span
  unit=span/canvas.clientWidth
  ctx.save()
  try{
   ctx.translate(canvas.width/2,canvas.height/2);ctx.scale(scale,scale)
   ctx.lineJoin='round'
   const model=cityModel(ctx,game,state,view,sprites)
   buildings=model.buildings
   markers=overlay(ctx,game,state,view,model.labels,unit)
  }finally{ctx.restore()}
  canvas.dataset.span=String(span)
  minus.disabled=span>=850;plus.disabled=span<=135
 }
 const zoom=k=>{state.span=clamp(Math.round(state.span*k),135,850);draw()}
 minus.onclick=()=>zoom(1.43)
 plus.onclick=()=>zoom(1/1.43)
 turn.onclick=()=>{state.angle+=Math.PI/2;draw()}
 const prompt=new Option('Избери район','')
 prompt.disabled=true;jump.add(prompt)
 for(const [i,[name]] of places.entries())jump.add(new Option(name,i))
 jump.value='0'
 jump.onchange=()=>{
  if(jump.value==='')return
  state.center=places[jump.value][1]
  draw()
 }
 function pan(x,z){
  state.center={x:clamp(x,-1780,3510),z:clamp(z,-1910,2590)}
  jump.value=''
  draw()
 }
 function pick(u,v){
  const marker=markers.filter(p=>Math.hypot(p.x-u,p.y-v)<14*unit)
   .sort((a,b)=>Math.hypot(a.x-u,a.y-v)-Math.hypot(b.x-u,b.y-v))[0]
  if(marker)return select(marker.plan||marker.site.pin,marker.site,null,marker.plan)
  const point=view.ground(u,v)
  if(state.mode!=='plans'){
   // Clicking the roof must lead to the block's own pavement, not the
   // neighbouring block behind it in the isometric projection.
   for(let i=buildings.length-1;i>=0;i--){
    const {hit,id,site}=buildings[i]
    if(!ctx.isPointInPath(hit,u,v))continue
    if(state.mode==='inspect')return select(point,site)
    const visit=byId.get(id)
    if(visit)return select(visit,null,{bg:visit.bg,shop:visit})
    break
   }
  }
  select(point)
 }
 canvas.onpointerdown=e=>{
  if(start||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  start={id:e.pointerId,x:e.clientX,y:e.clientY,view,drag:false}
 }
 function drag(e){
  if(e.pointerId!==start?.id)return
  const dx=start.x-e.clientX,dy=start.y-e.clientY
  if(!start.drag&&Math.hypot(dx,dy)<5)return
  start.drag=true
  const to=start.view.ground(dx*unit,dy*unit)
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>pan(to.x,to.z))
 }
 canvas.onpointermove=drag
 canvas.onpointerup=e=>{
  if(e.pointerId!==start?.id)return
  drag(e)
  const tap=!start.drag
  start=null
  if(!tap)return
  const b=canvas.getBoundingClientRect()
  pick((e.clientX-b.left-b.width/2)*unit,(e.clientY-b.top-b.height/2)*unit)
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{start=null}
 canvas.onkeydown=e=>{
  const k=e.key
  if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Enter','+','-','='].includes(k))return
  e.preventDefault();e.stopPropagation()
  if(k==='Enter')return pick(0,0)
  if(k.length===1)return zoom(k==='-'?1.43:1/1.43)
  const {x,z}=view.ground(((k==='ArrowRight')-(k==='ArrowLeft'))*state.span*.19,((k==='ArrowDown')-(k==='ArrowUp'))*state.span*.19)
  pan(x,z)
 }
 canvas.tabIndex=0
 const resize=new ResizeObserver(()=>{if(canvas.clientWidth&&Math.abs(state.span/canvas.clientWidth-unit)>.0001)draw()})
 resize.observe(canvas)
 return {draw,close(){
  resize.disconnect();cancelAnimationFrame(frame);jump.replaceChildren()
  canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=canvas.onkeydown=null
  minus.onclick=plus.onclick=turn.onclick=jump.onchange=null
  canvas.removeAttribute('tabindex');delete canvas.dataset.span
 }}
}
