import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,clamp,walk,rand} from './world.js'
import {interiorKit} from './indoor-kit.js?v=inside1'
import {kiosk,commuters} from './arcade.js'
import {corridor} from './vestibule.js?v=inside1'
import {depth,lip,steps,tread,riser,flight} from './passage.js?v=morning1'

// One greyscale tile for the stone and paving. Flecks, saw marks and
// mineral veins vary at the scale of a slab, including on the stairs.
function granite(){
 const random=rand(65711),n=256,pixels=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4
  const vein=y*.096+Math.sin(x*.027)+Math.sin(y*.074+x*.021)+x*.042
  const mineral=Math.max(0,Math.sin(vein+random()*.29)-.9)
  const value=219+Math.sin(vein*.69)*7+Math.sin(y*.2+x*.063)*5
   +(random()-.5)*36-mineral*288-(random()<.04?47:0)
  pixels[i]=pixels[i+1]=pixels[i+2]=Math.min(255,value)
  pixels[i+3]=255
 }
 const map=new T.DataTexture(pixels,n,n)
 map.generateMipmaps=true;map.anisotropy=2
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}

// Build the two flights and the curved connection in street coordinates.
// All solid surfaces, handrails and inlays share one indexed vertex buffer.
function build(path){
 const group=new T.Group()
 const vertices=[],colors=[],faces=[],uv=[]
 const {length:L,sample}=path,ground=-depth
 const name=(path.inner||path).a.station.name
 const lyulin=name==='Люлин',park=name==='Западен парк'
 const gate=L/2
 const color=new T.Color()
 const point=(s,x,y)=>{
  const p=sample(s,x)
  return [p.x,y,p.z]
 }
 function quad(tint,a,b,c,d,shade=1,end=shade){
  const n=vertices.length/3
  vertices.push(...a,...b,...c,...d)
  if(lyulin){
   const span=(p,q)=>Math.min(.76,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])*.63)
   const u=n%7*.031,v=n%11*.021,w=span(a,b),h=span(a,d)
   uv.push(u,v,u+w,v,u+w,v+h,u,v+h)
  }
  faces.push(n,n+1,n+2,n+2,n+3,n)
  color.setHex(tint)
  for(const light of [shade,shade,end,end])colors.push(color.r*light,color.g*light,color.b*light)
 }
 function flat(s,t,y,l,r,tint,shade=1){
  quad(tint,point(s,l,y),point(s,r,y),point(t,r,y),point(t,l,y),shade)
 }
 function side(s,t,x,b,h,tint,shade=1,top=shade){
  quad(tint,point(s,x,b),point(t,x,b),point(t,x,h),point(s,x,h),shade,top)
 }
 function sign(s,x,y,angle,text,accent,width=2.6){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=138
  const c=canvas.getContext('2d')
  c.scale(.75,.75)
  c.fillStyle='#102f47';c.fillRect(0,0,1024,184)
  c.fillStyle='#f9b534';c.fillRect(0,172,1024,12)
  c.fillStyle='#f2faff';c.font='bold 86px Arial';c.textBaseline='middle'
  if(!accent)c.textAlign='center'
  c.fillText(text,accent?42:512,91,accent?664:936)
  c.fillStyle='#ffcb54';c.font='bold 82px Arial';c.textAlign='right'
  c.fillText(accent,970,91,244)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width*184/1024),new T.MeshBasicMaterial({map}))
  mesh.userData.sign=true
  const p=sample(s,x)
  mesh.rotation.y=p.yaw+angle
  mesh.position.set(p.x,y,p.z)
  group.add(mesh)
 }
 if(path.inner)corridor({path,ground,flat,side,sign})
 else crossing()
 function crossing(){
  for(const reverse of [false,true]){
   const at=d=>reverse?L-d:d
   for(let i=0;i<steps;i++){
    const a=lip+i*tread,s=at(a),t=at(a+tread),h=-(i+1)*riser
    const light=1-.48*clamp(i/19,0,1)
    flat(s,t,h,-1.49,1.49,i%2?0xa9a89f:0xbab9ad,light)
    quad(0x69757a,point(s,-1.49,h),point(s,1.49,h),point(s,1.49,h+riser+.004),point(s,-1.49,h+riser+.004),.44,light)
    flat(s,at(a+.037),h+.003,-1.45,1.45,i%5===0||i===steps-1?0xffbe38:0xe9e1c4,light)
    for(const k of [-1,1]){
     flat(s,t,h+.005,k*1.12,k*1.21,0xf5b934)
     const x=k*1.315,u=h+.96
     quad(lyulin?0x21577a:0xb5c4c6,point(s,x,u),point(t,x,u-riser),point(t,x,u-riser+.055),point(s,x,u+.055),.49,1.08)
     quad(lyulin?0x6190a9:0xd0d5d2,point(s,x,u+.055),point(t,x,u-riser+.055),point(t,x+.053*k,u-riser+.055),point(s,x+.053*k,u+.055))
     if(i%4===0)side(s,at(a+.046),x,h,u,0x6a8390)
     if(i<17&&!lyulin)side(s,at(Math.min(6.035,a+tread)),1.44*k,h-.05,.016,0xb7b5a7,.5,i%2?.87:.96)
    }
   }
   const top=at(6)
   quad(0x4c5560,point(top,-1.48,-.11),point(top,1.48,-.11),point(top,1.48,.02),point(top,-1.48,.02))
   for(const k of [-1,1])side(at(.61),at(6.02),k*1.457,-3.3,.014,0x8a8882)
   if(!park){
    // Veined grey stone in courses that continue below the parapets.
    const slate=[0x8d99a3,0xaab5bb,0xb5babb,0x929fa9,0xc0c5bf,0x96a6b0,0x9ca5a6]
    for(const k of [-1,1])for(let i=0;i<6;i++)for(let j=0;j<=i+1;j++){
     const a=lip+i*.894,b=a+.884,y=-.427*j
     const light=.84-j*.069
     side(at(a),at(b),1.44*k,y-.419,y,lyulin?slate[(3*i+5*j+k+1)%7]:j%3===2?0xa29884:0xc2b9a7,light*.78,light)
    }
   }
   const door=reverse?path.b:path.a
   sign(at(flight+1),0,ground+2.775,reverse?Math.PI:0,'Изход №'+door.ref,'↑')
   sign(at(flight+5),0,ground+2.78,reverse?Math.PI:0,door.street||door.label,'№'+door.ref)
   // The line colour continues from the foot of the stairs to the turn.
   for(let d=flight+2;d<gate-3;d+=5){
    for(const k of [-1,1]){
     const x=k*.19
     quad(0xffcc48,point(at(d),x,ground+.018),point(at(d+.23),0,ground+.018),
      point(at(d+.32),0,ground+.018),point(at(d+.09),x,ground+.018))
    }
   }
  }
  // Keep the first metre of ceiling high enough for the ascending flight.
  const roof=s=>Math.min(-.106,ground+3.45+Math.max(0,9.3-Math.min(s,L-s))*.315)
  const {panels:n,stalls}=path
  for(let i=0;i<n;i++){
   const a=6+(L-12)*i/n,b=6+(L-12)*(i+1)/n,mid=(a+b)*.5
   const lit=.8+.23*Math.cos((mid-gate)*1.46)
   const h=roof(a),g=roof(b)
   const opening=Math.abs(mid-gate)<1.53
   for(const k of [-1,1]){
    const x=k*1.465
    const shop=stalls.some(w=>w.side===k&&i>=w.start&&i<w.start+7)
    const low=shop?ground+2.59:opening&&(k>0||path.outward)?ground+2.53:ground
    quad(0xbfc4bd,point(a,x,low),point(b,x,low),point(b,x,g+.055),point(a,x,h+.055),.36*lit,lit)
    if(low===ground){
     for(let j=0;j<7;j++){
      const y=ground+.47*j
      const stone=lyulin?[0x626066,0x736d68,0x746e6e,0x7d7772][(i+j*3)%4]:j===4?0x176186:0xd9d7c8
      side(a+.006,b-.006,k*1.455,y,y+.46,j===0?0x4c5c6a:stone,lit*(j?.68:.4),lit*(j?.88:.58))
     }
     if(lyulin){
      // Cladding on the piers flanking the walkway. Leave the gate clear.
      if(i%8===0){
       for(const s of [a,b])quad(0xc9bdab,point(s,1.457*k,ground),point(s,1.37*k,ground),point(s,1.37*k,h),point(s,1.457*k,h),.33,lit)
       for(let j=0;j<7;j++)side(a,b,k*1.37,ground+j*.48,ground+(j+1)*.48-.012,0xf3ebdb,.69+.05*j,lit)
      }
     }else if(park&&a>flight+.15&&b<L-flight-.15){
      // An original continuous mountain-and-forest mural. Build it on
      // the curved wall, leaving real gaps at the stalls and cross passages.
      const ridge=(d,n)=>ground+2.39-n*.52+.32*Math.sin(.84*d+2*n+k)+.145*Math.cos(d*1.6-n)
      side(a,b,k*1.449,ground+.23,ground+3.16,0xef9266,lit*.58,lit)
      for(let j=0;j<3;j++){
       const x=k*(1.442-j*.007),h=ground+.22
       quad([0x945376,0x235975,0x10726d][j],point(a,x,h),point(b,x,h),
        point(b,x,ridge(b,j)),point(a,x,ridge(a,j)),lit*.59,lit*1.22)
      }
      if(i%3!==1){
       const x=k*1.416,base=ground+.22,top=base+1.12+.55*Math.sin(mid*.66)
       for(const y of [0,.28,.56]){
        const w=(b-a)*(.47-.32*y)
        quad(0x103748,point(mid-w,x,top+y-.5),point(mid+w,x,top+y-.5),point(mid+.02,x,top+y),point(mid-.02,x,top+y))
       }
       side(mid-.035,mid+.035,x,base,top,0x103748)
      }
     }else{
      side(a,b,k*1.45,ground+1.81,ground+1.855,0xeeb641,lit)
      side(a,b,k*1.45,ground+.12,ground+.15,0xedc074,lit)
     }
    }else if(!shop&&k>0&&!path.inward){
     // Level threshold to the ticket hall. A short flared vestibule
     // continues at this height before the descent to the island.
     flat(a,b,ground,1.45,7.6,0xb7b8ae)
     flat(a,b,ground+.006,2.1,2.19,0xe4c078)
     flat(a,b,ground+2.56,1.45,7.6,0x596165)
     flat(a,b,ground+2.54,2.9,3.54,0xfff6d2,1.35)
     side(a,b,7.55,ground,ground+2.56,0x709aa2)
     side(a,b,7.53,ground+.4,ground+1.25,0x15699c)
     if(Math.abs(mid-gate)>1.05){
      const u=mid<gate?a:b
      quad(0xc9c6bf,point(u,1.45,ground),point(u,7.57,ground),point(u,7.57,ground+2.6),point(u,1.45,ground+2.6))
     }
    }
   }
   quad(0x5d686e,point(a,-1.47,h),point(a,1.47,h),point(b,1.47,g),point(b,-1.47,g),lit*.7)
   if(!park&&a>flight+.5&&b<L-flight-.5){
    flat(a,b-.023,h-.018,-1.455,1.455,0x453e3a,lit)
    if(i%4===0)flat(a,a+.463,h-.079,-.57,.57,0xfff5dc,1.36)
    else for(let j=1;j<=6;j++)flat(a+j*.068,a+j*.068+.022,h-.031,-1.45,1.45,0x211d1a,.72)
   }
   const s=Math.max(flight,a),t=Math.min(L-flight,b)
   if(s>=t)continue
   flat(s,t,ground-.008,-1.47,1.47,0x41494c)
   for(let j=-3;j<3;j++)flat(s,t-.007,ground,j*.49+.004,(j+1)*.49-.004,0x899396,lit*(.72+.08*Math.sin(i*3+j)))
   for(const k of [-1,1]){
    flat(s,t,ground+.009,k*1.16,k*1.235,0xf7b733,lit)
    flat(s,t,ground+.009,k*1.26,k*1.28,0xffdb79,lit)
    if(i%8<3)flat(s,t,ground+3.396,k*.96,k*1.09,0xfff9df,1.72)
   }
   if(Math.abs(mid-gate)<.51){
    flat(s,t,ground+.013,-1.43,1.43,0xfac450)
    for(let j=-5;j<=5;j++)flat(s+.017,t-.017,ground+.02,j*.243-.034,j*.243+.034,0xffdb82)
   }
  }
  const more=path.outward?.outer
  for(const k of [-1,1]){
   for(const at of [gate-1.42,gate+1.42]){
    side(at-.08,at+.08,k*1.36,ground,ground+2.54,0x124b7d,.61,1)
    if(k>0||more)side(at-.063,at+.063,k*1.346,ground+.13,ground+2.49,k>0?0x76ebff:0xffdc65,1.28)
   }
  }
  if(!path.inward){
   sign(gate,3.83,ground+1.86,Math.PI*.5,'M1   M4    ·    БИЛЕТИ','↓',2.45)
   flat(gate-.14,gate+.14,ground+.023,1.38,7.23,0xe3b230)
  }
  sign(gate,1.355,ground+2.725,Math.PI*.5,path.inward?'М    Каси  →':'М    Каси','↓')
  if(more)sign(gate,-1.355,ground+2.725,-Math.PI*.5,more.label,'↓')
  else sign(gate,-1.35,ground+1.98,-Math.PI*.5,'← №'+path.a.ref+'      №'+path.b.ref+' →','',2.24)
  const branch=more?'№'+more.a.ref+' / №'+more.b.ref:''
  sign(gate-2.85,0,ground+2.83,Math.PI,(more?'← '+branch+'   ':'')+'↑ №'+path.b.ref,'М →')
  sign(gate+2.85,0,ground+2.83,0,'← М    ↑ №'+path.a.ref,more?branch+' →':'')
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(faces)
 if(lyulin)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 group.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,map:lyulin?granite():null})))
 for(const child of group.children)child.layers.set(1)
 return group
}

