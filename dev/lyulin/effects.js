import * as T from '../wreckshift/vendor/three.module.min.js'
import {temporal,accumulation} from './temporal.js?v=film50'
import {nightShader,nightDrive} from './night-drive.js?v=street30'
import {weather} from './weather.js?v=city4'

// One full-screen triangle. No composer, extra dependency or second WebGL context.
const vertex=`varying vec2 vUv;
void main(){
 vUv=position.xy*.5+.5;
 gl_Position=vec4(position.xy,0.,1.);
}`

// RGB carries only bright light. Alpha carries shadowed single scattering from
// the camera to the visible surface. Sampling the sun's existing shadow map
// keeps shafts behind objects, and avoids another geometry pass for fog.
const scatter=`varying vec2 vUv;
uniform sampler2D frame,depth;
uniform highp sampler2DShadow shadow;
uniform mat4 inverseProjection,cameraWorld,worldToShadow;
uniform vec3 sun;
uniform vec2 pixel;
uniform float threshold;
uniform float wet;
vec3 highlight(vec2 offset){
 vec3 c=texture2D(frame,vUv+offset*pixel).rgb;
 float peak=max(c.r,max(c.g,c.b));
 return min(c,vec3(6.))*smoothstep(threshold,threshold*1.35,peak);
}
void main(){
 vec3 flare=.25*(highlight(vec2(-1,-1))+highlight(vec2(1,-1))+
                   highlight(vec2(1,1))+highlight(vec2(-1,1)));
 vec4 view=inverseProjection*vec4(vUv*2.-1.,texture2D(depth,vUv).r*2.-1.,1.);
 vec3 toSurface=mat3(cameraWorld)*(view.xyz/view.w);
 vec3 ray=normalize(toSurface);
 float distanceToSurface=length(toSurface);
 float len=min(mix(43.,59.,wet),distanceToSurface);
 float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 origin=(worldToShadow*cameraWorld[3]).xyz;
 vec3 stepRay=mat3(worldToShadow)*ray*len/float(STEPS);
 vec3 p=origin+jitter*stepRay;
 float lit=0.;
 // Backlit rain and mist are thicker near the street. Evaluate the
 // exponential height profile analytically along the camera ray.
 float altitude=(cameraWorld[3].y-1.6)*.075;
 float rise=ray.y*len*.075;
 float density=exp(-altitude)*(abs(rise)>.01?(1.-exp(-rise))/rise:1.-.5*rise);
 for(int i=0;i<STEPS;i++){
  float shadowing=texture(shadow,p);
  vec3 inside=abs(p-.5);
  float border=max(max(inside.x,inside.y),inside.z);
  lit+=mix(shadowing,1.,smoothstep(.46,.5,border));
  p+=stepRay;
 }
 float towards=max(0.,dot(ray,sun));
 float phase=sun.y<.3?.24+2.5*pow(towards,12.):.35+1.85*pow(towards,6.);
 float haze=mix(.0021,.0038,wet);
 float inscatter=(lit/float(STEPS))*phase*(1.-exp(-len*haze*clamp(density,.21,1.15)));
 inscatter+=wet*.029*smoothstep(4.,72.,distanceToSurface);
 gl_FragColor=vec4(flare,inscatter);
}`

const blur=`varying vec2 vUv;
uniform sampler2D lightMap;
uniform vec2 stepUv;
void main(){
 vec4 center=texture2D(lightMap,vUv);
 vec4 nearPair=texture2D(lightMap,vUv+stepUv*1.385)+texture2D(lightMap,vUv-stepUv*1.385);
 vec4 farPair=texture2D(lightMap,vUv+stepUv*3.23)+texture2D(lightMap,vUv-stepUv*3.23);
 vec3 bloom=.227*center.rgb+.316*nearPair.rgb+.0705*farPair.rgb;
 gl_FragColor=vec4(bloom,center.a*.66+.17*nearPair.a);
}`

