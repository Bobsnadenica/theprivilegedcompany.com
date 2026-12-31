// Orthographic view at 35.26° elevation. Streets, building footprints and
// interactive points all pass through the same rotation of Web Mercator.
import {additionalBuildings,arcade96,reference,roofSections} from './landmarks.js'
import {surroundings} from './surroundings.js'
const angle=Math.PI/20, c=Math.cos(angle), s=Math.sin(angle)
const tilt=1/Math.sqrt(3), scale=1.6, tile=512, origin=[42.718,23.254]
const ground=[null,'#69bfd8','#b9d778','#93be66','#ed9063','#5cb582','#efc689','#c6bdad','#f1dc99','#e3d5bf','#dddfa9']
const roofs=['#cf4d30','#ec7942','#e66642','#d85437','#e99758','#b4674a']
const tin=['#a0a9b5','#ccb9a3','#b1becb','#ded6c9','#c7b9a7','#b8aba2']
const trees=[['#254e43','#5e9938','#c0d95e'],['#375628','#90b543','#d7eb6a'],['#214b45','#41865a','#98d05b'],['#315128','#72a137','#c9dc61']]
const cars=['#526b90','#c1462f','#f6f1dc','#32404d','#d5d4ce','#67858e','#e8af36','#848289']

function project(record,start){
 const xy=[]
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,area=0
 for(let i=start;i<record.length;i+=2){
  const x=(record[i]*c-record[i+1]*s)/2, y=(record[i]*s+record[i+1]*c)*tilt/2
  left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y)
  xy.push(x,y)
 }
 for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2)area+=xy[j]*xy[i+1]-xy[j+1]*xy[i]
 return {k:record[0],xy,left,right,top,bottom,area}
}

function inside(x,y,xy){
 let hit=false
 for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
  if((xy[i+1]>y)!==(xy[j+1]>y)&&x<(xy[j]-xy[i])*(y-xy[i+1])/(xy[j+1]-xy[i+1])+xy[i])hit=!hit
 }
 return hit
}

function prepare(raw){
 if(raw.origin?.[0]!==origin[0]||raw.origin[1]!==origin[1]||!raw.blocks?.length||!raw.roads?.length){
  throw Error('Incompatible isometric map data')
 }
 if(!crowns)crowns=Array.from({length:12},makeCrown)
 const areas=raw.ground.map(a=>project(a,1)).sort((a,b)=>b.k-a.k)
 const streets=raw.roads.map(a=>project(a,1)).sort((a,b)=>a.k-b.k)
 const block=(b,look)=>{
  const feature=project(b,3)
  feature.look=look
  feature.floors=b[1];feature.seed=b[2]
  feature.h=b[1]*3.2*Math.sqrt(1-tilt*tilt)
  if(look?.bands){
   const points=[]
   for(let i=3;i<b.length;i+=2)points.push([b[i],b[i+1]])
   feature.panels=roofSections(points,look.bands).map(({ring,colour})=>({
    xy:project([b[0],...ring.flat()],1).xy,colour
   }))
  }
  return feature
 }
 const scene=raw.blocks.map(b=>block(b,reference(b[2],b[3],b[4])))
 for(const {block:b,look} of additionalBuildings(raw)){
  scene.push(block([...b.slice(0,3),...b.slice(3).map(v=>2*v)],look))
  if(look.number==='96'){
   const span=[[-13,0],[13,0],[13,12],[-13,12]].flatMap(([u,v])=>arcade96.point(u,v))
   scene.push(block([2,3,804,...span.map(v=>2*v)],look))
  }
 }
 // Mapped tree points plus illustrative foliage confined to green spaces.
 function plant(x,y){
  const seed=Math.abs(Math.round(x*125+y*65))
  scene.push({k:-1,left:x,right:x,top:y,bottom:y,seed,h:4+seed%7*.8})
 }
 for(let i=0;i<raw.trees.length;i+=2){
  const x=raw.trees[i]/2,y=raw.trees[i+1]/2
  plant(c*x-s*y,(s*x+c*y)*tilt)
 }
 let seed=421
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const a of areas){
  if(a.k!==2&&a.k!==3)continue
  const n=Math.min(1900,Math.abs(a.area)/(a.k===3?145:420))
  for(let i=0;i<n;i++){
   const x=a.left+(a.right-a.left)*rnd(),y=a.top+(a.bottom-a.top)*rnd()
   if(inside(x,y,a.xy))plant(x,y)
  }
 }
 scene.sort((a,b)=>a.bottom-b.bottom)
 return {areas,streets,scene}
}

