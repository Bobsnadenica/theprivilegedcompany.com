import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp,rand} from './world.js'
import {branchAtlas,branchExterior} from './retail-halls.js'

// Interpretations of mapped premises. Only the name, location and footprint
// are source data. Lettering, merchandising and street furniture are original.
const palettes={
  fantastico:['#165341','#fffdf0','#f5cd36','#c32930'],
  lidl:['#104688','#ffe437','#f7d526','#d92334'],
  billa:['#ffda19','#bd1624','#ce1926','#ffdb1c'],
  kaufland:['#fffef7','#d01c29','#c91329','#99232a'],
  tmarket:['#17683e','#ffffff','#fcd329','#c71d32'],
  dm:['#fffdf6','#243d84','#f69918','#ca2424'],
  kfc:['#b90b25','#ffffff','#f6f3eb','#d12033'],
  technopolis:['#e41b32','#fffefa','#272e35','#ed2936'],
  praktiker:['#064995','#ffe224','#ffda1d','#174373'],
  hitmax:['#f5f2e9','#124d8b','#d31b26','#17427b'],
  westmall:['#1b243e','#fffdf7','#dba856','#b68038'],
  dominos:['#006392','#fffdf4','#cf1b33','#f4f4ed'],
  dominospizza:['#006392','#fffdf4','#cf1b33','#f4f4ed'],
  papajohns:['#ba1c2b','#fffdf4','#226d4c','#f5e8d2'],
  sportdepot:['#0d2248','#ffffff','#f38c26','#253f76'],
  technomarket:['#cf1d24','#ffffff','#4a4b4d','#f1f0eb'],
  pepco:['#073269','#ffffff','#10a7dd','#db2657']
}
const brandId=site=>site.brand.toLowerCase().replace(/[^a-z0-9]/g,'')
const white=0xffffff,steel=0xc0c7ca,dark=0x323d46
const flat=0,alloy=.24,glass=.5,lit=.75,bulb=1

