// Real browser inputs. Use SITE=https://www.theprivilegedcompany.com after deployment.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:5393'

async function verify(browser,touch){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1000,height:640},hasTouch:touch,isMobile:touch})
 // This flow exercises the loud, filming owner. Calm and unseen lifts are
 // covered independently without altering gameplay probabilities.
 await page.route(/\/street-stories\.js(?:\?|$)/,async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text()).replace('const roll=this.random()', 'const roll=.99').replace('1-this.random())*scripts.length','1-.99)*scripts.length')})
 })
 const errors=[]
 const snap=async label=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+label+'.png'})}
 const click=selector=>page.locator(selector)[touch?'tap':'click']()
 const blade='#action.lift-wipers:visible, #otherWipers:visible'
 const parking='#snap.pedal:visible'
 const promoURL='https://www.dalisipedal.com/'
 const externalRequests=[]
 page.on('request',req=>{if(req.url().startsWith(promoURL))externalRequests.push(req.method())})
 async function parkingPhoto(){
  assert.equal(await page.getAttribute(parking,'aria-label'),'Снимай за ПЕДАЛ')
  if(touch)await click(parking)
  else await page.keyboard.press('x')
  await page.waitForSelector('#lastShot canvas[data-pedal="1"]')
  assert.match(await page.innerText('#pedalSaved'),/www\.dalisipedal\.com/)
  const saved=page.waitForEvent('download')
  await click('#lastShot')
  const file=await saved
  assert.match(file.suggestedFilename(),/^lyulin-pedal-\d+\.jpg$/)
  if(process.env.SHOTS)await file.saveAs(process.env.SHOTS+'/pedal-'+(touch?'phone':'web')+'.jpg')
  assert.equal(await file.failure(),null)
  await page.waitForSelector(parking)
  if(touch)await click('#handset')
  else await page.keyboard.press('y')
  await click('[data-app="photos"]')
  await page.waitForSelector('.nd .nd-pedal')
  assert.equal(await page.getAttribute('.nd a[target="_blank"]','href'),promoURL)
  assert.ok(await page.isVisible('.nd a[download="lyulin-pedal-0.jpg"]'))
  const shot=await page.evaluate(()=>JSON.parse(localStorage.getItem('lyulin.newsdesk.1')).album[0])
  assert.ok(shot.pedal&&!shot.site&&!shot.task)
  await snap(touch?'album-phone':'album-web')
  assert.deepEqual(externalRequests,[])
 }
 const line=async words=>page.getByRole('status').filter({hasText:words}).waitFor()
 page.setDefaultTimeout(75000)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/lyulin/'))errors.push(r.status()+' '+r.url())})
 page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|GL_INVALID|THREE/i.test(m.text()))errors.push(m.text())})
 try{
  await page.goto(site+(touch?'/dev/lyulin/':'/share/lyulin/')+'?place=metro-Lyulin',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#snap:visible')
  assert.equal(await page.innerText('#task'),'Метро · Люлин · Изход 1')
  assert.equal(await page.isVisible('#lastShot'),false)
  await snap(touch?'arrival-phone':'arrival')
  if(touch){
   // Use actual touch events on the joystick to reach a parked vehicle.
   const session=await page.context().newCDPSession(page)
   const box=await page.locator('#stick').boundingBox()
   const point={x:box.x+box.width/2,y:box.y+box.height/2}
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
   try{
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x-21,y:point.y-21}]})
    await page.waitForSelector(blade,{timeout:24000})
   }finally{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   assert.ok(await page.isVisible('#takeCar'))
   assert.ok(await page.isVisible(parking))
   await snap('wiper-choice')
   await click(blade)
   await line('НЯМАШ ПРАВО ДА МИ ПИПАШ КОЛАТА УЕ')
   await page.getByRole('button',{name:/Свали чистачките/}).waitFor()
   await snap('wiper-lifted')
   await click(blade)
   await page.getByRole('button',{name:/Вдигни чистачките/}).waitFor()
   assert.equal(await page.getAttribute('body','data-ride'),'foot')
   await parkingPhoto()
   await page.reload({waitUntil:'domcontentloaded'})
   await page.waitForSelector('#snap:visible')
   // The ordinary camera remains available from the phone even at a parked car.
   await click('#handset')
   await click('[data-app="photos"]')
   await page.getByRole('button',{name:'Снимай',exact:true}).tap()
   await line('Кво снимаш бе, папарак')
   await page.waitForSelector('#lastShot canvas')
   await snap('paparazzi')
   await line('самолетен режим')
   assert.equal(await page.isVisible('#takeCar'),false)
   const overlaps=await page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect()
    return box('#dialogue').top<box('#job').bottom||box('#dialogue').right>box('#mute').left
   })
   assert.equal(overlaps,false)
   assert.match(await page.innerText('#dialogue'),/Дядо Гошо/i)
   const saved=page.waitForEvent('download')
   await click('#lastShot')
   const file=await saved
   assert.match(file.suggestedFilename(),/^lyulin-\d+\.jpg$/)
   if(process.env.SHOTS)await file.saveAs(process.env.SHOTS+'/street.jpg')
   assert.equal(await file.failure(),null)
   await page.waitForSelector('#snap:visible')
   await click(parking)
   await page.waitForSelector('#lastShot canvas[data-pedal="1"]')
   await page.waitForSelector('#snap:visible')
   assert.equal(await page.isVisible('#dialogue'),false)
  }else{
   await page.keyboard.down('w');await page.keyboard.down('a')
   await page.waitForSelector(blade+',body[data-story]')
   await page.keyboard.up('w');await page.keyboard.up('a')
   if(await page.isVisible(blade))await page.keyboard.press('z')
   await line('НЯМАШ ПРАВО ДА МИ ПИПАШ КОЛАТА УЕ')
   await line('ПОСЕГАТЕЛСТВО НАД ЛИЧНА СОБСТВЕНОСТ')
   await snap('owner')
   await line('ЩЕ ТЕ ОСЪДЯ')
   await line('правата')
   await page.waitForSelector('#snap:visible')
   await page.getByRole('button',{name:/Свали чистачките/}).waitFor()
   await page.keyboard.press('z')
   await page.getByRole('button',{name:/Вдигни чистачките/}).waitFor()
   assert.equal(await page.isVisible('#dialogue'),false)
   await parkingPhoto()
  }
  assert.equal(await page.getAttribute('body','data-ride'),'foot')
  assert.equal(await page.isVisible('#pursuit'),false)
  assert.equal(await page.evaluate(()=>document.querySelector('#city').getContext('webgl2').getError()),0)
  assert.deepEqual(errors,[])
  console.log(site,touch?'touch · wipers, PEDAL, album, kick, local JPEG, cooldown':'keyboard · curb car, owner, PEDAL, album, local JPEG OK')
 }finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await verify(b,false);await verify(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
