// Real page navigation and inputs, no save edits or game hooks.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {SITE='http://127.0.0.1:5393',SHOTS}=process.env
async function check(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile})
 page.setDefaultTimeout(30000)
 const errors=[],loads=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('response',r=>{
  if(r.url().includes('/dev/aurelia/'))loads.push(r.url())
  if(r.status()>=400&&/\/(share|dev)\/(lyulin|aurelia)\//.test(r.url()))errors.push(r.status()+' '+r.url())
 })
 const click=el=>el[mobile?'tap':'click']()
 const play=async()=>mobile?click(page.locator('#action')):page.keyboard.press('e')
 const snap=async label=>{if(SHOTS)await page.screenshot({path:SHOTS+'/'+label+(mobile?'-mobile':'')+'.png'})}
 const lang=mobile?'bg':'en'
 const link=SITE+(mobile?'/dev/lyulin/':'/share/lyulin/')+'?lang='+lang+'&place=w1149818688'
 try{
  await page.goto(link,{waitUntil:'domcontentloaded'})
  const action=page.locator('#action')
  await action.filter({hasText:'Aurelia'}).waitFor()
  await page.waitForTimeout(700)
  await snap('entry')
  await play()
  await page.locator('#retailExit').waitFor()
  await action.filter({hasText:mobile?'Играй':'Play'}).waitFor()
  await page.waitForTimeout(400)
  await snap('hall')
  assert.equal(loads.length,0)
  assert.ok(page.url().includes('inside=1'))
  await play()
  const frame=page.frameLocator('#arcade iframe')
  await frame.locator('.item').first().waitFor()
  assert.equal(await frame.locator('html').getAttribute('lang'),lang)
  await snap('lobby')
  await click(frame.locator('.item').first())
  await click(frame.locator('[data-act=buy]'))
  await frame.locator('[data-act=reveal]').waitFor()
  const close=async()=>{
   if(mobile)await click(page.locator('#leaveArcade'))
   else await page.keyboard.press('Escape')
   await page.locator('#arcade iframe').waitFor({state:'detached'})
   await action.waitFor()
  }
  await close()
  await play()
  await click(frame.locator('a.resume'))
  await click(frame.locator('[data-act=reveal]'))
  await frame.locator('[data-act=buy]').waitFor()
  await snap('ticket')
  await close()
  await click(page.locator('#retailExit'))
  await page.locator('#retailExit').waitFor({state:'hidden'})
  assert.equal(new URL(page.url()).searchParams.get('place'),'w1149818688')
  await action.filter({hasText:'Aurelia'}).waitFor()
  // Places should reach each mapped hall, even after closing the embedded game.
  if(mobile){await click(page.locator('#atlas'));await click(page.locator('[data-do=shops]'))}
  else await page.keyboard.press('b')
  await click(page.locator('[data-brand=Aurelia]'))
  assert.equal(await page.locator('#shopList [data-enter]').count(),6)
  await snap('places')
  await click(page.locator('[data-enter=n4588625697]'))
  await action.filter({hasText:mobile?'Играй':'Play'}).waitFor()
  await click(page.locator('#retailExit'))
  await action.filter({hasText:'Rio'}).waitFor()
  assert.deepEqual(errors,[])
  console.log(lang,'street, entry, play, resume, reveal and exit passed')
 }catch(e){await snap('failure');console.error(page.url(),await page.locator('#action').textContent(),errors);throw e}
 finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await check(b,false);await check(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
