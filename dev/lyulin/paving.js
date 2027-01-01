import * as T from '../wreckshift/vendor/three.module.min.js'
import {fieldShader} from './district-light.js?v=street30'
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
 uniform sampler2D streetDetail,wetAreas,walkIndex,walkFrames;
 uniform sampler2D asphaltColor,asphaltNormal,asphaltRough;
 uniform sampler2D concreteColor,concreteNormal,concreteRough;
 uniform sampler2D rainReflection;
 uniform float hasReflection,hasPaving,rainTime,wet,falling,snowLayer;
 float stripDistance(ivec2 key,out vec4 frame,out vec2 q){
   frame=texelFetch(walkFrames,key,0);
   ivec2 offset=ivec2(0,textureSize(walkFrames,0).y/2);
   vec2 ends=texelFetch(walkFrames,key+offset,0).xy;
   float halfWidth=mod(frame.w,8.)*.5;
   vec2 n=frame.xy;
   q=vec2(dot(groundXZ,n)-frame.z+halfWidth,dot(groundXZ,vec2(n.y,-n.x)));
   return min(min(q.x,2.*halfWidth-q.x),min(q.y-ends.x,ends.y-q.y)+.07);
 }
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
 // Distort the repeating patch pattern only, keeping surveyed edges,
 // drains and footpath joints locked to their actual world coordinates.
 vec2 warp=texture2D(wetAreas,pos/54.+vec2(.13,.57)).rg;
 vec3 grain=texture2D(streetDetail,tiled+.21*(warp-.5)).rgb;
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
 float age=texture2D(wetAreas,pos/vec2(23.,31.)+.17).r;
 float dirt=smoothstep(.35,.8,age+.54*(macro-.5)+.12*(grain.g-.5));
 float chipped=1.-smoothstep(.19,.49,grain.b);
 float rim=smoothstep(.52,.67,grain.b);
 float detail=mix(mix(grain.r,grain.g,paving),grain.r,green);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.124,.106,.064),green*smoothstep(.525,.693,macro)*.68);
 diffuseColor.rgb *= clamp(.99+(detail-.528)*1.15+(macro-.52)*.62,.42,1.46);
 diffuseColor.rgb += green*vec3(.16,.06,.02)*(macro-.52);

 // The verges darken at the roots and blend into the near grass blades.
 diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.85,.58),green*.84);
 // Wet patches extend further along the boulevard than across it.
 float basin=texture2D(wetAreas,pos/vec2(42.,71.)+vec2(.4453125,.734375)).r;
 basin+=(grain.g-.51)*.17+(macro-.5)*.24;
 // Worn grass, dry wisps and deeper green in shaded hollows between
 // buildings. Reuse the pavement grain and wetness maps at different scales.
 float lawn=green*(1.-smoothstep(27.,86.,length(vViewPosition)));
 float turfPatch=smoothstep(.35,.76,age+.6*(grain.r-.5)-.38*(macro-.5));
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.64,.83,.68),vec3(1.11,1.,.86),turfPatch),lawn);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.152,.078)*(.62+grain.r),
                      lawn*smoothstep(.66,.79,basin+.25*turfPatch)*.48);
 float film=road*.18*smoothstep(.58,.814,basin);
 float pool=0.;
 // Saturated wheel tracks, with a much thinner glaze on porous paving.
 float stoneWet=paving*(1.-green)*(1.-smoothstep(.62,.85,diffuseColor.g));
 film=mix(film,max(road*(.71+.29*smoothstep(.25,.68,basin)),stoneWet*.69),wet);
 pool=mix(pool,max(road*(.16+.84*smoothstep(.38,.73,basin)),
    stoneWet*(.08+.39*smoothstep(.55,.79,basin))),wet);
 vec3 grainN=vec3(0.,0.,1.);
 float groundRoughness=.91;
 vec2 dx=dFdx(pos),dy=dFdy(pos);
 // A narrow block, a dry trench repair, or a full strip of poured asphalt
 // must not share the diagonal joints of the old square panels.
 vec2 footSlope=vec2(0.);
 float soil=0.,tar=0.;
 float pixel=max(.001,max(length(dx),length(dy)));
 float footFade=paving*(1.-green)*(1.-smoothstep(.60,.78,diffuseColor.g))
     *(1.-smoothstep(24.,51.,length(vViewPosition)));
 if(footFade>.001){
   ivec4 key=ivec4(textureLod(walkIndex,vec2(vMapUv.x,1.-vMapUv.y),0.)*255.+.5);
   vec4 data;
   vec2 q;
   float margin=stripDistance(key.xy,data,q);
   if(margin<0.)margin=stripDistance(key.zw,data,q);
   footFade*=smoothstep(-.012,.013,margin);
   float kind=floor(data.w/8.);
   float width=data.w-kind*8.;
   bool street=kind>=8.;
   if(street)kind-=8.;
   vec2 axis=data.xy,tangent=vec2(axis.y,-axis.x);
   float outer=width-q.x;
   float edge=min(q.x,outer);
   float grit=grain.g-.51;
   float ageNoise=(age-.5)*.24+grit*.17+(macro-.5)*.23;
   if(kind>.5&&kind<5.5){
     vec3 stone=diffuseColor.rgb*vec3(.85,.89,.965);
     vec2 bump=vec2(0.);
     float damage=0.;
     bool block=kind==3.||kind==4.;
     // Grooved guiding blocks between contrasting runs of grey unipavers.
     float stripe=kind==4.?1.-smoothstep(.144,.152+pixel,abs(q.x-1.10)):0.;
     float sharp=1.-smoothstep(.014,.073,pixel);
     float cutBand=(q.y+data.z*.63)/12.1;
     float cutWidth=.026+.028*fract(floor(cutBand)*.618+data.z*.6);
     float trench=1.-smoothstep(cutWidth,cutWidth+.003+pixel*.06,abs(fract(cutBand)-.5)+.012*grit);
     tar=kind==2.?1.:block?0.:trench;
     if(kind!=2.){
       // A block interlocks with the two beside it at the narrow waist.
       // Wider expansion gaps survive the fade of individual bevels.
       vec2 size=block?vec2(.165,.20):kind==5.?vec2(1.48,1.56):vec2(.4);
       vec2 cell=(q-vec2(street?.19:0.,0.))/size;
       float tap=abs(fract(cell.y)-.5);
       if(block)cell.x+=.107*smoothstep(.04,.18,tap)-.0535;
       else cell+=vec2(.19,-.12)*ageNoise;
       vec2 id=floor(cell);
       vec3 h=fract(id.xyx*vec3(.1031,.103,.0973));
       h+=dot(h,h.yzx+33.33);
       vec2 seed=fract((h.xx+h.yz)*h.zy);
       vec2 uv=fract(cell)-.5;
       vec2 e=(.5-abs(uv))*size;
       float seam=min(e.x,e.y)+grit*(block?.006:.021);
       float lod=block?1.-smoothstep(.014,.064,pixel):1.-smoothstep(.042,.153,pixel);
       float joint=1.-smoothstep(.001,(block?.006:.012)+.67*pixel,seam);
       float lip=1.-smoothstep(.002,(block?.012:.022)+.51*pixel,seam);
       float worn=block?.04:1.;
       // A shifted corner and a jagged split which can run either way.
       float breakage=step(.73,seed.x)*(1.-smoothstep(.016,.09,e.x+e.y+.084*grit));
       float crack=abs(uv.y+sign(seed.x-.5)*uv.x*(.52+seed.x)-.24*(seed.x-.5)+.13*grit);
       float split=step(.88,seed.y)*(1.-smoothstep(.004,.021+pixel*1.6,crack));
       float gap=step(.959,seed.x)*smoothstep(.31,.67,dirt);
       damage=clamp(breakage+gap+split*.88,0.,1.)*lod*worn;
       float mask=lod*(1.-tar)*(1.-stripe);
       float pigment=(seed.y-.5)*(block?.19:.39);
       stone*=1.+mask*(pigment+.15*lip-(block?.57:.8)*joint);
       stone=mix(stone,vec3(.094,.069,.042)*(.5+grain.r),damage);
       soil=mask*joint*dirt+damage;
       bump=mask*(.34*step(e,vec2(seam+.01))*sign(uv)*lip+(seed-.5)*worn*.14);
     }
     if(tar>.001){
       vec3 tarmac=mix(vec3(.132,.126,.118),vec3(.082,.083,.086),trench);
       stone=mix(stone,tarmac*(.87+.34*grain.r+.32*ageNoise),tar);
       bump*=1.-tar;
     }
     if(stripe>.001){
       float bars=fract((q.x-1.1)*16.66667)-.5;
       float ridge=sharp*(1.-smoothstep(.14,.265,abs(bars)));
       float join=1.-smoothstep(.001,.012+pixel,abs(fract(q.y/.3)-.5)*.3);
       vec3 tactile=vec3(.61,.418,.177)*(.88+.28*ridge-.38*join+grit*.41);
       stone=mix(stone,tactile,stripe);
       bump.x+=stripe*sharp*.34*sign(bars)*ridge;
     }
     // Silt in the gutter, a chipped outer edging and earth growing back
     // across the verge. The pedestrian route stays level for collisions.
     float rimDistance=abs(outer-.06);
     float border=(1.-smoothstep(.034,.061+pixel,rimDistance))*float(street);
     float mud=1.-smoothstep(.02,.24,edge+ageNoise);
     float grout=1.-smoothstep(.001,.019+pixel,abs(fract(q.y)-.5));
     stone=mix(stone,vec3(.328,.316,.274)*(.94+grit*.73-.66*grout),border);
     stone=mix(stone,vec3(.101,.072,.036)*(.51+grain.r),mud*(.58+.33*dirt)*(1.-border));
     stone*=1.-.44*(1.-smoothstep(.14,.34,q.x))*float(street);
     soil+=mud*.48;
     diffuseColor.rgb=mix(diffuseColor.rgb,stone,footFade);
     tar*=footFade;
     footSlope=(axis*bump.x+tangent*bump.y)*footFade;
   }
 }
 float closeDetail=hasPaving*(1.-smoothstep(42.,72.,length(vViewPosition)));
 if(closeDetail>.001){
   if(lawn>.1){
     vec3 grass=textureGrad(streetDetail,pos*.59,dx*.59,dy*.59).rgb;
     float detailWeight=lawn*closeDetail*(1.-smoothstep(.012,.065,pixel));
     diffuseColor.rgb*=1.+(grass.r-.52)*detailWeight;
     grainN.xy+=(grass.rg-vec2(.52))*detailWeight*.74;
   }else if(road>.025||tar>.5){
     float asphalt=max(road,tar*footFade);
     vec2 uv=pos/3.;
     vec3 stone=textureGrad(asphaltColor,uv,dx/3.,dy/3.).rgb;
     vec3 relief=textureGrad(asphaltNormal,uv,dx/3.,dy/3.).rgb*2.-1.;
     float rough=textureGrad(asphaltRough,uv,dx/3.,dy/3.).g;
     // Overlap two differently oriented stretches of the same PBR scan.
     // Use explicit gradients to avoid sparkling as the road recedes.
     mat2 turn=mat2(-.8,.6,-.6,-.8);
     float asphaltBlend=smoothstep(.35,.68,.59*age+.41*basin);
     vec2 offset=turn*uv*.73+vec2(.36,.29);
     vec2 u=turn*dx*(.73/3.),v=turn*dy*(.73/3.);
     stone=mix(stone,textureGrad(asphaltColor,offset,u,v).rgb,asphaltBlend);
     vec2 rotated=textureGrad(asphaltNormal,offset,u,v).xy*2.-1.;
     relief.xy=mix(relief.xy,rotated*turn,asphaltBlend);
     rough=mix(rough,textureGrad(asphaltRough,offset,u,v).g,asphaltBlend);
     diffuseColor.rgb*=mix(vec3(1.),clamp(stone/vec3(.112,.107,.095),.29,1.96),.81*asphalt*closeDetail);
     diffuseColor.rgb*=1.+(.5-dirt)*.13*asphalt;
     grainN.xy=relief.xy*asphalt*.87*closeDetail*(1.-.73*smoothstep(.018,.105,pixel));
     groundRoughness=mix(.88,clamp(rough,.53,.98),asphalt*closeDetail);
   }else if(paving>.035){
     vec2 uv=pos*.5;
     vec3 stone=textureGrad(concreteColor,uv,dx*.5,dy*.5).rgb;
     vec3 relief=textureGrad(concreteNormal,uv,dx*.5,dy*.5).rgb*2.-1.;
     float rough=textureGrad(concreteRough,uv,dx*.5,dy*.5).g;
     diffuseColor.rgb*=mix(vec3(1.),clamp(stone/vec3(.19,.16,.11),.46,1.56),.44*paving*closeDetail);
     grainN.xy=relief.xy*paving*1.35*closeDetail;
     groundRoughness=mix(.93,.51+.5*rough,paving*closeDetail);
   }
 }
 // Dust, soil in open joints and spalled asphalt. Do not weather lawns,
 // tracks and painted crossings as if they were the road surface.
 float nearWear=1.-smoothstep(20.,50.,length(vViewPosition));
 float wear=nearWear*(.32+.68*dirt);
 float scar=wear*(road+.51*stoneWet);
 soil=clamp(soil*footFade,0.,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.086,.068,.035)*(.32+grain.r),.7*soil);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.124,.092,.057),dirt*(.23*road+.24*stoneWet));
 diffuseColor.rgb*=1.+scar*(.66*rim-.83*chipped);
 grainN.xy+=vec2(.22,-.13)*scar*(rim-chipped);
 // Shallow hollows catch rain. Crumbled panels no longer reflect like glass.
 pool=max(pool,wet*chipped*road*wear*.78);
 pool*=1.-.84*soil;
 diffuseColor.rgb*=1.-(.24+.175*wet)*film-.13*pool;
 // Use the existing road grain so high-traffic asphalt remains visible.
 float cover=clamp(.24+.54*green+.18*paving+.46*(macro-.44)+.26*(grain.g-.44),.13,.97);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.78,.85)*(.8+.24*grain.r),snowLayer*cover*(1.-water));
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
 slope.xz+=footSlope;
 normal=normalize(normal+mat3(viewMatrix)*slope);
