import * as T from '../wreckshift/vendor/three.module.min.js'
import {rand,clamp} from './world.js'

// One striped post mesh. Use the same profile when a sheared top is in
// flight. A short bolted foot remains at the surveyed location.
function postGeometry(variant){
 const pos=[],rgb=[],tint=new T.Color(),width=variant===2?.073:variant?.054:.044
 const body=variant===1?0x39464d:0x929996
 const stack=[[0,.08,1.57,0x44484a],[.08,.57,1,body],[.57,.65,1.025,variant?body:0xfff9df],
  [.65,.76,1,body],[.76,.835,1.03,variant===1?0xba3d26:0xfff2c7],[.835,.935,1.02,0xfffcf2],
  [.935,.98,1,body],[.98,1,1.07,0x373f44]]
 const n=8
 for(const [a,b,r,c] of stack){
  tint.setHex(c)
  for(let i=0;i<n;i++){
   const angle=i*Math.PI*2/n,next=angle+Math.PI*2/n
   const x=width*r*Math.sin(angle),z=width*r*Math.cos(angle),u=width*r*Math.sin(next),v=width*r*Math.cos(next)
   pos.push(x,a,z,u,a,v,u,b,v,x,a,z,u,b,v,x,b,z)
   for(let j=0;j<6;j++)rgb.push(tint.r,tint.g,tint.b)
   if(b===1||a===0){
    const y=b===1?1:0
    pos.push(0,y,0,x,y,z,u,y,v)
    for(let j=0;j<3;j++)rgb.push(tint.r,tint.g,tint.b)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.computeVertexNormals()
 return geo
}

// Small, bounded batches. The per-piece launch, spin and bounce are sampled
// at simulation time so skipping a frame or pausing never loses a collision.
export function fragments(event,low){
 const {id,kind,segment:s,nx,nz,x,z,strength,glass}=event,random=rand(id*1511+32)
 const bits=[],post=kind==='post',wall=kind==='wall',building=kind==='facade',stone=wall||building
 const power=clamp(strength/17,.24,1.42),dir=building?1:-1
 const dx=s.c-s.a,dz=s.d-s.b,span=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)
 function add(px,h,pz,w,b,d,color,kick,angle,solid=true,rod=false){
  const sideways=(random()-.5)*kick*1.52
  const forward=(.32+random()*.88)*kick*dir
  const vx=nx*forward+nz*sideways,vz=nz*forward-nx*sideways
  const vy=(.28+random()*.73)*kick*.88
  const floor=.025+b*.52,drop=Math.max(0,h-floor)
  const contact=(vy+Math.sqrt(vy*vy+19.62*drop))/9.81
  const bounce=(9.81*contact-vy)*(stone?.23:.32)
  bits.push({px,pz,h:floor+drop,w,b,d,color,vx,vy,vz,floor,contact,bounce,angle,
   rotation:(random()-.5)*5,roll:(random()-.5)*6,solid,rod})
 }
 if(post){
  add(x,.42,z,.092,.102,.755,0x91a0a7,1.95+power*2.35,Math.atan2(-nx,-nz),true,true)
 }else if(kind==='bench'){
  const slat=Math.max(.65,span*.48)
  for(const k of [-1,1]){
   for(let j=0;j<5;j++){
    const r=.5+k*.25,side=j<3?.17*(j-1):.23
    add(s.a+dx*r+Math.cos(yaw)*side,j<3?.48:.73+.15*(j-3),s.b+dz*r-Math.sin(yaw)*side,
     .129,.064,slat,j<3?0xb47744:0x9c5e33,1.3+power*3.1,yaw+k*random()*.5)
   }
   add(s.a+dx*(.5+k*.42),.34,s.b+dz*(.5+k*.42),.4,.11,.58,0x354549,.8+power*2.2,yaw)
  }
 }else if(kind==='lamp'){
  // Keep the head attached to the falling pole. Both rotate about the foot.
  const height=s.height||7.8
  for(const head of [false,true])bits.push({pole:true,head,solid:true,height,px:s.a,pz:s.b,
   angle:Math.atan2(-nx,-nz),color:head?0x454e56:0x737b82,contact:.78+.38/(power+.35)})
 }else if(kind==='bin'){
  const cx=(s.a+s.c)/2,cz=(s.b+s.d)/2
  add(cx,.67,cz,1.08,.81,1.18,s.tint||0x81988e,1.7+power*1.6,yaw)
  add(cx,1.19,cz,.93,.068,1.25,0x434d50,1.7+power*2.7,yaw)
  for(let i=0;i<(low?6:15);i++){
   const size=.06+random()*.13
   add(cx,1.16,cz,size,.034+random()*.098,size*1.4,[0x302a23,0xe3cca8,0x487e61,0xe6e1d8][i%4],1.9+random()*3.2,yaw+i)
  }
 }else if(!stone){
  const guard=kind==='guard_rail',tall=kind==='fence',height=guard?.78:tall?1.52:1.04
  const metal=guard?0xb7c0c5:tall?0x375955:0x3f6474
  for(let i=0;i<2;i++){
   const k=.25+i*.5,px=s.a+dx*k,pz=s.b+dz*k
   add(px,height,pz,.106,.08,span*.52,metal,power*4,yaw+(i-.5)*.8)
   add(px,guard?.47:.22,pz,.071,.068,span*.49,metal,power*2.3,yaw)
   add(s.a+dx*i,height*.5,s.b+dz*i,.1,.11,height,metal,power*3,yaw+(i-.5)*2)
  }
  if(tall)for(let j=1;j<=6;j++)add(s.a+dx*j/7,.83,s.b+dz*j/7,.045,.049,1.33,metal,power*3,yaw+j*.73)
  if(guard)add(x,.64,z,.19,.25,span*.71,metal,power*3.4,yaw+.42)
 }else{
  const columns=low?5:7,rows=wall?5:3
  const speed=power*(building?3.4:4.7)
  const colors=glass?[0x9dbdc3,0x4c7f87,0x6da2b7,0xbfe2ed]:wall?[0x978e80,0xbab09d,0xcac1ae,0x857d72]:[0xad8065,0x80695d,0x948e83,0xc4bdb4,0xa9a096]
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
   const k=(i+.48)/columns,side=(k-.5)*Math.min(2.4,.51+power*1.93)
   const px=wall?s.a+dx*k:x+nz*side+nx*.17,pz=wall?s.b+dz*k:z-nx*side+nz*.17
   const size=wall?.17+random()*.14:.09+random()*.13
   add(px,.18+j*.31,pz,size,glass?.018:size*(.57+random()*.32),size*1.42,colors[(random()*colors.length)|0],
    speed*(.27+random()*.9),yaw+random()*5,random()>.32)
  }
 }
 const count=low?(stone?12:5):(stone?27:12)
 for(let i=0;i<count;i++){
  const size=.026+random()*.067
  add(x,.34+random()*.74,z,size,size*.56,size*1.39,glass?0xdbf8fc:stone?i%2?0x978779:0xd9cdbd:0x667277,
   (1.3+random()*6.2)*power,random()*6,false)
 }
 return bits
}

export function pose(bit,t,body){
 const {contact,bounce,floor}=bit
 if(bit.pole){
  const phase=t/contact,settle=Math.min(1,Math.max(0,(phase-1)*3))
  const tilt=Math.PI*.5*(phase<1?phase**1.72:1-.065*Math.sin(Math.PI*settle))
  const d=bit.head?bit.height:bit.height/2,travel=d*Math.sin(tilt)
  body.position.set(bit.px+Math.sin(bit.angle)*travel,.15+d*Math.cos(tilt),bit.pz+Math.cos(bit.angle)*travel)
  body.rotation.set(tilt,bit.angle,0,'YXZ')
  if(bit.head)body.scale.set(bit.height<5?.48:1.04,.23,.31)
  else body.scale.set(.16,bit.height,.16)
  body.updateMatrix()
  return
 }
 const fly=Math.min(contact,t),after=Math.max(0,t-contact)
 const bounceTime=Math.min(after,bounce*2/9.81)
 const travel=fly-.15*fly*fly+.155*(1-Math.exp(-4.2*after))
 const lift=bit.vy*fly-4.905*fly*fly+bounce*bounceTime-4.905*bounceTime*bounceTime
 const settle=clamp(1-after*3.6,0,1)
 const f=bit.solid?1:clamp((2.3-t)*2.1,0,1)
 body.position.set(bit.px+bit.vx*travel,Math.max(floor,bit.h+lift),bit.pz+bit.vz*travel)
 const pitch=bit.rod?Math.PI/2*clamp(t/contact,0,1)+.26*settle*Math.sin(t*9):bit.rotation*t*settle
 body.rotation.set(pitch,bit.angle+bit.rotation*travel*.42,bit.rod?0:bit.roll*t*settle,'YXZ')
 if(bit.rod){
  body.scale.set(1,bit.d,1)
  body.translateY(-bit.d/2)
 }else body.scale.set(bit.w*f,bit.b*f,bit.d*f)
 body.updateMatrix()
}

// Building shells, glass and ground-floor trim share one world-space cut.
// Only the closest eight chips are open at once. The folded inner surface
// below sits behind the original wall, giving a real edge in oblique views.
const slots=8
function cavities(scene,damage){
 const centres=Array.from({length:slots},()=>new T.Vector4())
 const axes=Array.from({length:slots},()=>new T.Vector3())
 const count={value:0},holes={value:centres},planes={value:axes}
 const shell=new T.Mesh(new T.BufferGeometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 shell.name='Broken plaster and masonry';shell.visible=false;scene.add(shell)
 function cut(material){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-fractures'
  material.onBeforeCompile=function(shader,renderer){
   compile.call(this,shader,renderer)
   shader.uniforms.uDamage=holes;shader.uniforms.uDamageCount=count;shader.uniforms.uAxis=planes
   shader.vertexShader='varying vec3 damagePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n damagePoint=(modelMatrix*vec4(position,1.)).xyz;')
   shader.fragmentShader=`varying vec3 damagePoint;
    uniform vec4 uDamage[${slots}];
    uniform vec3 uAxis[${slots}];
    uniform int uDamageCount;
   `+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(uDamageCount>0 && damagePoint.y>.105 && damagePoint.y<3.0){
     for(int i=0;i<${slots};i++){
      if(i>=uDamageCount)break;
      vec3 dp=damagePoint-uDamage[i].xyz;
      if(dot(dp,dp)>6.)continue;
      vec3 axis=uAxis[i];
      float deep=dot(dp.xz,vec2(-axis.y,axis.x));
      if(deep<-.12||deep>.58)continue;
      vec2 uv=vec2(dot(dp.xz,axis.xy),dp.y*1.24)/uDamage[i].w;
      float d2=dot(uv,uv);
      if(d2<.31)discard;
      if(d2<1.38){
       float a=atan(uv.y,uv.x);
       float r=.84+.115*cos(a*3.+axis.z)+.094*sin(a*7.+axis.z)+.061*cos(a*13.)+.042*sin(a*21.);
       if(d2<r*r)discard;
      }
     }
    }`)
  }
 }
 let px=Infinity,pz=Infinity,seq=-1,generation=-1,shown=[]
 function update(x,z){
  if(generation===damage.generation&&seq===damage.sequence&&(x-px)**2+(z-pz)**2<16)return
  px=x;pz=z;seq=damage.sequence;generation=damage.generation
  const distance=m=>(m.x-x)**2+(m.z-z)**2
  const near=damage.scars.filter(m=>distance(m)<88**2).sort((a,b)=>distance(a)-distance(b)).slice(0,slots)
  // Changing the viewing distance need not rebuild the same masonry.
  if(near.length===shown.length&&near.every(m=>shown.includes(m)))return
  shown=near
  count.value=near.length;shell.visible=!!near.length
  if(!near.length)return
  const points=[],colors=[],tint=new T.Color()
  function tri(p,q,r,color,light=1){
   points.push(...p,...q,...r)
   tint.setHex(color).multiplyScalar(light)
   for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b)
  }
  for(const [index,m] of near.entries()){
   const {x,y,z,nx,nz,r,glass}=m,random=rand(m.seed+11),phase=m.seed%29
   centres[index].set(x,y,z,r)
   axes[index].set(nz,-nx,phase)
   const pt=(u,v,d)=>[x+u*nz*r+nx*d,Math.max(.038,y+v*r/1.24),z-u*nx*r+nz*d]
   const depth=glass?.68:.27+.22*r
   const circle=(a,h,d)=>pt(Math.cos(a)*h,Math.sin(a)*h,d)
   const edge=a=>.84+.115*Math.cos(a*3+phase)+.094*Math.sin(a*7+phase)+.061*Math.cos(a*13)+.042*Math.sin(a*21)
   // Exposed brick, recessed mortar, chipped edge and radiating fissures.
   if(glass){
    // A recessed frame and shelf visible through the broken storefront.
    const strip=(u,v,w,h,d,color)=>{
     const a=pt(u,v,d),b=pt(u+w,v,d),c=pt(u+w,v+h,d),e=pt(u,v+h,d)
     tri(a,b,c,color);tri(a,c,e,color)
    }
    strip(-.74,-.45,1.48,.065,-.46,0x535960)
    strip(-.42,-.8,.044,1.62,-.43,0x384854)
    strip(.37,-.81,.035,1.62,-.47,0x42545b)
    strip(-.57,.48,.75,.027,-.53,0x9d9f8c)
   }
   const rows=glass?0:8
   for(let j=0;j<rows;j++){
    const v=j*.25-1
    for(let i=-1;i<6;i++){
     const l=(i+.5*(j%2))*.41-1,h=l+.395
     if(Math.hypot(l+.2,v+.12)>1.16)continue
     const d=-depth+random()*.062
     const a=pt(l,v,d),b=pt(h,v,d),c=pt(h,v+.225,d),e=pt(l,v+.225,d)
     const color=[0x724b38,0x855844,0x473b34,0x986955][Math.floor(random()*4)]
     tri(a,b,c,color);tri(a,c,e,color)
    }
   }
   const n=76,border=[],core=pt(0,0,-depth-.02)
   for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n,h=edge(a)
    border.push([circle(a,h+.145,-.046),circle(a,h*(glass?.95:.82)+random()*.06,-.123-random()*.097),
     circle(a,h*(glass?.93:.76)+random()*.063,-depth+.083)])
   }
   for(let j=0;j<n;j++){
    const [a,b,c]=border[j],[d,e,f]=border[(j+1)%n]
    tri(a,d,b,glass?0x8db5be:0xc4b6a4,.7+random()*.35);tri(b,d,e,glass?0x649399:0xa39482)
    tri(b,e,c,glass?0x343e45:0x776a5d);tri(c,e,f,glass?0x35454d:0x665c52)
    tri(c,f,core,glass?0x162732:0x342f2b)
    let angle=j*2*Math.PI/n,l=edge(angle)
    const front=glass?.286:.075
    if(glass&&j%3===0)tri(circle(angle,l+.03,front),circle(angle+.072,l+.1,front),
      circle(angle+.12,l-.31*random(),front-.16),j%2?0xa9d2d3:0x528698)
    if(j%(glass?5:7))continue
    let w=glass?.012:.018
    const line=glass?0xc1dbdb:0x3d3630
    for(let k=0;k<4;k++){
     const p=circle(angle,l,front),q=circle(angle+w,l,front)
     l+=.07+.13*random();w*=.7;angle+=random()*.174-.087
     const u=circle(angle,l,front),v=circle(angle+w,l,front)
     tri(p,u,v,line);tri(p,v,q,line)
    }
   }
  }
  shell.geometry.dispose()
  const geo=shell.geometry=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
 }
 return {update,cut}
}

function dustMaterial(){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`varying vec2 vUv;
    varying float opacity;
    void main(){
     vUv=uv;
     vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
     p.xy+=position.xy*instanceMatrix[0].x;
     opacity=instanceMatrix[2].z;
     gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`varying vec2 vUv;
    varying float opacity;
    void main(){
     vec2 q=vUv-.5;
     float a=1.-smoothstep(.0,.5,length(q));
     float grit=fract(52.98*fract(dot(floor(vUv*45.),vec2(.067,.029))));
     gl_FragColor=vec4(.47,.415,.35,a*opacity*(.72+grit*.28));
     #include <colorspace_fragment>
    }`})
}

export function wreckage(scene,damage,low,reduced){
 const body=new T.Object3D(),tint=new T.Color(),shell=cavities(scene,damage)
 function pool(geometry,material,n,name){
  const mesh=new T.InstancedMesh(geometry,material,n)
  mesh.count=0;mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
  return mesh
 }
 const steel=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const posts=[0,1,2].map(i=>pool(postGeometry(i),steel,low?300:550,'Street posts'))
 const material=new T.MeshLambertMaterial()
 const chips=pool(new T.BoxGeometry(),material,low?165:290,'Broken sections')
 const chunks=pool(new T.DodecahedronGeometry(.63),material,low?164:298,'Masonry fragments')
 chips.castShadow=chunks.castShadow=true
 const dust=pool(new T.PlaneGeometry(),dustMaterial(),low?32:60,'Impact dust')
 function put(mesh,color){
  if(mesh.count>=mesh.instanceMatrix.count)return
  mesh.setMatrixAt(mesh.count,body.matrix)
  if(color!=null)mesh.setColorAt(mesh.count,tint.setHex(color))
  mesh.count++
 }
 function flush(mesh){
  mesh.visible=mesh.count>0
  if(!mesh.visible)return
  mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
 let px=Infinity,pz=Infinity,revision=-1,generation=-1
 const counts=[],pieces=new Map()
 let active=false,lastEvent
 function update(p,time){
  shell.update(p.x,p.z)
  const refresh=revision!==damage.revision||(p.x-px)**2+(p.z-pz)**2>36
  if(generation!==damage.generation){pieces.clear();generation=damage.generation}
  if(!active&&!refresh&&damage.events.at(-1)?.id===lastEvent)return
  if(refresh){
   px=p.x;pz=p.z;revision=damage.revision
   for(const mesh of posts)mesh.count=0
   for(const s of damage.posts){
    if((s.a-px)**2+(s.b-pz)**2>(low?76:106)**2)continue
    const type=s.variant||0
    body.position.set(s.a,.012,s.b)
    body.rotation.set(0,s.yaw||0,s.broken?0:s.lean||0,'YXZ')
    body.scale.set(1,s.broken?.112:[.82,.74,.91][type],1)
    body.updateMatrix();put(posts[type])
   }
   posts.forEach((m,i)=>counts[i]=m.count)
  }else posts.forEach((m,i)=>m.count=counts[i])
  chips.count=chunks.count=dust.count=0
  active=false
  const events=damage.events
  if(events.at(-1)?.id!==lastEvent){
   for(const key of pieces.keys())if(key<events[0]?.id)pieces.delete(key)
   lastEvent=events.at(-1)?.id
  }
  for(let j=events.length-1;j>=0;j--){
   const e=events[j],age=reduced?4:time-e.time
   if((p.x-e.x)**2+(p.z-e.z)**2>67**2)continue
   if(!pieces.has(e.id))pieces.set(e.id,fragments(e,low))
   if(age<3)active=true
   const stone=e.kind==='wall'||e.kind==='facade'&&!e.glass
   for(const part of pieces.get(e.id)){
    if(!part.solid&&age>=2.3)continue
    pose(part,Math.min(age,3),body)
    if(part.rod)put(posts[e.segment.variant||0])
    else put(stone&&part.rotation>-.82?chunks:chips,part.color)
   }
   if(age<1.38&&stone){
    const f=age/1.38,k=clamp(e.strength/16,.45,1.38)
    for(let i=0;i<(low?7:13);i++){
     const a=i*2.4+e.id,d=(.25+f*1.86)*k
     const scale=(.68+f*2.31)*k
     body.matrix.makeScale(scale,scale,Math.min(1,age*18)*(1-f)**2*.81)
     body.matrix.setPosition(e.x+d*(Math.sin(a)+e.nx*.58),.24+i%4*.32+f,e.z+d*(Math.cos(a)+e.nz*.58))
     put(dust)
    }
   }
  }
  for(const mesh of posts)flush(mesh)
  flush(chips);flush(chunks);flush(dust)
 }
 return {update,cut:shell.cut}
}
