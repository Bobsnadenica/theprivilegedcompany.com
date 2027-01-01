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
     // Bias folds towards the loaded side of each joint. A jacket hangs
     // from the shoulders and bunches at the waist, elbow and wrist.
     float x=abs(p.x),outer=smoothstep(.15,.21,x);
     float y=p.y+.021*sin(31.*p.z+16.*x)+.015*worn;
     float elbow=1.-smoothstep(.012,.148,abs(y-1.05));
     float slack=1.-smoothstep(.008,.113,min(abs(y-.505),abs(y-.167)));
     float waist=1.-smoothstep(.024,.146,abs(y-.99));
     float bunch=mix(slack+.87*waist,elbow,outer);
     float ripple=sin(93.*y+15.*p.x-22.*p.z+1.6*sin(27.*x+41.*p.z));
     float folds=pow(max(0.,ripple),3.)*bunch;
     float tension=sin(51.*(y-1.3)+28.*x+1.9*sin(17.*p.x-16.*p.z)+2.*worn);
     float seam=smoothstep(.83,1.08,y)*(1.-smoothstep(1.19,1.38,y));
     folds+=.6*pow(max(0.,tension),3.)*seam;
     float cavity=smoothstep(.09,.166,x)*(1.-smoothstep(.168,.24,x))*
       (1.-smoothstep(.01,.108,abs(p.z)))*smoothstep(.85,1.16,p.y)*(1.-smoothstep(1.24,1.4,p.y));
     float cuff=1.-smoothstep(.004,.033,min(abs(p.y-.116),abs(p.y-.915)));
     float knit=sin(630.*(p.x+p.z*.49))*(1.-smoothstep(.002,.006,fwidth(p.x)))*cuff;
     float faded=clamp(.285+.97*twill+.38*worn+.042*knit,.52,1.28);
     float dirt=1.-smoothstep(.01,.32,p.y);
     diffuseColor.rgb*=mix(1.,faded*(1.-folds*.18-.36*cavity),textile);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.084,.061),dirt*.38*worn);
     relief=textile*(folds*.0023+(twill-.5)*.00096+(worn-.5)*.0012);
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
