// One bit per 5.5 m square. Jitter is derived from the cell, so the survey
// clearances checked offline and the placement in WebGL agree exactly.
export const spacing=5.5
export function sapling(i,cols,left,top){
 const seed=Math.imul(i+1,0x9e3779b1)
 const h=Math.imul(seed^(seed>>>16),0x85ebca6b)>>>0
 return [left+(i%cols+.14+.72*(h&65535)/65536)*spacing,
         top+(Math.floor(i/cols)+.14+.72*(h>>>16)/65536)*spacing]
}

// Look up just the visible squares or the ones intersecting a collision
// probe. Keep the 82k trees as a single bitset, not persistent JS objects.
export function planting(park,layer){
 if(layer?.timestamp!==park.timestamp||layer?.spacing!==spacing)return
 const {cols,left,top,mask}=layer,bits=atob(mask)
 const rows=Math.floor(bits.length*8/cols)
 function each(x,z,radius,visit){
  const u=Math.max(0,Math.floor((x-radius-left)/spacing))
  const v=Math.min(cols-1,Math.floor((x+radius-left)/spacing))
  const end=Math.min(rows-1,Math.floor((z+radius-top)/spacing))
  if(u>v)return
  for(let row=Math.max(0,Math.floor((z-radius-top)/spacing));row<=end;row++){
   for(let i=row*cols+u,last=row*cols+v;i<=last;i++){
    if(!(bits.charCodeAt(i>>3)&(1<<(i&7))))continue
    const [a,b]=sapling(i,cols,left,top)
    const d2=(a-x)**2+(b-z)**2
    if(d2<=radius*radius)visit(a,b,i,d2)
   }
  }
 }
 function hit(x,z,r,ignore){
  let nearest=null
  each(x,z,r+.29,(a,b,i,d2)=>{
   const d=Math.sqrt(d2),depth=r+.29-d
   if(depth<=0||depth<=(nearest?.depth||0))return
   const segment={a,b,c:a,d:b,radius:.29,kind:'tree'}
   if(!ignore?.(segment))nearest={x:a,z:b,d,depth,kind:'tree',segment}
  })
  return nearest
 }
 return {each,hit}
}
