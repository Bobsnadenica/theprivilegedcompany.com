// 51, Pancho Vladigerov Blvd. Hand-modelled street elevations on the OSM
// footprint. Proportions are estimates from the June 2025 street views.
// The street corner is the origin. Local x follows the short shop frontage
// towards the adjoining house, local v points into the block.
import {Vector2} from '../wreckshift/vendor/three.module.min.js'

const office='n11964287569'
const base=6.92,storey=3.04,crown=base+8*storey
const chalk=0xefe9d4,grey=0xa8a7a3,frame=0x272d36,wood=0x67493d,stone=0x56545a,rail=0x454954
const pos=(x,v)=>new Vector2(443+.953583*x+.301131*v,-675-.301131*x+.953583*v)

export function cornerBuilding(district,facts,businesses){
 const shop=businesses.find(s=>s.id===office)
 const block=shop?.block,b=district.blocks[block]
 if(!b||b[2]!==914158154%997||b[3]!==443||b[4]!==-675||b.length!==17)return null
 facts[block]={...facts[block],style:'vladigerov-51',height:crown,levels:10}
 // The adjoining, lower house on Filipovsko Shose has a separate
 // facade. Match its footprint, never a transient city array index.
 const next=district.blocks.findIndex(b=>b[2]===628075145%997&&b[3]===467&&b[4]===-664&&b[1]===6)
 if(next>=0)facts[next]={...facts[next],style:'filipovsko-40',colour:'#eee3cd'}
 for(const s of businesses)if(s.block===block){
  s.bg=(s.generic?s.name:s.brand)+' · бул. Панчо Владигеров 51'
  s.en=s.brand+' · 51 Pancho Vladigerov Blvd.'
  if(s.id===office)s.bg='Еконт Люлин 8 Щастие · бул. Панчо Владигеров 51'
 }
 // A pavement across the boulevard for a full view. Shop links still
 // approach their own doors, with no change to walking or vehicle physics.
 const visit={id:'vladigerov-51',category:'architecture',bg:'Бул. „Панчо Владигеров“ 51 · Люлин 8',
  en:'51 Pancho Vladigerov Blvd.',x:431,z:-705,door:[443,-669],tilt:-.397,
  panorama:'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.72417,23.25922&heading=126&pitch=21&fov=86',
  source:'https://www.openstreetmap.org/way/914158154'}
 return {block,visit}
}

export function paintForecourt(shape){
 // Two stretches of pavers meet at the corner, without cutting the road.
 const path=(p,...style)=>shape(p.flatMap(([x,v])=>pos(x,v).toArray()),...style)
 path([[-31.4,22],[0,.3],[20,.3],[20,-8.4],[2.5,-8.4],[-31.9,16.3]],'#bbb9b0')
 for(let j=1;j<=7;j++){
  const t=-j*1.04
  path([[-31.4,21.53+t],[0,t],[19.9,t]],null,'#6c68634f',.09)
 }
 for(let x=0;x<20;x+=1.36)path([[x,.1],[x,-8.36]],null,'#77757161',.086)
 path([[12,-8.25],[19.65,-8.25],[19.65,-5.7],[12,-5.7],[12,-8.25]],'#82904e','#c3c0ac',.23)
}

// Lower building on the return street. The two curved stacks are made
// of short chords with a single curved floor plate at each storey.
export function drawNeighbour(g,s,e,fine,glass){
 const w=e.len,mid=w/2,fh=(s.top-.52)/s.floors
 const white=0xefece1,brick=0xbf8e7d
 const flat=()=>g.orient(e.a.x,e.a.y,e.dx,e.dz)
 const point=(u,d)=>new Vector2(e.a.x+u*e.dx-d*e.dz,e.a.y+u*e.dz+d*e.dx)
 if(!fine){
  g.face(0,0,w,s.top,0,s.paint)
  g.face(mid-1.66,0,mid+1.66,s.top,.042,brick)
  g.ledge(0,w,s.top-.22,s.top,.29,white)
  g.face(0,0,w,.44,.055,stone)
 }
 for(let row=0;row<s.floors;row++){
  const y=.32+row*fh
  for(const [x,a] of [[2.3,1.53],[6.26,1.06],[mid,1.13],[w-6.26,1.06],[w-2.3,1.53]]){
   if(!fine){
    g.face(x-a,y+.41,x+a,y+fh-.21,.09,white)
    g.face(x-a+.08,y+.52,x+a-.08,y+fh-.3,.108,0xe1e7eb,[glass[0],glass[1],192,96])
    for(let i=1;i<3;i++){
     const u=x-a+i*2*a/3
     g.face(u-.034,y+.48,u+.034,y+fh-.25,.122,white)
    }
   }else if(a===1.06&&(row+(x<mid?1:0))%2){
    g.ledge(x-.41,x+.41,y-.11,y+.383,.391,white)
    for(let i=0;i<5;i++)g.face(x-.32,y+i*.061,x+.29,y+.028+i*.061,.402,0x7d807c)
   }
  }
 }
 for(const x of [2.32,w-2.32]){
  const arc=Array.from({length:9},(_,i)=>point(x-2+i*.5,.34+1.15*Math.sin(Math.PI*i/8)))
  const plate=[point(x-2,0),...arc,point(x+2,0)]
  for(let row=1;row<=s.floors;row++){
   const y=.22+row*fh
   if(!fine){
    g.roof(plate,y+.152,white)
    g.roof(plate,y-.08,0xb7b0a7,true)
   }
   for(let j=0;j<plate.length-1;j++){
    const p=plate[j],q=plate[j+1],len=p.distanceTo(q)
    g.orient(p.x,p.y,(q.x-p.x)/len,(q.y-p.y)/len)
    if(!fine){
     g.face(0,y-.08,len,y+.152,0,white)
     if(row<s.floors)g.face(0,y+.151,len,y+.84,0,j===1||j===8?brick:white)
    }else if(row<s.floors){
     g.face(0,y+1.043,len,y+1.108,.008,rail)
     g.face(0,y+.835,.036,y+1.048,.008,rail)
    }
   }
  }
 }
 flat()
 if(fine)return
 for(let i=0;i<7;i++){
  const x=mid-4.8+i*1.6
  g.ledge(x,x+.124,s.top,s.top+1.47,-.61,white,-.754)
 }
 g.ledge(mid-5,mid+5,s.top+1.47,s.top+1.62,-.48,white,-1.47)
}

