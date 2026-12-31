import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,walk,clamp,rand} from './world.js'
const sunDay=new T.Color(0xfff1d8),sunSet=new T.Color(0xffb263),moon=new T.Color(0xc8d7ff)
const fogDay=new T.Color(0xcfdbe3),fogSet=new T.Color(0xb2817b),fogDark=new T.Color(0x263957),snow=new T.Color(0xb8c9dd)
const skyDay=new T.Color(0xe1eeff),skyDusk=new T.Color(0xb0c3f4),ground=new T.Color(0xb6ab99),earth=new T.Color(0x826770)
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
// Bounded pools shared by the player and the nearest actors. Never create
// geometry inside a frame or run an extra shadow pass for accessories.
export function streetEffects(scene,game,small,soften){
 const obj=new T.Object3D(),tint=new T.Color(),random=rand(3892)
 function pool(geo,material,size){
  const m=new T.InstancedMesh(geo,material,size)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
  scene.add(m)
  return m
 }
 const shells=pool(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.65}),140)
 const light=pool(new T.BoxGeometry(),new T.MeshBasicMaterial(),36)
 const smoke=pool(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false}),24)
 // One instanced silhouette, including the handle. Fading the canopy
 // alone would leave a stick floating over the player's shoulder.
 const profile=[[.011,-.73],[.011,.088],[.27,.04],[.58,-.12],[.48,-.01],[.28,.092],[.025,.137],[.014,.18]]
 const fabric=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),10)
 const shades=pool(fabric,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.7}),small?6:15)
 soften?.(shades.material)
 const colors=[0x1d526c,0x992d21,0x404552,0xd78f32]
 const parts=[shells,light,smoke,shades]
 const flurry=new T.BufferGeometry(),points=new Float32Array((small?520:1600)*3)
 for(let i=0;i<points.length;i++)points[i]=(random()-.5)*53
 flurry.setAttribute('position',new T.BufferAttribute(points,3))
 const flakes=new T.Points(flurry,new T.PointsMaterial({color:0xffffff,size:.063,transparent:true,opacity:.83,depthWrite:false}))
 flakes.frustumCulled=false;flakes.visible=false;scene.add(flakes)
 function put(mesh,p,y,width,height,depth,color,yaw=0,tilt=0,strength=1){
  if(mesh.count>=mesh.instanceMatrix.count)return
  obj.position.set(p.x,y,p.z);obj.rotation.set(tilt,yaw,0,'YXZ')
  obj.scale.set(width,height,depth);obj.updateMatrix()
  mesh.setMatrixAt(mesh.count,obj.matrix)
  mesh.setColorAt(mesh.count++,tint.setHex(color).multiplyScalar(strength))
 }
 // A close pair of neighbourhood cats, only at actual street fixtures.
 // Offset each body from the container and make it bolt if approached.
 let cats=[],refresh=-1
 function alley(p,time,reduced){
  if(time>refresh||time<refresh-1){
   refresh=time+.44
   cats=(game.city.bins||[]).filter(q=>!q.bin.broken&&dist(q,p)<26)
    .sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,small?1:2)
  }
  for(const q of cats){
   if(q.bin.broken)continue
   const phase=time+q.x,run=clamp((4-dist(q,p))*.4,0,1)
   const yaw=q.yaw+Math.PI*.5*Math.sign(q.z||1)
   const base=walk(q,q.yaw,.98+run*1.6,.79)
   const body=walk(base,yaw,.19*Math.sin(phase*.74))
   const fur=[0xc67536,0x494850,0xe3d1a5][Math.floor(Math.abs(q.x))%3]
   const flick=reduced?0:Math.sin(phase*3)
   const box=(f,s,y,w,h,l,c=fur,angle=0)=>put(shells,walk(body,yaw,f,s),y,w,h,l,c,yaw,angle)
   box(0,0,.235,.137,.16,.343)
   box(.18,0,.364,.152,.147,.147)
   box(.23,0,.339,.101,.078,.073,0xf5ebd6)
   box(-.213,0,.322,.032,.22,.031,fur,-.44+.32*flick)
   box(-.254,0,.436,.034,.105,.034,0xe5cc97,.48*flick)
   for(const k of [-1,1]){
    box(.17,k*.055,.451,.04,.063,.046)
    box(.254,k*.039,.389,.022,.021,.014,0x252327)
    for(const f of [-1,1])box(f*.116,k*.044,.09,.04,.18,.04,fur,k*f*flick*.19)
   }
  }
 }
 let lastSnow=0
 return function draw({dt,time,p,low,driver,trip,reduced,sun,sunPosition,daylight,sunset,fill,braking}){
  const d=game.district
  if(!d)return
  const alt=Math.abs(d.hour-12)
  const evening=ease((alt-3)/3),night=d.night=ease((alt-6)/2.3)
  const storm=d.weather===2
  const flash=storm&&!reduced&&!trip?Math.max(0,1-(time%17)*2.1):0
  sunPosition.copy(daylight).lerp(sunset,evening)
  sunPosition.x*=Math.min(1,Math.max(-1,(d.hour-12)*.55))
  sunPosition.y+=night*.12
  sunPosition.normalize()
  sun.color.copy(sunDay).lerp(sunSet,evening).lerp(moon,night)
  sun.intensity=(2.12+.53*evening)*(1-.88*night)*(storm?.53:1)
  fill.color.copy(skyDay).lerp(skyDusk,evening)
  fill.groundColor.copy(ground).lerp(earth,evening)
  fill.intensity=1.66-.79*evening-.29*night+flash*.72
  scene.environmentIntensity=.4-.23*evening-.08*night
  scene.fog.color.copy(fogDay).lerp(fogSet,evening).lerp(fogDark,night)
  if(d.weather===3)scene.fog.color.lerp(snow,.56*(1-night))
  else if(storm)scene.fog.color.lerp(fogDark,.36)
  scene.userData.streetLight=evening*.48+.52*night
  flakes.visible=d.weather===3&&!trip
  if(flakes.visible){
   flakes.position.set(p.x,7,p.z)
   if(!reduced&&time-lastSnow>.032){
    const t=Math.min(.09,time-lastSnow)
    for(let i=1;i<points.length;i+=3){
     points[i]-=t*(2+i%8*.25)
     if(points[i]<-7)points[i]+=24
     points[i-1]+=t*.98
     if(points[i-1]>26)points[i-1]-=52
    }
    flurry.attributes.position.needsUpdate=true
    lastSnow=time
   }
  }
  for(const m of parts)m.count=0
  if(!trip){
   const deck=game.lens?.deck
   if(deck){
    const {size:r,heading:a,center:o,y}=deck
    put(shells,o,y-1.22,2*r,2.44,2*r,0x646764,a)
    put(shells,o,y-.045,2*r+.1,.09,2*r+.1,0x929187,a)
    for(let i=0;i<4;i++){
     const yaw=a+i*Math.PI/2
     for(const h of [.31,1.02])put(shells,walk(o,yaw,r),y+h,r*2,.055,.047,0x445652,yaw)
     for(let j=0;j<5;j++)put(shells,walk(o,yaw,r,r*(j*.4-1)),y+.52,.046,1.04,.046,0x445652,yaw)
    }
    for(let i=-3;i<=3;i++)put(shells,walk(o,a,i*r/4),y+.002,r*2,.006,.02,0x636466,a)
    if(deck.prize){
     const h=y+.91+(reduced?0:Math.sin(time*3)*.06)
     put(light,deck.prize,h,.48,.317,.055,0xffd351,reduced?a:time,0,1.9)
     put(light,deck.prize,h,.32,.063,.062,0xa45511,reduced?a:time)
    }
   }else alley(p,time,reduced)
   const c=game.encounter
   for(const a of c.actors){
    if(a.dead||a.hit||a.fight||!a.model.visible||dist(a,p)>(low?29:44))continue
    if(a.filming>game.time){
     const phone=walk(a,a.model.rotation.y,.36,.19)
     put(shells,phone,1.44,.106,.192,.032,0x141d2e,a.model.rotation.y)
     put(light,phone,1.45,.07,.095,.034,0x5cd2c2,a.model.rotation.y)
    }else if(game.rainy&&!a.officer&&!a.resident&&Math.abs(a.noise%3)<1.12&&shades.count<shades.instanceMatrix.count){
     const q=walk(a,a.model.rotation.y,.13,.117)
     put(shades,q,2.02,1,1,1,colors[Math.floor(a.noise*10)%colors.length],a.model.rotation.y)
    }
   }
   if(!game.ride&&d.rest&&[4,5,6].includes(d.pose)){
    const hand=walk(p,p.yaw,.21,.172)
    put(shells,hand,1.42,d.pose===6?.012:.089,d.pose===4?.136:d.pose===6?.012:.06,d.pose===5?.155:.084,d.pose===5?0xc8893d:0xf0f0eb,p.yaw)
    if(d.pose===6&&!reduced)for(let i=0;i<4;i++){const f=(i*.25+time*.45)%1;put(smoke,hand,1.45+.49*f,.043*f,.088*f,.05*f,0xdde8ef)}
   }
   for(const t of game.traffic){
    if(t.parking&&dist(t,p)<55&&time%.84<.4){
     for(const end of [-1,1])put(light,walk(t,t.yaw,end*2.15,.66),.65,.21,.095,.135,0xff7900,t.yaw,0,2.4)
    }
    if(!t.service||dist(t,p)>90)continue
    const blink=reduced||time%.82<.41,police=t.service==='патрул',medical=t.service==='линейка'
    if(medical){
     put(shells,t,1.15,1.8,1.5,3.98,0xf2f1e7,t.yaw)
     for(const side of [-1,1]){
      const door=walk(t,t.yaw,-.45,side*.911)
      put(shells,door,1.31,.04,.62,.187,0xd73030,t.yaw)
      put(shells,door,1.31,.04,.196,.62,0xd73030,t.yaw)
     }
    }
    const y=medical?2.04:1.55
    put(shells,t,y-.07,1.02,.08,.23,0x151b29,t.yaw)
    for(const k of [-1,1])put(light,walk(t,t.yaw,0,k*.29),y,.41,.13,.19,police?k>0?0xfd253b:0x427dff:medical?0x277aff:0xff9f14,t.yaw,0,blink===(k>0)?3.9:.62)
   }
   const v=game.ride
   if(v&&(v.type==='car'||v.type==='van')){
    const van=v.type==='van',length=van?2.45:2.16
    if(!driver){
     for(const side of [-1,1]){
      const blinking=(v.blink===4||v.blink===(side>0?2:3))&&time%1<.52
      for(const end of [-1,1]){
       const on=end>0?(v.lights??(night>.15||game.rainy)):braking
       const damaged=v.damage?.some(m=>m.force>.34&&Math.sign(m.z)===end&&Math.abs(m.x+.67*side)<.95)
       if(!damaged&&(blinking||on))put(light,walk(p,p.yaw,end*length,.67*side),van?.76:.654,.18,.089,.133,blinking?0xff7c07:end>0?0xfff6d2:0xff3120,p.yaw,0,3.8)
      }
      if(v.dirt>.16||v.clean)for(let i=0;i<v.dirt*6;i++)put(shells,walk(v,v.yaw,Math.sin(i*12)*.72,side*.894),.35+i*.023,.016,.06,.24,0x795b42,v.yaw)
     }
     if(v.hood||v.boot)for(const e of [1,-1]){
      if(e>0?!v.hood:!v.boot)continue
      put(shells,walk(p,p.yaw,e*1.41),van?1.39:1.16,1.53,.072,1.18,v.color||0x525b65,p.yaw,-e*.86)
      put(shells,walk(p,p.yaw,e*1.66),van?.95:.84,1.43,.08,.75,0x202231,p.yaw)
     }
    }
    const skid=braking&&Math.abs(p.speed)>5||Math.abs(v.slide)>2
    if(!reduced&&(skid||v.wear>.49))for(let i=0;i<10;i++){
     const a=(time*.76+i/10)%1,r=.07+a*.28
     const pos=walk(p,p.yaw,skid?-1.35-a*1.3:1.62-a*.48,skid?(i%2?.77:-.77):.29*Math.sin(i*44))
     put(smoke,pos,skid?.16+a*.61:.88+a*1.89,r,r,r,skid?0xb7bdca:0x444349)
    }
   }
  }
  for(const m of parts){
   m.visible=m.count>0
   if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
  }
 }
}
