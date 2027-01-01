// OSM counts include both directions. Lane indices run left to right as
// viewed along the way. A turn:lanes:backward list faces the opposite way.
import {line,walk} from './world.js'

export function carriageway(data,road){
 const [width,one]=road
 const info=data.roadInfo?.get(road)
 const offset=data.metroLanes?.get(road)?.offset
 const count=offset!=null?1:info?.lanes||Math.max(2,Math.round(width/3.5))
 const split=one||count===1?0:info?.back??(count%2===0?count/2:null)
 const spacing=width/count
 const center=i=>offset??(i+.5-count/2)*spacing
 const boundary=k=>(k-count/2)*spacing
 const paint=info?.unmarked?1:count
 return {info,count,split,center,boundary,paint,spacing}
}

// Draw tapered lane arrows in road coordinates. The same paths are used
// in the street texture and the illustrated district view. One pair of
// offsets controls all branches of compound arrows.
export function turnPaint(row,layout,shape){
 const {count,info,center,spacing,split}=layout
 if(!info?.along&&!info?.against)return
 const path=[]
 for(let i=3;i<row.length;i+=2)path.push([row[i],row[i+1]])
 const route=line(path)
 if(route.length<7)return
 const paint='#eeeadaed'
 for(const dir of [1,-1]){
  const turns=dir>0?info.along:info.against
  if(!turns||turns.length>count)continue
  if(split!==null&&count>1&&turns.length!==(dir>0?count-split:split))continue
  const distance=Math.min(13,route.length*.52)
  for(const d of [distance,...(route.length>50?[34]:[])]){
   const anchor=route.sample(dir>0?route.length-d:d)
   for(const [j,flags] of turns.entries()){
    if(!flags)continue
    const index=dir>0?count-turns.length+j:turns.length-1-j
    const p=walk(anchor,anchor.yaw,0,center(index))
    const yaw=anchor.yaw+(dir<0?Math.PI:0)
    const xy=(...pairs)=>pairs.flatMap(([x,y])=>{
     const q=walk(p,yaw,y,x*Math.min(1,spacing*.32))
     return [q.x,q.z]
    })
    shape(xy([0,-2.16],[0,flags&2?1.26:-.43]),null,paint,.23,[],'butt')
    if(flags&2)shape(xy([0,2.38],[-.54,1.02],[0,1.25],[.54,1.02]),paint)
    for(const s of [-1,1])if(flags&(s>0?4:1)){
     shape(xy([0,-.52],[s*.27,-.036],[s*.7,.04]),null,paint,.24)
     shape(xy([s*1.28,.05],[s*.48,.6],[s*.62,.04],[s*.48,-.48]),paint)
    }
   }
  }
 }
}

export function paintCarriageway(data,road,shape){
  const [w,,, ...xy]=road
  const layout=carriageway(data,road)
  const offset=k=>{
   const path=[]
   for(let i=0;i<xy.length;i+=2){
    const a=Math.max(i-2,0),b=Math.min(xy.length-2,i+2),yaw=Math.atan2(xy[b]-xy[a],xy[b+1]-xy[a+1])
    const m=walk({x:xy[i],z:xy[i+1]},yaw,0,k)
    path.push(m.x,m.z)
   }
   return path
  }
  for(let j=0;j<layout.count;j++){
   const lane=layout.center(j)
   for(const dx of [-.78,.78])shape(offset(lane+dx),null,'#19213228',.48)
  }
  for(let j=1;j<layout.paint;j++){
   const center=j===layout.split
   const edge=layout.boundary(j)
   if(center&&w>=12){
    for(const side of [-.14,.14])shape(offset(edge+side),null,'#fff5debe',.155,[],'butt')
   }else shape(offset(edge),null,center?'#f4eed764':'#f6f2ea65',center?.19:.16,[3.2,4.6],'butt')
  }
  if(w>9)for(const d of [-1,1])shape(offset(d*(w/2-.34)),null,'#dedace54',.15)
  turnPaint(road,layout,shape)
}
