import * as T from '../wreckshift/vendor/three.module.min.js'

// One indexed model for the galvanised wheelie bins. Local +X faces traffic.
// The pressed panels, rolled lip and wheels travel together on destruction.
export function municipalContainer(){
 const pos=[],rgb=[],idx=[],v=new T.Vector3(),c=new T.Color()
 const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,10)
 function add(g,tint,x,y,z,w,h,d,roll=0){
  const first=pos.length/3,attr=g.attributes.position
  c.set(tint)
  for(let i=0;i<attr.count;i++){
   v.fromBufferAttribute(attr,i)
   const light=(.65+.35*Math.min(1,y+v.y*h))*(.91+.14*v.y)
   pos.push(x+v.x*w*Math.cos(roll)-v.y*h*Math.sin(roll),y+v.y*h*Math.cos(roll)+v.x*w*Math.sin(roll),z+v.z*d)
   rgb.push(c.r*light,c.g*light,c.b*light)
  }
  for(const id of g.index.array)idx.push(first+id)
 }
 const box=(...args)=>add(cube,...args),tube=(...args)=>add(cylinder,...args)
 const steel=0x9ca5a2,seam=0x545e5d,rubber=0x25292e
 // Tapered lower hopper with chamfered corners and cast-in grime.
 const ring=[[-1,-.91],[-.87,-1],[.87,-1],[1,-.91],[1,.91],[.87,1],[-.87,1],[-1,.91]]
 for(const [y,x,z,col] of [[.217,.334,.522,0x535c58],[.28,.362,.547,0x7d8479],[.414,.387,.564,steel],[1.028,.45,.627,0xb7bfbb],[1.086,.452,.628,0x5a655f]]){
  const base=pos.length/3
  for(const [u,w] of ring){
   c.set(col);pos.push(x*u,y,z*w);rgb.push(c.r,c.g,c.b)
  }
  if(base)for(let k=0;k<8;k++){
   const j=base+k,n=base+(k+1)%8
   idx.push(j-8,j,n-8,n-8,j,n)
  }
 }
 box(seam,0,.225,0,.68,.054,1.055)
 box(seam,0,1.078,0,.937,.052,1.297)
 box(steel,0,1.101,0,.951,.024,1.313)
 for(let i=-4;i<=4;i++){
  const a=i*.154
  box(i===-4?0x7d8786:0x939d98,.673*Math.sin(a),.592+.676*Math.cos(a),0,.111,.042,1.226,-a)
 }
 for(const s of [-1,1]){
  tube(seam,0,.976,s*.664,.073,.133,.073,0)
  box(0x606966,0,.959,s*.64,.205,.135,.064)
  box(steel,0,.972,s*.699,.264,.063,.071)
  box(0x545e5b,.41*s,.748,0,.025,.646,.116,-s*.10)
  for(const j of [-1,1]){
   const x=.305*s,z=.464*j
   box(seam,x,.191,z,.096,.117,.103)
   tube(rubber,x,.092,z,.091,.092,.091,Math.PI/2)
   tube(steel,x,.092,z,.049,.097,.049,Math.PI/2)
   box(0x717e7b,s*.422,.689,j*.32,.027,.527,.066,-s*.10)
   box(0xe4dbba,s*.439,.872,j*.481,.012,.246,.086,-s*.10)
   for(let q=-1;q<=1;q++)box(0xb53825,s*(.446+.0073*q),.874+.073*q,j*.481,.01,.042,.083,-s*.10)
   box(seam,s*.392,1.166,j*.385,.034,.064,.043)
  }
  box(0x374141,s*.397,1.202,0,.039,.037,.81)
  box(0xebe4ce,s*.441,.881,.143,.012,.155,.20,-s*.10)
  box(0x346c60,s*.451,.934,.143,.012,.038,.193,-s*.10)
  for(let q=0;q<3;q++)box(0x545855,s*(.448-.002*q),.883-q*.022,.143,.012,.009,.166-.016*q,-s*.10)
 }
 const geo=new T.BufferGeometry().setIndex(idx)
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.computeVertexNormals()
 cube.dispose();cylinder.dispose()
 return geo
}