// All walls go into the existing cached neighbourhood meshes and use
// sub-regions of the shared glass atlas. No street photos ship with the game.
export function drawCorner(g,s,fine,glass){
 const pane=(n,offset=0)=>[glass[0]+64*offset,glass[1],64*n,glass[3]]
 const orient=(a,b)=>{
  const len=a.distanceTo(b)
  g.orient(a.x,a.y,(b.x-a.x)/len,(b.y-a.y)/len)
  return len
 }
 function lights(l,r,y,h,d,n=2,tint=0xd4e4f0){
  if(!fine){
   g.face(l,y,r,h,d,frame)
   g.face(l+.093,y+.085,r-.093,h-.08,d+.024,tint,pane(n,Math.min(6-n,Math.abs(Math.floor(l+y))%3)))
  }else if(r-l>1.1){
   g.ledge(l-.038,r+.038,y-.062,y+.014,d+.119,frame,d-.02)
   for(let j=1;j<n;j++){
    const u=l+(r-l)*j/n
    g.face(u-.03,y,u+.03,h,d+.041,frame)
   }
  }
 }
 function balustrade(l,r,y,d,high=.94){
  if(!fine){
   g.face(l,y,r,y+high,d,0x899ba3,pane(Math.min(6,Math.ceil((r-l)/1.44))))
   g.face(l,y+high-.046,r,y+high,d+.016,rail)
  }else{
   const count=Math.ceil((r-l)/1.52)
   for(let i=0;i<=count;i++){
    const u=l+(r-l)*i/count
    g.face(u-.02,y,u+.02,y+high,d+.022,rail)
   }
  }
 }
 function cladding(l,r,y,h,d,tone){
  if(!fine)g.face(l,y,r,h,d,tone)
  else for(let v=y+.235;v<h;v+=.236)g.face(l,v-.016,r,v,d+.012,0x4c3730)
 }
 // Dark, recessed loggias. Solid soffits, end returns and balcony floors
 // give the bays depth when seen obliquely from the bus stop.
 function loggia(l,r,y,h,d=0){
  const back=d-1.42
  if(!fine){
   g.face(l,y,r,h,back,0x493d39)
   g.side(l,y,h,d,back,wood)
   g.side(r,y,h,back,d,wood)
   g.cap(l,y,r,d,back,stone)
   g.cap(l,h,r,back,d,0xbfb5a4)
  }
  lights(l+.18,l+(r-l)*.76,y+.02,h-.14,back+.023,2,0x86929c)
  if(fine){
   g.ledge(l,r,y+.223,y+.272,d-.05,rail,d-.105)
   for(let x=l+.12;x<r;x+=1.21)g.face(x,y,x+.035,y+.227,d-.073,rail)
  }
 }
 // The long boulevard wing has continuous cream bands wrapping the corner.
 function ribbons(len,first,rows,count,hue,end){
  const right=len-end,step=(right-2.82)/count
  for(let i=0;i<rows;i++){
   const y=first+i*storey,lip=y+1.07,h=y+storey
   if(!fine){
    g.face(0,y,len,lip,0,hue)
    g.face(0,lip,right,h-.02,-1.56,0x373235)
    g.face(0,lip,.22,h,0,hue)
    g.face(right,lip,len,h,0,hue)
    g.ledge(.17,right,h-.09,h,.018,hue,-.29)
   }
   lights(.21,2.77,lip,h-.084,-.014,2)
   for(let j=0;j<count;j++){
    const x=2.82+j*step,r=x+step
    cladding(x,x+step*.29,lip,h-.09,-.02,wood)
    lights(x+step*.29,x+step*.51,lip,h-.09,-.015,2)
    loggia(x+step*.51,r,lip,h-.09)
   }
  }
 }
 function core(len,first,rows){
  const mid=len*.5
  if(!fine)g.face(0,first,len,first+rows*storey,0,grey)
  for(let i=0;i<rows;i++){
   const y=first+i*storey,j=Math.round((y-base)/storey)
   lights(mid-1.4,mid+1.4,y+.08,y+storey-.09,.06,3)
   for(const side of [-1,1]){
    const center=mid+side*3.46
    const box=j>=2&&j<=6
    if(box){
     if(!fine)g.ledge(center-1.98,center+1.98,y,y+storey,.87,wood)
     cladding(center-1.97,center+1.97,y,y+storey,.886,wood)
     lights(center-1.36,center+1.36,y+.6,y+2.55,.912,3)
    }else lights(center-1.24,center+1.24,y+.19,y+2.59,.04,2)
    const x=side<0?.08:len-2.78
    lights(x+.23,x+2.47,y+.27,y+2.61,.045)
    if(j>=1&&j<=5){
     if(!fine)g.ledge(x,x+2.67,y,y+.2,1.34,0xdedacc)
     balustrade(x,x+2.67,y+.2,1.3)
     if(!fine)for(const edge of [x,x+2.67])g.side(edge,y+.2,y+1.12,edge===x?0:1.3,edge===x?1.3:0,0x71808a)
    }
   }
  }
 }
 function plain(len,first,rows,hue){
  if(fine)return
  g.face(0,first,len,first+rows*storey,0,hue)
  if(len<2.6)return
  const n=Math.max(1,Math.floor(len/3.36)),span=len/n
  for(let k=0;k<n;k++)for(let i=0;i<rows;i++){
   const y=first+i*storey
   lights((k+.22)*span,(k+.78)*span,y+.64,y+2.52,.024)
  }
 }
 function podium(len,front){
  if(!fine)g.face(0,0,len,base,-.12,0x202830)
  const n=Math.max(1,Math.round(len/1.49)),w=len/n
  if(!fine){
   for(let j=0;j<n;j++){
    const x=w*j
    for(const [a,b] of [[.09,3.54],[3.77,base-.17]]){
     g.face(x,a,x+w,b,-.038,a>3?0xa4b9c9:0x798c95,pane(1,j%6))
    }
   }
   for(const y of [0,3.54,base-.17])g.ledge(0,len,y,y+(y===3.54?.23:.17),.106,frame,-.14)
  }
  if(front)for(let i=0;i<=n;i++){
   const x=i*w
   if(!fine)g.face(x-.033,.02,x+.033,base,.051,frame)
   else g.ledge(x-.026,.06+x,.07,base,.074,frame,-.06)
  }
 }
 const floor=n=>base+n*storey
 for(const [i,e] of s.sides.entries()){
  g.orient(e.a.x,e.a.y,e.dx,e.dz)
  podium(e.len,i===0||i===6||i===1)
 }
 if(!fine)g.roof(s.points,base,stone)
 // Horizontal slices. Each terrace sits on the previous roof, including
 // the step down to the adjacent block on the short shop frontage.
 function tier(points,first,rows,styles){
  const ring=points.map(([x,v])=>pos(x,v)),y=floor(first),top=floor(first+rows)
  if(!fine)g.roof(ring,top,0x66615d)
  for(let i=0;i<ring.length;i++){
   const len=orient(ring[i],ring[(i+1)%ring.length])
   const style=styles[i]
   if(style==='core')core(len,y,rows)
   else if(style==='long')ribbons(len,y,rows,3,chalk,2.12)
   else if(style==='short')ribbons(len,y,rows,1,chalk,.83)
   else if(style==='crown')ribbons(len,y,rows,2,0x999694,.9)
   else plain(len,y,rows,grey)
   if(!fine)g.face(0,top-.12,len,top+.035,.024,style==='long'||style==='short'?chalk:grey)
   if(style==='short'||style==='crown'||style==='long'&&first===3||style==='core'&&first===5)balustrade(0,len,top,.025,.91)
  }
 }
 tier([[19.89,0],[11.3,0],[11.3,2.34],[-3.42,2.34],[-28.3,19.38],[-31.41,21.54],[-31.31,29.4],[17.36,29.5],[17.44,15.87],[19.53,16.09]],0,3,
  ['short','base','core','long'])
 tier([[11.3,2.34],[-3.42,2.34],[-28.3,19.38],[-31.41,21.54],[-31.31,29.4],[17.36,29.5],[17.44,15.87],[11.3,15.87]],3,2,
  ['core','long',null,null,null,null,null,null])
 // The upper three floors step back from the boulevard, leaving a terrace.
 tier([[11.3,2.34],[-3.42,2.34],[-3.42,4.76],[-16,13.38],[-16,22.7],[11.3,22.7]],5,3,
  ['core',null,'crown'])
 // Roof terrace privacy glass and continuous parapet above the showrooms.
 const a=pos(11.3,0),b=pos(0,0),c=pos(-3.42,2.34)
 for(const [p,q] of [[a,b],[b,c]]){
  const len=orient(p,q)
  if(!fine)g.ledge(0,len,base,base+.79,.023,chalk,-.21)
  balustrade(0,len,base+.79,0,.4)
 }
}
