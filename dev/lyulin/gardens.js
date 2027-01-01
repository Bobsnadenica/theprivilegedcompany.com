import * as T from '../wreckshift/vendor/three.module.min.js'
import {rand} from './world.js'

// The low front gardens have individual sprays instead of a solid green
// box. Draw leaves, stems and blooms once. Vertex colour keeps the lower
// branches in shade even without real-time shadows on a phone.
function sprays(flowers,low){
 const canvas=document.createElement('canvas'),p=canvas.getContext('2d')
 canvas.width=canvas.height=256
 const random=rand(flowers?427:334)
 for(let i=0;i<80;i++){
  const lean=(random()-.5)*208
  const x=126+lean,y=16+Math.abs(lean)*.49+random()*84
  const tx=124+lean*.7,ty=260
  p.lineWidth=1+random()*1.7;p.strokeStyle='#615c31'
  p.beginPath();p.moveTo(tx,ty);p.lineTo(x,y);p.stroke()
  for(let j=0;j<20;j++){
   const k=j/20,side=j%2?1:-1
   const u=tx+(x-tx)*k+side*(4+random()*6),v=ty+(y-ty)*k
   const value=.27+random()*.48+(1-v/256)*.46
   p.fillStyle=`rgb(${145*value},${177*value},${72*value})`
   p.beginPath();p.ellipse(u,v,7+random()*7,3+random()*5,side*-.6+random()-.5,0,Math.PI*2);p.fill()
  }
  if(flowers&&i%3===0){
   p.fillStyle=i%2?'#ffede3':'#ffb991'
   for(let j=0;j<6;j++){
    const a=1.047*j
    p.beginPath();p.arc(x+5*Math.cos(a),y+5*Math.sin(a),4.3,0,Math.PI*2);p.fill()
   }
   p.fillStyle='#ffba36';p.fillRect(x-2.5,y-2.5,5,5)
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const pos=[],uv=[],normals=[],tints=[],index=[]
 const n=low?4:6
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a)
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const h=i%2?.79:1,r=.07+v*(i%2?.31:.11),x=(u-.5)*.81
   pos.push(x*c+r*s,h*v,-x*s+r*c)
   uv.push(u,v);normals.push(.6*s,.8,.6*c)
   const light=v?1:.46
   tints.push(light,light,light)
  }
  const j=i*4
  index.push(j,j+1,j+2,j,j+2,j+3)
 }
 const g=new T.BufferGeometry()
 for(const [name,values,k] of [['position',pos,3],['uv',uv,2],['normal',normals,3],['color',tints,3]])
  g.setAttribute(name,new T.Float32BufferAttribute(values,k))
 g.setIndex(index)
 const mat=new T.MeshLambertMaterial({vertexColors:true,map,transparent:false,alphaTest:.34,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
 }
 return {g,mat}
}

// Short offline-clipped runs. 0 is an illustrative bed under panel blocks,
// 1 is a footpath verge. 2–4 sample mapped hedges, flowerbeds and scrub.
// Never put a blocking volume on a walkable doorstep or on a footpath.
export function gardenSites(runs,low,parts){
 for(const [kind,x,z,u,v] of runs){
  const dx=u-x,dz=v-z
  const length=Math.hypot(dx,dz)
  if(length<.35)continue
  const seed=Math.imul(Math.round(x*10),9137)^Math.imul(Math.round(z*10),73831)^kind
  parts.push({x:(x+u)*.5,z:(z+v)*.5,r:(kind===1?38:low?52:78)+length*.5,
   bed:{kind,seed,length,yaw:Math.atan2(dx,dz)}})
 }
}

// One temporary approach per life, in metres along the actual porch normal.
// Join a crossing footpath where possible and always stop before the road.
export function frontWalk(door,city){
 const {x,z,yaw}=door,nx=-Math.sin(yaw),nz=-Math.cos(yaw)
 let length=14
 for(const row of city.data.roads){
  if(row[0]>=4)continue
  for(let i=3;i<row.length-2;i+=2){
   const a=row[i]-x,b=row[i+1]-z,c=row[i+2]-x,d=row[i+3]-z
   const u=a*nz-b*nx,v=c*nz-d*nx
   if(u*v>0||Math.abs(u-v)<.001)continue
   const t=u/(u-v),s=(a+t*(c-a))*nx+(b+t*(d-b))*nz
   if(s>1.3&&s<length)length=s
  }
 }
 for(let i=.5;i<length+.25;i+=.25){
  const r=city.street(x+i*nx,z+i*nz)
  if(r.d<r.w/2+.18){length=Math.max(0,i-.25);break}
 }
 return {x,z,yaw,nx,nz,length,half:1.45,clear:Math.max(6,length)}
}

