// Horizontal view shared by the street camera and its reflection in the road.
// The camera can pitch and roll. Bound the whole projected rectangle in XZ
// so that even the corners and the mirrored image stay inside the wedge.
export function streetView(camera){
 const e=camera.matrixWorld.elements,proj=camera.projectionMatrix.elements
 const x=e[12],z=e[14],horizontal=Math.hypot(e[8],e[10])
 const dx=-e[8]/(horizontal||1),dz=-e[10]/(horizontal||1)
 // The prologue uses an off-centre lens.
 const w=(1+Math.abs(proj[8]))/proj[0],h=(1+Math.abs(proj[9]))/proj[5]
 const reach=horizontal-w*Math.abs(e[0]*dx+e[2]*dz)-h*Math.abs(e[4]*dx+e[6]*dz)
 const side=w*Math.abs(e[0]*dz-e[2]*dx)+h*Math.abs(e[4]*dz-e[6]*dx)
 // A mirror is level even when a collision shakes the main camera.
 const angle=reach<=0?Math.PI:Math.max(Math.atan2(side,reach),Math.atan2(w,horizontal-Math.abs(e[9])*h))
 const sin=Math.sin(angle),cos=Math.cos(angle)
 return {
  angle,heading:Math.atan2(dx,dz),offset:Math.hypot(x,z),
  includes(a,b,radius){
   if(angle>=Math.PI/2)return true
   const u=a-x,v=b-z,forward=u*dx+v*dz
   return forward>=-radius&&Math.abs(u*dz-v*dx)*cos<=forward*sin+radius
  }
 }
}

// The relief samples are centred on the district, not the player. Add the
// largest possible parallax at the nearest ring and one column at either end.
export function ridgeWindow(view,columns,radius){
 if(!view||view.offset>=radius)return [0,columns]
 const span=view.angle+Math.asin(view.offset/radius)
 if(span>=Math.PI)return [0,columns]
 const k=columns/(2*Math.PI)
 const start=Math.floor((view.heading-span)*k)-1
 const end=Math.ceil((view.heading+span)*k)+1
 return [(start+2*columns)%columns,Math.min(columns,end-start)]
}
