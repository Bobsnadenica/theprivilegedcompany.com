import * as T from '../wreckshift/vendor/three.module.min.js'
import {turn,walk,clamp} from './world.js'

// Driver hip socket in the unscaled model, plus seated body scale.
// A tall SUV has a higher footwell and shorter glass than a hatchback.
const seats={
 sedan:[.397,.556,-.085,.94],estate:[.397,.556,-.085,.94],
 saloon:[.389,.538,-.093,.924],tourer:[.397,.556,-.122,.932],
 taxi:[.397,.556,-.122,.932],hatch:[.397,.639,-.11,.94],
 suv:[.407,.656,-.078,.96]
}
const fallback=[.419,.559,-.072,.937]
export function seatFit(style,imported){
 return imported&&seats[style]||fallback
}
const s=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const seatPoint=new T.Vector3(),offset=new T.Vector3()
const hipHeight=.518

// Entry and exit run the same path in opposite directions. The inboard
// foot clears the sill first. Pause the near hip by the seat edge while
// the second foot comes in. Use the actual car transform, including pitch,
// curb roll and chassis travel, without scaling the skeleton like a car.
export function boardPosition(hero,cabin,action,person,driving){
 const {side,door=0,seat,slide,tug=0,drag=0,end}=action
 const [x,y,z,scale]=cabin.userData.seatFit||fallback
 const yaw=cabin.rotation.y
 const across=side>0?1:2*s((seat-.59)/.41)-1
 const at=cabin.localToWorld(seatPoint.set(x*across,y,z))
 at.sub(offset.set(0,hipHeight*scale,0).applyQuaternion(cabin.quaternion))
 const targetScale=1+(scale-1)*seat
 hero.scale.setScalar(targetScale)
 if(driving){
  hero.rotation.copy(cabin.rotation)
  hero.position.copy(at)
 }else{
  const outside=walk(end||person,yaw,(-.51+.26*s(seat/.32))*door-.44*tug*drag,-side*(.13*door+.46*tug*drag))
  const face=end?yaw-side*Math.PI*.5:person.yaw+side*tug*(.44-.97*drag)
  const start=end?face+turn(face,action.heading)*s((action.t-1.11)/.27):face
  const settle=s((slide-.06)/.83)
  const pivot=s(seat/.59)
  const lift=.063*Math.sin(seat*Math.PI)
  hero.position.set(outside.x,0,outside.z).lerp(at,settle)
  hero.position.y+=lift
  hero.rotation.set(cabin.rotation.x*seat,start+turn(start,yaw)*pivot,cabin.rotation.z*seat,'YXZ')
  // Shift over the centre tunnel only after clearing the passenger door.
  if(side<0)hero.position.y+=.036*Math.sin(Math.PI*s((seat-.59)/.41))
 }
}
