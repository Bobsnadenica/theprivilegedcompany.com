import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp,walk,rand} from './world.js'
import {createPerson,footContact} from './people.js?v=ride40'

export function texture(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

// One instanced draw per finish, even in a supermarket with thousands of items.
export function batch(parent,material=new T.MeshLambertMaterial(),geometry=new T.BoxGeometry()){
 const transforms=[],colors=[]
 const obj=new T.Object3D()
 function add(color,x,y,z,w,h,d,angle=0,yaw=0){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,yaw,angle,'YXZ')
  obj.updateMatrix();transforms.push(obj.matrix.clone());colors.push(new T.Color(color))
 }
 add.end=()=>{
  if(!transforms.length)return
  const mesh=new T.InstancedMesh(geometry,material,transforms.length)
  transforms.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i])})
  parent.add(mesh)
 }
 return add
}

// Pack wayfinding, station names and storefronts into one sheet per room.
export function signs(parent,density=1){
 const placements=[],entries=new Map()
 function add(words,x,y,z,w,h,angle=0,background='#102639',ink='#fff9de'){
  const key=[words,background,ink].join('|')
  if(!entries.has(key))entries.set(key,{words,background,ink,i:entries.size})
  placements.push({x,y,z,w,h,angle,i:entries.get(key).i})
 }
 add.end=()=>{
  const rows=Math.ceil(entries.size/2)
  if(!rows)return
  const map=texture(1024*density,80*rows*density,c=>{
   c.scale(density,density)
   c.textAlign='center';c.textBaseline='middle'
   c.font='bold 48px Arial'
   for(const {words,background,ink,i} of entries.values()){
    const x=(i%2)*512,y=Math.floor(i/2)*80
    c.fillStyle=background;c.fillRect(x,y,512,80)
    c.fillStyle=ink;c.fillText(words,x+256,y+42,476)
   }
  })
  const pos=[],uv=[]
  for(const {x,y,z,w,h,angle,i} of placements){
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const u=(a-.5)*w
    pos.push(x+Math.cos(angle)*u,y+(b-.5)*h,z-Math.sin(angle)*u)
    uv.push((i%2+.012+.976*a)/2,1-(Math.floor(i/2)+.05+.9*(1-b))/rows)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  parent.add(new T.Mesh(geo,new T.MeshBasicMaterial({map})))
 }
 return add
}

export function interior(light=0xfff3df){
 const scene=new T.Scene()
 scene.background=new T.Color(0x16273a)
 scene.fog=new T.FogExp2(0x637787,.018)
 const sun=new T.DirectionalLight(light,1.58)
 sun.position.set(-4,8,-2)
 scene.add(new T.HemisphereLight(0xfffcf5,0xc0d0e7,2.1),sun)
 return interiorKit(scene)
}
export function interiorKit(scene){
 const box=batch(scene),lit=batch(scene,new T.MeshBasicMaterial()),sign=signs(scene)
 const tube=batch(scene,new T.MeshLambertMaterial(),new T.CylinderGeometry(.5,.5,1,12))
 const glass=batch(scene,new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false}))
 return {scene,box,lit,tube,sign,glass,end(){for(const b of [box,tube,lit,sign,glass])b.end()}}
}

