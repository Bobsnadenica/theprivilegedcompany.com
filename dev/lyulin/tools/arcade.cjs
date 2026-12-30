// Follow the centre line from Lyulin, read the metro file, stop for coffee,
// take the yellow branch to the exit hall and inspect a game-only stair.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=(process.env.SITE||'http://127.0.0.1:5189')+'/share/lyulin/'
async function play(browser,touch){
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1120,height:690},
  isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'})
 const errors=[]
 const click=s=>touch?p.tap(s):p.click(s)
 p.setDefaultTimeout(75000)
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('response',r=>{if(r.status()>=400&&r.url().includes('/dev/lyulin/'))errors.push(r.url())})
 const snap=id=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+(touch?'phone-':'desktop-')+id+'.png'}):null
 const approach=async text=>{
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  await p.waitForSelector('#action:visible:has-text("'+text+'")')
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
  await click('#action')
 }
 try{
  await p.goto(url)
  await click('#play:enabled')
  await click('#beginLife')
  await p.waitForSelector('body[data-metro-door]')
  await approach('Прочети за метрото')
  await p.waitForSelector('#heading:has-text("Разширение на метрото")')
  await click('#close')
  await approach('Вземи кафе')
  await p.waitForSelector('#message.on:has-text("Късо кафе")')
  await snap('coffee')
  await p.keyboard.down('w')
  await p.waitForFunction(()=>parseInt(document.querySelector('#task').textContent.split(' · ').pop())<=48)
  await p.keyboard.up('w')
  await snap('fork')
  await p.keyboard.down('a')
  await p.waitForSelector('body[data-ride=metro]')
  await p.keyboard.up('a')
  await p.waitForSelector('#stationInfo:has-text("разклона")')
  await snap('lobby')
  await click('#exits')
  assert.equal(await p.locator('.metro-option').count(),8)
  await click('#close')
  await click('#train')
  await click('button.metro-option:has-text("Сливница")')
  await p.waitForSelector('#stationName:has-text("Сливница")')
  await click('#exits')
  assert.equal(await p.locator('.metro-option').count(),8)
  assert.equal(await p.locator('.metro-option[data-model]').count(),2)
  await snap('stairs')
  await click('button[data-model="slivnitsa-1"]')
  await p.waitForSelector('body[data-ride=foot] #action:has-text("Към перона")')
  assert.ok(!new URL(p.url()).searchParams.has('point'))
  await p.keyboard.down('w')
  await p.waitForSelector('body[data-passage]')
  await p.keyboard.up('w')
  assert.match(await p.textContent('#task'),/№2/)
  assert.deepEqual(errors,[])
  console.log(touch?'Touch':'Desktop','metro file, kiosk, exit hall and modeled stairs OK')
 }catch(e){
  console.log(p.url(),errors,await p.textContent('#task'),await p.textContent('#action'))
  await snap('arcade-error')
  throw e
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{for(const touch of [false,true])await play(b,touch)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
