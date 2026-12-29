import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,clamp,walk} from './world.js'
import {depth,lip,steps,tread,riser,flight} from './passage.js'

// Build the two flights and the curved connection in street coordinates.
// All solid surfaces, handrails and inlays share one indexed vertex buffer.
function build(path){
 const group=new T.Group()
 const vertices=[],colors=[],faces=[]
 const {length:L,sample}=path,ground=-depth
 const gate=L/2
 const color=new T.Color()
 const point=(s,x,y)=>{
  const p=sample(s,x)
  return [p.x,y,p.z]
 }
 function quad(tint,a,b,c,d,shade=1,end=shade){
  const n=vertices.length/3
  vertices.push(...a,...b,...c,...d)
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
  canvas.width=1024;canvas.height=184
  const c=canvas.getContext('2d')
  c.fillStyle='#102f47';c.fillRect(0,0,1024,184)
  c.fillStyle='#f9b534';c.fillRect(0,172,1024,12)
  c.fillStyle='#f2faff';c.font='bold 86px Arial';c.textBaseline='middle'
  c.fillText(text,42,91,664)
  c.fillStyle='#ffcb54';c.font='bold 82px Arial';c.textAlign='right'
  c.fillText(accent,970,91,244)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width*184/1024),new T.MeshBasicMaterial({map}))
  const p=sample(s,x)
  mesh.rotation.y=p.yaw+angle
  mesh.position.set(p.x,y,p.z)
  group.add(mesh)
 }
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
    quad(0xb5c4c6,point(s,x,u),point(t,x,u-riser),point(t,x,u-riser+.055),point(s,x,u+.055),.49,1.08)
    quad(0xd0d5d2,point(s,x,u+.055),point(t,x,u-riser+.055),point(t,x+.053*k,u-riser+.055),point(s,x+.053*k,u+.055))
    if(i%4===0)side(s,at(a+.046),x,h,u,0x6a8390)
    if(i<17)side(s,at(Math.min(6.035,a+tread)),1.44*k,h-.05,.016,0xb7b5a7,.5,i%2?.87:.96)
   }
  }
  const top=at(6)
  quad(0x4c5560,point(top,-1.48,-.11),point(top,1.48,-.11),point(top,1.48,.02),point(top,-1.48,.02))
  for(const k of [-1,1])side(at(.61),at(6.02),k*1.457,-3.3,.014,0x8a8882)
  sign(at(flight+1),0,ground+2.775,reverse?Math.PI:0,'Изход №'+(reverse?path.b:path.a).ref,'↑')
 }
 // Keep the first metre of ceiling high enough for the ascending flight.
 const roof=s=>Math.min(-.106,ground+3.45+Math.max(0,9.3-Math.min(s,L-s))*.315)
 const n=Math.ceil((L-12)/.51)
 for(let i=0;i<n;i++){
  const a=6+(L-12)*i/n,b=6+(L-12)*(i+1)/n,mid=(a+b)*.5
  const lit=.8+.23*Math.cos((mid-gate)*1.46)
  const h=roof(a),g=roof(b)
  const opening=Math.abs(mid-gate)<1.53
  for(const k of [-1,1]){
   const x=k*1.465
   const low=opening&&k>0?ground+2.53:ground
   quad(0xbfc4bd,point(a,x,low),point(b,x,low),point(b,x,g+.055),point(a,x,h+.055),.36*lit,lit)
   if(low===ground){
    for(let j=0;j<7;j++){
     const y=ground+.47*j
     side(a+.006,b-.006,k*1.455,y,y+.46,j===0?0x4c5c6a:j===4?0x176186:0xd9d7c8,lit*(j?.68:.4),lit*(j?.88:.58))
    }
    side(a,b,k*1.45,ground+1.81,ground+1.855,0xeeb641,lit)
    side(a,b,k*1.45,ground+.12,ground+.15,0xedc074,lit)
   }else{
    // Recessed platform access. A turn into this opening takes the same
    // walker to the associated bay of the concourse.
    side(a,b,2.1,ground,ground+2.65,0x143245)
    for(const s of [a,b])quad(0x1e5478,point(s,1.4,ground),point(s,2.15,ground),point(s,2.15,ground+2.56),point(s,1.4,ground+2.56))
    flat(a,b,ground,1.39,2.13,0x244662)
   }
  }
  quad(0x5d686e,point(a,-1.47,h),point(a,1.47,h),point(b,1.47,g),point(b,-1.47,g),lit*.7)
  const s=Math.max(flight,a),t=Math.min(L-flight,b)
  if(s>=t)continue
  flat(s,t,ground-.008,-1.47,1.47,0x41494c)
  for(let j=-3;j<3;j++)flat(s,t-.007,ground,j*.49+.004,(j+1)*.49-.004,0x899396,lit*(.72+.08*Math.sin(i*3+j)))
  for(const k of [-1,1]){
   flat(s,t,ground+.009,k*1.16,k*1.235,0xf7b733,lit)
   flat(s,t,ground+.009,k*1.26,k*1.28,0xffdb79,lit)
   if(i%8<3)flat(s,t,ground+3.396,k*.96,k*1.09,0xfff9df,1.72)
  }
  if(Math.abs(mid-gate)<.51)flat(s,t,ground+.013,.08,1.43,0xfac450)
 }
 sign(gate,1.355,ground+2.725,Math.PI*.5,'М    Перон','↓')
 sign(gate-2.85,0,ground+2.83,Math.PI,'↑   Изход','M  →')
 sign(gate+2.85,0,ground+2.83,0,'↑   Изход','←  M')
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(faces)
 group.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 return group
}

