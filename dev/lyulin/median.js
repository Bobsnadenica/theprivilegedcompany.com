// OSM maps separate carriageways here. Their spacing changes from a narrow
// central reservation to a tram corridor. Infer the two *inner* edges only
// where an opposing lane actually exists. These are scenic guardrails.
export const onBoulevard=(data,[w,one,id])=>one===1&&w>=7&&data.streets[id]==='бул. Панчо Владигеров'

export function boulevardRails(data,blocked,put){
 const lines=[]
 for(const road of data.roads){
  if(!onBoulevard(data,road))continue
  const [w,,, ...xy]=road
  for(let i=2;i<xy.length;i+=2){
   const x=xy[i-2],z=xy[i-1],u=xy[i]-x,v=xy[i+1]-z,len=Math.hypot(u,v)
   if(len>0)lines.push({x,z,len,dx:u/len,dz:v/len,half:w/2})
  }
 }
 function offset(l,t){
  const x=l.x+t*l.dx,z=l.z+t*l.dz
  let nearest=26,opposite
  for(const s of lines){
   if(s.dx*l.dx+s.dz*l.dz>-.93)continue
   const along=(x-s.x)*s.dx+(z-s.z)*s.dz
   if(along< -1.5||along>s.len+1.5)continue
   const gap=(s.x+s.dx*along-x)*l.dz-(s.z+s.dz*along-z)*l.dx
   if(gap>0&&gap<nearest){nearest=gap;opposite=s}
  }
  if(!opposite)return
  const width=nearest-l.half-opposite.half
  // One shared line on narrow medians. Leave the tram bed unobstructed
  // on the wide stretches, with a rail facing each direction of traffic.
  if(width< -1.45||width<5&&l.dz<0)return
  const d=width<5?l.half+width/2:l.half+.54
  return {x:x+l.dz*d,z:z-l.dx*d}
 }
 for(const l of lines){
  const n=Math.max(1,Math.round(l.len/2.5))
  let a=offset(l,0)
  for(let i=1;i<=n;i++){
   const b=offset(l,i*l.len/n)
   if(a&&b){
    const u=b.x-a.x,v=b.z-a.z,len=Math.hypot(u,v)
    if(len>=1.35&&len<=3.75&&u*l.dx+v*l.dz>len*.96&&
       !blocked(a.x,a.z)&&!blocked(b.x,b.z)&&!blocked(a.x+u/2,a.z+v/2))
     put(a.x,a.z,b.x,b.z)
   }
   a=b
  }
 }
}
