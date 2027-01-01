import * as T from '../wreckshift/vendor/three.module.min.js'

// One extra pass, two RGBA8 surfaces. Colour is stored on a square-root
// curve to preserve dark tones. Alpha holds log eye depth (0–1023 metres).
// No velocity buffer: always prefer the new sample on moving foregrounds.
export const accumulation=`
uniform sampler2D history;
uniform mat4 previousClip;
uniform float retention;
vec4 accumulate(vec3 colour,vec3 contrast){
 vec4 clip=vec4(vUv*2.-1.,texture2D(sceneZ,vUv).r*2.-1.,1.);
 float reciprocal=max(.0001,(invP*clip).w);
 vec3 current=sqrt(clamp(colour,0.,1.));
 float depth=log2(1.+1./reciprocal)*.1;
 vec4 prior=previousClip*clip;
 vec2 at=prior.xy/max(.0001,prior.w)*.5+.5;
 if(retention>0. && prior.w>0. && all(lessThan(abs(at-.5),.499*vec2(1.)))){
  vec4 old=texture2D(history,at);
  float predicted=log2(1.+prior.w/reciprocal)*.1;
  float valid=1.-smoothstep(.0024,.009,abs(predicted-old.a));
  float travel=length((at-vUv)/pixel);
  // A sign or tree can be occluded in either frame. Limit the old sample
  // to the local detail envelope, even when its depth happens to agree.
  vec3 limit=min(vec3(.185),.014+.47*contrast);
  vec3 delta=old.rgb-current;
  float disagreement=dot(abs(delta),vec3(.27,.60,.13));
  float weight=retention*valid*(1.-smoothstep(.105,.37,disagreement));
  weight*=1.-.49*smoothstep(.9,10.,travel);
  weight*=1.-.48*smoothstep(.065,.25,reciprocal);
  current+=weight*clamp(delta,-limit,limit);
 }
 return vec4(current,depth);
}`

// Reconstruct at the display resolution. Keep highlights around windows,
// horizon wires and lettering within a narrow range to avoid bright halos.
const present=`varying vec2 vUv;
uniform sampler2D resolved;
uniform vec2 pixel;
void main(){
 vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
 vec3 c=texture2D(resolved,vUv).rgb;
 vec3 mean=.25*(texture2D(resolved,vUv+x).rgb+texture2D(resolved,vUv-x).rgb+
               texture2D(resolved,vUv+y).rgb+texture2D(resolved,vUv-y).rgb);
 vec3 detail=c-mean;
 c+=clamp(detail*.38,-.022,.022);
 gl_FragColor=vec4(c*c,1.);
 #include <colorspace_fragment>
}`

// Zero-mean, stratified 8-frame subpixel pattern. Every pair cancels.
const pattern=[[1,-3],[-1,3],[5,1],[-5,-1],[-3,-7],[3,7],[-7,5],[7,-5]]
export function temporal(pass,camera,pixel){
 const screen=pass(present,{resolved:null,pixel})
 const a=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),b=a.clone()
 const previousClip=new T.Matrix4(),vp=new T.Matrix4()
 const projection=new T.Matrix4(),inverse=new T.Matrix4()
 const position=new T.Vector3(),rotation=new T.Quaternion()
 const uniforms={previousClip,history:null,retention:-1}
 let read=a,write=b,phase=0,last=-Infinity,subject
 function reset(){last=-Infinity;phase=0;subject=null}
 function resize(w,h){
  reset()
  a.setSize(w,h);b.setSize(w,h)
 }
 function render(draw,finish,time,player,enabled){
  const u=finish.uniforms
  if(!enabled){
   if(last!==-Infinity)reset()
   u.history.value=null
   u.retention.value=-1
   draw()
   finish.draw(null)
   return
  }
  const travel=position.distanceToSquared(camera.position)
  const alignment=Math.abs(rotation.dot(camera.quaternion))
  const reuse=subject===player&&time>=last&&time-last<.14&&travel<9&&alignment>.997
  // Keep the first view after a cut pixel-centred. Reflections, picking,
  // shadow fitting and map markers always use the unmodified projection.
  const matrix=camera.projectionMatrix
  projection.copy(matrix);inverse.copy(camera.projectionMatrixInverse)
  if(reuse&&(travel>1e-7||alignment<.99999997)){
   const [x,y]=pattern[phase++%pattern.length]
   matrix.elements[8]+=x*.102*pixel.x
   matrix.elements[9]+=y*.102*pixel.y
   camera.projectionMatrixInverse.copy(matrix).invert()
  }else phase=0
  try{
   previousClip.multiplyMatrices(vp,camera.matrixWorld).multiply(camera.projectionMatrixInverse)
   u.history.value=reuse?read.texture:null
   u.retention.value=reuse ? .81 : 0
   draw()
   finish.draw(write)
   screen.uniforms.resolved.value=write.texture
   screen.draw(null)
   vp.multiplyMatrices(matrix,camera.matrixWorldInverse)
   position.copy(camera.position);rotation.copy(camera.quaternion)
   subject=player;last=time
   const swap=read;read=write;write=swap
  }finally{
   matrix.copy(projection)
   camera.projectionMatrixInverse.copy(inverse)
  }
 }
 return {resize,reset,uniforms,render}
}
