// Near-field faces for Lyulin City. Geometry and albedo come from a head-only
// bake (tools/portraits.cjs). No body maps or modelling tools ship to players.
import * as T from '../wreckshift/vendor/three.module.min.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
// The chart is optional. Baked vertex colour works immediately and if offline.
const chart={value:null},mapped={value:0}
function skinMap(){
 if(typeof document==='undefined'||chart.value)return
 chart.value=new T.TextureLoader().load(new URL('./textures/skin.webp?v=life22',import.meta.url).href,t=>{
  t.colorSpace=T.SRGBColorSpace
  mapped.value=1
 })
}
export function faceMaterial(){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.74})
 // Rest-space grain follows a turning head. Hair, eyebrow and stubble
 // masks are per vertex, keeping the face in a single draw.
 material.onBeforeCompile=s=>{
  s.uniforms.complexionMap=chart
  s.uniforms.haveChart=mapped
  s.vertexShader=`attribute float grain;
    attribute vec4 complexion;
    varying vec4 skinDetail;
    varying vec4 pigment;\n`+s.vertexShader.replace(
   '#include <begin_vertex>', '#include <begin_vertex>\n skinDetail=vec4(position,grain); pigment=complexion;')
  s.fragmentShader=`varying vec4 skinDetail;
    varying vec4 pigment;
    uniform sampler2D complexionMap;
    uniform float haveChart;\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 p=skinDetail.xyz;
   float closeUp=1.-smoothstep(1.6,4.2,vViewPosition.z);
   vec3 detail=texture2D(complexionMap,pigment.xy).rgb*vec3(1.10,.955,.878);
   diffuseColor.rgb=mix(diffuseColor.rgb,detail*pigment.w,pigment.z*haveChart*closeUp);
   // Short, combed fibres in bind space. Fade hair detail before it aliases.
   float lock=atan(p.x+.14*p.y,p.z+.033)+p.y*4.8+.039*sin(93.*p.y+42.*p.x)+.04*sin(76.*p.x+155.*p.y);
   float strand=sin(lock*179.+sin(90.*p.z+131.*p.x));
   float broad=sin(38.*lock-2.*sin(25.*p.x)+12.*p.z);
   float groom=clamp(skinDetail.w-1.,0.,1.);
   // Directional stubble and a softer transition on the clipped sides.
   float whiskers=smoothstep(.15,.55,skinDetail.w)*(1.-groom);
   float micro=1.-smoothstep(.72,2.4,fwidth(lock)*179.);
   vec3 cell=floor(p*1530.);
   float grain=fract(52.982*fract(dot(cell,vec3(.06711,.00584,.0237))))-.5;
   diffuseColor.rgb*=1.+closeUp*(grain*(.025+.34*min(skinDetail.w,1.)+.2*whiskers)+
     groom*(.1*broad+micro*.19*strand));`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(.66,.84,groom);
    if(pigment.z<.001 && skinDetail.w<.01 && p.z>.089 && p.y>.107 && p.y<.132)roughnessFactor=.23;`)
 }
 return material
}
const surfaces=faceMaterial()
const shapes=new Map()
let source,loading

export function decodeHead(bytes){
 const data=new DataView(bytes),n=data.getUint16(0,true),count=data.getUint16(2,true)
 if(n!==4522||count!==26940||bytes.byteLength!==4+n*12+count*2)throw Error('Invalid portrait data')
 const points=new Float32Array(n*3),skin=new Float32Array(n*6)
 const linear=Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r)
 for(let i=0;i<n;i++){
  const start=4+i*12
  for(let j=0;j<3;j++)points[i*3+j]=data.getInt16(start+j*2,true)*.0001
  for(let j=0;j<6;j++)skin[i*6+j]=linear[data.getUint8(start+6+j)]
 }
 const indices=new Uint16Array(count)
 for(let i=0;i<count;i++){
  const id=data.getUint16(4+n*12+i*2,true)
  if(id>=n)throw Error('Invalid portrait index')
  indices[i]=id
 }
 return {points,skin,indices}
}

// The first frames, a failed request and distant pedestrians use the
// existing light mesh. Entering a room never fetches a second copy.
export function loadFaces(){
 return loading??=fetch(new URL('./textures/portraits.bin?v=city20',import.meta.url))
  .then(r=>{if(!r.ok)throw Error('Portrait asset unavailable');return r.arrayBuffer()})
  .then(bytes=>{source=decodeHead(bytes);skinMap();return true})
  .catch(()=>false)
}

// Re-index the original face for normal following distance. Preserve
// the eye and mouth regions, shared shading normals and both morphs.
let reducedHead
function middleFace(points,indices){
 if(reducedHead)return reducedHead
 const cells=new Map(),lookup=new Uint16Array(points.length/3),result=[]
 for(let i=0;i<lookup.length;i++){
  const x=points[i*3],y=points[i*3+1],z=points[i*3+2]
  const fine=z>.073&&y>.027&&y<.146
  const factor=fine?139:60
  const key=(Math.round(x*factor)+40)*10000+(Math.round(y*factor)+40)*100+Math.round(z*factor)+40+(fine?1000000:0)
  if(!cells.has(key))cells.set(key,i)
  lookup[i]=cells.get(key)
 }
 for(let i=0;i<indices.length;i+=3){
  const a=lookup[indices[i]],b=lookup[indices[i+1]],c=lookup[indices[i+2]]
  if(a!==b&&b!==c&&c!==a)result.push(a,b,c)
 }
 return reducedHead=result
}

function faceGeometry(keyId,compact=false){
 if(compact){
  const key='street'+keyId
  if(!shapes.has(key)){
   const full=faceGeometry(keyId),small=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(full.attributes))small.setAttribute(name,attr)
   small.morphAttributes=full.morphAttributes
   small.morphTargetsRelative=true
   const reduced=middleFace(source.points,source.indices)
   // Keep the eye and lip surfaces. Share the surrounding face indices.
   const index=Array.from(reduced)
   index.push(...full.index.array.subarray(source.indices.length,full.userData.streetEnd))
   small.setIndex(index)
   shapes.set(key,small)
  }
  return shapes.get(key)
 }
 if(shapes.has(keyId))return shapes.get(keyId)
 const style=keyId%16,capped=keyId>=16
 const {points,skin,indices}=source
 const p=[],rgb=[],complexion=[],grain=[],blink=[],talk=[],gaze=[],index=Array.from(indices)
 const female=style>=8,older=style===10||style===7,variant=style%4
 const hair=new T.Color(older?0x847b71:female?0x49332b:[0x36271f,0x442d22,0x523924,0x2d2726][variant])
 const mature=!female&&(style===1||style===3||style===5||older)
 const beard=mature?.76:style===0?.59:.04
 const width=female?.99:1.04+variant*.014
 const skinTint=style===6?.63:style===9?.79:1
 for(let i=0,j=0;i<points.length;i+=3,j+=6){
  const x=points[i],y=points[i+1],z=points[i+2],u=Math.abs(x)
  const chin=1-ramp(y,.005,.112),neck=1-ramp(y,-.028,.002)
  const neckRadius=(female?.05:.063)-.006*ramp(-y,.025,.089)
  const taper=1-neck*(1-neckRadius/Math.max(neckRadius,Math.hypot(x,z+.021)))
  const side=clamp((.101-z)*9)
  const fore=ramp(z,.015,.083),sides=ramp(u,.04,.071)
  const part=variant%2===0?1:-1
  const sweep=Math.sin(61*x+42*z-.87)+.47*Math.sin(135*x-70*z)
  const hairline=(female?.174:.18+.004*variant)+.017*sides-.049*side-.041*ramp(-z,.035,.092)
   +.004*sweep+.003*x*part*12
  const crop=ramp(y,hairline-.011,hairline+.008)*(u>.079&&y<.143?0:1)
  const hairHeight=ramp(y,.145,.218)
  const volume=capped?0:hairHeight*(female?.012:variant===1?.004:.012+.009*fore)
  const jaw=female?-.085:.104+variant*.019
  const lip=clamp(1-u/.031)*ramp(z,.081,.099)*(1-ramp(y,.054,.056))
  const eye=ramp(z,.054,.081)*(1-ramp(Math.abs(u-.032),.011,.019))*(1-ramp(Math.abs(y-.1204),.004,.012))
  const eyelid=eye*(.1198-y)*.161
  const cheek=ramp(z,.026,.067)*ramp(u,.026,.061)
  const hollow=cheek*(1-ramp(Math.abs(y-.072),.004,.032))
  const ridge=ramp(z,.065,.09)*(1-ramp(Math.abs(y-.14),.003,.022))
  const collar=neck*ramp(-y,.005,.056)
  const tucked=capped?1-.12*ramp(y,.154,.203):1
  p.push(x*width*(1+jaw*chin-.036*hollow+(.063+.067*hairHeight)*crop)*taper*tucked-part*volume*.34,
   y+crop*(.004+volume*(1-.33*part*x*13+.14*sweep))+eyelid,
   ((z+.021)*taper-.021+neck*.012+crop*(z*.064+volume*fore*.5)+chin*.003+collar*.002+.0019*ridge-.0018*hollow)*tucked)
  blink.push(0,eye*(.1198-y-eyelid)*1.21,eye*.0003)
  talk.push(0,-lip*.009,lip*.001)
  const k=j+(mature?3:0)
  const socket=Math.hypot(u-.032,y-.12,z-.095)
  const eyebrow=.135+.005*Math.cos((u-.034)*111)-.12*(u-.031)
  const arch=(1-ramp(Math.abs(y-eyebrow),.001,.005))*ramp(u,.008,.017)*(1-ramp(u,.044,.059))*ramp(z,.052,.073)
  const stubble=beard*(1-ramp(y-.71*u,.013,.087))*ramp(y,-.012,.013)*ramp(z+u*.54,.031,.082)
  const noise=Math.sin(i*12.9898)*.5+.5
  const temple=ramp(u,.054,.072)*ramp(z,.008,.047)*(1-ramp(z,.06,.085))*ramp(y,.064,.125)
  const moustache=ramp(z,.091,.109)*ramp(y,.056,.064)*(1-ramp(y,.068,.075))*(1-ramp(u,.023,.032))
  const whiskers=Math.max(stubble,(moustache*.87+temple)*beard)
  const brightness=skinTint*(1-.95*arch)*(1-.76*whiskers)*(.74+.26*ramp(socket,.011,.03))*(1-.26*neck-.095*hollow)
  talk[talk.length-2]+=.0028*arch*(x>0?1:.6)
  const theta=Math.atan2(x,z+.020)
  const chartWeight=(1-ramp(Math.abs(theta),1.1,1.63))*ramp(y,-.029,.008)*(1-ramp(y,.19,.218))
  complexion.push(.5+theta/3.6,.5+(.036+y)/.52-(mature?.5:0),chartWeight*(1-crop)*.94,brightness)
  const faceColour=[skin[k]*1.18,skin[k+1]*.938,skin[k+2]*.82]
  const wool=crop*(.61+noise*.53)
  grain.push(Math.max(2*crop,whiskers,arch))
  gaze.push(0,0,0)
  rgb.push(faceColour[0]*brightness*(1-crop)+hair.r*wool,faceColour[1]*brightness*(1-crop)+hair.g*wool,faceColour[2]*brightness*(1-crop)+hair.b*wool)
 }
 // Share the face draw with the eyes, lips and irises. Two relative morphs
 // close the lids and move the lower lip without scaling the head bone.
 function ellipsoid(x,y,z,w,h,d,colour,lid=false){
  const sphere=new T.SphereGeometry(1,12,8),attr=sphere.attributes.position,first=p.length/3
  const c=new T.Color(colour)
  for(let i=0;i<attr.count;i++){
   const height=y+h*attr.getY(i)
   p.push(x+w*attr.getX(i),height,z+d*attr.getZ(i))
   rgb.push(c.r,c.g,c.b);grain.push(0);complexion.push(.5,.3,0,1)
   blink.push(0,lid?.1204-height:0,lid?-.008:0)
   talk.push(0,0,0)
   gaze.push(lid?.00165:0,0,0)
  }
  for(const id of sphere.index.array)index.push(first+id)
  sphere.dispose()
 }
 for(const s of [-1,1]){
  const x=s*.0322*width
  // A single curved cornea with concentric iris rings. The outer ring
  // darkens inside the socket. Contract all rings together on a blink.
  const rings=[[0,0x171719],[.00245,0x181618],[.00285,0x41312a],
   [.0045,variant===2?0x526557:0x684d38],[.00525,0x312c29],[.00566,0x3c3533],
   [.00594,0xafa294],[.008,0xb8a999],[.011,0x988577],[.0144,0x724744]]
  const steps=20
  for(const [j,[r,tint]] of rings.entries()){
   const c=new T.Color(tint),start=p.length/3
   for(let i=0;i<steps;i++){
    const a=2*Math.PI*i/steps,h=r*Math.sin(a),l=r*Math.cos(a)
    const z=.07875+Math.sqrt(.01495**2-r*r)
    const tone=(1-.43*ramp(h,-.0006,.0044))*(j===3?1+.22*Math.sin(26*a):1)
    p.push(x-s*.00055+l,.12025+h,z)
    rgb.push(c.r*tone,c.g*tone,c.b*tone)
    grain.push(0);complexion.push(.5,.3,0,1)
    const shift=.00165*(1-ramp(r,.006,.0144))
    gaze.push(shift,0,-shift*l/(z-.07875))
    blink.push(0,-h-.00045,-.008)
    talk.push(0,0,0)
    if(j){
     const n=start+(i+1)%steps,k=start+i
     index.push(k-steps,k,n,k-steps,n,n-steps)
    }
   }
  }
  ellipsoid(x-.0016,.1216,.09369,.00071,.00066,.00028,0xbcd4dc,true)
 }
 ellipsoid(0,.052,.087,.026,.014,.014,0x371b19)
 // Break up the silhouette with tapered locks rooted on the sculpt, never
 // a transparent shell. Each cut uses the same deterministic seed every
 // visit. The street index buffer stops here, before the close-up strands.
 const streetEnd=index.length
 if(!capped){
  let seed=1057+style*29
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),root=new T.Vector3()
  const across=new T.Vector3(),normal=new T.Vector3(),direction=new T.Vector3()
  for(let i=0;i<indices.length;i+=3){
   const ia=indices[i],ib=indices[i+1],ic=indices[i+2]
   if(grain[ia]+grain[ib]+grain[ic]<5.13)continue
   a.fromArray(p,ia*3);b.fromArray(p,ib*3).sub(a);c.fromArray(p,ic*3).sub(a)
   normal.crossVectors(b,c)
   const area=normal.length()*.5
   if(area<1e-10)continue
   normal.normalize()
   const count=Math.floor(area*12400+noise())
   for(let j=0;j<count;j++){
    const u=Math.sqrt(noise()),v=noise()
    root.copy(a).addScaledVector(b,u*(1-v)).addScaledVector(c,u*v)
    const x=root.x,y=root.y,z=root.z
    // Close cut on the temples and nape, the longer crown swept over.
    const top=ramp(y,.152,.213),long=variant===1?.4:1
    const front=ramp(z,-.02,.08)
    const curl=(noise()-.5)*.51
    direction.set((variant%2?.8:-.79)*top-x*3+curl,front*1.14-.57+curl,-.87+curl)
    direction.addScaledVector(normal,-normal.dot(direction)).normalize()
    across.crossVectors(direction,normal)
    const length=(.006+long*top*.019)*(.61+noise()*.6)
    const lift=(.0022+.0039*top*long)*(.57+.69*noise())
    const width=.00035+.00068*noise(),tone=.79+.61*noise()
    for(let row=0;row<=2;row++){
     const f=row/2,reach=length*f,height=lift*Math.sin(2.37*f)-reach*reach*4-.0009
     const start=p.length/3,shade=tone*(.67+f*.38)
     for(const side of [-1,1]){
      const w=side*width*(row?.997-.987*f*f:.16)+curl*reach*f
      p.push(x+direction.x*reach+normal.x*height+across.x*w,
       y+direction.y*reach+normal.y*height+across.y*w,
       z+direction.z*reach+normal.z*height+across.z*w)
      rgb.push(hair.r*shade,hair.g*shade,hair.b*shade)
      grain.push(2);complexion.push(.5,.3,0,1)
      gaze.push(0,0,0);blink.push(0,0,0);talk.push(0,0,0)
     }
     if(row)index.push(start-2,start-1,start,start,start-1,start+1)
    }
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.userData.streetEnd=streetEnd
 geometry.setIndex(index)
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geometry.setAttribute('complexion',new T.Float32BufferAttribute(complexion,4))
 geometry.setAttribute('grain',new T.Float32BufferAttribute(grain,1))
 geometry.morphAttributes.position=[blink,talk,gaze].map(a=>new T.Float32BufferAttribute(a,3))
 geometry.morphTargetsRelative=true
 geometry.computeVertexNormals()
 shapes.set(keyId,geometry)
 return geometry
}

export function fitPortrait(model,head,eyes,range,style,hero=false,tiny=[]){
 const body=model.children.find(m=>m.isSkinnedMesh),g=body.geometry
 // Group the existing indices once. Contiguous windows select gross
 // silhouette, full rig or full rig with a separately articulated face.
 const [from,end]=range,indices=g.index.array,original=indices.slice()
 let cursor=0
 const copy=(a,b)=>{indices.set(original.subarray(a,b),cursor);cursor+=b-a}
 copy(from,end)
 const headCount=cursor
 copy(0,from)
 let next=end
 for(const [a,b] of tiny){copy(next,a);next=b}
 copy(next,indices.length)
 const simpleCount=cursor
 for(const pair of tiny)copy(...pair)
 let face,wanted=true,active=false,distant=false,small=false
 function select(value,far=false,compact=false){
  wanted=value
  const use=!!(value&&source)
  if(active===use&&distant===far&&small===compact)return
  small=compact
  distant=far
  active=use
  const first=active?headCount:0
  g.setDrawRange(first,(far?simpleCount:indices.length)-first)
  if(!use){
   if(face)face.visible=false
   return
  }
  if(!face){
   face=new T.Mesh(faceGeometry(style,small),model.userData.softFace||surfaces)
   face.name='Portrait'
   face.position.set(0,hero?.001:-.01,hero?.009:.013)
   face.scale.setScalar(hero?1.06:1.046)
   face.castShadow=face.receiveShadow=true
   face.layers.mask=body.layers.mask
   head.add(face)
  }
  face.geometry=faceGeometry(style,small)
  face.visible=true
 }
 model.userData.detail=select
 if(hero)model.userData.chooseFace=life=>{
  // A new life can have a different face. Keep the same face when
  // recolouring an outfit, changing rooms or switching detail levels.
  const cut=life.age>=41?5:[0,1,2,3,4][life.outfit%5]??0
  const next=life.outfit%3===0?cut+16:cut
  if(style===next)return
  style=next
  if(active)face.geometry=faceGeometry(style,small)
 }
 const tick=model.userData.tick
 model.userData.tick=function(time,speed,air,chat,...other){
  tick(time,speed,air,chat,...other)
  if(wanted&&!active&&source)select(true,distant,small)
  if(!active)return
  const look=time+style*7.37
  // Brief gaze shifts with a still interval, shared by both pupils.
  face.morphTargetInfluences[2]=Math.tanh(5*Math.sin(1.34*look))*
    (.53+.38*Math.cos(.83*look))*eyes.scale.y*(chat?.27:1)
  face.morphTargetInfluences[0]=1-eyes.scale.y
  face.morphTargetInfluences[1]=chat&&!hero?.45+.32*Math.sin(time*17)+.18*Math.sin(time*29):0
 }
}
