import * as T from '../wreckshift/vendor/three.module.min.js'
import {ridgeWindow} from './sight.js?v=fast1'

// Align the sunlight to the bright spot in the CC0 sky. Only the sky is sampled.
// The land silhouette and its parallax come from elevation samples around Lyulin.
export const daylight=new T.Vector3(.75,.52,-.4).normalize()
export const sunset=new T.Vector3(.73,.178,.69).normalize()
export function panorama(scene,relief,photo,low,sunPosition){
 const dome=new T.Group()
 scene.add(dome)
 if(photo){
  photo.colorSpace=T.SRGBColorSpace
  photo.wrapS=T.RepeatWrapping
  // Longitude wraps abruptly at −Z. Screen derivatives there select a false mip level.
  photo.generateMipmaps=false
  photo.minFilter=T.LinearFilter
 }
 const sky=new T.Mesh(new T.SphereGeometry(735,52,30),new T.ShaderMaterial({
  uniforms:{night:{value:0},wet:{value:0},elapsed:{value:0},sky:{value:photo},photo:{value:!!photo},sun:{value:sunPosition}},
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`varying vec3 dir;
  uniform sampler2D sky;
  uniform bool photo;
  uniform float night,elapsed,wet;
  uniform vec3 sun;
  void main(){
   vec3 d=normalize(dir);
   vec3 haze=vec3(.45,.612,.762);
   float alt=asin(max(.0,d.y));
   float u=.596+(atan(d.x,d.z)-atan(sun.x,sun.z))/6.2831853;
   float v=.5+(.071+alt*.953)/3.14159265;
   vec3 c=photo?texture2D(sky,vec2(u+elapsed*.00024,v)).rgb:mix(haze,vec3(.035,.22,.52),smoothstep(.0,.68,d.y));
   float s=clamp(dot(d,sun),0.,1.);
   // Keep the cloud detail of the panorama while letting the sky
   // shift from low, pale haze to deep blue at higher altitudes.
   float altitude=smoothstep(-.05,.44,d.y);
   vec3 blue=mix(vec3(.179,.452,.855),vec3(.024,.175,.479),altitude);
   float cloud=smoothstep(.35,.91,min(c.r,c.g));
   vec3 clear=mix(blue*(.65+.43*c.b),c*vec3(.99,1.,1.05),cloud);
   c=mix(haze,clear,smoothstep(-.03,.099,d.y));
   c=mix(c,mix(vec3(.16,.211,.282),vec3(.59,.679,.716),cloud),.66*wet);
   c+=vec3(1.,.84,.6)*(.21*pow(s,19.)+.79*pow(s,369.)+5.*smoothstep(.99984,.99997,s))*(1.-.79*wet);
   if(sun.y<.55){
    vec3 clearSky=c;
    float facing=clamp(dot(normalize(vec3(d.x,.001,d.z)),sun),0.,1.);
    float edge=pow(1.-clamp(d.y,0.,1.),4.);
    vec3 dusk=mix(vec3(.095,.153,.285),vec3(.69,.236,.103),edge*(.5+.5*facing));
    float density=dot(c,vec3(.3,.55,.15));
    c=c*vec3(.25,.234,.33)+dusk*(.47+density*.66);
    c+=vec3(1.,.51,.125)*(.28*pow(s,6.)+1.24*pow(s,120.)+1.5*pow(s,1150.));
    c+=vec3(6.,4.7,2.1)*smoothstep(.99991,.99997,s);
    c=mix(c,clearSky,smoothstep(.18,.55,sun.y));
   }
   if(night>.001){
    vec3 deep=mix(vec3(.026,.052,.11),vec3(.003,.009,.037),smoothstep(.0,.56,d.y));
    vec2 grid=vec2(u*826.,alt*212.);
    float seed=fract(sin(dot(floor(grid),vec2(12.7,16.9)))*3649.153);
    float stars=step(.994,seed)*smoothstep(.0,.3,d.y)*(1.-smoothstep(.02,.29,length(fract(grid)-.5)));
    deep+=vec3(.56,.74,1.)*(stars*.33+pow(s,228.)*.18+smoothstep(.99965,.99987,s));
    c=mix(c,deep,night);
   }
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
 // Fill only the sky left visible behind the opaque street and mountains.
 dome.renderOrder=101
 dome.add(sky)
 let select
 if(relief){
  const {base,rings,steps,heights}=relief
  const mesh=new T.BufferGeometry()
  const pts=[],index=[],stride=low?2:1,columns=steps/stride
  // Connect the inner rim to the fog below the horizon. Without this skirt
  // a camera below a nearby ridge can see sky underneath the terrain.
  // The park reaches beyond the old 2.4 km rim. Keep the vertical skirt
  // outside every camera location while preserving the measured ridges.
  const first=Math.max(0,rings.findIndex(r=>r>=3800))
  // The long-range elevation grid spans 37 km. Preserve the inner skirt
  // and outer rim, sampling fewer rows in the distance on small screens.
  const step=low?3:1,last=rings.length-1,rows=Math.ceil((last-first)/step)+1
  for(let i=0;i<=rows;i++){
   const row=Math.min(last,first+Math.max(0,i-1)*step)
   for(let j=0;j<columns;j++){
    const a=2*Math.PI*j/columns,r=rings[row]
    const y=i===0?-1200:heights[row*steps+j*stride]-base
    pts.push(Math.sin(a)*r,y,Math.cos(a)*r)
   }
  }
  // Keep the full set of measured points and normals. A second copy of
  // just the indices lets a single draw cross the north seam.
  for(let j=0;j<columns;j++)for(let i=0;i<rows;i++){
   const l=i*columns+j,k=i*columns+(j+1)%columns
   index.push(l,l+columns,k,k,l+columns,k+columns)
  }
  mesh.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  mesh.setIndex(index)
  mesh.computeVertexNormals()
  // An extra strip reuses the measured vertices and normals. On a
  // constrained GPU skip intervening rows, retaining both skyline rims.
  const sparse=[]
  const jump=3
  for(let j=0;j<columns;j++)for(let i=0;i<rows;){
   const next=i?Math.min(rows,i+jump):1
   const l=i*columns+j,k=i*columns+(j+1)%columns,d=(next-i)*columns
   sparse.push(l,l+d,k,k,l+d,k+d)
   i=next
  }
  mesh.setIndex(index.concat(index,sparse,sparse))
  const perColumn=6*rows
  mesh.setDrawRange(0,index.length)
  select=(view,lean)=>{
   const [start,count]=ridgeWindow(view,columns,rings[first])
   const size=lean?sparse.length/columns:perColumn
   mesh.setDrawRange((lean?2*index.length:0)+start*size,count*size)
  }
  const terrain=new T.Mesh(mesh,new T.ShaderMaterial({
   side:T.DoubleSide,depthWrite:true,
   uniforms:{sun:{value:sunPosition},fogTint:{value:scene.fog.color}},
   vertexShader:`varying vec3 tint;
   uniform vec3 sun,fogTint;
   void main(){
    vec3 n=normal.y<0.?-normal:normal;
    vec3 offset=position-cameraPosition;
    float r=length(offset);
    // Compress only the depth range, preserving the angle of every ridge.
    float depth=330.+r*.007;
    vec3 pt=normalize(offset)*depth;
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+pt,1.);
    float exposure=max(0.,dot(n,sun));
    vec3 land=mix(vec3(.033,.077,.055),vec3(.14,.155,.15),smoothstep(1050.,1520.,position.y));
    land*=.35+exposure*1.24;
    tint=mix(land,vec3(.59,.686,.82),1.-.86*exp(-r*.000052));
    if(sun.y<.3){
     float toward=pow(max(0.,dot(normalize(offset),sun)),6.);
     tint=mix(tint*vec3(.31,.22,.33),vec3(.84,.376,.13),toward*min(.7,r*.000026));
    }
    tint=mix(fogTint,tint,smoothstep(-60.,100.,position.y)*.65+.35*smoothstep(2200.,6900.,r));
   }`,
   fragmentShader:`varying vec3 tint;
   void main(){
    gl_FragColor=vec4(tint,1.);
    #include <colorspace_fragment>
   }`
  }))
  terrain.frustumCulled=false
  terrain.renderOrder=100
  scene.add(terrain)
 }
 return (cam,time=0,night=0,view,lean=false)=>{
  select?.(view,lean)
  dome.position.copy(cam.position)
  sky.material.uniforms.wet.value=scene.userData.lightField?.uniforms.districtWet.value||0
  sky.material.uniforms.night.value=night
  sky.material.uniforms.elapsed.value=time
 }
}
