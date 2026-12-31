// Follow the centre line from Lyulin, read the metro file, stop for coffee,
// board a train and walk from the far platform to a game-only stair.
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
  await p.goto(url+'?place=metro-Lyulin')
  await p.waitForSelector('body[data-metro-door]')
  await approach('Прочети за метрото')
  await p.waitForSelector('#heading:has-text("Разширение на метрото")')
  await click('#close')
  await approach('Вземи кафе')
  await p.waitForSelector('#message.on:has-text("Късо кафе")')
  await snap('coffee')
  await p.keyboard.down('w')
  await p.waitForFunction(()=>document.body.hasAttribute('data-junction'))
  await p.keyboard.up('w')
  await snap('fork')
  await p.keyboard.down('d')
  await p.waitForSelector('body[data-ride=metro]')
  await p.keyboard.up('d')
  await p.keyboard.down('w')
  await p.waitForSelector('#train:visible')
  await p.keyboard.up('w')
  await p.waitForSelector('#stationInfo:has-text("Западен парк")')
  await snap('island')
  assert.equal(await p.locator('#exits').count(),0)
  await click('#train')
  await click('button.metro-option:has-text("Сливница")')
  await p.waitForSelector('#stationName:has-text("Сливница")')
  await p.waitForSelector('#train:visible')
  await snap('stairs')
  // Hold a single real pointer on the stick when changing scenes.
  const pad=await p.locator('#stick').boundingBox()
  const cdp=touch?await p.context().newCDPSession(p):null
  const touchPad=(type,x=0,y=0)=>cdp.send('Input.dispatchTouchEvent',{
   type,touchPoints:type==='touchEnd'?[]:[{x:pad.x+pad.width/2+x,y:pad.y+pad.height/2+y,id:1}]
  })
  if(touch)await touchPad('touchStart',0,-44)
  else{await p.keyboard.down('Shift');await p.keyboard.down('w')}
  await p.waitForSelector('body[data-passage=crossing]')
  await p.waitForSelector('body[data-passage=link]')
  await p.waitForFunction(()=>document.body.hasAttribute('data-junction'))
  await snap('connector')
  await p.waitForSelector('body[data-passage=crossing]')
  if(touch)await touchPad('touchEnd')
  else await p.keyboard.up('w')
  await snap('split')
  if(touch)await touchPad('touchStart',-44,0)
  else await p.keyboard.down('a')
  await p.waitForSelector('body[data-passage] #task:has-text("№1")')
  await p.waitForSelector('body[data-metro-door]:not([data-passage])')
  if(touch)await touchPad('touchEnd')
  else{await p.keyboard.up('a');await p.keyboard.up('Shift')}
  assert.ok(!new URL(p.url()).searchParams.has('point'))
  assert.deepEqual(errors,[])
  console.log(touch?'Touch':'Desktop','metro file, kiosk, platform, connector and modeled stairs OK')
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
