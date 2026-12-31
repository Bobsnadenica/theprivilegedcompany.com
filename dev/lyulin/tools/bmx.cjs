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
 const mount=()=>touch?click('#bmx'):kb.press('z')
 try{
  await page.goto(url+'?place=west-park')
  await show('#bmx')
  await snap('bike-stand')
  await mount()
  await show('body[data-bike] #ring')
  assert.equal(await page.isVisible('#snap'),false)
  assert.equal(await page.isVisible('#punch'),false)
  await snap('bmx')
  if(touch){
   await click('#ring')
   await click('#action')
  }else{
   await kb.press('h')
   await kb.press('e')
  }
  await show('#task:has-text("BMX 1/8")')
  const go=touch&&await point('#stick',1,true)
  if(touch)await send('touchStart',go)
  else await kb.down('w')
  await page.waitForFunction(()=>parseInt(document.querySelector('#speed').innerText)>13)
  if(touch)await send('touchStart',go,await point('#wheelie',2))
  else await kb.down('g')
  await show('#wear:has-text("м")')
  await page.waitForFunction(()=>parseFloat(document.querySelector('#wear').innerText)>3)
  await snap('rear-wheel')
  if(touch)await send('touchEnd',go)
  else await kb.up('g')
  await show('#message:has-text("Задна гума")')
  if(touch){
   await send('touchStart',go,await point('#jump',3))
   await send('touchEnd',go)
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
