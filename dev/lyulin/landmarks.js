import {stairAxes} from './passage.js?v=links51'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,walk,start} from './world.js'
import {stairApron} from './sidewalks.js'
import {pasteurProps} from './pasteur.js'
import {stairCover} from './yoanna.js?v=life52'

// Keep the mapped Cyrillic name. Use mapped Latin names where available.
const letters={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sht',ъ:'a',ь:'y',ю:'yu',я:'ya'}
function latin(name){
 return name.replace(/^метростанция (.*)$/,'$1 metro').replace(/ж\.к\. /g,'').replace(/^бл\. (\d+) /,'Block $1 · ').replace(/^ул\. (.*)$/,'$1 St.').replace(/^бул\. (.*)$/,'$1 Blvd.').replace(/ия(?=$|\s)/g,'ia').replace(/[а-я]/gi,c=>{
  const l=letters[c.toLowerCase()]||c
  return c===c.toLowerCase()?l:l[0].toUpperCase()+l.slice(1)
 })
}

function labels(scene,low,city){
 const services=new Map(city.poles.map(p=>[p.source?.ref,p.lines]))
 const cols=8,size=low?256:384
 const entries=new Map(),vertices=[],uv=[],indices=[],locations=[]
 function board(p,y,yaw,w,h,kind,name,en,ref='',origin){
  const key=kind+' '+name+' '+ref+(origin?' '+origin.x+' '+origin.z:'')
  if(!entries.has(key))entries.set(key,{id:entries.size,kind,name,en,ref,origin})
  const {id}=entries.get(key)
  locations.push(p)
  // Two faces so text reads forward from either direction on the street.
  for(const a of [yaw,yaw+Math.PI]){
   const first=vertices.length/3
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    const t=walk(p,a,.064,w*(.5-u))
    vertices.push(t.x,y+h*(v-.5),t.z)
    uv.push((id%cols+.012+.976*u)/cols,Math.floor(id/cols)+.964-.928*v)
   }
   indices.push(first,first+1,first+2,first,first+2,first+3)
  }
 }
 function render(){
  const rows=Math.max(1,Math.ceil(entries.size/cols))
  const canvas=document.createElement('canvas')
  canvas.width=cols*size;canvas.height=rows*size/4
  const p=canvas.getContext('2d')
  p.scale(size/400,size/400)
  function rect(color,x,y,w,h){p.fillStyle=color;p.fillRect(x,y,w,h)}
  function write(txt,x,y,px,w,color='#fff',weight=700){
   p.fillStyle=color;p.textAlign='center';p.font=weight+' '+px+'px Arial, sans-serif'
   p.fillText(txt,x,y,w)
  }
  for(const {id,kind,name,en,ref,origin} of entries.values()){
   p.save()
   p.translate(id%cols*400,Math.floor(id/cols)*100)
   const english=en||latin(name)
   if(kind==='school'){
    rect('#163954',0,0,400,100)
    p.lineWidth=2;p.strokeStyle='#e7c787';p.strokeRect(10,9,380,82)
    rect('#e7c787',104,18,2,64)
    write(ref||'56',56,72,65,78,'#f5d490')
    write('СРЕДНО УЧИЛИЩЕ',247,41,23,248,'#f6dfb1')
    write(name,247,72,25,262)
   }else if(kind==='boutique'){
    rect('#252c30',0,0,400,100)
    write(name,200,74,68,335,'#fce5b5',500)
   }else if(kind==='street'){
    rect('#113e86',0,0,400,100)
    p.lineWidth=2.6;p.strokeStyle='#e7f2ff';p.strokeRect(10,9,380,82)
    write(name,200,50,37,354)
    write(english,200,80,26,354,'#e1efff',500)
   }else if(kind==='pylon'){
    // A square panel on each face of the wayfinding cube.
    p.scale(4,1)
    rect('#f6fbf7',0,0,100,100)
    p.fillStyle='#135792'
    p.beginPath()
    for(const [x,y] of [[11,7],[50,32],[89,7],[89,69],[50,94],[11,69]])p.lineTo(x,y)
    p.fill()
    p.strokeStyle='#fff';p.lineWidth=10
    p.beginPath();p.moveTo(27,61);p.lineTo(27,38);p.lineTo(50,53);p.lineTo(73,38);p.lineTo(73,61);p.stroke()
    p.beginPath();p.moveTo(24,56);p.lineTo(50,73);p.lineTo(76,56);p.stroke()
   }else if(kind==='vicinity'){
    // A real north-up excerpt around this exit. Reuse local geometry,
    // including other exits that share the same number, without map tiles.
    rect('#e3e3d6',0,0,400,100)
    p.save()
    p.beginPath();p.rect(16,18,368,73);p.clip()
    p.translate(200,54);p.scale(1.34,.49)
    p.translate(-origin.x,-origin.z)
    function path(row,offset){
     p.beginPath()
     for(let i=offset;i<row.length;i+=2)p.lineTo(row[i],row[i+1])
    }
    for(const row of city.data.ground){
     if(row[0]!==2&&row[0]!==3)continue
     path(row,1);p.fillStyle='#9dc58c';p.fill()
    }
    for(const row of city.data.blocks){
     if(Math.abs(row[3]-origin.x)>240||Math.abs(row[4]-origin.z)>190)continue
     path(row,3);p.fillStyle='#8c8a83';p.fill()
    }
    for(const row of city.data.roads){
     if(row[0]<4)continue
     path(row,3);p.strokeStyle=row[0]>=8?'#efb650':'#fff';p.lineWidth=row[0];p.stroke()
    }
    for(const [x,z] of city.data.entrances){
     p.fillStyle='#145289';p.fillRect(x-4,z-4,8,8)
    }
    p.fillStyle='#cc391d';p.beginPath();p.arc(origin.x,origin.z,7,0,Math.PI*2);p.fill()
    p.restore()
    rect('#164675',0,0,400,19)
    p.scale(2.74,1)
    write(name.toUpperCase()+'   ·   ИЗХОД '+ref,65,15,11,106)
    write('↑ С',130,15,10,19)
   }else if(kind==='parapet'){
    rect('#0c3473',0,0,400,100)
    rect('#bf2434',306,0,94,100)
    write(name.toUpperCase(),155,48,36,260)
    write(english,155,81,26,260,'#e1efff',500)
    write('ИЗХОД',348,34,19,68)
    write(ref,348,79,49,60)
   }else if(kind==='metro'){
    rect('#103772',0,0,400,100)
    rect('#c12437',320,0,80,100)
    write(name.toUpperCase(),159,45,36,284)
    write(english.toUpperCase(),159,80,22,279,'#dceefa',600)
    write('ИЗХОД',359,29,16,61)
    write(ref,359,78,50,55)
   }else if(kind==='lines'){
    rect('#15365d',0,0,400,100)
    for(const [x,line,colour] of [[10,'M1','#bd192c'],[101,'M4','#ee741d']]){
     rect(colour,x,14,84,72)
     write(line,x+42,68,46,73)
    }
    write('МЕТРО',277,45,30,133)
    write('METRO',277,78,26,130,'#dbedff',500)
    write('↓',365,70,57,51)
   }else{
    rect('#fcfcf6',0,0,400,100)
    rect('#164977',0,89,400,11)
    if(kind==='tram'||kind==='platform'){
     rect('#ef9c14',0,0,76,100)
     write('8',40,78,76,55,'#1b2435')
    }else{
     rect('#1269a0',0,0,76,100)
     rect('#fff',18,17,45,57)
     rect('#1269a0',23,30,35,23)
     rect('#1269a0',31,21,19,5)
     for(const x of [23,50]){
      rect('#fff',x,73,8,7)
      rect('#1269a0',x,61,8,7)
     }
    }
    write(name,234,44,33,295,'#142d44')
    const mode={tram:'Трамвай',platform:'Трамвай',bus:'Автобус',both:'Автобус и тролей',trolley:'Тролейбус'}[kind]
    const transit=services.get(ref)?.join('  ')
    write(ref?(transit||mode)+'  ·  '+ref:mode,234,74,25,295,'#234765',650)
   }
   p.restore()
  }
  for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i]/rows
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.index.setUsage(T.DynamicDrawUsage)
  scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map:atlas})))
  return (x,z,range)=>{
   let count=0
   for(let i=0;i<locations.length;i++){
    const p=locations[i]
    if((p.x-x)**2+(p.z-z)**2>range**2)continue
    for(let j=0;j<12;j++)g.index.array[count++]=indices[12*i+j]
   }
   g.setDrawRange(0,count)
   g.index.needsUpdate=true
  }
 }
 return {board,render}
}

