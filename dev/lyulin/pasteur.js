// 40. СУ, ул. Иван Бойчев 17. Coordinates are in the district's half-metre
// OSM grid. A court is scenery, never a new spending pin or a parcel match.
import {walk} from './world.js'

const point=(x,z)=>({x,z})
const line=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const gate=(x,z,axis,width=3.6)=>({x,z,yaw:axis,width})
const entrance={x:1010.3,z:-45.8,yaw:-.649}
const courts=[
 // W1549317102–107, W1547242521/27 and W1549494806. Centre line ends, width.
 ['basket',1028.75,-39.5,1048,-24.75,13.3],
 ['basket',1037.75,-51,1057,-36.25,13.3],
 ['basket',1018.25,-26.75,1037.25,-11.75,13.3],
 ['football',1051.75,-61,1084.25,-36,17.4],
 ['football',971.25,-66.75,949.5,-38.25,12.6],
 ['football',1066.5,-28.25,1044.25,.25,16.9],
 ['football',1035,17.75,1011.25,48,16.8],
 ['volley',1017.5,17.25,1006.5,31.25,8.9],
 ['track',1015.5,-13.75,984,26.75,7.5]
].map(([sport,x,z,u,v,width])=>({sport,x:(x+u)/2,z:(z+v)/2,
 yaw:line(point(x,z),point(u,v)),width,length:Math.hypot(u-x,v-z)}))

export function pasteur(district,facts){
 const plot=district.ground?.find(a=>a[0]===8&&a[1]===907&&a[2]===-17)
 const wings=[[1366,615,[949,-21],[985,-68]],[646,785,[960,-13.5]],[855,886],[723,499,[1012,-44.5]]]
 if(plot?.at(-1)!==77.5||!wings.every(([i,key])=>district.blocks[i]?.[2]===key))return null
 for(const [id,,...entrances] of wings)facts[id]={...facts[id],campus:40,entrances,colour:'#f7f2dd'}
 const outline=plot.slice(1)
 const segments=[],gates=[]
 function edge(a,b,portals=[]){
  const yaw=line(a,b)
  let last=a
  for(const [x,z,width] of portals){
   const g=gate(x,z,yaw-Math.PI/2,width)
   gates.push(g)
   const left=walk(g,yaw,-width*.5)
   segments.push([last.x,last.z,left.x,left.z])
   last=walk(g,yaw,width*.5)
  }
  segments.push([last.x,last.z,b.x,b.z])
 }
 for(let i=0;i<outline.length;i+=2){
  const j=(i+2)%outline.length
  // Nodes 179606855, 14094578344, 14094578348, 14094578329.
  const a=point(outline[i],outline[i+1]),b=point(outline[j],outline[j+1])
  if(i===6||j===6){
   const g=point(1002.5,-122)
   if(i===6){gates.push(gate(g.x,g.z,.03,5));edge(walk(g,line(g,b),2.5),b)}
   else edge(a,walk(g,line(g,a),2.5))
  }else edge(a,b,({12:[[1104.5,-25,4.6]],18:[[934,7.5,3.8],[916.5,-8.5,3.6]]})[i])
 }
 // Separate fence and two openings on the south pitches (W1547242528).
 const cage=[[994.5,35.5],[1018,54],[1042,23],[1018.5,4.5]].map(p=>point(...p))
 cage.forEach((a,i)=>edge(a,cage[(i+1)%4],i===3?[[1017.5,6,2.4],[995.5,34,2.4]]:[]))
 const visit={id:'school-40',category:'school',bg:'40. СУ „Луи Пастьор“ · ул. Иван Бойчев 17',
  en:'40th school Louis Pasteur',source:'https://www.openstreetmap.org/way/17340273',
  x:1043,z:-9,door:[entrance.x,entrance.z],tilt:-.152}
 const trees=[[933,-36],[924,-24],[935,-23],[952,17],[982,-87],[971,-78],[955,-60],
  [1005,-108],[1020,-102],[1042,-91],[1066,-70],[1091,-52],[1092,-33],[1080,-12],
  [1047,16],[1032,37],[1008,60],[1000,51],[992,45],[972,21],[994,-21],[1000,-27]]
 return {visit,outline,segments,gates,courts,trees}
}

export function paintPasteur(yard,shape){
 shape(yard.outline,'#aaa79f')
 for(const [x,z] of yard.trees)shape([x-1,z,x+1,z],null,'#758450',3.65)
 for(const s of yard.segments)shape(s,null,'#47342266',.55)
 paintCourts(yard.courts,shape)
}