`

const puddles=`
 vec4 district=neighbourhood(groundXZ);
 float buildingShade=district.a*smoothstep(14.,29.,length(vViewPosition));
 outgoingLight*=mix(vec3(1.),vec3(.34,.44,.60),buildingShade*(1.-.52*districtNight));
 outgoingLight*=1.-district.g*.71;
 float poolLight=pow(district.b,1.58)*districtNight;
 if(pool>.001){
   float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   float fresnel=.022+.978*pow(1.-facing,5.);
   vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec3 reflected=streetSky(ray)*(.66-.35*district.g);
   if(hasReflection<.5){
     float cover=neighbourhood(groundXZ+ray.xz*22.).r;
     reflected*=1.-.68*smoothstep(ray.y*22.,ray.y*22.+5.,cover*110.);
   }
   if(hasReflection>.5 && rainClip.w>0.){
     vec2 mirror=rainClip.xy/rainClip.w;
     mirror+=grainN.xy*vec2(.042,.095)+wave*vec2(.009,.013);
     vec2 edge=smoothstep(vec2(0.),vec2(.029),min(mirror,1.-mirror));
     reflected=mix(reflected,texture2D(rainReflection,mirror).rgb,edge.x*edge.y);
   }
   outgoingLight=mix(outgoingLight,reflected,pool*(.27+.66*fresnel));
   outgoingLight+=vec3(.42,.64,.84)*max(0.,wave.y+wave.x*.3)*(.89-.64*districtNight);
 }
 outgoingLight+=vec3(1.,.51,.19)*poolLight*(diffuseColor.rgb*1.17+.028+pool*.24)*(.87+grain.r*.21);
 #include <opaque_fragment>
