import {fitPortrait} from './faces.js?v=human23'
import {tailored} from './tailoring.js?v=human23'
import {vertices,triangles} from './portrait.js?v=real1'
import {stride} from './gait.js'
import {stridePose,sample,plant} from './locomotion.js?v=human23'
import * as T from '../wreckshift/vendor/three.module.min.js'

// One vertex-coloured skin per character. The rig is modelled at rest with +Z
// forward, so primitives can be described in the local space of each joint.
const cloth=tailored()
const {sin,cos,abs,sqrt,PI} = Math
const TAU=2*PI
const clip=(x,l=0,h=1)=>Math.max(l, Math.min(h,x))
const smooth=x=>clip(x)**2*(3-2*clip(x))
const mix=(a,b,t)=>a+(b-a)*t
const pow=(v,e)=>Math.sign(v)*abs(v)**e
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const ink=0x202235, cream=0xffefcf, white=0xfffbf3, gold=0xffbc2c
function rig(custom=false){
  const group=new T.Group(), bones=[], origins=[], xyz=[],rgb=[], boneIdx=[],weights=[],indices=[]
  const swatches=custom?new Map():null
  let tint,swatch,skinColour,isSkin
  const fabric=[]
  function skinTone(c){skinColour=c}
  const mark=()=>indices.length
  function paint(c){
    tint=new T.Color(c);isSkin=c===skinColour
    if(!custom)return
    if(!swatches.has(c))swatches.set(c,[])
    swatch=swatches.get(c)
  }
  function bone(parent,x=0,y=0,z=0){
    const b=new T.Bone()
    b.position.set(x,y,z)
    b.i=bones.length
    bones.push(b)
    origins.push(vec(x,y,z).add(parent?origins[parent.i]:vec(0,0,0)))
    ;(parent||group).add(b)
    return b
  }
  function point(j,x,y,z,shade=1,other=j,blend=0){
    const v=origins[j.i]
    const Y=v.y+y,X=v.x+x,Z=v.z+z
    const fabricWeight=skinColour&&Y<1.447&&!isSkin&&j.i!==2?1:0
    const pinch=fabricWeight&&clip(1-Math.min(abs(Y-.49),abs(Y-.2),abs(Y-1.024))/.101)
    const crease=pinch&&pinch*.0029*sin(87*Y+26*X+25*Z+sin(39*X))
    xyz.push(X+Math.sign(X)*crease,Y,Z+Math.sign(Z)*crease)
    fabric.push(fabricWeight)
    if(fabricWeight)shade*=1-.18*clip(1-abs(Y-1.4)/.09)-.14*clip(1-abs(Y-.843)/.087)
    if(swatch)swatch.push(rgb.length/3,shade)
    rgb.push(tint.r*shade,tint.g*shade,tint.b*shade)
    boneIdx.push(j.i,other.i,0,0)
    weights.push(1-blend,blend,0,0)
    return xyz.length/3-1
  }
  // Embed the reduced head directly in the existing skin. Vary bone structure
  // without moving the orbit of the eyes or opening seams at the neck.
  function portrait(head,skin,hair,seed,slight,beard){
    const base=xyz.length/3,skinTone=new T.Color(skin),shadow=skinTone.clone().multiplyScalar(.78)
    const lip=skinTone.clone().lerp(new T.Color(0x9b443c),.46)
    const stubble=skinTone.clone().lerp(new T.Color(hair),beard?.83:.28)
    const jaw=slight?-.12:.042*(seed%5-1),nose=.06*(seed%4-1)
    for(let i=0;i<vertices.length;i+=3){
      const x=vertices[i]*.0001,y=vertices[i+1]*.0001,z=vertices[i+2]*.0001
      const chin=smooth((.106-y)/.084),mouth=abs(y-.055)<.008&&abs(x)<.027&&z>.103
      const whiskers=!slight&&z>.024&&y<.036+.056*smooth((abs(x)-.017)/.06)
      const brow=y>.108&&y<.135&&abs(x)>.015&&abs(x)<.05&&z>.077
      tint=mouth?lip:whiskers?stubble:brow?shadow:skinTone
      const neck=y<.055&&z<.035
      point(head,x*(1+jaw*chin)*(neck?.87:1),y,z+Math.max(0,z-.1)*nose,1-.13*chin)
    }
    for(const i of triangles)indices.push(i+base)
  }
  function strip(a,b,n){
    for(let i=0;i<n;i++){
      const k=(i+1)%n
      indices.push(a+i,a+k,b+i,b+i,a+k,b+k)
    }
  }
  function lid(j,x,y,z,a,n,top){
    // Caps share the same bone pair and blend as the ring they close.
    // Otherwise an ankle cuff leaves its centre attached to the thigh.
    const center=point(j,x,y,z,top?1:.67,bones[boneIdx[4*a+1]],weights[4*a+1])
    for(let i=0;i<n;i++){
      const next=a+(i+1)%n
      if(top)indices.push(center,a+i,next)
      else indices.push(center,next,a+i)
    }
  }
  // Profile lines are [height, half width, half depth, depth shift,
  // lateral shift, optional blend into next joint]. A little baked occlusion
  // on the undersides keeps the silhouettes legible in shade.
  function form(j,c,x,y,z,profile,n=8,e=.85,other=j){
    paint(c)
    let previous
    for(let k=0;k<profile.length;k++){
      const [h,w,d,sz=0,sx=0,blend=0]=profile[k]
      const a=xyz.length/3
      for(let i=0;i<n;i++){
        const theta=TAU*(i+.5)/n
        point(j,x+sx+w*pow(sin(theta),e),y+h,z+sz+d*pow(cos(theta),e),.7+.3*Math.min(1,2*k/(profile.length-1)),other,blend)
      }
      if(k)strip(previous,a,n)
      else lid(j,x+sx,y+h,z+sz,a,n,false)
      previous=a
      if(k===profile.length-1)lid(j,x+sx,y+h,z+sz,a,n,true)
    }
  }
  function oval(j,c,x,y,z,w,h,d,n=6,m=3){
    const profile=[]
    for(let i=0;i<m;i++){
      const a=PI*((i+.5)/m-.5)
      profile.push([h*sin(a),w*cos(a),d*cos(a)])
    }
    form(j,c,x,y,z,profile,n,1)
  }
  function band(j,c,x,y,z,w,h,d,e=.5,n=8){
    form(j,c,x,y,z,[[-h,w,d],[h,w,d]],n,e)
  }
  function line(j,c,r,pts,n=4){
    paint(c)
    const points=pts.map(p=>vec(...p))
    let previous
    points.forEach((v,k)=>{
      const dir=points[Math.min(k+1,points.length-1)].clone().sub(points[Math.max(0,k-1)]).normalize()
      const a=vec(0,0,0).crossVectors(dir,previous||(abs(dir.z)<.95?vec(0,0,1):vec(1,0,0))).normalize()
      const b=vec(0,0,0).crossVectors(dir,a)
      previous=b.clone().negate()
      const start=xyz.length/3
      for(let i=0;i<n;i++){
        const t=i*TAU/n
        const p=v.clone().addScaledVector(a,r*cos(t)).addScaledVector(b,r*sin(t))
        point(j,p.x,p.y,p.z)
      }
      if(k)strip(start-n,start,n)
    })
  }
  // Rounded webbing swept over a set of garment contact points. The
  // surface normal rolls over the shoulder and around the far hip.
  function webbing(j,rows,leather,edge){
    const curve=new T.CatmullRomCurve3(rows.map(row=>vec(...row.slice(0,3))))
    const normals=rows.map(row=>vec(...row.slice(3)).normalize())
    const profile=[[-.023,-.003],[-.023,.002],[-.021,.004],[-.018,.004],[-.017,.003],
      [.017,.003],[.018,.004],[.021,.004],[.023,.002],[.023,-.003]]
    const stitches=[[],[]]
    const last=(rows.length-1)*2
    for(let i=0;i<=last;i++){
      const centre=curve.getPoint(i/last),along=curve.getTangent(i/last)
      const normal=normals[i>>1].clone().lerp(normals[Math.ceil(i/2)],(i%2)*.5)
      const across=along.clone().cross(normal).normalize()
      normal.crossVectors(across,along)
      const at=(u,v)=>centre.clone().addScaledVector(across,u).addScaledVector(normal,v).toArray()
      const start=xyz.length/3
      for(const [u,v] of profile){
        paint(abs(u)>.018?edge:leather)
        point(j,...at(u,v),v<0?.45:1)
      }
      if(i)strip(start-profile.length,start,profile.length)
      for(let k=0;k<2;k++)stitches[k].push(at(k?.015:-.015,.0038))
    }
    for(const seam of stitches)line(j,0xa77b55,.00094,seam,4)
  }
  // Three woven tapes are part of the same rings as the garment. This
  // keeps seams, normals and joint weights continuous at full flexion.
  function tailoredPanel(j,lower,k,colour,tape,rows){
    const cuts=[]
    for(let i=0;i<24;i++){
      const a=TAU*i/24
      if(abs(a-PI/2)>.41)cuts.push([k*a,colour])
    }
    for(const n of [-1,0,1]){
      const mid=PI/2+n*.225
      cuts.push([k*(mid-.081),colour],[k*(mid-.068),tape],[k*mid,tape],
        [k*(mid+.068),tape],[k*(mid+.081),colour])
    }
    cuts.sort((a,b)=>a[0]-b[0])
    let previous
    const count=cuts.length
    for(const [h,w,d,sz=0,sx=0,blend=0] of rows){
      const start=xyz.length/3
      for(const [a,ink] of cuts){
        paint(ink)
        const hem=ink===tape?.001:0
        const fore=cos(a),outer=k*sin(a)
        // Fuller outside seam, small crease on the inside of the elbow.
        const tuck=4*blend*(1-blend)*Math.max(0,fore)*.004
        const shade=.97-.1*Math.max(0,-outer)-.048*fore*fore
        point(j,sx+(w+hem)*sin(a),h,sz+(d+hem)*fore-tuck,shade,lower,blend)
      }
      if(previous!=null)strip(previous,start,count)
      else lid(j,sx,h,sz,start,count,false)
      previous=start
    }
    const [y,,,z=0,x=0]=rows.at(-1)
    lid(j,x,y,z,previous,count,true)
  }
  // Sweep a foot-shaped last. Narrow heel, recessed arch and raised toe.
  function trainer(j,k,rows){
    let previous
    const n=28
    for(const [height,width,length,centre,c] of rows){
      paint(c)
      const start=xyz.length/3
      for(let i=0;i<n;i++){
        const a=TAU*i/n,t=cos(a),u=sin(a)
        const arch=(1-smooth(abs(t+.27)/.48))*smooth(-k*u)
        const out=width*(1-.18*smooth(-t)-.124*arch)
        const toes=smooth((t-.53)/.47)
        point(j,out*pow(u,.74)-k*.006*toes,height+.016*toes+.008*arch,
          centre+length*pow(t,.82),.95-.17*arch)
      }
      if(previous!=null)strip(previous,start,n)
      else lid(j,0,height,centre,start,n,false)
      previous=start
    }
    const [y,,,z]=rows.at(-1)
    lid(j,0,y,z,previous,n,true)
  }
  function visor(j,points,top,under){
    for(const [i,[x,y,z]] of points.entries()){
      const offset=xyz.length/3
      for(const [dy,dz,c] of [[.003,0,top],[.003,-.09,top],[-.004,-.09,under],[-.004,0,under]]){
        paint(c)
        point(j,x,y+dy+dz*.06,z+dz)
      }
      if(i)strip(offset,offset-4,4)
    }
  }
  function finish(tick,name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('fabric',new T.Uint8BufferAttribute(fabric,1))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(boneIdx,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    g.setIndex(indices)
    g.computeVertexNormals()
    const mesh=new T.SkinnedMesh(g,cloth)
    group.add(mesh)
    group.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(bones))
    mesh.castShadow=mesh.receiveShadow=true
    mesh.boundingSphere=new T.Sphere(vec(0,.84,0),1.65)
    group.name=name
    // Reuse the same geometry, skeleton and hand attachment across lives.
    if(custom)group.userData.recolour=colours=>{
      const attr=g.attributes.color
      for(const [code,rows] of swatches){
        const c=new T.Color(colours.get(code)??code)
        for(let i=0;i<rows.length;i+=2){
          const shade=rows[i+1]
          attr.setXYZ(rows[i],c.r*shade,c.g*shade,c.b*shade)
        }
      }
      attr.needsUpdate=true
    }
    group.userData.tick=tick
    tick(0,0)
    return group
  }
  return {bone,form,oval,band,line,finish,portrait,mark,skinTone,webbing,visor,tailoredPanel,trainer}
}