// Keep the painted lines inside each mapped pitch, parallel to its long
// edge. The two individually modelled schools paint their own grounds last.
export function mappedCourts(data){
 const result=[]
 for(const [id,sport] of Object.entries(data.pitches||{})){
  const [,...xy]=data.ground[id]
  if(xy.length!==8)continue
  const corners=Array.from({length:4},(_,i)=>point(xy[i*2],xy[i*2+1]))
  const mid=i=>{
   const a=corners[i],b=corners[(i+1)%4]
   return point((a.x+b.x)/2,(a.z+b.z)/2)
  }
  const span=i=>Math.hypot(mid(i).x-mid(i+2).x,mid(i).z-mid(i+2).z)
  const i=span(0)>span(1)?0:1
  const a=mid(i),b=mid(i+2),width=span(1-i),length=span(i)
  if(width<6||length<12)continue
  result.push({sport:({basketball:'basket',volleyball:'volley'})[sport]||sport,
   yaw:line(a,b),x:(a.x+b.x)/2,z:(a.z+b.z)/2,width,length})
 }
 return result
}

export function paintCourts(courts,shape){
 for(const c of courts){
  const l=c.width*.5-.55,d=c.length*.5-.8
  function path(points,fill=null,color='#f7eed1',width=.15){
   shape(points.flatMap(([u,v])=>{const p=walk(c,c.yaw,v,u);return [p.x,p.z]}),fill,color,width)
  }
  const rect=(a,b,r,t,...ink)=>path([[a,b],[r,b],[r,t],[a,t],[a,b]],...ink)
  const circle=(u,v,r,fill)=>path(Array.from({length:33},(_,i)=>[u+r*Math.sin(i*Math.PI/16),v+r*Math.cos(i*Math.PI/16)]),fill)
  if(c.sport==='track'){
   rect(-l,-d,l,d,'#ad5840')
   for(let j=1;j<6;j++)path([[-l+j*l/3,-d],[-l+j*l/3,d]])
   for(const s of [-1,1])path([[-l,s*(d-2)],[l,s*(d-2)]])
   continue
  }
  if(c.sport==='tennis'){
   rect(-l,-d,l,d,'#507781')
   rect(-l*.76,-d,l*.76,d)
   rect(-l*.76,-d*.54,l*.76,d*.54)
   path([[0,-d*.54],[0,d*.54]])
   path([[-l,0],[l,0]],null,'#f8f6dd',.29)
   continue
  }
  const basket=c.sport==='basket',volley=c.sport==='volley'
  rect(-l-.5,-d-.68,l+.5,d+.68,basket?'#b6654a':'#888c75',null)
  rect(-l,-d,l,d,basket?'#467e82':volley?'#c8805a':'#568357')
  if(!volley)circle(0,0,basket?1.56:2.45)
  path([[-l,0],[l,0]])
  for(const s of [-1,1]){
   if(volley)path([[-l,3*s],[l,3*s]])
   else if(basket){
    rect(-2,-s*d,2,-s*(d-4.1),'#b56548')
    circle(0,-s*(d-4.1),1.52)
    path(Array.from({length:27},(_,j)=>[5*Math.cos(j*Math.PI/26),s*(d-1-5*Math.sin(j*Math.PI/26))]))
   }else{
    rect(-l*.69,d*s,l*.69,(d-4.4)*s)
    circle(0,s*(d-5.8),.16,'#fff')
   }
  }
 }
}

