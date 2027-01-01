// Artist meshes, fitted to the same contact patch as the simulation.
// Source, authors and adaptation notes in models/credits.html.
import * as T from '../wreckshift/vendor/three.module.min.js'

// Wheel: radius, outer track, rear and front Z. Screen: base Y/Z and rake.
// Plate mounts and hinge points are measured in the offline compiler's bay.
const profiles={
 avant:{name:'Audi A4 B5.5 Avant',wheel:[.322,.868,-1.286,1.343],screen:[.927,1.099,-1.62],plates:[.388,2.256,.718,-2.195],lens:[.343,.428,.534,.183,.504,.303,.60,.29],door:[.84,-.31,.87,.92,1.34,1.21]},
 e34:{name:'BMW 5 Series E34',wheel:[.313,.802,-1.19,1.45],screen:[.9,.943,-1.43],plates:[.385,2.258,.633,-2.179],lens:[.21,.426,.524,.179,.256,.474,.62,.152],door:[.798,-.285,.79,.89,1.292,1.12]},
 golf:{name:'Volkswagen Golf GTI',wheel:[.336,.914,-1.455,1.29],screen:[.978,1.2,-1.83],plates:[.482,2.253,.471,-2.254],lens:[.361,.405,.565,.224,.36,.484,.805,.278],door:[.89,-.421,.922,.997,1.478,1.36]},
 q7:{name:'Audi Q7',wheel:[.351,.856,-1.287,1.388],screen:[1.086,1.03,-1.58],plates:[.572,2.258,.735,-2.202],lens:[.35,.476,.72,.162,.377,.405,.865,.157],door:[.856,-.288,.859,1.062,1.462,1.2]},
 passat:{name:'Volkswagen Passat',wheel:[.316,.825,-1.25,1.316],screen:[.898,1.14,-1.88],plates:[.422,2.258,.724,-2.167],lens:[.247,.484,.568,.159,.467,.266,.655,.286],door:[.815,-.265,.89,.895,1.324,1.49]}
}
// Shared by suspension, rendering and the on-foot roof contact test.
// Samples run from the boot to the bonnet at 40 cm intervals in mesh
// coordinates. Exclude aerials, roof rails and the taxi beacon.
export const roadScale={
 sedan:[1.012,1.01,1.019],estate:[1.025,1.046,1.006],hatch:[.943,.928,.922],
 tourer:[1.052,1.012,1],saloon:[1.035,1.041,.994],suv:[1.074,1.091,1.045],taxi:[1.026,1.08,.944]
}
const heights={
 avant:[1.04,1.37,1.398,1.407,1.415,1.413,1.38,1.245,.97,.916,.857,.74],
 e34:[.92,.963,1.135,1.289,1.34,1.352,1.327,1.091,.926,.867,.836,.755],
 golf:[1.093,1.47,1.527,1.542,1.552,1.548,1.49,1.33,1.085,.955,.866,.745],
 q7:[1.043,1.422,1.50,1.519,1.533,1.54,1.499,1.35,1.092,1.055,.988,.844],
 passat:[.95,1.017,1.15,1.30,1.348,1.378,1.33,1.205,1.019,.892,.829,.697]
}
export function importedRoof(style,z){
 const line=heights[styles[style]]
 const at=T.MathUtils.clamp((z/roadScale[style][2]+2.2)*2.5,0,11)
 const i=Math.min(Math.floor(at),10)
 return (T.MathUtils.lerp(line[i],line[i+1],at-i)+.012)*roadScale[style][1]
}
const styles={sedan:'avant',estate:'avant',saloon:'e34',hatch:'golf',suv:'q7',tourer:'passat',taxi:'passat'}
const loaded=new Map()
let loading
export const roadModel=style=>loaded.get(styles[style])

// LYC1: two indexed meshes, quantised positions in 0.1 mm, octet normals,
// one packed surface/door byte. Decode only once per model, off the draw path.
export function decodeCar(buffer){
 const view=new DataView(buffer)
 if(view.getUint32(0)!==0x4c594331)throw Error('Unknown vehicle mesh')
 let offset=4
 function read(){
  const count=view.getUint32(offset,true),size=view.getUint32(offset+4,true)
  offset+=8
  if(!count||count>65535||!size||size%3||offset+10*count+size*2>buffer.byteLength)throw Error('Incomplete vehicle mesh')
  const position=new Float32Array(count*3),normal=new Float32Array(count*3),surface=new Uint8Array(count)
  for(let i=0;i<count;i++,offset+=10){
   for(let j=0;j<3;j++){
    position[3*i+j]=view.getInt16(offset+2*j,true)*.0001
    normal[3*i+j]=view.getInt8(offset+6+j)/127
   }
   surface[i]=view.getUint8(offset+9)
  }
  const index=new Uint16Array(buffer,offset,size)
  offset+=size*2
  for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2]
   if(a>=count||b>=count||c>=count||surface[a]!==surface[b]||surface[a]!==surface[c]||
      (surface[a]&15)>=surfaces.length||surface[a]>=48)throw Error('Invalid vehicle triangle')
  }
  return {position,normal,surface,index}
 }
 return {middle:read(),close:read()}
}

export function loadRoadCars(){
 if(!globalThis.DecompressionStream)return
 return loading??=Promise.allSettled(Object.entries(profiles).map(async([key,spec])=>{
  const response=await fetch(new URL(`./models/${key}.bin?v=motors21`,import.meta.url))
  if(!response.ok)throw Error('Missing '+key)
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  const meshes=decodeCar(await new Response(stream).arrayBuffer())
  meshes.close.lens=meshes.middle.lens=spec.lens
  loaded.set(key,{...spec,...meshes})
 }))
}

