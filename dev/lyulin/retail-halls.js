import * as T from '../wreckshift/vendor/three.module.min.js'

// References are for architecture only. All cladding, text, windows and
// details are drawn here. Dimensions above the mapped footprints are estimates.
// https://www.westmall.bg/bg/za-west-mall — folded burgundy portal, three
// curtain-wall bays, fine vertical cladding with intermittent red uprights.
// https://www.technopolis.bg/stores — Lyulin, Tsaritsa Yoanna 70. Silver
// ribbed hall, angled portal, blue bowed fascia and raised roof lettering.
// https://www.fantastico.bg/shops/f16 — Nehru 26. Red cladding and an ATM.
// https://corporate.lidl.bg/medien-cent-r/pressreleases/2024/p-rviyat-magazin-na-lidl-za-2024-g.-otvori-vrati-v-sofiya
// Rayko Daskalov 2 is a two-level format with parking. The shading of
// the lower arcade and the arrangement of the piers are interpretations.
const designs={w17266272:'fantastico',w26672720:'tech',w1238947584:'lidl'}
const silver=0xd0d5da,black=0x202d35,white=0xffffff,alloy=.24,glass=.5,lit=.75,bulb=1

export function branchAtlas(c,tile,base){
  const textures={}
  const text=['West Mall','TECHNOPOLIS','ФАНТАСТИКО','LIDL','BILLA','АРЕНА','CCC','HalfPrice','АТМ','ПАРКИНГ','ЗОРА']
  c.save()
  for(let i=0;i<text.length;i++){
    const x=i%4*512,y=base+Math.floor(i/4)*96
    c.fillStyle='#fff'
    c.textAlign='center';c.textBaseline='middle'
    c.font='900 96px Arial, sans-serif'
    const name=text[i],w=Math.min(488,c.measureText(name).width)
    c.fillText(name,x+256,y+54,488)
    textures[name]=tile(x+256-w/2-7,y,w+14,96)
  }
  c.restore()
  return textures
}

function lettering(g,a,text,x,y,z,w,h,color,back=0x18202a){
  const tile=a.branch[text]
  g.face(x+.053,y-.06,z-.055,w,h,tile,0,back)
  g.face(x,y,z,w,h,tile,lit,color)
}

function glazing(g,a,x,w,bottom,h,z,type){
  const n=Math.max(1,Math.round(w/3.1)),width=w/n
  g.box(x,bottom+h/2,z-.035,w,h,.064,black)
  for(let i=0;i<n;i++){
    const u=x-w/2+(i+.5)*width
    g.face(u,bottom+h/2,z+.006,width-.045,h-.07,a.display[type??i%4],glass,0xb8cdda)
    g.box(u,bottom+h/2,z+.021,.055,h,.046,0x697882,alloy)
    g.box(u,bottom+h*.7,z+.023,width,.057,.062,0x74828a,alloy)
  }
  for(const k of [-.5,.5])g.box(x+k*w,bottom+h/2,z+.023,.098,h,.095,silver,alloy)
}

function entrance(g,f,a,x,z,trim){
  glazing(g,a,x,4.55,.095,2.93,z,1)
  g.box(x,2.95,z+.083,4.67,.31,.255,black,alloy)
  g.face(x,2.94,z+.224,1.14,.245,a.entry,lit)
  for(let i=-2;i<=2;i++)g.box(x+i*1.11,1.479,z+.095,.066,2.84,.096,silver,alloy)
  for(const side of [-1,1]){
    g.box(x+side*1.102,1.11,z+.152,2.14,.078,.025,trim)
    f.box(x+side*.147,1.25,z+.178,.038,.52,.064,black)
  }
  f.box(x,.076,z+.677,3.8,.042,1.01,0x30363c)
}

