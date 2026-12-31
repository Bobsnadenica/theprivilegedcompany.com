// Speed normal to the surface, in metres per second for a 1.35 t car.
// A van brings more kinetic energy. A sideways scrape brings little.
const limits={bin:3.1,post:2.45,bench:3.3,lamp:6.8,railing:5.2,fence:6.7,guard_rail:10.4,wall:11.2}
export class Damage{
 constructor(fronts=[]){
  this.fronts=fronts
  this.posts=[]
  this.broken=new Set()
  this.events=[]
  this.scars=[]
  this.revision=this.sequence=this.generation=0
 }
 reset(){
  for(const s of this.broken)s.broken=false
  this.broken.clear()
  this.scars.length=this.events.length=0
  this.revision++;this.generation++
 }
 // A hit on a structural facade can chip its outer skin, never remove
 // the building's footprint or its mapped doors and project identifiers.
 dent(s,hit,strength){
  const dx=s.c-s.a,dz=s.d-s.b,length=Math.hypot(dx,dz)
  if(length<.82)return
  const side=Math.sign(dz*hit.nx-dx*hit.nz)||1
  const nx=side*dz/length,nz=-side*dx/length
  const previous=this.scars.find(m=>m.segment===s&&Math.hypot(m.x-hit.x,m.z-hit.z)<m.r+.52)
  const r=Math.min(length*.43,1.85,.29+.065*strength+(previous?.r||0)*.43)
  if(previous){
   if(r<=previous.r+.018)return previous.glass
   this.scars.splice(this.scars.indexOf(previous),1)
  }
  const along=Math.max(r,Math.min(length-r,((hit.x-s.a)*dx+(hit.z-s.b)*dz)/length))
  const x=s.a+dx*along/length,z=s.b+dz*along/length
  const glass=this.fronts.some(shop=>{
   if(!shop.outside||!shop.door||shop.canopy||shop.indoor)return false
   const [u,v]=shop.outside,a=x-shop.door[0],b=z-shop.door[1]
   return u*nx+v*nz>.96&&Math.abs(a*u+b*v)<.42&&Math.abs(a*v-b*u)<shop.width*.5
  })
  this.scars.push({segment:s,nx,nz,x,z,glass,y:.58+.27*r,r,seed:this.sequence})
  if(this.scars.length>64)this.scars.shift()
  return glass
 }
 contact(time,hit,closing,mass){
  const s=hit.segment,kind=s?.surface
  if(!kind||s.broken)return 0
  const strength=closing*Math.sqrt(mass/1.35)
  const limit=limits[kind]
  let glass=false
  if(limit&&strength>=limit){
   s.broken=true
   this.broken.add(s)
   this.revision++
  }else if(kind==='facade'&&strength>=4.7){
   glass=this.dent(s,hit,strength)
   hit.glass=glass
  }else return 0
  this.events.push({id:++this.sequence,time,kind,glass,x:hit.x,z:hit.z,nx:hit.nx,nz:hit.nz,strength,segment:s})
  // Several adjacent panels may break in one physics tick. Keep every
  // impact for the renderer, independent of the camera/sound cooldown.
  if(this.events.length>24)this.events.shift()
  // Spend energy bending or fracturing this particular section. The
  // remaining speed and a small off-centre impulse carry into the next hit.
  return s.broken?closing*(1-Math.sqrt(1-.8*(limit/strength)**2)):0
 }
}
