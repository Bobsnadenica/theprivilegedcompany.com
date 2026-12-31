// Exercise the real game controls and canvas, including simultaneous steering
// and stunts on touch. No movement or quest state is injected into the game.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=(process.env.SITE||'http://127.0.0.1:5189')+'/share/lyulin/'
async function tour(browser,touch){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1216,height:746},hasTouch:touch,isMobile:touch})
 const errors=[]
 const click=s=>page.locator(s)[touch?'tap':'click']()
 const show=s=>page.waitForSelector(s+':visible')
 const snap=async n=>{if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+'/'+n+(touch?'-phone':'')+'.png'})}
 const kb=page.keyboard
 const cdp=await page.context().newCDPSession(page)
 const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 const point=async(s,id,edge=false)=>{
  const {x,y,width,height}=await page.locator(s).boundingBox()
  return {x:x+width/2,y:y+(edge?6:height/2),id}
 }
 page.setDefaultTimeout(62000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error'&&/NaN|WebGL|shader|GL_INVALID|THREE/i.test(e.text()))errors.push(e.text().slice(0,200))})
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/lyulin/'))errors.push(r.url())})
 const mount=()=>touch?click('#bmx'):kb.press('e')
 const checkControls=async(...extra)=>{
  const covered=await page.evaluate(ids=>ids.filter(id=>{
   const el=document.getElementById(id)
   const {x,y,width,height}=el.getBoundingClientRect()
   return !el.contains(document.elementFromPoint(x+width/2,y+height/2))
  }),['bmx','mute','radar','atlas','stick','jump',...extra])
  assert.deepEqual(covered,[],'Covered controls at '+page.viewportSize().width+'px: '+covered)
 }
 try{
  await page.goto(url+'?place=west-park')
  await show('#bmx')
  assert.equal(await page.getAttribute('#bmx','aria-keyshortcuts'),'E')
  if(touch)await checkControls('snap')
  await snap('bike-stand')
  await mount()
  await show('body[data-bike] #ring')
  assert.equal(await page.isVisible('#snap'),false)
  assert.equal(await page.isVisible('#punch'),false)
  await snap('bmx')
  if(touch){
   await checkControls('ring','wheelie','action')
   await click('#ring')
   await click('#action')
  }else{
   await kb.press('h')
   await kb.press('Enter')
  }
  await show('#task:has-text("BMX 1/8")')
  const go=touch&&await point('#stick',1,true)
  if(touch)await send('touchStart',go)
  else await kb.down('w')
  await page.waitForFunction(()=>parseInt(document.querySelector('#speed').innerText)>13)
  const wheelie=touch&&await point('#wheelie',2)
  if(touch)await send('touchStart',go,wheelie)
  else await kb.down('g')
  await show('#wear:has-text("м")')
  await page.waitForFunction(()=>parseFloat(document.querySelector('#wear').innerText)>3)
  await snap('rear-wheel')
  // Release the stunt finger by ID. Releasing the stick here lets
  // the bike coast to a stop with the wheelie still pressed.
  if(touch)await send('touchEnd',wheelie)
  else await kb.up('g')
  await show('#message:has-text("Задна гума")')
  if(touch){
   const jump=await point('#jump',3)
   await send('touchStart',go,jump)
   await send('touchEnd',jump)
  }else await kb.press('Space')
  await show('#message:has-text("Скок")')
  await show('#task:has-text("BMX 2/8")')
  if(touch)await send('touchEnd')
  else await kb.up('w')
  await mount()
  await show('body:not([data-bike]) #bmx')
  await show('#message:has-text("прекъснат")')
  await snap('parked')
  await mount()
  await show('body[data-bike] #ring')
  await click('#pause')
  await click('.parkBests summary')
  const text=await page.textContent('.parkBests')
  assert.equal((text.match(/\d+,\d м/g)||[]).length,2)
  await click('#close')
  await show('body[data-bike] #ring')
  if(touch)for(const [width,height] of [[844,390],[568,320]]){
   await page.setViewportSize({width,height})
   await checkControls('ring','wheelie')
   await snap('bmx-landscape-'+width)
   await click('#ring')
   await mount()
   await show('body:not([data-bike]) #bmx')
   await checkControls('snap')
   await mount()
   await show('body[data-bike] #ring')
  }
  assert.equal(await page.evaluate(()=>document.querySelector('#city').getContext('webgl2').getError()),0)
  assert.deepEqual(errors,[])
  console.log(touch?'Touch':'Keyboard','BMX, wheelie, jump, crossing, dismount, remount, records OK')
 }catch(e){
  console.log(errors,await page.textContent('#task'),await page.textContent('#message'),await page.textContent('#clock'))
  await snap('bike-failure')
  throw e
 }finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await tour(b,false);await tour(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
