import {dist,walk} from './world.js'

// Inverse of the local, latitude-scaled Mercator projection in isometric.py.
// Both the position and heading belong to the game. No device location is used.
export function locationAt([lat,lon],point,yaw){
 const rad=Math.PI/180,scale=6378137*Math.cos(lat*rad)
 return {
  lat:Math.atan(Math.sinh(Math.asinh(Math.tan(lat*rad))-point.z/scale))/rad,
  lon:lon+point.x/(scale*rad),
  heading:((180-yaw/rad)%360+360)%360
 }
}
export function streetView(origin,point,yaw){
 const p=locationAt(origin,point,yaw)
 const url=new URL('https://www.google.com/maps/@')
 url.search=new URLSearchParams({api:'1',map_action:'pano',viewpoint:p.lat.toFixed(6)+','+p.lon.toFixed(6),heading:p.heading.toFixed(1),pitch:'0',fov:'82'})
 return url.href
}

const normalize=s=>s.toLocaleLowerCase().replace(/[\s.„“'"-]+/g,' ').trim()
export function makeIndex(city){
 const data=city.data
 const entries=[]
 function add(point,en,bg,extra=''){
  if(!city.inside(point,3))return
  entries.push({point,en,bg,terms:normalize([en,bg,extra].join(' '))})
 }
 const streets=new Map()
 for(const [w,,, ...xy] of data.roads){
  if(w<4.5)continue
  for(let i=2;i<xy.length;i+=2){
   const x=(xy[i-2]+xy[i])/2,z=(xy[i-1]+xy[i+1])/2
   if(!city.inside({x,z},8))continue
   const len=Math.hypot(xy[i]-xy[i-2],xy[i+1]-xy[i-1])
   const road=city.street(x,z)
   if(!road.name||road.d>1||len<=(streets.get(road.name)?.len||0))continue
   streets.set(road.name,{x,z,len,en:road.en})
  }
 }
 for(const [name,r] of streets)add({x:r.x,z:r.z},r.en||name,name)
 const seen=new Set()
 for(const [i,f] of Object.entries(data.facts)){
  if(!f.ref||seen.has(f.ref))continue
  const block=data.blocks[i]
  const at={x:block[3],z:block[4]}
  if(!city.inside(at,5))continue
  seen.add(f.ref)
  // Place the destination outside the building, beside its closest mapped access road.
  const sides=[]
  for(let j=3;j<block.length;j+=2){
   const r=city.street(block[j],block[j+1])
   if(r.d<35&&city.inside(r,5))sides.push(r)
  }
  sides.sort((a,b)=>a.d-b.d)
  const r=sides[0]
  add(r?{x:r.x,z:r.z}:city.clear(at,2),'Block '+f.ref,'Бл. '+f.ref,'блок '+f.ref)
 }
 for(const [x,z,name] of data.metro){
  const at={x,z}
  const entrances=data.entrances.map(([x,z])=>({x,z})).sort((a,b)=>dist(a,at)-dist(b,at))
  add(entrances[0],(name==='Люлин'?'Lyulin':'Zapaden Park')+' metro','Метростанция „'+name+'“')
 }
 for(const [x,z,name,type] of data.places)add({x,z},type==='townhall'?'Lyulin district hall':'Lyulin library',name,type==='townhall'?'община':'библиотека')
 for(const t of city.stops)add(walk(t,t.yaw,0,-3.3),'Tram 8 · '+t.name,'Трамвай 8 · '+t.name)
 return query=>{
  const words=normalize(query).split(' ').filter(Boolean)
  if(!words.length)return []
  const score=e=>words.reduce((sum,w)=>sum+Number(e.terms.split(' ').includes(w)),0)
  return entries.filter(e=>words.every(w=>e.terms.includes(w))).sort((a,b)=>score(b)-score(a))
 }
}
export function satellite(origin,point){
 const p=locationAt(origin,point,0)
 const url=new URL('https://www.google.com/maps/@')
 url.search=new URLSearchParams({api:'1',map_action:'map',center:p.lat.toFixed(6)+','+p.lon.toFixed(6),zoom:'19',basemap:'satellite'})
 return url.href
}
