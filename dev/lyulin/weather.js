import * as T from '../wreckshift/vendor/three.module.min.js'
import {rand} from './world.js'

// A periodic volume in metres. Only its origin wraps with the camera, so
// braking, turning or taking the tram all change the apparent rain naturally.
function shower(camera,low,clock,wind){
 const count=low?4800:9400,random=rand(771),seeds=new Float32Array(count*4)
 for(let i=0;i<seeds.length;i++)seeds[i]=random()
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3))
 geo.setIndex([0,1,2,2,1,3])
 geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{clock,wind,width:{value:1},opacity:{value:1}},
  vertexShader:`
   uniform float clock,width,opacity;
   uniform vec3 wind;
   attribute vec4 seed;
   varying vec2 uvDrop;
   varying float opacityDrop;
   void main(){
    vec3 fall=vec3(1.43+.4*seed.z,-7.3-2.95*seed.w,.55);
    vec3 span=vec3(29.,14.,29.);
    vec3 anchor=vec3(cameraPosition.x,7.,cameraPosition.z);
    vec3 p=mod((seed.xyz+.5)*span+fall*clock-anchor,span)-.5*span;
    float r=length(p.xz);
    vec3 start=p+anchor;
    vec3 tail=(wind-fall)*(.018+.012*seed.x);
    vec4 projected=viewMatrix*vec4(start+position.y*tail,1.);
    float d=-projected.z;
    vec2 screen=(mat3(viewMatrix)*tail).xy;
    vec2 side=normalize(vec2(screen.y,-screen.x)+.00001);
    projected.xy+=side*position.x*max(.003,d*width*(.63+.5*seed.y));
    opacityDrop=opacity*(.074+.225*seed.w*seed.w)*smoothstep(1.1,3.8,d)
       *(1.-smoothstep(6.,14.,r))*(1.-smoothstep(9.,14.,start.y));
    uvDrop=position.xy;
    gl_Position=projectionMatrix*projected;
   }`,
  fragmentShader:`
   varying vec2 uvDrop;
   varying float opacityDrop;
   void main(){
    float weight=(1.-uvDrop.x*uvDrop.x)*(1.-uvDrop.y*.9);
    gl_FragColor=vec4(.76,.895,1.05,weight*opacityDrop);
    #include <colorspace_fragment>
   }`
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Rain streaks'
 mesh.frustumCulled=false
 // A camera child is left out of the planar reflection pass and never
 // writes to the depth buffer used to compute light shafts.
 camera.add(mesh)
 return (visible,height,economy)=>{
  mesh.visible=visible
  geo.instanceCount=economy?Math.round(.46*count):count
  mat.uniforms.opacity.value=(low?1.84:1.41)*(economy?1.16:1)
  mat.uniforms.width.value=1.46/height/camera.projectionMatrix.elements[5]
 }
}