// Advance phase from elapsed time, preserving the stride when the speed
// changes. Clamp gaps after a hidden tab or a distant NPC comes back into view.
function motion(seed,animal=false){
  let last=0
  const m={phase:(seed*2.39)%TAU,walk:0,run:0,air:0,action:0}
  m.update=(time,v=0,air=false,action=false)=>{
    const dt=clip(time-last,0,.1)
    last=time
    const a=1-Math.exp(-14*dt)
    m.walk=mix(m.walk,smooth(v/(animal?.85:1.02)),a)
    m.run=mix(m.run,smooth((v-1.6)/2.8),a)
    m.air=mix(m.air,air?1:0,1-Math.exp(-22*dt))
    m.action=mix(m.action,action?1:0,1-Math.exp(-9*dt))
    m.phase=(m.phase+TAU*dt*clip(v*(animal?1.8:1)/(1+.22*v),0,animal?3.5:2.38))%TAU
  }
  return m
}

// Upper-body layer shared by the player and residents. The rear hand stays
// up during a jab. Turn the shoulder before extending, then recover to guard.
function upperBody(chest,head,limbs,state){
  const {swing,guard,hand}=state
  const raised=smooth(state.surrender||0),hold=smooth(state.hold||0)
  const jolt=state.recoil>0?sin(PI*smooth(1-state.recoil/.4)):0
  const t=swing?swing.age/swing.contact:0
  const load=sin(PI*clip(t/.53))
  const punch=swing?smooth((t-.24)/.76)*(1-smooth((swing.age-swing.contact)/.22)):0
  const turn=hand*(load*.17-punch*.46)
  chest.rotation.x+=guard*.08+.14*punch-.24*jolt+.05*raised
  chest.rotation.y+=turn+.12*jolt
  chest.rotation.z+=hand*(.085*punch-.12*jolt)
  head.rotation.x+=.092*guard-.39*jolt+.13*raised
  head.rotation.y-=turn*.72
  for(const limb of limbs){
    const {arm,elbow,bag}=limb,k=limb.k??limb.side
    if(bag){
      bag.rotation.x=-chest.rotation.x-arm.rotation.x-elbow.rotation.x
      continue
    }
    const active=k===hand,extend=active?punch:0
    const weight=guard
    arm.rotation.x=mix(arm.rotation.x,-.77+load*(active?.42:-.09)-.8*extend-.18*jolt,weight)
    arm.rotation.y=k*(.28*guard-.18*extend)
    arm.rotation.z=mix(arm.rotation.z,k*(.28-.21*extend),weight)
    elbow.rotation.x=mix(elbow.rotation.x,-1.98+1.86*extend,weight)
    if(raised||hold){
      const blend=Math.max(raised,hold),stop=hold&&k<0
      arm.rotation.x=mix(arm.rotation.x,raised?-1.52:stop?-1.26:-.49,blend)
      arm.rotation.z=mix(arm.rotation.z,k*(raised?1.19:stop?.16:.36),blend)
      arm.rotation.y=stop?-.08*hold:.21*k*hold
      elbow.rotation.x=mix(elbow.rotation.x,raised?-1.72:stop?-.74:-2.28,blend)
    }
    if(limb.hand){
      limb.hand.rotation.x=mix(limb.hand.rotation.x,-.29,guard)
      limb.hand.scale.set(1+.17*guard,1-.14*guard,1+.06*guard)
      limb.fingers.rotation.z=mix(limb.fingers.rotation.z,-k*1.52,guard)
      limb.tips.rotation.z=mix(limb.tips.rotation.z,-k*1.36,guard)
    }
  }
}

// Both sides use the same skeleton. Lift the leading knee over the sill
// before bringing the back foot in and straightening under the roof.
function overFence(root,spine,head,joints,t){
  const plant=smooth(t/.32)*(1-smooth((t-.58)/.32))
  root.position.y-=.11*plant
  spine.rotation.x=mix(spine.rotation.x,.81,plant)
  spine.rotation.z-=.19*plant
  head.rotation.x-=.33*plant
  for(const {k,hip,knee,foot,arm,elbow} of joints){
    const lift=sin(PI*smooth((t-(k>0?.02:.17))/.81))
    hip.rotation.x=mix(hip.rotation.x,k>0?-1.98:-1.43,lift)
    hip.rotation.z+=k*.38*lift
    knee.rotation.x=mix(knee.rotation.x,1.94,lift)
    foot.rotation.x=mix(foot.rotation.x,.44,lift)
    arm.rotation.x=mix(arm.rotation.x,-1.18+1.69*t,plant)
    arm.rotation.z=mix(arm.rotation.z,k*.21,plant)
    elbow.rotation.x=mix(elbow.rotation.x,-.4,plant)
  }
}

// Match the investigator's two-link legs and arms to the pedal circle and
// rotating handlebar. The wheels, pedals and rider use one crank angle.
function cyclePose(root,spine,head,joints,b,air,landing){
  const mount=smooth(b.age/.28),steer=b.turn*(.45-.022*b.speed)
  const crouch=.09*landing+.045*Number(air)
  root.position.set((1-mount)*.18,1.005-crouch+.062*(1-mount)+.011*cos(2*b.crank),0)
  root.rotation.set(0,0,0)
  spine.rotation.set(.49+.009*b.speed-.21*b.lift+crouch*1.6,steer*.29,-b.lean*.36)
  head.rotation.set(-spine.rotation.x*.76,steer*.6,0)
  for(const {k,hip,knee,foot,arm,elbow,hand} of joints){
    const z=k*.159*sin(b.crank)-.049,drop=root.position.y-.422-k*.159*cos(b.crank)
    const bend=2*Math.acos(clip(Math.hypot(drop,z)/.85,0,.998))
    hip.rotation.set(Math.atan2(-z,drop)-bend*.5,0,k*.068+(k<0?-.92*(1-mount):0))
    knee.rotation.x=bend
    foot.rotation.set(-hip.rotation.x-bend,.02*k,-hip.rotation.z)
    const down=root.position.y+.026+.433*cos(spine.rotation.x)-1.046
    const front=.429-k*.234*sin(steer)-.433*sin(spine.rotation.x)
    const flex=-Math.acos(clip((front*front+down*down-.309**2-.244**2)/(2*.309*.244),-.99,.99))
    arm.rotation.set(Math.atan2(-front,down)-Math.atan2(.244*sin(flex),.309+.244*cos(flex))-spine.rotation.x,0,k*.23)
    elbow.rotation.x=flex
    hand.rotation.set(-.6,0,0)
  }
}

function atCar(root,spine,head,joints,action){
  const {side,tug=0,drag=0,reach=0,load=0,blow=0,pull=0,seat=0,slide=0,door=0}=action
  const duck=sin(PI*seat)
  root.position.y-=.14*tug+.10*load+.035*blow+.08*pull
  root.position.y=mix(root.position.y,.518,seat)-.054*duck
  root.position.x*=1-seat
  root.rotation.y*=1-seat;root.rotation.z*=1-seat
  spine.rotation.x+=tug*(.88-1.28*drag)+.53*reach+.12*load+.22*blow+.48*pull+.88*duck+.045*seat
  spine.rotation.y+=side*(.42*blow-.52*load+.11*reach-.17*pull)
  spine.rotation.z+=side*(.28*duck-.09*pull)
  head.rotation.x+=.24*reach+.16*load+.19*duck-.12*blow
  head.rotation.y-=.61*spine.rotation.y
  const bend=2*Math.acos(clip((root.position.y-.091)/.85))
  for(const {k,hip,knee,foot,arm,elbow,hand,fingers,tips} of joints){
    const near=k===-side
    // The leg nearest the centre console swings in first. Keep both
    // ankles forward in the footwell with the heels above the floor pan.
    const outer=k===side
    const step=outer?smooth((seat-.264)/.56):smooth((seat+.053*door)/.47)
    const folding=sin(PI*step)
    const weight=clip(load+blow+pull+door+seat)
    const bendWeight=weight*(1-step)
    const thigh=mix(hip.rotation.x,-bend*.5,bendWeight)
    const shin=mix(knee.rotation.x,bend,bendWeight)
    hip.rotation.set(mix(thigh,-1.855,step)-.44*folding,
      mix(hip.rotation.y,0,weight)+side*(outer?.32:-.24)*folding,
      mix(hip.rotation.z,k*.061,weight)+k*.13*folding,'YXZ')
    knee.rotation.x=mix(shin,.93,step)+(outer?1.06:.45)*folding
    const flat=mix(mix(foot.rotation.x,-bend*.5,bendWeight),.701,step)
    foot.rotation.set(mix(flat,-hip.rotation.x-knee.rotation.x,.81*folding),
      mix(foot.rotation.y,k*.034,weight),foot.rotation.z*(1-weight))
    const lift=reach*(near?.85:1)
    if(lift)arm.rotation.x=mix(arm.rotation.x,-1.36-.4*smooth((action.t-.29)/.42),lift)
    arm.rotation.z+=k*(.16*lift+.37*duck)
    elbow.rotation.x-=.33*lift
    if(near){
      arm.rotation.x+=.48*load-1.68*blow-1.12*pull
      arm.rotation.z+=k*(.72*load+.11*blow+.28*pull)
      elbow.rotation.x+=-1.98*load-.09*blow-.13*pull
      hand.rotation.x-=.21*(load+blow)
      fingers.rotation.z=tips.rotation.z=-k*1.53*clip(load+blow)
    }else{
      arm.rotation.x-=.54*load+.39*pull+1.26*door
      elbow.rotation.x-=1.56*load+.71*blow+.57*door
      arm.rotation.z+=k*.36*door
    }
    if(tug){
      arm.rotation.x=mix(arm.rotation.x,-1.16-.46*drag,tug)
      arm.rotation.z=mix(arm.rotation.z,k*.23,tug)
      elbow.rotation.x=mix(elbow.rotation.x,-.18-1.15*drag,tug)
      hip.rotation.x+=k*side*.23*tug
    }
    if(near){
      // Bend the leading arm to brace on the dash as the pelvis turns.
      arm.rotation.x=mix(arm.rotation.x,-.92,duck)
      elbow.rotation.x=mix(elbow.rotation.x,-1.33,duck)
    }
    arm.rotation.x=mix(arm.rotation.x,-.89,slide)
    arm.rotation.z=mix(arm.rotation.z,-k*.078,slide)
    elbow.rotation.x=mix(elbow.rotation.x,-1.18,slide)
    hand.rotation.x=mix(hand.rotation.x,.16,slide)
  }
}