// Preserve each mapped access point. Choose the most open of the two
// pavement directions, or a perpendicular return if the pavement turns.
function entranceAxis(city,p,station,preferred){
 const road=city.street(p.x,p.z)
 const main=city.street(p.x,p.z,true)
 const bearing=Math.atan2(station.x-p.x,station.z-p.z)
 const choices=[main.yaw,road.yaw,main.yaw+Math.PI*.5,road.yaw+Math.PI*.5,bearing]
 if(preferred!=null)choices.unshift(preferred,preferred+.25,preferred-.25,preferred+.53,preferred-.53)
 let best=null,score=-Infinity
 for(const [i,base] of choices.entries()){
  if(!Number.isFinite(base))continue
  for(const yaw of [base,base+Math.PI]){
   let length=0
   for(let d=-.45;d<6.3;d+=.67){
    const fits=[-1.94,0,1.94].every(s=>{
      const q=walk(p,yaw,d,s),r=city.street(q.x,q.z)
      return r.d>r.w/2+.24&&!city.blocks(q.x,q.z,.23)&&!city.obstacle?.(q.x,q.z,.17)
    })
    if(!fits)break
    length=d
   }
   const rank=length+(preferred==null?Math.cos(yaw-bearing)*.27:1.55*Math.cos(yaw-preferred))-i*.012
   if(rank>score){score=rank;best={yaw,length}}
  }
 }
 return best
}

