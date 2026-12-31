import {stride} from './gait.js'
import * as T from '../wreckshift/vendor/three.module.min.js'

// One vertex-coloured skin per character. The rig is modelled at rest with +Z
// forward, so primitives can be described in the local space of each joint.
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .88 })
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
  let tint,swatch
  function paint(c){
    tint=new T.Color(c)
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
    xyz.push(v.x+x,v.y+y,v.z+z)
    if(swatch)swatch.push(rgb.length/3,shade)
    rgb.push(tint.r*shade,tint.g*shade,tint.b*shade)
    boneIdx.push(j.i,other.i,0,0)
    weights.push(1-blend,blend,0,0)
    return xyz.length/3-1
  }
  function strip(a,b,n){
    for(let i=0;i<n;i++){
      const k=(i+1)%n
      indices.push(a+i,a+k,b+i,b+i,a+k,b+k)
    }
  }
  function lid(j,x,y,z,a,n,top){
    const center=point(j,x,y,z,top?1:.67)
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
  function finish(tick,name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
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
  return {bone,form,oval,band,line,finish}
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
      limb.fingers.rotation.z=-k*1.52*guard
      limb.tips.rotation.z=-k*1.36*guard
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
  root.position.y-=.14*tug+.10*load+.035*blow+.08*pull+.405*seat+.045*duck
  spine.rotation.x+=tug*(.88-1.28*drag)+.53*reach+.12*load+.22*blow+.48*pull+.88*duck+.045*seat
  spine.rotation.y+=side*(.42*blow-.52*load+.11*reach-.17*pull)
  spine.rotation.z+=side*(.28*duck-.09*pull)
  head.rotation.x+=.24*reach+.16*load+.19*duck-.12*blow
  head.rotation.y-=.61*spine.rotation.y
  const bend=2*Math.acos(clip((root.position.y-.091)/.85))
  for(const {k,hip,knee,foot,arm,elbow,hand,fingers,tips} of joints){
    const near=k===-side
    const step=near?smooth((seat-.32)/.64):smooth((seat+.12*door)/.6)
    const folding=sin(PI*step)
    const weight=clip(load+blow+pull+door+seat)
    hip.rotation.x=mix(mix(hip.rotation.x,-bend*.5,weight),-1.62,step)-.35*folding
    hip.rotation.z+=k*(.23*folding+.066*seat)
    knee.rotation.x=mix(mix(knee.rotation.x,bend,weight),1.39,step)+.4*folding
    foot.rotation.x=mix(mix(foot.rotation.x,-bend*.5,weight),.22,step)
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

// A prop fixed to the owner's palm. Only the owner has this mesh. The
// lenses face local +Z, with the screen turned toward the speaker.
function recordingPhone(elbow){
  const prop=new T.Group(),box=new T.BoxGeometry()
  const slab=(color,x,y,z,w,h,d)=>{
    const part=new T.Mesh(box,new T.MeshBasicMaterial({color}))
    part.scale.set(w,h,d);part.position.set(x,y,z);prop.add(part)
    return part
  }
  slab(0xee782d,0,0,0,.108,.202,.021)
  slab(0x202c3b,0,0,.011,.1,.194,.006)
  slab(0x7dc7d7,0,0,-.011,.095,.186,.004)
  slab(0x050b16,-.013,.051,.017,.066,.079,.011)
  for(const [x,y] of [[-.028,.068],[-.028,.034],[.002,.051]]){
    slab(0x69899d,x,y,.024,.026,.026,.005)
    slab(0x132339,x,y,.027,.016,.016,.004)
  }
  const lamp=slab(0xff3529,.032,.075,.016,.012,.012,.006)
  prop.position.set(0,-.36,.018)
  elbow.add(prop)
  const aim=new T.Quaternion(),angle=new T.Euler()
  return (amount,time)=>{
    prop.visible=amount>.02
    if(!prop.visible)return
    lamp.visible=time%1.1<.83
    // Compensate for gait, torso sway and the raising elbow, leaving
    // the camera upright as the character turns to follow the player.
    prop.quaternion.identity()
    for(let b=elbow;b?.isBone;b=b.parent)prop.quaternion.premultiply(b.quaternion)
    aim.setFromEuler(angle.set(.16*(1-amount)-.05,-.13,.025*sin(time*3)))
    prop.quaternion.invert().multiply(aim)
  }
}

// Neighbours share the player's skin builder, but have adult proportions,
// individually tailored clothes and a weight-bearing, distance-driven gait.
function resident(seed,shopping,officer,role){
  const {bone,form,oval,band,line,finish}=rig()
  let s=(seed*1247+723)>>>0
  function pick(...options){
    s=(Math.imul(s,1664525)+1013904223)>>>0
    return options[Math.floor(options.length*s/4294967296)]
  }
  const shade=(c,k)=>new T.Color(c).multiplyScalar(k)
  const skin=pick(0xffc19b,0xf1ad79,0xc17a52,0xa45d3f,0xebaa81)
  const grandpa=role==='grandpa',mother=role==='mother',granny=role==='granny'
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
  const cut=officer?5:granny?0:seed%7,style=officer||grandpa||granny?1:seed%5
  const slight=cut===2||cut===4||cut===6
  const width=slight ? .915 : pick(.98,1.05,1.09)
  const scale=grandpa?.986:slight?pick(.905,.93,.97,.99):pick(.959,.99,1.015,1.05)
  const shoulder=.196*width, hipWidth=slight ? .089 : .093
  const shoes=officer?ink:style===0?leather:pick(white,ink,cream,leather)
  const root=bone(null,0,.903,0),chest=bone(root,0,.035),head=bone(chest,0,.551,.015)
  const eyes=bone(head,0,.122)
  const legs=[]
  const long=style===0,athletic=style===3
  const hem=long?-.111:-.026
  const body=[
    [hem,long?.214:.193,long?.163:.145,-.005,0,.88],[.066,.188,.132,0,0,.62],[.154,.154,.107],
    [.332,.19,.128,.004],[.425,.209,.118,-.003],[.46,.184,.098],[.493,.082,.084]
  ].map(([h,x,...rest])=>[h,x*width,...rest])
  form(chest,coat,0,0,0,body,10,.88,root)
  form(root,denim,0,0,0,[[-.081,.147,.097,-.02],[-.016,.164,.114,-.013],[.111,.139,.09]],10)
  form(chest,skin,0,0,0,[[.448,.064,.067],[.54,.056,.06,.008],[.607,.064,.071,.009]])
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
    band(chest,shade(coat,.76),0,.001,-.003,.197*width,.022,.148,.87)
    band(chest,shade(coat,.66),0,.483,0,.102,.017,.089,.83)
    if(style===1)for(let i=0;i<3;i++)band(chest,trim,0,.31-i*.036,.003,.194*width-.004*i,.008,.13-.003*i,.87,10)
    else{
      form(chest,trim,0,.48,0,[[-.05,.113,.121],[-.022,.15,.142],[.023,.124,.116],[.044,.103,.101]])
      band(chest,trim,.085,.367,.12,.049,.112,.015)
    }
  }

  if(mother){
    // A linen apron, burgundy binding and fine metal frames.
    const linen=0xf5dfb6,edge=0x91334a
    form(chest,linen,0,0,.135,[[-.094,.171,.041],[.103,.139,.032],[.36,.108,.021]],10,.63)
    for(const k of [-1,1]){
      line(chest,linen,.016,[[k*.083,.33,.15],[k*.127,.445,.113],[k*.108,.48,.001]])
      line(head,0x593b35,.004,[[0,.121,.113],[k*.013,.132,.113],[k*.058,.135,.11],[k*.07,.117,.103],[k*.06,.097,.106],[k*.022,.095,.113],[k*.013,.132,.113]])
      line(head,0x593b35,.004,[[k*.068,.123,.103],[k*.091,.126,-.019]])
      line(head,0xcdbeb0,.0055,[[k*.091,.155,.037],[k*.096,.176,-.04],[k*.06,.191,-.086]])
    }
    for(const y of [.054,.074])line(chest,edge,.006,[[-.148,y,.143],[0,y,.178],[.148,y,.143]])
  }
  // Rounded jaw, brow and bridge of the nose keep faces legible in profile.
  form(head,skin,0,0,0,[[.006,.03,.044,.052],[.036,.068,.075,.025],[.085,.087,.095,.006],
    [.135,.09,.102],[.199,.087,.098,-.005],[.236,.059,.067,-.007]],10,.91)
  form(head,shade(skin,.93),0,0,.095,[[.078,.014,.008,.01],[.092,.016,.018,.012],[.139,.009,.009]],6)
  line(head,0x874634,.0035,[[-.026,.061,.099],[-.008,.057,.103],[.012,.057,.103],[.027,.062,.098]])
  for(const k of [-1,1]){
    oval(head,skin,.088*k,.103,-.012,.017,.032,.02)
    line(head,hair,.005,[[k*.016,.142,.1],[k*.038,.146,.094],[k*.062,.141,.079]])
    oval(eyes,ink,.038*k,0,.095,.011,.009,.006)
    if(cut===3){
      band(head,ink,k*.04,.12,.103,.035,.021,.008)
      line(head,ink,.004,[[0,.126,.109],[k*.073,.125,.103],[k*.092,.122,-.012]])
    }
  }
  form(head,hair,0,0,0,[[cut===4?-.024:.05,.071,.045,-.066],[.152,.099,.079,-.04],
    [.192,.101,.114,-.004],[.235,.088,.102,-.012],[.262,.042,.063,-.016]],10)
  for(const k of [-1,1])oval(head,hair,k*.085,.15,.027,.014,.045,.032)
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
    oval(head,0x483e35,0,.228,.003,.121,.064,.148,12,5)
    band(head,0x332d28,0,.197,.082,.107,.008,.089,.75,12)
    for(const k of [-1,1]){
      oval(head,hair,k*.022,.075,.106,.024,.012,.008)
      line(head,0xe7d2ab,.004,[[0,.121,.114],[k*.042,.14,.116],[k*.07,.122,.103],[k*.094,.117,-.01]])
    }
    line(chest,0xffe6bc,.006,[[0,.046,.151],[0,.24,.143],[0,.42,.13]])
  }else if(cut===5){
    form(head,trim,0,0,0,[[.167,.106,.12],[.222,.106,.119],[.26,.084,.093],[.279,.049,.062]],10)
    band(head,trim,0,.18,.106,.094,.008,.073)
    if(officer){
      band(head,0x89bcea,0,.195,0,.109,.009,.121,.94)
      oval(head,gold,0,.219,.119,.021,.025,.008)
    }
  }else if(slight){
    oval(head,hair,-.041,.203,.074,.071,.04,.043)
    if(cut===2){
      oval(head,hair,0,.17,-.118,.052,.048,.045)
      form(head,hair,0,0,-.143,[[-.08,.028,.032,-.041],[.03,.044,.045,-.032],[.161,.04,.035]])
    }else if(cut===4){
      for(const k of [-1,1])oval(head,hair,k*.085,.069,-.021,.034,.141,.077,6,5)
    }else oval(head,hair,0,.246,-.076,.067,.067,.059)
  }else{
    oval(head,hair,.018,.212,.064,.082,.048,.051)
    if(cut===1)form(head,hair,0,0,0,[[-.013,.044,.048,.05],[.033,.076,.073,.03],[.05,.082,.083,.019]])
  }
  for(const side of [-1,1]){
    const hip=bone(root,side*hipWidth),knee=bone(hip,0,-.42),foot=bone(knee,0,-.42)
    const arm=bone(chest,side*shoulder,.417),elbow=bone(arm,0,-.3)
    const bag=shopping&&side===1?bone(elbow,.014,-.34,.005):null
    legs.push({side,hip,knee,foot,arm,elbow,bag})
    form(hip,denim,0,0,0,[[-.471,.059,.065,0,0,1],[-.42,.061,.067,.008,0,.5],
      [-.314,.066,.074],[-.125,.081,.099,-.005],[.026,.084,.11,-.009]],8,.9,knee)
    form(knee,denim,0,0,0,[[-.397,.054,.053],[-.308,.049,.059,-.006],[-.17,.064,.075,-.014],[-.079,.062,.069],[.008,.061,.067,.008]])
    band(knee,shade(denim,1.23),0,-.374,0,.055,.013,.056)
    band(foot,long?ink:cream,0,-.06,.046,.071,.016,.143,.57)
    form(foot,shoes,0,0,0,[[-.047,.07,.143,.046],[-.01,.066,.135,.04],[.026,.06,.077,.003],[.058,.053,.061]])
    line(foot,long?leather:trim,.006,[[side*.065,-.026,.119],[side*.062,.009,.03],[side*.057,-.009,-.058]])
    form(arm,coat,0,0,0,[[-.36,.053,.06,0,0,1],[-.298,.059,.066,0,0,.5],[-.208,.058,.068],
      [-.073,.072,.077],[.004,.064,.069],[.04,.031,.044,0,-side*.013]],8,.95,elbow)
    form(elbow,coat,0,0,0,[[-.27,.043,.045],[-.224,.044,.048],[-.093,.059,.064],[.008,.058,.063]])
    band(elbow,athletic?trim:shade(coat,.71),0,-.258,0,.046,.017,.048)
    if(officer){
      band(arm,0x284b84,side*.063,-.11,0,.017,.041,.042)
      band(arm,0xffcf6b,side*.079,-.11,0,.003,.022,.024)
      band(elbow,0xaec6d4,0,-.2,0,.051,.011,.054,.84)
    }
    if(athletic)line(arm,trim,.01,[[side*.04,.024,0],[side*.069,-.078,0],[side*.056,-.274,0]])
    form(elbow,skin,0,0,0,[[-.388,.023,.027],[-.354,.029,.045],[-.306,.032,.044],[-.259,.029,.029]],6)
    oval(elbow,skin,-side*.018,-.328,.037,.018,.032,.016)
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
    line(chest,leather,.015,[[-.137,.465,.053],[-.084,.373,.119],[.111,.132,.114],[.164,.082,.046],[.131,.16,-.079],[-.068,.392,-.118],[-.137,.457,-.062],[-.137,.465,.053]])
    band(chest,leather,.14,.054,.111,.094,.087,.054)
    band(chest,shade(leather,1.3),.14,.087,.119,.099,.044,.056)
    band(chest,0xe0ba69,.14,.045,.174,.017,.012,.007)
  }
  const film=role==='owner'&&recordingPhone(legs[1].elbow)
  const temperament=pick(.93,1,1.055),age=grandpa||hair===0xb7b2ac
  let phase=seed*.531%1,last=0,walk=0,pace=0,look=0,talk=0
  function tick(time,speed=0,air=false,chat=false,gaze=0,hit=null,fight=null,part=null){
    const t=time+seed*3.2,dt=clip(time-last,0,.1)
    last=time
    const a=1-Math.exp(-dt*11)
    pace=mix(pace,clip(speed/scale,0,3.8),a)
    walk=mix(walk,smooth(speed/.78),a)
    look=mix(look,gaze,1-Math.exp(-dt*4))
    talk=mix(talk,chat?1:0,1-Math.exp(-dt*5))
    const cycle=clip((.93+.37*pace)*temperament,1.04,2.52)
    phase=(phase+dt*speed/(scale*cycle))%1
    const p=phase*TAU,stride=cos(p),sway=sin(p),run=smooth((pace-1.6)/1.9)
    root.position.y=.902+.003*sin(2*t)+walk*(-.028-(.02+.013*run)*cos(2*p))
    root.position.x=.027*sway*walk+.016*sin(t*1.6)*(1-walk)
    root.rotation.set(0,-.095*stride*walk,0)
    chest.rotation.set(.025+(age?.076:0)+run*.157+.01*sin(2*t),.195*stride*walk,.032*sway*walk+(shopping?.022:0))
    head.rotation.set(-chest.rotation.x*.63+.019*sin(2*t)+talk*.053*sin(t*5),look-.076*stride*walk+.13*sin(.83*t),.023*sin(1.7*t))
    eyes.scale.y=1-.92*Math.max(0,1-abs(t%3.73-1.74)/.086)
    for(const {side,hip,knee,foot,arm,elbow,bag} of legs){
      // The planted half of each stride travels backwards at road speed.
      // Swing follows an eased arc with heel strike and rolling toe-off.
      const u=(phase+(side<0?.5:0))%1,f=clip(2*u-1),flight=sin(PI*f)
      const reach=(u<.5?.25-u:.5*smooth(f)-.25)*Math.min(cycle,1.76)
      const z=walk*(reach-.008*stride*side)
      const pitch=walk*(-.135*stride*side+flight*(.226+.32*run))
      const lift=walk*(.083+run*.106)*flight+Math.max(-pitch*.09,pitch*.173)
      const drop=root.position.y-.076-lift,bend=2*Math.acos(clip(Math.hypot(drop,z)/.84))
      // Rebuild the entire pose, including lateral tilt, on every frame.
      // Neighbours keep their skeleton when they return to the crowd.
      hip.rotation.set(Math.atan2(-z,drop)-bend*.5,0,0)
      knee.rotation.x=bend
      foot.rotation.set(pitch-hip.rotation.x-bend,0,0)
      const speaking=side<0?talk*(.54+.34*sin(t*3.8)):0
      arm.rotation.set(.129+walk*stride*side*(bag?.105:.32+run*.245)-speaking*.36,0,side*(bag?.249:.111+.018*sin(2.4*t)+speaking*.25))
      elbow.rotation.x=bag?-.165:-.22-.126*walk-.39*run-speaking*1.05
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
    if(film){
      const amount=hit||fight?0:part?.film||0
      if(amount){
        const {arm,elbow}=legs[1]
        arm.rotation.x=mix(arm.rotation.x,-1.16+.038*sin(4*t),amount)
        arm.rotation.z=mix(arm.rotation.z,-.12,amount)
        elbow.rotation.x=mix(elbow.rotation.x,-1.56,amount)
        head.rotation.y=mix(head.rotation.y,.05,amount)
      }
      film(amount,time)
    }
  }
  const model=finish(tick,officer?'Patrol':shopping?'Shopper':'Resident')
  model.scale.setScalar(scale)
  return model
}

export function createPerson(seed=0,shopping=false,officer=false,role=null){
  if(seed!==0)return resident(seed,shopping,officer,role)
  const {bone,form,oval,band,line,finish}=rig(true)
  const skin=0xbc805f,ear=0x9d5a40,fade=0x49332b,hair=0x251d1c,stubble=0x594036
  const jersey=0x253136,panel=0x1c242c,rib=0x141b20,piping=0xe6e1d7,leather=0x724532,edge=0x3f291f
  const root=bone(null,0,.926),spine=bone(root,0,.026),head=bone(spine,0,.554,.019)
  const eyes=bone(head,0,.146),joints=[]
  // Lightly padded track top. The waist follows the hips when the shoulders turn.
  form(root,panel,0,0,0,[[-.101,.15,.082,-.009],[-.045,.179,.124,-.012],[.07,.157,.109]],18)
  form(spine,jersey,0,0,0,[[-.055,.177,.12,-.008,0,.86],[-.014,.18,.124,-.004,0,.75],
    [.006,.19,.139,0,0,.71],[.024,.193,.14,.006,0,.66],[.043,.18,.134,.002,0,.56],
    [.079,.183,.134,0,0,.45],[.14,.167,.122,.003],[.206,.174,.129,.001],
    [.302,.197,.145,.004],[.368,.218,.153,.008],[.408,.228,.136,-.003],
    [.466,.209,.117],[.486,.183,.101],[.509,.11,.086]],24,.86,root)
  band(spine,rib,0,-.038,-.007,.182,.025,.13,.86,20)
  form(spine,skin,0,0,0,[[.438,.085,.084],[.532,.064,.067,.007],[.629,.061,.063,.022]],18)
  form(spine,rib,0,0,0,[[.457,.127,.106],[.5,.098,.094],[.557,.088,.085,.003]],20)
  line(spine,0x657277,.004,[[0,-.04,.134],[0,.028,.147],[0,.143,.13],[0,.357,.161],[0,.464,.119],[0,.554,.092]],6)
  band(spine,0xb7b5a9,0,.52,.103,.005,.021,.005)
  for(const k of [-1,1]){
    line(spine,rib,.006,[[k*.167,.165,.053],[k*.127,.087,.112],[k*.118,.068,.117]],6)
    line(spine,0x435155,.003,[[k*.18,.338,-.07],[k*.121,.36,-.122],[0,.368,-.148]],6)
  }
  // Folded heather hood. The outer lip rolls away from the back of the neck.
  form(spine,0x73787b,0,0,-.099,[[.294,.037,.023,-.05],[.308,.094,.035,-.054],
    [.369,.132,.049,-.056],[.412,.149,.061,-.049],[.467,.153,.072,-.02],
    [.508,.131,.069,.011],[.527,.106,.049,.032]],24)
  for(const k of [-1,1]){
    line(spine,0x939698,.019,[[0,.312,-.18],[k*.088,.36,-.192],[k*.132,.445,-.165],[k*.145,.482,-.073],[k*.103,.517,.002],[k*.082,.515,.055]],8)
    line(spine,0x53575a,.006,[[k*.016,.336,-.196],[k*.077,.393,-.206],[k*.105,.448,-.192]],6)
    line(spine,0xa7a6a2,.004,[[k*.074,.508,.067],[k*.066,.445,.113],[k*.061,.332,.158]],5)
  }
  line(spine,0x555b61,.003,[[0,.309,-.185],[0,.39,-.213],[0,.47,-.194],[0,.5,-.156]])
  // Cross-body document pouch and a woven shoulder strap.
  const strap=[[-.125,.111,-.158],[-.061,.193,-.145],[.036,.327,-.166],[.11,.407,-.196],[.157,.485,-.101],[.161,.49,.022],[.112,.386,.144],[.032,.267,.148],[-.096,.128,.121],[-.167,.05,.058],[-.19,.019,-.046]]
  for(let n=-2;n<=2;n++)line(spine,n===-2||n===2?edge:leather,.007,strap.map(([x,y,z])=>[x+n*.008,y-n*.006,z]),6)
  const bag=bone(spine,-.104,.064,-.151)
  band(bag,edge,0,0,0,.129,.098,.052,.25,16)
  band(bag,leather,0,-.002,-.009,.12,.089,.056,.29,16)
  band(bag,0x8e5637,0,.039,-.062,.121,.049,.012,.22,16)
  for(const k of [-1,1]){
    band(bag,edge,.077*k,.014,-.074,.011,.057,.006)
    band(bag,0xc0a074,.077*k,.003,-.077,.014,.009,.006)
  }
  line(bag,0xb78964,.0018,[[-.106,.078,-.075],[-.106,-.002,-.075],[.106,-.002,-.075],[.106,.078,-.075]])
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
  for(const k of [-1,1]){
    const hip=bone(root,k*.094),knee=bone(hip,0,-.425),foot=bone(knee,0,-.425)
    const arm=bone(spine,k*.213,.433),elbow=bone(arm,0,-.309),hand=bone(elbow,0,-.244)
    const fingers=bone(hand,0,-.087),tips=bone(fingers,0,-.037)
    joints.push({k,hip,knee,foot,arm,elbow,hand,fingers,tips})
    // Tapered track trousers, ribbed cuffs and stitched side stripes.
    const thigh=[[-.491,.067,.074,0,0,1],[-.439,.067,.082,.006,0,.64],[-.413,.075,.082,.005,0,.43],
      [-.391,.069,.076,.004,0,.23],[-.331,.073,.085],[-.222,.086,.096,.008],[-.099,.095,.113,.002],[.024,.088,.119,-.004]]
    const calf=[[-.39,.052,.059],[-.366,.058,.063],[-.34,.057,.068,.007],[-.315,.054,.059],
      [-.261,.059,.069,-.006],[-.154,.072,.077,-.016],[-.11,.074,.078,-.011],[-.042,.067,.073],[.003,.067,.074]]
    form(hip,panel,0,0,0,thigh,16,.91,knee)
    form(knee,panel,0,0,0,calf,16)
    band(knee,rib,0,-.386,0,.055,.026,.062,.77,14)
    // Split the piping at joints so the stripes flex as the knees bend.
    const stripes=(joint,rows)=>{for(const n of [-1,0,1]){
      const angle=.52+n*.27
      line(joint,piping,.0057,rows.map(([y,w,d,z=0])=>[k*(w+.002)*cos(angle),y,z-(d+.002)*sin(angle)]),6)
    }}
    stripes(hip,thigh.slice(1,-1))
    stripes(knee,calf.slice(1))
    band(foot,0x6a6e69,0,-.078,.044,.067,.013,.144,.51,18)
    form(foot,piping,0,0,0,[[-.074,.069,.146,.044],[-.049,.072,.149,.046],[-.039,.068,.144,.045]],18,.56)
    form(foot,0x454d50,0,0,0,[[-.047,.07,.147,.044],[-.027,.07,.146,.044],[-.002,.066,.13,.032],[.033,.061,.084,-.004],[.064,.057,.066,-.014]],18,.78)
    band(foot,0xb89668,0,.004,-.084,.045,.02,.014)
    for(let i=0;i<4;i++)line(foot,piping,.0038,[[-.036,.03-.009*i,.066+.019*i],[0,.038-.009*i,.069+.019*i],[.036,.03-.009*i,.066+.019*i]],5)
    for(let i=0;i<3;i++)line(foot,piping,.007,[[k*.067,-.037,.007+i*.022],[k*.057,.018,.037+i*.022]],6)
    const sleeve=[[-.347,.06,.062,0,0,.97],[-.307,.06,.065,0,0,.56],[-.277,.057,.067,0,0,.18],[-.235,.064,.074],
      [-.176,.068,.076],[-.093,.073,.078],[-.036,.079,.086],[.011,.076,.08],[.047,.058,.063,0,-k*.016],[.064,.031,.054,0,-k*.048]]
    const lower=[[-.223,.047,.046],[-.198,.054,.055],[-.18,.05,.054,.005],[-.124,.058,.056],[-.068,.064,.065],[-.037,.06,.06],[.01,.058,.066]]
    form(arm,jersey,0,0,0,sleeve,16,.92,elbow)
    form(elbow,jersey,0,0,0,lower,16)
    band(elbow,rib,0,-.227,0,.047,.022,.048,.87,14)
    stripes(arm,sleeve.slice(1,-2))
    stripes(elbow,lower)
    for(const n of [-1,0,1]){
      const angle=.52+n*.27
      line(arm,piping,.0057,[[k*.078*cos(angle),.011,-.082*sin(angle)],[k*.04*cos(angle),.045,-.065*sin(angle)],[0,.063,-.043*sin(angle)],[-k*.071,.068,-.043*sin(angle)]],6)
    }
    form(hand,skin,0,0,0,[[-.108,.019,.039,.006],[-.083,.022,.045,.006],[-.037,.024,.044,.005],[.009,.026,.033]],12)
    for(let n=0;n<4;n++){
      const z=n*.018-.022,l=.139+.022*Math.sin((n+.18)*.94)
      line(fingers,skin,.0102,[[0,0,z],[0,-.037,z+.005]],8)
      line(tips,skin,.0102,[[0,0,z+.005],[-k*.014,.124-l,z+.01],[-k*.028,.132-l,z+.01]],8)
    }
    line(hand,skin,.014,[[-k*.012,-.042,.025],[-k*.024,-.074,.052],[-k*.028,-.106,.048]],8)
    if(k>0){
      band(hand,rib,0,-.006,0,.031,.012,.038,.8)
      oval(hand,0xb3b6b1,.032,-.006,0,.006,.02,.021,10,6)
    }
  }
  const cap=bone(head,0,.209),glasses=bone(head,0,.146)
  form(cap,panel,0,0,0,[[-.024,.103,.123],[.007,.105,.139],[.064,.101,.136],[.097,.083,.101],[.112,.048,.052],[.115,.015,.022]],24)
  oval(cap,jersey,0,-.013,.115,.101,.012,.08,18,6)
  line(cap,piping,.003,[[0,.116,.01],[0,.098,.103],[0,.063,.137],[0,.014,.14]],6)
  for(const k of [-1,1]){
    oval(glasses,0x151f2a,.039*k,0,.097,.038,.023,.009,14,7)
    line(glasses,edge,.003,[[0,.004,.103],[.068*k,.006,.097],[.087*k,.002,.03],[.087*k,-.007,-.01]])
    line(glasses,0x829199,.002,[[.018*k,.012,.104],[.042*k,.014,.105],[.058*k,.009,.103]])
  }
  const motionState=motion(0)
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
    const p=phase*TAU,swing=cos(p),beat=cos(2*p)
    const pivot=body?.pivot||0,landing=body?.landing||0,guard=fight?.guard||0
    const back=body?.back||0
    const weight=sin(p-.09)*walking,twist=swing*walking*(1-2*back)
    // Pelvis over the support foot. In a sprint the low point follows
    // contact, with a higher flight point before the opposite heel lands.
    const bounce=mix(-.025*beat,-.042*cos(2*p-1.11),run)
    root.position.y=.924+.003*sin(time*2.9)+walking*(-.038+bounce-.04*stairs)-pet*.196-jump*.087-.096*landing-.033*guard-.39*scoop
    root.position.x=.032*weight+.012*(1-walking)*sin(time*1.1)-bank*.032
    root.rotation.set(0,-.107*twist-pivot*.13,0)
    spine.rotation.set(.035+run*.205+pet*.75+jump*.2+walking*(.016*beat+slope*.4)+landing*.16-back*.18,
      twist*(.207+.09*run)+pivot*.29,.034*weight-.15*bank+pet*.1+.017*(1-walking)*sin(time*1.1))
    bag.position.y=.064-walking*(.008+.015*run)*sin(2*p-.6)
    bag.rotation.set(-.04-.077*run*sin(2*p),.27+.045*walking*swing,-.12)
    head.rotation.set(-spine.rotation.x*.74+.017*sin(time*2.7)+pet*.85,
      -(spine.rotation.y+root.rotation.y)*.71+.16*sin(1.17*time)*(1-walking)+pivot*.34,-.02*sin(time*1.4))
    eyes.scale.y=1-.93*Math.max(0,1-abs((time%3.61)-1.44)/.07)
    spine.rotation.x+=.94*scoop+.28*tap-.29*flinch
    spine.rotation.y-=.14*tap+.086*hold
    head.rotation.x+=.31*scoop+.12*hold-.17*flinch
    const reading=story?.kind==='message'
    if(reading){
      head.rotation.x+=.45*hold
      head.rotation.y=mix(head.rotation.y,.36,hold)
      spine.rotation.x+=.042*hold
    }
    for(const {k,hip,knee,foot,arm,elbow,hand} of joints){
      const u=(phase+(k<0?.5:0))%1
      const contact=.52-.265*run,progress=clip((u-contact)/(1-contact))
      const flight=sin(PI*progress)
      // Match the horizontal speed of the ground through stance and ease
      // the return arc. Roll from heel to toe around the sole's two ends.
      const reach=(u<contact?contact/2-u:(smooth(progress)-.5)*contact-.036*sin(TAU*progress))*cycle
      const z=walking*(reach-k*.01*swing)*(1-2*back)+jump*(k>0?.23:-.28)+pet*(k>0?.108:-.206)+k*.13*guard
      const roll=-.17*(1-smooth(u/.094))+.34*smooth((u-contact+.112)/.112)
      const pitch=walking*(u<contact?roll:mix(.34,-.17,smooth(progress))+flight*(.18+.63*run))+jump*(k>0?.12:.79)
      const toe=Math.max(-sin(pitch)*.1,sin(pitch)*.188)
      const lift=walking*flight*(.062+run*.15+.09*stairs)+jump*(k>0?.3:.175)+toe
      const drop=root.position.y-.091*cos(pitch)-lift-2*z*slope
      const bend=2*Math.acos(clip(Math.hypot(drop,z)/.85,0,.998))
      hip.rotation.x=Math.atan2(-z,drop)-bend*.5
      hip.rotation.z=k*(.018+.046*(1-walking)+.067*guard)-root.position.x*.72
      knee.rotation.x=bend
      foot.rotation.x=pitch-hip.rotation.x-bend
      foot.rotation.z=-hip.rotation.z
      foot.rotation.y=k*.114*(1-run)-root.rotation.y
      const drive=cos(p-.19)*k*walking
      arm.rotation.set(.124+drive*(.395+.37*run)+.032*sin(time*2+k)+jump*k*.8+.29*run,0,k*(.109+.04*walking+.26*jump+.1*landing))
      elbow.rotation.x=-.23-.13*walking-.91*run+.11*drive
      hand.rotation.set(-.095-.1*run,0,0)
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
    }else if(story?.kind==='vault')overFence(root,spine,head,joints,story.t)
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
  // Bind at full scale. Hiding accessories before binding makes their inverse
  // bind matrices enlarge the hat and glasses a thousandfold when worn.
  cap.scale.setScalar(.001);glasses.scale.setScalar(.001)
  let current
  model.userData.dress=life=>{
    if(!life||current===life)return
    current=life
    model.userData.recolour(life.colours)
    cap.scale.setScalar(life.outfit%3===0?1:.001)
    glasses.scale.setScalar(life.outfit%2===1?1:.001)
    head.scale.x=.96+(life.outfit%4)*.035
  }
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