// Pose the body around its pelvis. A handful of contact spheres at the
// joints support the animated body on the ground, including bent knees,
// elbows and the carried bag. Only a falling character pays this cost.
// Bounded angular response about the authored fall pose. The floor
// contact gives the limbs a second, smaller impulse. Evaluate analytically
// so a distant rig can skip frames without spiking when it returns.
export function recoil(age,land,power,freq){
 const impulse=t=>t<=0||t>1.3?0:Math.sin(freq*t)*Math.exp(-5*t)
 return Math.min(1,Math.max(0,power))*(impulse(age)-.74*impulse(age-land))
}
function stumble(hit,model,root,chest,head,legs,scale){
  const {age,power,land,side,forward,rise}=hit
  const ease=(a,b)=>Number.isFinite(a)?smooth((age-a)/(b-a)):0
  const fold=ease(.01,.18)
  const impact=ease(0,land),brace=ease(land-.19,land+.15)
  const roll=ease(land-.21,land+.54)
  const tuck=ease(rise-.23,rise+.27),push=ease(rise+.1,rise+.56)
  const stand=ease(rise+.46,rise+1.12)
  const jolt=sin(PI*ease(land,land+.28))
  const reach=fold*(1-stand),body=impact*(1-push)
  const crouch=tuck*(1-stand)
  root.rotation.set(
    forward*body*(1.46+.085*jolt),
    side*(roll*1.35+.47*power*sin(PI*roll))*(1-push),
    side*(.29*sin(impact*PI)+.12*body)
  )
  chest.rotation.set(.21*reach+.46*crouch-.14*body,side*(.32*body-.15*crouch),-.12*side*reach)
  head.rotation.set(forward*reach*.19-.27*crouch,side*.36*body,.11*reach)
  head.rotation.x+=.21*forward*recoil(age,land,power,14)
  chest.rotation.z+=.17*side*recoil(age,land,power,9)
  for(const limb of legs){
    const {hip,knee,foot,arm,elbow,bag}=limb
    const k=limb.k??limb.side,high=k===side,crumple=fold*(1-tuck)
    const thigh=crumple*(high?-.83:-.29)+crouch*(high?-1.35:-.42)
    const bend=crumple*(high?1.26:.96)+crouch*(high?2.16:2.18)
    hip.rotation.x=mix(hip.rotation.x,thigh,reach)
    knee.rotation.x=mix(knee.rotation.x,bend,reach)
    foot.rotation.x=mix(foot.rotation.x,high?-thigh-bend:.25,reach)
    arm.rotation.set(mix(arm.rotation.x,-1.23+.62*brace-.76*crouch,reach),0,
      k*(.12+reach*(.85-.73*brace)+crouch*.18))
    const kick=recoil(age,land,power,high?13:10.4),swing=recoil(age,land,power,high?17:12)
    hip.rotation.x+=forward*.53*kick
    knee.rotation.x=Math.max(0,Math.min(2.28,knee.rotation.x-.74*kick))
    arm.rotation.z+=k*.6*swing
    elbow.rotation.x-=reach*(.34+.49*brace)+.41*swing
    if(bag){
      bag.rotation.x=-chest.rotation.x-arm.rotation.x-elbow.rotation.x-.29*forward*body
      bag.rotation.z=-arm.rotation.z
    }
  }
  const standing=root.position.y
  root.position.y=0
  model.updateMatrixWorld(true)
  let floor=.134
  const touch=(joint,y,z,r)=>{
    const m=joint.matrixWorld.elements
    floor=Math.max(floor,r-(m[13]+m[5]*y+m[9]*z)/scale)
  }
  touch(head,.135,0,.129)
  touch(chest,.34,0,.148)
  for(const {knee,foot,arm,elbow,bag} of legs){
    touch(knee,0,0,.067)
    touch(foot,-.038,.169,.045)
    touch(foot,-.038,-.071,.045)
    touch(arm,0,0,.072)
    touch(elbow,0,0,.066)
    touch(elbow,-.342,0,.05)
    if(bag)touch(bag,-.327,0,.158)
  }
  const flight=.899+hit.lift*age-4.905*age*age
  root.position.y=mix(Math.max(flight,floor+.054*jolt),standing,stand)
}

// Shared phone geometry, created only for a recording witness. The origin is
// the grip, so aiming the lens never shifts the handset away from the fingers.
let handset
function phoneGeometry(){
  if(handset)return handset
  const cube=new T.BoxGeometry(),v=cube.attributes.position,xyz=[],rgb=[],indices=[]
  function part(color,x,y,z,w,h,d){
    const c=new T.Color(color),base=xyz.length/3
    for(let i=0;i<v.count;i++){
      xyz.push(x+w*v.getX(i),y+h*v.getY(i),z+d*v.getZ(i))
      rgb.push(c.r,c.g,c.b)
    }
    for(const i of cube.index.array)indices.push(i+base)
  }
  part(0xbe5428,0,.043,0,.086,.165,.016)
  part(0x192331,0,.043,.009,.08,.157,.005)
  part(0x7dc7d7,0,.043,-.009,.08,.157,.004)
  part(0x070b11,-.016,.093,.014,.042,.053,.006)
  for(const [x,y] of [[-.026,.105],[-.026,.082],[-.006,.094]]){
    part(0x69899d,x,y,.018,.016,.016,.004)
    part(0x132339,x,y,.021,.01,.01,.003)
  }
  part(0xff3529,.024,.104,.013,.008,.008,.004)
  handset=new T.BufferGeometry()
  handset.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  handset.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  handset.setIndex(indices)
  handset.computeVertexNormals()
  return handset
}
function recordingPhone(palm,side,material){
  const prop=new T.Mesh(phoneGeometry(),material)
  prop.name='Recording phone'
  prop.position.set(-side*.025,-.014,.018)
  palm.add(prop)
  const aim=new T.Quaternion(),angle=new T.Euler()
  return (amount,time)=>{
    prop.visible=amount>.02
    if(!prop.visible)return
    // Compensate for gait, torso sway and the raising elbow, leaving
    // the camera upright as the character turns to follow the player.
    prop.quaternion.identity()
    for(let b=palm;b?.isBone;b=b.parent)prop.quaternion.premultiply(b.quaternion)
    aim.setFromEuler(angle.set(.16*(1-amount)-.05,-.13,.025*sin(time*3)))
    prop.quaternion.invert().multiply(aim)
  }
}