function outline(ctx,xy,dx=0,dy=0,close=true){
 ctx.beginPath()
 ctx.moveTo(xy[0]+dx,xy[1]+dy)
 for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i]+dx,xy[i+1]+dy)
 if(close)ctx.closePath()
}

// Prepaint the foliage once, not thousands of gradients on every pan.
let crowns
function makeCrown(_,variant){
 const [shade,leaf,light]=trees[variant%4]
 let seed=variant+19
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=96
 const ctx=canvas.getContext('2d')
 function crown(x,y,r){
  const grad=ctx.createRadialGradient(x-.47*r,y-.58*r,1,x,y,r)
  grad.addColorStop(0,light);grad.addColorStop(.58,leaf);grad.addColorStop(1,shade)
  ctx.fillStyle=grad
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
 }
 crown(48,48,41)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6+variant*.4
  crown(48+29*Math.cos(a),48+29*Math.sin(a),11+7*rnd())
 }
 ctx.globalAlpha=.6
 for(let i=0;i<36;i++){
  const a=rnd()*Math.PI*2,d=Math.sqrt(rnd())*30
  crown(45+d*Math.cos(a),43+d*Math.sin(a),7+8*rnd())
 }
 ctx.globalCompositeOperation='source-atop'
 ctx.globalAlpha=.38
 for(let i=0;i<520;i++){
  ctx.fillStyle=i%3?light:shade
  ctx.fillRect(rnd()*96,rnd()*96,1+rnd()*3,1+rnd()*2)
 }
 return canvas
}

function drawTree(ctx,t,detail){
 const x=t.left,y=t.top-t.h*.92,r=t.h*.83
 if(detail){
  ctx.fillStyle='#775e43'
  ctx.fillRect(x-.35,y+r*.65,.7,t.h*.3)
  ctx.drawImage(crowns[t.seed%crowns.length],x-r,y-r,2*r,2*r)
 }else{
  ctx.fillStyle=trees[t.seed%4][1]
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
 }
}

function traffic(ctx,{xy,k}){
 // Illustrative vehicles follow the bearing of major streets, not live data.
 for(let i=2;i<xy.length;i+=2){
  const x=xy[i-2],y=xy[i-1],dx=xy[i]-x,dy=(xy[i+1]-y)/tilt
  const len=Math.hypot(dx,dy)
  if(len<18)continue
  let seed=Math.abs(Math.floor(x*379+y*656))
  ctx.save()
  ctx.transform(dx/len,dy/len*tilt,-dy/len,dx/len*tilt,x,y)
  for(let d=8+seed%15;d<len-7;d+=17+seed%24){
   seed=(seed*109+83)%997
   const offset=(seed%2?1:-1)*k*.19
   ctx.fillStyle='#34334280';ctx.fillRect(d-1.6,offset-.9,4.7,2.1)
   ctx.fillStyle=cars[seed%8];ctx.fillRect(d-2.2,offset-1.1,4.4,1.9)
   ctx.fillStyle='#3c5068';ctx.fillRect(d-1.4,offset-1,2.95,1.7)
   ctx.fillStyle=cars[seed%8];ctx.fillRect(d-.8,offset-1,1.6,1.7)
  }
  ctx.restore()
 }
}

