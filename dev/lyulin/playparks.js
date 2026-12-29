import * as T from '../wreckshift/vendor/three.module.min.js'

// Standalone recreational scenery. Only playground locations are mapped.
// Furniture is illustrative and has no link to a project's funding or status.
const steel=0x9ca9b4,foot=0x385460,wood=0xb37643,slate=0x213a45,grip=0x262b31
const sun=0xffba39,red=0xd94e36,blue=0x287aaf

// Bake the details once per type, then reuse the model across the district.
function model(type,low){
 const boxShape=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,low?6:9)
 const canopy=new T.ConeGeometry(1,1,4).rotateY(Math.PI/4)
 const pos=[],rgb=[],normals=[],indexes=[]
 const v=new T.Vector3(),color=new T.Color(),up=new T.Vector3(0,1,0)
 const transform=new T.Matrix4(),normal=new T.Matrix3()
 function write(shape,c,p,size,rotation=new T.Quaternion()){
  transform.compose(p,rotation,size)
  normal.getNormalMatrix(transform)
  color.setHex(c)
  const offset=pos.length/3,attr=shape.attributes
  for(let i=0;i<attr.position.count;i++){
   v.fromBufferAttribute(attr.position,i).applyMatrix4(transform)
   pos.push(v.x,v.y,v.z)
   v.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal)
   normals.push(v.x,v.y,v.z)
   rgb.push(color.r,color.g,color.b)
  }
  for(const vertex of shape.index.array)indexes.push(offset+vertex)
 }
 function box(c,x,y,z,w,h,d){
  write(boxShape,c,new T.Vector3(x,y,z),new T.Vector3(w,h,d))
 }
 function pole(c,a,b,d){
  const first=new T.Vector3(...a),last=new T.Vector3(...b),dir=last.clone().sub(first)
  write(cylinder,c,first.lerp(last,.5),new T.Vector3(d,dir.length(),d),new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 }
 function mat(w,d,hue){
  box(foot,0,.033,0,w,.054,d)
  box(hue,0,.065,0,w-.08,.02,d-.08)
  if(!low){
   for(let j=-Math.floor(w/2);j<=w/2;j++)box(foot,j,.076,0,.011,.002,d-.15)
   for(let j=-Math.floor(d/2);j<=d/2;j++)box(foot,0,.076,j,w-.15,.002,.011)
  }
 }
 if(type===0){
  // Two-seat A-frame with powder-coated sleeves, footings and suspension eyes.
  mat(4.44,3.72,0xa65748)
  pole(sun,[-1.95,2.52,0],[1.95,2.52,0],.124)
  for(const sign of [-1,1]){
   const x=sign*1.73
   pole(sun,[x,1.34,-.53],[x,1.34,.53],.07)
   for(const side of [-1,1]){
    pole(blue,[x,.07,side*1.07],[x,2.52,0],.114)
    pole(foot,[x,.075,side*1.07],[x,.34,side*.954],.129)
   }
   pole(red,[x,2.52,0],[x-sign*.41,2.52,0],.16)
   const seat=sign*.79
   box(grip,seat,.52,0,.55,.067,.256)
   box(sun,seat,.49,0,.44,.026,.188)
   for(const a of [-.244,.244]){
    pole(steel,[seat+a,.52,0],[seat+a*1.4,2.54,0],.022)
    pole(foot,[seat+a*1.4-.036,2.52,0],[seat+a*1.4+.036,2.52,0],.175)
    pole(red,[seat+a,.52,0],[seat+a*1.016,.604,0],.053)
   }
  }
 }else if(type===1){
  mat(5.15,2.32,0x537b72)
  // Stair ladder, sheltered landing and a shallow run-out at the end.
  box(wood,-.78,1.37,0,1.1,.14,1.05)
  for(const side of [-1,1]){
   const z=side*.475
   for(const x of [-1.262,-.304]){
    pole(sun,[x,.062,z],[x,2.71,z],.104)
    pole(foot,[x,.071,z],[x,.24,z],.125)
   }
   box(blue,-.78,1.764,z,.89,.438,.08)
   if(!low){
    for(const x of [-1.12,-.44])for(const y of [1.64,1.9]){
     pole(steel,[x,y,z],[x,y,z+side*.052],.047)
    }
    box(foot,-.78,2.669,z,1.131,.096,.117)
    pole(sun,[-.78,1.78,z],[-.78,1.78,z+side*.055],.214)
   }
   pole(red,[-1.26,2.07,z],[-.3,2.07,z],.053)
   pole(foot,[-2.2,.06,z],[-1.28,1.41,z],.08)
   pole(blue,[-2.12,.82,z],[-1.255,2.05,z],.067)
   pole(blue,[-2.12,.24,z],[-2.12,.84,z],.067)
  }
  for(let i=0;i<6;i++)box(wood,-2.083+i*.155,.278+i*.202,0,.229,.077,.92)
  write(canopy,red,new T.Vector3(-.78,2.962,0),new T.Vector3(1.055,.61,1.055))
  const path=[[-.277,1.42],[.036,1.345],[1.605,.317],[1.82,.245],[2.25,.245]]
  for(let k=1;k<path.length;k++){
   const [x,y]=path[k-1],[u,v]=path[k]
   const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.atan2(v-y,u-x))
   const length=Math.hypot(u-x,v-y)+.045
   for(const side of [-1,0,1]){
    write(boxShape,side?red:steel,new T.Vector3((x+u)/2,(y+v)/2+(side?.065:0),side*.37),
     new T.Vector3(length,side?.235:.061,side?.079:.742),q)
   }
  }
  for(const z of [-.316,.316])pole(foot,[1.624,0,z],[1.624,.302,z],.082)
 }else{
  for(const x of [-.818,.818]){
   for(const z of [-.224,.224])box(foot,x,.25,z,.069,.5,.069)
   box(slate,x,.46,0,.09,.078,.629)
   pole(foot,[x,.475,-.23],[x,1.05,-.36],.068)
   pole(foot,[x,.726,-.279],[x,.726,.225],.054)
   pole(foot,[x,.473,.218],[x,.737,.218],.049)
  }
  for(let j=0;j<4;j++)box(wood,0,.52,j*.15-.224,2.12,.06,.133)
  for(let j=0;j<3;j++)box(j===1?0xc88953:wood,0,.703+j*.14,-.218-j*.034,2.12,.119,.052)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geometry.setIndex(indexes)
 return geometry
}