const grade=`varying vec2 vUv;
uniform sampler2D frame,lightMap,sceneZ;
uniform mat4 invP;
uniform float localShadows,timeOfNight;
vec3 viewPoint(vec2 uv){
 vec4 p=invP*vec4(uv*2.-1.,texture2D(sceneZ,uv).r*2.-1.,1.);
 return p.xyz/p.w;
}
uniform vec2 pixel;
uniform float strength;
uniform float wet;
uniform vec3 sun;
${nightShader}
${accumulation}
float brightness(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 antialias(out vec3 contrast){
 vec3 c=texture2D(frame,vUv).rgb;
 // Resolve stair steps along the edge, never across it. Reuse the
 // same four neighbours for a bounded microcontrast boost in texture.
 vec2 q=.81*pixel;
 vec3 a=texture2D(frame,vUv+q).rgb,b=texture2D(frame,vUv-q).rgb;
 vec3 d=texture2D(frame,vUv+vec2(q.x,-q.y)).rgb,e=texture2D(frame,vUv+vec2(-q.x,q.y)).rgb;
 float l=brightness(c);
 vec2 grad=vec2(brightness(a-b),brightness(d-e));
 float span=max(abs(grad.x),abs(grad.y));
 vec3 mean=(a+b+d+e)*.25;
 float scale=max(.055,l+brightness(mean));
 contrast=max(max(abs(a-c),abs(b-c)),max(abs(d-c),abs(e-c)))/scale;
 vec3 limit=.088*c+.003;
 vec3 fine=c+clamp(.32*(c-mean),-limit,limit);
 float edge=smoothstep(.15,.55,span/scale);
 // Parallel lines narrower than a pixel have opposing gradients. Suppress
 // these isolated pixels gently instead of sharpening their sparkle.
 fine=mix(fine,mean,.19*smoothstep(.22,.72,abs(l-brightness(mean))/scale)*(1.-edge));
 if(edge<.01)return fine;
 vec2 dir=vec2(grad.x-grad.y,-grad.x-grad.y);
 dir*=.79*pixel/max(.001,max(abs(dir.x),abs(dir.y)));
 vec3 along=.5*(texture2D(frame,vUv+dir).rgb+texture2D(frame,vUv-dir).rgb);
 if(edge>.63&&localShadows>.9){
  vec3 wide=.5*(texture2D(frame,vUv+dir*1.6).rgb+texture2D(frame,vUv-dir*1.6).rgb);
  along=mix(along,wide,.24*(1.-smoothstep(.16,.42,abs(brightness(wide-along))/scale)));
 }
 return mix(fine,along,.69*edge);
}
void main(){
 vec3 contrast;
 vec3 base=antialias(contrast);
 vec4 light=strength>0.?texture2D(lightMap,vUv):vec4(0.);
 // Silver overcast, with a warmer glow on the sunset horizon and lamps.
 vec3 fog=sun.y<.3?vec3(1.0,.485,.176):mix(vec3(1.,.823,.577),vec3(.69,.814,1.),wet);
 float midnight=smoothstep(.52,.98,timeOfNight);
 fog=mix(fog,vec3(.158,.264,.51),midnight);
 base*=mix(vec3(1.),sun.y<.3?vec3(.915,.964,1.056):vec3(.744,.822,.932),wet);
 vec3 c=base*(1.-min(.36,light.a)) + min(.55,light.a)*fog+light.rgb*(.34+.16*wet);
 // Reconstruct nearby geometry for contact shade. Stable sample directions
 // keep creases around wheels and recessed doors from boiling in motion.
 float distanceFade=0.;
 vec3 p=viewPoint(vUv);
 if(vehicles>0&&p.z> -55.){
  vec3 world=(streetCamera*vec4(p,1.)).xyz;
  c+=beams(world)*(.28+clamp(base*3.1,vec3(.019),vec3(.84)));
 }
 if(localShadows>0.){
  vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(1.e-10));
  distanceFade=smoothstep(21.,84.,-p.z);
  // A small lens falloff for distant scenery only. In-world signs,
  // nearby subjects, the dashboard and all DOM overlays stay sharp.
  if(distanceFade>.0&&localShadows>.9){
   vec2 d=pixel*(.65+distanceFade);
   vec3 farCol=texture2D(frame,vUv+vec2(.36,.86)*d).rgb
              +texture2D(frame,vUv+vec2(-.86,.36)*d).rgb
              +texture2D(frame,vUv-vec2(.36,.86)*d).rgb
              +texture2D(frame,vUv-vec2(-.86,.36)*d).rgb;
   c=mix(c,farCol*.25,distanceFade*.27);
  }
  if(p.z> -26.){
   float radius=clamp(.26/(-p.z*invP[1][1]*pixel.y),2.,60.);
   float occlusion=0.;
   vec2 dir=vec2(.913,.408);
   float taps=localShadows>.9?10.:5.;
   for(int i=0;i<10;i++){
    if(float(i)>=taps)break;
    float stepSize=(float(i)+.5)/taps;
    vec3 dp=viewPoint(vUv+dir*pixel*max(1.35,radius*(.061+.93*stepSize*stepSize)))-p;
    float len=max(.00001,length(dp));
    occlusion+=max(0.,dot(n,dp)/len-.095)*(1.-smoothstep(.035,.67,len));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   float cavity=(1.-exp(-4.35*occlusion/taps))*(1.-smoothstep(9.,26.,-p.z));
   c*=1.-vec3(.72,.67,.59)*cavity;
  }
 }
 // Daylight falls in broad pools between clouds. Project world positions
 // along the sun vector so a roof, its windows and the street stay in the
 // same light while the camera turns. Leave the photographed sky alone.
 float noon=smoothstep(.25,.50,sun.y)*(1.-midnight);
 if(noon>0.&&p.z> -405.){
  vec3 world=(streetCamera*vec4(p,1.)).xyz;
  vec2 ground=world.xz-world.y*sun.xz/max(.25,sun.y);
  vec2 cloud=ground*vec2(.021,.017);
  float cover=.5+.24*sin(cloud.x+sin(1.63*cloud.y))+.18*cos(cloud.y+cloud.x*.64)
               +.11*sin(cloud.x*2.39-cloud.y*1.78);
  float shade=smoothstep(.43,.79,cover)*(1.-smoothstep(180.,405.,-p.z));
  c*=mix(vec3(1.03,1.014,.99),vec3(.71,.81,.94),shade*noon*(1.-.77*wet));
 }
 float luma=brightness(c);
 // Preserve legibility at night. Keep bright lamps and mission colours.
 float day=(1.-midnight)*smoothstep(.22,.5,sun.y);
 c=mix(vec3(luma),c,mix(.96,.945,day)-.092*distanceFade);
 c*=mix(vec3(.926,.985,1.068),vec3(1.06,1.026,.976),smoothstep(.022,.52,luma));
 // Cooler open shadows, warm sun and a softer shoulder on pale concrete.
 c*=mix(vec3(1.),mix(vec3(.883,.959,1.06),vec3(1.024,1.006,.995),smoothstep(.056,.41,luma)),day);
 c=1.07*max(vec3(0.),c-.0095*day);
 c=(c*(2.31*c+.157))/(c*(2.18*c+.936)+.193)+vec3(.004,.007,.012);
 vec2 q=vUv-.5;
 c*=1.-.59*dot(q,q);
 if(retention>=0.){
  gl_FragColor=accumulate(c,contrast);
  return;
 }
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <colorspace_fragment>
}`

