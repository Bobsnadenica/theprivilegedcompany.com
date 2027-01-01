import * as T from '../wreckshift/vendor/three.module.min.js'
import {rand} from './world.js'
import {fieldShader} from './district-light.js?v=street30'

// Only the moving grid is local. Roots, colours, flower patches and wind
// phase are keyed to fixed city cells so they stay put on a return walk.
export function gridSpec(low){
 const side=low?56:90,spacing=low?.455:.41
 return {side,spacing,radius:(side/2-2)*spacing}
}
export function tileCorner(v,radius,size){
 return Math.floor((v-radius)/size)*size
}

// Submit the centre first. Each square ring fills the next (2r)²
// instances so a phone can shrink the visible patch without reallocating.
export function gridCells(side){
 const cells=new Float32Array(side*side*2)
 let k=0
 function add(x,z){cells[k++]=x;cells[k++]=z}
 for(let r=1;r<=side/2;r++){
  for(let i=-r;i<r;i++){add(i,-r);add(i,r-1)}
  for(let i=1-r;i<r-1;i++){add(-r,i);add(r-1,i)}
 }
 return cells
}

function meadow(){
 const canvas=document.createElement('canvas'),random=rand(4408)
 canvas.width=1024;canvas.height=144
 const c=canvas.getContext('2d')
 for(let j=0;j<4;j++){
  const cx=j*256+128
  for(let i=0;i<156;i++){
   const h=(.3+.67*random())*(j===1?.79:1),root=(random()-.5)*183
   const x=cx+root,y=146-h*138*(1-.46*Math.abs(root)/100)
   const tip=x+root*.15+(random()-.5)*46,base=2.2+random()*5
   const value=192+random()*62
   c.fillStyle=`rgb(${value},${value},${value*.97})`
   c.beginPath()
   c.moveTo(x-base,145);c.quadraticCurveTo(x-1,y+12,tip,y)
   c.quadraticCurveTo(x+2,y+22,x+base,145);c.fill()
  }
  if(j<2)continue
  for(let i=0;i<(j===2?5:3);i++){
   const x=cx+(random()-.5)*154,y=9+random()*64
   c.strokeStyle='#a5af73';c.lineWidth=1.5
   c.beginPath();c.moveTo(cx+(x-cx)*.82,144);c.quadraticCurveTo(x,y+21,x,y);c.stroke()
   c.fillStyle=j===2?'#fffbd7':'#ffc630'
   for(let p=0;p<6;p++){
    const a=p*Math.PI/3
    c.beginPath();c.ellipse(x+Math.cos(a)*3.1,y+Math.sin(a)*3.1,3.8,1.94,a,0,Math.PI*2);c.fill()
   }
   c.fillStyle='#ffae20';c.fillRect(x-2,y-2,4,4)
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

const seed=`
 attribute vec2 cell;
 uniform sampler2D lawn00,lawn01,lawn10,lawn11;
 uniform vec2 grassCentre,tileStart;
 uniform float pitch,tileSide,radius,wind,snow;
 uniform vec4 entrances[6],homeExit;
 uniform vec2 pathSize;
 varying vec3 bladeTint;
 // An integer lattice avoids sin-based hashes losing precision on phones.
 vec3 scatter(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yxz+33.33);
  return fract((q.xxy+q.yzz)*q.zyx);
 }
 vec3 readLawn(vec2 tile){
  vec2 uv=fract(tile);
  uv.y=1.-uv.y;
  if(tile.x<1.){
   if(tile.y<1.)return textureLod(lawn00,uv,0.).rgb;
   return textureLod(lawn01,uv,0.).rgb;
  }
  if(tile.y<1.)return textureLod(lawn10,uv,0.).rgb;
  return textureLod(lawn11,uv,0.).rgb;
 }
 bool path(vec2 p,vec4 start,float lengthAlong,float width){
  vec2 d=p-start.xy;
  float t=dot(d,start.zw);
  return t>-.5&&t<lengthAlong&&abs(dot(d,vec2(start.w,-start.z)))<width;
 }
`
const growth=`
 vec2 id=floor(grassCentre/pitch)+cell;
 vec3 seedling=scatter(id);
 vec2 root=(id+seedling.xy)*pitch;
 float gap=length(root-grassCentre);
 vec2 tile=(root-tileStart)/tileSide;
 if(gap>radius||cameraPosition.y<0.||path(root,homeExit,pathSize.x,pathSize.y)){
  gl_Position=vec4(2.,2.,2.,1.);return;
 }
 vec3 turf=readLawn(tile);
 if(turf.g-turf.r<.022||turf.b>turf.r-.033){
  gl_Position=vec4(2.,2.,2.,1.);return;
 }
 for(int j=0;j<6;j++){
  if(path(root,entrances[j],6.42,1.84)){
   gl_Position=vec4(2.,2.,2.,1.);return;
  }
 }
 vec4 site=neighbourhood(root);
 if(site.r>.0){gl_Position=vec4(2.,2.,2.,1.);return;}
 float a=seedling.z*6.283185;
 float s=sin(a),c=cos(a);
 float drift=sin(root.x*.71+root.y*1.03+sin(.4*root.y));
 float patchiness=.5+.24*drift+.25*sin(root.y*1.84-root.x*.4);
 float wild=smoothstep(.35,.90,patchiness);
 float size=(.124+wild*.106+site.g*.117)*(.69+seedling.x*.63);
 float weight=1.-smoothstep(.49*radius,radius,gap);
 if(weight<.075){gl_Position=vec4(2.,2.,2.,1.);return;}
 size*=weight;
 float h=position.y;
 vec2 p=root+mat2(c,s,-s,c)*position.xz*pitch*(1.1+.44*seedling.y);
 p+=vec2(.65,.35)*h*h*size*(.16+.26*sin(wind*1.92+root.x*.76+drift+seedling.z));
 vec3 transformed=vec3(p.x,h*size-.011,p.y);
 float variety=seedling.x>.5?0.:1.;
 if(seedling.y>.91&&patchiness>.68&&snow<.5)variety=drift>.67?2.:3.;
 vMapUv.x=(vMapUv.x+variety)*.25;
 vec3 tint=mix(vec3(.126,.226,.041),vec3(.298,.324,.104),seedling.z*.84+.15*drift);
 tint*=mix(.81,1.13,smoothstep(.08,.27,turf.g));
 tint=mix(tint,vec3(.66,.73,.77),snow*.48);
 bladeTint=mix(turf*vec3(.7,.82,.59),tint,weight)*mix(.73,1.26,h)*(1.-site.g*.55);
`

export function verge(scene,tiles,size,field,apertures,wind,snow,low){
 const {side,spacing,radius}=gridSpec(low)
 const cells=gridCells(side),geo=new T.InstancedBufferGeometry()
 geo.instanceCount=side*side
 geo.setAttribute('cell',new T.InstancedBufferAttribute(cells,2))
 geo.setAttribute('position',new T.Float32BufferAttribute([
  -.48,0,.13,.48,0,.19,.48,1,.245,-.48,1,.192,
  -.31,0,-.42,.27,0,-.035,.13,1,-.099,-.404,1,-.42
 ],3))
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],2))
 geo.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0],3))
 geo.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
 const material=new T.MeshLambertMaterial({map:meadow(),alphaTest:.39,side:T.DoubleSide})
 const centre=new T.Vector2(),corner=new T.Vector2(),exit=new T.Vector4(),pathSize=new T.Vector2()
 const masks={lawn00:{value:null},lawn10:{value:null},lawn01:{value:null},lawn11:{value:null}}
 const uniforms={...masks,...field.uniforms,entrances:apertures,wind,snow,grassCentre:{value:centre},
  pitch:{value:spacing},tileSide:{value:size},tileStart:{value:corner},radius:{value:radius},
  homeExit:{value:exit},pathSize:{value:pathSize}}
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader=fieldShader+seed+s.vertexShader.replace('#include <begin_vertex>',growth)
  s.fragmentShader='varying vec3 bladeTint;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    float bloom=smoothstep(.08,.3,sampledDiffuseColor.r-sampledDiffuseColor.b);
    diffuseColor.rgb=mix(bladeTint*(.64+.47*sampledDiffuseColor.g),sampledDiffuseColor.rgb,bloom);`)
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal*=faceDirection;`)
 }
 const meadowMesh=new T.Mesh(geo,material)
 meadowMesh.receiveShadow=true;meadowMesh.frustumCulled=false
 scene.add(meadowMesh)
 let last,active=radius
 return (x,z,path,tier,time)=>{
  const desired=tier>=3?0:tier===2?radius*.41:tier===1?radius*.68:radius
  const delta=time-last
  last=time
  if(!Number.isFinite(delta)||delta<0||delta>.4)active=desired
  else active+=Math.sign(desired-active)*Math.min(Math.abs(desired-active),delta*radius*1.52)
  meadowMesh.visible=active>.15
  if(!meadowMesh.visible)return
  uniforms.radius.value=active
  geo.instanceCount=Math.min(side,2*(2+Math.ceil(active/spacing)))**2
  centre.set(x,z)
  corner.set(tileCorner(x,radius,size),tileCorner(z,radius,size))
  // Up to four already-painted terrain tiles can meet in the patch.
  for(const t of tiles){
   const u=t.x-corner.x,v=t.z-corner.y
   if((u===0||u===size)&&(v===0||v===size)){
    const mask=u===0?(v===0?masks.lawn00:masks.lawn01):(v===0?masks.lawn10:masks.lawn11)
    mask.value=t.map
   }
  }
  if(path){
   exit.set(path.x,path.z,path.nx,path.nz)
   pathSize.set(path.clear+.5,path.half+.45)
  }else pathSize.set(0,0)
 }
}