function building(ctx,b,z){
 const {xy,k,seed,h,floors,area,look}=b
 const tiled=look?['137','37','77'].includes(look.number):k===0||k===2||k===1&&seed%3===0
 const roof=look?.roof||(tiled?roofs:tin)[seed%6]
 for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
  const x=xy[j],y=xy[j+1],dx=xy[i]-x,dy=xy[i+1]-y
  if(dx*area>=0)continue
  const sunny=dx*dy<0
  ctx.fillStyle=look?.paint||(sunny?(seed%3===0?'#ffe4ac':'#fff8e7'):(seed%3===0?'#af9f92':'#afb2be'))
  outline(ctx,[x,y,x+dx,y+dy,x+dx,y+dy-h,x,y-h])
  ctx.fill()
  if(!sunny&&look?.paint){ctx.fillStyle='#192e4652';ctx.fill()}
  if(z<16||k===3||Math.abs(dx)<2.8)continue
  const count=Math.floor(Math.hypot(dx,dy/tilt)/(k===4?6:3.5))
  if(!count)continue
  const u=dx/count,v=dy/count
  // Local facade coordinates keep every window parallel to the street.
  ctx.save()
  ctx.transform(u,v,0,1,x,y-h)
  if(look?.trim){
   ctx.fillStyle=look.trim
   for(let f=0;f<floors;f++)ctx.fillRect(0,f*2.61+1.91,count,.52)
  }
  ctx.fillStyle=sunny?'#7b9bab':'#465b71'
  for(let a=0;a<count;a++){
   for(let f=0;f<floors;f++)ctx.fillRect(a+.26,f*2.61+.56,.47,1.27)
  }
  if(z>=17){
   ctx.fillStyle=sunny?'#e1d7bc':'#9199a6'
   for(let f=1;f<floors;f++)ctx.fillRect(0,f*2.61-.03,count,.21)
   if(count>=4){
    ctx.fillStyle='#535b66'
    ctx.fillRect(Math.floor(count/2)+.18,h-2.12,.64,2.12)
   }
  }
  if(k===1&&z>=17){
   for(let a=seed%3;a<count;a+=4){
    ctx.fillStyle=sunny?'#e4a178':'#aa7b63'
    ctx.fillRect(a+.03,.02,.94,h)
    for(let f=0;f<floors;f++){
     ctx.fillStyle='#667b85';ctx.fillRect(a+.1,f*2.61+.5,.8,1.2)
     ctx.fillStyle='#f9ecd4';ctx.fillRect(a,f*2.61+1.66,1,.62)
    }
   }
  }
  ctx.restore()
 }
 outline(ctx,xy,0,-h)
 ctx.fillStyle=roof;ctx.fill()
 if(b.panels){
  for(const panel of b.panels){
   outline(ctx,panel.xy,0,-h)
   ctx.fillStyle=panel.colour;ctx.fill()
  }
  outline(ctx,xy,0,-h)
 }
 if(z>=15){
  ctx.strokeStyle=tiled?'#a4593c':'#949798';ctx.lineWidth=.55;ctx.stroke()
 }
 if(z<16||k===3)return
 ctx.save();ctx.clip()
 ctx.strokeStyle=tiled?'#ffb079':'#f2eee2';ctx.lineWidth=1.55;ctx.stroke()
 if(tiled&&xy.length===8){
  // Two slopes with a ridge along the longer axis of rectangular roofs.
  const longer=Math.hypot(xy[2]-xy[0],(xy[3]-xy[1])/tilt)>Math.hypot(xy[4]-xy[2],(xy[5]-xy[3])/tilt)
  const [a,b,d,e]=longer?[0,2,4,6]:[2,4,6,0]
  ctx.fillStyle='#703f323c'
  outline(ctx,[xy[a],xy[a+1],xy[b],xy[b+1],(xy[b]+xy[d])/2,(xy[b+1]+xy[d+1])/2,(xy[e]+xy[a])/2,(xy[e+1]+xy[a+1])/2],0,-h)
  ctx.fill()
 }else if(z>=17){
  if(tiled){
   const slope=ctx.createLinearGradient(0,b.top-h,0,b.bottom-h)
   slope.addColorStop(0,'#ffb07077');slope.addColorStop(.48,'#ffc28b37')
   slope.addColorStop(.49,'#7c371d45');slope.addColorStop(1,'#792a1c17')
   ctx.fillStyle=slope;ctx.fill()
  }
  for(let x=b.left+5;x<b.right;x+=14){
   const y=(b.top+b.bottom)/2-h
   ctx.fillStyle='#857e7955';ctx.fillRect(x+1.2,y,3.8,2.4)
   ctx.fillStyle='#8c8f89';ctx.fillRect(x,y,3,1.8)
   ctx.fillStyle='#eee9dd';ctx.fillRect(x,y-1,3,1.8)
  }
 }
 ctx.restore()
}