// A single filtered atlas, including illuminated displays behind reflective
// glazing. Use the same dimensions for every label to keep long names crisp.
function atlas(shops,low){
  const names=new Map()
  for(const s of shops)names.set(s.name,palettes[brandId(s)]||['#3e5164','#fffef6','#d39842','#b1382c'])
  const base=Math.ceil(names.size/4)*128
  const w=2048,h=base+1280,scale=low?.625:1
  const canvas=document.createElement('canvas')
  canvas.width=w*scale;canvas.height=h*scale
  const c=canvas.getContext('2d')
  c.scale(scale,scale)
  const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
  const grad=(y,a,...stops)=>{
    const g=c.createLinearGradient(0,y,0,y+a)
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
    return g
  }
  const tile=(x,y,a,b)=>[(x+3)/w,1-(y+b-3)/h,(x+a-3)/w,1-(y+3)/h]
  const labels=new Map()
  let i=0
  for(const [text,[bg,fg,trim,stripe]] of names){
    const x=(i%4)*512,y=Math.floor(i/4)*128
    rect(x,y,512,128,bg)
    rect(x,y,512,128,grad(y,128,'#ffffff25','#ffffff00','#161a241c'))
    c.font='900 100px Arial, sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#11182033';c.fillText(text,x+257,y+70,462)
    c.fillStyle=fg;c.fillText(text,x+256,y+67,462)
    labels.set(text,{uv:tile(x,y,512,128),bg,trim,stripe})
    i++
  }
  const display=[],r=rand(9337)
  const packs=['#d94737','#f5db88','#54847a','#f7eadb','#6d93b0','#d3a15e','#6d9955','#d8ccba']
  for(let k=0;k<8;k++){
    const x=(k%4)*512,y=base+Math.floor(k/4)*384
    c.save();c.translate(x,y)
    c.beginPath();c.rect(0,0,512,384);c.clip()
    rect(0,0,512,384,grad(0,384,'#25272a','#665c4b','#484943','#242a2c','#887359'))
    // Receding ceiling baffles, long warm fluorescent fixtures and back aisle.
    for(let n=-4;n<=4;n++){
      c.beginPath();c.moveTo(256+n*114,0);c.lineTo(256+n*49,119)
      c.lineWidth=7;c.strokeStyle='#20272a';c.stroke()
    }
    for(let j=0;j<3;j++){
      const v=31+j*31
      c.shadowColor='#ffde91';c.shadowBlur=15
      rect(10+j*39,v,480-j*78,6-j,'#fff2c7');c.shadowBlur=0
    }
    function shelf(u,v,width,height,count){
      rect(u,v,width,height,'#332e2b')
      for(let j=0;j<count;j++){
        const f=v+height*(j+1)/count
        for(let l=u+4;l<u+width-14;){
          const a=5+r()*11,b=(height/count-4)*(.57+r()*.42)
          rect(l,f-b,a-1,b,packs[Math.floor(r()*packs.length)])
          rect(l+1,f-b*.8,a-3,3,'#fff4cf92')
          rect(l+1,f-b,a*.26,b,'#f1e7cf3d')
          l+=a
        }
        rect(u,f-4,width,5,'#c6b994')
        rect(u,f,width,3,'#1d2121')
        for(let l=u+9;l<u+width-15;l+=28)rect(l,f-4,9,4,'#fff8df')
      }
    }
    if(k<4)shelf(0,111,512,147,5)
    else rect(0,104,512,187,"#3c3a36")
    rect(0,100,512,248,'#142d3e72')
    if(k===4){
      // Pendant lighting, upholstered booths and cafe tables.
      rect(0,114,512,83,'#b67e53')
      for(let i=0;i<512;i+=15)rect(i,114,3,83,'#92613c')
      for(const u of [108,360]){
        rect(u,0,4,125,'#2c3033')
        rect(u-31,105,66,21,'#2b2c2d')
        rect(u-27,124,58,8,'#fff0c1')
        rect(u-124,185,248,81,'#7c241d')
        rect(u-6,237,14,92,'#252328')
        rect(u-70,224,142,14,'#deaa73')
        for(const s of [-1,1]){
          rect(u+s*103-13,192,26,78,'#b93529')
          rect(u+s*80-34,263,68,17,'#97382a')
        }
      }
    }else if(k===5){
      for(let j=0;j<2;j++)for(let i=0;i<3;i++){
        const x=i*168+9,y=103+j*104
        rect(x,y,158,96,'#131d23')
        rect(x+6,y+5,146,82,grad(y,86,'#527dc3',j===i?'#dd9f6b':'#9ed0eb','#305267'))
        rect(x+16,y+91,24,7,'#e1c173')
      }
    }else if(k===6){
      rect(0,127,512,7,'#b79c84')
      for(let i=0;i<20;i++){
        rect(i*26,128,4,25,'#494949')
        rect(i*26-9,151,23,93+r()*39,packs[Math.floor(r()*packs.length)])
        rect(i*26-7,151,5,89,'#ddd4c944')
      }
    }else if(k===7){
      for(let j=0;j<3;j++){
        const y=170+j*65
        for(let l=5;l<477;l+=47){
          rect(l,y-48,43,47,r()<.43?'#955d3f':'#bd946a')
          rect(l+18,y-48,6,47,'#d7c5a6')
          rect(l+4,y-42,9,7,'#ebebeb')
        }
        rect(0,y,512,11,'#dd8435')
      }
      for(let u=14;u<512;u+=147)rect(u,96,10,224,'#4163a0')
    }else if(k===1){
      for(let j=0;j<5;j++){
        const u=11+j*101
        rect(u,113,91,199,'#5b746476')
        rect(u,110,5,220,'#192127');rect(u+4,110,2,220,'#e1e3cc')
        rect(u+8,177,3,69,'#e9dfc5');rect(u+12,115,74,7,'#fff7dd')
      }
    }else{
      shelf(-5,145+k*8,160+k*24,180-k*8,4)
      shelf(310+k*36,141-k*6,205,186+k*6,5)
    }
    rect(0,0,512,384,grad(0,384,'#0e161bc9','#536a7849','#49657353','#132936a9'))
    for(let j=0;j<7;j++){
      const u=124*r()+j*71
      rect(u,0,6+r()*17,384,'#aac5d119')
    }
    rect(0,283,512,101,grad(283,101,'#172a3100','#192628'))
    display.push(tile(x,y,512,384))
    c.restore()
  }
  const y=base+768
  rect(0,y,w,128,'#ffffff')
  rect(0,y,512,128,'#263039')
  c.fillStyle='#ffffff';c.font='bold 82px Arial, sans-serif'
  c.fillText('ВХОД',256,y+68)
  const entry=tile(0,y,512,128)
  const solid=tile(560,y+10,80,80)
  rect(768,y,512,128,grad(y,128,'#343c42','#89959a','#a6adb0','#65737b'))
  for(let l=0;l<512;l+=32){
    rect(768+l,y,2,128,'#273033')
    rect(770+l,y,2,128,'#d3d5d5')
  }
  const metal=tile(768,y,512,128)
  // Glazed high-level windows above the cladding of larger retail halls.
  rect(1280,y,512,128,grad(y,128,'#1b303a','#678290','#6e828c','#31414a'))
  for(let col=0;col<512;col+=64){
    const u=1280+col
    rect(u,y,64,128,r()<.5?'#13344240':'#b9d1da1f')
    rect(u,y,4,128,'#192229');rect(u+4,y,2,128,'#bcc7c6')
    if(r()<.64)rect(u+9,y+91,49,4,'#eee2bf')
  }
  const highGlass=tile(1280,y,512,128)
  const branch=branchAtlas(c,tile,base+896)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=low?2:4
  const material=new T.MeshStandardMaterial({map,vertexColors:true})
  // Opaque vertex alpha selects the surface. No per-shop light or extra
  // transparency pass is needed, even for the HDR strip lighting.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      if(diffuseColor.a<.42)discard;
    `).replace('#include <roughnessmap_fragment>',`
      float finish=vColor.a;
      float roughnessFactor=finish<.1?.81:finish<.35?.44:finish<.62?.21:.58;
      float metalnessFactor=finish>.1&&finish<.35?.56:.0;
      float light=finish<.35?0.:finish<.62?.34:finish<.88?.46:3.1;
      totalEmissiveRadiance=light*diffuseColor.rgb;
    `).replace('#include <metalnessmap_fragment>','')
  }
  return {labels,display,entry,metal,highGlass,solid,material,branch}
}

// Bake a storefront into two indexed draws, with carts, safety rails and
// foreground hardware in a separately culled close-range batch.
const cube=new T.BoxGeometry()
const round=new T.CylinderGeometry(.5,.5,1,8)
const unitY=new T.Vector3(0,1,0)
const colors=new Map()
function batch(a){
  const positions=[],normals=[],uv=[],rgba=[],indices=[]
  const q=new T.Quaternion(),vert=new T.Vector3(),normal=new T.Vector3()
  function tint(paint,finish){
    let c=colors.get(paint)
    if(!c){c=new T.Color(paint);colors.set(paint,c)}
    rgba.push(Math.round(c.r*255),Math.round(c.g*255),Math.round(c.b*255),Math.round(finish*255))
  }
  function shape(geo,x,y,z,w,h,d,paint,finish,rotation){
    const start=positions.length/3,attr=geo.attributes
    for(const i of geo.index.array)indices.push(i+start)
    for(let j=0;j<attr.position.count;j++){
      vert.fromBufferAttribute(attr.position,j)
      vert.set(vert.x*w,vert.y*h,vert.z*d)
      normal.fromBufferAttribute(attr.normal,j)
      if(rotation){vert.applyQuaternion(rotation);normal.applyQuaternion(rotation)}
      positions.push(x+vert.x,y+vert.y,z+vert.z)
      normals.push(normal.x,normal.y,normal.z)
      uv.push(a.solid[0],a.solid[1])
      tint(paint,finish)
    }
  }
  function box(x,y,z,w,h,d,color,finish=flat,yaw=0){
    shape(cube,x,y,z,w,h,d,color,finish,yaw?q.setFromAxisAngle(unitY,yaw):null)
  }
  function facet(points,paint,finish=flat,tile=a.solid){
    const b=positions.length/3
    const [p,r,s]=points.map(v=>new T.Vector3(...v))
    normal.crossVectors(r.sub(p),s.sub(p)).normalize()
    for(let i=0;i<points.length;i++){
      positions.push(...points[i])
      normals.push(normal.x,normal.y,normal.z)
      uv.push(tile[i===1||i===2?2:0],tile[i<2?1:3])
      tint(paint,finish)
    }
    indices.push(b,b+1,b+2)
    if(points.length===4)indices.push(b,b+2,b+3)
  }
  function pipe(x,y,z,u,v,t,r,color,finish=alloy){
    vert.set(u-x,v-y,t-z)
    const length=vert.length()
    q.setFromUnitVectors(unitY,vert.normalize())
    shape(round,(x+u)/2,(y+v)/2,(z+t)/2,r,length,r,color,finish,q)
  }
  function face(x,y,z,w,h,tile,finish=flat,paint=white,yaw=0){
    const b=positions.length/3,nx=Math.sin(yaw),nz=Math.cos(yaw)
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(x+(u-.5)*w*nz,y+(v-.5)*h,z-(u-.5)*w*nx)
      normals.push(nx,0,nz)
      uv.push(tile[u*2],tile[v*2+1])
      tint(paint,finish)
    }
    indices.push(b,b+1,b+2,b,b+2,b+3)
  }
  function finish(scene,site,name){
    if(!indices.length)return null
    const geo=new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Uint8BufferAttribute(rgba,4,true))
    const mesh=new T.Mesh(geo,a.material)
    mesh.position.set(site.door[0],0,site.door[1])
    mesh.rotation.y=Math.atan2(...site.outside)
    mesh.castShadow=mesh.receiveShadow=true
    mesh.name=site.name+' '+name
    mesh.visible=false
    scene.add(mesh)
    return mesh
  }
  return {box,pipe,face,facet,finish}
}

// A nested row of shopping carts. Only the leading basket has a complete
// wire cage. The visible handles and rear casters repeat at nesting distance.
function carts(g,u,d,dir,trim,low){
  const at=x=>u+x*dir
  const side=(x,b)=>d+x*b
  const {box,pipe}=g
  for(const s of [-1,1]){
    const z=side(.245,s)
    for(const y of [.5,.63,.76,.87])box(at(.44),y,z,.83,.018,.018,steel,alloy)
    for(let i=0;i<8;i++)box(at(.1+i*.102),.68,z,.014,.38,.014,steel,alloy)
    box(at(.43),.31,z,.88,.04,.04,steel,alloy)
  }
  for(const y of [.52,.68,.86])box(at(.04),y,d,.026,.023,.49,steel,alloy)
  for(let i=0;i<(low?3:5);i++){
    const x=.81+i*.26
    for(const s of [-1,1]){
      const z=side(.237,s)
      box(at(x),.67,z,.035,.68,.035,steel,alloy)
      box(at(x),.27,z,.052,.21,.038,dark)
      if(!low||i===0)pipe(at(x),.166,z-.035,at(x),.166,z+.035,.174,0x293137)
      if(i===0)pipe(at(.12),.166,z-.035,at(.12),.166,z+.035,.178,0x303436)
    }
    box(at(x),.57,d,.04,.038,.49,steel,alloy)
    box(at(x),.87,d,.035,.05,.49,steel,alloy)
    box(at(x),1.01,d,.071,.061,.55,trim)
  }
  for(const s of [-1,1]){
    const z=side(.45,s)
    box(at(1.12),.64,z,2.4,.052,.052,steel,alloy)
    for(const x of [0,2.29])box(at(x),.35,z,.05,.63,.05,steel,alloy)
  }
}

function store(scene,city,site,a,low){
  const {door:[x,z],outside:[nx,nz],front:[x0,z0,x1,z1]}=site
  const [kind,levels]=city.data.blocks[site.block]
  const facts=city.data.facts?.[site.block]||{}
  const floors=facts.levels||levels
  const fh=facts.height/floors||[3.05,3.05,3.5,2.85,4][kind]
  const left=(x0-x)*nz-(z0-z)*nx,right=(x1-x)*nz-(z1-z)*nx
  const span=Math.min(site.width||28,Math.abs(left-right)-.1,34)
  const center=clamp(0,Math.min(left,right)+span/2+.05,Math.max(left,right)-span/2-.05)
  const start=center-span/2,end=center+span/2
  const doorWidth=Math.min(span*.61,span<8?2.36:3.26)
  const door=clamp(0,start+doorWidth*.5+.09,end-doorWidth*.5-.09)
  const {bg,trim,stripe,uv}=a.labels.get(site.name)
  function barrier(u,d,r,v=u,t=d){
    city.addBarrier?.(x+nz*u+nx*d,z-nx*u+nz*d,x+nz*v+nx*t,z-nx*v+nz*t,r,'metal')
  }
  const big=span>=9
  const top=floors===1?clamp(fh+.24,3.9,5.55):clamp(fh-.2,2.78,4.7)
  const canopy=clamp(top*.61,2.09,2.97)
  // Clearance checks include the whole entrance, not just its center.
  function free(u,d,pad=.12){
    const px=x+nz*u+nx*d,pz=z-nx*u+nz*d
    const street=city.street(px,pz)
    return street.d>street.w*.5+pad&&!city.blocks(px,pz,pad)
  }
  function clear(lo,hi,d){
    const count=Math.ceil((hi-lo)/.62)
    for(let i=0;i<=count;i++){
      const u=lo+(hi-lo)*i/count
      for(let v=d;v>.26;v-=.42)if(!free(u,v,.24))return false
    }
    return true
  }
  const shadeWidth=Math.min(span-.1,big?7.4:5.1)
  const mid=clamp(door,start+shadeWidth/2,end-shadeWidth/2)
  let depth=big?1.76:1.04
  while(depth>.48&&!clear(mid-shadeWidth/2,mid+shadeWidth/2,depth))depth-=.24
  depth=Math.max(depth,.38)
  const shell=batch(a),fine=batch(a)
  if(branchExterior(site,city.data.blocks[site.block],shell,fine,a,low,barrier,free)){
    return {x,z,body:shell.finish(scene,site,'hall'),details:fine.finish(scene,site,'fixtures'),hall:true}
  }
  const {box,face}=shell
  const signH=Math.min(1.85,top-canopy-.14)
  const signW=Math.min(span-.16,Math.max(3.15,site.name.length*.69)*signH)
  const signX=clamp(door,start+signW/2+.06,end-signW/2-.06)
  const signY=canopy+.10+(top-canopy-.1)*.5
  const signZ=Math.min(depth-.05,.414)
  // Painted aluminium panels, glazed wall, contrasting edge strips and a
  // raised backlit sign. Distinct from map markers, at architectural scale.
  box(center,top/2,.095,span,top,.18,dark,alloy)
  box(center,signY,.212,span,top-canopy-.04,.088,bg)
  box(center,top,.186,span+.024,.073,.42,steel,alloy)
  if(big&&['lidl','praktiker','technopolis'].includes(brandId(site))){
    for(const [lo,hi] of [[start,signX-signW*.5],[signX+signW*.5,end]])
      if(hi-lo>.24)face((lo+hi)*.5,signY,.273,hi-lo,signH,a.metal,alloy,0xc0c6c8)
  }
  box(center,canopy+.055,.227,span,.102,.17,trim)
  box(center,canopy-.025,.225,span,.052,.17,stripe)
  for(let u=start+1.5;u<end-.3;u+=1.5)
    fine.box(u,signY,.26,.013,top-canopy-.09,.02,0x63696c,alloy)
  box(signX,signY,signZ-.056,signW,signH,.111,0x253139,alloy)
  face(signX,signY,signZ+.012,signW-.067,signH-.05,uv,lit)
  box(center,.145,.2,span,.29,.12,0x636b70)
  const brand=brandId(site)
  const type={kfc:4,dominos:4,dominospizza:4,papajohns:4,technopolis:5,technomarket:5,pepco:6,sportdepot:6,westmall:6,praktiker:7}[brand]
  // Where a retail hall has a high upper wall, use clerestory lights and
  // ribbed cladding. Leave upper apartments on mixed-use blocks untouched.
  const rise=fh*floors-top-.17
  if(kind===4&&floors<=2&&rise>1.3&&type!==4){
    const w=span-.06
    box(center,top+rise*.5,.123,w,rise,.164,0x737d80)
    const n=Math.ceil(w/8)
    for(let i=0;i<n;i++){
      const u=center-w*.5+(i+.5)*w/n
      face(u,top+rise*.5,.215,w/n,rise,a.metal,flat,brand==='westmall'?0x586579:0xf3f1e9)
      face(u,top+rise*.64,.232,w/n,Math.min(1.47,rise*.46),a.highGlass,glass)
    }
    box(center,top+rise*.64-Math.min(.735,rise*.23),.239,w,.064,.109,steel,alloy)
    box(center,top+rise-.073,.23,w,.145,.16,trim)
  }
  let pane=site.block%4
  function windows(lo,hi){
    const count=Math.max(1,Math.round((hi-lo)/3.3))
    const dx=(hi-lo)/count
    for(let j=0;j<count;j++){
      const u=lo+(j+.5)*dx
      face(u,(canopy+.23)/2,.195,dx,canopy-.23,a.display[type??(pane++%4)],glass)
      box(u-dx*.5,(canopy+.2)/2,.217,.092,canopy-.2,.09,dark,alloy)
      box(u,(canopy+.2)/2,.214,.042,canopy-.2,.061,steel,alloy)
      fine.box(u,1.1,.24,dx,.037,.021,trim)
      fine.box(u,1.15,.24,dx,.015,.021,white)
      fine.box(u,.297,.243,dx,.046,.066,steel,alloy)
      fine.box(u,canopy-.181,.23,dx*.79,.04,.044,0xffe6c1,bulb)
    }
  }
  windows(start,door-doorWidth/2)
  windows(door+doorWidth/2,end)
  for(const u of [start,end])box(u,canopy*.5,.205,.168,canopy,.22,0x727d84,alloy)
  const doorZ=Math.min(.35,depth-.08)
  face(door,(canopy-.16)/2+.05,doorZ,doorWidth,canopy-.16,a.display[type??1],glass,0xbaced5)
  box(door,canopy-.191,doorZ,doorWidth+.156,.28,.208,0x212932,alloy)
  face(door,canopy-.227,doorZ+.11,.854,.208,a.entry,lit)
  for(const k of [-.5,-.31,0,.31,.5]){
    const side=Math.abs(k)===.5
    box(door+doorWidth*k,canopy*.5,doorZ+.01,side?.112:.041,canopy,side?.21:.069,steel,alloy)
  }
  for(const s of [-1,1]){
    const u=door+s*doorWidth*.25
    box(u,1.03,doorZ+.055,doorWidth*.5,.093,.017,trim)
    box(u,.14,doorZ+.043,doorWidth*.5,.185,.05,dark,alloy)
    fine.box(door+s*.168,1.26,doorZ+.088,.037,.53,.074,steel,alloy)
    fine.face(door+s*doorWidth*.397,1.47,doorZ+.078,.32,.11,uv,lit)
  }
  box(mid,canopy-.04,depth/2,shadeWidth,.125,depth,dark,alloy)
  box(mid,canopy+.029,depth,shadeWidth,.112,.066,trim)
  box(mid,canopy-.097,depth,shadeWidth,.034,.046,steel,alloy)
  fine.box(mid,canopy-.113,depth-.073,shadeWidth*.89,.027,.077,0xffdfb1,bulb)
  for(let u=mid-shadeWidth/2+.15;u<mid+shadeWidth/2;u+=1.1)
    fine.box(u,canopy-.12,depth/2,.054,.072,depth-.04,steel,alloy)
  if(depth>1.3)for(const s of [-1,1]){
    const u=mid+s*(shadeWidth/2-.12)
    box(u,canopy/2,depth-.12,.135,canopy,.135,steel,alloy)
    box(u,.32,depth-.12,.184,.64,.184,dark)
    barrier(u,depth-.12,.102)
  }
  // Narrow forecourts omit the curbside furniture. Keep the approach clear.
  // Follow the kerb one paving slab at a time. A corner touching another
  // building should not remove the whole pedestrian apron.
  const slabs=Math.ceil(span/1.53),step=span/slabs
  let matDepth=1.6
  for(let i=0;i<slabs;i++){
    const u=start+(i+.5)*step
    let apron=big?3.29:2.08
    while(apron>.38&&!clear(u-step*.5,u+step*.5,apron))apron-=.31
    if(Math.abs(u-door)<doorWidth*.44+step*.5)matDepth=Math.min(apron,matDepth)
    if(apron<=.52)continue
    box(u,.04,apron/2,step-.007,.072,apron,i%3===0?0xb7b6af:0xb1b1ab)
    fine.box(u-step*.5,.078,apron/2,.019,.005,apron,0x8e8d88)
    if(i%2!==0||Math.abs(u-door)<doorWidth*.55+.3||apron<1.92)continue
    const d=apron-.23
    fine.pipe(u,.07,d,u,.88,d,.137,steel)
    fine.pipe(u,.07,d,u,.16,d,.23,dark)
    fine.pipe(u,.71,d,u,.792,d,.146,stripe,flat)
    fine.pipe(u,.88,d,u,.915,d,.145,dark)
    barrier(u,d,.094)
  }
  if(matDepth>.73)fine.box(door,.084,matDepth*.59,doorWidth*.83,.016,matDepth*.53,0x474f54)
  const dir=end-door>door-start?1:-1
  const side=dir>0?end:start
  if(big&&type!==4&&brand!=='westmall'&&clear(side-dir*1.63-1.42,side-dir*1.63+1.42,1.62)){
    carts(fine,side-dir*2.75,.95,dir,trim,low)
    barrier(side-dir*2.75,.95,.446,side-dir*.44)
  }
  if(span>12){
    const u=dir>0?start+.98:end-.98
    if(clear(u-.48,u+.48,4.7)){
      const d=3.1,h=4.78,w=3.11
      box(u,.22,d,.54,.44,.74,0x949396)
      box(u,h*.5,d,.213,h,.32,0x46525b,alloy)
      box(u,h,d,.29,1.35,w,dark,alloy)
      barrier(u,d,.335)
      box(u,h-.54,d,.328,.13,w,trim)
      for(const s of [-1,1])face(u+s*.157,h+.08,d,w-.075,1.097,uv,lit,white,s*Math.PI/2)
    }
  }
  return {x,z,body:shell.finish(scene,site,'entrance'),details:fine.finish(scene,site,'fixtures')}
}

export function shopfronts(scene,city,low){
  const shops=(city.data.shops||[]).map(site=>site.mall?{...site,name:'West Mall',brand:'West Mall'}:site)
  if(!shops.length)return ()=>{}
  const a=atlas(shops,low)
  const sites=shops.map(site=>store(scene,city,site,a,low))
  let px=Infinity,pz=Infinity
  return (x,z)=>{
    if((x-px)**2+(z-pz)**2<1)return
    px=x;pz=z
    for(const s of sites){
      const distance=(s.x-x)**2+(s.z-z)**2
      s.body.visible=distance<(s.hall?(low?304:435):(low?192:318))**2
      s.details.visible=distance<(low?54:91)**2
    }
  }
}