export function underpass(scene,city){
 let current=null,mesh
 return (p,trip)=>{
  let next=trip?.path||null,range=34
  if(!trip)for(const route of city.passages||[]){
   const d=Math.min(dist(p,route.a),dist(p,route.b))
   if(d<range){range=d;next=route}
  }
  if(current===next)return
  if(current){
   scene.remove(mesh)
   for(const child of mesh.children){
    child.geometry.dispose();child.material.map?.dispose();child.material.dispose()
   }
  }
  current=next
  if(next){
   mesh=build(next);scene.add(mesh)
   for(const [i,d] of [next.a,next.b].entries())city.apertures.value[i].set(d.x,d.z,Math.sin(d.yaw),Math.cos(d.yaw))
  }else for(const v of city.apertures.value)v.set(1e6,1e6,0,1)
 }
}

// Sample along the same curve as the walker. Limit both the side arm and
// camera height, including when looking back up through the street opening.
export function followStairs(trip,look,tilt,pos,target){
 const {path,s,side}=trip,here=path.sample(s,side)
 const angle=look-here.yaw
 const across=Math.sin(angle)
 const back=Math.min(3.47,Math.abs(across)<.01?10:(1.23-Math.sign(across)*side)/Math.abs(across))
 const t=s-Math.cos(angle)*back
 const eye=path.sample(t,clamp(side+across*back+.29*Math.cos(angle),-1.23,1.23))
 const near=Math.min(t,path.length-t)
 // Start ducking under the lintel before the camera reaches it. Ease
 // the arm back to the outside shoulder position at the pavement.
 const roof=Math.min(2.36,-.23+Math.max(0,5.75-near)*.96,-depth+3.28+Math.max(0,9.3-near)*.315+Math.max(0,5.75-near)*.65)
 const ramp=clamp((Math.min(s,path.length-s)-.12)/1.62,0,1)
 const mix=ramp*ramp*(3-2*ramp)
 const y=Math.min(roof,Math.max(here.y+1.53,eye.y+2.16+tilt*1.6))
 pos.x+=(eye.x-pos.x)*mix;pos.y+=(y-pos.y)*mix;pos.z+=(eye.z-pos.z)*mix
 const aim=walk(here,look,.16,.21)
 target.x+=(aim.x-target.x)*mix;target.z+=(aim.z-target.z)*mix
 target.y+=(here.y+1.18+Math.max(0,2-back)*.28-target.y)*mix
}
