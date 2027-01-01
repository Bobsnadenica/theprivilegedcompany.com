// A 60 Hz clock reports both 16.6 and 16.7 ms. Allow sub-millisecond
// rounding at each boundary, otherwise a normal frame simulates traffic
// twice. Always integrate the entire frame, subdividing genuine long steps.
export function simulationSteps(dt){
 return Math.max(1,Math.ceil(dt*60-.03))
}

// Only scale the WebGL canvas. Text, controls and the map keep their CSS size.
export function renderRatio(width,height,dpr,portable,quality,level){
 // Keep small, high-density screens legible while bounding fill cost on tablets.
 const cap=portable?(quality==='light'?540000:quality==='auto'?960000:1880000):
  quality==='auto'?1820000:quality==='high'?3456000:2080000
 const maxRatio=portable?(quality==='light'?1.35:quality==='auto'?1.85:2.5):2
 const scale=quality==='light'?.85:quality==='auto'?(portable?[1,.84,.71,.61]:[1,.84,.72,.72])[level]:1
 return scale*Math.min(dpr||1,maxRatio,Math.sqrt(cap/(width*height)))
}

// Rooms render directly to the screen. A slow street frame should not
// permanently turn the apartment and the metro into a magnified thumbnail.
export function interiorRatio(w,h,dpr,portable,quality,level){
 if(quality==='light')return renderRatio(w,h,dpr,portable,quality,0)
 const high=quality==='high'
 const cap=portable?(high?3200000:1680000):(high?4900000:3100000)
 const ratio=Math.min(Math.max(dpr||1,portable?1.75:1.15),high?3:2.25,Math.sqrt(cap/(w*h)))
 return high?ratio:Math.max(renderRatio(w,h,dpr,portable,quality,0),ratio*[1,.85,.74,.66][level])
}

// Ignore isolated stalls (shader compilation, entering a new block). Respond
// to sustained slow frames in seconds, even on a phone running at 12 FPS.
export function frameBudget(){
 let elapsed=0,frames=0,slow=0,level=0,headroom=0,grace=0,backoff=0
 function reset(){
  elapsed=frames=slow=level=headroom=grace=backoff=0
 }
 function sample(dt){
  if(dt<=0||dt>.1)return
  elapsed+=dt
  frames++
  if(dt>1/42)slow++
  if(elapsed<.8||frames<8)return
  // At 60 Hz a missed refresh every fourth frame is already 48 fps.
  // A 45% threshold left that stutter in place indefinitely.
  const fps=frames/elapsed,limited=slow>frames*(level===2?.42:.14)
  elapsed=frames=slow=0
  // A shader warm-up or a busy junction must not keep the entire run
  // blurry. Recover a single step after four quiet windows. If the upgrade
  // was premature, back off before trying again to prevent oscillation.
  if(level===3||!limited||fps>=[54,50,32][level]){
   if(grace>0)grace--
   if(!level)return
   if(fps>=(level===3?48:57)&&!limited)headroom++
   else headroom=0
   if(headroom<4+backoff)return
   headroom=0
   grace=3
   return --level
  }
  if(grace)backoff=Math.min(32,backoff+8)
  headroom=grace=0
  level=fps<24?Math.min(3,level+2):level+1
  return level
 }
 return {reset,sample}
}

// Use real presentation intervals, independent of in-game slow motion.
// A new window starts when focus returns or the pause menu closes.
export function frameCounter(){
 let first,count=0
 function reset(){first=undefined;count=0}
 function sample(now){
  if(first===undefined){first=now;return}
  count++
  if(now-first<1000)return
  const result=Math.round(1000*count/(now-first))
  first=now;count=0
  return result
 }
 return {reset,sample}
}