// Clip the whole planted strip, including its stone border and ground shadow.
// Keep the two surviving ends in their original positions. Source data is shared
// with the map and must stay intact when the next character gets a new block.
export function plantBesideWalk(part,near,path,plant){
 const {x,z,bed}=part,half=bed.length/2
 const dx=x-path.x,dz=z-path.z
 if(dx*dx+dz*dz>(half+path.clear+4)**2)return plant(part,near)
 const s=Math.sin(bed.yaw),c=Math.cos(bed.yaw)
 // Foliage extends up to 1 m from a stem and jitters by 0.275 m.
 const margin=bed.kind===1?1.65:1.3
 let lo=-half,hi=half
 function clip(offset,dir,min,max){
  if(Math.abs(dir)<1e-8)return offset>=min&&offset<=max
  const a=(min-offset)/dir,b=(max-offset)/dir
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
  return hi>lo
 }
 const w=path.half+margin
 if(!clip(dx*path.nz-dz*path.nx,s*path.nz-c*path.nx,-w,w)||
    !clip(dx*path.nx+dz*path.nz,s*path.nx+c*path.nz,-margin,path.clear+margin))return plant(part,near)
 function keep(a,b){
  if(b-a<.35)return
  const k=(a+b)*.5
  plant({x:x+k*s,z:z+k*c,bed:{...bed,length:b-a}},near)
 }
 keep(-half,lo);keep(hi,half)
}

export function gardens(batch,low,batches,tuft,soften){
 const a=sprays(false,low),b=sprays(true,low)
 for(const spray of [a,b])soften(spray.mat,'garden-view')
 const green=batch(a.g,low?300:640,false,a.mat),bloom=batch(b.g,low?116:256,false,b.mat)
 const herbs=batch(tuft.g,low?340:720,false,tuft.mat)
 const stone=batch(new T.BoxGeometry(),low?184:448,false)
 const shadow=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),low?144:300,false,
  new T.MeshBasicMaterial({map:groundShade(),depthWrite:false,transparent:true}))
 const pose=new T.Object3D(),tint=new T.Color()
 const finishes=[0xc0b7a3,0x899688,0xafa79c,0xcacbc2,0xa59c83]
 const tones=[0xd6e8ac,0x9eca9e,0x86b9ae,0xffffbb,0xb6cca6,0xe6eaca]
 const petals=[0xffc7ba,0xfffcf4,0xffd0ef,0xffef8e,0xffbbad]
 function put(id,color,x,y,z,w,h,d,yaw){
  const mesh=batches[id]
  if(mesh.count>=mesh.instanceMatrix.count)return
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.y=yaw;pose.updateMatrix()
  mesh.setMatrixAt(mesh.count,pose.matrix)
  mesh.setColorAt(mesh.count++,tint.set(color))
 }
 return ({x,z,bed},near)=>{
  const {kind,yaw,length,seed}=bed
  const s=Math.sin(yaw),c=Math.cos(yaw),random=rand(seed)
  const verge=kind===1,edged=(kind===0&&random()<.58)||kind===3
  const height=kind===4?.72+random()*.76:.44+random()*.63
  if(verge){
   // Tufts in loose groups with empty stretches of worn grass between.
   const patches=Math.ceil(length/4.5)
   for(let i=0;i<patches;i++){
    const k=length*((i+.2+random()*.6)/patches-.5)
    const base=.09+random()*.21
    for(let j=0;j<5;j++){
     const along=k+random()*.94-.47,side=random()*.48-.24
     const size=.6+random()*.61
     put(herbs,j%2?0xa9a651:0x809747,x+s*along+c*side,0,z+c*along-s*side,
      size,base*(.72+random()*.48),size,random()*6)
    }
   }
   return
  }
  const planted=kind===3||edged&&random()<.65
  const tone=tones[Math.floor(random()*tones.length)],petal=petals[Math.floor(random()*petals.length)]
  const n=Math.max(1,Math.floor(length/.82))
  put(shadow,edged?0xa88160:0x90a76e,x,.013,z,2.05,1,length+.7,yaw)
  for(let i=0;i<n;i++){
   const k=(i+.5+random()*.32-.16)/n-.5
   const offset=(random()-.5)*.55
   const u=x+length*k*s+offset*c,v=z+length*k*c-offset*s
   const h=height*(.73+.54*random()),wide=1.04+random()*.76
   const flowers=planted&&random()<.44
   put(flowers?bloom:green,flowers?petal:i%4?tone:0xdaefba,u,-.008,v,wide,h,wide*.93,yaw+random()*5)
  }
  if(!near||!edged)return
  const count=Math.ceil(length/1.26),width=length/count
  const finish=finishes[Math.floor(random()*finishes.length)]
  // The wall is to the left of the oriented exterior normal.
  for(let i=0;i<count;i++){
   const k=(i+.5)*width-length*.5
   const drift=.65+random()*.045
   if(random()<.055)continue
   put(stone,random()<.23?0xd4cfc1:finish,x+k*s+drift*c,.041,z+k*c-drift*s,
    .129,.107+random()*.117,width-.033,yaw+random()*.042-.021)
  }
 }
}

function groundShade(){
 const c=document.createElement('canvas');c.width=64;c.height=128
 const p=c.getContext('2d')
 const g=p.createLinearGradient(0,0,64,0)
 for(const [x,a] of [[0,0],[.21,.56],[.5,.87],[.79,.56],[1,0]])g.addColorStop(x,'rgba(61,56,41,'+a+')')
 p.fillStyle=g;p.fillRect(0,0,64,128)
 p.globalCompositeOperation='destination-in'
 const mask=p.createLinearGradient(0,0,0,128)
 for(const [x,color] of [[0,'transparent'],[.11,'black'],[.89,'black'],[1,'transparent']])mask.addColorStop(x,color)
 p.fillStyle=mask;p.fillRect(0,0,64,128)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