export function effects(renderer,scene,camera,low,sunPosition){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 // Capture only the sky and real skyline, once, before populating the scene.
 if(hdr){
  const pmrem=new T.PMREMGenerator(renderer)
  const env=pmrem.fromScene(scene,0,.1,850,{size:low?64:128})
  scene.environment=env.texture
  scene.environmentIntensity=.4
  pmrem.dispose()
 }

 // This scene has an identity root. Update its visible branches once,
 // even on wet frames rendered by both the street and mirror cameras.
 // Keep normal recursive updates inside visible rigs (including bones).
 scene.matrixWorldAutoUpdate=false
 const storm=weather(camera,scene,low,sunPosition)
 const mirror=new T.PerspectiveCamera()
 const mirrorTarget=new T.WebGLRenderTarget(1,1,{type})
 const reflect={map:mirrorTarget.texture,matrix:new T.Matrix4(),enabled:{value:0},ground:[],storm}
 const uv=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
 const forward=new T.Vector3()
 const buffer=new T.WebGLRenderTarget(1,1,{type,samples:low?0:Math.min(renderer.capabilities.maxSamples,4),depthTexture:new T.DepthTexture(1,1)})
 const haze=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
 const ping=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
 const pixel=new T.Vector2()
 const triangle=new T.BufferGeometry()
 triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function pass(src,values){
  const uniforms=Object.fromEntries(Object.entries(values).map(([name,value])=>[name,{value}]))
  const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:src,uniforms,
   defines:{STEPS:low?10:22},depthWrite:false,depthTest:false})
  const mesh=new T.Mesh(triangle,material)
  mesh.frustumCulled=false
  return {uniforms,draw:dest=>{renderer.setRenderTarget(dest);renderer.render(mesh,ortho)}}
 }
 const source=pass(scatter,{
  frame:buffer.texture,depth:buffer.depthTexture,shadow:null,inverseProjection:camera.projectionMatrixInverse,
  cameraWorld:camera.matrixWorld,worldToShadow:null,sun:sunPosition,pixel,threshold:hdr?1.02:.87
 })
 const filter=pass(blur,{lightMap:null,stepUv:new T.Vector2()})
 const beams=nightDrive(low)
 const resolve=temporal(pass,camera,pixel)
 const finish=pass(grade,{...resolve.uniforms,streetCamera:camera.matrixWorld,vehicles:0,poses:beams.pose,bulbs:beams.lamps,
  timeOfNight:0,sceneZ:buffer.depthTexture,invP:camera.projectionMatrixInverse,localShadows:0,frame:buffer.texture,lightMap:haze.texture,pixel,strength:1,sun:sunPosition})
 source.uniforms.wet=finish.uniforms.wet=storm.wet
 let quality='auto',level=0,economy=false,previous=-Infinity
 const samples=buffer.samples
 function resize(w,h){
  // The final pass already antialiases the image. Four more samples per
  // pixel in the HDR target are reserved for High. Auto keeps full resolution.
  const count=quality==='high'?samples:0
  if(buffer.samples!==count){
   buffer.dispose()
   buffer.samples=count
  }
  resolve.resize(w,h)
  buffer.setSize(w,h)
  pixel.set(1/w,1/h)
  const k=quality==='high'?4:low?6:5
  haze.setSize(Math.ceil(w/k),Math.ceil(h/k))
  ping.setSize(haze.width,haze.height)
  const ratio=Math.min(.55,(low?420:quality==='high'?736:592)/Math.max(w,h))
  mirrorTarget.setSize(Math.ceil(w*ratio),Math.ceil(h*ratio))
  previous=-Infinity
 }
 function qualityMode(mode,step=0){
  quality=mode
  level=step
  economy=mode==='light'||level>=3
  previous=-Infinity
 }
 function drawReflection(time){
  camera.updateMatrixWorld()
  mirror.position.copy(camera.position)
  mirror.position.y*=-1
  camera.getWorldDirection(forward)
  forward.y*=-1
  mirror.lookAt(forward.add(mirror.position))
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
  mirror.updateMatrixWorld()
  reflect.matrix.copy(uv).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse)
  // Exclude the dash and ground receivers to avoid texture feedback.
  camera.visible=false
  for(const ground of reflect.ground)ground.visible=false
  try{
   renderer.setRenderTarget(mirrorTarget)
   renderer.render(scene,mirror)
  }finally{
   for(const ground of reflect.ground)ground.visible=true
   camera.visible=true
  }
  previous=time
 }
 function draw(sun,time,snap,sheltered,game,p,brake,singleFrame){
  storm.frame(time,buffer.height,economy,sheltered)
  for(const child of scene.children)if(child.visible)child.updateMatrixWorld()
  const interval=quality==='high'?0:Math.min(level>0?.12:.082,(level>0?2.36:1.65)/Math.max(1,Math.abs(p.speed)))
  // The pavement shader has a sky reflection. Use it on phones in Auto
  // instead of rendering the whole district a second time for puddles.
  const wet=storm.wet.value>0&&(!low||quality==='high')&&level<2&&!economy&&!sheltered&&reflect.ground.length>0
  reflect.enabled.value=wet?1:0
  if(wet&&(snap||time-previous>=interval))drawReflection(time)
  if(quality==='light'){
   renderer.setRenderTarget(null)
   renderer.render(scene,camera)
   return
  }
  const accumulate=level<2&&!singleFrame&&!snap&&!sheltered
  resolve.render(drawStreet,finish,time,p,accumulate)

  function drawStreet(){
   renderer.setRenderTarget(buffer)
   renderer.render(scene,camera)
   // Keep the same linear colour target when Auto scales down. Switching
   // to direct sRGB mid-drive would recompile every street shader at once.
   const tex=!economy&&sun.shadow.map?.depthTexture
   if(tex){
    source.uniforms.shadow.value=tex
    source.uniforms.worldToShadow.value=sun.shadow.matrix
    source.draw(haze)
    filter.uniforms.lightMap.value=haze.texture
    filter.uniforms.stepUv.value.set(1.4/haze.width,0)
    filter.draw(ping)
    filter.uniforms.lightMap.value=ping.texture
    filter.uniforms.stepUv.value.set(0,1.4/haze.height)
    filter.draw(haze)
   }
   finish.uniforms.localShadows.value=quality==='high'||(!low&&level===0)?1:level===0?.5:0
   finish.uniforms.vehicles.value=beams.pick(game,p,brake,game.district?.night||0,sheltered)
   finish.uniforms.timeOfNight.value=scene.userData.streetLight||0
   finish.uniforms.strength.value=tex?1:0
  }
 }
 function rain(enabled){
  resolve.reset()
  storm.wet.value=enabled?1:0
  previous=-Infinity
 }
 function prepare(objects){
  const before=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(quality==='light'?null:buffer)
   for(const obj of objects)renderer.compile(obj,camera,scene)
  }finally{
   renderer.setRenderTarget(before)
  }
 }
 function reset(){previous=-Infinity;resolve.reset()}
 return {reflect,resize,draw,qualityMode,rain,prepare,reset}
}
