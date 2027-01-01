import * as T from '../wreckshift/vendor/three.module.min.js'
import {colors} from './sites.js?v=links51'
import {dist} from './world.js'

// One translucent draw per site. Use the actual extruded wall perimeters
// including setbacks and changes in height. Preserve opaque street depth.
function trace(site,shells,time){
 const xyz=[],uv=[],faces=[]
 const {blocks,area,primary}=site.funding
 function edge(a,b,h){
  const dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz)
  if(len<.1)return
  const n=xyz.length/3,offset=area?0:.19
  const x=-dz/len*offset,z=dx/len*offset
  xyz.push(a.x+x,.12,a.y+z,b.x+x,.12,b.y+z,b.x+x,h,b.y+z,a.x+x,h,a.y+z)
  uv.push(0,0,len,0,len,h,0,h)
  faces.push(n,n+1,n+2,n,n+2,n+3)
 }
 if(area){
  const points=area.map(([x,z])=>new T.Vector2(x,z))
  points.forEach((v,i)=>edge(v,points[(i+1)%points.length],1.26))
 }else for(const id of blocks)for(const shell of shells.get(id)||[]){
  for(const {a,b} of shell.sides)edge(a,b,shell.top+.29)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(faces)
 geometry.computeBoundingSphere()
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{tint:{value:new T.Color(colors[primary.level]).multiplyScalar(1.43)},time},
  vertexShader:`
    varying vec2 coord,other;
    attribute vec2 opposite;
    void main(){
      coord=uv;other=opposite;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 coord,other;
    uniform vec3 tint;
    uniform float time;
    void main(){
      // Surface distances in metres stay fixed as the player approaches.
      vec2 m=max(fwidth(coord),vec2(.0001));
      vec2 edge=min(other,coord);
      float side=1.-smoothstep(.035,.065+1.25*m.x,edge.x);
      float rim=1.-smoothstep(.21,.32+1.25*m.y,edge.y);
      float halo=exp(-edge.y*1.52);
      float wash=.096+.034*sin(1.76*time+coord.y*.48);
      float intensity=max(max(side*.76,rim),max(.4*halo,wash));
      gl_FragColor=vec4(tint,intensity);
    }`
 })
 // Dual coordinates provide a crisp lit band on the roof as well as the base.
 const limit=[]
 for(let i=0;i<uv.length;i+=8){
  const w=uv[i+2],h=uv[i+5]
  limit.push(w,h,0,h,0,0,w,0)
 }
 geometry.setAttribute('opposite',new T.Float32BufferAttribute(limit,2))
 const mesh=new T.Mesh(geometry,material)
 mesh.userData.site=site
 return mesh
}

export function facades(scene,city,reduced){
 const clock={value:0},meshes=new Map(),selectable=[],ray=new T.Raycaster()
 function draw(sites,viewer,time){
  clock.value=reduced?0:time
  selectable.length=0
  for(const m of meshes.values())m.visible=false
  function show(site){
   if(!site.funding||dist(site,viewer)>254)return
   if(!meshes.has(site)){
    const mesh=trace(site,city.shells,clock)
    scene.add(mesh);meshes.set(site,mesh)
   }
   const mesh=meshes.get(site)
   mesh.visible=true;selectable.push(mesh)
  }
  for(const site of sites){
   show(site)
   if(site.hall)show(site.hall)
  }
 }
 function pick(camera,x,y){
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
  const hit=ray.intersectObjects(selectable,false)[0]
  if(!hit)return
  // Never pick a facade through another building.
  const test=new T.Vector3()
  for(let t=.5;t<hit.distance-.5;t+=.8){
   ray.ray.at(t,test)
   if(city.blocks(test.x,test.z,0,test.y))return
  }
  return hit.object.userData.site
 }
 return {draw,pick}
}
