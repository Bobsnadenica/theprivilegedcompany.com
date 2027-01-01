// Optional parts for a single interacted-with car. Metres in local space,
// +Z forward. The stock fleet still shares its one-piece body templates.
const ink=0x141d25,cloth=0x324053,steel=0x98aab6,paint=-1

// Split just one side of the actual shell at its door seams. The opening
// narrows with the windscreen. The other windows stay in the damage atlas.
export function doorway(body,door,s,broken=s){
 const hinge=[s*.902,0,.864],back=-.365
 const pane=[]
 const split=(a,b,c,d,top=false,texture)=>{
  const at=(p,q,z)=>{
   const u=(z-p[2])/(q[2]-p[2])
   return [p[0]+u*(q[0]-p[0]),p[1]+u*(q[1]-p[1]),z]
  }
  const ends=(p,q)=>{
   const f=Math.min(.864,Math.max(p[2],q[2])-.012)
   return [at(p,q,s>0?f:back),at(p,q,s>0?back:f)]
  }
  const [l,r]=ends(a,b),[u,v]=ends(d,c)
  body.quad(a,l,u,d,top?ink:paint,texture)
  body.quad(r,b,c,v,top?ink:paint,texture)
  if(!top)door.quad(l,r,v,u,paint,texture)
 }
 function shell(rows,color){
  const upper=rows[0][0]>.9,roof=rows[0][0]>1.2
  body.shell(rows,color,roof?null:{side:s,split,upper})
 }
 function side(sign,x,y,b,f,h,color,tex,dx=0,db=0,df=0){
  if(sign===s&&tex==='wear'&&b<back&&f>.86){
   const a=[s*x,y,s>0?f:b],q=[s*x,y,s>0?b:f]
   split(a,q,[q[0],y+h,q[2]],[a[0],y+h,a[2]],false,tex)
  }else if(sign===s&&(tex==='glass'||tex==='side')&&f>.5){
   // The glass is gone. Keep a gasket, upper rail and small, uneven
   // remnants along the lower edge instead of a flat dark decal.
   const point=(z,t)=>[s*(x+dx*t),y+h*t,z]
   pane.push(point(b,0),point(f,0),point(f+df,1),point(b+db,1))
   const a=point(back,0),q=point(back,1),r=point(f+df,1),v=point(f,0)
   door.beam(a,v,.052,ink);door.beam(a,q,.044,ink)
   door.beam(q,r,.038,ink);door.beam(r,v,.037,ink)
   if(s!==broken)door.side(s,x,y,b,f,h,color,'glass',dx,db,df)
   else for(let i=0;i<24;i++){
    const u=i/24,z=back+(f-back)*u
    const l=point(z,.05),k=point(z+.042,.05)
    const tip=point(z+.019,.058+.092*(i*17%11)/11+(i===0||i===23?.14:0))
    door.quad(...(s>0?[k,l,tip,tip]:[l,k,tip,tip]),i%3?0xb7e6ea:0x78a9c5)
   }
   door.box(s*.84,y-.028,.243,.101,.063,1.20,ink)
   door.box(s*.827,(y+.38)/2,.23,.093,y-.38,1.18,cloth)
   door.box(s*.753,.704,.205,.12,.074,.56,ink)
   door.box(s*.721,.817,.355,.025,.032,.144,steel)
   // Cabin viewed through the opening, including when the driver leaves.
   for(const k of [-1,1]){
    body.box(k*.419,.411,.022,.59,.131,.49,cloth)
    body.box(k*.419,.673,-.215,.568,.577,.089,ink)
    body.box(k*.419,1.056,-.243,.293,.221,.112,cloth)
    body.box(k*.419,1.056,-.176,.27,.189,.026,ink)
   }
   body.box(0,y-.12,.898,1.56,.19,.32,ink)
   // Keep the cabin tubs below the sloped hood and trunk when the
   // exterior geometry splits for a broken window or an open door.
   body.box(0,y-.254,1.341,1.59,.197,.73,ink)
   body.box(0,y-.236,-.923,1.59,.256,1.19,ink)
   body.box(0,.485,.08,.23,.236,1.62,ink)
   body.box(-s*.793,.714,0,.065,.51,1.88,cloth)
   body.box(-s*.703,y+h*.5,-.2,.03,h,1.41,0x263645)
   body.box(0,y+h-.021,-.327,1.336,.027,.905,ink)
   body.box(0,y+.021,-.813,1.395,.078,.602,ink)
   for(let i=0;i<12;i++){
    const wheel=j=>[.42+.18*Math.cos(j*Math.PI/6),y-.079+.16*Math.sin(j*Math.PI/6),.54+.062*Math.sin(j*Math.PI/6)]
    body.beam(wheel(i),wheel(i+1),.026,ink)
   }
   body.beam([.42,y-.084,.54],[.42,y-.20,.84],.056,ink)
   body.beam([.255,y-.084,.54],[.585,y-.084,.54],.035,cloth)
  }else body.side(sign,x,y,b,f,h,color,tex,dx,db,df)
 }
 function box(x,y,z,w,h,d,color){
  if(!x&&d>3&&y<.5)return body.box(0,.315,0,w,.121,d,color)
  if(x*s>.84&&y>.46&&y<1.22){
   if(z-d/2<back&&z+d/2>hinge[2]){
    for(const [a,b] of [[z-d/2,back],[hinge[2],z+d/2]])body.box(x,y,(a+b)/2,w,h,b-a,color)
    return door.box(x,y,(back+hinge[2])/2,w,h,hinge[2]-back,color)
   }
   if(z>back&&z<hinge[2])return door.box(x,y,z,w,h,d,color)
  }
  body.box(x,y,z,w,h,d,color)
 }
 return {...body,shell,side,box,hinge,pane}
}

// On untouched cars the resting blades are baked in. For lifted wipers
// use the same blade twice, mirrored, turning around each hinge.
export function blade(m,s=1,x=0,y=0,z=0,slope=-1.24){
 const p=(u,v,w)=>[x-u*s,y+v,z+w+v*(slope+1.24)]
 m.box(x,y,z,.062,.047,.061,ink)
 m.beam(p(0,0,0),p(.31,.065,-.073),.027,steel)
 m.beam(p(.31,.065,-.073),p(.43,.079,-.096),.036,ink)
 m.beam(p(.19,.059,-.075),p(.704,.098,-.128),.042,ink)
 m.beam(p(.19,.076,-.073),p(.704,.115,-.126),.013,steel)
}
