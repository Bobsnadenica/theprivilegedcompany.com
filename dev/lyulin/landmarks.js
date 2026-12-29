import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,walk,start} from './world.js'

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
 const entries=new Map(),vertices=[],uv=[],indices=[]
 function board(p,y,yaw,w,h,kind,name,en,ref=''){
  const key=kind+' '+name+' '+ref
  if(!entries.has(key))entries.set(key,{id:entries.size,kind,name,en,ref})
  const {id}=entries.get(key)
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
  for(const {id,kind,name,en,ref} of entries.values()){
   p.save()
   p.translate(id%cols*400,Math.floor(id/cols)*100)
   const english=en||latin(name)
   if(kind==='street'){
    rect('#113e86',0,0,400,100)
    p.lineWidth=2.6;p.strokeStyle='#e7f2ff';p.strokeRect(10,9,380,82)
    write(name,200,50,37,354)
    write(english,200,80,26,354,'#e1efff',500)
   }else if(kind==='metro'){
    rect('#112c46',0,0,400,100)
    rect('#124c82',0,0,92,100)
    p.strokeStyle='#e3f7ff';p.lineWidth=3
    p.beginPath();p.arc(48,50,37,0,Math.PI*2);p.stroke()
    write('M',48,69,55,49)
    rect('#66cef0',98,56,ref?225:290,1.7)
    const center=ref?211:242
    write(name.toUpperCase(),center,46,34,center*2-205)
    write(english,center,81,27,center*2-205,'#d7edff',500)
    if(ref){
     rect('#ffc632',330,0,70,100)
     write('ИЗХОД',362,29,16,50,'#182933')
     write(ref,362,79,51,50,'#182933')
    }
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
  return (list,x,z,range)=>{
   let count=0
   for(let i=0;i<list.length;i++){
    const {p}=list[i]
    if((p.x-x)**2+(p.z-z)**2>range**2)continue
    for(let j=0;j<12;j++)g.index.array[count++]=indices[12*i+j]
   }
   g.setDrawRange(0,count)
   g.index.needsUpdate=true
  }
 }
 return {board,render}
}

// Intersect each camera ray with the descending stairs and tiled return walls.
// The aperture is one horizontal quad per exit, so the shared pavement mesh
// stays intact and a reflection camera underneath will not draw the interior.
function staircase(){
 return new T.ShaderMaterial({
  vertexShader:`
    varying vec3 aperture;
    varying vec3 ray;
    void main(){
      vec4 world=instanceMatrix*vec4(position,1.);
      vec3 across=instanceMatrix[0].xyz;
      vec3 along=instanceMatrix[2].xyz;
      vec3 eyeRay=world.xyz-cameraPosition;
      ray=vec3(dot(eyeRay,normalize(across)),eyeRay.y,dot(eyeRay,normalize(along)));
      aperture=vec3(position.x*length(across),(position.z+.5)*length(along),length(along));
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader:`
    varying vec3 aperture;
    varying vec3 ray;
    void main(){
      if(ray.y>=-.01)discard;
      vec2 d=ray.xz/(-ray.y);
      vec2 p=aperture.xy;
      float end=aperture.z;
      float side=(1.44-sign(d.x)*p.x)/max(.0001,abs(d.x));
      float back=(d.y>0.?end-p.y:p.y)/max(.0001,abs(d.y));
      float wall=min(side,back);
      // First horizontal tread intersected, or its riser when seen in reverse.
      float run=.31, rise=.17;
      float stepNumber=ceil(max(.0001,p.y)/max(.00001,run-d.y*rise));
      float depth=stepNumber*rise;
      bool vertical=p.y+d.y*depth<(stepNumber-1.)*run;
      if(vertical)depth=(p.y-(stepNumber-1.)*run)/max(.0001,-d.y);
      vec2 hit=p+d*min(wall,depth);
      vec3 color;
      if(wall<depth){
        float along=side<back?hit.y:hit.x;
        vec2 tile=fract(vec2(along,wall*2.)*1.35);
        color=vec3(.39,.415,.43)*(.67+.33*step(.024,min(tile.x,tile.y)));
        if(abs(wall-.44)<.072)color=vec3(.016,.09,.19);
        if(side<back){
          float rail=abs(wall-hit.y*rise/run+.89);
          if(rail<.04)color=vec3(.61,.65,.68);
          else if(rail<.098)color*=.46;
        }
        if(back<side&&d.y>0.){
          color=vec3(.039,.052,.059);
          if(wall<.49)color=vec3(.2,.22,.21);
          if(abs(hit.x)<.94&&abs(wall-.69)<.039)color=vec3(2.,1.72,1.3);
          if(abs(hit.x)<1.07&&wall>1.){
            color=vec3(.015,.023,.03);
            if(abs(wall-1.09)<.05)color=vec3(.59,.48,.26);
            if(abs(hit.x)>.95||abs(hit.x)<.024)color=vec3(.34,.37,.38);
          }
        }
      }else{
        float foot=fract(hit.y/run);
        float nosing=smoothstep(.916,.964,foot);
        color=mix(vec3(.23,.241,.255),vec3(.73,.71,.64),nosing);
        if(vertical)color=vec3(.093,.1,.112);
        if(abs(hit.x)>1.24)color*=.69;
        if(stepNumber==1.&&foot<.28)color=vec3(.99,.62,.034);
      }
      color*=.68*exp(-min(depth,wall)*.69);
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
 })
}

// Preserve each mapped access point. Choose the most open of the two
// pavement directions, or a perpendicular return if the pavement turns.
function entranceAxis(city,p,station){
 const road=city.street(p.x,p.z)
 const main=city.street(p.x,p.z,true)
 const bearing=Math.atan2(station.x-p.x,station.z-p.z)
 const choices=[main.yaw,road.yaw,main.yaw+Math.PI*.5,road.yaw+Math.PI*.5,bearing]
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
   const rank=length+Math.cos(yaw-bearing)*.27-i*.042
   if(rank>score){score=rank;best={yaw,length}}
  }
 }
 return best
}

