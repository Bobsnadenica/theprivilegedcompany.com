import * as T from '../wreckshift/vendor/three.module.min.js'
import {interiorKit} from './indoor-kit.js?v=motors21'
import {rand} from './world.js'
import {siteYaw,streetYaw} from './tarnovo.js?v=street2'

// Render near details in three small, independently culled batches. The
// underlying footprints still supply the map, far view and collision.
export function tarnovoScene(scene,city){
 if(!city.data.tarnovo)return ()=>{}
 const groups=[]
 function detail(x,z,yaw,build){
  const node=new T.Group()
  node.position.set(x,0,z);node.rotation.y=yaw
  const kit=interiorKit(node)
  build(kit);kit.end()
  scene.add(node);groups.push(node)
 }
 detail(...city.data.school.pt(119,65),siteYaw,hall)
 detail(823,-439,siteYaw,works)
 detail(514,-699.5,streetYaw,apartments)
 return (x,z)=>{
  for(const g of groups)g.visible=(g.position.x-x)**2+(g.position.z-z)**2<163**2
 }
}

function hall({box,sign,glass}){
 const c=0x9a4f38,steel=0x263344
 for(const x of [3.2,9.95]){
  box(c,x,3.55,.16,2.24,7.1,.42)
  for(const y of [2.4,4.85])box(steel,x,y,.386,2.246,.041,.045)
  box(0x743c2e,x,3.55,.391,.038,7.1,.045)
 }
 box(0xb76648,6.6,6,.18,4.56,2.2,.43)
 box(0x314453,6.6,2.4,.205,4.6,4.8,.22)
 for(let i=0;i<5;i++)box(0xd1d2c8,4.36+i*1.12,1.56,.376,.071,3.12,.06)
 for(const x of [6.36,6.78])box(0xced3c2,x,1.26,.44,.05,.79,.07)
 box(0xd5cfbf,6.6,3.11,.398,4.55,.08,.07)
 box(steel,6.6,4.83,1.48,5.9,.108,.13)
 for(let i=0;i<6;i++)box(steel,3.75+i*1.14,4.83,.9,.085,.15,1.42)
 glass(0x7dc4df,6.6,4.93,.89,5.92,.057,1.48)
 sign('СПОРТНА ЗАЛА ЛЮЛИН',-7.82,5.77,.146,15.2,1.77,0,'#444749','#ffc049')
 sign('56. СУ',6.6,3.86,.365,3,.82,0,'#223246','#fefbec')
 // Towers, temporary timber decks, guard boards and cross bracing.
 for(let i=0;i<4;i++){
  const x=11.6+1.97*i
  for(const z of [.72,1.65])box(0xabb7b5,x,4.48,z,.076,8.96,.076)
  if(i===3)continue
  for(let n=0;n<4;n++){
   box(0xa28668,x+.98,.59+n*2.15,1.14,1.98,.124,1)
   box(0xe08422,x+.98,.73+n*2.15,1.69,1.98,.18,.073)
   box(0x8c949d,x+.98,1.63+n*2.15,1.68,2.8,.068,.07,(i%2?-1:1)*.81)
  }
 }
}

function works({box,sign,tube}){
 const steel=0x545457,ochre=0xd8861c
 for(const z of [-17.15,-7,3.33])for(let x=-16.6;x<3;x+=4.77){
  box(0xa89b8c,x,6.27,z,.41,1.24,.41)
  for(const k of [-.12,.12])tube(0x6d4435,x+k,7.57,z,.043,1.68,.043)
 }
 for(let i=0;i<10;i++){
  box(i%2?0xdaaa6a:0xc4915d,-16+i*2,5.86,4.24,1.972,.68,.068)
  box(steel,-16+i*2,6.56,4.29,.061,1.62,.061)
 }
 box(ochre,-7,7.13,4.32,20,.065,.065)
 sign('СТРОИТЕЛЕН ОБЕКТ',-4,1.15,4.32,4,.72,0,'#fbebbb','#233643')
 sign('РС 48  /  11.03.2025',-4,.59,4.32,4,.414,0,'#193955')
 // Tower crane above the slab. The hook hangs over the work area.
 for(const x of [-14,-12.5])for(const z of [-6,-4.5])box(ochre,x,12,z,.132,13,.132)
 for(let i=0;i<8;i++){
  const y=6.4+i*1.53
  box(ochre,-13.25,y,-5.27,1.72,.092,1.72)
  for(const z of [-6,-4.5])box(ochre,-13.25,y+.75,z,2.13,.089,.092,(i%2?1:-1)*.79)
 }
 for(const y of [18.2,19.36])box(ochre,-5,y,-5.24,29,.136,1.12)
 for(let i=0;i<23;i++)box(ochre,-18.9+i*1.26,18.79,-4.76,1.74,.092,.12,(i%2?1:-1)*.76)
 box(0x999590,-17.71,17.74,-5.22,2.87,.88,1.82)
 box(0xe9a235,-11.64,17.28,-4.99,1.74,1.65,1.5)
 box(0x273b4d,-11.64,17.5,-4.94,1.79,1.06,1.53)
 for(const x of [.48,.82])tube(steel,x,14.4,-5.22,.033,7.45,.033)
 box(ochre,.65,10.76,-5.22,.64,.59,.56)
 tube(steel,.65,10.31,-5.22,.12,.43,.12)
}

