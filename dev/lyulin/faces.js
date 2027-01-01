// Near-field faces for Lyulin City. Geometry and albedo come from a head-only
// bake (tools/portraits.cjs). No body maps or modelling tools ship to players.
import * as T from '../wreckshift/vendor/three.module.min.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function faceMaterial(){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.74})
 // Rest-space grain follows a turning head. Hair, eyebrow and stubble
 // masks are per vertex, keeping the face in a single draw.
 material.onBeforeCompile=s=>{
  s.vertexShader='attribute float grain; varying vec4 skinDetail;\n'+s.vertexShader.replace(
   '#include <begin_vertex>', '#include <begin_vertex>\n skinDetail=vec4(position,grain);')
  s.fragmentShader='varying vec4 skinDetail;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 grid=floor(skinDetail.xyz*1380.);
   float grain=fract(52.982*fract(dot(grid,vec3(.06711,.00584,.0237))));
   float near=1.-smoothstep(1.7,5.5,vViewPosition.z);
   diffuseColor.rgb*=1.+near*(grain-.5)*(.10+skinDetail.w*.94);`)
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
  .then(bytes=>{source=decodeHead(bytes);return true})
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

function faceGeometry(style,compact=false){
 if(compact){
  const key='street'+style
  if(!shapes.has(key)){
   const full=faceGeometry(style),small=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(full.attributes))small.setAttribute(name,attr)
   small.morphAttributes=full.morphAttributes
   small.morphTargetsRelative=true
   const reduced=middleFace(source.points,source.indices)
   // Keep the eye and lip surfaces. Share the surrounding face indices.
   const index=Array.from(reduced)
   index.push(...full.index.array.subarray(source.indices.length))
   small.setIndex(index)
   shapes.set(key,small)
  }
  return shapes.get(key)
 }
 if(shapes.has(style))return shapes.get(style)
 const {points,skin,indices}=source
 const p=[],rgb=[],grain=[],blink=[],talk=[],index=Array.from(indices)
 const female=style>=8,older=style===10||style===7,variant=style%4
 const hair=new T.Color(older?0x847b71:[0x241e1b,0x38221a,0x4e3021,0x1d1b1b][variant])
 const mature=!female&&(style===1||style===3||style===5||older)
 const beard=mature?.92:style===0?.51:0
 const width=female?.99:1.04+variant*.014
 const skinTint=style===6?.63:style===9?.79:1
 for(let i=0,j=0;i<points.length;i+=3,j+=6){
  const x=points[i],y=points[i+1],z=points[i+2],u=Math.abs(x)
  const chin=1-ramp(y,.005,.112),neck=1-ramp(y,-.067,-.009)
  const taper=1-neck*(1-.061/Math.max(.061,Math.hypot(x,z+.021)))
  const side=clamp((.101-z)*9)
  const hairline=(female?.17:.177+variant*.004)-side*.074-.016*Math.max(0,-z*15)-.014*Math.cos(x*89)*Math.max(0,side-.46)
  const crop=ramp(y,hairline-.006,hairline+.008)*(u>.079&&y<.143?0:1)
  const jaw=female?-.085:.024+variant*.024
  const lip=clamp(1-u/.031)*ramp(z,.081,.099)*(1-ramp(y,.054,.056))
  const eye=ramp(z,.054,.081)*(1-ramp(Math.abs(u-.032),.011,.019))*(1-ramp(Math.abs(y-.1204),.004,.012))
  p.push(x*width*(1+jaw*chin+.065*crop)*taper,
   y+.006*crop+(.0015*variant)*crop,
   (z+.021)*taper-.021+neck*.012+crop*z*.06+chin*.002)
  blink.push(0,eye*(.1204-y)*1.24,eye*.001)
  talk.push(0,-lip*.009,lip*.001)
  const k=j+(mature?3:0)
  const socket=Math.hypot(u-.032,y-.12,z-.095)
  const eyebrow=.135+.005*Math.cos((u-.034)*111)-.12*(u-.031)
  const arch=(1-ramp(Math.abs(y-eyebrow),.001,.005))*ramp(u,.008,.017)*(1-ramp(u,.044,.059))*ramp(z,.052,.073)
  const stubble=beard*(1-ramp(y-.71*u,.013,.087))*ramp(y,-.012,.013)*ramp(z+u*.54,.031,.082)
  const noise=Math.sin(i*12.9898)*.5+.5
  const brightness=skinTint*(1-.88*arch)*(1-.68*stubble)*(.71+.29*ramp(socket,.011,.03))*(1-.21*neck)
  const faceColour=[skin[k]*1.18,skin[k+1]*.938,skin[k+2]*.82]
  const wool=crop*(.7+noise*.7)
  grain.push(Math.max(crop,stubble,arch))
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
   rgb.push(c.r,c.g,c.b);grain.push(0)
   blink.push(0,lid?.1204-height:0,lid?-.008:0)
   talk.push(0,0,0)
  }
  for(const id of sphere.index.array)index.push(first+id)
  sphere.dispose()
 }
 for(const s of [-1,1]){
  const x=s*.0322*width
  ellipsoid(x,.1204,.0788,.015,.0145,.0147,0xbda993,true)
  ellipsoid(x-s*.0006,.1197,.0931,.0058,.0058,.0012,variant===2?0x535447:0x503b2d,true)
  ellipsoid(x-s*.0006,.1197,.094,.0029,.003,.0007,0x130f0d,true)
  ellipsoid(x+.001,.1216,.0948,.00085,.00085,.00048,0xbad0dd,true)
 }
 ellipsoid(0,.052,.087,.026,.014,.014,0x371b19)
 const geometry=new T.BufferGeometry()
 geometry.setIndex(index)
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geometry.setAttribute('grain',new T.Float32BufferAttribute(grain,1))
 geometry.morphAttributes.position=[blink,talk].map(a=>new T.Float32BufferAttribute(a,3))
 geometry.morphTargetsRelative=true
 geometry.computeVertexNormals()
 shapes.set(style,geometry)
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
   face.position.set(0,hero?.011:-.008,hero?.004:.01)
   face.scale.setScalar(hero?1.06:1.046)
   face.castShadow=face.receiveShadow=true
   face.layers.mask=body.layers.mask
   head.add(face)
  }
  face.geometry=faceGeometry(style,small)
  face.visible=true
 }
 model.userData.detail=select
 const tick=model.userData.tick
 model.userData.tick=function(time,speed,air,chat,...other){
  tick(time,speed,air,chat,...other)
  if(wanted&&!active&&source)select(true,distant,small)
  if(!active)return
  face.morphTargetInfluences[0]=1-eyes.scale.y
  face.morphTargetInfluences[1]=chat&&!hero?.45+.32*Math.sin(time*17)+.18*Math.sin(time*29):0
 }
}