function metro(city,sign,low){
 city.metroViews=[]
 const navy=0x113851,blue=0x11608a,steel=0xa9bbc0,slate=0x546771
 for(const [x,z,ref] of city.data.entrances||[]){
  const p={x,z}
  let station
  for(const [mx,mz,name] of city.data.metro||[]){
   const d=Math.hypot(x-mx,z-mz)
   if(!station||d<station.d)station={x:mx,z:mz,name,d}
  }
  if(!station)continue
  const {yaw,length}=entranceAxis(city,p,station)
  const en={'Люлин':'Lyulin','Сливница':'Slivnitsa','Западен парк':'Zapaden Park'}[station.name]
  const box=sign(p,yaw,3.55,.86,2.965,'metro',station.name,en,ref)
  const rail=(s,d,t,e,r,kind='metal')=>{
   const a=walk(p,yaw,d,s),b=walk(p,yaw,e,t)
   city.addBarrier?.(a.x,a.z,b.x,b.z,r,kind)
  }
  for(const s of [-1.63,1.63]){
   box(navy,s,1.257,0,.148,2.514,.18)
   box(navy,s,2.558,-.213,.131,.115,.536)
   box(steel,s,.265,0,.223,.53,.244)
   box(blue,s,.565,0,.187,.055,.20)
   rail(s,0,s,0,.126)
  }
  if(length<3.2)continue
  city.metroViews.push({x,z,ref,name:station.name,en,yaw,length})
  const depth=length-.19
  const half=depth*.5
  const h=3.24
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
   rail(u,.06,u,depth,.167)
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
  box(0xacaeaa,0,.032,.087,3.77,.062,1.16)
  // Extend the threshold into a short paved landing where the verge permits.
  for(let i=0;i<4;i++){
   const d=-.833-i*.68
   if([-1.85,0,1.85].some(side=>{
    const q=walk(p,yaw,d-.34,side),road=city.street(q.x,q.z)
    return road.d<road.w*.5+.14||city.blocks(q.x,q.z,.23)
   }))break
   for(let j=-1;j<2;j++)box(i%2?0xa8a9a4:0xadada8,j*1.25,.025,d,1.232,.045,.67)
  }
  box(0xeabb44,0,.072,.46,2.87,.018,.34)
  for(let i=0;i<17;i++)box(0xffdb64,(i-8)*.16,.088,.455,.082,.021,.241)
  box(0xffffff,0,.071,(depth+.63)/2,2.88,1,depth-.63,4)
  rail(-1.59,depth,1.59,depth,.17,'wall')
  rail(-1.59,.66,1.59,.66,.067,'wall')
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
 metro(city,sign,low)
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
  [cube,new T.MeshStandardMaterial({metalness:.26,roughness:.52}),1350],
  [new T.CylinderGeometry(.5,.5,1,8),new T.MeshLambertMaterial(),192],
  [cube,new T.MeshStandardMaterial({roughness:.23,metalness:.25,transparent:true,opacity:.46,depthWrite:false}),156],
  [cube,new T.MeshBasicMaterial({color:new T.Color(2.4,2.4,2.4)}),120],
  [new T.PlaneGeometry().rotateX(-Math.PI*.5),staircase(),24]
 ].map(([g,material,count],i)=>{
  const mesh=new T.InstancedMesh(g,material,count)
  mesh.frustumCulled=false;mesh.castShadow=i<2;mesh.receiveShadow=i<2
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
  return mesh
 })
 let last={x:Infinity,z:Infinity}
 const range=low?130:184
 return (x,z)=>{
  if(Math.abs(x-last.x)+Math.abs(z-last.z)<10)return
  last={x,z}
  faces(sites,x,z,range)
  for(const mesh of batches)mesh.count=0
  for(const {p,parts} of sites){
   if((x-p.x)**2+(z-p.z)**2>range**2)continue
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
