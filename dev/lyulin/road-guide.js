import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp,walk,turn} from './world.js'

// One small instanced mesh, no textures. The dark edge keeps each chevron
// legible on snow and sunlit paving. Keep depth testing on behind traffic.
function chevron(){
 const positions=[],colors=[]
 function strip(half,front,back,bend,edge,centre){
  const pair=(x1,y1,x2,y2,x3,y3,c1,c2,c3)=>{
   positions.push(x1,0,y1,x2,0,y2,x3,0,y3)
   for(const c of [c1,c2,c3])colors.push(c,c,c)
  }
  for(const s of [-1,1]){
   const h=s*half
   pair(h,front-bend,0,front,0,back,edge,centre,centre)
   pair(h,front-bend,0,back,h,back-bend,edge,centre,edge)
  }
 }
 strip(1.02,.92,.16,.96,.04,.055)
 strip(.91,.77,.31,.85,.58,1.3)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return geo
}

// Place marks at fixed distances from the destination. They stay on
// the asphalt as the car moves and stop before the pedestrian segment.
export function roadGuide(scene){
 let previous,mesh
 const pose=new T.Object3D()
 return guide=>{
  if(guide===previous)return
  previous=guide
  if(!guide||guide.metres<6||guide.cue.type==='return'&&guide.cue.distance===0){
   if(mesh)mesh.visible=false
   return
  }
  if(!mesh){
   const paint=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.87,depthWrite:false,side:T.DoubleSide})
   paint.forceSinglePass=true
   mesh=new T.InstancedMesh(chevron(),paint,14)
   mesh.name='Navigation'
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false
   scene.add(mesh)
  }
  const {legs,metres,goal}=guide
  mesh.material.color.setHex(goal.field?0x4efff6:0xffd457)
  let i=0,count=0
  for(let d=(metres-3)%7+7;d<Math.min(96,metres-1);d+=7){
   while(i<legs.length&&d>legs[i].at+legs[i].length)i++
   if(i>=legs.length)break
   const leg=legs[i],ahead=legs[i+1],before=legs[i-1]
   const along=d-leg.at,left=leg.length-along
   const yaw=leg.yaw
   const start=before?turn(yaw,before.yaw)*clamp(1-along/5,0,1):0
   const end=ahead?turn(yaw,ahead.yaw)*clamp(1-left/5,0,1):0
   // Ease into the junction centre, then return to the right-hand lane.
   const side=leg.road.one?0:Math.min(2.15,leg.road.w*.23)*(1-clamp(Math.abs(start+end),0,1))
   const marker=walk(leg.from,yaw,along,side)
   pose.position.set(marker.x,.064,marker.z)
   pose.rotation.y=yaw+(start+end)*.5
   pose.scale.setScalar(Math.min(1,leg.road.w/5)*clamp((98-d)/18,.28,1))
   pose.updateMatrix()
   mesh.setMatrixAt(count++,pose.matrix)
  }
  mesh.count=count
  mesh.visible=count>0
  mesh.instanceMatrix.needsUpdate=true
 }
}
