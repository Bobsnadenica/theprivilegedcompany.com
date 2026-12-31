// Real browser inputs. Use SITE=https://www.theprivilegedcompany.com after deployment.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:5393'

async function verify(browser,touch){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1000,height:640},hasTouch:touch,isMobile:touch})
 const errors=[]
 const snap=async label=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+label+'.png'})}
 const click=selector=>page.locator(selector)[touch?'tap':'click']()
 const line=async words=>page.getByRole('status').filter({hasText:words}).waitFor()
 page.setDefaultTimeout(75000)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/lyulin/'))errors.push(r.status()+' '+r.url())})
 page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|GL_INVALID|THREE/i.test(m.text()))errors.push(m.text())})
 try{
  await page.goto(site+(touch?'/dev/lyulin/':'/share/lyulin/'),{waitUntil:'domcontentloaded'})
  await click('#play:enabled')
  await click('#beginLife')
  await page.waitForSelector('#snap:visible')
  assert.equal(await page.innerText('#task'),'Метро · Люлин')
  assert.equal(await page.isVisible('#lastShot'),false)
  await snap(touch?'arrival-phone':'arrival')
  if(touch){
   await click('#snap')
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
   await line('забавен каданс')
   const saved=page.waitForEvent('download')
   await click('#lastShot')
   const file=await saved
   assert.match(file.suggestedFilename(),/^lyulin-\d+\.jpg$/)
   if(process.env.SHOTS)await file.saveAs(process.env.SHOTS+'/street.jpg')
   assert.equal(await file.failure(),null)
   await page.waitForSelector('#snap:visible')
   await click('#snap')
   await page.waitForSelector('#snap:visible')
   assert.equal(await page.isVisible('#dialogue'),false)
  }else{
   await page.keyboard.down('w');await page.keyboard.down('a')
   await page.waitForSelector('#action.lift-wipers:visible,body[data-story]')
   await page.keyboard.up('w');await page.keyboard.up('a')
   if(await page.isVisible('#action.lift-wipers'))await page.keyboard.press('e')
   await line('НЯМАШ ПРАВО ДА МИ ПИПАШ КОЛАТА УЕ')
   await line('ПОСЕГАТЕЛСТВО НАД ЛИЧНА СОБСТВЕНОСТ')
   await snap('owner')
   await line('ЩЕ ТЕ ОСЪДЯ')
   await line('на лизинг')
   await page.waitForSelector('#snap:visible')
   await page.keyboard.press('k')
   await page.waitForSelector('#lastShot canvas')
  }
  assert.equal(await page.getAttribute('body','data-ride'),'foot')
  assert.equal(await page.isVisible('#pursuit'),false)
  assert.equal(await page.evaluate(()=>document.querySelector('#city').getContext('webgl2').getError()),0)
  assert.deepEqual(errors,[])
  console.log(site,touch?'touch · spectator, kick, local JPEG, cooldown':'keyboard · curb car, owner, bystander and photo OK')
 }finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await verify(b,false);await verify(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
