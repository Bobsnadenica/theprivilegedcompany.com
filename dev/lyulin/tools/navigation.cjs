// Follow a public-money mission with the published controls only.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:5393'

async function drive(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1400,height:824},
  hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1})
 const errors=[]
 page.setDefaultTimeout(45000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/lyulin/'))errors.push(r.url())})
 const tap=target=>mobile?page.tap(target):page.click(target)
 const action=()=>mobile?tap('#action'):page.keyboard.press('e')
 const visible=target=>page.waitForSelector(target+':visible')
 const snap=async label=>{
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+(mobile?'bg-':'en-')+label+'.png',scale:'css'})
 }
 async function verify(label){
  await visible('body[data-mission] #maneuver')
  assert.ok(!await page.isVisible('#aim'))
  const rect=await page.locator('#maneuver').boundingBox(),view=page.viewportSize()
  assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=view.width&&rect.y+rect.height<=view.height)
  assert.match(await page.innerText('#nextTurn'),mobile?/Наляво · \d+ м/:/Turn left · \d+ m/)
  assert.match(await page.innerText('#turnRoad'),mobile?/Даскалов/:/Daskalov/)
  await snap(label)
 }
 try{
  await page.goto(site+'/share/lyulin/?place=block-915&lang='+(mobile?'bg':'en'))
  await visible('body[data-ride=foot] #hud')
  await tap('#pause');await tap('[data-do=home]');await visible('body[data-ride=foot] #action')
  await action();await visible('body[data-ride=van] #action')
  await tap('#pause');await tap('[data-do=missions]');await tap('[data-case="104261"]')
  await visible('.field-trip')
  assert.match(await page.innerText('.field-trip'),mobile?/С кола[\s\S]+Пеша до кръга/:/Drive[\s\S]+Walk to the marker/)
  await snap('trip')
  await tap('[data-field=route]')
  await visible('#maneuver')
  await page.waitForFunction(()=>!document.querySelector('#message.on'))
  await verify('route')
  if(mobile){
   for(const [width,height] of [[844,390],[320,645],[390,844]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(w=>innerWidth===w,width)
    await verify('width-'+width)
   }
  }
  const input=mobile&&await page.context().newCDPSession(page)
  if(mobile){
   const {x,y,width,height}=await page.locator('#gas').boundingBox()
   await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]})
  }else await page.keyboard.down('w')
  await page.waitForFunction(()=>parseInt(document.querySelector('#speed').innerText)>24)
  if(mobile)await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  else await page.keyboard.up('w')
  await verify('driving')
  await action()
  await page.waitForFunction(()=>parseInt(document.querySelector('#speed').innerText)===0)
  assert.equal(await page.getAttribute('body','data-ride'),'van')
  await action()
  await visible('body[data-ride=foot] #task')
  assert.ok(!await page.isVisible('#maneuver'))
  await visible('#aim')
  await snap('walk')
  assert.deepEqual(errors,[])
  console.log(mobile?'Touch BG':'Desktop EN','· trip preview, guidance, braking and walk OK')
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await drive(browser,false);await drive(browser,true)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