export function pasteurProps(city,site,board,low){
 const yard=city.data.pasteur
 if(!yard)return
 const steel=0x3c5961,white=0xe7ebdf,blue=0x1b5082,amber=0xe8a328
 const block=(p,w=.09)=>city.addBarrier(p.x,p.z,p.x,p.z,w,'metal')
 // Blue glazed entrance, stone thresholds, canopy and cast concrete planters.
 const {yaw}=entrance,b=site(entrance,yaw)
 b(blue,0,1.52,.17,5.02,3.04,.36)
 for(let i=-2;i<=2;i++){
  b(i%2?0x2c4958:0x426174,i*.965,1.68,.37,.878,2.23,.08)
  b(0xa6c1ca,i*.965,2.34,.425,.899,.058,.046)
  b(0xefdbaf,i*.965-.34,1.33,.47,.035,.43,.045)
 }
 for(let j=0;j<3;j++)b(j%2?0x877b6b:0xab9f90,0,.048+j*.075,1.22-j*.16,6.1,.096,2.44-j*.32)
 b(white,0,3.12,1.21,6.48,.24,2.44)
 b(blue,0,3.27,2.39,6.52,.155,.18)
 b(0x243f5b,0,3.94,.27,5.95,1.43,.17)
 board(walk(entrance,yaw,.33),3.94,yaw,5.91,1.41,'school','„Луи Пастьор“',null,'40')
 for(const s of [-1,1]){
  b(0xf6e4bc,s*2.83,1.52,2.1,.21,3.05,.21)
  b(steel,s*2.83,1.06,1.52,.048,.057,2.72)
  b(steel,s*2.83,.56,.47,.057,1,.057)
  block(walk(entrance,yaw,2.1,2.83*s),.16)
  for(const offset of [5.4,8.5]){
   const u=offset*s
   b(0x948573,u,.28,4.24,2.37,.56,.82)
   b(0xb9ac94,u,.56,4.24,2.46,.11,.93)
   for(let i=-2;i<=2;i++)b(i%2?0x697b2e:0x4a692b,u+i*.42,.71,4.24,.48,.42+.14*Math.cos(i*3),.71)
   const a=walk(entrance,yaw,4.24,u-1),q=walk(entrance,yaw,4.24,u+1)
   city.addBarrier(a.x,a.z,q.x,q.z,.42,'wall')
  }
 }
 for(const g of yard.gates){
  const box=site(g,g.yaw)
  for(const s of [-1,1]){
   box(steel,s*g.width/2,1.08,0,.158,2.16,.158)
   box(amber,s*g.width/2,2.18,0,.192,.078,.192)
  }
  if(g.width>=3.5)board(walk(g,g.yaw,0,g.width/2+1.24),1.45,g.yaw,2.18,.56,'school','„Луи Пастьор“',null,'40')
 }
 for(const t of yard.courts){
  if(t.sport==='track')continue
  for(const s of [-1,1]){
   const volley=t.sport==='volley',a=t.yaw+(s>0?Math.PI:0)
   const p=volley?walk(t,t.yaw,0,t.width*s/2):walk(t,t.yaw,-s*(t.length/2-.28))
   const box=site(p,a)
   if(t.sport==='basket'){
    box(steel,0,1.67,0,.115,3.34,.14)
    box(blue,0,.66,0,.218,1.31,.235)
    box(steel,0,3.31,.71,.12,.105,1.42)
    box(steel,0,2.95,.69,.085,.081,1.48,0,0,-.52)
    box(white,0,3.34,1.43,1.77,1.1,.082)
    for(const dir of [-1,1]){
     box(0xc75823,.31*dir,3.32,1.481,.04,.45,.012)
     box(0xc75823,0,3.32+.222*dir,1.481,.66,.041,.013)
    }
    const n=low?8:14
    for(let i=0;i<n;i++){
     const rad=i*2*Math.PI/n
     const ring=walk(p,a,1.77+.225*Math.cos(rad),-.225*Math.sin(rad))
     const segment=site(ring,a+rad)
     segment(0xc03811,0,3.05,0,1.48/n,.04,.043)
     if(i%2===0)segment(white,0,2.88,-.04,.019,.347,.019,0,0,-.21)
    }
    block(p,.15)
   }else if(volley){
    box(steel,0,1.3,0,.086,2.6,.086)
    if(s===1)for(let k=0;k<6;k++)site(t,t.yaw)(white,0,2.4-k*.17,0,t.width,.024,.027)
    block(p)
   }else{
    for(const side of [-1,1]){
     box(white,1.64*side,1,0,.093,2,.093)
     box(steel,1.64*side,1,-.43,.06,2.17,.06,0,0,.404)
     block(walk(p,a,0,1.64*side))
    }
    box(white,0,2,0,3.36,.097,.097)
    for(let j=0;j<=12;j++)box(0xbdc3ba,(j-6)*.269,1,-.44,.023,2.16,.023,0,0,.398)
    for(let j=0;j<8;j++)box(0xa6afa6,0,j*.25,-.85+j*.107,3.3,.019,.024)
   }
  }
 }
 for(const p of [point(941,-13.5),point(948,-29)]){
  const table=site(p,yaw)
  table(0x356475,0,.761,0,1.53,.08,2.74)
  table(white,0,.905,0,1.76,.197,.028)
  for(const s of [-1,1])table(steel,0,.35,s*.88,1.25,.69,.2)
  const a=walk(p,yaw,-.88),q=walk(p,yaw,.88)
  city.addBarrier(a.x,a.z,q.x,q.z,.65,'wall')
 }
}