// Granite, joints and reflected strips of light baked once, no reflection pass.
export function tileFloor(scene,x,z,w,d,base,spacing=.75,fixtures=[]){
 const rng=rand(117),n=8
 const map=texture(512,512,c=>{
  c.fillStyle='#787777';c.fillRect(0,0,512,512)
  for(let i=0;i<n*n;i++){
   const k=Math.round(rng()*12)
   c.fillStyle='rgb('+base.map(v=>v+k).join(',')+')'
   c.fillRect(i%n*64+1,Math.floor(i/n)*64+1,63,63)
  }
  for(let i=0;i<32000;i++){
   c.fillStyle=i%2?'#473f3929':'#fffbe72e'
   c.fillRect(rng()*512,rng()*512,1+rng()*1.5,rng()*2)
  }
  const shade=c.createLinearGradient(0,0,512,0)
  for(const [p,a] of [[0,0],[.28,.07],[.46,.19],[.48,.31],[.52,.31],[.54,.19],[.74,.06],[1,0]])shade.addColorStop(p,'rgba(255,255,255,'+a+')')
  c.fillStyle=shade;c.fillRect(0,0,512,512)
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(w/(spacing*n),d/(spacing*n))
 // The room is static. Bake contact shadows, wall falloff and pools of
 // ceiling light into a single-channel occlusion map instead of per-lamp lights.
 const sm=18,occlusion=texture(Math.ceil(w*sm),Math.ceil(d*sm),(c,W,H)=>{
  c.fillStyle='#f8f8f8';c.fillRect(0,0,W,H)
  const light=c.createLinearGradient(0,0,W,0)
  for(const [p,a] of [[0,.56],[.045,.14],[.23,0],[.44,.15],[.59,.01],[.89,.14],[.96,.18],[1,.54]])light.addColorStop(p,'rgba(0,0,0,'+a+')')
  c.fillStyle=light;c.fillRect(0,0,W,H)
  for(let i=0;i<H;i+=sm*6){
   const shade=c.createLinearGradient(0,i,0,i+sm*6)
   for(const [p,a] of [[0,.11],[.45,0],[.55,.01],[1,.11]])shade.addColorStop(p,'rgba(0,0,0,'+a+')')
   c.fillStyle=shade;c.fillRect(0,i,W,sm*6)
  }
  for(const f of fixtures){
   for(const [blur,alpha,offset] of [[.63,.37,.22],[.17,.54,0]]){
    c.fillStyle='#222';c.shadowColor='rgba(0,0,0,'+alpha+')'
    c.shadowBlur=blur*sm;c.shadowOffsetX=offset*sm;c.shadowOffsetY=offset*sm
    c.fillRect((w/2+f.x-x-f.w/2)*sm,(d/2+f.z-z-f.d/2)*sm,f.w*sm,f.d*sm)
   }
  }
 })
 occlusion.colorSpace=T.NoColorSpace;occlusion.channel=1
 const geo=new T.PlaneGeometry(w,d)
 geo.setAttribute('uv1',geo.attributes.uv)
 const floor=new T.Mesh(geo,new T.MeshStandardMaterial({map,aoMap:occlusion,roughness:.48}))
 floor.rotation.x=-Math.PI/2;floor.position.set(x,0,z);scene.add(floor)
}

export function walker(seed=0,bag=false,person,role){
 const model=createPerson(seed,bag,false,role)
 const map=texture(64,64,c=>{
  const g=c.createRadialGradient(32,32,1,32,32,32)
  g.addColorStop(0,'#141521b0');g.addColorStop(1,'#14152100')
  c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(1.8,1.45),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2
 footContact(shadow,model)
 return (scene,x,y,z,yaw,t,speed=0,visible=true,talking=false,body=null)=>{
  if(model.parent!==scene)scene.add(model,shadow)
  if(person)model.userData.dress(person.life)
  model.visible=shadow.visible=visible
  if(!visible)return
  model.position.set(x,y+.033,z);model.rotation.y=yaw
  model.userData.tick(t,speed,false,talking,0,0,body)
  shadow.position.set(x,y+.046,z)
  shadow.rotation.z=yaw
 }
}

// Pull in front of shelving, columns or walls rather than filming through them.
export function follow(camera,p,blocked,rise=0){
 let len=camera.aspect<.94?4.05:3.72
 for(let i=.32;i<len;i+=.12){
  const q=walk(p,p.look,-i)
  if(blocked(q.x,q.z)){len=Math.max(.29,i-.15);break}
 }
 const eye=walk(p,p.look,-len),focus=walk(p,p.look,.82)
 camera.position.set(eye.x,rise+Math.min(3.82,2.38+Math.max(0,2.05-len)*.64),eye.z)
 camera.lookAt(focus.x,1.24+rise,focus.z)
 camera.fov=(camera.aspect<.94?76:62)+clamp((2.3-len)*6,0,12)
}