function paint(canvas,coords,base,data){
 const z=coords.z, dpr=Math.min(2,window.devicePixelRatio||1)
 const ppm=scale*256*2**z/(2*Math.PI*6378137*Math.cos(origin[0]*Math.PI/180))
 const dx=base.x-coords.x*tile,dy=base.y-coords.y*tile
 const ctx=canvas.getContext('2d',{alpha:false})
 canvas.width=canvas.height=Math.round(tile*dpr)
 ctx.fillStyle='#eae3bf';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.scale(canvas.width/tile,canvas.width/tile)
 ctx.translate(dx,dy);ctx.scale(ppm,ppm)
 const x1=-dx/ppm-24,x2=(tile-dx)/ppm+24,y1=-dy/ppm-24,y2=(tile-dy)/ppm+24
 const visible=f=>f.right>=x1&&f.left<=x2&&f.bottom>=y1&&f.top<=y2
 ctx.lineJoin=ctx.lineCap='round'
 for(const a of data.areas){
  if(!visible(a))continue
  outline(ctx,a.xy)
  ctx.fillStyle=ground[a.k];ctx.fill()
  if(a.k===4||a.k===5){
   ctx.strokeStyle='#fff9de';ctx.lineWidth=.58;ctx.stroke()
   if(a.xy.length===8){
    const p=a.xy
    outline(ctx,[(p[0]+p[2])/2,(p[1]+p[3])/2,(p[4]+p[6])/2,(p[5]+p[7])/2],0,0,false)
    ctx.stroke()
   }
  }
 }
 const roads=data.streets.filter(a=>visible(a)&&(z>14||a.k>=4||a.k<0))
 for(const border of [true,false]){
  for(const a of roads){
   const w=a.k
   if(border&&w<4)continue
   ctx.strokeStyle=border?'#fff5dc':w===-4?'#75bbcc':w===-2?'#958c7c':w<4?'#fff1c8':w<7?'#b8b2a8':'#888b91'
   ctx.lineWidth=Math.abs(w)*.83+(border?3.2:0)
   outline(ctx,a.xy,0,0,false);ctx.stroke()
  }
 }
 if(z>=16){
  ctx.setLineDash([3.5,4])
  ctx.strokeStyle='#faf6e9';ctx.lineWidth=.5
  for(const a of roads)if(a.k>=9||a.k===-2){outline(ctx,a.xy,0,0,false);ctx.stroke()}
  ctx.setLineDash([])
  for(const a of roads)if(a.k>=8)traffic(ctx,a)
 }
 const items=data.scene.filter(a=>a.right+a.h*.7>=x1&&a.left<=x2&&a.bottom+a.h*.24>=y1&&a.top-a.h<=y2&&(z>14||a.k!==3))
 ctx.fillStyle='#2d38534a'
 for(const a of items){
  if(a.k===-1){
   if(z<16)continue
   ctx.beginPath();ctx.ellipse(a.left+a.h*.5,a.top,a.h*.97,a.h*.48,0,0,Math.PI*2);ctx.fill()
  }else{
   // Sweep the outline along the light vector so tower shadows meet the base.
   const xy=a.xy,ox=a.h*.6,oy=a.h*.24
   outline(ctx,xy,ox,oy)
   if(z>=16&&a.h>5){
    for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
     const x=xy[j],y=xy[j+1],u=xy[i],v=xy[i+1]
     if(((u-x)*oy-(v-y)*ox)*a.area<=0)continue
     ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineTo(u+ox,v+oy);ctx.lineTo(x+ox,y+oy);ctx.closePath()
    }
   }
   ctx.fill()
  }
 }
 for(const a of items){
  if(a.k===-1)drawTree(ctx,a,z>=16)
  else building(ctx,a,z)
 }
}

// Only fetch the district once, on demand, even if a record was opened first.
let pending
function loadScene(){
 return pending??=fetch(new URL('./data/iso-lyulin.json',import.meta.url)).then(r=>{
  if(!r.ok)throw Error('Map '+r.status)
  return r.json()
 }).then(prepare).catch(error=>{pending=null;throw error})
}

