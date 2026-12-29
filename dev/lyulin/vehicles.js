import * as T from '../wreckshift/vendor/three.module.min.js'

// Metres, ground pivot, nose towards local +Z. One shared atlas for the fleet.
const paint = -1, ivory = 0xfff0cc, trim = 0x243344, tyre = 0x171f2a, chrome = 0xb9c6c7
const orange = 0xee5824, white = 0xffffff, sides = [-1,1]
const art = {
 plain:[4,4,8,8], glass:[24,8,400,200], driver:[432,8,400,200], side:[840,8,240,200],
 riders:[1088,8,384,200], mark:[16,236,1088,320], parcel:[1112,236,320,320],
 board:[8,566,560,112], eight:[576,566,112,112], grille:[704,566,600,108],
 plate:[8,694,288,64], stop:[1312,566,256,108], light:[1576,566,256,108]
}
function atlas() {
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1024
 const c=canvas.getContext('2d')
 function panel([x,y,w,h],draw) {
  c.save(); c.translate(x,y)
  c.beginPath(); c.rect(0,0,w,h); c.clip()
  draw(w,h); c.restore()
 }
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function poly(color,...points){
  c.beginPath()
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.closePath();c.fillStyle=color;c.fill()
 }
 function label(msg,x,y,color,font='bold 80px Arial'){
  c.textAlign='center';c.font=font;c.fillStyle=color;c.fillText(msg,x,y)
 }
 function parcel(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  poly('#172e43',0,-126,125,-62,125,62,0,126,-125,62,-125,-62)
  poly('#ffb32a',0,-102,91,-57,0,-12,-91,-57)
  poly('#ea6d29',-104,-40,-10,6,-10,100,-104,53)
  poly('#ffe088',104,-40,10,6,10,100,104,53)
  poly('#fff4d8',-61,-70,-35,-83,67,-32,67,13,39,26,39,-20)
  c.restore()
 }
 rect(0,0,20,20,'#fff')
 for (const id of ['glass','driver','side','riders'])panel(art[id],(w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#2d4d62');grad.addColorStop(.52,'#678995');grad.addColorStop(.54,'#436275');grad.addColorStop(1,'#193247')
  rect(0,0,w,h,grad)
  for(const x of [w*.23,w*.77]){
   rect(x-28,90,56,48,'#2e4050')
   rect(x-45,132,90,70,'#243444')
  }
  if(id!=='glass')for(const x of id==='riders'?[65,207,310]:[w*(id==='driver'?.74:.48)]){
   const skin=x===65?'#b17859':'#e6a777'
   const coat=x===207?'#dd7549':x===65?'#426875':'#1f565e'
   rect(x-15,110,30,30,skin)
   poly(coat,x-54,200,x-44,143,x-18,127,x+18,127,x+40,143,x+55,200)
   poly(skin,x-29,66,x+28,66,x+28,108,x+15,123,x-15,123,x-29,108)
   poly('#272736',x-34,87,x-35,65,x-20,49,x+19,50,x+34,66,x+31,91,x+18,73,x-22,72)
   rect(x-30,85,60,8,'#152c40')
   for(const dx of [-26,4])rect(x+dx,86,22,12,'#152c40')
   if(id==='side'){
    rect(x+10,80,22,25,'#272736')
    rect(x+2,83,14,16,skin)
    rect(x-33,96,10,9,skin)
   }
   if(id==='driver'){
    c.beginPath();c.arc(x,188,30,0,Math.PI*2);c.strokeStyle='#20262e';c.lineWidth=8;c.stroke()
    for(const dx of [-36,22])rect(x+dx,163,14,21,skin)
   }
  }
  rect(0,176,w,25,'#253c51')
  poly('#89cee92e',0,0,w,0,w,155,0,64)
  for(const x of [w*.14,w*.25,w*.89])poly('#d7fafb30',x,0,x+18,0,x-72,h,x-90,h)
  rect(0,0,w,14,'#1d334976');rect(0,h-6,w,6,'#b6d9d65c')
 })
 panel(art.mark,(w,h)=>{
  rect(0,0,w,h,'#fff0cc')
  parcel(180,160,1.09)
  for(let i=0;i<3;i++)rect(16+i*10,120+34*i,72,16,'#172e43')
  label('LYULIN',712,168,'#172e43','italic 1000 184px Arial')
  label('E X P R E S S',697,267,'#bb3e1a','italic 1000 86px Arial')
 })
 panel(art.parcel,(w,h)=>{rect(0,0,w,h,'#fff0cc');parcel(160,160,1)})
 for(const name of ['board','eight'])panel(art[name],(w,h)=>{
  rect(0,0,w,h,'#171c26')
  label('8',56,91,'#ffd265','bold 96px monospace')
  if(name==='board')label('ЛЮЛИН 5',331,84,'#ffb62f','bold 76px Arial')
  for(let x=0;x<w;x+=5)rect(x,0,1,h,'#171c2666')
  for(let y=0;y<h;y+=5)rect(0,y,w,1,'#171c2688')
 })
 panel(art.grille,(w,h)=>{
  rect(0,0,w,h,'#13202d')
  for(let y=8;y<h;y+=16)rect(0,y,w,5,'#465160')
 })
 for(let n=0;n<24;n++)panel(plate(n),(w,h)=>{
  rect(0,0,w,h,'#f8f2d8');rect(0,0,27,h,'#2464c0')
  label('BG',14,54,'#fff','bold 16px Arial')
  label('LX '+String(1000+(n*741+2571)%9000)+' XP',158,49,'#192a38','bold 44px Arial')
 })
 for (const id of ['stop','light'])panel(art[id],(w,h)=>{
  const tail=id==='stop'
  rect(0,0,w,h,tail?'#e82d27':'#ffdc8a')
  rect(6,7,w-12,h*.43,tail?'#ff6657':'#fffde0')
  for(let x=0;x<w;x+=11)rect(x,0,3,h,'#472d321f')
 })
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}
function plate(n){
 const [x,y,w,h]=art.plate
 return [x+n%6*304,y+Math.floor(n/6)*78,w,h]
}