`

// Load each local map once for all nine recycling terrain tiles. If texture
// downloads fail, keep the generated road and pavement detail usable.
export function paving(fine,low,reflection,apertures,frames){
 const lookup=new T.DataTexture(frames,256,frames.length/1024,T.RGBAFormat,T.FloatType)
 lookup.needsUpdate=true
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
  ...reflection?.field?.uniforms,apertures,walkFrames:{value:lookup},streetDetail:{value:fine},wetAreas:{value:rainMap()},hasPaving:ready,
  asphaltColor:source('asphalt_02_diff',true),asphaltNormal:source('asphalt_02_nor_gl'),asphaltRough:source('asphalt_02_rough'),
  concreteColor:source('concrete_floor_02_diff',true),concreteNormal:source('concrete_floor_02_nor_gl'),concreteRough:source('concrete_floor_02_rough'),
  snowLayer:reflection?.storm?.snow||{value:0},rainTime:reflection?.storm?.clock||{value:0},wet:reflection?.storm?.wet||{value:0},falling:reflection?.storm?.motion||{value:0},
  rainReflection:{value:reflection?.map||null},rainProjection:{value:reflection?.matrix||new T.Matrix4()},hasReflection:reflection?.enabled||{value:0}
 }
 return (map,index)=>{
  const material=new T.MeshStandardMaterial({map,metalness:0,roughness:.92})
  if(low)material.defines.LOW_RAIN=1
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,shared,{walkIndex:{value:index}})
   shader.vertexShader=varyings+'uniform mat4 rainProjection;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 groundPos=modelMatrix*vec4(transformed,1.);
    groundXZ=groundPos.xz;
    rainClip=rainProjection*groundPos;
   `)
   shader.fragmentShader='uniform vec4 apertures[6];\n'+varyings+uniforms+fieldShader+shader.fragmentShader
    .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     for(int i=0;i<6;++i){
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
