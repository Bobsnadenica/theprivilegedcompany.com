// Traffic and the pedestrian heads use the same 24-second game clock.
// A full second of all-red precedes the walk interval. The last three
// seconds let people finish before traffic starts moving again.
import {signalAt,walk} from './world.js'
export function walkLight(seconds,phase){
 return signalAt(seconds,1-phase)===2
}
export function readyToCross(j,seconds,length,traffic){
 const t=(seconds+12*j.phase)%24
 if(!walkLight(seconds,j.phase)||t+length/1.57+.65>24)return false
 // A bus or car still clearing the markings has priority, even if the
 // light changed in the meantime. Do not step out in front of the player.
 const x=Math.sin(j.yaw),z=Math.cos(j.yaw)
 for(const v of traffic){
  const u=v.x-j.x,w=v.z-j.z,half=v.type==='bus'||v.type==='tram'?6.1:2.2
  if(Math.abs(u*z-w*x)>j.w/2+1.35)continue
  const forward=u*x+w*z,closing=Math.cos(v.yaw-j.yaw)*v.speed
  if(Math.abs(forward)<half+1.35||forward*closing<0&&Math.abs(forward)<half+1.35+Math.abs(closing)*1.3)return false
 }
 return true
}
// Lay the route across this carriageway only, with both ends on a
// walkable pavement or island. Reject blocked sites and tram tracks.
export function footRoute(j,safe,clear){
 if(!j.signal||!j.cross||j.w<4.2)return
 const len=j.w+2.6
 for(const offset of [0,.76,-.76]){
  const a=walk(j,j.yaw,offset,-len/2),b=walk(j,j.yaw,offset,len/2)
  if(!safe(a.x,a.z)||!safe(b.x,b.z))continue
  const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len
  let s=0
  for(;s<len;s+=.44)if(!clear(a.x+s*dx,a.z+s*dz))break
  if(s>=len)return {...a,dx,dz,len,wide:false}
 }
}