function arcade(g,f,a,L,R){
  const m=(L+R)/2,w=R-L
  const red=0x8a1121
  // The head and cheeks of the entry project out from the glass.
  g.box(m,18.86,.42,w,8.48,.46,red,alloy)
  g.facet([[L,14.67,.7],[m-4.8,14.67,.7],[L,23.1,2.16]],0xac1829,alloy)
  g.facet([[m+4.8,14.67,.7],[R,14.67,.7],[R,23.1,2.16]],0xa71d2c,alloy)
  g.facet([[m-4.8,14.67,.7],[m+4.8,14.67,.7],[R,23.1,2.16],[L,23.1,2.16]],0x720b19,alloy)
  g.box(m,23.14,1.11,w,.11,2.28,silver,alloy)
  for(const side of [-1,1]){
    const edge=m+side*(w*.5-.63)
    g.box(edge,11.56,1.06,1.27,23.12,2.11,red,alloy)
    g.box(m+side*4.77,7.36,.379,.84,14.72,.69,red,alloy)
    for(let i=0;i<13;i++)f.box(edge,.6+i*1.75,2.125,1.26,.027,.02,0xc65857)
    for(let i=0;i<4;i++){
      const u=m+side*(5.14+i*2.7)
      f.pipe(u,14.71,.717,u,23.05,2.17,.039,0xb43a48)
    }
  }
  for(let i=1;i<6;i++)g.box(m,14.68+i*1.4,.726+i*.242,w-2.59,.029,.035,0x972737)
  lettering(g,a,'West Mall',m,18.73,1.83,13.8,2.68,white)
  for(const i of [-1,0,1]){
    const x=m+i*10.99,bay=i?11.55:8.63
    for(let j=0;j<3;j++){
      glazing(g,a,x,bay,.05+j*4.88,4.8,.47,j===0?6:j===1?4:5)
      g.box(x,4.73+j*4.88,.51,bay,.45,.17,0x525253,alloy)
      f.box(x,4.96+j*4.88,.614,bay,.04,.05,silver)
    }
  }
  entrance(g,f,a,m,.611,0xcfd6df)
  // The original mapped approach is at the right side of the main frontage.
  entrance(g,f,a,0,.611,0xcfd6df)
  for(const [text,u,y,width,h,color] of [
    ['BILLA',-12.72,6.42,6.83,2.12,0xffd51d],['ЗОРА',-12.1,9.43,6.12,1.55,white],
    ['CCC',-7.9,6.68,2.75,1.29,white],['HalfPrice',0,9.42,7.84,1.39,white],
    ['АРЕНА',11,8.01,8.17,1.82,0xf42b21]
  ])lettering(g,a,text,m+u,y,.931,width,h,color)
  for(const x of [m,0]){
    g.box(x,3.27,1.66,5.46,.136,2.23,0x677c85,alloy)
    f.box(x,3.204,2.746,5.2,.047,.03,0xffdeb7,bulb)
    for(const s of [-1,1])g.pipe(x+s*2.31,3.33,2.64,x+s*2.31,4.32,.68,.069,silver)
  }
}

function electronics(g,f,a,L,R){
  const blue=0x123a77
  glazing(g,a,0,10.65,.11,5.53,.511,5)
  entrance(g,f,a,0,.628,blue)
  for(const s of [-1,1]){
    const x=s*5.35
    const points=[[x,0,.58],[s*8.15,0,.58],[s*9.36,10.63,1.68],[s*5.35,10.25,1.68]]
    g.facet(s>0?points:points.reverse(),0xf0f0eb,0)
    const side=[[s*8.15,0,.58],[s*8.15,0,.15],[s*9.36,10.63,.15],[s*9.36,10.63,1.68]]
    g.facet(s>0?side:side.reverse(),silver)
    for(let i=1;i<16;i++){
      const k=i/16
      f.box(s*(6.78+.61*k),10.36*k,.59+1.11*k,2.76+1.17*k,.016,.03,0xbac2c9)
    }
    const edge=s<0?L:R
    g.box((edge+s*8.23)/2,4.84,.25,Math.abs(edge)-8.23,.99,.14,blue)
    g.box(s*18.6,1.37,.311,2.5,2.73,.14,0x586673,alloy)
    f.box(s*18.6,2.94,.388,2.65,.32,.035,white)
  }
  // Faceted bowed blue fascia spanning the automatic doors.
  const at=t=>[(t-.5)*14,1.76+Math.sin(Math.PI*t)*1.25,10.38+Math.sin(Math.PI*t)*.46]
  for(let i=0;i<10;i++){
    const [x,z,h]=at(i/10),[u,v,k]=at((i+1)/10)
    g.facet([[x,5.55,z],[u,5.55,v],[u,k,v],[x,h,z]],i%2?0x0b3871:0x133c77,alloy)
    g.facet([[x,5.55,.2],[u,5.55,.2],[u,5.55,v],[x,5.55,z]],0x243241)
    g.facet([[x,h,z],[u,k,v],[u,k,.2],[x,h,.2]],0x718493,alloy)
    g.box(x,(h+5.55)/2,z+.009,.032,h-5.55,.039,0x182f4b)
    g.pipe(x,7.96,z+.02,u,7.96,v+.02,.053,0x182d4e)
    if(i%2===0)g.box(x+.68,11.72,1.66,.067,3.35,.067,0x72828c,alloy)
  }
  g.box(0,12.41,1.72,13.33,.092,.15,0x53636a,alloy)
  lettering(g,a,'TECHNOPOLIS',0,12.66,1.96,14.65,2.07,0xd7162e)
  f.box(0,5.49,1.29,8,.047,.071,0xffdfbc,bulb)
}

