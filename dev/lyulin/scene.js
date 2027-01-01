import {chaseArm} from './chase.js?v=film50'
import {roadGuide} from './road-guide.js?v=guide41'
import {boardPosition} from './boarding.js?v=ride40'
import {loadRoadCars} from './road-cars.js?v=ride40'
import {lightField,shadowAnchor} from './district-light.js?v=street30'
import {loadFaces} from './faces.js?v=human23'
import {loadFabric} from './tailoring.js?v=human23'
import {viewport} from './hud.js?v=fast1'
import {createCabin} from './cabin.js?v=skyline1'
import {porch} from './residence-scene.js?v=links51'
import {streetEffects} from './street-effects.js?v=street30'
import {flock} from './park-birds.js'
import {bikes} from './bike-model.js?v=city4'
import {facades} from './facades.js?v=links51'
import {underpass,followStairs} from './underpass.js?v=links51'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {roomLight} from './room-light.js?v=street30'
import {blueprint} from './planning.js?v=street2'
import {tyreMarks} from './tyre-marks.js'
import {parkScene} from './park-scene.js?v=links51'
import {playparks} from './playparks.js?v=ride40'
import {beacons} from './beacons.js?v=links51'
import {fieldRadius} from './fieldwork.js?v=street1'
import {fieldPhoto} from './dispatch.js?v=links51'
import {handset,streetPhoto} from './handset.js?v=links51'
import {ease} from './street-stories.js?v=links51'
import {carShot} from './car-shot.js?v=links51'
import {glassBurst} from './glass.js'
import {stationCars} from './yoanna.js?v=life52'
import {parked,curbPose,curbRows,slivnitsaParking,CarIndex} from './parking.js?v=city20'
import {parkedFleet} from './park-fleet.js?v=life52'
import {streetView} from './sight.js?v=fast1'
import {debris} from './car-debris.js'
import {barriers} from './barriers.js?v=life52'
import {wreckage} from './wreckage.js?v=street1'
import {architecture} from './streetscape.js?v=life52'
import {forecourts} from './forecourts.js'
import {localShops} from './local-shops.js?v=life52'
import {shopfronts} from './shopfronts.js'
import {createBuildings} from './buildings.js?v=life52'
import {createVehicle,busDisplay,vehicleSkin} from './vehicles.js?v=life52'
import {createPerson,createDog,footContact} from './people.js?v=ride40'
import {createCrowd} from './crowd.js?v=life52'
import {walker} from './indoor-kit.js?v=links51'
import {tarnovoScene} from './tarnovo-scene.js?v=links51'
import {schoolParking} from './school-parking.js?v=street2'
import {landmarks} from './landmarks.js?v=life52'
import {streets,softenForeground} from './streets.js?v=life52'
import {clamp,walk,dist,turn} from './world.js'

import {effects} from './effects.js?v=film50'
import {frameBudget,renderRatio,interiorRatio} from './quality.js?v=life22'
import {panorama,daylight,sunset} from './horizon.js?v=street30'