// Neighbours share the player's skin builder, but have adult proportions,
// individually tailored clothes and a weight-bearing, distance-driven gait.
function resident(seed,shopping,officer,role){
  const {bone,form,oval,band,line,finish,portrait,mark,skinTone}=rig()
  let s=(seed*1247+723)>>>0
  function pick(...options){
    s=(Math.imul(s,1664525)+1013904223)>>>0
    return options[Math.floor(options.length*s/4294967296)]
  }
  const shade=(c,k)=>new T.Color(c).multiplyScalar(k)
  const skinVariant=pick(0,1,2,3,4)
  const grandpa=role==='grandpa',mother=role==='mother',granny=role==='granny'
  const cut=officer?5:granny?0:seed%7,style=officer||grandpa||granny?1:seed%5
  const slight=granny||mother||(!grandpa&&!officer&&role!=='owner'&&(cut===2||cut===4||cut===6))
  const appearance=granny?10:mother?8:slight?8+(seed%2):grandpa?7:role==='owner'?1:1+seed%6
  const skin=appearance===6?0x9b624a:appearance===9?0xad775c:[0xdba788,0xd19675,0xc58a6e,0xc3886c,0xcf9674][skinVariant]
  skinTone(skin)
  const hair=grandpa||granny?0xd4d0c3:mother?0x81706a:pick(0x51332a,0x29232a,0x763825,0x302320,0xc58b45,0x403436,0xb7b2ac)
  let coat=pick(0x326e6c,0xcc8b38,0x475573,0xbd4542,0xdfc79c,0x754764,0x30546c,0xab553d,0x647552)
  if(shopping)coat=[0xc48736,0x336d73,0x834354][Math.floor(seed/6)%3]
  if(officer)coat=0x203758
  if(grandpa)coat=0xb76131
  if(mother)coat=0x9c4052
  if(granny)coat=0x6e365d
  if(role==='owner')coat=0x385b88
  const denim=officer?0x182940:mother?0x38334a:pick(0x42617a,0x343546,0x443738,0x243144,0x4e5153,0x786952)
  const trim=officer?0x152744:pick(0xefe9dd,0x8c3641,0x213748,0xd3a255)
  const leather=pick(0x663b28,0x303743,0x463030)
  const width=slight ? .915 : pick(.98,1.05,1.09)
  const scale=grandpa?.986:slight?pick(.905,.93,.97,.99):pick(.959,.99,1.015,1.05)
  const shoulder=.196*width, hipWidth=slight ? .089 : .093
  const shoes=officer?ink:style===0?leather:pick(0xb7b5af,ink,0xb7a58d,leather)
  const root=bone(null,0,.903,0),chest=bone(root,0,.035),head=bone(chest,0,.534,.019)
  const eyes=bone(head,0,.12)
  const legs=[]
  const long=style===0,athletic=style===3
  const hem=long?-.111:-.026
  const body=[
    [hem,long?.214:.193,long?.163:.145,-.005,0,.88],[.025,.196,.146,-.004,0,.76],[.049,.19,.133,.003,0,.68],[.067,.193,.142,.004,0,.59],[.154,slight?.15:.172,.116],
    [.244,.176,.126],[.332,.194,.134,.004],[.407,.204,.123,-.003],[.451,.193,.103],[.474,.136,.092],[.497,.082,.084]
  ].map(([h,x,...rest])=>[h,x*width,...rest])
  form(chest,coat,0,0,0,body,14,.91,root)
  form(root,denim,0,0,0,[[-.081,.147,.097,-.02],[-.016,.164,.114,-.013],[.111,.139,.09]],10)
  if(officer){
    // Navy duty uniform, fluorescent vest, reflective bands, radio and belt.
    form(chest,0xd4e749,0,0,0,[[.089,.192,.141],[.19,.175,.136],[.35,.206,.149],[.445,.182,.123],[.474,.136,.105]],12,.66)
    for(const y of [.158,.212])band(chest,0xe9f3f5,0,y,0,.18,.015,.142,.66,12)
    for(const k of [-1,1]){
      band(chest,0xf0f6ff,k*.119,.39,0,.022,.079,.141)
      band(chest,0x1b3555,0,.312,k*.147,.133,.046,.01)
      for(let i=-4;i<=4;i++)band(chest,white,i*.026,.312+(i%2?.014:-.014),k*.158,.012,.013,.003)
      band(chest,ink,k*.166,.06,0,.052,.059,.068)
    }
    band(chest,ink,0,.057,0,.204,.027,.154,.72)
    band(chest,ink,.105,.387,.135,.041,.06,.025)
    line(chest,ink,.006,[[.122,.41,.154],[.14,.522,.14]])
    band(chest,0xe0b859,-.052,.398,.14,.023,.027,.007)
  }else if(style===0||style===2){
    form(chest,cream,0,0,.105,[[.203,.024,.021,.009],[.343,.052,.022,.006],[.433,.064,.02,-.005],[.487,.073,.02,-.034]])
    for(const k of [-1,1]){
      line(chest,shade(coat,.6),.016,[[k*.08,.466,.079],[k*.095,.401,.103],[k*.015,.202,.121],[k*.012,.082,.122]])
      line(chest,shade(coat,.6),.008,[[k*.133,.116,.085],[k*.076,.091,.114]])
    }
    for(let i=0;i<3;i++)oval(chest,leather,0,.2-i*.057,.125,.01,.01,.005,4,2)
  }else if(athletic){
    form(chest,shade(coat,.85),0,0,-.074,[[.306,.083,.061,-.024],[.441,.165,.117],[.503,.139,.108]])
    for(const k of [-1,1])line(chest,cream,.005,[[k*.049,.477,.082],[k*.053,.404,.119],[k*.044,.34,.134]])
    line(chest,shade(coat,.66),.006,[[-.134,.099,.085],[-.076,.164,.108],[.076,.164,.108],[.134,.099,.085]])
  }else{
    band(chest,shade(coat,.76),0,-.006,-.003,.199*width,.021,.152,.88,14)
    form(chest,shade(coat,.66),0,0,0,[[.448,.143,.091],[.48,.105,.094],[.502,.1,.093],[.519,.094,.085],[.523,.084,.082]],18)
    if(style===1){
      form(chest,shade(coat,.88),0,0,0,[[.207,.182*width,.127],[.256,.183*width,.131],[.329,.198*width,.14,.003]],14,.91)
      for(const y of [.253,.304])band(chest,trim,0,y,.003,(y>.27?.198:.187)*width,.003,y>.27?.142:.135,.91,14)
    }
    else{
      form(chest,trim,0,.48,0,[[-.05,.113,.121],[-.022,.15,.142],[.023,.124,.116],[.044,.103,.101]])
      form(chest,trim,.082,.367,.122,[[-.133,.041,.013],[-.038,.052,.019],[.034,.049,.021],[.104,.044,.024,-.027]],8,.61)
      for(const k of [-1,1])line(chest,shade(trim,.66),.003,[[.082+k*.022,.238,.132],[.082+k*.029,.314,.141],[.082+k*.022,.444,.12]])
    }
  }

  if(mother){
    // A linen apron, burgundy binding and fine metal frames.
    const linen=0xf5dfb6,edge=0x91334a
    form(chest,linen,0,0,.135,[[-.094,.171,.041],[.103,.139,.032],[.36,.108,.021]],10,.63)
    for(const k of [-1,1]){
      line(chest,linen,.016,[[k*.083,.33,.15],[k*.127,.445,.113],[k*.108,.48,.001]])
      line(head,0x473731,.0021,[[0,.121,.113],[k*.013,.132,.113],[k*.058,.135,.11],[k*.07,.117,.103],[k*.06,.097,.106],[k*.022,.095,.113],[k*.013,.132,.113]])
      line(head,0x473731,.0021,[[k*.068,.123,.103],[k*.091,.126,-.019]])
    }
    for(const y of [.054,.074])line(chest,edge,.006,[[-.148,y,.143],[0,y,.178],[.148,y,.143]])
  }
  const tiny=[]
  const faceStart=mark()
  form(chest,skin,0,0,0,[[.448,.072,.077],[.52,.053,.054,.001],[.558,.049,.05,.007]])
  portrait(head,skin,hair,seed,slight,cut===1&&!grandpa)
  line(head,0x793f35,.0016,[[-.024,.055,.107],[-.012,.054,.115],[0,.053,.117],[.012,.054,.115],[.024,.055,.107]])
  const brows=shade(hair,.58),iris=seed%2?0x362622:0x355257
  for(const k of [-1,1]){
    line(head,brows,slight?.0034:.0045,[[k*.014,.139,.108],[k*.034,.143,.102],[k*.045,.142,.097],[k*.058,.135,.086]])
    oval(eyes,0xf2e5d7,.032*k,0,.088,.0165,.0085,.009,10,5)
    oval(eyes,iris,.032*k,0,.096,.006,.006,.0028)
    oval(eyes,0x1e1b19,.032*k,0,.098,.0033,.0036,.0014,6,3)
    line(eyes,brows,.0015,[[k*.017,.001,.095],[k*.03,.006,.096],[k*.041,.005,.094],[k*.048,.001,.092]])
    if(cut===3&&!grandpa&&!granny&&!mother){
      band(head,ink,k*.036,.12,.105,.032,.019,.006)
      line(head,ink,.003,[[0,.126,.112],[k*.068,.125,.103],[k*.086,.122,-.012]])
    }
  }
  // Sweep from the nape over the crown, with shorter sides above the ears.
  const part=seed%2?1:-1
  form(head,hair,0,0,0,[[cut===4?-.024:.063,.056,.046,-.059],[.131,.083,.073,-.044],
    [.163,.088,.1,-.017],[.189,.085,.112,-.007],[.217,.076,.101,-.008,.004*part],
    [.241,.057,.077,-.012,.008*part],[.254,.022,.04,-.013,.011*part]],16,.92)
  for(const k of [-1,1]){
    form(head,hair,k*.07,0,.042,[[.109,.007,.012],[.153,.014,.026],[.19,.01,.025]],8)
    if(cut!==5&&!grandpa)for(let i=0;i<3;i++){
      const d=i*.008
      line(head,shade(hair,.87+.11*i),.006,[[k*(.077-d),.15+d,.048+d],[k*(.061-d),.184+d,.079+d/2],
        [k*.038,.211+d,.092-d/2],[part*.019,.24+d/2,.055-d]])
    }
  }
  const faceEnd=mark()
  if(granny){
    oval(head,hair,0,.238,-.107,.078,.073,.08,12,6)
    oval(chest,0x38857e,0,.456,0,.167,.074,.15,12,6)
    for(const k of [-1,1]){
      line(head,0x553532,.005,[[0,.121,.113],[k*.014,.134,.114],[k*.055,.136,.111],[k*.073,.116,.102],[k*.057,.094,.108],[k*.022,.095,.113],[k*.014,.134,.114]])
      line(head,0x553532,.004,[[k*.068,.123,.103],[k*.093,.126,-.019]])
      oval(head,0xf3cb82,k*.091,.066,-.009,.01,.015,.01)
      line(chest,0x4c9586,.032,[[k*.111,.445,.11],[k*.037,.381,.151],[k*.065,.257,.153]])
    }
    for(let i=0;i<4;i++)oval(chest,0xd1a984,0,.045+i*.058,.151,.012,.012,.007)
  }else if(grandpa){
    // Wool flat cap, reading glasses, silver moustache and a zipped cardigan.
    oval(head,0x483e35,0,.228,.003,.102,.049,.127,14,5)
    band(head,0x332d28,0,.197,.066,.094,.009,.087,.94,14)
    band(head,0x483e35,0,.194,-.002,.094,.011,.11,.95,14)
    for(const k of [-1,1]){
      oval(head,hair,k*.017,.066,.111,.022,.009,.008)
      line(head,0xdac099,.0025,[[0,.122,.113],[k*.012,.121,.114],[k*.019,.129,.114],[k*.049,.13,.111],[k*.062,.121,.104],[k*.05,.104,.11],[k*.023,.102,.114],[k*.012,.121,.114]])
      line(head,0xad8a65,.003,[[k*.06,.121,.104],[k*.085,.129,-.01]])
    }
    line(chest,0xffe6bc,.006,[[0,.046,.151],[0,.24,.143],[0,.42,.13]])
  }else if(cut===5){
    form(head,trim,0,0,0,[[.167,.092,.113],[.22,.092,.111],[.254,.069,.088],[.268,.037,.052]],14)
    band(head,trim,0,.18,.106,.094,.008,.073)
    if(officer){
      band(head,0x89bcea,0,.195,0,.095,.009,.116,.94)
      oval(head,gold,0,.219,.119,.021,.025,.008)
    }
  }else if(slight){
    if(cut===2){
      oval(head,hair,0,.17,-.118,.052,.048,.045)
      form(head,hair,0,0,-.143,[[-.08,.028,.032,-.041],[.03,.044,.045,-.032],[.161,.04,.035]])
    }else if(cut===4){
      for(const k of [-1,1])form(head,0x44332e,k*.069,0,-.041,[[-.062,.026,.046,-.016],[-.027,.034,.062],[.057,.029,.078],[.139,.027,.077],[.18,.019,.066,0,-k*.009],[.22,.012,.038,0,-k*.029]],10,.91)
    }else oval(head,0x44332e,0,.218,-.089,.066,.059,.063,12,6)
  }
  for(const side of [-1,1]){
    const hip=bone(root,side*hipWidth),knee=bone(hip,0,-.42),foot=bone(knee,0,-.42)
    const arm=bone(chest,side*shoulder,.417),elbow=bone(arm,0,-.3)
    const bag=shopping&&side===1?bone(elbow,.014,-.34,.005):null
    legs.push({side,hip,knee,foot,arm,elbow,bag})
    // A continuous trouser and sleeve, with fewer caps than separate limb
    // meshes. At street distance the highest contrast cue is the silhouette.
    form(hip,denim,0,0,0,[
      [-.817,.049,.054,0,0,1],[-.767,.057,.061,.003,0,1],[-.738,.049,.057,-.004,0,1],
      [-.681,.055,.065,-.01,0,1],[-.581,.066,.074,-.014,0,1],[-.492,.063,.071,-.004,0,1],
      [-.455,.061,.071,.003,0,.81],[-.418,.064,.076,.008,0,.46],[-.368,.063,.072,.005],
      [-.268,.073,.086,.005],[-.127,.086,.103,-.002],[.026,.088,.111,-.009]],10,.94,knee)
    band(knee,shade(denim,1.23),0,-.374,0,.055,.013,.056)
    band(foot,long?ink:0x928e87,0,-.06,.046,.071,.016,.143,.57)
    form(foot,shoes,0,0,0,[[-.047,.07,.143,.046],[-.01,.066,.135,.04],[.026,.06,.077,.003],[.058,.053,.061]])
    const lace=mark()
    line(foot,long?leather:trim,.006,[[side*.065,-.026,.119],[side*.062,.009,.03],[side*.057,-.009,-.058]])
    for(let j=0;j<4;j++)line(foot,long?leather:trim,.0035,[[-.029,.026-.01*j,.068+.018*j],[0,.032-.01*j,.074+.018*j],[.029,.021-.01*j,.079+.018*j]],5)
    tiny.push([lace,mark()])
    form(arm,coat,0,0,0,[
      [-.57,.039,.043,0,0,1],[-.527,.048,.052,0,0,1],[-.512,.044,.049,.003,0,1],
      [-.409,.057,.063,.005,0,1],[-.358,.058,.063,-.002,0,1],[-.331,.055,.062,-.004,0,.85],
      [-.3,.056,.064,-.004,0,.5],[-.268,.056,.063,0,0,.09],[-.208,.058,.066,.002],
      [-.118,.069,.074,.002],[-.062,.072,.078],[-.014,.074,.081,0,-side*.006],
      [.014,.068,.074,0,-side*.015],[.035,.056,.061,0,-side*.026],[.053,.032,.039,0,-side*.041]],9,.95,elbow)
    band(elbow,athletic?trim:shade(coat,.71),0,-.258,0,.046,.017,.048)
    if(officer){
      band(arm,0x284b84,side*.063,-.11,0,.017,.041,.042)
      band(arm,0xffcf6b,side*.079,-.11,0,.003,.022,.024)
      band(elbow,0xaec6d4,0,-.2,0,.051,.011,.054,.84)
    }
    if(athletic)line(arm,trim,.01,[[side*.04,.024,0],[side*.069,-.078,0],[side*.056,-.274,0]])
    // The fingers, thumb and handset all follow the same palm joint.
    const palm=bone(elbow,0,-.335,.007)
    legs.at(-1).palm=palm
    form(palm,skin,0,0,0,[[-.035,.022,.032],[-.012,.024,.041],[.03,.024,.039],[.077,.026,.025]],8)
    const fingers=mark()
    for(let i=0;i<4;i++){
      const z=.028-i*.018,r=.0096-i*.00047
      // Arched fingers finish over the edge of the phone, in palm space.
      const tip=[-side*.036,-.055+i*.0035,z+.013]
      line(palm,skin,r,[[side*.004,-.018,z],[-side*.004,-.048+i*.002,z+.004],[-side*.021,-.063+i*.003,z+.009],tip],7)
      oval(palm,skin,...tip,r*.92,r*.92,r*.92,6,3)
    }
    oval(palm,skin,-side*.018,.006,.033,.014,.028,.015)
    tiny.push([fingers,mark()])
    if(bag){
      // A loaded fabric tote, held by both handles, with bread and fresh produce.
      const cloth=pick(0xe5cc98,0xb75d38,0x607a4e,0xe6dcc0)
      for(const k of [-1,1])line(bag,leather,.009,[[k*.073,-.147,-.092],[k*.016,-.016,-.042],[k*.016,-.016,.042],[k*.073,-.147,.092]])
      form(bag,cloth,0,0,0,[[-.431,.081,.139],[-.405,.096,.158],[-.22,.094,.163],[-.134,.083,.165]],8,.43)
      band(bag,shade(cloth,.63),0,-.167,0,.092,.008,.168)
      form(bag,0xe4a45d,0,0,-.094,[[-.146,.041,.045],[.004,.041,.046,-.057],[.035,.029,.036,-.065],[.05,.017,.017,-.071]])
      for(const k of [-1,1]){
        oval(bag,k<0?0x527f38:0x7da64f,k*.039,-.093,.107,.041,.074,.053)
        oval(bag,k>0?0xcf4621:0xef8d21,k*.035,-.128,.01,.04,.045,.043)
      }
    }
  }
  if(!officer&&!shopping&&seed%3===0){
    line(chest,leather,.016,[[-.137,.465,.074],[-.109,.395,.12],[-.068,.339,.15],[-.021,.271,.154],[.054,.185,.141],[.111,.132,.149],[.164,.082,.092],[.131,.16,-.079],[-.068,.392,-.118],[-.137,.457,-.062],[-.137,.465,.053]])
    band(chest,leather,.14,.054,.111,.094,.087,.054)
    band(chest,shade(leather,1.3),.14,.087,.119,.099,.044,.056)
    band(chest,0xe0ba69,.14,.045,.174,.017,.012,.007)
  }
  const track=stridePose(legs)
  let film,record=0
  const temperament=pick(.93,1,1.055),age=grandpa||hair===0xb7b2ac
  let phase=seed*.531%1,last=0,walk=0,pace=0,look=0,talk=0
  function tick(time,speed=0,air=false,chat=false,gaze=0,hit=null,fight=null,part=null,witness=false){
    const t=time+seed*3.2,dt=clip(time-last,0,.1)
    last=time
    const a=1-Math.exp(-dt*11)
    pace=mix(pace,clip(speed/scale,0,3.8),a)
    walk=mix(walk,smooth(speed/.78),a)
    if(walk<.0001)walk=0
    look=mix(look,gaze,1-Math.exp(-dt*4))
    talk=mix(talk,chat?1:0,1-Math.exp(-dt*5))
    const cycle=clip((.93+.37*pace)*temperament,1.04,2.52)
    phase=(phase+dt*speed/(scale*cycle))%1
    const p=phase*TAU,sway=sin(p),run=smooth((pace-1.6)/1.9)
    const m=walk?sample(track,phase,run):track,rest=1-walk
    const amplitude=walk*(age?.78:shopping?.85:temperament)
    // Let the shoulders follow a sustained look after the head turns.
    // Avoid overriding aimed interactions or a character already falling.
    const facing=hit||fight||part||witness?0:look*(.28-.14*walk)
    const lean=rest*(.013*sin(t*.71)+.011*sin(1.34*t))
    root.position.y=.906+.003*sin(2*t)+walk*(-.024+run*.016+m[1])
    root.position.x=m[0]*amplitude+lean
    root.rotation.set(0,m[2]*amplitude+.34*facing,.62*m[3]*amplitude)
    chest.rotation.set(.046+(age?.076:0)+walk*(.116+m[6]*.7)+.009*sin(2*t),
      m[4]*amplitude-root.rotation.y+.05*talk*sin(t*3)+facing,m[5]*amplitude-root.rotation.z+.57*lean+(shopping?.022:0))
    head.rotation.set(-chest.rotation.x*.63+.019*sin(2*t)+talk*.053*sin(t*5),
      look-facing-.73*m[4]*amplitude+.105*sin(.83*t),.019*sin(1.7*t)-m[5]*amplitude*.76)
    plant(root,legs,m,phase,cycle,walk,run)
    eyes.scale.y=1-.92*Math.max(0,1-abs(t%3.73-1.74)/.086)
    for(const {side,track:j,arm,elbow,bag,palm} of legs){
      palm.rotation.set(-.065+walk*.095*sin(p-.32)*side,side*.074,side*.035*sin(t*1.41))
      // Give a speaker a lead hand, a response, and gaps between phrases.
      const lead=side===(shopping||seed%2?-1:1)
      const beat=.5+.5*sin(t*(2.33+.13*(seed%4))+side+.36*sin(t*1.5))
      const speaking=bag?0:talk*(lead?.38+.59*beat:.43*beat*beat)
      palm.rotation.y-=side*speaking*.81
      const swing=amplitude*(bag?.24:1)
      arm.rotation.set(.129+swing*(m[j+7]*1.23-.13)-speaking*.36+rest*.037*sin(.97*t+side),-side*(.19*run*swing+.26*speaking),
        side*(bag?.249:.109+.018*sin(2.4*t)+speaking*.25+swing*m[j+8]*.54))
      elbow.rotation.x=bag?-.165:mix(-.25,-m[j+9]*.85,walk)-speaking*1.05
      if(bag){
        bag.rotation.x=-chest.rotation.x-arm.rotation.x-elbow.rotation.x+.104*walk*sin(p-.58)
        bag.rotation.z=-arm.rotation.z-chest.rotation.z+.045*sway*walk
      }
    }
    if(hit){
      stumble(hit,model,root,chest,head,legs,scale)
      if(!Number.isFinite(hit.rise))eyes.scale.y=1-smooth(hit.age/.37)
    }
    else if(part?.drag!=null){
      const u=part.drag,sit=1-smooth(u/.86),lurch=sin(PI*u)
      root.position.y-=.41*sit+.11*lurch
      chest.rotation.x+=.53*lurch+.08*sit
      chest.rotation.z+=part.side*.38*lurch
      head.rotation.x-=.33*lurch
      for(const {side,hip,knee,arm,elbow} of legs){
        const lift=sin(PI*smooth((u-(side===part.side?0:.19))/.78))
        hip.rotation.x-=1.29*sit+.71*lift
        knee.rotation.x+=1.02*sit+.89*lift
        arm.rotation.x-=1.03*sit+.64*lurch
        arm.rotation.z+=side*.96*lurch
        elbow.rotation.x-=.9*sit
      }
    }
    else if(fight)upperBody(chest,head,legs,fight)
    else if(part){
      const {kick,point=0}=part
      const gesture=point*(.82+.18*sin(8*t))
      const arm=legs[0]
      arm.arm.rotation.x=mix(arm.arm.rotation.x,-1.62,gesture)
      arm.arm.rotation.z-=.32*gesture
      arm.elbow.rotation.x=mix(arm.elbow.rotation.x,-.74+.58*sin(t*9),gesture)
      head.rotation.x+=.12*gesture*sin(t*11)
      if(kick!=null&&kick>-.65&&kick<.82){
        const [strike,stance]=legs
        const weight=smooth((kick+.65)/.36)*(1-smooth((kick-.36)/.46))
        const lift=smooth((kick+.53)/.34)*(1-smooth((kick-.17)/.46))
        const snap=smooth((kick+.21)/.21)*(1-smooth((kick-.025)/.28))
        // Keep the supporting ankle on the pavement through the weight shift.
        // Its two 42 cm segments bend in a plane tilted toward the other hip.
        root.position.x=mix(root.position.x,.073,weight)
        root.position.y=mix(root.position.y,.884+.019*snap,weight)
        const shift=root.position.x*weight,drop=root.position.y-.076
        const roll=-Math.atan2(shift,drop)
        const bend=2*Math.acos(clip(Math.hypot(shift,drop)/.84))
        stance.hip.rotation.set(mix(stance.hip.rotation.x,-bend/2,weight),0,roll,'ZXY')
        stance.knee.rotation.x=mix(stance.knee.rotation.x,bend,weight)
        stance.foot.rotation.set(-stance.hip.rotation.x-stance.knee.rotation.x,0,-roll)
        // Chamber the knee, reach the handset, then fold before lowering.
        // Here the lateral correction aims a raised foot, so rotate about
        // the local axis after flexing, not around the walking support axis.
        strike.hip.rotation.order='XYZ'
        strike.hip.rotation.x=mix(strike.hip.rotation.x,-1.47-.78*snap,lift)
        strike.hip.rotation.z=-(.1+.5*(part.offset||0))*lift
        strike.knee.rotation.x=mix(strike.knee.rotation.x,1.64-1.24*snap,lift)
        strike.foot.rotation.x=mix(strike.foot.rotation.x,.16+1.01*snap,lift)
        chest.rotation.x-=.26*lift+.13*snap
        chest.rotation.z-=.13*weight
        head.rotation.x+=.27*lift
        arm.arm.rotation.x+=1.24*lift
        for(const j of legs)j.arm.rotation.z+=j.side*.8*weight
      }
    }
    const interrupted=hit||fight||part?.drag!=null
    record=interrupted?0:part?.film??mix(record,witness?1:0,a)
    if(record<.02&&!witness)record=0
    if(record||film){
      const {arm,elbow,palm,side}=legs[shopping?0:1]
      if(record){
        film??=recordingPhone(palm,side,model.children.find(m=>m.isSkinnedMesh).material)
        arm.rotation.x=mix(arm.rotation.x,-1.16+.038*sin(4*t),record)
        arm.rotation.z=mix(arm.rotation.z,-side*.12,record)
        elbow.rotation.x=mix(elbow.rotation.x,-1.56,record)
        head.rotation.y=mix(head.rotation.y,side*.05,record)
      }
      film(record,time)
    }
  }
  const model=finish(tick,officer?'Patrol':shopping?'Shopper':'Resident')
  fitPortrait(model,head,eyes,[faceStart,faceEnd],appearance,false,tiny)
  model.userData.soles=legs.map(j=>j.foot)
  model.userData.stopRecording=()=>{record=0;film?.(0,0)}
  model.scale.setScalar(scale)
  return model
}

