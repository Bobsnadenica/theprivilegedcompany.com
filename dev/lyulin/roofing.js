// Work in the building's own frame. Long slabs can run diagonally and
// stagger a few metres between entrances, including on the same roof.
export function roofFrame(points,edge){
 const {a,dx,dz}=edge
 const local=(x,z)=>[(x-a.x)*dx+(z-a.y)*dz,(z-a.y)*dx-(x-a.x)*dz]
 const ring=points.map(p=>local(p.x,p.y))
 const across=ring.map(p=>p[0]),deep=ring.map(p=>p[1])
 const left=Math.min(...across),right=Math.max(...across)
 const back=Math.min(...deep),front=Math.max(...deep)
 return {local,ring,left,right,back,front,width:right-left,depth:front-back}
}

// The seams align to the stair cores rather than world axes. Do not cut
// roofs with explicit colours, known repairs, or a right-angle return.
export function slabBands(s,frame){
 if(s.fact.roofColour||s.fact.look?.roof||s.rise)return ''
 if(s.fact.look?.bands)return s.fact.look.bands
 if(!s.panel||frame.width<32||frame.width<frame.depth*1.6||s.area<frame.width*frame.depth*.68)return ''
 const doors=s.fact.entrances?.length
 const n=doors>1&&frame.width/doors>11?doors:Math.round(frame.width/21.6)
 if(n<2)return ''
 let result=''
 for(let i=0;i<n;i++){
  const key=(Math.imul(s.seed+73*i,2654435761)>>>16)%11
  result+=key<2?'r':key<5?'s':'g'
 }
 return result
}

// A roof is the lower envelope of inclined planes. Clip each footprint
// triangle separately so an L-shape never acquires a roof over its yard.
// The callback receives local (along, across, height) vertices. Vertical
// gable panels close each exposed boundary up to that same envelope.
export function pitchFaces(frame,triangles,shape,rise,add){
 const {ring,left,right,back,front,width,depth}=frame
 const h=2*rise/depth
 let planes=[[0,h,-back*h],[0,-h,front*h]]
 if(shape==='round'){
  // A barrel vault, represented by six planar strips.
  planes=[]
  const arc=i=>rise*Math.sin(i*Math.PI/6)
  for(let i=0;i<6;i++){
   const k=(arc(i+1)-arc(i))*6/depth
   planes.push([0,k,arc(i)-k*(back+depth*i/6)])
  }
 }else if(shape!=='gabled'){
  const slope=rise/(shape==='pyramidal'?width/2:Math.min(depth*.5,width*.37))
  planes.push([slope,0,-left*slope],[-slope,0,right*slope])
 }
 const height=([u,v],[p,q,k])=>u*p+v*q+k
 const between=([x,z],[u,v],k)=>[x+(u-x)*k,z+(v-z)*k]
 for(const plane of planes){
  const gap=(p,other)=>height(p,other)-height(p,plane)
  for(const tri of triangles){
   let pts=tri.map(i=>ring[i])
   for(const other of planes){
    if(plane===other||!pts.length)continue
    const clipped=[]
    for(let i=0;i<pts.length;i++){
     const a=pts[i],b=pts[(i+1)%pts.length],p=gap(a,other),q=gap(b,other)
     if(p>=0)clipped.push(a)
     if(p*q<0)clipped.push(between(a,b,p/(p-q)))
    }
    pts=clipped
   }
   if(pts.length>2)add(pts.map(p=>[...p,Math.max(0,height(p,plane))]),[-plane[0],1,-plane[1]])
  }
  for(const [i,a] of ring.entries()){
   const b=ring[(i+1)%ring.length]
   let l=0,r=1
   for(const other of planes){
    if(plane===other)continue
    const p=gap(a,other),q=gap(b,other)
    if(p<0&&q<0){l=1;break}
    if(p<0)l=Math.max(l,p/(p-q))
    if(q<0)r=Math.min(r,p/(p-q))
   }
   if(r-l<.00001)continue
   const x=between(a,b,l),y=between(a,b,r)
   const s=Math.max(0,height(x,plane)),t=Math.max(0,height(y,plane))
   if(Math.max(s,t)>.001)add([[...x,0],[...y,0],[...y,t],[...x,s]],[a[1]-b[1],0,b[0]-a[0]],true)
  }
 }
}