// Open stairs with site-specific parapets. Keep the centreline and collision
// rails common to both entrance styles.
function openStair(p,yaw,depth,box,board,name,en,ref){
 const blue=0x235272,cap=0xc5c8c1,iron=0x303f40,steel=0xa9bbc0
 const stones=[0x868f96,0xaab0b1,0x89969f,0xabb7bb,0x99a6ae,0x788890,0xb5b8b6]
 const half=depth*.5,n=Math.ceil(depth/.89)
 for(const sign of [-1,1]){
  const u=sign*1.59
  box(0x60696e,u,.433,half,.326,.866,depth)
  for(let j=0;j<n;j++){
   for(let i=0;i<2;i++)box(stones[(j*3+i*5+sign+1)%7],u,.225+.426*i,(j+.5)*depth/n,.343,.412,depth/n-.015)
   box(cap,u,.887,(j+.5)*depth/n,.4,.072,depth/n-.009)
  }
  box(0x616d77,u,.434,.009,.357,.866,.06)
  box(blue,sign*1.342,.812,.373,.052,.059,.544)
  for(const d of [.19,.61])box(blue,sign*1.407,.785,d,.164,.043,.045,0,sign*.34)
 }
 box(0x535f68,0,.445,depth,3.54,.89,.34)
 for(let i=-2;i<=2;i++){
  box(stones[i+3],i*.706,.47,depth,.693,.831,.36)
  box(cap,i*.706,.893,depth,.697,.076,.412)
 }
 board(walk(p,yaw,depth-.237),.478,yaw,2.71,.681,'parapet',name,en,ref)
 for(const side of [-1.502,-.114])box(iron,side,1.56,depth,.052,1.31,.056)
 box(iron,-.808,1.811,depth,1.57,1.102,.115)
 box(cap,-.808,2.387,depth,1.64,.073,.193)
 board(walk(p,yaw,depth,-.808),1.811,yaw,1.495,1.028,'vicinity',name,en,ref,p)
 if(name==='Сливница'){
  // Stepped cheeks and a low concrete lintel at the far end of the cut.
  // Keep the walk in the open, with blue bands on the stone returns.
  for(const s of [-1,1]){
   for(let j=0;j<4;j++){
    const h=.24*(j+1),d=(j+.5)*depth/4
    box(0xa6a7a5,s*1.59,.916+h/2,d,.36,h,depth/4-.015)
    box(blue,s*1.59,.93+h,d,.39,.066,depth/4)
   }
   box(steel,s*1.35,.95,.27,.057,.063,.87)
   box(iron,s*1.59,1.694,.32,.115,1.45,.115)
   box(iron,s*1.59,2.52,.32,.669,.674,.672)
   const pole=walk(p,yaw,.32,s*1.59)
   for(let k=0;k<4;k++){
    const a=yaw+k*Math.PI*.5
    board(walk(pole,a,.276),2.52,a,.665,.665,'pylon','')
   }
   box(iron,s*1.51,2.13,depth,.081,.71,.12)
  }
  box(0xb9bdbb,0,2.51,depth,3.83,.21,.69)
  box(blue,0,2.57,depth-.346,3.85,.093,.074)
  box(0xfaf2d1,0,2.38,depth-.21,3.41,.03,.095,3)
  box(iron,.763,1.79,depth,1.45,.53,.115)
  board(walk(p,yaw,depth,.763),1.79,yaw,1.44,.52,'lines','')
  return
 }
 // Square metro marker and flared pavement lamp on opposite corners.
 const s=-1.59
 box(iron,s,1.81,.33,.108,1.81,.108,1)
 box(iron,s,1.077,.33,.187,.32,.187,1)
 box(0x525b60,s,2.824,.33,.758,.81,.758)
 box(iron,s,3.26,.33,.81,.063,.81)
 const pole=walk(p,yaw,.33,s)
 for(let i=0;i<4;i++){
  const a=yaw+i*Math.PI/2
  board(walk(pole,a,.319),2.827,a,.756,.762,'pylon','')
 }
 box(iron,1.59,1.958,.33,.081,2.1,.081,1)
 box(iron,1.59,1.13,.33,.156,.43,.156,1)
 box(iron,1.59,2.992,.33,.236,.13,.236,1)
 box(0xfdeac6,1.59,3.22,.33,.666,.336,.666,4)
 box(0x69787b,1.59,3.41,.33,.69,.07,.69,1)
}