function market(g,f,a,L,R){
  const red=0xcb1620
  g.box((L+R)/2,4.13,.185,R-L,8.24,.19,red)
  glazing(g,a,1.9,12.62,.135,3.69,.359,0)
  entrance(g,f,a,0,.494,red)
  g.box(0,4.18,1.09,16.79,.44,2.19,0x981222,alloy)
  g.box(0,4.28,2.216,16.87,.15,.11,0xd92422)
  for(let x=-7.55;x<8;x+=1.02)f.box(x,3.941,1.18,.065,.09,1.96,silver,alloy)
  f.box(0,3.93,2.13,15.92,.055,.05,0xffe6c6,bulb)
  for(let i=0;i<12;i++)g.box(L+(R-L)*i/12,6.22,.31,.024,3.84,.048,0xa20b18)
  for(let i=0;i<3;i++)g.box((L+R)/2,4.58+1.13*i,.31,R-L,.023,.048,0xad111f)
  lettering(g,a,'ФАНТАСТИКО',0,6.13,.631,14.96,2.19,0xfffbea)
  // Recessed cash machine to the left of the glass entry.
  g.box(-6.43,1.48,.41,2.15,2.95,.28,black,alloy)
  g.box(-6.43,1.26,.593,1.44,2.37,.28,0x8997a2,alloy)
  g.box(-6.43,1.52,.766,.84,.55,.067,0x6abbd3,lit)
  f.box(-6.43,1.09,.811,.94,.068,.3,black)
  f.box(-6.43,.883,.754,.42,.072,.054,black)
  lettering(g,a,'АТМ',-6.43,2.69,.642,1.38,.49,white)
}

function discount(g,f,a,L,R){
  const w=R-L,m=(R+L)/2
  // A shaded lower level, structural piers and a continuous glazed sales floor.
  g.box(m,1.92,.292,w,3.74,.22,0x182631)
  for(let x=L+.3;x<R-.7;x+=5.84){
    g.box(x,1.99,.485,.384,3.98,.429,0xb8babb)
    g.box(x,.58,.497,.424,1.16,.464,0x536375)
    f.box(x,1.156,.517,.43,.127,.459,0xfbce2b)
  }
  g.box(m,3.99,.432,w,.55,.83,0x44576a,alloy)
  glazing(g,a,m,w-.2,4.31,4.31,.336,0)
  g.box(m,8.91,.197,w,.52,1.28,0x394550,alloy)
  g.box(m,8.735,.881,w,.19,.145,0x115391)
  glazing(g,a,0,13.24,.17,3.72,.779,1)
  entrance(g,f,a,0,.94,0x1354a1)
  g.box(0,3.84,1.67,14.32,.229,3.31,0xb2b9bc,alloy)
  g.box(0,3.929,3.34,14.32,.22,.123,0x155894)
  for(const x of [0,L+4]){
    g.box(x,6.65,.881,5.65,4.15,.42,0x104f9b)
    lettering(g,a,'LIDL',x,6.68,1.155,4.65,2.57,0xffdf21)
  }
  lettering(g,a,'ПАРКИНГ',L+13.2,3.09,.728,4.5,.75,0xf7f8ff)
}