// Two linked, articulated blades, modelled in windshield space. Sweep a
// matching arc through the drop field, then let beads collect again.
function windshield(camera,clock){
 const cabin=camera.getObjectByName('Driver cabin')
 if(!cabin)return ()=>{}
 const window=new T.Group()
 window.name='Wet windshield'
 cabin.add(window)
 const random=rand(29),seeds=new Float32Array(400*4)
 for(let i=0;i<seeds.length;i++)seeds[i]=random()
 const glass=new T.InstancedBufferGeometry()
 glass.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
 glass.setIndex([0,1,2,2,1,3])
 glass.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
 const span={value:1},sweep={value:0}
 const drops=new T.ShaderMaterial({
  uniforms:{clock,span,sweep},transparent:true,depthWrite:false,
  vertexShader:`
   uniform float clock,span,sweep;
   attribute vec4 seed;
   varying vec2 bead;
   varying float alpha;
   void main(){
    vec2 p=vec2((seed.x-.5)*1.48*span,(seed.y-.5)*.81+.08);
    // Outer pivots at the lower corners. The swept area is an annular sector.
    vec2 delta=vec2(.73-abs(p.x)/min(span,1.),p.y+.39);
    float phi=atan(delta.y,delta.x);
    float r=length(delta);
    float fade=smoothstep(.19,.46,abs(p.x)/span)+.39;
    float age=fract(seed.z+clock*.33);
    if(r>.13&&r<.707&&phi<1.46){
     float pass=acos(1.-2.*clamp((phi-.04)/1.42,0.,1.))/6.283185;
     float elapsed=mod(sweep-pass,1.69);
     elapsed=min(elapsed,mod(sweep-(1.-pass),1.69));
     fade*=smoothstep(.085,.67,elapsed)*.56;
    }
    alpha=fade*smoothstep(.0,.11,age)*(1.-smoothstep(.78,1.,age));
    bead=position.xy;
    p.y-=.03*age*age*seed.w;
    p+=position.xy*vec2(1.,1.+.4*age)*(.001+.0035*seed.w);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,-.78,1.);
   }`,
  fragmentShader:`
   varying vec2 bead;
   varying float alpha;
   void main(){
    float r=length(bead);
    float glint=1.-smoothstep(.02,.42,length(bead-vec2(-.29,.34)));
    float rim=smoothstep(.42,.82,r);
    vec3 c=mix(vec3(.028,.065,.09),vec3(.86,.95,1.),max(glint,rim*(.57-.42*bead.y)));
    gl_FragColor=vec4(c,alpha*(.22+.46*glint+.18*rim)*(1.-smoothstep(.79,1.,r)));
    #include <colorspace_fragment>
   }`
 })
 glass.instanceCount=400
 const beads=new T.Mesh(glass,drops)
 beads.frustumCulled=false
 window.add(beads)
 const base=new T.Group(),arm=new T.Group(),material=new T.MeshBasicMaterial({color:0x101822})
 function bar(x,y,z,length,h){
  const m=new T.Mesh(new T.BoxGeometry(length,h,.005),material)
  m.position.set(x,y,z)
  arm.add(m)
 }
 bar(.19,-.009,.008,.38,.008)
 bar(.385,.0,.004,.094,.017)
 bar(.42,0,0,.57,.009)
 const partner=arm.clone()
 base.add(arm,partner)
 window.add(base)
 return enabled=>{
  if(!cabin.visible)return
  beads.visible=enabled
  const aspect=span.value=camera.aspect
  const phase=sweep.value=(camera.userData.wipe??enabled)?clock.value%1.69:0
  const angle=.04+.71*(1.-Math.cos(Math.PI*2*Math.min(1,phase)))
  base.scale.x=Math.min(1,aspect)
  arm.position.set(-.73,-.39,-.773)
  partner.position.set(.73,-.39,-.773)
  arm.rotation.z=angle
  partner.rotation.z=Math.PI-angle
 }
}

export function weather(camera,scene,low,sunPosition){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const clock={value:0},wet={value:1},motion={value:1},dusk={value:0}
 const velocity={value:new T.Vector3()},previous=new T.Vector3(),step=new T.Vector3()
 const streaks=shower(camera,low,clock,velocity)
 const glass=windshield(camera,clock)
 let last=-1
 const baseFog=scene.fog.density
 function frame(time,height,economy,sheltered){
  const dt=time-last,active=wet.value>0&&!reduced.matches&&!sheltered
  last=time
  motion.value=active?1:0
  dusk.value=scene.userData.streetLight??(sunPosition.y<.3?1:0)
  scene.fog.density=baseFog*(wet.value?1.32:1)
  step.subVectors(camera.position,previous)
  if(dt>0&&dt<.2&&step.lengthSq()<1800*dt*dt){
   velocity.value.lerp(step.multiplyScalar(1/dt),1-Math.exp(-dt*12))
  }else velocity.value.setScalar(0)
  previous.copy(camera.position)
  clock.value=active?time:0
  streaks(active,height,economy)
  glass(active&&!economy)
 }
 return {clock,wet,motion,dusk,frame,snow:{value:0}}
}
