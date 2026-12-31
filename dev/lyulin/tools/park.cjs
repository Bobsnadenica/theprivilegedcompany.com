// Exercise public controls with an unmodified application and a real WebGL context.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=(process.env.SITE||'http://127.0.0.1:5393')+'/share/lyulin/'
async function tour(browser,touch){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1180,height:710},isMobile:touch,hasTouch:touch})
 const errors=[]
 const click=s=>touch?page.tap(s):page.click(s)
 const shot=async n=>{if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+'/'+n+(touch?'-phone':'')+'.png'})}
 page.setDefaultTimeout(46000)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|GL_INVALID/i.test(m.text()))errors.push(m.text().slice(-300))})
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/dev/lyulin/'))errors.push(r.status()+' '+r.url())})
 try{
  await page.goto(url+(touch?'':'?place=west-park'))
  if(touch){
   await click('#shops')
   await click('[data-brand="Западен парк"]')
   await page.selectOption('#category','park')
   assert.equal(await page.locator('[data-visit]').count(),6)
   await click('[data-visit="west-park"]')
  }
  await page.waitForSelector('body[data-ride=foot] #action:has-text("спринт")')
  assert.equal(await page.isVisible('#receipt'),false)
  await shot('bridge')
  if(touch)await click('#action')
  else await page.keyboard.press('Enter')
  await page.waitForSelector('#task:has-text("1/8")')
  const session=await page.context().newCDPSession(page)
  if(touch){
   const b=await page.locator('#stick').boundingBox()
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+5}]})
  }else{
   await page.keyboard.down('Shift')
   await page.keyboard.down('w')
  }
  await page.waitForSelector('#task:has-text("2/8")')
  if(touch)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  else{await page.keyboard.up('w');await page.keyboard.up('Shift')}
  await click('#atlas')
  await page.waitForSelector('#parkToggle:has-text("Само Люлин")')
  await click('#parkToggle')
  await click('#parkToggle')
  await page.fill('#findPlace','фонтаните')
  await click('#matches button:has-text("Фонтаните")')
  await page.waitForSelector('#task:has-text("Фонтаните")')
  assert.equal(new URL(page.url()).searchParams.get('place'),'park-fountains')
  await shot('fountains')
  await click('#atlas')
  const chart=page.locator('#atlasMap')
  await chart.scrollIntoViewIfNeeded()
  const b=await chart.boundingBox()
  const x=b.x+b.width*(930.5+2240)/5850,y=b.y+b.height*(2058+2000)/4680
  if(touch)await page.touchscreen.tap(x,y)
  else await page.mouse.click(x,y)
  await page.waitForSelector('#task:has-text("Горска пътека")')
  assert.equal(new URL(page.url()).searchParams.get('place'),'park-forest')
  await shot('woods')
  await click('#radar')
  await click('#gateJump')
  await page.waitForSelector('#action:has-text("спринт")')
  assert.equal(await page.evaluate(()=>document.querySelector('#city').getContext('webgl2').getError()),0)
  assert.deepEqual(errors,[])
  console.log(touch?'Touch':'Keyboard','Gate, crossing, checkpoint, fountains, forest, map, return OK')
 }catch(e){
  console.log(errors,await page.textContent('#task'),await page.textContent('#aim'))
  await shot('fail')
  throw e
 }finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await tour(b,false);await tour(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