// No counters, stock or signs are built for adjacent crossings until the
// walker actually descends there. The same geometry returns on a backtrack.
function furnish(group,path){
 const shops=interiorKit(group)
 const first=group.children.length
 for(const {side,center,index,width} of path.stalls){
  const p=path.sample(center,side*1.41)
  kiosk(shops,p.x,-depth,p.z,p.yaw+side*Math.PI/2,index,width)
 }
 shops.end()
 group.userData.shops=group.children.slice(first)
 for(const child of group.userData.shops)child.layers.set(1)
}

export function underpass(scene,city,low,reduced){
 const update=commuters(scene,low,reduced)
 const active=new Map(),cuts=city.apertures.value
 let lastX=Infinity,lastZ=Infinity,lastPath
 return (p,trip,eye,time)=>{
  update(trip,time,eye)
  // Keep the entire junction open. Hysteresis prevents rebuilding the
  // granite and flipping the ground mask as two entrances trade places.
  if(trip?.path!==lastPath||Math.abs(lastX-p.x)>2||Math.abs(lastZ-p.z)>2){
   lastX=p.x;lastZ=p.z;lastPath=trip?.path
   const cluster=trip?.path.end
   const selected=[]
   for(const route of city.passages||[]){
    const d=cluster&&route.end===cluster?-1:Math.min(dist(p,route.a),dist(p,route.b))
    if(d<(active.has(route)?73:58))selected.push({route,d})
   }
   const keep=new Set(selected.sort((a,b)=>a.d-b.d).slice(0,cuts.length/2).map(item=>item.route))
   for(const link of cluster?.links||[])keep.add(link)
   for(const [route,mesh] of active)if(!keep.has(route)){
    scene.remove(mesh);active.delete(route)
    for(const child of mesh.children){
     child.dispose?.();child.geometry.dispose();child.material.map?.dispose();child.material.dispose()
    }
   }
   let n=0
   for(const path of keep){
    if(!active.has(path)){
     const mesh=build(path)
     active.set(path,mesh);scene.add(mesh)
    }
    if(!path.inner)for(const d of [path.a,path.b])cuts[n++].set(d.x,d.z,Math.sin(d.yaw),Math.cos(d.yaw))
   }
   while(n<cuts.length)cuts[n++].set(1e6,1e6,0,1)
  }
  for(const [route,mesh] of active){
   const inside=trip?.path===route
   mesh.visible=!trip||trip.path.end===route.end||eye.y>-.6
   if(inside&&!route.inner&&!mesh.userData.shops)furnish(mesh,route)
   if(mesh.userData.shops)for(const child of mesh.userData.shops)child.visible=inside
   for(const child of mesh.children)if(child.userData.sign)child.visible=child.position.distanceToSquared(eye)>1.95
  }
 }
}