function metro(city,sign,low,site,board){
 city.metroViews=[]
 const navy=0x113851,blue=0x11608a,steel=0xa9bbc0,slate=0x546771
 const stairs=city.data.stairways||city.data.entrances||[]
 const axis=stairAxes(stairs)
 for(const [x,z,ref,source] of stairs){
  const p={x,z}
  let station
  for(const [mx,mz,name] of city.data.metro||[]){
   const d=Math.hypot(x-mx,z-mz)
   if(!station||d<station.d)station={x:mx,z:mz,name,d}
  }
  if(!station)continue
  const {yaw,length}=entranceAxis(city,p,station,axis(source))
  const en={'Люлин':'Lyulin','Сливница':'Slivnitsa','Западен парк':'Zapaden Park'}[station.name]
  const open=station.name!=='Западен парк'&&length>=3.2
  const box=open?site(p,yaw):sign(p,yaw,3.55,.86,2.965,'metro',station.name,en,ref)
  const rail=(s,d,t,e,r,kind='metal')=>{
   const a=walk(p,yaw,d,s),b=walk(p,yaw,e,t)
   city.addBarrier?.(a.x,a.z,b.x,b.z,r,kind)
  }
  if(!open)for(const s of [-1.63,1.63]){
   box(navy,s,1.257,0,.148,2.514,.18)
   box(navy,s,2.558,-.213,.131,.115,.536)
   box(steel,s,.265,0,.223,.53,.244)
   box(blue,s,.565,0,.187,.055,.20)
   rail(s,0,s,0,.126)
  }
  if(length<3.2)continue
  city.metroViews.push({x,z,ref,model:source?.model,name:station.name,en,yaw,length})
  const depth=length-.19
  const half=depth*.5
  const h=3.24
  if(open){
   openStair(p,yaw,depth,box,board,station.name,en,ref)
   if(station.name==='Люлин'){
    if(ref==='1'&&city.data.yoanna)stairCover(box,depth)
    // Double-faced marker legible above the parked cars and from the steps.
    box(navy,.81,1.38,depth,.078,1.06,.087)
    box(blue,.81,1.85,depth,1.38,.49,.113)
    board(walk(p,yaw,depth,.81),1.85,yaw,1.37,.48,'lines','')
   }
  }else{
   // Steel base, protective parapet and translucent upper screens.
   for(const sign of [-1,1]){
    const u=sign*1.59
    box(0x838682,u,.186,half,.333,.372,depth)
    box(0xc0c1ba,u,.377,half,.35,.048,depth)
    box(steel,u,.93,half,.065,.066,depth)
    box(steel,u,1.19,half,.091,.077,depth)
    box(navy,u,h-.06,half,.169,.181,depth+.46)
    box(blue,u,h+.047,half,.177,.052,depth+.46)
    box(0x9ac4d3,u,1.755,half,.018,2.69,depth-.08,2)
    for(let k=1;k<=4;k++){
     const d=k*depth/4
     box(navy,u,1.77,d,.095,2.85,.092)
     box(steel,u,1.69,d,.107,1.03,.099)
    }
    // Narrow warning decals and LED light strips inside the canopy.
    box(blue,u,1.44,half,.031,.047,depth)
    box(0xecefe9,u,1.38,half,.028,.021,depth)
    box(0xfff1d0,sign*1.434,h-.128,half,.076,.064,depth-.42,3)
    box(slate,sign*1.375,.557,1.48,.077,.079,2.03,0,0,.5)
    box(steel,sign*1.375,.566,.59,.056,1.02,.051)
    box(steel,sign*1.48,.93,.59,.24,.048,.045)
    // An illuminated M on both sides is visible along the boulevard.
    box(blue,sign*1.681,2.53,.71,.957,.124,.957,1,Math.PI*.5)
    for(const k of [-1,1]){
     box(0xe5f4ff,sign*1.756,2.521,.71+k*.258,.026,.55,.084,3)
     box(0xe5f4ff,sign*1.756,2.63,.71+k*.126,.026,.081,.398,3,0,-k*.84)
    }
   }
   // The exit map and route strip can be read from either side of the glass.
   box(navy,0,1.73,depth-.057,1.98,1.27,.094)
   board(walk(p,yaw,depth-.057),1.73,yaw,1.91,1.21,'vicinity',station.name,en,ref,p)
   board(walk(p,yaw,depth-.19),.399,yaw,2.54,.56,'lines','')
   box(navy,0,.399,depth-.19,2.59,.6,.112)
   for(const s of [-1,1]){
    const k=walk(p,yaw,.01,s*1.641)
    box(navy,s*1.641,3.52,.01,.641,.655,.648)
    for(let i=0;i<4;i++){
     const a=yaw+i*Math.PI*.5
     board(walk(k,a,.266),3.52,a,.63,.638,'pylon','')
    }
   }
   // Arched roof. Six curved bands of blue glazing on four steel ribs.
   const segments=low?6:8
   const curve=t=>h+.59*(1-t*t)
   for(let j=0;j<segments;j++){
    const a=2*j/segments-1,b=2*(j+1)/segments-1
    const dy=curve(b)-curve(a),dx=1.81*(b-a)
    const size=Math.hypot(dx,dy),roll=-Math.atan2(dy,dx)
    const side=(a+b)*.905,y=(curve(a)+curve(b))*.5
    box(0x6997b5,side,y,half-.1,size+.016,.041,depth+.66,2,roll)
    for(const at of [-.35,depth*.34,depth*.67,depth+.12])
     box(at<0?blue:slate,side,y+.016,at,size+.037,.125,.11,0,roll)
    box(steel,a*1.81,curve(a)+.045,half-.1,.029,.03,depth+.64)
   }
   // A rear parapet, the stair opening and a tactile strip at pavement level.
   box(0x838882,0,.38,depth,3.43,.76,.32)
   box(steel,0,.765,depth,3.46,.079,.35)
   box(navy,0,1.13,depth,3.28,.074,.11)
   for(const side of [-.87,0,.87])box(steel,side,.91,depth,.066,.44,.066)
   box(0x7fa8b9,0,2.008,depth,3.16,2.33,.047,2)
  }
  for(const u of [-1.59,1.59])rail(u,.06,u,depth,.167)
  box(0xacaeaa,0,.032,.087,3.77,.062,1.16)
  // Keep the textured station apron exposed. Where the entrance runs
  // parallel to the street, branch from its guiding strip to the stair lip.
  const road=city.street(x,z),apron=stairApron(road)
  if(apron&&apron.gap>2.1&&Math.abs(Math.sin(yaw-road.yaw))<.17){
   const dir=Math.sign((x-road.x)*Math.cos(yaw)+(road.z-z)*Math.sin(yaw))
   const reach=apron.gap-1.10
   const tile=0xd9b260,rib=0xe6c37c
   box(tile,dir*reach*.5,.014,-1.84,reach+.30,.019,.30)
   box(tile,0,.014,-1.16,.30,.019,1.08)
   for(let j=-2;j<=2;j++){
    box(rib,dir*reach*.5,.027,-1.84+.057*j,reach-.26,.01,.024)
    box(rib,.057*j,.027,-1.16,.024,.01,1.07)
   }
  }
  for(let i=0;i<(apron?0:4);i++){
   const d=-.833-i*.68
   if([-1.85,0,1.85].some(side=>{
    const q=walk(p,yaw,d-.34,side),road=city.street(q.x,q.z)
    return road.d<road.w*.5+.14||city.blocks(q.x,q.z,.23)
   }))break
   for(let j=-1;j<2;j++)box(i%2?0xa8a9a4:0xadada8,j*1.25,.025,d,1.232,.045,.67)
  }
  box(0xeabb44,0,.072,.46,2.87,.018,.34)
  for(let i=0;i<17;i++)box(0xffdb64,(i-8)*.16,.088,.455,.082,.021,.241)
  // Catch drain and contrasting edge before the first riser.
  box(0x42494d,0,.069,-.287,3.39,.018,.16)
  for(let i=-9;i<=9;i++)box(steel,i*.174,.081,-.287,.033,.016,.155)
  if(!apron){
   for(let i=0;i<11;i++){
    const d=-.71-i*.63
    const ok=[-1.6,0,1.6].every(s=>{
     const q=walk(p,yaw,d,s),r=city.street(q.x,q.z)
     return r.d>r.w/2+.24&&!city.blocks(q.x,q.z,.23)
    })
    if(!ok)break
    if(i>3)box(i%2?0xa9a69f:0xb3b4ac,0,.021,d,3.52,.044,.618)
    box(0xd2a448,0,.057,d,.356,.023,.626)
    for(const u of [-.106,0,.106])box(0xf5c863,u,.074,d,.042,.016,.614)
   }
  }
  rail(-1.59,depth,1.59,depth,.17,'wall')
  rail(-1.59,.66,1.59,.66,.067,'threshold')
 }
}

