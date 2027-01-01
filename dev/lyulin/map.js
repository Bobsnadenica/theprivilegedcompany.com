import {t as ui,bg as bulgarian} from './language.js?v=morning1'
import {colors} from './sites.js'
import {dist,clamp} from './world.js'
import {itinerary} from './directions.js?v=guide41'
export function navigator(game,mini){
 const {city}=game
 const local=(city.data.businesses||[]).filter(s=>!s.indoor)
 const arcades=local.filter(s=>s.category==='casino')
 const [x0,z0,x1,z1]=city.data.bounds
 const dotRadius=width=>width<540?9:7.6
 const district={W:x1-x0+60,H:z1-z0+70,X:30-x0,Z:35-z0}
 const full={W:5850,H:4680,X:2240,Z:2000}
 const park=city.data.park
 const {W:width,H:height,X:bx,Z:bz}=full
 const views=new WeakMap()
 const base=document.createElement('canvas')
 base.width=width*.6;base.height=height*.6
 const ctx=base.getContext('2d')
 ctx.scale(base.width/width,base.height/height)
 ctx.fillStyle='#15394b';ctx.fillRect(0,0,width,height)
 ctx.translate(bx,bz)
 function path(c,xy){
  c.beginPath()
  for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
 }
 for(const [k,...xy] of city.data.ground){
  if(k<=6){path(ctx,xy);ctx.fillStyle=k===1?'#318ea9':'#23594e';ctx.fill()}
 }
 if(park){
  for(const [zones,color] of [[park.rings,'#327b56'],[park.woods,'#255f4b'],[park.water,'#45b8cf']]){
   ctx.fillStyle=color
   for(const xy of zones){path(ctx,xy);ctx.fill()}
  }
  path(ctx,park.shortcut);ctx.lineWidth=2.8;ctx.strokeStyle='#c8e088'
  ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([])
  for(const [,k,w,...xy] of park.trails){
   path(ctx,xy);ctx.lineWidth=w+(k?1.5:.6)
   ctx.strokeStyle=['#a5a775','#e6dec1','#df9075'][k];ctx.stroke()
  }
 }
 for(const school of [city.data.school,city.data.pasteur].filter(Boolean)){
  path(ctx,school.outline);ctx.fillStyle='#24554e';ctx.fill()
  ctx.lineWidth=1.6;ctx.strokeStyle='#dbb676'
  for(const xy of school.segments){path(ctx,xy);ctx.stroke()}
 }
 for(const [id,b] of city.data.blocks.entries()){
  if(city.data.facts?.[id]?.underground)continue
  path(ctx,b.slice(3));ctx.fillStyle='#416074';ctx.fill()
 }
 ctx.lineCap=ctx.lineJoin='round'
 for(const [w,,, ...xy] of city.data.roads){
  if(w<4)continue
  path(ctx,xy);ctx.strokeStyle=w<6?'#527489':w>=7.5?'#b8cacf':'#7a9aaa'
  ctx.lineWidth=w;ctx.stroke()
 }
 path(ctx,city.data.track.flat());ctx.strokeStyle='#ff8055';ctx.lineWidth=6;ctx.stroke()
 const route=itinerary(game)
 function draw(canvas,large=false,overlay={}){
  const c=canvas.getContext('2d'),p=game.player,t=game.target
  const extent=overlay.extended?full:district
  if(large)views.set(canvas,extent)
  const {W,X,Z}=extent
  const w=canvas.width,h=canvas.height,scale=large?w/W:1.75
  const {points,guide,offRoad}=route.view()
  c.save()
  c.fillStyle='#0c2437';c.fillRect(0,0,w,h)
  c.translate(large?X*scale:w*.5,large?Z*scale:h*.5)
  c.scale(scale,scale)
  if(!large)c.translate(-p.x,-p.z)
  if(large)c.drawImage(base,-bx,-bz,width,height)
  else{
   // Blit the visible window under the radar. The extra margin protects
   // texture filtering at the edges of the circle.
   const dx=w/(2*scale)+1,dz=h/(2*scale)+1,sx=base.width/width,sz=base.height/height
   c.drawImage(base,(p.x+bx-dx)*sx,(p.z+bz-dz)*sz,2*dx*sx,2*dz*sz,p.x-dx,p.z-dz,2*dx,2*dz)
  }
  c.lineCap=c.lineJoin='round'
  const unit=(large?2.45:1)/scale
  function spot(q,fill,r,label){
   if(!large&&(Math.abs(q.x-p.x)*scale>w/2+r+14||Math.abs(q.z-p.z)*scale>h/2+r+14))return
   c.fillStyle=fill;c.strokeStyle='#0e223c';c.lineWidth=unit*2.7
   c.beginPath();c.arc(q.x,q.z,r*unit,0,Math.PI*2);c.fill();c.stroke()
   if(label){
    c.fillStyle='#10213a';c.font=`900 ${unit*14}px sans-serif`;c.textAlign='center';c.textBaseline='middle'
    c.fillText(ui(label),q.x,q.z+unit)
   }
  }
  const compact=large&&canvas.clientWidth<540
  if(large){
   c.font='900 '+(compact?103:72)+'px Manrope, sans-serif';c.textAlign='center'
   for(const [east,south,label] of city.data.quarters){
    const z=clamp(south,z0+85,z1-85)
    const n=label.match(/\d+/)?.[0]
    const title=ui(n?'Люлин '+n:'Център')
    c.fillStyle='#fff5d5';c.strokeStyle='#15394b';c.lineWidth=compact?24:12
    const sx=east+(n==='2'?-56:n==='1'?103:n==='7'?-130:0)
    const sz=z+(n==='7'?101:0)
    c.strokeText(title,clamp(sx,x0+245,x1-245),sz);c.fillText(title,clamp(sx,x0+245,x1-245),sz)
   }
  }
  if(park&&!overlay.plans&&!overlay.route){
   if(large&&overlay.extended){
    c.font='900 '+(compact?174:119)+'px sans-serif'
    c.fillStyle='#ddffbd';c.strokeStyle='#123934'
    c.strokeText(ui('Западен парк'),810,1600);c.fillText(ui('Западен парк'),810,1600)
   }
   for(const q of park.visits)if(large?overlay.extended:dist(p,q)<126)spot(q,'#aff598',12,q.id==='west-park'?'⚑':'')
  }
  const transit=overlay.route||p.route
  if(transit&&!overlay.plans){
   const index=overlay.index??Math.max(0,p.next-1)
   c.save()
   c.beginPath()
   for(const [x,z] of transit.path)c.lineTo(x,z)
   c.strokeStyle='#07172d';c.lineWidth=11*unit;c.stroke()
   c.strokeStyle='#ffcb48';c.lineWidth=5*unit;c.stroke()
   for(const [i,t] of transit.stops.entries())spot(t.pole,i===index?'#ffcd46':'#e0efe9',large?10:6)
   c.restore()
   if(overlay.route){
    spot(transit.stops[index].pole,'#ffcb48',22,'А')
    spot(transit.stops.at(-1).pole,'#7ff1d7',20,'Б')
    c.restore()
    return
   }
  }
  if(overlay.plans||!large){
   for(const q of city.plans||[]){
    if(!large&&dist(p,q)>170)continue
    c.save()
    c.strokeStyle=q.parcel&&!q.started?'#ff5d63':'#ffb13b';c.lineWidth=2.2*unit
    if(!q.uncertain){
     path(c,q.flat);c.closePath()
     c.fillStyle=q.parcel&&!q.started?'#ff485455':'#ffc04c44';c.fill()
     c.stroke()
    }
    if(large)spot(q,c.strokeStyle,10)
    c.restore()
   }
   if(overlay.plans){c.restore();return}
  }
  const tram=p===game.tram
  if(t&&!tram){
   c.beginPath();c.moveTo(p.x,p.z)
   const tail=offRoad||guide&&guide.gap>5
   for(let i=1;i<points.length-(tail?1:0);i++)c.lineTo(points[i].x,points[i].z)
   c.strokeStyle='#0e223e';c.lineWidth=13*unit;c.stroke()
   c.strokeStyle=t.field?'#66f3ff':'#ffcd4b';c.lineWidth=7*unit;c.stroke()
   if(tail){
    c.save()
    c.beginPath();c.moveTo(guide?.stop.x??p.x,guide?.stop.z??p.z)
    if(guide?.gate)c.lineTo(guide.gate.x,guide.gate.z)
    c.lineTo(t.x,t.z)
    c.setLineDash([6*unit,7*unit]);c.strokeStyle='#fff9de';c.lineWidth=4*unit;c.stroke()
    c.restore()
   }
  }
  // Detailed signs are already visible at street scale. Keep the overview
  // legible and show only small nearby markers at walking scale.
  for(const s of arcades){
   if(!large&&dist(s,p)>150)continue
   const [x,z]=s.door,r=unit*(large?7:9)
   c.fillStyle='#ffcf79';c.strokeStyle='#301e2f';c.lineWidth=2*unit
   c.beginPath();c.moveTo(x,z-r);c.lineTo(x+r*.75,z);c.lineTo(x,z+r);c.lineTo(x-r*.75,z);c.closePath();c.fill();c.stroke()
  }
  if(!large){
   for(const s of local){
    if(s.category==='casino')continue
    if((s.x-p.x)**2+(s.z-p.z)**2>105**2)continue
    const [x,z]=s.door
    if(s.pinOnly){
     c.strokeStyle='#c1d9e7';c.lineWidth=unit
     c.strokeRect(x-3,z-3,6,6)
    }else{
     c.fillStyle=s.canopy?'#ffe9a5':'#b1f5da'
     c.fillRect(x-3,z-3,6,6)
    }
   }
  }
  for(const s of city.data.shops){
   if(!large&&dist(s,p)>150)continue
   const size=unit*(large?7.2:10)
   c.fillStyle='#82efc6';c.strokeStyle='#082c37';c.lineWidth=2*unit
   c.beginPath();c.rect(s.x-size,s.z-size,size*2,size*2);c.fill();c.stroke()
   if(!large){
    c.font=`bold ${12*unit}px sans-serif`;c.textAlign='center';c.textBaseline='top'
    c.lineWidth=4*unit
    c.strokeText(s.brand,s.x,s.z+size*1.35);c.fillText(s.brand,s.x,s.z+size*1.35)
   }
  }
  for(const [x,z] of city.data.metro)spot({x,z},'#a1d3ff',large?13:10,'М')
  for(const s of city.stops)spot(s.platform,'#ffb850',large?6:8,large?'':'8')
  if(!large){
   for(const q of city.poles)if(dist(p,q)<145)spot(q,'#a8defa',8)
   for(const [x,z,,src] of city.data.stairways||city.data.entrances)if(dist(p,{x,z})<145)spot({x,z},src?.model?'#ffd172':'#a1d3ff',7)
  }
  for(const dog of game.dogs)if(!dog.met)spot(dog,'#ffaacc',large?12:9,large?'♥':'')
  if(!large)for(const bus of city.buses||[])if(bus!==p&&dist(bus,p)<137)spot(bus,bus.route.mode==='ТБ'?'#65d6ff':'#ffb850',11,bus.route.number)
  if(!tram)spot(game.tram,'#ff815e',14,'8')
  if(game.player!==game.van)spot(game.van,'#fff9e9',13,bulgarian?'Б':'V')
  if(t&&!tram)spot(t,game.nav?'#5be6fc':'#ffdc45',14,'◆')
  for(const s of game.sites||[]){
   if(!s.outline||!large&&dist(s,p)>240)continue
   c.save()
   path(c,s.outline.flatMap(v=>[v.x,v.z]));c.closePath()
   c.fillStyle='#ff475d59';c.fill()
   c.strokeStyle='#ff5669';c.lineWidth=2*unit;c.setLineDash([6*unit,4*unit]);c.stroke()
   c.restore()
  }
  for(const s of game.sites||[]){
   if(!s.pin||!large&&dist(s.pin,p)>140)continue
   const size=large?dotRadius(canvas.clientWidth):11
   const loc=large?s:s.pin
   c.shadowColor=colors[s.level];c.shadowBlur=large?8:4
   spot(loc,colors[s.level],size,s.level==='check'?'!':large?'':'€')
   c.shadowBlur=0
  }
  const police=game.encounter
  if(police.wanted&&police.where){
   const pos=police.where
   c.save()
   c.fillStyle='#fe675529';c.strokeStyle='#ff9586';c.lineWidth=2*unit;c.setLineDash([6*unit,4*unit])
   c.beginPath();c.arc(pos.x,pos.z,police.response.range,0,Math.PI*2);c.fill();c.stroke()
   c.restore()
  }
  if(!large&&!game.passage)for(const a of game.encounter.actors){
   if(a.officer&&a.model.visible&&!a.hit&&!a.dead&&!a.fight?.down)spot(a,a.fight?'#ff8b82':'#82c4ff',12,bulgarian?'П':'P')
  }
  c.translate(p.x,p.z);c.rotate(-p.yaw);c.scale(unit,unit)
  path(c,[0,20,13,-13,0,-8,-13,-13]);c.closePath()
  c.fillStyle='#5be6fc';c.strokeStyle='#10213a';c.lineWidth=3.5;c.fill();c.stroke()
  c.restore()
 }
 function pick(x,y,canvas,precision){
  // Invert the same uniform scale as draw(), including the map padding.
  const {W,H,X,Z}=views.get(canvas)||district
  const point=views.get(canvas)===full?{x:x*W-X,z:y*H-Z}:
   {x:clamp(x*W-X,x0+9,x1-9),z:clamp(y*H-Z,z0+9,z1-9)}
  // A generous touch target helps with dossiers but would pull a
  // teleport over a hundred metres away on a narrow phone.
  const width=canvas.clientWidth
  const radius=precision ? (dotRadius(width)+1.35)*2.45*W/canvas.width : Math.max(42,12*W/width)
  let site=null
  for(const s of game.sites||[]){
   if(s.pin&&dist(s,point)<radius&&(!site||dist(s,point)<dist(site,point)))site=s
  }
  const visit=views.get(canvas)===full&&!site?park.visits.find(q=>dist(q,point)<12*2.45*W/canvas.width):null
  return {point,site,visit}
 }
 return {preview:route.preview,guidance:()=>route.view().guide,gate:()=>route.view().gate,small:()=>draw(mini),large:(c,overlay)=>draw(c,true,overlay),pick}
}