// Sample along the same curve as the walker. Limit both the side arm and
// camera height, including when looking back up through the street opening.
export function followStairs(trip,look,tilt,pos,target){
 const {path,s,side}=trip,here=path.sample(s,side)
 const angle=look-here.yaw
 const across=Math.sin(angle)
 // At a junction the camera can stay in the corridor behind you.
 // Reeling it all the way in here hides one of the arrows on phones.
 const along=Math.cos(angle)
 const behind=across>0?path.inward:path.outward
 const off=s-path.length/2
 const opening=behind&&Math.abs(across)>.88
 const reach=opening?clamp((1.17-Math.abs(off-along*2.35))/.5,0,1)*2.65:0
 const back=Math.min(3.47,Math.abs(across)<.01?10:(1.23+reach-Math.sign(across)*side)/Math.abs(across))
 const t=s-along*back,shift=side+across*back+.29*along
 const eye=reach&&Math.abs(shift)>1.46?
  behind.sample(across>0?behind.length-shift:-shift,clamp(t-path.length/2,-1.2,1.2)):
  path.sample(t,clamp(shift,-1.23,1.23))
 const near=path.inner?12:Math.min(t,path.length-t)
 // Start ducking under the lintel before the camera reaches it. Ease
 // the arm back to the outside shoulder position at the pavement.
 const roof=Math.min(2.36,-.23+Math.max(0,5.75-near)*.96,-depth+3.28+Math.max(0,9.3-near)*.315+Math.max(0,5.75-near)*.65)
 const ramp=path.inner?1:clamp((Math.min(s,path.length-s)-.12)/1.62,0,1)
 const mix=ramp*ramp*(3-2*ramp)
 const y=Math.min(roof,Math.max(here.y+1.53,eye.y+2.16+tilt*1.6))
 pos.x+=(eye.x-pos.x)*mix;pos.y+=(y-pos.y)*mix;pos.z+=(eye.z-pos.z)*mix
 const aim=walk(here,look,.16,.21)
 target.x+=(aim.x-target.x)*mix;target.z+=(aim.z-target.z)*mix
 target.y+=(here.y+1.18+Math.max(0,2-back)*.28-target.y)*mix
}