export function createPerson(seed=0,shopping=false,officer=false,role=null){
  if(seed!==0)return resident(seed,shopping,officer,role)
  const {bone,form,oval,band,line,finish,mark,skinTone,webbing,visor,tailoredPanel,trainer}=rig(true)
  const skin=0xbc805f,ear=0x9d5a40,fade=0x49332b,hair=0x251d1c,stubble=0x594036
  skinTone(skin)
  const jersey=0x253136,panel=0x1c242c,rib=0x141b20,piping=0xe6e1d7,leather=0x724532,edge=0x3f291f
  const root=bone(null,0,.926),spine=bone(root,0,.026),head=bone(spine,0,.554,.019)
  const eyes=bone(head,0,.146),joints=[]
  // Lightly padded track top. The waist follows the hips when the shoulders turn.
  form(root,panel,0,0,0,[[-.101,.15,.082,-.009],[-.045,.179,.124,-.012],[.07,.157,.109]],18)
  form(spine,jersey,0,0,0,[[-.055,.177,.12,-.008,0,.86],[-.014,.18,.124,-.004,0,.75],
    [.006,.19,.139,0,0,.71],[.024,.193,.14,.006,0,.66],[.043,.18,.134,.002,0,.56],
    [.079,.183,.134,0,0,.45],[.14,.167,.122,.003],[.206,.174,.129,.001],
    [.266,.184,.141,.003],[.319,.193,.149,.004],[.367,.203,.151,.006],
    [.394,.209,.146,.004],[.424,.209,.136,.003],[.455,.20,.121],
    [.477,.176,.107],[.499,.126,.089],[.512,.09,.078]],32,.94,root)
  band(spine,rib,0,-.038,-.007,.182,.025,.13,.86,20)
  // Ribbed inner collar, rolled lip, two stitched tapes and zipper pull.
  form(spine,rib,0,0,0,[[.457,.127,.106],[.491,.102,.098],[.516,.093,.092],[.54,.089,.084,.003],
    [.547,.086,.084,.003],[.549,.082,.08,.003],[.543,.079,.077,.003],[.514,.071,.07,.002]],28,.97)
  const zip=[[0,-.04,.132],[0,.029,.151],[0,.079,.138],[0,.141,.128],[0,.207,.135],
    [0,.266,.149],[0,.319,.158],[0,.367,.161],[0,.396,.153],[0,.424,.143],[0,.455,.125],
    [0,.48,.111],[0,.499,.102],[0,.528,.095],[0,.545,.092]]
  for(const k of [-1,1]){
    line(spine,rib,.005,zip.map(([,y,z])=>[.004*k,y,z-.002]),6)
    line(spine,rib,.0055,[[k*.169,.148,.025],[k*.159,.116,.064],[k*.14,.087,.098],[k*.118,.068,.115]],6)
  }
  line(spine,0x969493,.0026,zip,6)
  band(spine,0x655f57,0,.528,.098,.006,.007,.004)
  line(spine,0xb7b5a9,.0019,[[-.004,.53,.102],[-.004,.503,.109],[.004,.503,.109],[.004,.53,.102]],6)
  // Folded heather hood. The outer lip rolls away from the back of the neck.
  form(spine,0x73787b,0,0,0,[[.277,.027,.016,-.148],[.288,.069,.029,-.155],[.317,.107,.041,-.156],
    [.373,.133,.056,-.149],[.412,.146,.066,-.14],[.453,.147,.081,-.107],[.471,.139,.084,-.086],
    [.495,.117,.086,-.063],[.514,.106,.08,-.041],[.522,.089,.073,-.032]],28,.96)
  for(const k of [-1,1]){
    const fold=[[0,.297,-.18],[k*.056,.325,-.196],[k*.094,.368,-.19],[k*.125,.421,-.175],
      [k*.131,.461,-.124],[k*.122,.48,-.077],[k*.1,.502,-.026],[k*.093,.503,.018]]
    line(spine,0x73787b,.015,fold,9)
    line(spine,0x53575a,.0029,fold.map(([x,y,z])=>[x*k>0?x+k*.008:x,y-.006,z-.009]),5)
  }
  line(spine,0x555b61,.0025,[[0,.289,-.184],[0,.317,-.198],[0,.373,-.206],[0,.413,-.207],[0,.453,-.19],[0,.494,-.151]])
  // Tucked under the hood, over the shoulder and back into the pouch.
  webbing(spine,[
   [-.08,.116,-.145,0,0,-1],[-.057,.193,-.136,0,0,-1],[.014,.297,-.152,0,0,-1],
   [.072,.384,-.147,.3,0,-1],[.117,.454,-.097,.5,.5,-1],[.14,.483,-.057,.3,1,-.6],
   [.142,.498,-.009,.35,1,0],[.141,.49,.039,.45,1,.56],[.136,.465,.083,.55,.4,.9],
   [.11,.424,.132,.52,.33,1],[.071,.37,.166,.33,.13,1],[.038,.329,.173,.18,0,1],
   [-.015,.269,.163,0,0,1],[-.072,.207,.146,-.28,0,1],[-.119,.155,.118,-.68,0,1],
   [-.165,.113,.087,-1,0,.56],[-.189,.083,.045,-1,0,.32],[-.196,.067,0,-1,0,0],
   [-.19,.049,-.056,-1,0,-.38],[-.156,.027,-.123,-.8,0,-.9]
  ],leather,edge)
  for(const s of [-1,1]){
    line(spine,0xb99b6d,.0036,[[.014+s*.02,.306-s*.017,.173],[.038+s*.02,.333-s*.017,.18]],6)
    line(spine,0x8e7c63,.0036,[[.006+s*.012,.34+s*.015,.18],[.046+s*.012,.305+s*.015,.175]],6)
  }
  const bag=bone(spine,-.104,.064,-.151)
  band(bag,edge,0,0,0,.129,.098,.052,.25,16)
  band(bag,leather,0,-.002,-.009,.12,.089,.056,.29,16)
  band(bag,0x8e5637,0,.039,-.062,.121,.049,.012,.22,16)
  for(const k of [-1,1]){
    band(bag,edge,.077*k,.014,-.074,.011,.057,.006)
    band(bag,0xc0a074,.077*k,.003,-.077,.014,.009,.006)
  }
  line(bag,0xb78964,.0018,[[-.106,.078,-.075],[-.106,-.002,-.075],[.106,-.002,-.075],[.106,.078,-.075]])
  const faceStart=mark()
  form(spine,skin,0,0,0,[[.438,.085,.084],[.532,.064,.067,.007],[.565,.057,.058,.012]],18)
  // Adult head with a tapered jaw, shaded beard line and swept, cropped hair.
  form(head,skin,0,0,0,[[.027,.03,.046,.048],[.042,.055,.064,.034],[.073,.075,.078,.018],
    [.11,.079,.09,.009],[.131,.084,.093,.003],[.152,.081,.094],[.173,.084,.098],
    [.211,.081,.094],[.242,.077,.081],[.268,.056,.061],[.277,.026,.03]],28,.875)
  form(head,stubble,0,0,0,[[.021,.028,.034,.064],[.03,.046,.051,.052],[.051,.065,.067,.034],
    [.067,.074,.075,.024],[.084,.078,.054,.021]],24,.84)
  form(head,skin,0,0,0,[[.095,.015,.013,.096],[.107,.018,.02,.1],[.119,.012,.02,.098],[.16,.009,.014,.087]],12)
  line(head,0x754133,.0038,[[-.027,.076,.098],[0,.074,.104],[.027,.076,.098]],6)
  line(head,fade,.005,[[-.03,.077,.095],[-.016,.087,.101],[0,.087,.101],[.016,.087,.101],[.03,.077,.095]],5)
  for(const k of [-1,1]){
    oval(head,skin,k*.083,.119,-.007,.014,.031,.019,12,7)
    oval(head,ear,k*.09,.119,0,.008,.019,.011,10,6)
    oval(eyes,ear,k*.035,0,.086,.02,.008,.006,12,6)
    oval(eyes,0xe2cbbc,k*.035,0,.089,.013,.0046,.005,12,6)
    oval(eyes,hair,k*.033,0,.094,.005,.005,.0027,10,5)
    line(head,hair,.0048,[[k*.014,.158,.099],[k*.04,.165,.091],[k*.06,.162,.076]],7)
    line(head,stubble,.0055,[[k*.053,.052,.084],[k*.072,.082,.046],[k*.078,.131,.023]],7)
  }
  form(head,fade,0,0,-.018,[[.065,.044,.024,-.045],[.101,.071,.051,-.015],[.151,.084,.083,-.007],
    [.2,.087,.097],[.238,.081,.095]],24)
  form(head,hair,0,0,0,[[.117,.068,.053,-.043],[.168,.086,.077,-.029],[.201,.089,.092,-.013],
    [.215,.088,.108,-.001],[.245,.09,.112,.002],[.269,.078,.091,.012],[.281,.049,.055,.019]],28)
  for(let i=-6;i<=6;i++){
    const x=i*.0125,h=.29-.03*(i/6)**2
    line(head,i%3===0?0x372623:0x2c2220,.014,[[x,.22,.094-i*i*.0011],[x-.012,h-.031,.106-i*i*.0013],
      [x-.016,h,.069-i*i*.001],[x+.009,h-.007,.018],[x+.013,h-.029,-.045],[x,.214,-.089+i*i*.00088]],8)
  }
  const faceEnd=mark()
  for(const k of [-1,1]){
    const hip=bone(root,k*.094),knee=bone(hip,0,-.425),foot=bone(knee,0,-.425)
    const arm=bone(spine,k*.199,.414),elbow=bone(arm,0,-.309),hand=bone(elbow,0,-.244)
    const fingers=bone(hand,0,-.087),tips=bone(fingers,0,-.037)
    joints.push({k,hip,knee,foot,arm,elbow,hand,fingers,tips})
    // Each limb is a single skin. Keep a little extra cloth at the
    // elbow, rise over the kneecap and gather at the ribbed cuffs.
    tailoredPanel(hip,knee,k,panel,piping,[
      [-.803,.048,.057,-.003,0,1],[-.785,.054,.064,.003,0,1],
      [-.766,.058,.068,.001,0,1],[-.748,.054,.059,-.005,0,1],
      [-.709,.055,.062,-.007,0,1],[-.65,.061,.071,-.011,0,1],
      [-.58,.073,.078,-.015,k*.004,1],[-.535,.074,.08,-.013,k*.003,1],
      [-.491,.067,.074,-.005,0,.98],[-.456,.065,.078,.004,0,.82],
      [-.425,.067,.083,.01,0,.51],[-.392,.069,.081,.008,0,.19],
      [-.365,.068,.076,.006],[-.332,.073,.085,.011],[-.266,.081,.094,.012],
      [-.19,.091,.106,.011],[-.115,.096,.117,.001],[-.056,.095,.123,-.01],
      [.035,.089,.115,-.009]])
    band(knee,rib,0,-.386,0,.051,.026,.057,.83,18)
    trainer(foot,k,[[-.091,.066,.141,.045,0x292d2f],[-.082,.071,.149,.046,0x393e3e],
      [-.079,.071,.149,.046,0x858882],[-.076,.071,.149,.046,piping],
      [-.055,.071,.149,.046,piping],[-.048,.069,.147,.046,0xaaa79c],
      [-.046,.068,.146,.046,0x32383d],[-.026,.067,.144,.045,0x454d50],
      [-.017,.066,.132,.034,0x41494b],[-.006,.064,.103,.012,0x51595b],
      [.014,.061,.084,.002,0x41484c],[.042,.057,.072,-.009,0x454d50],
      [.061,.054,.064,-.012,0x2e3337]])
    band(foot,0xaf845b,0,.007,-.082,.038,.019,.012,.67,12)
    form(foot,0x353c3e,0,0,0,[[-.02,.04,.019,.112],[.03,.04,.019,.075],[.061,.043,.018,.052]],12)
    for(let i=0;i<5;i++){
      const y=.044-.013*i,z=.068+.014*i
      for(const r of [-1,1])line(foot,piping,.0024,[[r*.029,y,z],[0,y+.004,z+.008],[-r*.029,y-.009,z+.009]],5)
    }
    for(let i=0;i<3;i++)line(foot,piping,.0054,[[k*.068,-.04,.002+i*.019],[k*.059,.004,.031+i*.019]],6)
    tailoredPanel(arm,elbow,k,jersey,piping,[
      [-.531,.043,.044,.001,0,1],[-.515,.05,.052,0,0,1],[-.491,.048,.051,.004,0,1],
      [-.443,.055,.057,.006,0,1],[-.392,.06,.062,.007,0,1],
      [-.368,.062,.064,.005,0,1],[-.345,.061,.062,.002,0,.94],
      [-.324,.057,.063,-.004,0,.73],[-.309,.056,.066,-.006,0,.51],
      [-.285,.056,.064,-.004,0,.23],[-.261,.059,.063,-.003,0,.03],
      [-.214,.062,.069,.002],[-.164,.068,.076,.005],[-.105,.071,.078,.004],
      [-.062,.072,.077,.001],[-.025,.075,.08],[.003,.071,.079,0,-k*.002],
      [.026,.063,.071,0,-k*.009],[.042,.058,.068,0,-k*.023],
      [.054,.045,.06,0,-k*.045],[.065,.024,.044,0,-k*.069]])
    band(elbow,rib,0,-.227,0,.044,.022,.047,.92,18)
    form(hand,skin,0,0,0,[[-.098,.013,.036,.007],[-.084,.019,.042,.005],
      [-.067,.02,.042,.004],[-.04,.023,.039,.005],[.009,.024,.03]],12)
    // Tapered digits overlap the palm at the knuckles and curl with the fist.
    for(let n=0;n<4;n++){
      const z=n*.0185-.023,r=[.008,.009,.0097,.0094][n],l=[.139,.152,.162,.154][n]-.087
      form(fingers,skin,0,0,z,[
        [-l-.003,.004,.004,.007,-k*.019,1],[-l+.002,r*.84,r*.85,.007,-k*.016,1],
        [-l+.013,r*.92,r*.92,.006,-k*.009,1],[-.037,r,r,.004,-k*.003,.48],
        [-.023,r*.95,r*.96,.002,0,.05],[0,r*1.12,r*1.1]],8,.9,tips)
    }
    line(hand,skin,.013,[[-k*.01,-.039,.021],[-k*.022,-.06,.043],[-k*.03,-.084,.049],[-k*.033,-.099,.044]],9)
    oval(hand,skin,-k*.033,-.099,.044,.012,.012,.012,8,4)
    if(k>0){
      band(hand,rib,0,-.006,0,.031,.012,.038,.8)
      oval(hand,0x93938b,.032,-.006,0,.005,.02,.021,16,6)
      oval(hand,0x142229,.035,-.006,0,.0032,.017,.017,16,5)
      line(hand,0xe8e8d9,.0011,[[.038,.002,.006],[.0385,-.006,0],[.038,-.012,.011]],5)
    }
  }
  const cap=bone(head,0,.201)
  const crown=[[-.023,.1,.116],[-.014,.102,.122],[.009,.105,.13],[.043,.102,.128],
    [.071,.095,.115],[.087,.076,.094],[.099,.054,.067],[.106,.037,.046],[.11,.009,.012]]
  form(cap,panel,0,0,0,crown,32,.98)
  oval(cap,jersey,0,.112,0,.01,.004,.01,12,5)
  for(let i=0;i<6;i++){
    const a=TAU*(i+.5)/6
    line(cap,0x41464a,.0013,crown.map(([y,w,d])=>[w*sin(a),y,d*cos(a)]),5)
    oval(cap,0x161b1f,.102*sin(a),.044,.128*cos(a),.004,.003,.004,6,3)
  }
  // Arched bill with a stitched leading edge and a darker underside.
  const bill=Array.from({length:25},(_,i)=>{
    const a=(i/24-.5)*Math.PI
    return [.098*sin(a),-.014+.014*cos(a),.055+.132*cos(a)]
  })
  visor(cap,bill,jersey,rib)
  line(cap,jersey,.0036,bill,6)
  line(cap,0x909590,.0008,bill.map(([x,y,z])=>[x,y+.003,z-.006]),4)
  const motionState=motion(0),track=stridePose(joints)
  let last=0,phase=0
  function animate(time,speed=0,air,act,bank=0,slope=0,body=null,fight=null,story=null){
    const m=motionState,dt=clip(time-last,0,.1)
    last=time
    m.update(time,speed,air,act)
    const {action:pet,air:jump}=m
    const {scoop=0,tap=0,hold=0,flinch=0}=story||{}
    const run=body?.run??m.run
    const walking=m.walk*(1-pet)*(1-jump)
    const stairs=clip(abs(slope)*4)
    const cycle=body?.stride??stride(run,stairs)
    phase=body?.gait!=null?body.gait%1:(phase+Math.min(2.42,speed/cycle)*dt)%1
    const p=phase*TAU,swing=cos(p)
    const pivot=body?.pivot||0,landing=body?.landing||0,guard=fight?.guard||0
    const back=body?.back||0
    const s=walking?sample(track,phase,run):track
    const torso=walking*(1-2*back)
    const settle=(1-walking)*(1-guard)*(1-pet)*(1-jump)
    root.position.y=.923+.003*sin(time*2.9)+walking*(-.029+.019*run+s[1]-.033*stairs)-pet*.196-jump*.087-.096*landing-.033*guard-.39*scoop
    root.position.x=s[0]*walking+.016*settle*sin(time*1.1)-bank*.032
    root.rotation.set(0,s[2]*torso-pivot*.13+.038*settle,s[3]*walking*.63)
    spine.rotation.set(.054+pet*.75+jump*.2+walking*(.124+s[6]*.8+.052*run+slope*.4)+landing*.16-back*.18,
      (s[4]-s[2])*torso+pivot*.29-.065*settle,
      s[5]*walking-root.rotation.z-.15*bank+pet*.1+.017*settle*sin(time*1.1))
    bag.position.y=.064-walking*(.006+.011*run)*sin(2*p-.6)
    bag.rotation.set(-.04-.066*run*sin(2*p),.27+.045*walking*swing,-.12+.043*walking*sin(p-.5))
    // Breathing and small glances interrupt the mannequin-like idle pose.
    const still=settle*(1-hold)
    const breath=still*sin(time*1.79+.41)
    spine.scale.set(1+.003*breath,1+.005*breath,1+.009*breath)
    const glance=still*(sin(.49*time)+.33*sin(1.42*time))
    // A glance leads a small shoulder shift while standing. Keep the
    // handset, combat and car interaction poses in their own layers.
    const relax=story||fight?.engaged?0:still
    const focus=relax*(smooth((sin(time*.812)-.53)/.44)-.63*smooth((sin(time*1.11-2.8)-.64)/.33))
    spine.rotation.y+=.084*focus
    spine.rotation.z+=.013*relax*sin(time*.78)
    head.rotation.set(-spine.rotation.x*.74+.012*sin(time*2.7)+.035*glance+pet*.85,
      -(spine.rotation.y+root.rotation.y)*.71+.14*glance+pivot*.34+.32*focus,-.02*sin(time*1.4)-root.rotation.z*.18)
    const blink=abs((time%3.61)-1.44)
    const second=abs((time%10.83)-1.718)
    eyes.scale.y=1-.93*(1-smooth(Math.min(blink/.083,second/.061)))
    spine.rotation.x+=.94*scoop+.28*tap-.29*flinch
    spine.rotation.y-=.14*tap+.086*hold
    head.rotation.x+=.31*scoop+.12*hold-.17*flinch
    const reading=story?.kind==='message'
    if(reading){
      head.rotation.x+=.45*hold
      head.rotation.y=mix(head.rotation.y,.36,hold)
      spine.rotation.x+=.042*hold
    }
    plant(root,joints,s,phase,cycle,walking,run,true,slope,jump,pet,guard,back)
    for(const {k,track:j,arm,elbow,hand,fingers,tips} of joints){
      const drive=s[j+7]*(1.52-.38*run)+.066-.103*run
      const pumping=run*walking
      arm.rotation.set(mix(.117+.045*k,drive,walking)+.025*sin(time*2+k)+.048*glance*k+jump*k*.8,
        -k*(.29*pumping+.055*walking),
        k*(.104+.018*breath+walking*(.028+s[j+8]*.47)+.26*jump+.1*landing))
      elbow.rotation.x=mix(-.29-.053*k,-s[j+9]*(.84+.035*run),walking)
      hand.rotation.set(-.072-.064*pumping,k*.079,k*(.045-.12*pumping))
      fingers.rotation.z=-k*(.24+.54*pumping)
      tips.rotation.z=-k*(.29+.48*pumping)
      hand.scale.setScalar(1)
      if(reading&&k>0){
        arm.rotation.x=mix(arm.rotation.x,-.77,hold)
        arm.rotation.z=mix(arm.rotation.z,.027,hold)
        elbow.rotation.x=mix(elbow.rotation.x,-1.89,hold)
        hand.rotation.x=mix(hand.rotation.x,.77,hold)
      }else if(story&&!reading){
        const handUp=k>0
        arm.rotation.x=mix(arm.rotation.x,handUp?-1.08:-.86,hold)
        arm.rotation.z=mix(arm.rotation.z,handUp?.024:.26,hold)
        elbow.rotation.x=mix(elbow.rotation.x,handUp?-.96:-1.22,hold)
        hand.rotation.x=mix(hand.rotation.x,.43,hold)
        arm.rotation.z+=k*.75*flinch
        elbow.rotation.x-=flinch
        if(handUp){
          arm.rotation.x-=1.46*tap+1.23*scoop
          elbow.rotation.x+=.16*(tap+scoop)
          arm.rotation.z+=.17*scoop
        }
      }
      if(pet){
        arm.rotation.x=mix(arm.rotation.x,k<0?-1.49+.12*sin(8*time):-.71,pet)
        elbow.rotation.x=mix(elbow.rotation.x,k<0?-.45:-.59,pet)
      }
    }
    if(fight?.down){
      stumble(fight.down,model,root,spine,head,joints,1)
      eyes.scale.y=1-smooth(fight.down.age/.37)
    }else if(story?.kind==='vault'||story?.kind==='climb')overFence(root,spine,head,joints,story.t)
    else if(story?.kind==='bike'){
      if(story.variant===1){
        root.position.y=1.106
        for(const {k,hip,knee,arm,elbow} of joints){
          hip.rotation.x=k*.17-.08;knee.rotation.x=.175;arm.rotation.x=-.8;elbow.rotation.x=-.44
        }
      }else cyclePose(root,spine,head,joints,story.variant?{...story,crank:Math.PI*.5}:story,air,landing)
    }
    else if(story?.seat!=null)atCar(root,spine,head,joints,story)
    else if(fight)upperBody(spine,head,joints,fight)
    const d=body?.district
    if(!d||story||fight?.down||pet>.1||fight?.swing)return
    if(!fight?.engaged)head.rotation.y+=d.gaze||0
    const crouch=d.poseWeight||0,seat=d.pose===3
    if(crouch>.01){
      root.position.y-=(seat?.41:.275)*crouch
      spine.rotation.x+=crouch*(seat?.12:.35)
      for(const {hip,knee,foot} of joints){
        hip.rotation.x-=crouch*(seat?1.47:.86)
        knee.rotation.x+=crouch*(seat?1.54:1.69)
        foot.rotation.x-=crouch*(seat?.07:.83)
      }
    }
    if(d.limp){root.position.y-=.088*walking*Math.max(0,swing);spine.rotation.z+=walking*.15}
    if(d.block>0||d.pose>=4){
      for(const {k,arm,elbow} of joints)if(k>0||d.block>0){
        arm.rotation.x=-.83;elbow.rotation.x=-1.98+.15*sin(time*4)
        arm.rotation.z=k*.26;arm.rotation.y=-k*.22
      }
    }
    if(d.roll||d.swim){
      const flip=d.roll?1-d.roll/.62:0
      root.rotation.x=d.swim?1.19:TAU*flip
      root.position.y=d.swim?.05+.035*sin(4*time):.52+.42*Math.abs(cos(PI*flip))
      head.rotation.x=d.swim?-.94:.6
      for(const {k,arm,hip,knee,elbow} of joints){
        arm.rotation.x=d.swim?time*3.3+k*PI/2:-1.64
        elbow.rotation.x=-.64
        hip.rotation.x=d.swim?k*.32*sin(4*time):-1.9
        knee.rotation.x=d.swim?.26:2.4
      }
    }
  }
  const model=finish(animate,'Investigator')
  fitPortrait(model,head,eyes,[faceStart,faceEnd],0,true)
  // Bind at full scale. Hiding accessories before binding makes their inverse
  // bind matrices enlarge the hat a thousandfold when worn.
  cap.scale.setScalar(.001)
  let current
  model.userData.dress=life=>{
    if(!life||current===life)return
    current=life
    model.userData.recolour(life.colours)
    model.userData.chooseFace(life)
    cap.scale.setScalar(life.outfit%3===0?1:.001)
    head.scale.x=.96+(life.outfit%4)*.035
  }
  model.userData.soles=joints.map(j=>j.foot)
  model.userData.grip=joints[1].hand
  return model
}

