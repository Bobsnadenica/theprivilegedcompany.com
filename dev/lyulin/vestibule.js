// The connector runs from the crossing nearest the train to the next
// crossing. It shares the floor, curve and camera coordinates of the walk.
export function corridor({path,ground,flat,side,sign}){
 const {length,inner,outer}=path
 const padding=1.46,span=length-2*padding
 const n=Math.ceil(span/.51),step=span/n
 for(let i=0;i<n;i++){
  const a=padding+i*step,b=a+step
  const glow=.88+.16*Math.cos(i*Math.PI/6)
  flat(a,b,ground-.012,-1.47,1.47,0x41494c)
  for(let j=-3;j<3;j++)flat(a,b-.008,ground,j*.49+.004,(j+1)*.49-.004,
   (i+j)%2?0xa5aaa8:0x9ca5a6,glow*.83)
  flat(a,b,ground+3.45,-1.47,1.47,0x495158,glow)
  if(i%12<3)flat(a,b,ground+3.39,-.45,.45,0xfff9df,1.6)
  for(const k of [-1,1]){
   const x=k*1.45
   flat(a,b,ground+.007,k*1.16,k*1.235,0xf7b733,glow)
   side(a,b,k*1.465,ground,ground+3.46,0x747470,glow*.68,glow)
   side(a,b-.01,x,ground,ground+.23,0x425366,glow*.42,glow*.76)
   side(a,b-.01,x,ground+.25,ground+1.67,0xddd8c9,glow*.71,glow)
   side(a,b,x,ground+1.68,ground+1.94,0x205070,glow)
   side(a,b,x,ground+1.94,ground+2,0xffb637,glow)
   side(a,b-.01,x,ground+2.01,ground+3.43,0xe5e2d9,glow)
   if(i%12===6)side(a,b,k*1.44,ground,ground+3.45,0x8e999b,glow*.53,glow)
  }
 }
 // The numbered exits swap left/right when approaching from the far side.
 for(const reverse of [false,true]){
  const next=reverse?inner:outer
  const swap=reverse&&!path.through
  const left=swap?next.b:next.a,right=swap?next.a:next.b
  const at=d=>reverse?d:length-d,angle=reverse?0:Math.PI
  sign(at(4.5),0,ground+2.71,angle,'← №'+left.ref+'       №'+right.ref+' →',
   path.through?next.end.toward:reverse?'↑ М':next.outward?'↑ още':'')
  const label=path.through?next.end.toward:reverse?'М    Каси':next.label
  for(let d=length-6;d>11;d-=23)sign(at(d),0,ground+2.78,angle,label,'↑')
 }
}
