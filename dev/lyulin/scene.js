import * as T from '../wreckshift/vendor/three.module.min.js'
import {createBuildings} from './buildings.js'
import {createVehicle} from './vehicles.js'
import {createPerson,createDog} from './people.js'
import {createCrowd} from './crowd.js'
import {streets} from './streets.js'
import {clamp,walk,dist,turn,start,home,rand} from './world.js'

function panorama(scene){
 const dome=new T.Group();scene.add(dome)
 const sky=new T.Mesh(new T.SphereGeometry(730,40,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`varying vec3 dir;
  void main(){
   vec3 d=normalize(dir);
   vec3 color=mix(vec3(.99,.88,.68),vec3(.098,.456,.88),smoothstep(-.05,.48,d.y));
   color=mix(color,vec3(.025,.16,.53),smoothstep(.47,1.,d.y));
   float sun=max(0.,dot(d,normalize(vec3(-.72,.72,-.44))));
   color+=vec3(1.,.72,.33)*(.38*pow(sun,15.)+.55*pow(sun,220.)+2.*pow(sun,2400.));
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-10;dome.add(sky)
 const random=rand(444)
 for(let layer=0;layer<3;layer++){
  const pts=[],colors=[],r=600-layer*54
  const base=new T.Color([0x95b5ce,0x829fb8,0x92adb4][layer])
  for(let i=0;i<384;i++){
   const h=j=>{
    const a=2*Math.PI*j/384
    const peak=Math.pow(Math.max(0,Math.cos(a-.24)),10)
    return [Math.sin(a)*r,24+(2-layer)*13+peak*(92-layer*32)+Math.sin(a*7+layer)*12+Math.sin(a*18+layer)*6+Math.sin(a*51)*3,Math.cos(a)*r]
   }
   const a=h(i),b=h(i+1),c=[a[0],-35,a[2]],d=[b[0],-35,b[2]]
   pts.push(...a,...b,...c,...c,...d,...b)
   const top=base.clone().multiplyScalar(.92+random()*.15),bottom=new T.Color(0xe4ddca)
   if(a[1]>126)top.lerp(new T.Color(0xfffaf1),.6)
   for(const v of [top,top,bottom,bottom,bottom,top])colors.push(v.r,v.g,v.b)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const mountain=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}))
  mountain.renderOrder=-7;dome.add(mountain)
 }
 const cloud=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xfff9eb,fog:false}),150)
 for(let i=0;i<25;i++){
  const a=i/25*Math.PI*2,h=100+random()*190
  for(let j=0;j<6;j++){
   const scale=7+random()*24
   const mat=new T.Matrix4().makeScale(scale*1.6,scale*.62,scale*1.6)
   mat.setPosition(480*Math.sin(a+j*.046),h+scale*.42,480*Math.cos(a+j*.046))
   cloud.setMatrixAt(i*6+j,mat)
  }
 }
 dome.add(cloud)
 return (cam,time)=>{dome.position.copy(cam.position);cloud.rotation.y=time*.0015}
}
function shadeTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,2,32,32,32)
 g.addColorStop(0,'rgba(24,16,30,.59)');g.addColorStop(.52,'rgba(24,16,30,.34)');g.addColorStop(1,'rgba(24,16,30,0)')
 c.fillStyle=g;c.fillRect(0,0,64,64)
 return new T.CanvasTexture(canvas)
}
function goalPost(scene){
 const g=new T.Group();scene.add(g)
 const bright=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide})
 const ring=new T.Mesh(new T.RingGeometry(6.5,6.8,64),bright(0xffd24b))
 ring.rotation.x=-Math.PI/2;ring.position.y=.12;g.add(ring)
 const rim=new T.Mesh(new T.CylinderGeometry(6.8,6.8,.42,64,1,true),new T.MeshBasicMaterial({color:0xffa52f,side:T.DoubleSide,transparent:true,opacity:.32,depthWrite:false}))
 rim.position.y=.27;g.add(rim)
 const box=new T.Group();g.add(box)
 const parcel=new T.Mesh(new T.BoxGeometry(1.7,1.5,1.65),new T.MeshLambertMaterial({color:0xff9621}))
 const tape=new T.Mesh(new T.BoxGeometry(.4,1.53,1.7),bright(0xffe6a3));box.add(parcel,tape)
 const tip=new T.Mesh(new T.ConeGeometry(.54,.65,4),bright(0xffcb37));tip.rotation.z=Math.PI;tip.position.y=-1.38;box.add(tip)
 return (p,time,waypoint)=>{
  g.visible=!!p
  if(!p)return
  parcel.visible=tape.visible=!waypoint
  tip.material.color.setHex(waypoint?0x5be6fc:0xffcb37)
  g.position.set(p.x,0,p.z)
  box.position.y=4.75+Math.sin(time*2.7)*.32;box.rotation.y=time
  rim.scale.y=1+.38*Math.cos(time*3)
 }
}
export function graphics(canvas,game,low){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.14,850)
 scene.fog=new T.FogExp2(0xf4e8d5,.0044)
 const sky=panorama(scene)
 const sun=new T.DirectionalLight(0xffecd0,2.38)
 sun.shadow.mapSize.setScalar(low?1024:2048)
 Object.assign(sun.shadow.camera,{left:-52,right:52,bottom:-52,top:52,near:1,far:240})
 sun.shadow.bias=-.0002;sun.shadow.normalBias=.032;sun.castShadow=true
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 scene.add(sun,sun.target,new T.HemisphereLight(0xe2f3ff,0xffdbbb,1.84))
 const city=game.city
 const buildings=createBuildings(scene,city.data.blocks)
 const ground=streets(scene,city,low)
 const crowd=createCrowd(scene,city,low)
 const post=goalPost(scene)
 const shadow=new T.MeshBasicMaterial({map:shadeTexture(),transparent:true,depthWrite:false})
 function add(obj,mesh,w,l){
  const blob=new T.Mesh(new T.PlaneGeometry(w,l),shadow)
  blob.rotation.x=-Math.PI/2
  scene.add(mesh,blob)
  return function(visible,y=0){
   mesh.visible=blob.visible=visible
   if(visible){
    mesh.position.set(obj.x,y,obj.z);mesh.rotation.order='YXZ';mesh.rotation.y=obj.yaw
    blob.position.set(obj.x,.035,obj.z);blob.rotation.z=obj.yaw
   }
  }
 }
 const hero=createPerson(),showHero=add(game.person,hero,1.8,1.45)
 const dogs=game.dogs.map((d,i)=>{
  const mesh=createDog(i+1),set=add(d,mesh,1.28,1.8)
  return (time,p)=>{
   const visible=dist(p,d)<95
   set(visible)
   if(visible)mesh.userData.tick(time,0,false,(game.petTime>0&&game.petting===d)||dist(p,d)<3)
  }
 })
 const fleet=[...game.cars,game.tram,...game.traffic].map((v,i)=>{
  let model,position,current
  const traffic=game.traffic.includes(v)
  return (dt,p,brake,menu)=>{
   const d=dist(p,v),visible=d<(low?128:198)
   if(!visible){if(position)position(false);return}
   const occupied=traffic||game.ride===v
   if(!model){
    model=createVehicle(v.type,v.color,i+1,traffic||v.type==='car'&&i>8)
    position=add(v,model,v===game.tram?4.3:3.45,v===game.tram?16:6.7)
   }
   if(current!==occupied){model.userData.setOccupied(occupied);current=occupied}
   position(!menu||i===0||v===game.tram||d>12)
   model.rotation.z=occupied?(v.lean||0):0
   model.userData.tick(v.speed*dt,brake&&v===p)
  }
 })
 let scale=1
 function resize(){
  const w=innerWidth,h=innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1.6:2,Math.sqrt((low?880000:2080000)/(w*h)))*scale)
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 resize()
 let lastShadow=-1,frames=0,total=0
 const target=new T.Vector3(),pos=new T.Vector3()
 function frame(time,dt,look,tilt,mode,braking,snap=false){
  const menu=mode==='menu',p=game.player,tram=p===game.tram,onFoot=!game.ride,portrait=camera.aspect<.95
  ground(p.x,p.z);buildings(p.x,p.z)
  crowd(menu?dt*.34:dt,time,p,game.traffic)
  for(const set of fleet)set(dt,p,braking,menu)
  for(const dog of dogs)dog(time,p)
  showHero(onFoot,game.jumped)
  hero.userData.tick(time,game.person.speed,game.jumped>.015,game.petTime>0)
  post(!menu&&!tram?game.target:null,time,game.nav)
  const speed=Math.abs(p.speed)
  let fov=portrait?68:59
  if(menu){
   const a=start.yaw+1.12+Math.sin(time*.17)*.072
   const t=walk(home,start.yaw,-.45,1.45),d=portrait?9:7.6
   const eye=walk(t,a,-d),focus=walk(t,a,0,portrait?0:-d*.34)
   pos.set(eye.x,1.55+Math.sin(time*.25)*.17,eye.z)
   target.set(focus.x,portrait?2.45:1.55,focus.z)
   hero.rotation.y=Math.atan2(eye.x-game.person.x,eye.z-game.person.z)-.23
   fov=portrait?70:42
  }else{
   // Briefly frame the courier and dog together, then restore the player’s heading.
   const pet=game.petTime>0?Math.min(1,game.petTime*2.7,(1.6-game.petTime)*2.7):0
   const frame=pet*pet*(3-2*pet)
   const focus=frame?walk(p,p.yaw,.58*frame):p
   const heading=look+frame*turn(look,p.yaw+(turn(p.yaw,look)>0?1.15:-1.15))
   const height=tram?2.55:onFoot?1.34+game.jumped*.5-.55*frame:1.62
   const distance=(tram?14:onFoot?5.3-2*frame:8.7)+(portrait&&onFoot?1:0)
   const angle=tilt+(tram?.25:onFoot?.19:.25)
   const y=height+Math.sin(angle)*distance
   let length=Math.cos(angle)*distance
   for(let j=.6;j<length;j+=.36){
    const t=walk(focus,heading,-j)
    if(city.blocks(t.x,t.z,.22,height+(y-height)*j/length)){length=Math.max(.4,j-.38);break}
   }
   const eye=walk(focus,heading,-length,tram?2.45:0)
   pos.set(eye.x,height+(y-height)*length/(Math.cos(angle)*distance),eye.z)
   target.set(focus.x,height,focus.z)
   fov+=Math.min(11,speed*.39)
  }
  // The look heading is already damped. Follow the subject at full speed.
  camera.position.copy(pos);camera.lookAt(target)
  camera.fov+=(fov-camera.fov)*((menu||snap)?1:1-Math.exp(-dt*5))
  camera.updateProjectionMatrix();sky(camera,time)
  if(time-lastShadow>(low?.095:.043)||snap){
   sun.target.position.set(p.x,0,p.z)
   sun.position.set(p.x-70,92,p.z-46)
   lastShadow=time;renderer.shadowMap.needsUpdate=true
  }
  renderer.render(scene,camera)
  if(!menu&&dt>0){
   total+=dt;frames++
   if(frames===90){
    if(total>3.1&&scale>.71){scale-=.14;resize()}
    frames=total=0
   }
  }
 }
 const temp=new T.Vector3()
 function project(p,height=0){
  temp.set(p.x,height,p.z).project(camera)
  return {x:(.5+.5*temp.x)*innerWidth,y:(.5-.5*temp.y)*innerHeight,visible:temp.z<1&&temp.z>-1&&Math.abs(temp.x)<1&&Math.abs(temp.y)<1}
 }
 return {resize,frame,project,renderer}
}
