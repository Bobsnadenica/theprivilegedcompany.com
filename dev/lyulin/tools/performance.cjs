// Compare the actual public controls in isolated browser contexts. Counters
// include the main pass, shadows, rain mirror and postprocessing. No game
// state, physics or random seeds are overridden. CPU throttling is optional.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {SITE='http://127.0.0.1:5393',BASELINE,DEVICE='desktop',CPU='1',RAIN='0',DURATION='4500',RUNS='1'}=process.env
const touch=DEVICE==='phone'
const tests=(process.env.TESTS||'block-915,lane-slivnitsa,park-fountains,drive').split(',')
async function run(browser,site,test,round){
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1440,height:900},
  deviceScaleFactor:touch?3:2,hasTouch:touch,isMobile:touch})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|GL_INVALID|THREE/i.test(m.text()))errors.push(m.text())})
 const drive=test==='drive'
 try{
  await p.addInitScript(rain=>{
   localStorage.setItem('lyulin.rain',rain?'on':'off')
   localStorage.setItem('lyulin.silent','1')
   let draws=0,triangles=0,record=false
   const gl=WebGL2RenderingContext.prototype
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const original=gl[name],index=name.includes('Arrays')?2:1,instanced=name.endsWith('Instanced')
    gl[name]=function(...args){
     if(record&&args[0]===this.TRIANGLES){
      draws++
      triangles+=args[index]*(instanced?args.at(-1):1)/3
     }
     return original.apply(this,args)
    }
   }
   window.collect=duration=>new Promise(resolve=>{
    let last,start
    const frames=[]
    function sample(now){
     if(last!==undefined)frames.push([now-last,draws,triangles])
     else start=now
     last=now;draws=triangles=0
     record=now-start<duration
     if(record)requestAnimationFrame(sample)
     else resolve(frames)
    }
    requestAnimationFrame(sample)
   })
  },RAIN==='1')
  await p.goto(site+'/share/lyulin/?lang=bg&place='+(drive?'block-915':test))
  await p.waitForSelector('body[data-ride=foot] #hud:visible')
  if(drive){
   await p.click('#pause')
   await p.click('[data-do=home]')
   await p.waitForSelector('body[data-ride=foot] #action:visible')
   await p.keyboard.press('e')
   await p.waitForSelector('body[data-ride=van]')
  }
  if(+CPU>1){
   const session=await p.context().newCDPSession(p)
   await session.send('Emulation.setCPUThrottlingRate',{rate:+CPU})
  }
  await p.waitForTimeout(3000)
  const key=drive?'ArrowUp':test==='park-fountains'?'w':'a'
  await p.keyboard.down(key)
  const frames=await p.evaluate(ms=>window.collect(ms),+DURATION)
  await p.keyboard.up(key)
  if(drive)assert.ok(parseInt(await p.textContent('#speed'))>0,'Expected a moving van')
  const times=frames.map(f=>f[0]).sort((a,b)=>a-b)
  const mean=i=>frames.reduce((n,f)=>n+f[i],0)/frames.length
  assert.ok(frames.length>4&&mean(2)>1000)
  assert.deepEqual(errors,[])
  const stats={round,site,test,device:DEVICE,cpu:+CPU,rain:RAIN==='1',frames:frames.length,
   fps:+(1000/mean(0)).toFixed(1),p95ms:+times[Math.floor(times.length*.95)].toFixed(1),
   worstMs:+times.at(-1).toFixed(1),over50ms:times.filter(x=>x>50.5).length,
   draws:Math.round(mean(1)),triangles:Math.round(mean(2))}
  console.log(JSON.stringify(stats))
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const hosts=BASELINE?[BASELINE,SITE]:[SITE]
  for(let i=1;i<=+RUNS;i++){
   for(const test of tests)for(const site of hosts)await run(b,site,test,i)
   hosts.reverse()
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