// Opaque surfaces share the vehicle atlas, including its brake and headlight
// masks. A new colour or plate shares the positions, normals and indices.
const surfaces=[
 ['plain',0x181e24],['enamel',0xffffff],['glass',0xe8f2f6],['metal',0xdee0e0],
 ['stop',0xffffff],['light',0xffffff],['plain',0xff8024],['plain',0x373c40],
 ['plain',0x443d39],['rubber',0x202327],['metal',0x89969e]
].map(([key,color])=>[key,new T.Color(color)])

export function fitRoadCar(m,door,spec,type,side){
 const [y,z,slope]=spec.screen
 m.windshield={y,z,slope}
 const [yf,zf,yr,zr]=spec.plates
 m.end(1,0,yf,zf,.505,.112,0xffffff,'plate')
 m.end(-1,0,yr,zr,.515,.114,0xffffff,'plate')
 if(type==='taxi'){
  m.box(0,1.453,-.18,.591,.161,.251,0xffdb40)
  for(const s of [-1,1])for(let i=-2;i<=2;i++)m.box(.088*i,1.462,-.18+s*.128,.048,.078,.008,0x151820)
 }
 if(!side)return
 const [x,b,f,sill,top,rake]=spec.door
 m.hinge=[side*x,0,f]
 const pt=(z,t=0)=>[side*(x-.036-t*.104),sill+(top-sill)*t,z]
 m.pane=[pt(b),pt(f),pt(f-rake*(top-sill),1),pt(b,1)]
 const ink=0x141b20
 // Visible jamb, armrest and interior edging when the car opens.
 door.box(side*(x-.065),.5*(sill+.33),(f+b)*.5,.075,sill-.33,f-b-.04,0x2d3034)
 door.box(side*(x-.119),.714,(f+b)*.5,.069,.061,.55,ink)
 door.box(side*(x-.123),sill-.102,f-.275,.018,.024,.135,0xaab4b7)
 for(let i=0;i<4;i++)door.beam(m.pane[i],m.pane[(i+1)%4],.032,ink)
 if(type==='hatch'||type==='taxi'||type==='tourer'){
  for(const k of [-1,1]){
   m.box(k*.398,.643,-.2,.52,.587,.126,0x292b2e)
   m.box(k*.398,1.035,-.229,.273,.21,.128,0x202125)
  }
  m.box(0,sill-.124,.829,1.43,.197,.364,ink)
 }
}

// Append the selected skin to the existing one-draw extras (plates, blades,
// static wheels). At rest keep both doors in the body. Split only on entry.
export function skin(base,data,atlas,swing,broken,door=false){
 const {position,normal,surface,index,lens}=data
 const selected=swing===-1?2:swing
 const remap=new Int32Array(surface.length)
 const start=base.g.attributes.position.count
 let count=start
 for(let i=0;i<surface.length;i++){
  const group=surface[i]>>4
  const onDoor=!!selected&&group===selected
  if(onDoor===door&&!(group&&group===(broken===-1?2:broken)&&(surface[i]&15)===2))remap[i]=count++
 }
 const g=new T.BufferGeometry(),slots=[],lamps=[],glazing=[]
 for(const [name,attr] of Object.entries(base.g.attributes)){
  const a=new Float32Array(count*attr.itemSize)
  a.set(attr.array)
  g.setAttribute(name,new T.BufferAttribute(a,attr.itemSize))
 }
 const a=g.attributes
 for(let i=0;i<surface.length;i++){
  const j=remap[i]
  if(!j)continue
  const x=position[3*i],y=position[3*i+1],z=position[3*i+2]
  a.position.setXYZ(j,x,y,z)
  a.normal.setXYZ(j,normal[3*i],normal[3*i+1],normal[3*i+2])
  const kind=surface[i]&15,[key,rgb]=surfaces[kind]
  if(kind===1)slots.push(j)
  if(kind===2)glazing.push(j)
  if(kind===4||kind===5)lamps.push(j)
  a.color.setXYZ(j,rgb.r,rgb.g,rgb.b)
  const [u,v,w,h]=atlas[key]
  let s=.5,t=.5
  if(kind===2){
   // Avoid the atlas's rubber frame. The body already has real window seals.
   s=.5+.38*(Math.abs(normal[3*i])>.72?z*.45:x)
   t=.88-(y-.88)*.85
  }else if(kind===4||kind===5){
   const k=kind===4?4:0
   s=T.MathUtils.clamp((Math.abs(x)-lens[k])/lens[k+1],.035,.965)
   t=T.MathUtils.clamp(1-(y-lens[k+2])/lens[k+3],.043,.957)
  }
  a.uv.setXY(j,(u+w*s)/2048,1-(v+h*t)/1024)
 }
 const fixed=base.g.index.array,ix=new Uint16Array(fixed.length+index.length)
 ix.set(fixed)
 let len=fixed.length
 for(let i=0;i<index.length;i+=3){
  if(!remap[index[i]])continue
  ix[len++]=remap[index[i]]
  ix[len++]=remap[index[i+1]]
  ix[len++]=remap[index[i+2]]
 }
 g.setIndex(new T.BufferAttribute(ix.subarray(0,len),1))
 g.computeBoundingSphere()
 return {...base,g,slots:new Uint16Array(slots),glazing:new Uint16Array(glazing),lamps:new Uint16Array(lamps)}
}