// The stop node is fixed. Fit the illustrative waiting shelter on the
// pavement behind its sign, never across a junction, doorway or rail.
function shelter(city,p,box){
 if(!p.source?.covered)return
 for(const d of [3.3,-3.3]){
  const side=p.side
  const at=(s,t)=>walk(p,p.yaw,d+t,side*s)
  let fits=true
  for(const s of [.45,1.22,2])for(const t of [-2,-1,0,1,2]){
   const q=at(s,t),road=city.street(q.x,q.z)
   if(!city.inside(q,1)||road.d<road.w/2+.24||city.blocks(q.x,q.z,.34)||
     city.obstacle(q.x,q.z,.32)||city.nearShop(q.x,q.z,3)||city.track.closest(q.x,q.z).d<2.3)fits=false
  }
  if(!fits)continue
  p.shelter=at(1.25,0)
  const frame=0x304656
  box(frame,side*1.24,2.54,d,1.9,.13,4.45)
  box(0x4398bb,side*1.24,2.62,d,1.96,.07,4.51)
  box(0xbcd4dc,side*1.91,1.35,d,.055,2.18,4,2)
  box(0xa47744,side*1.54,.5,d,.47,.12,2.58)
  for(const end of [-1,1]){
   box(frame,side*1.91,1.25,d+end*2,.115,2.5,.115)
   box(frame,side*1.52,.23,d+end,.15,.46,.14)
   box(0xd8f7ff,side*.8,2.457,d+end*.96,.06,.025,1.55,3)
  }
  const a=at(1.91,-2),b=at(1.91,2),c=at(1.55,-1.23),e=at(1.55,1.23)
  city.addBarrier(a.x,a.z,b.x,b.z,.09,'metal')
  city.addBarrier(c.x,c.z,e.x,e.z,.25,'metal')
  break
 }
}

