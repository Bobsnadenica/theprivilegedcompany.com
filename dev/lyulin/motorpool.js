// Original game meshes. All dimensions below are in template metres,
// +Z towards the nose. Keep each parked car a single instanced draw.
export const models={saloon:'BMW 320i E46',sedan:'Audi A4 B7',hatch:'Volkswagen Golf IV'}
const paint=-1,black=0x101821,seal=0x26323b,silver=0xb9c6c7,white=0xffffff,gunmetal=0x53636b
const both=[-1,1]

// Loft a rounded bumper between the ends of the wheel arches. Wrap the
// lights along the same arcs so they read from the side as well as head-on.
function bumper(m,k,z,run,hatch,sport){
 const contour=(y,w,d,r)=>[[-.906,y,run],[-w,y,d-r],[-w+.055,y,d-.065],
   [-w+.177,y,d-.019],[-.43,y,d],[.43,y,d],[w-.177,y,d-.019],
   [w-.055,y,d-.065],[w,y,d-r],[.906,y,run]].map(([x,y,d])=>[x*k,y,d*k])
 const rows=[
  [.216,.885,z-.101,.186],[.262,.897,z-.08,.185],[.439,.904,z-.024,.18],
  [.485,.915,z-.01,.184],[.547,.917,z-.016,.18],
  [.592,.91,z-.041,.173],[.756,.906,z-.09,.147]
 ].map(r=>contour(...r))
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i]
  const trim=i===1||i===4&&(hatch||sport)
  for(let j=0;j<a.length-1;j++)m.quad(a[j],a[j+1],b[j+1],b[j],trim?seal:paint)
 }
 for(const s of both){
  const u=s*.899,d=k*run
  const rim=[[0,.206,d],[u,.206,d],[u,.754,d],[0,.754,d]]
  m.quad(...(k*s>0?rim.reverse():rim),black)
 }
 const cap=rows.at(-1)
 for(let j=0;j<4;j++)m.quad(cap[j],cap[j+1],cap[8-j],cap[9-j],paint)
}
function detail(m){
 // Thin rings, elliptical reflectors and fog lamps on the nose or boot.
 return function oval(k,x,y,z,w,h,color,ratio=0,n=12){
  const pt=(i,r)=>[x+k*w*r*Math.cos(i*2*Math.PI/n),y+h*r*Math.sin(i*2*Math.PI/n),k*z]
  for(let i=0;i<n;i++)m.quad(pt(i,1),pt(i+1,1),pt(i+1,ratio),pt(i,ratio),color)
 }
}
function front(m,z,hatch,sport,cheap){
 const {end,quad}=m,oval=detail(m),audi=!hatch&&!sport
 const edge=audi?.36:hatch?.324:.313
 const grille=(x,y,w,h,top,color,depth=0)=>{
  end(1,x,y,z-.015-depth,w,h,color,'plain',-h*.21,top-w)
 }
 if(sport){
  for(const s of both){
   grille(s*.156,.603,.236,.176,.288,silver,.012)
   grille(s*.156,.617,.204,.149,.257,black,.003)
   for(let j=-2;j<=2;j++)grille(s*.156+j*.038,.623,.009,.138,.011,gunmetal)
  }
  grille(0,.29,.775,.128,.86,black,.036)
  for(const y of [.311,.35,.386])grille(0,y,.765,.008,.765,gunmetal,.028)
  oval(1,0,.783,z-.081,.047,.03,silver)
  oval(1,0,.783,z-.076,.034,.022,0x3371a0)
 }else if(hatch){
  grille(0,.587,.564,.174,.67,black,.007)
  for(const y of [.62,.672,.722])grille(0,y,.54+(y-.59)*.66,.018,.56+(y-.59)*.66,paint)
  oval(1,0,.685,z-.017,.088,.087,silver)
  oval(1,0,.685,z-.013,.066,.066,seal)
  for(const s of both){
   m.beam([s*.027,.74,z-.009],[0,.692,z-.009],.012,white)
   m.beam([s*.058,.709,z-.009],[s*.028,.636,z-.009],.012,white)
   m.beam([s*.028,.636,z-.009],[0,.677,z-.009],.012,white)
  }
  grille(0,.288,.825,.122,.77,black,.034)
  grille(0,.343,.796,.015,.792,seal,.029)
 }else{
  // Tall, single-frame grille with a bright chamfered lip.
  // Three planes keep the grille seated on the curved bumper.
  for(const [a,b,da,db] of [[.265,.477,.05,.003],[.477,.567,.003,.011],[.567,.774,.011,.073]]){
   const w=.59+.29*(a-.265),delta=.29*(b-a)
   end(1,0,a,z-da,w,b-a,silver,'plain',da-db,delta)
   const start=a<.3?.019:0,finish=b>.75?.018:0
   end(1,0,a+start,z-da+.006,w-.037,b-a-start-finish,black,'plain',da-db,delta)
   for(let j=1;j<=Math.round((b-a)*23);j++){
    const t=j/(Math.round((b-a)*23)+1)
    end(1,0,a+(b-a)*t,z-da+(da-db)*t+.012,w+delta*t-.05,.008,gunmetal)
   }
  }
  for(const i of [-3,-1,1,3])oval(1,.033*i,.69,z-.029,.044,.036,0xe0e4e6,.72,12)
 }
 for(const s of both){
  // Lens segments follow the wrap of the fender, with a different cut
  // on the inner edge for the Golf, the twin lamps and the A4.
  const lens=(a,b,color,tex)=>{
   const p=([x,y,d,h],top)=>[s*x,y+top*h,z-d-.039*top]
   const q=[p(a,0),p(b,0),p(b,1),p(a,1)]
   quad(...(s>0?q:[q[1],q[0],q[3],q[2]]),color,tex)
  }
  const inside=[edge,sport?.608:.59,.035,sport?.159:hatch?.189:.141]
  const outer=[.742,hatch?.598:.613,.051,hatch?.177:.151]
  lens(inside,outer,0x7f8b96,'light')
  lens(outer,[.854,.636,.089,.129],sport?0xfca33f:0x83919a)
  lens([.854,.636,.089,.129],[.918,.655,.193,.097],sport?0xdb7a34:0x65727a)
  m.side(s,.921,.655,z-.282,z-.193,.097,sport?0xf9aa4d:0x85909b,'plain',.001,.018,-.039)
  if(!cheap){
   for(const a of [inside,outer]){
    const [x,y,d,h]=a
    m.beam([s*x,y,z-d+.003],[s*x,y+h,z-d-.034],.008,seal)
   }
   for(const h of [0,1]){
    const corner=([x,y,d,t])=>[s*x,y+h*t,z-d-h*.039+.004]
    m.beam(corner(inside),corner(outer),.009,h?seal:silver)
   }
   for(let j=0;j<5;j++){
    const x=.772+j*.011,d=.058+j*.004
    m.beam([s*x,.639,z-d],[s*x,.744,z-d-.029],.007,j%2?0xa45922:0xeb9543)
   }
  }
  for(const x of [edge+.089,.621]){
   const y=hatch?.681:sport?.683:.677,depth=z-(x>.56?.047:.036)
   const r=(hatch?.082:sport?.076:.063)*(x<.58?.87:1)
   oval(1,s*x,y,depth,r,r,seal,0,cheap?8:12)
   oval(1,s*x,y,depth+.003,r*.9,r*.9,silver,.62,cheap?8:12)
   if(!cheap){
    oval(1,s*x,y,depth+.006,r*.57,r*.57,gunmetal)
    oval(1,s*x,y,depth+.009,r*.46,r*.46,0x283740)
    oval(1,s*x-.011,y+.013,depth+.013,r*.14,r*.09,white,0,8)
   }
   end(1,s*x,y-r*.34,depth+.01,r*.53,r*.61,white,'light')
  }
  end(1,s*.604,.29,z-.067,.295,.118,black,'plain',.024,.04)
  oval(1,s*.628,.35,z-.042,.044,.042,silver,0,8)
 }
 m.box(0,.503,z-.018,.55,.13,.057,seal)
 end(1,0,.437,z+.014,.554,.133,black)
 end(1,0,.448,z+.019,.52,.11,white,'plate')
}
function tailgate(m,z,hatch,sport,cheap){
 const oval=detail(m),{end,side}=m
 const y=hatch?.563:sport?.62:.648
 const height=hatch?.274:sport?.167:.176
 for(const s of both){
  const mid=s*(hatch?.644:sport?.556:.543),w=hatch?.329:.49
  m.box(mid,y+height/2,-z+.145,w-.024,height-.011,.137,0x56151c)
  end(-1,mid,y,-z+.026,w,height,0x650e14,'plain',.056,-.045)
  end(-1,mid,y+.011,-z+.022,w-.018,height-.022,white,'stop',.055,-.042)
  end(-1,mid,y+height*(sport?.64:.42),-z+.041,w-.032,.036,sport?0xf0af45:0xffe6d6,'plain',.009,-.008)
  side(s,.922,y+.024,-z+.185,-z+.431,height-.047,0xbb201e,'stop',.001,.076,-.023)
  const p=[s*(hatch?.804:.787),y,-z+.024],q=[s*.923,y+.024,-z+.185]
  const corner=[p,q,[q[0],q[1]+height-.047,q[2]+.076],[p[0]-s*.016,y+height,p[2]+.056]]
  m.quad(...(s>0?corner.reverse():corner),0xaf181b,'stop')
  if(!sport)end(-1,s*.614,.327,-z+.042,.174,.025,0xb62b22)
  if(!cheap||s<0)for(let i=0;i<(sport?2:1);i++){
   const x=s*(.603-i*.089)
   if(s>0&&(hatch||sport))continue
   m.box(x,.237,-z+.15,.082,.062,.214,gunmetal)
   oval(-1,x,.225,z-.038,.051,.035,silver,0,8)
   oval(-1,x,.225,z-.034,.04,.027,black,0,8)
  }
 }
 const h=hatch?.342:.645
 const d=hatch?.038:.019
 m.box(0,h+.053,-z+d+.087,.579,.139,.118,seal)
 end(-1,0,h-.021,-z+d,.628,.161,seal,'plain',hatch?-.016:.036,-.052)
 end(-1,0,h,-z+d-.012,.512,.11,white,'plate',hatch?-.015:.024)
 if(!hatch)end(-1,0,h+.124,-z+.038,.553,.015,silver)
 if(!hatch&&!sport)for(const i of [-3,-1,1,3])oval(-1,i*.028,.824,z-.08,.037,.031,silver,.71,10)
 else{
  oval(-1,0,hatch?.744:.821,z-.048,hatch?.062:.046,hatch?.062:.041,silver)
  oval(-1,0,hatch?.744:.821,z-.044,hatch?.044:.032,hatch?.044:.029,hatch?seal:0x356483)
 }
}