export async function picture(canvas,point,close){
 const data=await loadScene()
 if(!canvas.isConnected)return
 const rad=Math.PI/180,unit=6378137*Math.cos(origin[0]*rad)
 const x=(point[1]-origin[1])*rad*unit
 const y=(Math.asinh(Math.tan(origin[0]*rad))-Math.asinh(Math.tan(point[0]*rad)))*unit
 const area=surroundings[point[2]]
 const z=close?18:area?17.2:17.5,ppm=scale*256*2**z/(2*Math.PI*unit)
 // Keep the focus on the actual map point, with space above it for the skyline.
 paint(canvas,{x:0,y:0,z},{x:tile*.5-(c*x-s*y)*ppm,y:tile*.56-(s*x+c*y)*tilt*ppm},data)
 if(!area)return
 // paint() leaves the local metre transform in place. Mark only the
 // referenced feature, never a guessed length of completed work.
 const ctx=canvas.getContext('2d')
 const xy=[]
 for(let i=0;i<area.xy.length;i+=2){
  const u=area.xy[i],v=area.xy[i+1]
  xy.push(c*u-s*v,(s*u+c*v)*tilt)
 }
 if(area.kind==='doors'){
  for(let i=0;i<xy.length;i+=2){
   ctx.beginPath()
   ctx.arc(xy[i],xy[i+1],4,0,Math.PI*2)
   ctx.fillStyle='#17589c';ctx.fill()
   ctx.lineWidth=1.6;ctx.strokeStyle='#fff';ctx.stroke()
  }
  return 'Сините точки са входове на метрото.'
 }
 const street=area.kind==='street',design=area.kind==='design'
 outline(ctx,xy,0,0,!street)
 ctx.lineWidth=street?4.6:2.55
 ctx.strokeStyle='#fff';ctx.stroke()
 ctx.lineWidth=street?2.7:1.55
 ctx.strokeStyle=design?'#b32c20':'#006353'
 if(!street)ctx.setLineDash([4.2,2])
 ctx.stroke()
 if(street)return 'Зелената линия следва улицата. Точният участък е описан в документа.'
 if(design)return 'Червеният пунктир очертава плочата на паркинга по проект.'
 return 'Зеленият пунктир показва границата на терена.'
}

// Keep source coordinates and distances geographic. Transform only points sent
// to Leaflet, and unproject any clicks before doing a geographic lookup.
// enable() changes marker projection immediately and resolves after loading.
export function createIsometric(map,places){
 const base=map.project(origin,0)
 const originalBounds=map.options.maxBounds
 let active=false,layer,ready=false
 function convert(position,inverse){
  const point=L.latLng(position)
  if(!active)return [point.lat,point.lng]
  let {x,y}=map.project(point,0).subtract(base)
  if(inverse){x/=scale;y/=scale*tilt}
  const out=inverse?[c*x+s*y,c*y-s*x]:[(c*x-s*y)*scale,(s*x+c*y)*scale*tilt]
  const loc=map.unproject(base.add(out),0)
  return [loc.lat,loc.lng]
 }
 const transform=p=>convert(p,false),unproject=p=>convert(p,true)
 // Leaflet bounds are rectangular. Keep a pan into their rotated corners
 // from leaving the viewport centered outside the underlying map extract.
 function clampCenter(){
  const [lat,lng]=unproject(map.getCenter()),[[a,b],[d,e]]=places.bounds
  const adjusted=transform([Math.min(d,Math.max(a,lat)),Math.min(e,Math.max(b,lng))])
  if(map.project(adjusted).distanceTo(map.project(map.getCenter()))>1)map.panTo(adjusted,{animate:false})
 }
 function switchMode(on){
  if(active===on)return
  const current=unproject(map.getCenter())
  active=on
  map.setMaxBounds(null)
  if(!on){
   map.off('moveend',clampCenter)
   layer?.remove()
  }
  map.setView(transform(current),map.getZoom(),{animate:false})
  if(on){
   const [[a,b],[d,e]]=places.bounds
   map.setMaxBounds(L.latLngBounds([[a,b],[a,e],[d,b],[d,e]].map(transform)))
   map.on('moveend',clampCenter)
   layer.addTo(map)
  }else map.setMaxBounds(originalBounds)
 }
 async function enable(){
  if(!layer){
   layer=L.gridLayer({tileSize:tile,noWrap:true,keepBuffer:1,updateWhenIdle:true,updateWhenZooming:false})
   layer.createTile=()=>document.createElement('div')
  }
  switchMode(true)
  if(ready)return
  try{
   const data=await loadScene()
   if(ready)return
   layer.createTile=coords=>{
    const canvas=document.createElement('canvas')
    paint(canvas,coords,map.project(origin,coords.z),data)
    return canvas
   }
   if(active)layer.redraw()
   ready=true
  }catch(error){
   if(active){switchMode(false);map.fire('isoerror',{error})}
  }
 }
 function circle(center,radius,options={}){
  if(!active)return L.circle(center,{...options,radius})
  const {lat,lng}=L.latLng(center),dy=radius/111195,dx=dy/Math.cos(lat*Math.PI/180)
  return L.polygon(Array.from({length:64},(_,i)=>{
   const a=i*Math.PI/32
   return transform([lat+dy*Math.sin(a),lng+dx*Math.cos(a)])
  }),options)
 }
 return {enable,disable:()=>switchMode(false),transform,unproject,circle,
  fit:(center,radius)=>map.fitBounds(active?circle(center,radius).getBounds():L.latLng(center).toBounds(radius*2),{padding:[12,12]})}
}
