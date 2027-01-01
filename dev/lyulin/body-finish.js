import * as T from '../wreckshift/vendor/three.module.min.js'

// One small, pre-rendered probe from the Lyulin metro approach for the
// district. Sample it in world space, including on instanced cars. This
// avoids six more city draws on every update of the car or camera.
const street={value:null},light={value:0}
let loaded=false
export function carFinish(mat){
 if(!street.value){
  street.value=new T.TextureLoader().load(new URL('./textures/metro-reflection.webp',import.meta.url).href,tex=>{
   tex.colorSpace=T.SRGBColorSpace
   tex.wrapS=T.RepeatWrapping
   loaded=true
  })
 }
 mat.onBeforeRender=(renderer,scene)=>{
  light.value=loaded?Math.min(1,(scene.environmentIntensity??.3)*3.2)*(1-.9*(scene.userData.streetLight||0)):0
 }
 mat.onBeforeCompile=s=>{
  s.uniforms.cityMap=street
  s.uniforms.cityLight=light
  s.vertexShader='varying vec3 panelPosition;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   panelPosition=position;`)
  s.fragmentShader=`varying vec3 panelPosition;
   uniform sampler2D cityMap;
   uniform float cityLight;
  `+s.fragmentShader.replace('#include <opaque_fragment>',`
   // UV islands from the shared vehicle atlas: windscreen, side panes,
   // enamel, lower door and chrome. Leave displays, route numbers and
   // emissive lamps intact.
   vec2 panel=vMapUv*vec2(2048.,-1024.)+vec2(0.,1024.);
   bool glass=panel.y<210.&&panel.x<1083.;
   bool paint=(panel.x>1941.&&panel.y>880.&&panel.y<925.)||(panel.x>1435.&&panel.y>230.&&panel.y<556.);
   bool chrome=panel.x>1850.&&panel.x<1897.&&panel.y>949.;
   bool rubber=panel.x>1935.&&panel.y>931.;
   if(rubber)outgoingLight*=.45;
   if((glass||paint||chrome)&&cityLight>0.){
    vec3 n=normal,eye=normalize(vViewPosition);
    float edge=1.-clamp(abs(dot(eye,n)),0.,1.);
    float rim=edge*edge*edge;
    if(paint)n=normalize(n+vec3(0.,.042*sin(6.6*panelPosition.y)+.018*cos(18.*panelPosition.y),.016*sin(panelPosition.z*4.)));
    vec3 dir=inverseTransformDirection(reflect(-eye,n),viewMatrix);
    vec2 sampleUv=vec2(atan(dir.z,dir.x)*.15915494,asin(clamp(dir.y,-1.,1.))*.31830989)+.5;
    float lod=clamp(log2(max(1.,vViewPosition.z*.45)),0.,4.);
    vec3 sky=textureLod(cityMap,sampleUv,lod+(glass?.45:1.55)).rgb*cityLight;
    if(glass){
     outgoingLight*=vec3(.145,.169,.16);
     outgoingLight+=sky*vec3(.79,.88,.86)*(.087+.39*rim);
     // A dark rubber seal follows each of the three glass atlas islands.
     float x=panel.x<432.?(panel.x-24.)/400.:panel.x<840.?(panel.x-432.)/400.:(panel.x-840.)/240.;
     float y=(panel.y-8.)/200.;
     float seal=smoothstep(.011,.026,min(x,1.-x))*smoothstep(.02,.047,min(y,1.-y));
     outgoingLight=mix(vec3(.006,.009,.012)*cityLight,outgoingLight,seal);
    }else if(paint){
     outgoingLight=outgoingLight*vec3(.78,.68,.59)+sky*(.055+.35*rim);
     vec2 grit=floor(vec2(panelPosition.x+panelPosition.z,panelPosition.y)*215.);
     float chalk=fract(52.982*fract(dot(grit,vec2(.06711,.00584))));
     float roadDust=1.-smoothstep(.07,.81,panelPosition.y+.24*(chalk-.5));
     outgoingLight=mix(outgoingLight,vec3(.092,.077,.063)*cityLight,roadDust*(.06+.35*chalk));
    }else outgoingLight=outgoingLight*.35+sky*.57;
   }
   #include <opaque_fragment>`)
 }
}

// On parked rows and traffic in the distance the roof curve, lights and
// wheelbase matter more than separate spokes, blades or projector lenses.
export function backgroundCar(m,style,{rear,top,roof,belt,tip}){
 const body=-1,trim=0x1d2327,white=0xffffff
 const hatch=style==='hatch',front=hatch?2.116:2.166
 const lip=roof-.072
 m.shell([[.23,.84,-front+.03,front-.05,.14],[.72,.921,-front,front,.14],
  [belt,.855,rear,1.01,.108]],body)
 m.shell([[belt-.003,.85,rear,1,.102],[lip,.72,tip,top,.11]],trim)
 m.shell([[lip-.01,.734,tip-.034,top+.035,.12],[roof+.014,.647,tip+.05,top-.052,.135]],body)
 m.end(1,0,belt,1.028,1.5,lip-belt,white,'glass',top-1.003,-.24)
 m.end(-1,0,belt,rear-.025,1.45,lip-belt,white,'glass',tip-rear,-.21)
 m.end(1,0,.341,front+.002,.674,.293,trim,'grille',.004)
 m.end(1,0,.408,front+.009,.514,.112,white,'plate')
 m.end(-1,0,.426,-front-.002,.526,.117,white,'plate')
 for(const k of [-1,1]){
  m.side(k,.859,belt,rear+.135,.919,lip-belt,white,'glass',-.123,tip-rear,top-1)
  m.side(k,.865,belt,-.36,-.28,lip-belt,trim,'plain',-.121)
  m.end(1,k*.59,.553,front+.009,.438,.164,0xc3cdd2,'light')
  m.end(-1,k*.61,.515,-front-.003,.46,.188,0xc23628,'stop')
  m.side(k,.928,.528,-front+.035,-front+.364,.164,0x922322)
  m.side(k,.925,.546,front-.294,front-.04,.135,0xadbdc7)
  for(const z of [-1.31,1.31]){
   const pt=(i,r,x=.931)=>[k*x,.33+r*Math.cos(i*.628319),z+r*Math.sin(i*.628319)]
   for(let i=0;i<10;i++){
    const j=i+k
    m.quad(pt(i,.33,.717),pt(j,.33,.717),pt(j,.33),pt(i,.33),0x111418)
    m.quad(pt(i,.33),pt(j,.33),pt(j,.19),pt(i,.19),0x15181b)
    m.quad(pt(i,.19),pt(j,.19),pt(j,0),pt(i,0),i%2?0x81858a:0x4d565d)
   }
  }
 }
}