// Open leaves are modelled along the sides of each gap, with matching
// collision segments. All details use the existing city sign/prop batches.
function schoolDetails(city,site,board,low){
 const school=city.data.school
 if(!school)return
 const name='„Проф. Константин Иречек“'
 for(const g of school.gates){
  const {width:w,yaw}=g,box=site(g,yaw),reach=w/2-.06
  for(const s of [-1,1]){
   const side=s*w/2
   box(0x756047,side,1.04,0,.18,2.08,.18)
   box(0xc9a16a,side,2.11,0,.224,.08,.224)
   box(0x908679,side,.177,0,.32,.354,.32)
   for(const y of [.24,.65,1.92]){
    box(0x986331,side,y,reach/2,.067,.067,reach)
    if(y!==.65)box(0x594034,side,y,.096,.112,.156,.095)
   }
   box(0x9b733b,side,1.08,reach,.076,1.75,.074)
   const count=Math.ceil(reach/(low?.224:.168))
   for(let j=1;j<count;j++)box(0xc29d5c,side,1.08,j*reach/count,.035,1.66,.035)
   const a=walk(g,yaw,0,side),b=walk(g,yaw,reach,side)
   city.addBarrier(a.x,a.z,b.x,b.z,.09,'wall')
  }
  const offset=w/2+1.24
  box(0x454947,offset,1.44,-.103,2.23,.606,.107)
  board(walk(g,yaw,-.103,offset),1.44,yaw,2.18,.556,'school',name)
 }
 const {porch}=school
 const {yaw,steps,rise,tread,halfWidth,landing}=porch
 const front=site(porch,yaw),top=rise*steps
 board(walk(porch,yaw,.30),3.51,yaw,4.59,1.1,'school',name)
 front(0x81755a,0,3.51,.16,4.65,1.16,.386)
 // Concrete stairs, handrails and two pairs of glazed entrance doors.
 for(let i=0;i<steps;i++){
  const d=landing+(steps-1-i)*tread
  front(i%2?0xa9a59e:0xbab5ac,0,(i+.5)*rise,d*.5-.05,2*halfWidth,rise,d+.1)
  front(0xd7d3c8,0,(i+1)*rise-.021,d,2*halfWidth,.042,.044)
 }
 for(const side of [-1,1]){
  const u=side*(halfWidth-.095)
  for(const d of [.23,landing,landing+tread*(steps-1)]){
   const y=d>landing?rise:top
   front(0x685142,u,y+.45,d,.062,.9,.062)
  }
  front(0x9c6a37,u,top+.901,landing/2,.081,.069,landing+.1)
  front(0x9c6a37,u,.901+(top+rise)/2,landing+(steps-1)*tread/2,.081,.069,
   (steps-1)*Math.hypot(rise,tread)+.11,0,0,Math.atan2(rise,tread))
  const a=walk(porch,yaw,0,u),b=walk(porch,yaw,landing+tread*(steps-1),u)
  city.addBarrier(a.x,a.z,b.x,b.z,.061,'wall')
 }
 for(let i=-2;i<2;i++){
  const u=(i+.5)*1.02
  front(0x534539,u,1.785,.14,1.017,2.13,.14)
  front(0x385263,u,1.914,.224,.907,1.712,.035)
  front(0xd0b690,u+(i%2?.361:-.361),1.71,.291,.042,.432,.055)
 }
 front(0xf4eee2,0,6.795,.09,4,1.36,.27)
 front(0x7e5439,0,6.93,.275,1.12,.88,.13)
 // A small open-book relief above the main doorway.
 for(const s of [-1,1])front(0xf4dd9c,s*.19,6.928,.371,.36,.396,.063,0,s*.175)
 for(const seat of school.benches){
  const box=site(seat,seat.yaw)
  for(const s of [-1,1]){
   box(0xa6a193,s*.78,.213,0,.17,.426,.534)
   box(0x4c575c,s*.78,.655,-.23,.061,.581,.062)
  }
  for(const d of [-.16,0,.16])box(0xac663c,0,.466,d,2.14,.074,.144)
  for(const h of [.706,.862])box(0xb77241,0,h,-.188,2.14,.131,.054)
  const a=walk(seat,seat.yaw,0,-.91),b=walk(seat,seat.yaw,0,.91)
  seat.barrier=city.addBarrier(a.x,a.z,b.x,b.z,.243,'metal','bench')
 }
 for(const s of [-1,1]){
  const [x,z]=school.pt(104.5+s*15,85.5)
  const angle=yaw-s*Math.PI/2,box=site({x,z},angle)
  box(0x49676c,0,1.78,0,.128,3.56,.128)
  box(0x57777d,0,3.48,.805,.11,.11,1.7)
  box(0xe9e5d7,0,3.48,1.655,1.83,1.067,.096)
  for(const t of [-1,1]){
   box(0xa64329,.312*t,3.295,1.712,.042,.482,.017)
   box(0xa64329,0,3.295+t*.225,1.712,.642,.042,.017)
  }
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5
   const q=walk({x,z},angle,1.978+.229*Math.cos(a),-.229*Math.sin(a))
   site(q,angle+a)(0xb44824,0,3.057,0,.16,.036,.035)
  }
  city.addBarrier(x,z,x,z,.1,'metal')
 }
}