function apartments({box,sign}){
 const rng=rand(46331)
 // North end of the street, six floors and a salmon/ivory end wall beside
 // a much lower tiled house. The next entrance has a pale rooftop parapet.
 for(const x of [11.1,16.35,22.86,29.28]){
  const end=2.19+.019*(x-10.32)
  box(0xd6826d,x,9.24,end,1.31,17.45,.32)
  for(let i=1;i<6;i++)box(0xffeddb,x,3.02*i,end+.19,1.4,.17,.21)
 }
 for(const x of [14,19,24])for(const z of [-12,-5]){
  box(0xaca89e,x,18.96,z,1.24,1.46,1.55)
  box(0x625e5a,x,19.74,z,1.39,.14,1.68)
 }
 // Stacked recessed balconies on the west elevation.
 for(const z of [-12.5,-2.5])for(let i=1;i<6;i++){
  const y=i*3.05
  box(0xf8edd9,9.94,y,z,1.62,.211,3.79)
  box(0xcf8c75,9.21,y+.49,z,.13,.84,3.71)
  box(0x42484b,9.18,y+1,z,.082,.062,3.82)
  for(const k of [-1,1])box(0xf9e2cd,9.94,y+.54,z+1.82*k,1.62,.93,.1)
 }
 box(0x26374a,10.43,2.55,-8.32,.31,.63,2.2)
 sign('ул. ТЪРНОВО   46',10.26,2.54,-8.32,2.1,.55,-Math.PI/2,'#16395c')
 for(const v of [10.25,27.51])box(0xe1ded3,17.9,24.49,v,12.3,.64,.24)
 // Pale stepped terraces and a dark stairwell distinguish the neighbour.
 for(let level=1;level<8;level++){
  const y=3.05*level
  for(const z of [13,24]){
   box(0xe7ded3,11.02,y,z,1.91,.198,4.12)
   box(0x67777c,10.12,y+.53,z,.11,.91,4.08)
   for(const k of [-1,0,1])box(0xe3e1da,10.03,y+.59,z+k*1.95,.104,1.13,.14)
   box(0xe3e1da,10.03,y+1,z,.118,.089,4.14)
  }
  box(0x434751,11.42,y-1.42,18.72,.87,2.88,2.16)
  box(0x7d969c,10.94,y-1.38,18.72,.116,1.95,1.52)
  box(0xcfd4d3,10.86,y-1.38,18.72,.095,.068,1.52)
 }
 for(const v of [-24.3,-22])box(0x966049,17.6,7.4,v,.61,2.01,.76)
 // Distinct paving repairs and subsided kerbs. Leave the driveway open.
 for(let i=0;i<77;i++){
  const v=i*.54-18.7,edge=3.54+Math.max(0,-v-9)*.26
  if(v>-.19&&v<3.96)continue
  for(let j=0;j<4;j++){
   if(rng()<.029)continue
   const c=[0xbab3a4,0x9d998e,0xb7afa2,0xa9a294,0xc0b6a2][Math.floor(rng()*5)]
   box(c,edge+.58*j+.33,.121+rng()*.012,v,.562,.026,.519,(rng()-.5)*.021)
  }
  box(i%5?0x958e82:0x716f68,edge,.076,v,.16,.154,.53)
 }
 for(let i=0;i<85;i++){
  const v=rng()*35-10
  if(v>0&&v<4)continue
  box(i%3?0x857a66:0x747644,-4-rng()*5,.019,v,.06+rng()*.17,.018,.05+rng()*.082,0,rng()*Math.PI)
 }
}