export function playparks(scene,city,low){
 const material=new T.MeshLambertMaterial({vertexColors:true})
 // Rotate the powder-coat palette as a unit. Keep steel and timber intact.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float paintScheme;\n'+shader.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    if(paintScheme<.5){
     if(color.r>.9)vColor.rgb=vec3(.69,.17,.025);
     else if(color.r>.61)vColor.rgb=vec3(.02,.267,.25);
     else if(color.b>.4 && color.r<.05)vColor.rgb=vec3(.07,.243,.103);
    }else if(paintScheme>1.5){
     if(color.r>.9)vColor.rgb=vec3(.07,.19,.28);
     else if(color.r>.61)vColor.rgb=vec3(.74,.22,.038);
     else if(color.b>.4 && color.r<.05)vColor.rgb=vec3(.018,.28,.194);
    }`)
 }
 const groups=[0,1,2].map(kind=>{
  const mesh=new T.InstancedMesh(model(kind,low),material,locations.length)
  const paint=new T.InstancedBufferAttribute(new Float32Array(locations.length),1)
  mesh.geometry.setAttribute('paintScheme',paint)
  mesh.name=['Swings','Slides','Park benches'][kind]
  mesh.receiveShadow=mesh.castShadow=true
  mesh.count=0
  scene.add(mesh)
  return {mesh,paint,items:[]}
 })
 for(const [id,yaw,...entries] of locations){
  for(const [kind,x,z] of entries){
   // A street prop may have been placed here after the map was generated.
   if(city.obstacle(x,z,.58)||city.nearShop(x,z,2))continue
   const facesAway=Math.cos(yaw)*(entries[0][2]-z)-Math.sin(yaw)*(entries[0][1]-x)<0
   const angle=yaw+((kind===2?facesAway:id%2)?Math.PI:0)
   const c=Math.cos(angle),s=Math.sin(angle)
   const rails=kind===0?[[-1.73,-1.07,-1.73,1.07,.08],[1.73,-1.07,1.73,1.07,.08],[-1,0,1,0,.12]]:
    kind===1?[[-2.05,0,2.09,0,.43]]:[[-.91,0,.91,0,.289]]
   for(const [a,b,u,v,r] of rails){
    city.addBarrier(x+c*a-s*b,z+s*a+c*b,x+c*u-s*v,z+s*u+c*v,r,'metal')
   }
   groups[kind].items.push({x,z,scheme:id%3,pose:new T.Matrix4().makeRotationY(-angle).setPosition(x,0,z)})
  }
 }
 let px=Infinity,pz=Infinity
 const radius=low?86:135
 return (x,z)=>{
  if((x-px)**2+(z-pz)**2<64)return
  px=x;pz=z
  for(const {mesh,paint,items} of groups){
   mesh.count=0
   for(const item of items){
    if((x-item.x)**2+(z-item.z)**2>radius**2)continue
    paint.setX(mesh.count,item.scheme)
    mesh.setMatrixAt(mesh.count++,item.pose)
   }
   mesh.visible=mesh.count>0
   if(mesh.visible){
    mesh.instanceMatrix.needsUpdate=paint.needsUpdate=true
    mesh.computeBoundingSphere()
   }
  }
 }
}

// Generated by tools/parks.py from the district snapshot. © OpenStreetMap
// contributors, ODbL 1.0. Way ID, alignment in radians, [equipment, x, z].
const locations=[
 [156074638,-2.67795,[2,-676.07,349.51]],
 [182523114,0.63503,[0,1858.53,-521.34],[1,1860.9,-524.56],[2,1861.75,-518.97]],
 [314226405,2.5644,[0,690.2,-117.94],[1,688.01,-121.29],[2,686.84,-115.75]],
 [341601509,2.2143,[1,-3.31,-1280.7]],
 [399739791,2.19347,[0,-456.5,-461.19],[1,-453.25,-458.85],[2,-458.83,-457.94]],
 [463653056,-0.83798,[0,1521.77,43.32]],
 [463682837,-0.95613,[0,1546.8,61.02]],
 [497990778,0.51683,[0,1492.48,-801.23],[2,1503.15,-799.77]],
 [501110039,0.71236,[0,1282.99,244.2],[2,1279.96,241.58]],
 [518921371,0.43241,[0,981.0,-936.0],[2,977.37,-937.68]],
 [593845043,-2.60117,[1,-99.54,268.13]],
 [595562015,-0.86854,[0,-848.81,575.91]],
 [595641979,-0.35877,[0,-774.99,113.41],[1,-776.4,109.67],[2,-771.6,111.07]],
 [595641988,2.24554,[0,-726.01,28.7]],
 [595652897,-0.98279,[0,-447.33,174.82],[2,-448.72,178.7]],
 [604398173,2.1588,[0,1119.74,524.18],[1,1123.07,526.4],[2,1117.52,527.51]],
 [660276266,2.18711,[0,-479.16,188.98],[2,-475.32,190.47]],
 [737206894,2.20835,[0,-321.05,484.35],[1,-324.26,481.97],[2,-323.43,487.57]],
 [754049839,0.6435,[0,1460.4,794.8]],
 [766162427,2.24554,[0,-218.92,-1095.09],[2,-221.42,-1091.96]],
 [766867464,-2.52134,[0,165.41,-921.64]],
 [766896228,-0.96007,[0,60.09,-897.87],[1,56.81,-900.17],[2,62.38,-901.15]],
 [767313168,-2.50757,[0,-525.82,-1127.78],[1,-528.19,-1124.56],[2,-522.6,-1125.41]],
 [767598253,-2.49809,[0,-443.22,-897.92]],
 [768669091,-2.49052,[0,-151.53,-708.01],[1,-147.37,-703.58],[2,-155.93,-708.85]],
 [768728269,0.6288,[0,-95.8,-671.04]],
 [769148602,-2.53931,[0,167.25,-679.59],[2,164.99,-676.29]],
 [769148604,-0.97362,[0,150.24,-714.88],[1,146.93,-717.12],[2,152.49,-718.18]],
 [770235185,2.11122,[0,-881.11,-742.86],[1,-877.17,-747.49],[2,-878.54,-735.49]],
 [771564405,-0.88848,[0,-866.04,-461.64],[1,-869.82,-456.98],[2,-864.29,-465.38]],
 [772658001,-2.49809,[0,-686.55,-134.99],[1,-682.35,-140.59],[2,-678.35,-137.59]],
 [774533886,0.65499,[0,-401.83,-399.17],[1,-399.39,-402.34],[2,-405.0,-401.61]],
 [776348534,-0.93805,[0,-330.78,-113.03]],
 [1004693568,-2.49809,[0,1621.85,-484.04]],
 [1004693569,0.66104,[0,1590.04,-516.11]],
 [1004693570,0.6288,[1,1590.06,-502.2]],
 [1004693571,-2.5128,[2,1597.59,-484.78]],
 [1004693572,-0.89606,[1,1637.2,-495.09]],
 [1004693573,2.19959,[1,1562.79,-523.4]],
 [1027190813,-0.99946,[0,-733.81,834.49],[2,-730.45,836.65]],
 [1058360699,-2.5128,[0,990.85,-351.19],[1,991.73,-345.61],[2,994.09,-348.84]],
 [1096370899,-0.90975,[0,1506.1,70.2],[2,1508.55,67.04]],
 [1144489518,2.19105,[0,657.59,-552.79],[1,660.85,-550.47],[2,659.92,-556.05]],
 [1182560605,-0.90675,[0,1015.39,224.74],[1,1012.24,222.27],[2,1017.86,221.59]],
 [1191390623,-1.15332,[0,1668.94,659.07],[1,1672.6,660.69],[2,1667.32,662.73]],
 [1191390624,1.9614,[0,1684.85,630.0],[1,1688.55,631.52],[2,1686.37,626.3]],
 [1224890570,-2.49809,[0,1394.0,458.0],[1,1391.6,461.2],[2,1397.2,460.4]],
 [1224890571,0.63832,[0,1454.05,368.85],[1,1456.43,365.64],[2,1457.26,371.23]],
 [1244099272,0.6435,[0,-746.29,449.85],[1,-743.89,446.65],[2,-743.09,452.25]],
 [1246902104,-2.53605,[0,-312.43,619.3],[2,-315.72,617.02]],
 [1284714784,-2.53931,[0,578.23,-484.6],[2,575.96,-481.3]],
 [1306586782,-2.47195,[0,1160.3,310.12],[2,1157.16,307.64]],
 [1322470596,0.6288,[0,1823.67,895.12],[1,1826.02,891.89],[2,1820.43,892.77]],
 [1322470597,-0.942,[0,1798.74,881.29],[1,1795.51,878.94],[2,1796.39,884.52]],
 [1337368625,-2.51757,[0,-942.07,942.15],[1,-939.73,938.9],[2,-945.32,939.81]],
 [1340468388,0.588,[0,-239.17,-1474.13],[1,-234.17,-1470.8],[2,-242.49,-1476.35]],
 [1348185209,3.1114,[0,1307.96,815.59],[2,1303.96,815.71]],
 [1436708983,-1.80634,[0,515.21,539.65],[1,518.4,535.8],[2,514.28,535.76]],
 [1436708985,1.10715,[2,527.07,538.18]],
 [1436708987,3.02448,[0,532.2,806.88]],
 [1442305170,-2.51298,[0,718.53,231.12]],
 [1442576857,2.19105,[0,658.12,-58.04],[2,656.61,-54.2]],
 [1442576858,-0.93427,[0,548.72,-116.2],[1,545.51,-118.58],[2,546.35,-112.98]],
 [1442987678,-1.74547,[0,520.21,794.34]],
 [1443455923,2.1451,[0,815.19,559.44]],
 [1455708137,-0.07878,[0,490.99,710.97],[1,496.97,710.5],[2,487.0,711.29]],
 [1462544031,2.1588,[0,981.8,809.57],[1,978.48,807.35],[2,979.59,812.9]],
 [1462551726,-0.92215,[0,610.07,411.02]],
 [1463654430,3.00606,[2,603.89,803.77]],
 [1468820131,-0.96299,[0,-609.97,412.24],[1,-606.68,414.52],[2,-607.68,408.95]],
 [1469691994,1.48766,[2,-394.45,781.5]],
 [1470178228,-0.93577,[0,-201.67,-1366.16],[2,-204.89,-1368.53]],
 [1475546257,3.02448,[0,561.47,887.34]],
 [1484076629,2.27942,[0,898.57,-100.52],[2,895.97,-97.48]],
 [1541402534,-0.95055,[0,-701.99,202.01],[2,-699.66,198.75]],
 [1561753961,-2.49809,[0,1100.25,508.25],[1,1097.85,511.45],[2,1103.45,510.65]]
]
