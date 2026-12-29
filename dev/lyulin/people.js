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
function rig(){
  const group=new T.Group(), bones=[], origins=[], xyz=[],rgb=[], boneIdx=[],weights=[],indices=[]
  let tint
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
    tint=new T.Color(c)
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
    tint=new T.Color(c)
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

export function createPerson(seed=0){
  const hero=seed===0, {bone,form,oval,band,line,finish}=rig()
  let s=(seed*1247+723)>>>0
  function pick(...colors){
    s=(Math.imul(s,1664525)+1013904223)>>>0
    return colors[Math.floor(colors.length*s/4294967296)]
  }
  const face=hero?0xe99d6d:pick(0xffc19b,0xf1ad79,0xc17a52,0xa45d3f,0xebaa81)
  const hair=hero?0x4c2b27:pick(0x543631,0x292234,0x773620,0x362521,0xd78a37,0x323340,0xb7b2ac)
  const jacket=hero?0xf35622:pick(0x399a9b,0xf49b33,0x5169a1,0xe22f43,0xf3dbbe,0x8c5091,0x307882,0xd66a48,0x5d9348)
  const jeans=hero?0x293556:pick(0x35587d,0x453346,0x553b34,0x283544,0x4c555a,0x706141)
  const trim=hero?0x183a62:pick(0xffe6ce,0x792f40,0x193446,0xffac2a)
  const shoes=hero?white:pick(white,ink,0xe54c30,cream)
  const cut=hero?0:pick(1,2,3,4,5,6)
  const bag=!hero&&seed%4===1
  const root=bone(null,0,.785,0),spine=bone(root,0,.018),head=bone(spine,0,.518,.012)
  const eyes=bone(head,0,.2)
  const joints=[]
  const n=hero?12:8
  // Tailored jacket and raised collar.
  form(spine,jacket,0,0,0,[[-.055,.186,.131],[.015,.224,.165],[.16,.205,.149],[.33,.236,.16],[.415,.24,.14],[.473,.185,.126],[.49,.103,.101]],n,.78)
  band(spine,hero?0xc73815:trim,0,-.021,0,.215,.025,.157,.76,n)
  band(root,jeans,0,.006,0,.212,.088,.134,.82,n)
  band(spine,face,0,.501,0,.095,.086,.091)
  form(spine,trim,0,0,0,[[.448,.135,.124,-.026],[.469,.169,.15,-.025],[.513,.15,.123,-.033]],n)
  line(spine,trim,.012,[[0,.01,.163],[0,.16,.154],[0,.33,.166],[0,.485,.126]])
  if(hero){
    line(spine,cream,.008,[[.018,.016,.166],[.018,.16,.156],[.018,.33,.168],[.018,.46,.136]])
    band(spine,trim,-.1,.339,.15,.058,.043,.012,.34)
    band(spine,gold,-.1,.34,.164,.037,.021,.005,.35)
    for(const side of [-1,1]){
      const x=side*.128
      line(spine,ink,.031,[[x,.046,-.2],[x*1.35,.098,-.098],[x*1.25,.18,.116],[x*1.22,.348,.142],[x,.467,.112],[x,.513,-.002],[x,.448,-.176]],6)
      line(spine,0x445470,.017,[[x*1.25,.217,.138],[x*1.22,.35,.163],[x,.467,.142]],6)
      band(spine,gold,x*1.23,.226,.159,.033,.016,.014)
      line(spine,ink,.009,[[x*.44,.448,.135],[x*.5,.357,.159]])
      line(spine,0xb13116,.012,[[x*1.27,.134,.113],[x*.74,.056,.158]])
    }
  }else if(!bag){
    for(const side of [-1,1])line(spine,0x26374a,.009,[[side*.166,.149,.106],[side*.106,.064,.148]])
  }
  if(hero||bag){
    // Structured delivery bag, roll-top lip, side pockets and parcel emblem.
    const pack=bone(spine,0,.256,-.206)
    const body=hero?0xfbab24:trim
    form(pack,ink,0,0,-.021,[[-.255,.191,.117],[-.222,.222,.145],[.149,.222,.14],[.197,.18,.112]],8,.33)
    band(pack,body,0,-.019,-.034,.215,.185,.153,.31)
    band(pack,hero?0xffce44:trim,0,.173,-.031,.226,.044,.162,.29)
    band(pack,ink,0,.112,-.191,.206,.011,.008)
    for (const side of [-1,1]){
      const x=.153*side
      band(pack,ink,x,-.036,-.192,.02,.155,.008)
      band(pack,0x657185,x,.082,-.201,.031,.026,.008)
      if(hero){
        band(pack,0xe67519,side*.216,-.09,-.035,.035,.086,.092)
        band(pack,cream,side*.217,-.129,-.034,.036,.012,.093)
      }
    }
    if(hero){
      band(pack,cream,0,-.15,-.191,.113,.013,.008)
      const z=-.205
      line(pack,ink,.012,[[0,.079,z],[.079,.041,z],[.079,-.042,z],[0,-.086,z],[-.079,-.042,z],[-.079,.041,z],[0,.079,z]],6)
      line(pack,ink,.011,[[-.079,.041,z],[0,.001,z],[.079,.041,z]],6)
      line(pack,ink,.01,[[0,.001,z],[0,-.086,z]],6)
      line(pack,ink,.01,[[.04,.059,z],[-.038,.021,z],[-.038,-.012,z]],6)
      line(pack,ink,.017,[[-.057,.211,-.094],[-.046,.237,-.096],[.046,.237,-.096],[.057,.211,-.094]],6)
    }
    spine.pack=pack
  }

  // Rounded jaw, ears and fringe. Eyelids blink by scaling one shared joint.
  form(head,face,0,0,0,[[.017,.084,.085,.042],[.054,.161,.15,.034],[.135,.213,.194,.013],[.245,.217,.198],[.338,.209,.182],[.414,.165,.141],[.45,.085,.081]],hero?16:10,.79)
  for(const side of [-1,1]){
    oval(head,face,side*.21,.169,-.008,.048,.069,.047)
    if(hero){
      oval(head,0xb94832,side*.229,.17,.022,.021,.032,.014)
      oval(head,white,side*.238,.153,.029,.012,.014,.017)
    }
    oval(eyes,ink,side*.086,0,.195,.024,.038,.019,hero?8:6)
    if(hero){
      oval(eyes,white,side*.08,.013,.212,.007,.009,.006,4)
      oval(head,0xe6805c,side*.13,.145,.179,.033,.014,.009)
    }
    line(head,hair,.012,[[side*.043,.256,.199],[side*.085,.264,.198],[side*.125,.26,.18]],5)
  }
  oval(head,new T.Color(face).multiplyScalar(.86),0,.153,.208,.023,.024,.022)
  line(head,0x6a2a27,.007,[[-.054,.105,.197],[-.019,.096,.2],[.02,.096,.2],[.051,.111,.197]],5)
  form(head,hair,0,0,0,[[cut===2?-.022:.06,.125,.066,-.12],[.194,.216,.139,-.086],[.315,.235,.17,-.065],[.389,.227,.211,-.007],[.467,.167,.172],[.49,.099,.094]],n)
  for(const side of [-1,1])oval(head,hair,side*.193,.277,.033,.041,.09,.089)
  if(hero||cut===5){
    const hat=hero?0x2556a5:trim
    form(head,hat,0,0,0,[[.329,.242,.235],[.369,.25,.241],[.443,.235,.222],[.507,.165,.16],[.529,.081,.079]],n)
    form(head,hat,0,0,0,[[.303,.2,.151,.208],[.326,.214,.164,.204],[.349,.192,.148,.182]],n,.73)
    band(head,hero?0x173568:ink,0,.327,0,.246,.013,.234,.85,n)
    if(hero){
      oval(head,gold,0,.531,0,.026,.014,.026)
      band(head,0x173568,0,.346,-.231,.099,.024,.016)
      band(head,gold,-.062,.344,-.246,.017,.017,.005)
      line(head,cream,.013,[[-.052,.436,.222],[-.023,.39,.243],[.032,.39,.239]])
      line(head,gold,.013,[[.002,.436,.223],[.037,.436,.22],[.059,.407,.224]])
      for(const s of [-1,1]){
        line(head,0x3569be,.005,[[0,.533,0],[s*.121,.503,-.116],[s*.178,.434,-.166],[s*.184,.353,-.176]])
        oval(head,hair,s*.12,.304,.151,.054,.039,.037)
      }
    }
  }else if(cut===2||cut===4){
    oval(head,hair,0,.32,-.223,.134,.138,.119)
    if(cut===2)oval(head,hair,0,.147,-.228,.089,.161,.095)
    oval(head,hair,-.081,.368,.165,.148,.085,.071)
  }else if(cut===6){
    band(head,trim,0,.36,0,.245,.044,.23,.94)
    oval(head,trim,0,.405,0,.23,.135,.22,8,4)
    oval(head,cream,0,.53,0,.061,.061,.061)
  }else{
    for(let i=-1;i<=1;i++)oval(head,hair,.112*i,.367+i*.023,.137,.103,.103,.089)
    if(cut===1)oval(head,hair,0,.048,.032,.158,.061,.15,8,3)
    if(cut===3)for(const side of [-1,1])band(head,ink,side*.09,.207,.212,.078,.049,.013)
  }
  for(const side of [-1,1]){
    const hip=bone(root,side*.115),knee=bone(hip,0,-.345),foot=bone(knee,0,-.345)
    const arm=bone(spine,side*.278,.411),elbow=bone(arm,0,-.266)
    joints.push({side,hip,knee,foot,arm,elbow})
    form(hip,jeans,0,0,0,[[-.44,.076,.085,0,0,1],[-.351,.088,.105,.015,0,.55],[-.269,.096,.103],[0,.113,.129],[.045,.098,.119]],8,.84,knee)
    form(knee,jeans,0,0,0,[[-.323,.07,.07],[-.251,.071,.074],[-.13,.089,.095],[-.044,.08,.096],[.009,.083,.086,.015]],8)
    band(knee,hero?0x3e4c6a:jeans,0,-.3,0,.076,.028,.075)
    band(foot,cream,0,-.08,.044,.106,.027,.175,.42)
    form(foot,shoes,0,0,0,[[-.065,.104,.172,.044],[-.022,.105,.169,.047],[.012,.094,.132,.022],[.067,.084,.092,-.005]],8,.64)
    if(hero){
      band(foot,trim,0,-.023,-.1,.062,.025,.024)
      line(foot,jacket,.012,[[side*.101,-.025,.105],[side*.099,.018,.024],[side*.093,.012,-.049]])
      line(foot,trim,.008,[[-.052,.017,.119],[.052,.017,.119]])
    }
    form(arm,jacket,0,0,0,[[-.308,.086,.093,0,0,.9],[-.247,.099,.107,0,0,.32],[-.149,.092,.099],[-.044,.106,.109],[.042,.088,.096],[.073,.052,.062]],8,.9,elbow)
    form(elbow,jacket,0,0,0,[[-.226,.07,.07],[-.167,.088,.086],[-.071,.092,.102],[.012,.092,.097]],8)
    band(elbow,trim,0,-.217,0,.069,.031,.075)
    if(hero){
      band(elbow,cream,0,-.145,0,.091,.012,.092)
      band(arm,0xc83414,0,-.139,0,.097,.012,.102)
    }
    oval(elbow,face,0,-.299,.006,.068,.084,.073)
    oval(elbow,face,-side*.042,-.28,.062,.04,.05,.034)
  }

  const motionState=motion(seed)
  function animate(time,speed,air,act){
    const m=motionState
    m.update(time,speed,air,act)
    const t=time+seed*3.2, p=m.phase,run=m.run, pet=m.action, jump=m.air
    const walk=m.walk*(1-pet)*(1-jump), swing=cos(p),beat=cos(2*p)
    root.position.y=(.781+sin(t*3)*.005+walk*(-.024+run*.016-(.021+run*.031)*beat)-pet*.214-jump*.069)*root.scale.y
    root.position.x=.027*sin(p)*walk
    spine.rotation.set(.033+run*.235+pet*.72+jump*.16+walk*.02*beat,-swing*walk*.175,walk*sin(p)*.052+pet*.121)
    if(spine.pack)spine.pack.position.y=.256-walk*(.017+.012*run)*sin(2*p)-pet*.018
    head.rotation.set(-spine.rotation.x*.72+.022*sin(t*3)+pet*.94,-spine.rotation.y*.7+.17*sin(1.38*t)*(1-walk),-.03*sin(t*1.5)-pet*.09)
    eyes.scale.y=1-.94*Math.max(0,1-abs(((t+.25)%3.17)-1.44)/.067)
    for(const {side,hip,knee,foot,arm,elbow} of joints){
      const theta=p+(side<0?PI:0),stride=cos(theta),flight=Math.max(0,-sin(theta))
      // Analytic two-link leg IK keeps the planted shoe close to the floor.
      const z=walk*stride*(.239+.09*run)+jump*(side>0?.23:-.28)+pet*(side>0?.108:-.206)
      const pitch=walk*(-stride*.2+flight*(.32+.52*run))+jump*(side>0?.12:.79)
      const lift=walk*flight**1.5*(.119+run*.238)+jump*(side>0?.3:.175)+Math.max(-pitch*.1,pitch*.2)
      const drop=root.position.y/root.scale.y-.108-lift
      const bend=2*Math.acos(clip(Math.hypot(drop,z)/.69))
      hip.rotation.x=Math.atan2(-z,drop)-bend*.5
      knee.rotation.x=bend
      foot.rotation.x=pitch-hip.rotation.x-bend
      arm.rotation.set(.124+stride*walk*(.57+run*.31)+.03*sin(t*2+side)+jump*side*.8,0,side*(.14+.073*walk+.26*jump))
      elbow.rotation.x=-.24-.22*walk-.82*run
      if(pet){
        arm.rotation.x=mix(arm.rotation.x,side<0?-1.49+.12*sin(8*t):-.71,pet)
        elbow.rotation.x=mix(elbow.rotation.x,side<0?-.45:-.59,pet)
      }
    }
  }
  const person=finish(animate,hero?'Courier':'Resident')
  if(!hero)person.scale.setScalar(pick(.956,.968,.985,1.005,1.022))
  if(bag)spine.pack.scale.setScalar(.78)
  return person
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
