import {metroRows} from './metro-parking.js?v=motors21'
// The service lane beside Lyulin metro. OSM ways 88525240, 477866726
// and 1241685528, public building description and references in README.
import {walk,dist} from './world.js'
const base={x:247.45,z:-23.75},axis=Math.atan2(40,28.5)
const strip=(d,u)=>walk(base,axis,d,u)

export function yoanna(district,facts){
 if(district.blocks[3090]?.[3]!==240.5||district.blocks[6198]?.[3]!==260.5||
    district.blocks[6198]?.[9]!==273)return false
 facts[3090]={...facts[3090],style:'metro-tower',levels:14}
 // Keep the entire shop footprint, storefront and playable door. Two shop
 // levels and five residential ones. The vertical dimensions are estimates.
 facts[6198]={...facts[6198],style:'yoanna-65',levels:7,height:22.75}
 return true
}

// The crooked car is the landmark for the wiper encounter. Give it
// priority over the adjacent parallel row and keep the stair approach open.
export function stationCars(city,existing){
 const result=[]
 const curb=strip(3.65,-2.82),p=strip(3.65,-2.31)
 if(city.data.yoanna&&!existing.some(q=>dist(q,p)<5.5)&&
  [-2.26,0,2.26].every(d=>{
   const q=walk(p,axis-.065,d)
   return !city.obstacle(q.x,q.z,1.03)&&!city.blocks(q.x,q.z,1.03)
  }))result.push({...p,type:'car',batch:23,yaw:axis-.065,curb:{...curb,yaw:axis},row:true,color:0xa92925})
 return result.concat(metroRows(city,existing.concat(result)))
}

// Alternating pale frames, rust-coloured window aprons and shaded loggias.
// The neighbouring shop/apartment building has dark piers and long balconies.
export function boulevardFace(g,s,e,fine,glass,storefront){
 const tower=s.fact.style==='metro-tower',w=e.len,storeys=tower?1:2
 const plinth=tower?3.77:6.5,n=tower?6:5,step=w/n,unit=(s.top-plinth)/(s.floors-storeys)
 const stone=tower?0xebe4d7:0xf1f0eb,brick=tower?0xa35e45:0x9d7157,iron=0x35424a,slate=0x485059
 const street=e.dx<-.6&&e.dz<-.38
 const shop=tower&&street&&w>19
 if(!fine){
  g.face(0,0,w,s.top,0,tower?stone:slate)
  for(let j=0;j<storeys;j++){
   if(!j&&(e.shops||shop))continue
   const bottom=j*plinth/storeys
   g.face(0,bottom,w,bottom+plinth/storeys,.021,tower?0x895948:iron)
   for(let i=0;i<n;i++){
    const l=i*step+.13,r=l+step-.26
    g.face(l,bottom+.19,r,bottom+plinth/storeys-.52,.044,0xb6d5e0,glass)
    g.face(l+step*.5,bottom+.14,l+step*.5+.054,bottom+plinth/storeys-.5,.061,iron)
   }
  }
  g.ledge(0,w,plinth-.17,plinth,.35,stone)
  g.ledge(0,w,s.top-.21,s.top+.12,.19,iron)
 }
 // Street-facing display, split door, awning and stone piers. The sign
 // uses the same long edge (261, 1) to (240.5, -14) as the shopfront.
 if(shop){
  const m=w*.5,cell=storefront[2]/4
  if(!fine){
   for(let j=0;j<2;j++){
    g.face(j*m,.08,(j+1)*m,2.88,.038,0xfff6e8,
     [storefront[0],storefront[1]+(2-j)*cell,4*cell,cell])
   }
   g.ledge(0,w,2.78,3.54,.21,0x303739)
   g.ledge(m-3.8,m+3.8,2.65,2.78,1.04,0xb38a5b)
   g.face(m-1.11,0,m+1.11,2.72,.079,iron)
   for(const x of [m-1,m+.045])g.face(x,.14,x+.96,2.52,.087,0x88afbe,glass)
  }else{
   for(const x of [.15,step,2*step,4*step,5*step,w-.15])g.ledge(x-.15,x+.15,0,2.78,.197,stone)
   // Recessed transom, dark glazing seals, stone joints and service grille.
   g.face(m-1.11,2.13,m+1.11,2.19,.098,iron)
   for(const side of [-1,1]){
    const x=m+side*1.164
    g.ledge(x-.034,x+.034,0,2.64,.134,0x6a7779)
   }
   for(let j=0;j<6;j++){
    const x=step*(j+.5)
    g.face(x-.69,2.4,x+.69,2.61,.051,iron)
    for(const dy of [2.43,2.5,2.57])g.face(x-.63,dy,x+.63,dy+.021,.055,0x7d8786)
   }
   for(const x of [m-.115,m+.115])g.ledge(x-.025,x+.025,.86,1.46,.17,0xe2d3ab)
  }
 }
 if(tower&&e.len<19){
  if(!fine){
   g.face(0,plinth,w,s.top,.039,stone)
   g.face(w*.72,plinth,w*.96,s.top,.056,brick)
   g.face(0,s.top-6.24,w,s.top,.069,brick)
  }
  return
 }
 for(let floor=0;floor<s.floors-storeys;floor++){
  const y=plinth+floor*unit
  for(let j=0;j<n;j++){
   const l=j*step,r=l+step
   const balcony=tower?(floor+j*2)%4<2&&j%3!==0:j===1||j===2||j===4
   if(!fine){
    const tint=balcony?0x32404a:tower?brick:slate
    g.face(l+.14,y,r-.14,y+unit,.055,tint)
    const sill=y+(balcony?.14:.61)
    g.face(l+.34,sill,r-.34,y+unit-.27,.083,(j+floor)%4?0xfefdfa:0xc2d5da,[glass[0],glass[1],192,96])
    g.face(l+step*.54,sill,l+step*.54+.084,y+unit-.27,.1,iron)
    if(tower){
     g.face(l,y,l+.43,y+unit,.123,stone)
     g.face(l,y,r,y+(balcony?.26:.48),.134,(j+floor)%2?stone:0xf9f8f2)
    }
    if(!tower&&(j===0||j===3))g.face(l,y,l+.68,y+unit,.19,j===3?brick:stone)
   }
   if(fine&&floor<5){
    // Weathered sill undersides, angled blinds and offset mullions. All
    // are part of the existing fine building cell, never separate meshes.
    const bottom=y+(balcony?.14:.61)
    g.ledge(l+.29,r-.29,bottom-.044,bottom,.194,0xa19d90)
    g.face(l+.3,y+unit-.42,r-.3,y+unit-.27,.093,0x556064)
    if((3*j+5*floor)%7<2){
     const u=l+step*.54
     const m=(floor+j)%2?[l+.36,u-.015]:[u+.09,r-.35]
     const end=y+unit-.41
     const drop=unit*(.14+.09*((3*j+floor)%4))
     g.face(m[0],end-drop,m[1],end,.097,(floor+j)%3?0xbdb6a6:0x879ca5)
     for(let k=1;k<6;k++)g.face(m[0],end-drop*k/6,m[1],end-drop*k/6+.021,.101,0x817e75)
    }
   }
   if(!balcony)continue
   const depth=tower?.45:1.04
   if(!fine){
    g.ledge(l+.08,r-.08,y,y+.16,depth,stone)
    g.face(l+.12,y+.24,r-.12,y+1.01,depth-.037,0x40525c,glass)
   }else{
    g.ledge(l+.08,r-.08,y+1.02,y+1.076,depth,iron,depth-.09)
    for(const x of [l+.18,l+step*.5,r-.18])g.face(x,y+.13,x+.046,y+1.04,depth,iron)
    if(floor<=4&&(j*5+floor*3)%6===1){
     const x=l+step*.28
     g.ledge(x,x+.76,.89+y,1.055+y,depth+.045,0x874838,depth-.18)
     for(let k=0;k<6;k++){
      const left=x+k*.123
      g.face(left,y+1.052,left+.121,y+1.166+.056*Math.cos(k*11),depth-.029,k%3?0x536638:0x344c31)
     }
    }
    if((j+floor*3)%7===0){
     g.ledge(l+.22,l+1.01,y+.18,y+.7,depth-.09,0xd1cdc3)
     for(let k=0;k<4;k++)g.face(l+.28,y+.26+k*.078,l+.84,y+.293+k*.078,depth-.08,iron)
    }
   }
  }
 }
 if(!tower&&street&&!fine){
  g.face(0,0,.62,plinth,.14,stone)
  g.face(w-.62,0,w,plinth,.14,stone)
 }
}