// The underbody and four tyre patches share one decal and shadow draw.
function undercarriage(){
 const data=new Uint8Array(96*160*4)
 for(let row=0;row<160;row++)for(let col=0;col<96;col++){
  const x=Math.abs((col-47.5)/96)*3.45,z=Math.abs((row-79.5)/160)*6.7
  const contact=Math.exp(-((x-.78)**2/.038+(z-1.31)**2/.08))
  const floor=Math.exp(-((x/.98)**4+(z/2.09)**4))
  data[4*(96*row+col)+3]=Math.min(241,169*floor+137*contact)
 }
 const map=new T.DataTexture(data,96,160)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
}
function shadeTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,2,32,32,32)
 g.addColorStop(0,'rgba(14,17,21,.78)');g.addColorStop(.52,'rgba(14,17,21,.29)');g.addColorStop(1,'rgba(24,16,30,0)')
 c.fillStyle=g;c.fillRect(0,0,64,64)
 return new T.CanvasTexture(canvas)
}
// One reusable pair of surfaces for the survey target. The rim shows actual
// scan progress. Both surfaces are depth tested so walls stay opaque.
function surveyMarker(){
 const holder=new T.Group()
 const uniforms={seconds:{value:0},progress:{value:0}}
 function add(geometry,code){
  const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`varying vec2 v;
    void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;
    uniform float seconds,progress;
    void main(){
     vec3 cyan=vec3(.045,.86,1.);
     vec3 gold=vec3(1.,.79,.16);
     ${code}
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`})
  m.forceSinglePass=true
  const mesh=new T.Mesh(geometry,m)
  holder.add(mesh)
  return mesh
 }
 const dial=add(new T.PlaneGeometry(fieldRadius*2,fieldRadius*2),`
    vec2 p=2.*v-1.;
    float r=length(p);
    if(r>1.)discard;
    float a=atan(p.x,p.y)/6.2831853+.5;
    float sweep=fract(seconds*.32-a);
    float pulse=fract(seconds*.54);
    float grid=smoothstep(.86,.95,fract(a*24.))*step(.80,r);
    float rim=smoothstep(.915,.93,r)*(1.-smoothstep(.974,.998,r));
    float ripple=(1.-smoothstep(.0,.017,abs(r-pulse)))*(1.-pulse);
    float done=step(a,progress);
    float alpha=.075+.15*smoothstep(.5,.96,r)+.5*grid+.72*rim+.37*ripple+.35*pow(1.-sweep,7.);
    gl_FragColor=vec4(mix(cyan,gold,done)*(1.+rim),min(1.,alpha));
 `)
 dial.rotation.x=-Math.PI/2;dial.position.y=.185
 const veil=add(new T.CylinderGeometry(fieldRadius,fieldRadius,.83,48,1,true),`
    float tick=1.-smoothstep(.02,.07,abs(fract(v.x*12.)-.5));
    float rib=pow(1.-fract(v.x-seconds*.32),12.);
    float fade=(1.-v.y)*(1.-v.y);
    gl_FragColor=vec4(mix(cyan,gold,progress),fade*(.43+.4*tick+.17*rib));
 `)
 veil.position.y=.56
 return {holder,uniforms}
}
function goalPost(scene,reduced){
 const g=new T.Group();scene.add(g)
 const bright=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide})
 const ring=new T.Mesh(new T.RingGeometry(6.5,6.8,64),bright(0xffd24b))
 ring.rotation.x=-Math.PI/2;ring.position.y=.12;g.add(ring)
 const rim=new T.Mesh(new T.CylinderGeometry(6.8,6.8,.42,64,1,true),new T.MeshBasicMaterial({color:0xffa52f,side:T.DoubleSide,transparent:true,opacity:.32,depthWrite:false}))
 rim.position.y=.27;g.add(rim)
 const box=new T.Group();g.add(box)
 const tip=new T.Mesh(new T.ConeGeometry(.54,.65,4),bright(0xffcb37));tip.rotation.z=Math.PI;tip.position.y=-1.38;box.add(tip)
 let scanner
 return (p,time)=>{
  g.visible=!!p
  if(!p)return
  if(reduced)time=0
  if(p.field&&!scanner){
   scanner=surveyMarker()
   g.add(scanner.holder)
  }
  if(scanner){
   scanner.holder.visible=!!p.field
   scanner.uniforms.seconds.value=time
   scanner.uniforms.progress.value=p.progress||0
  }
  ring.visible=rim.visible=!p.field
  tip.material.color.setHex(0x5be6fc)
  const radius=p.course?4.4/6.8:1
  ring.scale.setScalar(radius);rim.scale.x=rim.scale.z=radius
  g.position.set(p.x,0,p.z)
  box.position.y=4.75+Math.sin(time*2.7)*.32;box.rotation.y=time
  rim.scale.y=1+.38*Math.cos(time*3)
 }
}
// Start the optional models alongside the map downloads. Their caches are
// shared across rigs, so the first street can already have its final cars.
export function preloadModels(){
 loadFaces();loadFabric();loadRoadCars()
}
export function graphics(canvas,game,low,photo=null,guidance=()=>null){
 preloadModels()
 const renderer=new T.WebGLRenderer({canvas,antialias:!low,powerPreference:'high-performance',alpha:false})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.06,850)
 // The mirror camera lives below street level. Its view must never include
 // the staircase or the back of a tunnel under the reflective pavement.
 camera.layers.enable(1)
 scene.add(camera)
 scene.fog=new T.FogExp2(0xb8ced9,.00435)
 const sunPosition=daylight.clone()
 const sky=panorama(scene,game.city.data.relief,photo,low,sunPosition)
 const dashboard=createCabin(camera)
 const passers={value:0},rainCover={value:0}
 const props=streetEffects(scene,game,low,mat=>softenForeground(mat,'umbrella-view',rainCover))
 const fx=effects(renderer,scene,camera,low,sunPosition)
 const field=scene.userData.lightField=fx.reflect.field=lightField(scene,low,sunPosition)
 const sun=new T.DirectionalLight(0xffdeaf,3.05)
 sun.shadow.mapSize.setScalar(low?1024:2048)
 Object.assign(sun.shadow.camera,{left:-29,right:29,bottom:-29,top:29,near:1,far:240})
 sun.shadow.bias=-.00011;sun.shadow.normalBias=.016;sun.castShadow=true
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const fill=new T.HemisphereLight(0xe1eeff,0x999289,1.14)
 const key=new T.DirectionalLight(0xffeddb,0)
 key.position.set(1,.42,-1)
 scene.add(sun,sun.target,fill,key)
 function lighting(dusk){
  sunPosition.copy(dusk?sunset:daylight)
  sun.color.setHex(dusk?0xffb263:0xffdeaf)
  sun.intensity=dusk?2.65:3.05
  fill.color.setHex(dusk?0xb0c3f4:0xe1eeff)
  fill.groundColor.setHex(dusk?0xa38a83:0x999289)
  fill.intensity=dusk?.87:1.14
  scene.environmentIntensity=dusk?.17:.32
  scene.fog.color.setHex(dusk?0xb2817b:0xc0b8ad)
  renderer.shadowMap.needsUpdate=true
 }
 const city=game.city,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const damage=wreckage(scene,city.damage,low,reduced)
 const fragments=debris(scene,game,low,reduced)
 city.shells=new Map()
 const buildings=createBuildings(scene,...architecture(city.data),city.shells,damage.cut)
 const outlets=localShops(scene,city,low,damage.cut)
 const pumps=forecourts(scene,city)
 const stores=shopfronts(scene,city,low,damage.cut)
 const clearView={value:0}
 const warm=[]
 const ground=streets(scene,city,low,fx.reflect,clearView,reduced,warm)
 const signs=landmarks(scene,city,low)
 const drawTarnovo=tarnovoScene(scene,city)
 const homeEntrance=porch(scene,city)
 const speakers=new Map()
 let talking
 const tunnels=underpass(scene,city,low,reduced)
 const fences=barriers(scene,city,low)
 const parks=playparks(scene,city,low,warm),west=parkScene(scene,city,low)
 const drawPlans=blueprint(scene,city)
 game.park(schoolParking(city,game.cars.concat(game.traffic)))
 game.park(parked(city,game.cars,1120).map((v,i)=>({...v,batch:i%22+1})))
 game.park(stationCars(city,game.cars.concat(game.traffic)))
 game.park(curbRows(city,game.cars.concat(game.traffic)))
 game.park(slivnitsaParking(city,game.cars.concat(game.traffic)))
 game.carIndex=new CarIndex(game.cars)
 // A mapped traffic sign or tram shelter can occupy the viewing point.
 // Move the visitor one step, retaining the building's real entrance.
 for(const s of [...city.data.businesses,...city.data.blockViews]){
  if(!city.obstacle(s.x,s.z,.5)&&!game.nearCars(s).some(c=>dist(c,s)<2.35))continue
  search:for(const d of [1,2,3,4])for(let i=0;i<16;i++){
   const q=walk(s,i*Math.PI/8,d),road=city.street(q.x,q.z)
   if(!city.inside(q,2)||road.d<road.w/2+.5||city.obstacle(q.x,q.z,.6)||city.blocks(q.x,q.z,.6)||
      game.nearCars(q).some(c=>dist(c,q)<2.5))continue
   s.x=q.x;s.z=q.z;break search
  }
 }
 let revision=-1
 const sparks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),low?13:27)
 sparks.frustumCulled=false
 scene.add(sparks)
 const spark=new T.Object3D(),tint=new T.Color()
 function impactFX(){
  const hit=game.shock,age=hit?game.time-hit.time:1
  sparks.visible=!!hit&&age<.62&&hit.kind!=='person'&&hit.kind!=='masonry'&&hit.kind!=='wall'&&!reduced
  if(sparks.visible){
   const {x,z,nx,nz,force,kind}=hit,wood=kind==='tree'
   sparks.count=Math.ceil(sparks.instanceMatrix.count*force)
   for(let i=0;i<sparks.count;i++){
    const a=2.4*i,r=(age-age*age*.52)*force*(3+i%9)
    const y=.58+(i%6)*.65*age-6*age*age
    const size=.054*Math.max(0,1-age/.62)
    spark.position.set(x+r*(nx*.67+Math.sin(a)),Math.max(.04,y),z+r*(nz*.67+Math.cos(a)))
    spark.rotation.set(i+age*9,a-age*15,i*2+age*5)
    spark.scale.set(size,size*.72,size*(i%3?2.3:4))
    spark.updateMatrix()
    sparks.setMatrixAt(i,spark.matrix)
    sparks.setColorAt(i,tint.setHex(wood?0xa57542:i%3===0?0xffbe5b:0x90979b).multiplyScalar(wood?1:i%3===0?5:1))
   }
   sparks.instanceMatrix.needsUpdate=true;sparks.instanceColor.needsUpdate=true
  }
  return !hit||age>.52||reduced?0:Math.sin(age*56)*Math.exp(-age*8)*hit.force
 }
 const funding=facades(scene,city,reduced)
 const lights=beacons(scene,low,reduced,warm)
 let pins=[]
 const crowd=createCrowd(scene,city,low,game.encounter,mat=>softenForeground(mat,'passer-view',passers))
 const post=goalPost(scene,reduced)
 const directions=roadGuide(scene)
 const vehicleShade=undercarriage()
 const shadow=new T.MeshBasicMaterial({map:shadeTexture(),transparent:true,depthWrite:false})
 function add(obj,mesh,w,l){
  const blob=new T.Mesh(new T.PlaneGeometry(w,l),l===6.7?vehicleShade:shadow)
  blob.rotation.x=-Math.PI/2
  scene.add(mesh,blob)
  if(obj===game.person){
   blob.material=shadow.clone()
   footContact(blob,mesh)
   mesh.traverse(part=>part.layers.enable(1))
   blob.layers.enable(1)
  }
  function position(visible,y=0,floor=0,shadowed=visible,pose=obj){
   mesh.visible=visible;blob.visible=shadowed
   if(visible){
    mesh.position.set(pose.x,y,pose.z);mesh.rotation.order='YXZ';mesh.rotation.y=pose.yaw
    blob.position.set(pose.x,floor+.035,pose.z);blob.rotation.z=pose.yaw
   }
  }
  position.detach=()=>{scene.remove(mesh,blob);blob.geometry.dispose()}
  return position
 }
 const marks=tyreMarks(scene,game,low)
 const rider=createPerson(128,true)
 const customer={},showRider=add(customer,rider,1.35,1.25)
 const hero=createPerson(),showHero=add(game.person,hero,1.8,1.45)
 for(const light of [fill,key])light.layers.enable(1)
 const shot=carShot(game)
 const shards=glassBurst(scene,low,reduced)
 const seated={kind:'steal',seat:1,slide:1,side:1}
 let cabin
 const phone=handset(scene,hero),showBike=bikes(scene,game,shadow),birds=flock(scene,game,low,reduced)
 const dogs=game.dogs.map((d,i)=>{
  const mesh=createDog(i+1),set=add(d,mesh,1.28,1.8)
  return (time,p)=>{
   const visible=dist(p,d)<95
   set(visible)
   if(visible)mesh.userData.tick(time,0,false,(game.petTime>0&&game.petting===d)||dist(p,d)<3)
  }
 })
 function individual(v,i){
  let model,position,current,skin,broken=0,raised=false,swing=0
  const traffic=game.traffic.includes(v),bus=v.type==='bus',long=bus||v===game.tram
  let cheap=low&&traffic||v.type==='car'&&!traffic&&i>8
  function draw(dt,p,brake){
   const range=v.batch?(low?86:135):v.row?(low?88:132):(low?128:198)
   const d2=(p.x-v.x)**2+(p.z-v.z)**2,visible=d2<range*range
   if(!visible){if(position)position(false);return}
   const occupied=bus||traffic&&!v.taken||game.ride===v
   // Only the car being used needs a movable door, blades and wheel hubs.
   const action=game.carAction?.car===v?game.carAction:null
   const hinge=action&&action.kind!=='wipers'&&(action.hit||!action.strike)?action.side:v.brokenWindow||0
   const spec=vehicleSkin(v.type,v.bodyNumber??i+1)
   const detailed=v===game.ride||action||v.wipers||v.brokenWindow
   const threshold=(quality==='high'?14:low?7:10)+(model&&!cheap?3:0)
   const far=low?25:37
   const simple=detailed?false:bus?d2>((low?36:62)+(cheap?0:12))**2:v.type!=='car'?cheap:
    d2>(far+(cheap===2?-4:0))**2&&!v.damage?2:d2>threshold*threshold
   if(hinge!==swing||cheap!==simple||spec!==skin||
      broken!==(v.brokenWindow||0)||raised!==!!v.wipers){
    draw.remove();model=current=position=null;cheap=simple;skin=spec
    broken=v.brokenWindow||0;raised=!!v.wipers;swing=hinge
   }
   if(!model){
    model=createVehicle(bus&&v.route.mode==='ТБ'?'trolley':v.type,v.color,v.bodyNumber??i+1,cheap,broken,raised,swing)
    if(bus)busDisplay(model,v.route)
    position=add(v,model,long?4.3:3.45,long?16:6.7)
   }
   if(current!==occupied){model.userData.setOccupied(occupied);current=occupied}
   position(true)
   model.userData.damage(v.damage)
   model.rotation.z=(occupied?v.lean||0:0)+clamp((v.slide||0)*.009,-.092,.092)
   model.rotation.x=(v.pitch||0)+(v.rattle||0)*.027*Math.sin(game.time*57)
   if(v.springs){
    model.rotation.x+=v.bumpPitch
    model.rotation.z+=v.bumpRoll
    model.position.y+=v.lift
   }
   if(v.curb)curbPose(v,model)
   if(action||game.ride===v)cabin=model
   if(swing)model.userData.door(action?action.door*action.angle:0)
   if(raised){
    const t=action?.kind==='wipers'?action.t:1
    const first=action?.lowering?1-ease((t-.32)/.28):ease((t-.32)/.28)
    const second=action?.lowering?1-ease((t-.51)/.28):ease((t-.51)/.28)
    if(action?.side===-1)model.userData.wipers(first,second)
    else model.userData.wipers(second,first)
   }
   model.userData.tick(v.speed*dt,bus||traffic&&!v.taken?v.braking:brake&&v===p,v.wheelAngle||0,v)
  }
  draw.remove=()=>{model?.userData.damage(null);position?.detach()}
  return draw
 }
 const fleet=[...game.cars.filter(v=>!v.batch),game.tram,...game.traffic,...city.buses].map(individual)
 const parking=parkedFleet(scene,game,low,vehicleShade,individual)
 const budget=frameBudget(),roomBudget=frameBudget(),insideLight=roomLight(renderer)
 let level=0,quality='auto',inside=false,roomLevel=0
 function setResolution(){
  const w=innerWidth,h=innerHeight
  // Auto varies the cost of the scene, never the size of the visible canvas.
  const ratio=inside?interiorRatio(w,h,devicePixelRatio,low,quality,roomLevel):renderRatio(w,h,devicePixelRatio,low,quality,0)
  if(renderer.getPixelRatio()!==ratio||canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))
   renderer.setDrawingBufferSize(w,h,ratio)
 }
 function roomView(active,dt){
  if(active!==inside){
   inside=active
   fx.reset()
   if(!active)insideLight.release()
   roomBudget.reset();roomLevel=0
   setResolution()
  }else if(active&&quality==='auto'){
   const next=roomBudget.sample(dt)
   if(next!==undefined){roomLevel=next;setResolution()}
  }
 }
 function resize(){
  const w=innerWidth,h=innerHeight
  const ratio=renderRatio(w,h,devicePixelRatio,low,quality,level)
  setResolution()
  camera.aspect=w/h;camera.updateProjectionMatrix()
  fx.resize(Math.max(1,Math.floor(w*ratio)),Math.max(1,Math.floor(h*ratio)))
 }
 resize()
 // Lower the actual depth cost, preserving the density of contact shadows
 // around the subject. Changing map type mid-drive would recompile materials.
 function shadowBudget(){
  const lean=quality==='light'||level>=1
  const medium=quality==='auto'&&level===1
  const side=medium?(low?832:1536):lean?(low?640:1024):low?1024:2048
  const radius=medium?24:lean?19:29
  if(sun.shadow.mapSize.x===side)return
  sun.shadow.mapSize.setScalar(side)
  sun.shadow.map?.dispose()
  sun.shadow.map=null
  const c=sun.shadow.camera
  Object.assign(c,{left:-radius,right:radius,bottom:-radius,top:radius})
  c.updateProjectionMatrix()
  renderer.shadowMap.needsUpdate=true
 }
 let shadowX=0,shadowZ=0,lastShadow=-1,zoom=0,roadView=0,duel=0,surround=0,lens=0,orbit=0
 // The first park or spending marker may appear at motorway speed.
 // Compile representative materials once while the opening is loading.
 const prepare=()=>{
  if(renderer.getContext().isContextLost())return
  const signs=new T.Group()
  if(city.buses?.length)busDisplay(signs,city.buses[0].route)
  fx.prepare([...warm,signs])
  // The destination display geometry is shared by the whole fleet.
 }
 if(window.requestIdleCallback)window.requestIdleCallback(prepare,{timeout:750})
 else setTimeout(prepare,0)
 const arm=chaseArm()
 const target=new T.Vector3(),pos=new T.Vector3()
 function frame(time,dt,look,tilt,mode,braking,snap=false,highView=false,shutter=false,shotView){
  if(mode==='menu')return
  const intro=mode==='prologue'
  const p=game.player,tram=p===game.tram||p.type==='bus',onFoot=!game.ride,portrait=camera.aspect<.95
  // Resizing after WebGL draws clears the back buffer before presentation.
  // Change *all* budgets together, before selecting LODs and drawing the frame.
  if(quality==='auto'&&!inside&&!intro&&!snap){
   const next=budget.sample(dt)
   if(next!==undefined){
    level=next
    shadowBudget()
    fx.qualityMode(quality,level)
    resize()
   }
  }
  const trip=game.passage
  const homeWalk=homeEntrance(game.life?.home,shotView?.actor||p,!!trip||intro&&!shotView?.actor,!!shotView?.portal)
  drawTarnovo(p.x,p.z)
  const surface=trip?.path.sample(trip.s)
  const step=onFoot&&!trip?city.data.school?.stairHeight(p)||city.data.park?.deckHeight(p.x,p.z)||0:0
  const floor=surface?.y??step
  const incline=trip?trip.path.sample(trip.s+Math.cos(p.yaw-surface.yaw)*.5).y-floor:0
  key.intensity=trip?1.33:.35*(1-(game.district?.night||0))
  const lean=quality==='light'||level>=1
  buildings(p.x,p.z,lean,game.ride,snap||shutter)
  stores(p.x,p.z);outlets(p.x,p.z);pumps(p.x,p.z)
  parks(p.x,p.z);west(p,time);drawPlans(p,trip||game.nav?.field)
  damage.update(p,game.time)
  if(revision!==city.damage.revision){
   revision=city.damage.revision;renderer.shadowMap.needsUpdate=true
  }
  // Hold the simulation while filming the opening from the block.
  const hitSpeed=intro?0:crowd(dt,time,p,game.traffic,game.driverExit,lean)
  if(hitSpeed>0&&!trip)game.pedestrianContact(hitSpeed)
  const jolt=impactFX()
  fragments(p,game.time)
  for(const set of fleet)set(dt,p,braking)
  parking.animate(dt,p,braking)
  shards(game.glass,game.time,cabin)
  marks(braking)
  const pickup=game.nav?.taxi==='pickup'&&dist(p,game.nav)<96
  if(pickup){
   Object.assign(customer,game.nav.rider)
   rider.userData.tick(time,0,false,true)
  }
  showRider(!!pickup)
  for(const dog of dogs)dog(time,p)
  const action=game.carAction,driving=!!game.ride?.brokenWindow
  const deck=game.lens?.deck
  const outside=!intro||!!shotView?.actor
  showHero(outside&&(onFoot||driving||!!action),floor+game.jumped,floor+(game.support?game.jumped:0),outside&&onFoot&&!deck,shotView?.actor)
  hero.userData.dress(game.life)
  const story=intro?null:
   action||game.vault||game.climb||game.bike||(driving?seated:onFoot&&!trip?game.stories.active:null)
  hero.rotation.x=hero.rotation.z=0
  hero.scale.setScalar(1)
  if(story===seated||action&&action.kind!=='wipers'){
   boardPosition(hero,cabin,story,game.person,story===seated)
  }
  showBike(hero)
  birds(p,time)
  const district=game.district
  const s=!intro&&!trip&&district?.speaker
  if(talking&&talking!==speakers.get(s?.i)){
   talking(scene,0,0,0,0,time,0,false);talking=null
  }
  if(s){
   if(!speakers.has(s.i))speakers.set(s.i,walker(34+5*s.i,false,null,s.i===0?'granny':undefined))
   talking=speakers.get(s.i)
   talking(scene,s.x,0,s.z,s.yaw,time,s.speed,true,s.ready)
  }
  game.person.district=district
  if(story?.kind==='bike')story.variant=game.bike.variant
  if(district?.seat&&onFoot&&!trip)hero.position.set(district.seat.x,0,district.seat.z)
  if(intro){
   if(outside||shotView?.portal)hero.userData.tick(time,shotView.actor?.speed??2.4,false,false,0,0,shotView.actor)
  }else if(deck){
   hero.position.set(deck.x,deck.y,deck.z);hero.rotation.y=deck.yaw
   hero.userData.tick(time,deck.speed,false,false,0,0)
  }else hero.userData.tick(time,game.person.speed,game.airborne,game.petTime>0,p.bank||0,incline,game.person,game.encounter.hero,story)
  phone(story)
  const guide=!intro&&!trip&&!tram&&!onFoot&&!game.lens&&!game.captureRequest&&!shutter?guidance():null
  directions(guide)
  post(!trip&&!tram&&!game.nav?.site&&!game.nav?.scanned?game.target:null,time)
  const speed=Math.abs(p.speed)
  let fov=portrait?68:59
  // Briefly frame the player and dog together, then restore the player’s heading.
  const pet=game.petTime>0?Math.min(1,game.petTime*2.7,(1.6-game.petTime)*2.7):0
  const frame=pet*pet*(3-2*pet)
  // Ease the reporter towards a third of the frame while taking the shot.
  // Retain player aim, clearance checks and the selected camera distance.
  const exposure=onFoot&&!trip&&!highView&&!reduced?
   (game.nav?.field&&!game.nav.photo?game.nav.progress:story?.kind==='photo'&&story.age<.72?story.hold:0):0
  lens+=(exposure*exposure*(3-2*exposure)-lens)*(snap?1:1-Math.exp(-dt*10))
  // Ease sideways so a close opponent stays visible past the player's
  // shoulder. Preserve free look and immediately stop steering on a run.
  const fight=game.encounter.hero
  const sideView=onFoot&&!trip&&!highView&&!reduced&&!frame&&speed<2.4
  const separation=Math.abs(turn(look,p.yaw))
  const show=sideView&&p.pace<.1?Math.max(fight.engaged?fight.guard:0,fight.surrender||0):0
  const shoulder=show*(fight.surrender?1:clamp(1.17-separation,0,1))
  duel+=(shoulder-duel)*(snap?1:1-Math.exp(-dt*(shoulder>duel?12:7)))
  // Keep the player's feet and the approaches visible between uniforms.
  const surrounded=onFoot&&!trip&&!highView&&game.encounter.level>0&&
    (game.encounter.arrest||game.encounter.pursuers>=2)&&game.encounter.range<9
  surround+=(Number(surrounded&&!reduced)-surround)*(snap?1:1-Math.exp(-dt*4.8))
  // Hold the original composition for the snapshot, then frame both
  // neighbours from the side. The player can leave at any time.
  const cut=!reduced&&!highView&&story?.focus||0
  orbit+=(cut-orbit)*(snap?1:1-Math.exp(-dt*11))
  const partner=story?.owner?.end
  let focus=partner?{x:p.x+(partner.x-p.x)*orbit*.48,z:p.z+(partner.z-p.z)*orbit*.48}:
   orbit>.001?walk(p,story?.yaw??look,.65*orbit):
   frame||duel>.001?walk(p,p.yaw,.58*frame+.42*duel):p
  const passenger=p.type==='bus'
  let heading=look+duel*.94*(fight.flank||1)+(passenger?-.204:0)+frame*turn(look,p.yaw+(turn(p.yaw,look)>0?1.15:-1.15))+orbit*(partner?turn(look,story.yaw-story.side*.75):1.03)
  const fallen=fight.down?clamp(fight.down.age/1.5,0,1):0
  const height=passenger?1.63:tram?2.55:onFoot?.92+step+(game.bike?.lift||0)*.26+game.jumped*.5-.31*frame-.57*fallen:1.34
  const nearStairs=highView&&onFoot&&city.metroViews.some(d=>dist(p,d)<5)
  zoom+=(Number(highView&&!trip&&!nearStairs)-zoom)*(reduced?1:1-Math.exp(-dt*9))
  // Reveal the next junction above the roof. Never steer the camera
  // for the driver, or alter the cockpit, rear or pedestrian view.
  const approach=guide&&!highView&&Math.cos(p.yaw-look)>.45
  const corner=approach&&['left','right'].includes(guide.cue.type)?clamp((48-guide.cue.distance)/34,0,1):0
  const desired=approach?(p.type==='van'?.54:.27)+(reduced?0:corner*.24+clamp(speed/100,0,.24)):0
  roadView+=(desired-roadView)*(reduced||snap||onFoot||tram||intro?1:1-Math.exp(-dt*3.4))
  const lift=zoom*(1-frame)+(reduced?0:fallen*fallen*(3-2*fallen)*.85)
  let distance=(passenger?18.9:tram?15.6:game.bike?4.56+speed*.049:onFoot?3.72-1.10*frame-.36*duel+surround*1.52+.78*lens-orbit*(portrait?.42:.81):7.15+speed*.039)+(portrait?(onFoot?.46:1.6):0)+lift*(tram?7:4)+roadView*1.35
  // Keep the familiar walking camera, extending only the upward end of
  // the drag. Lower the eye as the aim rises, with clearance above paving.
  const up=onFoot&&!trip&&!highView?clamp(-tilt-.18,0,.49)*(1-frame)*(1-duel):0
  let angle=clamp(tilt+(passenger?.267:tram?.33:onFoot?.333:.275)+.36*lift+.49*surround+.31*roadView,up?-.075:.1,1.14)
  // Aim a little above and beside the player so the subject never covers a marker.
  let side=passenger?-1.08:tram?2.45:onFoot?(portrait?.48*lens:.54*(1-frame)*(1-duel)*(1-orbit)+.72*lens):0
  // Use the normal camera and wall clearance. Hold a three-quarter view
  // across the shutter tick, then give control back before the kick.
  const car=story?.pedal
  const pose=car?(reduced?Number(story.age<1):ease(story.age/.56)*ease((1.49-story.age)/.65)):0
  if(pose){
   if(story.viewYaw==null){
    const axis=car.yaw+(Math.cos(look-car.yaw)<0?Math.PI:0)
    story.viewYaw=axis+(turn(axis,look)<0?-.63:.63)
   }
   focus={x:focus.x+(car.x-focus.x)*pose,z:focus.z+(car.z-focus.z)*pose}
   heading+=turn(heading,story.viewYaw)*pose
   distance+=(clamp(4.1/camera.aspect,5.1,10)-distance)*pose
   angle+=(.41-angle)*pose
   side*=1-pose
  }
  const y=height+Math.sin(angle)*distance
  let length=Math.cos(angle)*distance
  // Glass doors and their frames project beyond the mapped wall. Keep the
  // lens in front of this trim when looking away from a shop on the pavement.
  const clearance=onFoot&&!trip&&city.nearShop(p.x,p.z,7.8)?1.37:.22
  const wanted=length
  const blockedAt=j=>{
   const t=walk(focus,heading,-j,side*j/wanted)
   return city.blocks(t.x,t.z,clearance,height+(y-height)*j/wanted)
  }
  for(let j=.6;j<wanted;j+=.36){
   if(!blockedAt(j))continue
   let lo=j-.36,hi=j
   for(let n=0;n<3;n++){
    const mid=(lo+hi)/2
    if(blockedAt(mid))hi=mid
    else lo=mid
   }
   length=Math.max(.4,lo-.075)
   break
  }
  const chasing=!onFoot&&!tram&&!intro&&!trip&&!highView&&!reduced&&!district?.cockpit&&!game.lens
  const chase=arm(chasing?p:null,heading,wanted,length,dt,snap)
  if(chase)length=chase.length
  const fraction=length/(Math.cos(angle)*distance)
  const eye=walk(focus,heading,-length,side*fraction)
  // Near a facade swing up, rather than pushing the camera through the avatar.
  const rise=onFoot?Math.max(0,2.25-length)*.74:Math.max(0,(tram?9:5)-length)
  pos.set(eye.x,height+(y-height)*fraction+rise,eye.z)
  const aim=walk(focus,heading,onFoot?Math.max(0,2.35-length)*.62:1.55*roadView,onFoot?side*.87*fraction:0)
  target.set(aim.x,height+(onFoot?.37*(1-frame)+up*length*.77+lens*.39-orbit*(.20+.21*(story?.scoop||0)):.35),aim.z)
  if(pose)target.y+=(.45-target.y)*pose
  fov+=Math.min(10,speed*.38)+up*41
  if(!intro&&!trip&&!highView&&!reduced)shot(pos,target,portrait)
  if(trip)followStairs(trip,look,tilt,pos,target)
  if(shotView){
   const mix=1-(shotView.blend||0)
   for(let i=0;i<3;i++){
    const axis='xyz'[i]
    pos[axis]+=(shotView.eye[i]-pos[axis])*mix
    target[axis]+=(shotView.aim[i]-target[axis])*mix
   }
   fov+=(shotView.fov-fov)*mix
  }
  if(!reduced&&!intro){
   const bounce=(p.rattle||0)*Math.sin(time*53)*.048
   pos.y+=bounce+jolt*.114
   target.y+=bounce*.55-jolt*.08
  }
  // The look heading is already damped. Follow the subject at full speed.
  const driver=district?.cockpit&&!intro&&!trip&&!tram&&!onFoot&&!game.lens
  if(driver){
   const from=walk(p,p.yaw,.42,.34)
   pos.set(from.x,p.type==='van'?1.58:1.21,from.z)
   target.set(pos.x+Math.sin(look)*14,pos.y-.46+tilt*7,pos.z+Math.cos(look)*14)
   fov=portrait?82:73
   if(cabin)cabin.visible=false
   hero.visible=false
  }
  if(deck){
   const eye=walk(deck,look,-4.18),aim=walk(deck,look,1.3)
   pos.set(eye.x,deck.y+2.35+tilt*2.35,eye.z)
   target.set(aim.x,deck.y+1.11-tilt*.92,aim.z)
   fov=57
  }
  if(game.lens){
   pos.y+=game.lens.up
   target.y+=game.lens.up*.69
   fov/=game.lens.zoom
  }
  camera.position.copy(pos);camera.lookAt(target)
  tunnels(p,trip,camera.position,game.time)
  clearView.value=pos.distanceTo(target)+.75
  const following=onFoot&&!trip&&!intro&&!highView&&!game.lens?.deck
  passers.value=following?Math.min(1.38,Math.max(0,clearView.value-2.7)):0
  rainCover.value=following?clearView.value:0
  if(chase)camera.rotateZ(chase.bank)
  if(jolt)camera.rotateZ(.023*jolt)
  camera.fov+=(fov-camera.fov)*(snap||intro?1:1-Math.exp(-dt*5))
  // Spread depth precision over markings, curb edges and distant facades.
  camera.near=shotView?.portal||(driver||intro||trip||deck||length<1 ? .06 : onFoot ? .105 : .21)
  camera.updateProjectionMatrix()
  camera.userData.wipe=p.wipe
  dashboard(driver?p.type:null,p.speed,p.steering||0,dt,camera.aspect)
  props({dt,time,p,low:low||lean,driver,cabin,trip,reduced,sun,sunPosition,daylight,sunset,fill,braking})
  const shadowInterval=lean?(low?.145:.11):low?.095:quality==='high'?.043:.064
  // Do not let the car drive several metres beyond its own shadow.
  const span=lean?1.95:low?1.46:1.12
  const travelled=game.ride&&(p.x-shadowX)**2+(p.z-shadowZ)**2>span*span
  if(travelled||time-lastShadow>shadowInterval||snap||time<lastShadow){
   const c=sun.shadow.camera
   shadowAnchor(sun.target.position,p.x,p.z,sunPosition,(c.right-c.left)/sun.shadow.mapSize.x)
   sun.position.copy(sunPosition).multiplyScalar(118).add(sun.target.position)
   shadowX=p.x;shadowZ=p.z;lastShadow=time;renderer.shadowMap.needsUpdate=true
  }
  // A building may have unrelated documents with different statuses. Keep
  // their coloured highlights out of the selected contract's photograph.
  const visibleSites=intro||trip||game.nav?.field||pose?[]:game.sites||[]
  funding.draw(visibleSites,p,time)
  pins=lights(visibleSites,p,camera,time,game.nav?.field&&game.nav)
  camera.updateMatrixWorld()
  const view=streetView(camera)
  fences(p.x,p.z,view);signs(p.x,p.z,view)
  ground(p.x,p.z,game.trafficTime,snap||shutter,homeWalk,view,lean,quality==='light'?3:level,onFoot?0:speed,game.ride)
  sky(camera,time,district?.night||0,view,lean||quality!=='high')
  hero.userData.detail(true,false,quality!=='high'&&!snap&&camera.position.distanceToSquared(hero.position)>3.15**2)
  parking.submit(view,p,lean,quality==='high')
  fx.reflect.storm.snow.value=!trip&&district?.weather===3?1:0
  // Deep in the concourse only the local travellers, player and passage
  // are visible. Draw at room resolution without the sky or street passes.
  const covered=trip&&(trip.path.inner||Math.min(trip.s,trip.path.length-trip.s)>13)
  if(covered){
   const mask=camera.layers.mask
   for(const child of scene.children)if(child.visible)child.updateMatrixWorld()
   camera.layers.set(1)
   renderer.setRenderTarget(null)
   try{insideLight(scene,camera)}finally{camera.layers.mask=mask}
  }else{
   field.update(renderer,city,p,fx.reflect.storm.wet.value)
   fx.draw(sun,time,snap,floor<-.52,game,p,braking,reduced||shutter||story?.capture||game.captureRequest||intro||!!trip||driver)
  }
  if(story?.capture||game.captureRequest){
   if(story)story.capture=false
   if(game.captureRequest)game.captureRequest=false
   try{game.stories.photo=streetPhoto(canvas,!!car)}
   catch{game.notify('noPicture')}
  }
  if(shutter&&game.nav?.field){
   try{game.nav.photo=fieldPhoto(canvas)}catch{ /* Continue with the record on low-memory devices. */ }
  }
 }
 const temp=new T.Vector3()
 function project(p,height=0){
  temp.set(p.x,height,p.z).project(camera)
  return {x:(.5+.5*temp.x)*viewport.width,y:(.5-.5*temp.y)*viewport.height,visible:temp.z<1&&temp.z>-1&&Math.abs(temp.x)<1&&Math.abs(temp.y)<1}
 }
 function qualityMode(mode){
  quality=mode
  insideLight.enabled=mode!=='light'
  level=0
  shadowBudget()
  budget.reset();roomBudget.reset();roomLevel=0
  fx.qualityMode(mode)
  resize()
 }
 return {resize,roomView,frame,project,get pins(){return pins},pick:(x,y)=>funding.pick(camera,x,y),renderer,qualityMode,lighting,rain:fx.rain}
}

export async function loadSky(){
 try{return await new T.TextureLoader().loadAsync(new URL('./sky.webp',import.meta.url).href)}
 catch{return null}
}
