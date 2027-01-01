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
 }else if(type===4){
  // Street workout station. Two bar heights share a post, with dip bars
  // on the open side of the rubber pad.
  mat(3.43,2.4,0x557268)
  for(const [x,h] of [[-1.42,2.46],[0,2.46],[1.42,1.98]]){
   pole(foot,[x,.07,-.77],[x,h,-.77],.11)
   pole(steel,[x,h-.02,-.77],[x,h+.04,-.77],.124)
   for(const y of [.1,h-.22])pole(sun,[x,y,-.77],[x,y+.14,-.77],.139)
  }
  pole(sun,[-1.42,2.31,-.77],[0,2.31,-.77],.046)
  pole(sun,[0,1.83,-.77],[1.42,1.83,-.77],.046)
  for(const z of [.24,.88]){
   for(const x of [-.9,.9])pole(foot,[x,.06,z],[x,1.18,z],.085)
   pole(sun,[-1.114,1.18,z],[1.114,1.18,z],.067)
  }
 }else if(type===5){
  // Painted climbing frame with a ladder at each end and overhead rungs.
  mat(2.72,1.72,0x866047)
  for(const x of [-1.12,1.12]){
   for(const z of [-.55,.55]){
    pole(blue,[x,.07,z],[x,2.03,z],.09)
    pole(sun,[x,.07,z],[x,.32,z],.11)
    pole(red,[x,1.91,z],[x,2.08,z],.108)
   }
   for(let i=1;i<=7;i++)pole(i%2?red:sun,[x,.278*i,-.55],[x,.278*i,.55],.048)
  }
  for(const z of [-.55,.55])pole(blue,[-1.12,1.95,z],[1.12,1.95,z],.087)
  for(let i=-3;i<=3;i++)pole(sun,[.28*i,1.95,-.55],[.28*i,1.95,.55],.044)
 }else if(type===6){
  mat(3.3,1.18,0x598480)
  box(blue,0,.32,0,.235,.52,.436)
  box(wood,0,.623,0,3.01,.108,.233)
  pole(steel,[0,.6,-.25],[0,.6,.25],.14)
  for(const s of [-1,1]){
   box(red,s*1.292,.718,0,.44,.096,.32)
   pole(grip,[s*1.29,.155,0],[s*1.29,.28,0],.25)
   pole(blue,[s*.956,.64,0],[s*.956,1.036,0],.053)
   pole(sun,[s*.956,1.036,-.236],[s*.956,1.036,.236],.069)
  }
 }else if(type===3){
  // Small sandpit with a timber rim, two seat boards and a toy bucket.
  pole(wood,[0,.02,0],[0,.24,0],1.68)
  pole(0xe4c892,[0,.224,0],[0,.255,0],1.45)
  for(const s of [-1,1]){
   box(s>0?blue:sun,0,.269,.675*s,.87,.062,.197)
   box(steel,.356,.303,.675*s,.027,.008,.027)
   box(steel,-.356,.303,.675*s,.027,.008,.027)
  }
  pole(red,[-.27,.254,.13],[-.27,.48,.13],.2)
  pole(sun,[-.27,.469,.13],[-.27,.49,.13],.223)
  pole(0x743429,[-.27,.486,.13],[-.27,.494,.13],.169)
  if(!low){
   pole(wood,[.23,.254,-.16],[.23,.396,-.16],.199)
   pole(0xc29c5c,[.23,.392,-.16],[.23,.52,-.16],.122)
   pole(steel,[.23,.52,-.16],[.23,.839,-.16],.018)
   box(red,.31,.764,-.16,.16,.122,.009)
  }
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

export function playparks(scene,city,low,warm){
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
 const layouts=locations.concat(city.data.greenery?.equipment||[])
 const groups=['Swings','Slides','Park benches','Sandpits','Outdoor gyms','Climbing frames','Seesaws'].map((name,kind)=>{
  const capacity=layouts.filter(row=>row.slice(2).some(([k])=>k===kind)).length||1
  const mesh=new T.InstancedMesh(model(kind,low),material,capacity)
  const paint=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
  mesh.geometry.setAttribute('paintScheme',paint)
  mesh.name=name
  if(!kind)warm?.push(mesh)
  mesh.receiveShadow=mesh.castShadow=true
  mesh.count=0
  scene.add(mesh)
  return {mesh,paint,items:[]}
 })
 city.playgroundViews=[]
 for(const [index,[id,yaw,...entries]] of layouts.entries()){
  let view
  for(const [kind,x,z] of entries){
   // A street prop may have been placed here after the map was generated.
   if(city.obstacle(x,z,.58)||city.nearShop(x,z,2))continue
   const facesAway=Math.cos(yaw)*(entries[0][2]-z)-Math.sin(yaw)*(entries[0][1]-x)<0
   const angle=yaw+((kind===2?facesAway:id%2)?Math.PI:0)
   const c=Math.cos(angle),s=Math.sin(angle)
   const rails=kind===4?[[-1.42,-.77,1.42,-.77,.085],[-.96,.55,.96,.55,.37]]:
    kind===5?[[-1.12,-.55,-1.12,.55,.075],[1.12,-.55,1.12,.55,.075]]:
    kind===6?[[-1.47,0,1.47,0,.15]]:kind===3?[[0,0,0,0,.83]]:
    kind===0?[[-1.73,-1.07,-1.73,1.07,.08],[1.73,-1.07,1.73,1.07,.08],[-1,0,1,0,.12]]:
    kind===1?[[-2.05,0,2.09,0,.43]]:[[-.91,0,.91,0,.289]]
   let barrier
   for(const [a,b,u,v,r] of rails){
    barrier=city.addBarrier(x+c*a-s*b,z+s*a+c*b,x+c*u-s*v,z+s*u+c*v,r,'metal',kind===2?'bench':undefined)
   }
   groups[kind].items.push({x,z,barrier,scheme:id%3,pose:new T.Matrix4().makeRotationY(-angle).setPosition(x,0,z)})
   if(kind!==2&&!view)view={id,x,z}
  }
  // Public-map lookups only use the original playground way IDs. A node
  // with the same numeric ID must never hijack an existing deep link.
  if(view&&index<locations.length)city.playgroundViews.push(view)
 }
 let px=Infinity,pz=Infinity,revision=-1
 const radius=low?86:135
 return (x,z)=>{
  if(revision===city.damage?.revision&&(x-px)**2+(z-pz)**2<64)return
  revision=city.damage?.revision
  px=x;pz=z
  for(const {mesh,paint,items} of groups){
   mesh.count=0
   for(const item of items){
    if(item.barrier?.broken||(x-item.x)**2+(z-item.z)**2>radius**2)continue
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
 [156074638,1.8946,[3,-675.81,349.33]],
 [182523114,-2.50812,[0,1859.49,-521.64],[2,1856.27,-524.01]],
 [198449443,2.22452,[0,635.9,-250.16],[1,639.07,-247.73],[2,633.47,-246.98]],
 [314226405,-0.57719,[0,688.97,-118.84],[1,686.79,-122.19],[2,692.32,-121.02]],
 [399739791,-0.94135,[0,-456.65,-461.17],[1,-459.88,-463.53],[2,-454.29,-464.4]],
 [463653056,2.30026,[0,1522.8,43.47]],
 [463682837,-0.94362,[0,1546.74,61.1]],
 [497990778,-2.77848,[0,1492.95,-800.74],[1,1496.3,-789.84],[2,1503.37,-799.99]],
 [501110039,0.70259,[0,1283.0,244.17],[2,1279.94,241.59]],
 [518921371,-2.70574,[0,980.94,-935.97],[2,982.63,-939.59]],
 [593845043,0.54943,[1,-100.0,267.89]],
 [595562015,0.66621,[0,-849.17,575.96]],
 [595641979,-0.36032,[0,-775.76,111.5],[1,-777.17,107.76],[2,-772.02,110.09]],
 [595641988,-2.48098,[0,-726.5,28.58]],
 [595652897,2.17401,[0,-447.56,175.72]],
 [604398173,2.1491,[0,1119.76,524.21],[1,1123.11,526.4],[2,1117.57,527.56]],
 [660276266,2.19942,[0,-480.58,189.45],[2,-483.74,192.1]],
 [737206894,2.20922,[0,-316.68,480.31],[1,-319.89,477.93],[2,-319.06,483.52]],
 [766162427,-0.93928,[0,-219.03,-1094.48],[2,-216.67,-1097.71]],
 [766867464,-2.51294,[0,164.83,-920.89]],
 [766896228,-0.94872,[0,59.99,-897.9],[1,63.24,-895.57],[2,62.32,-901.15]],
 [767313168,0.62781,[0,-526.28,-1127.01],[1,-523.94,-1130.24],[2,-529.52,-1129.36]],
 [767598253,-0.93355,[0,-443.08,-898.05]],
 [768669091,0.64187,[0,-157.25,-712.93],[1,-154.86,-716.14],[2,-158.85,-709.13]],
 [768728269,-2.5171,[0,-95.73,-670.36]],
 [769148602,0.61052,[0,166.74,-679.07],[2,169.03,-682.34]],
 [769148604,2.18105,[0,150.1,-715.35],[1,153.38,-713.06],[2,147.81,-712.08]],
 [770235185,-1.03286,[0,-879.91,-744.08],[1,-882.99,-738.93],[2,-884.54,-742.19]],
 [771564405,-0.88111,[0,-865.35,-462.38],[1,-869.16,-457.75],[2,-862.8,-465.47]],
 [772658001,0.63956,[0,-686.82,-134.6],[1,-682.64,-140.22],[2,-689.43,-137.79]],
 [774533886,0.65635,[0,-397.12,-395.54],[1,-394.68,-398.71],[2,-393.95,-393.1]],
 [776348534,2.19479,[0,-330.89,-113.49]],
 [1004693568,0.64551,[0,1621.84,-483.73]],
 [1004693569,-2.49565,[0,1590.36,-515.91]],
 [1004693570,-2.50032,[1,1590.65,-501.78]],
 [1004693571,0.64184,[1,1596.76,-484.17]],
 [1004693572,-0.92949,[1,1637.27,-495.07]],
 [1004693573,-0.92949,[1,1562.88,-523.35]],
 [1027190813,-0.97223,[0,-733.85,834.47],[1,-731.11,837.55],[2,-731.59,831.17]],
 [1058360699,0.63689,[0,991.15,-350.76],[2,987.94,-353.14]],
 [1096370899,2.23128,[0,1506.46,69.83],[2,1504.01,72.99]],
 [1144489518,2.22086,[0,658.39,-552.21],[1,655.21,-554.63],[2,660.81,-555.39]],
 [1182560605,-0.90601,[0,1013.77,223.59],[2,1016.91,226.06]],
 [1191390623,2.00198,[0,1670.46,661.07],[1,1666.83,659.4],[2,1668.79,664.71]],
 [1191390624,-1.15752,[0,1685.44,630.11],[1,1681.78,628.5],[2,1687.05,626.44]],
 [1224890570,-2.50072,[0,1393.8,458.12],[1,1396.19,454.92],[2,1397.0,460.52]],
 [1224890571,-2.49552,[0,1454.57,369.42],[1,1456.98,366.22],[2,1451.38,367.01]],
 [1244099272,-2.48791,[0,-745.42,449.54],[1,-747.85,452.72],[2,-748.59,447.11]],
 [1246902104,0.61876,[0,-312.83,618.8],[2,-309.57,621.12]],
 [1284714783,0.57398,[3,543.62,-453.06]],
 [1284714784,0.60496,[0,577.81,-484.05],[2,580.09,-487.34]],
 [1306586782,0.6744,[0,1160.1,309.89],[2,1163.23,312.39]],
 [1322470596,0.62884,[0,1824.22,894.29],[1,1821.87,897.53],[2,1820.99,891.94]],
 [1322470597,2.2068,[0,1797.31,881.17],[1,1800.52,883.55],[2,1799.68,877.96]],
 [1337368625,0.64016,[0,-942.44,942.06],[1,-940.05,938.86],[2,-939.23,944.45]],
 [1340468388,-2.56376,[0,-238.63,-1474.75],[1,-243.65,-1478.03],[2,-235.27,-1472.57]],
 [1348185209,3.11218,[0,1307.77,815.5],[2,1311.74,814.38]],
 [1436708983,1.34725,[0,516.55,538.88],[2,517.43,542.78]],
 [1436708985,1.27934,[3,527.03,538.17]],
 [1436708987,-0.13906,[3,532.08,806.43]],
 [1442305170,0.61634,[0,718.87,231.38]],
 [1442576857,-0.95293,[0,656.54,-58.4],[2,658.85,-61.66]],
 [1442576858,-0.91906,[0,548.73,-116.19],[2,546.31,-113.01]],
 [1442987678,-1.7281,[0,521.21,794.39]],
 [1443455923,-1.0154,[0,815.52,558.93]],
 [1455708137,3.06281,[0,491.1,711.17],[1,485.12,711.64],[2,495.09,710.86]],
 [1462544031,2.15211,[0,981.09,809.06],[1,984.43,811.26],[2,978.89,812.4]],
 [1462551726,2.21944,[1,610.81,411.46],[2,609.02,408.85]],
 [1463654430,3.06415,[3,604.07,803.35]],
 [1468820131,2.19446,[0,-609.57,411.87],[1,-612.82,409.53],[2,-611.91,415.11]],
 [1469691994,1.50055,[3,-394.49,781.04]],
 [1470178228,-0.92083,[0,-201.64,-1366.15],[2,-204.07,-1362.97]],
 [1475546257,3.02448,[0,561.48,887.34]],
 [1484076629,2.28131,[0,899.16,-101.22],[2,896.55,-98.19]],
 [1541402534,2.18482,[0,-702.12,202.21],[1,-698.66,197.31],[2,-704.42,205.48]],
 [1561753961,-2.51115,[0,1100.3,508.18],[1,1097.94,511.41],[2,1103.53,510.53]]
]