// Preserve the door seam and windshield contract of the animated fleet.
// The game's collision and walking code reads the same roof profile.
export function streetCar(m,style,cheap,arches,{roof,belt,tip,top,rear}){
 const hatch=style==='hatch',sport=style==='saloon'
 const z=hatch?2.116:2.166,run=1.727
 const {shell,end,side,box,beam}=m
 arches(m,.906,.33,1.31,.405,run,cheap,true)
 for(const k of both)bumper(m,k,z,run,hatch,sport)
 // Dark inner arch liners fill the gaps above the tyres at grazing angles.
 for(const s of both)for(const k of both){
  side(s,.681,.219,k*1.31-.452,k*1.31+.452,.543,black)
 }
 const nose=z-.09
 // Break the fenders, bonnet and boot into separate taper angles.
 shell([[.75,.906,-nose,nose,.27],
        [.784,.916,-nose+.009,nose-.026,.268],
        [.814,.912,-nose+.024,nose-.131,.235],
        [belt-.073,.889,hatch?-1.957:-nose+.055,sport?1.67:hatch?1.43:1.552,.202],
        [belt-.036,.872,hatch?-1.944:-1.809,1.258,.148],
        [belt,.85,rear-.025,1.023,.116]],paint)
 const h=roof-belt-(sport?.058:hatch?.065:.093),x=.86,dx=hatch?-.103:-.123
 const edgeZ=top+.032,lip=belt+h
 shell([[belt-.011,.852,rear,.97,.084],[lip+.012,x+dx-.012,tip,top,.103]],black)
 shell([[lip-.005,x+dx+.002,tip-.055,top+.05,.097],
        [roof-.031,x+dx-.033,tip-.009,top+.002,.122],
        [roof+.005,.638,tip+.108,top-.112,.128],
        [roof+.015,.497,tip+.293,top-.27,.126]],paint)
 end(1,0,belt,1.02,1.512,h,white,'driver',edgeZ-1.02,-.26)
 end(-1,0,belt,rear-.037,1.394,h,white,'glass',tip-rear-.007,-.186)
 for(const s of both){
  const a=rear+(hatch?.25:sport?.189:.163),b=-.313,back=tip+(hatch?.14:.127)
  side(s,x,belt+.012,b,.883,h-.012,white,s>0?'side':'glass',dx,-.02,top-.948)
  side(s,x,belt+.012,a,b-.084,h-.012,white,'glass',dx,back-a,-.012)
  side(s,x+.004,belt-.006,rear+.035,a,h+.006,paint,'plain',dx,tip-rear+.023,back-a)
  side(s,x+.004,belt-.006,.883,.967,h+.006,paint,'plain',dx,top-.948,top-.957)
  // Narrow glazing fillets tie windscreen edges to the painted pillars.
  for(const [sign,lower,upper,inner,outer,u,v] of [[1,1.02,edgeZ,.756,.866,.626,x+dx+.006],[-1,rear-.037,tip-.044,.697,.867,.604,x+dx+.006]]){
   const q=[[s*inner,belt,lower],[s*outer,belt,lower-.063*sign],
     [s*v,belt+h,upper-.052*sign],[s*u,belt+h,upper]]
   m.quad(...(s*sign>0?q:q.reverse()),paint)
  }
  if(sport)side(s,x+.005,belt+.01,a,a+.036,h*.22,black,'plain',dx*.22,.013,.142)
  if(hatch)side(s,x+.004,belt+.013,a+.226,a+.265,h-.012,black,'plain',dx,.126,.126)
  // Bright window surround and side crease, broken at the door hinge.
  const strip=hatch?seal:silver
  box(s*.87,belt,-.25,.018,.018,2.284,strip)
  box(s*.918,.789,-.04,.009,.012,3.456,hatch?seal:gunmetal)
  box(s*.895,.278,0,.065,.114,1.799,hatch?seal:paint)
  if(sport||hatch)box(s*.913,.53,0,.018,.048,1.802,seal)
  for(const t of [b-.049,.854])box(s*.911,.565,t,.009,.449,.011,gunmetal)
  for(const t of [-1.132,b+.127]){
   box(s*.912,.815,t,.03,.036,.153,seal)
   box(s*.925,.823,t,.022,.025,.146,hatch?seal:paint)
  }
  box(s*.897,belt+.046,.714,.156,.057,.091,black)
  box(s*.968,belt+.079,.711,.157,.091,.13,paint)
  if(!cheap){
   box(s*.967,belt+.042,.711,.164,.03,.139,seal)
   box(s*.976,belt+.064,.777,.134,.009,.009,0xb5b7af)
   box(s*.98,belt+.124,.709,.113,.015,.083,paint)
  }
  box(s*.966,belt+.077,.641,.137,.071,.016,silver)
  // Quarter lights and door shuts.
  beam([s*.914,.779,-1.276],[s*.868,belt,a],.011,gunmetal)
  beam([s*.917,.317,-.881],[s*.917,.746,-1.189],.01,gunmetal)
  if(!cheap){
   beam([s*.51,belt+.006,1.04],[s*.422,belt-.065,sport?1.673:hatch?1.436:1.556],.009,gunmetal)
   beam([s*.422,belt-.065,sport?1.673:hatch?1.436:1.556],[s*.345,.804,nose-.032],.008,gunmetal)
   beam([s*.868,belt+.01,a],[s*(x+dx+.002),belt+h,back],.018,strip)
   beam([s*(x+dx+.002),belt+h,back],[s*(x+dx+.002),belt+h,top-.056],.012,strip)
  }
 }
 if(hatch){
  box(0,roof-.047,tip-.044,1.387,.052,.134,paint)
  beam([.025,belt+.059,rear-.024],[-.512,belt+.102,rear+.001],.022,black)
  if(!cheap)beam([0,roof,tip+.309],[0,roof+.188,tip+.009],.016,seal)
 }
 end(-1,0,roof-.114,tip-.106,.327,.025,0xb32a22,'stop')
 front(m,z,hatch,sport,cheap)
 tailgate(m,z,hatch,sport,cheap)
}