export function stairCover(box,depth){
 const pale=0xd6d2c7,metal=0x827e73,glass=0x917d64
 const n=12,mid=depth*.5
 // Narrow metal ribs support curved translucent sheets. The existing
 // stone parapets and collision edges remain the only load-bearing sides.
 for(const s of [-1,1]){
  const u=s*1.625
  box(glass,u,1.689,mid,.037,1.31,depth,2)
  // Sealed panes, warning stripe, rain channel and fixed handrail.
  box(0x466389,u,1.373,mid,.048,.068,depth)
  box(0xd5cfba,u,1.302,mid,.049,.024,depth)
  box(0x565a58,u+s*.076,2.308,mid,.109,.111,depth+.18)
  box(0x969790,u+s*.064,1.63,.036,.079,1.33,.081)
  box(0x555a58,s*1.489,1.109,mid,.054,.043,depth)
  for(const z of [.028,depth*.5,depth-.028]){
   box(0x8b928f,s*1.531,1.083,z,.154,.038,.045)
   box(metal,u,1.021,z,.172,.18,.151)
  }
  for(const z of [depth*.27,depth*.73]){
   box(0x47535d,s*1.109,3.036,z,.14,.088,1.34)
   box(0xffeed1,s*1.109,2.987,z,.087,.019,1.195,3)
  }
  for(const y of [1.029,2.34])box(pale,u,y,mid,.086,.055,depth)
  box(metal,u,1.002,mid,.094,.069,depth)
  for(let j=0;j<=4;j++)box(pale,u,1.661,depth*j/4,.066,1.438,.062)
 }
 for(let i=0;i<n;i++){
  const corner=j=>({u:1.625*Math.cos(j*Math.PI/n),y:2.34+1.12*Math.sin(j*Math.PI/n)})
  const a=corner(i),b=corner(i+1),u=(a.u+b.u)*.5,y=(a.y+b.y)*.5
  const length=Math.hypot(a.u-b.u,a.y-b.y)+.015,roll=Math.atan2(b.y-a.y,a.u-b.u)
  box(glass,u,y,mid,length,.04,depth,2,roll)
  for(let j=0;j<=4;j++)box(j%2?pale:0xc0beba,u,y,depth*j/4,length,.081,.069,0,roll)
 }
 for(const s of [-1,1])box(pale,1.16*s,3.126,mid,.048,.077,depth)
}
