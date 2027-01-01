import * as T from '../wreckshift/vendor/three.module.min.js'

// Continuous rest-space mapping keeps the weave on the sleeves as they bend.
// We use one shared shader per crowd type instead of splitting each skinned
// mesh into multiple draw calls. Plain phone geometry bypasses the cloth.
const loom={value:null},ready={value:0}
export function loadFabric(){
 if(loom.value)return
 loom.value=new T.TextureLoader().load(new URL('./textures/poly_wool_herringbone.webp',import.meta.url).href,t=>{
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=2
  ready.value=1
 })
}
export function tailored(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86})
 mat.onBeforeCompile=s=>{
  if(!s.vertexShader.includes('#include <skinning_vertex>'))return
  s.uniforms.clothMap=loom;s.uniforms.haveWeave=ready
  s.vertexShader=`
  #ifdef USE_SKINNING
   varying vec3 resting;
   varying float cloth;
   attribute float fabric;
  #endif
  `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_SKINNING
    resting=position;
    cloth=fabric;
   #endif`)
  s.fragmentShader=`
  uniform sampler2D clothMap;
  uniform float haveWeave;
  #ifdef TAILORED
   varying vec3 resting;
   varying float cloth;
  #endif
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float relief=0.,textile=0.;
    #ifdef TAILORED
     vec3 p=resting;
     textile=cloth*haveWeave;
     vec2 loom=vec2(p.x+.54*p.z,p.y-.095*p.z);
     float twill=texture2D(clothMap,loom*1.63).r;
     float worn=texture2D(clothMap,loom*.79).r;
     float wrinkles=sin(p.y*104.+12.*p.x+28.*p.z+1.6*sin(25.*p.x)+worn);
     float crease=1.-smoothstep(.012,.148,min(abs(p.y-.487),min(abs(p.y-.198),abs(p.y-1.024))));
     float folds=pow(max(0.,wrinkles),3.)*(.25+.75*crease);
     float drape=sin(67.*p.y+11.*p.x+2.7*sin(13.*p.x+27.*p.z+2.*worn)-21.*p.z);
     folds+=.78*pow(max(0.,drape),4.)*smoothstep(.64,.83,p.y);
     float cuff=1.-smoothstep(.004,.033,min(abs(p.y-.116),abs(p.y-.915)));
     float knit=sin(630.*(p.x+p.z*.49))*(1.-smoothstep(.002,.006,fwidth(p.x)))*cuff;
     float faded=clamp(.285+.97*twill+.38*worn+.042*knit,.52,1.28);
     float dirt=1.-smoothstep(.01,.32,p.y);
     diffuseColor.rgb*=mix(1.,faded*(1.-folds*.19),textile);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.084,.061),dirt*.38*worn);
     relief=textile*(folds*.0027+(twill-.5)*.0014+(worn-.5)*.002);
    #endif`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.59,.87,textile);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    #ifdef TAILORED
     vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
     vec3 a=cross(dy,normal),b=cross(normal,dx);
     float det=dot(dx,a);
     vec3 grad=sign(det)*(dFdx(relief)*a+dFdy(relief)*b);
     normal=normalize(max(abs(det),1.e-10)*normal-grad);
    #endif`)
  // THREE defines USE_SKINNING in the vertex stage only.
  if(s.skinning)s.fragmentShader='#define TAILORED\n'+s.fragmentShader
 }
 return mat
}
