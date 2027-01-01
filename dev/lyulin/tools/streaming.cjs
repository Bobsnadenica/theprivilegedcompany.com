// Play through the public entry point and vary only the presentation clock.
// Check actual pixels before the compositor presents a street frame. No
// access to game state, test query strings or in-game debugging features.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:5393'

async function drive(browser){
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3})
 const errors=[]
 page.setDefaultTimeout(75000)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',m=>{if(/GL_INVALID|WebGL: too many errors/i.test(m.text())||m.type()==='error')errors.push(m.text().slice(0,600))})
 await page.addInitScript(()=>{
  localStorage.setItem('lyulin.silent','1')
  localStorage.setItem('lyulin.graphics','auto')
  const raf=window.requestAnimationFrame.bind(window)
  const viewport=WebGL2RenderingContext.prototype.viewport
  let clock=0,frame=0,sceneWidth=0,previous=0,run
  WebGL2RenderingContext.prototype.viewport=function(x,y,w,h){
   if(run&&this.canvas.id==='city'&&h>w&&w>this.drawingBufferWidth*.5&&w>sceneWidth&&this.getParameter(this.FRAMEBUFFER_BINDING))sceneWidth=w
   return viewport.call(this,x,y,w,h)
  }
  window.beginDrive=()=>new Promise(resolve=>{
   const gl=document.getElementById('city').getContext('webgl2')
   const rgb=new Uint8Array(4),samples=[]
   run=()=>{
    if((sceneWidth&&sceneWidth!==previous)||frame%24===0||gl.drawingBufferWidth!==samples.at(-1)?.display){
     const pixels=[.2,.5,.75].map(h=>{
      gl.readPixels(Math.floor(gl.drawingBufferWidth*.45),Math.floor(gl.drawingBufferHeight*h),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgb)
      return rgb[0]+rgb[1]+rgb[2]
     })
     samples.push({frame,sceneWidth,display:gl.drawingBufferWidth,pixels})
     if(sceneWidth)previous=sceneWidth
    }
    if(++frame===132){run=null;resolve(samples)}
   }
  })
  window.requestAnimationFrame=callback=>raf(now=>{
   if(callback.name!=='animate')return callback(now)
   if(!run){clock=clock?clock+1000/60:now;return callback(clock)}
   sceneWidth=0
   clock+=frame<45?1000/60:frame<96?50:1000/30
   callback(clock)
   run()
  })
 })
 await page.goto(site+'/share/lyulin/?lang=en&place=block-915')
 await page.waitForSelector('body[data-ride=foot] #hud:visible')
 await page.tap('#pause')
 await page.tap('[data-do=home]')
 await page.waitForSelector('body[data-ride=foot] #action:visible')
 await page.keyboard.press('e')
 await page.waitForSelector('body[data-ride=van]')
 await page.keyboard.down('ArrowUp')
 const samples=await page.evaluate(()=>Promise.race([
  window.beginDrive(),new Promise((_,reject)=>setTimeout(()=>reject(Error('No street frames')),65000))
 ]))
 await page.keyboard.up('ArrowUp')
 assert.ok(parseInt(await page.textContent('#speed'))>0,'Expected to be driving')
 assert.deepEqual(errors,[])
 const widths=new Set(samples.map(s=>s.sceneWidth).filter(Boolean))
 console.log('Scene widths',Array.from(widths),'display',samples[0]?.display,'samples',samples.length)
 assert.ok(widths.size>=2,'Expected automatic scaling')
 assert.deepEqual(samples.filter(s=>!s.pixels.some(Boolean)),[],'A frame went black')
 assert.equal(new Set(samples.map(s=>s.display)).size,1,'Display resized during driving')
 await page.close()
}

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await drive(browser)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})
