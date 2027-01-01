import * as T from '../wreckshift/vendor/three.module.min.js'

// One pair on the player's car and up to two nearby traffic pairs. A
// damaged lens, manual switch and actual brake input affect the projection.
export function lampPowers(v,auto,brake,light){
 const on=v.lights??auto
 const tail=brake?1:on?.26:0
 light.set(+on,+on,tail,tail)
 if(v.damage)for(const hit of v.damage){
  if(hit.force<=.34||!hit.z)continue
  if(Math.abs(hit.x+.67)<.95)light.setComponent(hit.z>0?0:2,0)
  if(Math.abs(hit.x-.67)<.95)light.setComponent(hit.z>0?1:3,0)
 }
 return light
}
export function nightDrive(small){
 const pose=Array.from({length:3},()=>new T.Vector4())
 const lamps=pose.map(()=>new T.Vector4())
 function pick(game,p,brake,night,hidden){
  let count=0
  if(hidden)return 0
  const auto=night>.15||game.rainy
  const ride=game.ride
  function aim(v,stop){
   const bulbs=lampPowers(v,auto,stop,lamps[count])
   if(bulbs.lengthSq()===0)return
   const scale=v.type==='van'?2.16/2.45:1
   pose[count++].set(v.x,v.z,Math.sin(v.yaw)*scale,Math.cos(v.yaw)*scale)
  }
  if(ride&&(ride.type==='van'||ride.type==='car'))aim(ride,brake)
  if(!auto)return count
  let near,second,a=42**2,b=a
  for(const t of game.traffic){
   if(t===ride||t.taken||t.lights===false)continue
   const d=(t.x-p.x)**2+(t.z-p.z)**2
   if(d<a){second=near;b=a;near=t;a=d}
   else if(d<b){second=t;b=d}
  }
  if(near)aim(near,near.braking)
  if(!small&&second)aim(second,second.braking)
  return count
 }
 return {pose,lamps,pick}
}

// Reuse the depth already resolved for the camera. A beam lands on paint,
// kerbs and walls without adding dynamic lights to every draw in the city.
export const nightShader=`
 uniform mat4 streetCamera;
 uniform int vehicles;
 uniform vec4 poses[3],bulbs[3];
 vec3 beams(vec3 position){
  vec3 radiance=vec3(0.);
  if(position.y<-.17||position.y>3.4)return radiance;
  for(int j=0;j<3;j++){
   if(j>=vehicles)break;
   vec2 offset=position.xz-poses[j].xy;
   vec2 forward=poses[j].zw;
   float ahead=dot(offset,forward);
   float right=dot(offset,normalize(vec2(forward.y,-forward.x)));
   vec2 axis=abs(vec2(right-.67,right+.67));
   float height=position.y;
   if(ahead>2.&&ahead<27.){
    float d=ahead-2.;
    float reach=smoothstep(.04,1.43,d)*(1.-smoothstep(6.,25.,d));
    vec2 lobe=1.-smoothstep(vec2(.26+.091*d),vec2(.73+.264*d),axis);
    float cutoff=1.-smoothstep(.75-.014*d,1.38+d*.065,height);
    float strength=dot(lobe,bulbs[j].xy)*reach*cutoff;
    radiance+=vec3(.94,.958,1.)*strength*(.125+.68*smoothstep(.03,.58,height));
   }else if(ahead< -1.99&&ahead> -7.){
    float d=-ahead-2.;
    vec2 stripes=1.-smoothstep(vec2(.12),vec2(.63+.13*d),axis);
    float falloff=smoothstep(.0,.4,d)*(1.-smoothstep(.43,2.1+2.9*wet,d));
    radiance+=vec3(1.,.017,.006)*dot(stripes,bulbs[j].zw)*falloff*
     (1.-smoothstep(.48,1.31,height))*(.084+.26*wet);
   }
  }
  return radiance;
 }
`