// Batch hard-surface facets, including all trim and painted reflections.
function builder(){
 const pos=[],uv=[],rgb=[],ix=[],painted=[],plates=[],driver=[],tone=new T.Color()
 function quad(a,b,c,d,color,texture='plain'){
  const i=pos.length/3, [x,y,w,h]=art[texture]
  if(color===paint)painted.push(i)
  if(texture==='plate')plates.push(i)
  if(texture==='driver'||texture==='side')driver.push(i)
  tone.setHex(color===paint?white:color)
  for(const p of [a,b,c,d]){pos.push(...p);rgb.push(tone.r,tone.g,tone.b)}
  const l=(x+2)/2048,r=(x+w-2)/2048,lo=1-(y+h-2)/1024,hi=1-(y+2)/1024
  uv.push(l,lo,r,lo,r,hi,l,hi)
  ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 function box(x,y,z,w,h,d,color){
  w/=2;h/=2;d/=2
  const p=(a,b,c)=>[x+w*a,y+h*b,z+d*c]
  for(const s of sides){
   quad(p(-s,-1,s),p(s,-1,s),p(s,1,s),p(-s,1,s),color)
   quad(p(s,-1,s),p(s,-1,-s),p(s,1,-s),p(s,1,s),color)
   quad(p(-1,s,s),p(1,s,s),p(1,s,-s),p(-1,s,-s),color)
  }
 }
 function beam(a,b,w,color){
  const u=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
  const v=new T.Vector3().crossVectors(u,Math.abs(u.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize().multiplyScalar(w/2)
  const l=new T.Vector3().crossVectors(u,v)
  const p=(o,j,k)=>new T.Vector3().fromArray(o).addScaledVector(v,j).addScaledVector(l,k).toArray()
  for(const s of sides){
   quad(p(b,-s,s),p(b,s,s),p(a,s,s),p(a,-s,s),color)
   quad(p(b,s,s),p(b,s,-s),p(a,s,-s),p(a,s,s),color)
  }
 }
 function shell(rows,color){
  const rings=rows.map(([y,x,b,f,r])=>[[-x+r,y,f],[x-r,y,f],[x,y,f-r],[x,y,b+r],[x-r,y,b],[-x+r,y,b],[-x,y,b+r],[-x,y,f-r]])
  for(let j=1;j<rings.length;j++){
   const a=rings[j-1],b=rings[j]
   for(let i=0;i<8;i++){const k=(i+1)%8;quad(a[i],a[k],b[k],b[i],color)}
  }
  const cap=rings.at(-1)
  for(let i=1;i<7;i+=2)quad(cap[0],cap[i],cap[i+1],cap[i+2],color)
 }
 function end(s,x,y,z,w,h,color,tex,dz=0,dw=0){
  const p=(j,k)=>[x+s*j*(w+k*dw)/2,y+k*h,z+k*dz]
  quad(p(-1,0),p(1,0),p(1,1),p(-1,1),color,tex)
 }
 function side(s,x,y,b,f,h,color,tex,dx=0,db=0,df=0){
  const p=(j,k)=>[s*(x+dx*k),y+k*h,j*s>0?f+k*df:b+k*db]
  quad(p(1,0),p(-1,0),p(-1,1),p(1,1),color,tex)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  return {g,painted,plates,driver}
 }
 return {box,shell,side,end,beam,quad,finish}
}

function wheels(model,x,y,z,r,cheap,rail=false){
 const n=cheap?10:16,step=2*Math.PI/n
 for(const s of sides){
  const pt=(off,rad,i)=>[s*(x+off*r),y+r*rad*Math.cos(step*i),z+r*rad*Math.sin(step*i)]
  for(let i=0;i<n;i++){
   const j=i+s
   function ring(offset,r1,end,r2,color){
    model.quad(pt(offset,r1,i),pt(offset,r1,j),pt(end,r2,j),pt(end,r2,i),color)
   }
   ring(-.64,1,-.12,1,tyre)
   ring(-.12,1,0,.91,rail?chrome:0x2a2a33)
   ring(0,.91,0,.64,tyre)
   ring(0,.64,.024,.51,chrome)
   ring(.024,.51,.024,0,cheap?0x8594a1:i%2?trim:chrome)
   if(!cheap)ring(.045,.22,.045,0,0x899aa3)
  }
 }
}
function wheelArch(model,x,y,z,r,half,cheap){
 // The inset chassis leaves space for each tyre. Bridge the cutouts with a lip.
 for(const s of sides){
  let back=-half
  for(const center of [-z,z]){
   const edge=center-r
   model.side(s,x,y,back,edge,r+.02,paint)
   for(let i=0;i<10;i++){
    const a=i*Math.PI/10,b=(i+1)*Math.PI/10
    const pt=(angle,rad)=>[s*x,y+rad*Math.sin(angle),center-rad*Math.cos(angle)]
    const p=pt(a,r),q=pt(b,r)
    const v=[p,q,[s*x,y+r+.02,q[2]],[s*x,y+r+.02,p[2]]]
    const strip=[pt(a,r-.032),pt(b,r-.032),q,p]
    if(s>0){v.reverse();strip.reverse()}
    model.quad(...v,paint)
    if(!cheap)model.quad(...strip,trim)
   }
   back=center+r
  }
  model.side(s,x,y,back,half,r+.02,paint)
  model.box(s*(x-.06),y,0,.115,.07,2*(z-r),trim)
 }
 model.box(0,y+.105,0,(x-.24)*2,.36,half*2,tyre)
 for(const s of sides)model.box(0,y+r/2+.011,s*(half-.135),x*2-.005,r+.021,.28,paint)
}

function compact(m,brakes,cheap){
 const {side,end,box,shell}=m
 wheelArch(m,.91,.33,1.31,.405,1.98,cheap)
 shell([[.75,.91,-2,2,.095],[.85,.916,-2.015,2.035,.112],[.93,.89,-1.98,2,.105],[.96,.86,-1.94,.97,.09]],paint)
 shell([[.954,.855,-1.89,.94,.085],[1.49,.726,-1.52,.244,.092]],trim)
 shell([[1.46,.75,-1.59,.29,.095],[1.52,.73,-1.56,.26,.1],[1.56,.645,-1.4,.15,.13]],paint)
 end(1,0,.982,.917,1.46,.455,white,'driver',-.587,-.195)
 end(-1,0,1.001,-1.871,1.47,.422,white,'glass',.289,-.209)
 for(const s of sides){
  side(s,.858,.986,-.334,.79,.448,white,s>0?'side':'glass',-.106,-.024,-.578)
  side(s,.858,.986,-1.67,-.41,.448,white,'glass',-.106,.297,-.016)
  if(!cheap){
   side(s,.86,.968,-1.78,-1.693,.489,paint,'plain',-.116,.33,.32)
   side(s,.86,.968,.812,.867,.489,paint,'plain',-.116,-.625,-.62)
   box(s*.917,.785,-.086,.03,.044,3.54,trim)
   box(s*.915,.705,-.382,.02,.52,.014,trim)
   box(s*.918,.89,-.207,.034,.048,.178,chrome)
   box(s*.945,1.003,.594,.22,.104,.14,trim)
   box(s*.972,1.043,.613,.182,.056,.134,paint)
   box(s*.97,1.018,.519,.139,.073,.01,chrome)
   box(s*.82,.28,0,.11,.08,1.69,trim)
  }
  box(0,.411,2.028*s,1.765,.202,.167,trim)
  box(0,.519,2.036*s,1.731,.036,.151,chrome)
  end(s,0,.569,s*2.013,1.637,.286,tyre)
  end(s,0,.358,s*2.116,.485,.109,white,'plate')
  end(1,s*.57,.615,2.021,.336,.182,white,'light')
  end(1,s*.78,.615,2.023,.066,.182,0xff8822)
  brakes.end(-1,s*.593,.605,-2.026,.405,.198,white,'stop')
  end(-1,s*.762,.73,-2.028,.084,.072,0xffb227)
  if(!cheap){
   end(-1,s*.46,.622,-2.028,.101,.063,ivory)
   box(s*.669,.246,-2.013,.11,.092,.13,tyre)
  }
 }
 end(1,0,.596,2.025,.695,.211,white,'grille')
 end(1,0,.65,2.034,.095,.086,chrome)
 end(-1,0,.666,-2.023,.124,.076,chrome)
 end(-1,0,.92,-1.996,.289,.035,trim)
 if(!cheap){
  // Quarter lights and bright slats inside the reversing lamps.
  for(const s of sides){
   end(-1,s*.59,.685,-2.029,.251,.014,0x972737)
   end(-1,s*.59,.649,-2.029,.251,.014,0x972737)
   side(s,.914,.647,-1.968,-1.831,.081,0xd64432)
  }
 }
 box(0,1.481,-1.565,1.519,.049,.223,trim)
 box(0,1.517,-1.565,1.511,.043,.213,paint)
 brakes.end(-1,0,1.458,-1.654,.397,.036,white,'stop')
 if(!cheap){
  box(0,1.563,-.492,.978,.015,.777,trim)
  box(0,1.572,-.492,.938,.011,.738,0x526d7c)
  m.beam([.42,1.02,-1.874],[-.057,1.08,-1.851],.022,trim)
 }
}
function van(m,brakes,cheap){
 const {side,end,box,shell}=m
 wheelArch(m,.976,.365,1.461,.442,2.211,cheap)
 shell([[.826,.976,-2.318,2.313,.103],[1.195,.984,-2.32,2.312,.12],[1.276,.972,-2.31,2.295,.114]],paint)
 shell([[1.265,.977,-2.314,2.305,.118],[2.109,.937,-2.266,2.024,.131]],ivory)
 shell([[2.102,.967,-2.296,2.065,.123],[2.19,.952,-2.271,2.026,.149],[2.272,.836,-2.154,1.942,.168]],ivory)
 end(1,0,1.313,2.308,1.718,.739,trim,'plain',-.246,-.131)
 end(1,0,1.352,2.3,1.635,.663,white,'driver',-.221,-.13)
 end(-1,0,1.328,-2.329,1.625,.659,trim,'plain',.038,-.049)
 for(const s of sides){
  side(s,.991,1.317,.72,2.159,.733,trim,'plain',-.034,0,-.254)
  side(s,.993,1.355,.763,2.122,.657,white,s>0?'side':'glass',-.029,0,-.226)
  side(s,.991,1.307,-2.113,.576,.766,white,'mark',-.035)
  side(s,.989,1.207,-2.19,2.175,.032,0xe25d23)
  side(s,.989,.96,-2.19,2.175,.052,ivory)
  side(s,.994,.817,-.091,.23,.321,white,'parcel')
  end(-1,s*.398,1.368,-2.336,.733,.569,white,'glass',.033,-.009)
  end(-1,s*.831,.712,-2.352,.126,.055,ivory)
  box(0,.461,s*2.32,1.918,.167,.138,trim)
  box(0,.547,s*2.331,1.909,.059,.139,chrome)
  end(1,s*.675,.736,2.327,.319,.276,trim)
  end(1,s*.675,.768,2.334,.265,.211,white,'light')
  end(1,s*.683,1.054,2.327,.23,.069,0xff841f)
  brakes.end(-1,s*.831,.67,-2.344,.129,.428,white,'stop')
  end(-1,s*.831,.96,-2.351,.127,.097,0xff9f28)
  if(!cheap){
   box(s*.984,.869,.648,.021,.807,.016,trim)
   box(s*.996,1.09,.868,.04,.055,.186,trim)
   box(s*.997,1.09,.468,.04,.055,.186,trim)
   box(s*1.011,1.401,1.951,.24,.046,.048,trim)
   box(s*1.132,1.524,1.944,.154,.289,.115,trim)
   box(s*1.132,1.524,1.882,.122,.251,.014,chrome)
   box(s*.739,2.324,-.302,.069,.083,3.817,trim)
   for(const z of [-1.983,-.523,1.463])box(s*.739,2.269,z,.078,.115,.1,trim)
   box(0,2.359,s*.89-.517,1.66,.063,.071,chrome)
   m.beam([s*.695,1.392,2.311],[s*.049,1.429,2.3],.024,trim)
  }
 }
 end(1,0,.766,2.33,.795,.239,white,'grille')
 end(1,0,1.052,2.33,.184,.174,white,'parcel')
 end(-1,0,.739,-2.341,.993,.301,white,'mark')
 end(-1,0,1.089,-2.346,1.424,.167,trim)
 end(-1,0,1.115,-2.35,.49,.108,white,'plate')
 end(1,0,.426,2.396,.49,.108,white,'plate')
 box(0,1.666,-2.336,.04,.839,.033,ivory)
 brakes.end(-1,0,2.047,-2.306,.478,.044,white,'stop')
 if(!cheap){
  for(const z of [-1.67,-1.25,-.83,-.41,.01,.43])box(0,2.391,z,1.44,.037,.19,0xa76c42)
  for(const [x,z,width,h,d,col] of [[-.315,-1.301,.662,.464,.673,0xb36a39],[.331,-1.301,.568,.598,.712,0xdf9451],[0,-.354,1.244,.39,1.056,0x298781]]){
   box(x,2.41+h/2,z,width,h,d,col)
   box(x,2.41+h/2,z,.05,h+.008,d+.009,ivory)
   box(x,2.41+h/2,z,width+.009,h+.01,.046,ivory)
   end(-1,x+.118,2.524,z-d/2-.012,.16,.098,ivory)
  }
  for(const x of [-.512,.512])box(x,2.594,-.35,.036,.431,1.079,trim)
 }
}

function tram(m,brakes,cheap){
 const {side,end,box,shell,beam}=m
 box(0,.622,0,1.614,.602,11.19,tyre)
 shell([[.566,1.027,-5.88,5.88,.234],[.897,1.14,-6,6,.25],[1.542,1.166,-6,6,.246]],orange)
 shell([[1.542,1.166,-6,6,.246],[2.833,1.125,-5.791,5.791,.235],[3.047,1.023,-5.696,5.696,.24]],ivory)
 shell([[3.048,1.055,-5.725,5.725,.203],[3.173,.935,-5.61,5.61,.216]],chrome)
 box(0,3.257,.36,1.37,.166,3.927,0x69767b)
 box(0,3.248,-3.527,1.41,.2,2.24,0x9ca5a3)
 const windows=[-4.392,-3.036,-1.684,-.332,1.02,2.372,3.724,5.076]
 for(const s of sides){
  for(const [i,z] of windows.entries()){
   if(s===-1&&[0,3,6].includes(i)){
    box(-1.155,1.544,z,.044,2.232,1.249,trim)
    for (const d of sides){
     const u=z+d*.299
     side(s,1.189,.476,u-.277,u+.277,2.158,orange)
     side(s,1.194,1.015,u-.2,u+.2,1.497,white,'glass')
     side(s,1.197,.698,u-.17,u+.17,.041,ivory)
    }
    box(-1.172,.442,z,.123,.056,1.239,chrome)
   }else{
    side(s,1.177,1.577,z-.65,z+.65,1.048,trim,'plain',-.033)
    side(s,1.184,1.621,z-.608,z+.608,.956,white,i===7?(s>0?'side':'glass'):i%3===0?'glass':'riders',-.03)
    side(s,1.186,2.338,z-.613,z+.613,.039,0x203446,'plain',-.027)
    if(i===7)side(s,1.185,2.043,z-.564,z-.125,.419,white,'eight')
    if(!cheap){
     side(s,1.166,1.384,z-.665,z+.665,.066,ivory,'plain',.003)
     side(s,1.158,1.022,z-.665,z+.665,.023,0xb33e25,'plain',.003)
    }
   }
  }
  end(s,0,1.539,6.021*s,1.793,1.122,trim,'plain',-.183*s,-.072)
  end(s,0,1.588,6.021*s,1.696,1.013,white,s>0?'driver':'glass',-.159*s,-.079)
  end(s,0,2.673,5.84*s,1.478,.344,white,'board',-.086*s)
  box(0,.834,6.032*s,1.793,.152,.206,trim)
  box(0,.669,6.133*s,.409,.194,.265,tyre)
  end(s,0,1.052,6.028*s,.472,.231,white,'eight')
  for(const j of sides){
   end(s,j*.649,1.018,s*6.034,.34,.262,trim)
   const part=s>0?m:brakes
   part.end(s,j*.649,1.041,s*6.046,.28,.192,white,s>0?'light':'stop')
   if(!cheap){
    box(s*1.17,.633,j*3.667,.021,.214,2.253,trim)
    box(j*.914,2.484,s*5.758,.902,.046,.071,trim)
    box(j*1.278,2.298,s*5.751,.112,.391,.174,trim)
    box(j*1.278,2.298,s*5.656,.082,.351,.026,chrome)
   }
  }
  const x=s*.375
  beam([x,3.286,-2.14],[x,4.225,-3.921],.078,trim)
  beam([x,4.225,-3.921],[x,5.27,-1.93],.059,trim)
  beam([x,3.286,-1.76],[x,4.225,-3.451],.044,trim)
  beam([x,4.225,-3.451],[x,5.27,-1.752],.043,trim)
 }
 box(0,4.204,-3.914,.948,.095,.105,trim)
 box(0,5.264,-1.88,1.578,.072,.317,trim)
}
const templates=new Map(),finishes=new Map()
let body,brake
function template(type,cheap){
 const key=type+cheap
 if(!templates.has(key)){
  const m=builder(),lights=cheap?m:builder()
  const [radius,width,axles]=type==='tram'?[.358,.654,[-4.37,-2.99,2.99,4.37]]:
   type==='van'?[.365,.958,[-1.461,1.461]]:[.33,.896,[-1.31,1.31]]
  ;({tram,van,car:compact})[type](m,lights,cheap)
  let wheel
  if(cheap)for(const z of axles)wheels(m,width,radius,z,radius,true,type==='tram')
  else {
   const axle=builder()
   wheels(axle,width,0,0,radius,false,type==='tram')
   wheel=axle.finish().g
  }
  templates.set(key,{...m.finish(),lights:cheap?null:lights.finish().g,radius,axles,wheel})
 }
 return templates.get(key)
}
function finish(base,color,n,occupied){
 const {painted,plates,driver,g}=base
 if(!painted.length&&!plates.length&&occupied)return g
 const out=new T.BufferGeometry()
 out.setIndex(g.index)
 for(const [key,attr] of Object.entries(g.attributes))out.setAttribute(key,attr)
 if(painted.length){
  const rgb=g.attributes.color.clone(),tint=new T.Color(color)
  for(const start of painted)for(let i=start;i<start+4;i++)rgb.setXYZ(i,tint.r,tint.g,tint.b)
  out.setAttribute('color',rgb)
 }
 if(plates.length||!occupied){
  const uv=g.attributes.uv.clone(),[x,y]=plate(n)
  for(const start of plates)for(let i=start;i<start+4;i++){
   uv.setXY(i,uv.getX(i)+(x-art.plate[0])/2048,uv.getY(i)-(y-art.plate[1])/1024)
  }
  if(!occupied){
   const [u,v,w,h]=art.glass
   for(const i of driver){
    for(let k=0;k<4;k++)uv.setXY(i+k,(u+([1,2].includes(k)?w-2:2))/2048,1-(v+(k>=2?2:h-2))/1024)
   }
  }
  out.setAttribute('uv',uv)
 }
 out.boundingSphere=g.boundingSphere
 return out
}
export function createVehicle(type,color,number=1,cheap=false){
 if(!body){
  const map=atlas()
  body=new T.MeshPhongMaterial({map,vertexColors:true,shininess:28,specular:0x212324})
  brake=new T.MeshBasicMaterial({map,color:0xffe6ce,toneMapped:false})
 }
 const root=new T.Group(),base=template(type,cheap)
 function add(g){
  const mesh=new T.Mesh(g,body)
  mesh.castShadow=!cheap;mesh.receiveShadow=true
  root.add(mesh)
  return mesh
 }
 const n=Math.abs(number|0)%24
 const tint=color??(type==='van'?0xffad29:0xcb483a)
 function chassis(occupied){
  const key=[type,cheap,type==='tram'?0:tint,type==='tram'?0:n,occupied].join(':')
  if(!finishes.has(key))finishes.set(key,finish(base,tint,n,occupied))
  return finishes.get(key)
 }
 const frame=add(chassis(true))
 root.userData.setOccupied=occupied=>{frame.geometry=chassis(Boolean(occupied))}
 root.name='Lyulin '+type
 if(cheap){root.userData.tick=()=>{};return root}
 const axles=base.axles.map(z=>{
  const axle=add(base.wheel)
  axle.position.set(0,base.radius,z)
  return axle
 })
 const tail=add(base.lights)
 root.userData.tick=(distanceDelta,braking)=>{
  for(const axle of axles)axle.rotation.x=(axle.rotation.x+distanceDelta/base.radius)%(2*Math.PI)
  tail.material=braking?brake:body
 }
 return root
}