export function createDog(seed=1){
  const {bone,form,oval,band,line,finish}=rig()
  const coat=[0xc77631,0xc26c24,0x4a3834,0xcf873e,0x666671][Math.abs(seed)%5]
  const muzzle=0xffeed2
  const hips=bone(null,0,.319,-.205),body=bone(hips,0,0,.205)
  const head=bone(body,0,.109,.244),tail=bone(hips,0,.054,-.082)
  const legs=[],ears=[]
  oval(body,coat,0,0,0,.167,.172,.371,10,6)
  oval(body,muzzle,0,-.045,.179,.154,.151,.148,10,5)
  band(body,0xe73932,0,.126,.218,.153,.033,.146,.98,10)
  oval(body,gold,0,.085,.362,.033,.041,.013)
  form(head,coat,0,0,0,[[-.024,.09,.111],[.037,.169,.149],[.127,.176,.153],[.212,.139,.121],[.245,.085,.078]],12)
  oval(head,muzzle,0,.054,.143,.115,.08,.096,10,4)
  oval(head,muzzle,0,.131,.148,.037,.103,.015,8,4)
  oval(head,ink,0,.084,.226,.041,.029,.03,8,4)
  oval(head,ink,0,.018,.213,.053,.019,.016,8,4)
  const tongue=bone(head,0,.016,.224)
  oval(tongue,0xf26c74,0,-.027,0,.031,.048,.014,8,4)
  for(const s of [-1,1]){
    const ear=bone(head,s*.102,.189,-.028)
    ears.push({ear,s})
    form(ear,coat,0,0,0,[[-.065,.083,.051],[.038,.081,.05],[.16,.024,.021,-.024,s*.036],[.176,.009,.008,-.03,s*.042]],8)
    form(ear,0x954633,0,0,.039,[[.009,.052,.016],[.053,.041,.014],[.134,.009,.006,-.028,s*.028]],6)
    oval(head,ink,s*.087,.124,.139,.024,.029,.019,8,4)
    oval(head,white,s*.079,.134,.155,.008,.008,.009)
    oval(head,muzzle,s*.088,.173,.125,.027,.014,.013)
    for(const front of [true,false]){
      const leg=bone(front?body:hips,s*.095,-.014,front?.193:0)
      const shin=bone(leg,0,-.137)
      legs.push({leg,shin,front,s})
      oval(leg,coat,0,-.048,0,front?.067:.079,.131,.088)
      form(shin,muzzle,0,0,0,[[-.118,.041,.042],[-.013,.044,.055],[.047,.048,.051]],6)
      oval(shin,muzzle,0,-.133,.026,.057,.038,.085)
    }
  }
  // Upturned tail with a white brush at the tip.
  form(tail,coat,0,0,0,[[-.018,.041,.047],[.073,.056,.058,-.064],[.161,.067,.067,-.089],[.241,.054,.054,-.068]])
  form(tail,muzzle,0,0,0,[[.221,.056,.06,-.078],[.277,.037,.05,-.045],[.317,.012,.013,-.012]])
  line(head,ink,.006,[[0,.054,.235],[0,.027,.222]])
  const m=motion(seed,true)
  return finish((time,v,air,pet)=>{
    m.update(time,v,air,pet)
    const t=time+seed*3.1,p=m.phase,walk=m.walk*(1-m.air),sit=m.action
    hips.position.y=.319+sin(t*3)*.004+walk*.032*abs(sin(p))-sit*.123
    hips.rotation.x=.045*walk*cos(2*p)-sit*.33
    head.rotation.set(.044*sin(t*3.7)+walk*.105*cos(p*2)-sit*.19,-.19*sin(t*1.35)*(1-walk),(.052+.19*sit)*sin(t*2.7))
    tail.rotation.set(-.31+.075*sin(t*5),.44*sin(t*4.5),(.55+.35*sit)*sin(t*10+sit*4))
    tongue.scale.y=.74+.25*sin(t*11)+sit*.37
    for(const {ear,s} of ears)ear.rotation.z=-s*(.22+.07*sin(t*4+s)+walk*.11*cos(2*p)+sit*.37)
    for(const {leg,shin,front,s} of legs){
      const step=sin(p)*s*(front?1:-1)*walk
      leg.rotation.x=step*.65+(front?.07:-.14)-m.air*.69-sit*(front?-.39:1.04)
      shin.rotation.x=(front?.06:.3)+.49*Math.max(0,step)+m.air*.84+sit*(front?-.16:1.14)
    }
  },'Neighbourhood dog')
}

