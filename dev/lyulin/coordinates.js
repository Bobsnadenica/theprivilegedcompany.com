export const mapping=(point,origin)=>{
 const [lat,lon]=point,rad=Math.PI/180,scale=6378137*Math.cos(origin[0]*rad)
 const merc=a=>Math.asinh(Math.tan(a*rad))
 return {x:(lon-origin[1])*rad*scale,z:(merc(origin[0])-merc(lat))*scale}
}