export function landmarks(scene,city,low){
 const {board,render}=labels(scene,low,city),sites=[],occupied=[]
 const byStreet=new Map(),names=new Map()
 for(const [id,en] of Object.entries(city.data.names||{}))names.set(city.data.streets[id],en)
 function site(p,yaw){
  const parts=[]
  sites.push({p,parts});occupied.push(p)
  return (color,side,y,d,w,h,l,batch=0,roll=0,pitch=0)=>{
   const q=walk(p,yaw,d,side)
   const m=new T.Matrix4().makeRotationY(yaw)
   if(roll)m.multiply(new T.Matrix4().makeRotationZ(roll))
   if(pitch)m.multiply(new T.Matrix4().makeRotationX(pitch))
   m.scale(new T.Vector3(w,h,l)).setPosition(q.x,y,q.z)
   parts.push([batch,m,new T.Color(color)])
  }
 }
 function sign(p,yaw,w,h,y,kind,name,en,ref,arm=0){
  const box=site(p,yaw)
  const offset=kind==='metro'?-.46:0
  box(0x596672,-arm,y,offset,w+.047,h+.04,.113)
  if(arm){
   box(0x697882,-arm*.5,y-h*.5-.09,0,arm+.16,.094,.103)
   box(0x697882,-arm,y-h*.5-.05,0,.136,.14,.103)
  }
  if(kind!=='tram'&&kind!=='metro'){
   const road=city.street(p.x,p.z)
   if(road.d>road.w/2+.24)city.addBarrier?.(p.x,p.z,p.x,p.z,.083,'metal')
   box(0x959b99,0,y/2,0,.108,y,.108,1)
   box(0x565e60,0,.21,0,.17,.42,.17,1)
   box(0x667376,0,y-h*.5-.061,0,.147,.089,.147,1)
  }
  board(walk(p,yaw,offset,-arm),y,yaw,w,h,kind,name,en,ref)
  return box
 }
 for(const t of city.stops){
  sign(t.sign,t.yaw,2.51,.71,2.87,t.opposite?'platform':'tram',t.name,null,t.source?.ref)
 }
 for(const p of city.poles){
  const box=sign(p,p.yaw,2.22,.65,2.76,p.source?.mode||'bus',p.name,null,p.source?.ref)
  shelter(city,p,box)
 }
 metro(city,sign,low,site,board)
 schoolDetails(city,site,board,low)
 pasteurProps(city,site,board,low)
 if(city.data.yoanna){
  const yaw=-Math.atan2(15,20.5)
  board(walk({x:250.75,z:-6.5},yaw,-.25),3.16,yaw,4.35,.72,'boutique','М О Д А')
 }
 // Space nameplates along real named carriageways. Exclude junctions,
 // carriageways and private buildings from the chosen curb positions.
 function street(p,first=false){
  const r=city.street(p.x,p.z)
  if(r.d>.4||!r.name||r.w<5)return
  const peers=byStreet.get(r.name)||[]
  if(peers.some(q=>dist(q,p)<(r.w>=7?164:118)))return
  const pos=walk(r,r.yaw,0,r.w/2+(first?.96:1.04)),curb=city.street(pos.x,pos.z)
  if(curb.d<curb.w/2+.24||city.blocks(pos.x,pos.z,.72)||occupied.some(q=>dist(q,pos)<14))return
  if(!first&&city.track.closest(pos.x,pos.z).d<3.6)return
  const w=first?3.42:Math.min(3.14,Math.max(1.86,r.name.length*.133))
  sign(pos,r.yaw-(first?.16:.12),w,first?.9:.7,first?4.55:2.79,'street',r.name,r.en,'',first?1.52:0)
  peers.push(pos);byStreet.set(r.name,peers)
 }
 street(walk(start,start.yaw,12.35),true)
 for(const edge of city.edges)if(edge.len>4)street(walk(edge.from,edge.yaw,edge.len*.5))
 const faces=render()
 // Nameplates share a single atlas draw. Refresh the supports only on travel.
 const cube=new T.BoxGeometry()
 const batches=[
  [cube,new T.MeshStandardMaterial({metalness:.26,roughness:.52}),2600],
  [new T.CylinderGeometry(.5,.5,1,8),new T.MeshLambertMaterial(),192],
  [cube,new T.MeshStandardMaterial({roughness:.23,metalness:.25,transparent:true,opacity:.46,depthWrite:false}),156],
  [cube,new T.MeshBasicMaterial({color:new T.Color(2.4,2.4,2.4)}),120],
  [new T.CylinderGeometry(.5,.183,1,16),new T.MeshBasicMaterial({color:new T.Color(1.7,1.7,1.7)}),12],
 ].map(([g,material,count],i)=>{
  const mesh=new T.InstancedMesh(g,material,count)
  mesh.frustumCulled=false;mesh.castShadow=i<2;mesh.receiveShadow=i<2
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
  return mesh
 })
 let last={x:Infinity,z:Infinity},revision=-1
 const range=low?130:184
 let previous
 return (x,z,view)=>{
  const stable=previous===view||previous&&view&&Math.cos(previous.heading-view.heading)>.988&&Math.abs(view.angle-previous.angle)<.055
  if(stable&&revision===city.damage?.revision&&Math.abs(x-last.x)+Math.abs(z-last.z)<10)return
  previous=view
  revision=city.damage?.revision
  last={x,z}
  faces(x,z,range)
  for(const mesh of batches)mesh.count=0
  for(const {p,parts} of sites){
   const d=(x-p.x)**2+(z-p.z)**2
   if(p.barrier?.broken||d>range**2)continue
   if(view&&d>48*48&&!view.includes(p.x,p.z,24+Math.sqrt(d)*.25))continue
   for(const [id,m,c] of parts){
    const mesh=batches[id]
    if(mesh.count>=mesh.instanceMatrix.count)continue
    mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,c)
   }
  }
  for(const mesh of batches){
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
}