// Keep the broad contact patch and place two smaller shadows under the
// moving shoes, in the same transparent draw. The bones already have their
// current world transforms at draw time, including turns and stair poses.
export function footContact(blob,actor){
 const inv=new T.Matrix4(),point=new T.Vector3(),feet=[new T.Vector3(),new T.Vector3()]
 blob.onBeforeRender=()=>{
  inv.copy(blob.matrixWorld).invert()
  for(let i=0;i<2;i++){
   point.set(0,-.076,.046).applyMatrix4(actor.userData.soles[i].matrixWorld).applyMatrix4(inv)
   feet[i].set(point.x,point.y,1-smooth((point.z-.012)/.19))
  }
 }
 blob.material.onBeforeCompile=shader=>{
  shader.uniforms.feet={value:feet}
  shader.fragmentShader=`uniform vec3 feet[2];
    float contact(vec2 at,vec3 sole){
      vec2 offset=((at-.5)*vec2(1.8,1.45)-sole.xy)*vec2(8.15,4.15);
      return sole.z*exp(-dot(offset,offset)*1.47);
    }
    `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float shade=max(contact(vMapUv,feet[0]),contact(vMapUv,feet[1]));
      diffuseColor.a=max(diffuseColor.a*.84,shade*.93);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.006,.009),shade);
    `)
 }
}
