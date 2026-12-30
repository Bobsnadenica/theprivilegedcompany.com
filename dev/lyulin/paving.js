import * as T from '../wreckshift/vendor/three.module.min.js'
import {rand} from './world.js'

// Periodic, low-frequency depressions with smaller irregular edges. Computing
// the mask once keeps the shader to a single filtered sample per fragment.
function rainMap(){
 const n=512,rng=rand(2019),height=new Float32Array(n*n)
 const cubic=t=>t*t*(3-2*t)
 for(let size=16,weight=.41;size<=256;size*=2,weight*=.53){
  const grid=Float32Array.from({length:size*size},()=>rng()*2-1)
  for(let y=0;y<n;y++){
   const v=y*size/n,row=Math.floor(v),a=row*size,b=((row+1)%size)*size,dy=cubic(v-row)
   for(let x=0;x<n;x++){
    const u=x*size/n,i=Math.floor(u),j=(i+1)%size,dx=cubic(u-i)
    const p=grid[a+i]+dx*(grid[a+j]-grid[a+i]),q=grid[b+i]+dx*(grid[b+j]-grid[b+i])
    height[y*n+x]+=weight*(p+dy*(q-p))
   }
  }
 }
 const tex=new T.DataTexture(new Uint8ClampedArray(height.map(h=>(h+.5)*255)),n,n,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

const varyings=`
 varying vec2 groundXZ;
 varying vec4 rainClip;
`

const uniforms=`
 uniform sampler2D streetDetail,wetAreas;
 uniform sampler2D asphaltColor,asphaltNormal,asphaltRough;
 uniform sampler2D concreteColor,concreteNormal,concreteRough;
 uniform sampler2D rainReflection;
 uniform float hasReflection,hasPaving,rainTime,wet,falling;
 // Water normals for short-lived rings in shallow asphalt depressions.
 // Cell centres are jittered, and each impulse dies inside its own cell.
 vec2 ripple(vec2 p,float tick){
   vec3 h=fract(floor(p).xyx*vec3(.1031,.1030,.0973));
   h+=dot(h,h.yzx+33.33);
   h=fract((h.xxy+h.yzz)*h.zyx);
   vec2 offset=fract(p)-.5-(h.xy-.5)*.24;
   float t=fract(tick+h.z);
   float r=length(offset);
   float ring=r-.34*t;
   float pulse=sin(ring*73.)*(1.-smoothstep(.0,.076,abs(ring)));
   return offset*(pulse*min(t*6.,1.)*(1.-t)/max(.04,r));
 }
`

// The terrain painter reserves cool dark greys for the carriageway and warm
// stone for the pavement. Bright paint stays on top of both wet and dry roads.
const surface=`
 #include <map_fragment>
 vec2 pos=mat2(.808,.589,.589,-.808)*groundXZ;
 vec2 tiled=pos*.105;
 vec3 grain=texture2D(streetDetail,tiled).rgb;
 // Blue-green hydrography survives the canvas colour conversion and mipmaps.
 float water=smoothstep(.068,.135,diffuseColor.g-diffuseColor.r)*smoothstep(.007,.036,diffuseColor.b-diffuseColor.g);
 float green=smoothstep(.009,.049,diffuseColor.g-diffuseColor.r)*(1.-water);
 // Warm ochre dirt paths and terracotta cycle lanes have no slab joints.
 float paving=smoothstep(.0,.049,diffuseColor.r-diffuseColor.b)
     *(1.-smoothstep(.072,.144,diffuseColor.r-diffuseColor.g));
 float road=smoothstep(.002,.016,diffuseColor.b-diffuseColor.r)
     * (1.-smoothstep(.013,.043,diffuseColor.g-diffuseColor.r))
     * smoothstep(.026,.05,diffuseColor.g)*(1.-smoothstep(.2,.3,diffuseColor.g));
 float macro=texture2D(streetDetail,tiled*.197).r;
 // Aged 40 cm square pavement panels with irregular replacements, deep joints,
 // aggregate and occasional shallow corner spalls, all anchored in metres.
 float age=texture2D(wetAreas,pos/vec2(23.,31.)+.17).r;
 float dirt=smoothstep(.35,.8,age+.54*(macro-.5)+.12*(grain.g-.5));
 float chipped=1.-smoothstep(.19,.49,grain.b);
 float rim=smoothstep(.52,.67,grain.b);
 // Small realignment at the boundaries of groups of replacement slabs.
 vec2 slab=pos*2.5+vec2(.21,-.08)*(age-.5);
 vec2 id=floor(slab);
 vec3 h=fract(id.xyx*vec3(.1031,.103,.0973));
 h+=dot(h,h.yzx+33.33);
 float seed=fract((h.x+h.y)*h.z);
 vec2 edges=.5-abs(fract(slab)-.5);
 float edge=min(edges.x,edges.y);
 float tileLOD=(1.-smoothstep(.055,.4,fwidth(slab.x)+fwidth(slab.y)))*paving*(1.-green);
 float joint=1.-smoothstep(.003,.051,edge+(grain.g-.51)*.066);
 float broken=step(.735,seed)*(1.-smoothstep(.09,.34,edges.x+edges.y+(grain.r-.5)*.34));
 float gap=smoothstep(.938,.995,seed)*smoothstep(.34,.75,dirt);
 float fracture=abs(fract(slab.x)-fract(slab.y)-.35*(seed-.5)+.085*(grain.g-.5));
 float split=step(.85,seed)*(1.-smoothstep(.009,.051,fracture));
 float detail=mix(mix(grain.r,grain.g,paving),grain.r,green);
 diffuseColor.rgb*=max(.19,1.+tileLOD*((seed-.48)*.49-.55*joint-.65*broken-.71*split));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.103,.081,.052)*(.4+grain.r),tileLOD*gap);
 diffuseColor.rgb+=tileLOD*step(.91,seed)*vec3(.041,-.027,-.035);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.124,.106,.064),green*smoothstep(.525,.693,macro)*.68);
 diffuseColor.rgb *= clamp(.99+(detail-.528)*1.15+(macro-.52)*.62,.42,1.46);
 diffuseColor.rgb += green*vec3(.16,.06,.02)*(macro-.52);

 // Wet patches extend further along the boulevard than across it.
 float basin=texture2D(wetAreas,pos/vec2(42.,71.)+vec2(.4453125,.734375)).r;
 basin+=(grain.g-.51)*.17+(macro-.5)*.24;
 float film=road*smoothstep(.51,.705,basin);
 float pool=road*smoothstep(.667,.742,basin);
 // Saturated wheel tracks, with a much thinner glaze on porous paving.
 float stoneWet=paving*(1.-green)*(1.-smoothstep(.62,.85,diffuseColor.g));
 film=mix(film,max(road*(.71+.29*smoothstep(.25,.68,basin)),stoneWet*.69),wet);
 pool=mix(pool,max(road*(.16+.84*smoothstep(.38,.73,basin)),
    stoneWet*(.08+.39*smoothstep(.55,.79,basin))),wet);
 vec3 grainN=vec3(0.,0.,1.);
 float groundRoughness=.91;
 vec2 dx=dFdx(pos),dy=dFdy(pos);
 float closeDetail=hasPaving*(1.-smoothstep(42.,72.,length(vViewPosition)));
 if(closeDetail>.001){
   if(road>.025){
     vec2 uv=pos/3.;
     vec3 stone=textureGrad(asphaltColor,uv,dx/3.,dy/3.).rgb;
     vec3 relief=textureGrad(asphaltNormal,uv,dx/3.,dy/3.).rgb*2.-1.;
     float rough=textureGrad(asphaltRough,uv,dx/3.,dy/3.).g;
     diffuseColor.rgb*=mix(vec3(1.),clamp(stone/vec3(.112,.107,.095),.29,1.96),.78*road*closeDetail);
     grainN.xy=relief.xy*road*.84*closeDetail;
     groundRoughness=mix(.88,clamp(rough,.53,.98),road*closeDetail);
   }else if(paving>.035){
     vec2 uv=pos*.5;
     vec3 stone=textureGrad(concreteColor,uv,dx*.5,dy*.5).rgb;
     vec3 relief=textureGrad(concreteNormal,uv,dx*.5,dy*.5).rgb*2.-1.;
     float rough=textureGrad(concreteRough,uv,dx*.5,dy*.5).g;
     diffuseColor.rgb*=mix(vec3(1.),clamp(stone/vec3(.19,.16,.11),.46,1.56),.44*paving*closeDetail);
     grainN.xy=relief.xy*paving*1.35*closeDetail+
       tileLOD*.27*sign(fract(slab)-.5)*(1.-smoothstep(vec2(.0),vec2(.073),edges));
     groundRoughness=mix(.93,.51+.5*rough,paving*closeDetail);
   }
 }
 // Dust, soil in open joints and spalled asphalt. Do not weather lawns,
 // tracks and painted crossings as if they were the road surface.
 float nearWear=1.-smoothstep(20.,50.,length(vViewPosition));
 float wear=nearWear*(.32+.68*dirt);
 float scar=wear*(road+.51*stoneWet);
 float soil=tileLOD*dirt*clamp(joint+broken+gap+split+.13,0.,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.086,.068,.035)*(.32+grain.r),.7*soil);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.124,.092,.057),dirt*(.23*road+.24*stoneWet));
 diffuseColor.rgb*=1.+scar*(.66*rim-.83*chipped);
 grainN.xy+=vec2(.22,-.13)*scar*(rim-chipped);
 // Shallow hollows catch rain. Crumbled panels no longer reflect like glass.
 pool=max(pool,wet*chipped*road*wear*.78);
 pool*=1.-.84*clamp(soil+tileLOD*(gap+split+broken),0.,1.);
 diffuseColor.rgb*=1.-(.24+.175*wet)*film-.13*pool;
 groundRoughness=mix(mix(groundRoughness,.38,film),.084,pool);
 grainN.xy*=1.-.947*pool;
 if(water>.01){
   pool=mix(pool,.94,water);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.149,.158)*(.85+.3*macro),water);
   groundRoughness=mix(groundRoughness,.18,water);
   grainN.xy+=vec2(sin(pos.x*3.4+pos.y+rainTime*1.35),cos(pos.y*5.7-rainTime*1.74))*.058*water;
 }
 float disturbance=falling*pool*(1.-smoothstep(4.,15.,length(vViewPosition)));
 vec2 wave=vec2(0.);
 if(disturbance>.015){
   wave=ripple(pos*1.76,rainTime*1.79);
   #ifndef LOW_RAIN
    wave+=ripple(groundXZ*2.35+33.,rainTime*2.21);
   #endif
   wave*=disturbance;
   grainN.xy+=wave*.11;
 }
`

const normals=`
 #include <normal_fragment_maps>
 // Tangents of the world-space texture, with +Y as the surface normal.
 vec3 slope=vec3(.808*grainN.x+.589*grainN.y,0.,.589*grainN.x-.808*grainN.y);
 normal=normalize(normal+mat3(viewMatrix)*slope);
`

const puddles=`
 if(pool>.001){
   float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   float fresnel=.022+.978*pow(1.-facing,5.);
   vec3 reflected=mix(vec3(.39,.48,.56),vec3(.145,.245,.37),facing);
   if(hasReflection>.5 && rainClip.w>0.){
     vec2 mirror=rainClip.xy/rainClip.w;
     mirror+=grainN.xy*vec2(.042,.095)+wave*vec2(.009,.013);
     vec2 edge=smoothstep(vec2(0.),vec2(.029),min(mirror,1.-mirror));
     reflected=mix(reflected,texture2D(rainReflection,mirror).rgb,edge.x*edge.y);
   }
   outgoingLight=mix(outgoingLight,reflected,pool*(.27+.66*fresnel));
   outgoingLight+=vec3(.42,.64,.84)*max(0.,wave.y+wave.x*.3);
 }
 #include <opaque_fragment>
`

// Load each local map once for all nine recycling terrain tiles. If texture
// downloads fail, keep the generated road and pavement detail usable.
export function paving(fine,low,reflection,apertures){
 const loader=new T.TextureLoader(),ready={value:0}
 let loaded=0
 function source(name,color=false){
  const url=new URL('./textures/'+name+'.webp',import.meta.url)
  const tex=loader.load(url.href,()=>{if(++loaded===6)ready.value=1})
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=low?2:4
  if(color)tex.colorSpace=T.SRGBColorSpace
  return {value:tex}
 }
 const shared={
  apertures,streetDetail:{value:fine},wetAreas:{value:rainMap()},hasPaving:ready,
  asphaltColor:source('asphalt_02_diff',true),asphaltNormal:source('asphalt_02_nor_gl'),asphaltRough:source('asphalt_02_rough'),
  concreteColor:source('concrete_floor_02_diff',true),concreteNormal:source('concrete_floor_02_nor_gl'),concreteRough:source('concrete_floor_02_rough'),
  rainTime:reflection?.storm?.clock||{value:0},wet:reflection?.storm?.wet||{value:0},falling:reflection?.storm?.motion||{value:0},
  rainReflection:{value:reflection?.map||null},rainProjection:{value:reflection?.matrix||new T.Matrix4()},hasReflection:reflection?.enabled||{value:0}
 }
 return map=>{
  const material=new T.MeshStandardMaterial({map,metalness:0,roughness:.92})
  if(low)material.defines.LOW_RAIN=1
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,shared)
   shader.vertexShader=varyings+'uniform mat4 rainProjection;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 groundPos=modelMatrix*vec4(transformed,1.);
    groundXZ=groundPos.xz;
    rainClip=rainProjection*groundPos;
   `)
   shader.fragmentShader='uniform vec4 apertures[2];\n'+varyings+uniforms+shader.fragmentShader
    .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     for(int i=0;i<2;++i){
      vec4 door=apertures[i];
      vec2 offset=groundXZ-door.xy;
      float along=dot(offset,door.zw);
      if(along>.62&&along<6.015&&abs(dot(offset,vec2(door.w,-door.z)))<1.46)discard;
     }`)
    .replace('#include <map_fragment>',surface)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=groundRoughness;')
    .replace('#include <normal_fragment_maps>',normals)
    .replace('#include <opaque_fragment>',puddles)
  }
  return material
 }
}