export function branchExterior(site,block,g,f,a,low,barrier,free){
  const design=site.mall?'mall':designs[site.id]
  if(!design)return false
  const mall=design==='mall',tech=design==='tech',red=design==='fantastico'
  const H=mall?23.1:tech?8.26:red?8.24:9.19
  const [nx,nz]=site.outside,[x,z]=site.door,points=[]
  for(let i=3;i<block.length;i+=2){
    const u=block[i]-x,v=block[i+1]-z
    points.push(new T.Vector2(u*nz-v*nx,u*nx+v*nz))
  }
  if(!T.ShapeUtils.isClockWise(points))points.reverse()
  for(const tri of T.ShapeUtils.triangulateShape(points,[])){
    g.facet(tri.reverse().map(i=>[points[i].x,H,points[i].y]),0x889399)
  }
  let L,R
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    const len=p.distanceTo(q),dx=(q.x-p.x)/len,dz=(q.y-p.y)/len
    const yaw=Math.atan2(-dz,dx)
    const at=(u,d)=>[p.x+dx*u-dz*d,p.y+dz*u+dx*d]
    function strip(u,y,d,w,h,b,color,finish=0){
      const [x,z]=at(u,d)
      g.box(x,y,z,w,h,b,color,finish,yaw)
    }
    function plane(u,y,d,w,h,tile,color,finish=0){
      const [x,z]=at(u,d)
      g.face(x,y,z,w,h,tile,finish,color,yaw)
    }
    const front=Math.abs(p.y)<.06&&Math.abs(q.y)<.06&&dx>.97
    if(front){L=p.x;R=q.x}
    strip(len*.5,H*.5,.111,len+.098,H,.156,red?0xb91626:0xbec5c8)
    strip(len*.5,H,.156,len+.124,.146,.414,silver,alloy)
    strip(len*.5,.184,.167,len,.37,.242,0x646e74)
    if(mall&&front)continue
    if(mall){
      const n=Math.max(1,Math.floor(len/(low?1.86:1.26))),step=len/n
      for(let j=0;j<n;j++){
        strip((j+.5)*step,H/2,.247,step-.04,H-.12,.134,j%3===0?0xc2c4c6:0xd9d8d6)
        strip(j*step,H/2,.316,.14,H,.185,j%8===1?0x932934:0x9ca4aa,alloy)
      }
      for(const y of [5.37,11.43,17.33])strip(len*.5,y,.368,len,.066,.094,0x68717d)
      if(len>36){
        const width=Math.min(48,len-1.6),near=p.y>-.5
        const base=near?.8:len-width-.8
        strip(base+width*.5,18.48,.415,width,7.63,.18,0x5a6269,alloy)
        for(let j=0;j<29;j+=low?2:1)strip(base+width*.5,14.7+j*.268,.58,width,low?.24:.119,.149,0xb3b6b5,alloy)
        const tenants=near?['BILLA','CCC','HalfPrice']:['ЗОРА','HalfPrice','CCC']
        for(const [j,label] of tenants.entries()){
          const u=base+width*(j+.5)/3
          strip(u,18.76,.749,8.35,2.77,.31,j===1?0x373e49:0x981e26)
          plane(u,18.75,.941,7.42,2.11,a.branch[label],label==='BILLA'?0xfbd528:white,lit)
        }
        strip(len*.5,1.98,.291,len-.46,3.8,.335,0x8c9393)
      }
    }else if(red){
      const n=Math.ceil(len/1.69)
      for(let j=1;j<n;j++)strip(len*j/n,H/2,.204,.039,H-.08,.033,0x8c1821)
      for(let j=1;j<7;j++)strip(len*.5,j*1.17,.211,len,.022,.031,0x991422)
      if(!front&&len>13&&p.y>-8){
        plane(len*.5,5.9,.314,Math.min(14,len-.35),1.85,a.branch['ФАНТАСТИКО'],white,lit)
        const panes=Math.floor(len/3.2)
        for(let j=0;j<panes;j++)plane((j+.5)*len/panes,2.05,.234,len/panes-.106,3.3,a.display[j%4],white,glass)
      }
    }else{
      const n=Math.max(1,Math.floor(len/(low?1.67:1.11)))
      for(let j=0;j<n;j++)strip(len*j/n,H/2,.209,.072,H-.15,.063,0x8c98a2,alloy)
      if(!front)strip(len*.5,4.84,.259,len,.99,.114,tech?0x123a77:0x434e59)
      if(tech&&len>24){
        for(let j=4;j<len-2;j+=7.8){
          const [sx,sz]=at(j,.15),[u,v]=at(j,1.04)
          f.pipe(sx,H,sz,u,H+1.07,v,.078,silver)
          f.box(u,H+1.056,v,.39,.166,.44,0x4b555e,alloy,yaw)
          f.box(u,H+.965,v,.312,.034,.379,0xffefcf,bulb,yaw)
        }
      }
    }
  }
  if(L===undefined)return false
  if(mall)arcade(g,f,a,L,R)
  else if(tech)electronics(g,f,a,L,R)
  else if(red)market(g,f,a,L,R)
  else discount(g,f,a,L,R)
  for(const u of [-5.7,-3.15,3.15,5.7]){
    const d=mall?3.94:2.86
    if(!free(u,d,.33))continue
    f.pipe(u,0,d,u,.91,d,.154,silver)
    f.pipe(u,.675,d,u,.759,d,.158,red?0xbb1524:0xf8cf45,0)
    barrier(u,d,.091)
  }
  return true
}
