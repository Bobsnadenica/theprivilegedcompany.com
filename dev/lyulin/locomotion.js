import {walk,run,samples} from './motion-data.js?v=human23'

// CMU body columns 0..6: lateral travel, vertical travel, pelvis yaw / roll,
// shoulder yaw / roll, trunk pitch. Limb columns 7..12: upper arm pitch,
// abduction, elbow flexion, ankle travel, rise, foot angle. One buffer per
// skeleton. Sample by ground distance, never by the animation frame count.
const size=13,{sin,cos,sqrt,atan2}=Math
const mix=(a,b,t)=>a+(b-a)*t
function ease(t){
 t=Math.max(0,Math.min(1,t))
 return t*t*(3-2*t)
}
export function sample(out,phase,sprint){
 const f=(phase-Math.floor(phase))*samples,i=Math.floor(f),frac=f-i
 for(let side=0;side<2;side++){
  const a=((i+side*samples/2)%samples)*size,b=(a+size)%(size*samples)
  for(let n=side?7:0;n<size;n++){
   const w=mix(walk[a+n],walk[b+n],frac),r=mix(run[a+n],run[b+n],frac)
   out[side*size+n]=mix(w,r,sprint)*.001
  }
 }
 return out
}

export function stridePose(legs){
 for(const leg of legs)leg.track=(leg.k??leg.side)>0?0:size
 return new Float32Array(size*2)
}

// Hold the planted shoe in world space, roll around heel and toe and
// hand back to the recorded ankle during recovery. The world can include
// stairs or a turning/leaning actor. Resolve both feet before lowering the
// pelvis so a long step cannot pull the other leg through the pavement.
export function plant(root,legs,data,phase,cycle,move,sprint,player=false,
 slope=0,jump=0,pet=0,guard=0,back=0){
 const span=player?.85:.84,sole=player?.091:.076
 const stairs=Math.min(1,Math.abs(slope)*4)
 const length=1.46+1.67*sprint
 const contact=(.722-.08*sprint)/length
 const ratio=cycle/length
 const cy=cos(root.rotation.y),sy=sin(root.rotation.y)
 const cr=cos(root.rotation.z),sr=sin(root.rotation.z)
 let ceiling=root.position.y
 for(const leg of legs){
  const k=leg.k??leg.side,j=leg.track,u=(phase+(k<0?.5:0))%1
  const flight=ease((u-contact+.03)/.124)*ease((1-u)/.138)
  const pitch=move*data[j+12]*(.83-.22*stairs)*(1-.75*back)+jump*(k>0?.12:.79)
  const s=sin(pitch),c=cos(pitch),edge=s<0?-.098:.186
  const centre=mix(.338,.283,sprint)*ratio
  const offset=u>.82?u-1:u
  // Shorten the extrapolation beyond toe-off. A fully locked ankle
  // through the whole blend would yank the pelvis down in mid-air.
  const grounded=offset<0?offset*.24:Math.min(offset,contact)+Math.max(0,offset-contact)*.27
  const locked=centre-cycle*grounded+sole*s+edge*(1-c)
  const step=mix(locked,data[j+10]*ratio,flight)
  const rest=k*(player?.047:.031)*(1-move)*(1-jump)*(1-guard)
  const forward=move*step*(1-2*back)+rest+jump*(k>0?.23:-.28)+pet*(k>0?.108:-.206)+k*.13*guard
  const x=k*(Math.abs(leg.hip.position.x)+.026-move*(.043+.021*sprint)+guard*.049)-root.position.x
  const pivot=sole*c+edge*s
  const rise=Math.max(0,sole+data[j+11]-pivot)
  const height=pivot+flight*move*(rise+.023+.097*stairs)+jump*(k>0?.3:.175)+2*forward*slope
  // Crowd rigs keep the leg in its local plane. Their hip roll still
  // lowers the unloaded side, with a neutral ankle for scripted gestures.
  leg.dx=player?cy*x-sy*forward-leg.hip.position.x*cr:0
  leg.dz=cy*forward+sy*x
  leg.y=height-leg.hip.position.x*sr
  const limit=span-.0025
  const reach=leg.y+sqrt(Math.max(0,limit*limit-leg.dz*leg.dz-leg.dx*leg.dx))
  // Smooth minimum at full extension. Avoid snapping a knee straight
  // for one frame when a heel first touches down.
  const blend=Math.max(0,.042-Math.abs(reach-ceiling))
  ceiling=Math.min(ceiling,reach)-blend*blend/.168
  leg.pitch=pitch
 }
 root.position.y=ceiling
 for(const leg of legs){
  const {hip,knee,foot,dx,dz,y,pitch}=leg
  const dy=ceiling-y,d=sqrt(dx*dx+dy*dy)
  const bend=2*Math.acos(Math.min(.999,sqrt(d*d+dz*dz)/span))
  const roll=atan2(dx,dy)
  hip.rotation.set(atan2(-dz,d)-bend*.5,0,roll-root.rotation.z,'ZXY')
  knee.rotation.x=bend
  foot.rotation.set(pitch-hip.rotation.x-bend,(leg.k??leg.side)*.098*(1-sprint)-root.rotation.y,player?-roll:0)
 }
}
