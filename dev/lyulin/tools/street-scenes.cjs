// Public UI checks. Optional SITE and SHOTS allow an identical post-release run.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {SITE='http://127.0.0.1:5396',SHOTS}=process.env
async function check(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1160,height:720},hasTouch:mobile,isMobile:mobile})
 const errors=[]
 page.setDefaultTimeout(45000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/dev/lyulin/'))errors.push(r.status()+' '+r.url())})
 page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|GL_INVALID|THREE/i.test(m.text()))errors.push(m.text().slice(-180))})
 const click=s=>page.locator(s)[mobile?'tap':'click']()
 const url=SITE+(mobile?'/dev/lyulin/':'/share/lyulin/')
 const visit=async query=>{
  await page.goto(url+'?'+query,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('body[data-ride=foot] #hud:visible')
  await page.waitForTimeout(500)
 }
 async function snap(name){
  if(SHOTS)await page.screenshot({path:SHOTS+'/'+name+(mobile?'-mobile':'')+'.png'})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 try{
  await visit('place=hall-56')
  await page.waitForSelector('#receipt[data-id="c-317967-context"] [data-file]:visible')
  const sum=await page.locator('#receipt [data-amount]').textContent()
  assert.equal(sum.replace(/\s/g,''),'3009437,25€')
  assert.match(await page.locator('#receipt [data-scope]').textContent(),/няма потвърдена сума/)
  await snap('hall-prices')
  await click('#receipt [data-next]')
  assert.equal(await page.locator('#receipt').getAttribute('data-id'),'b77')
  await click('#receipt [data-next]')
  await click('#receipt [data-file]')
  await page.waitForSelector('#panel[open]')
  assert.match(await page.locator('#sheet').innerText(),/залата|спортна зала/i)
  await snap('hall-proof')
  await visit('permit=68134.4357.560')
  await page.waitForSelector('#action:has-text("Виж документа")')
  assert.ok(await page.locator('#receipt').isHidden())
  await snap('works')
  await click('#action')
  await page.waitForSelector('#toPlan')
  assert.match(await page.locator('#sheet').innerText(),/протокол обр\. 2/i)
  assert.ok(await page.locator('#sheet a[href*="trRURZ_5Rjg"]').count())
  await snap('permit')
  await visit('place=tarnovo-46')
  await page.waitForSelector('#task:has-text("Търново")')
  await snap('street-46')
  await click('#handset')
  await click('#sheet button:has-text("Действия")')
  await click('#sheet button:has-text("Ти от телевизията")')
  const bubble='#nd-event[data-speaker="Баба Недка"]'
  await page.waitForSelector(bubble,{timeout:16000})
  const rect=await page.locator(bubble).boundingBox()
  assert.ok(rect.x>=0&&rect.x+rect.width<=page.viewportSize().width&&rect.y>0)
  await snap('nedka')
  await click(bubble)
  await page.waitForSelector('#sheet button:has-text("Прегледай договорите")')
  await click('#sheet button:has-text("Поискай рецептата")')
  await page.waitForSelector(bubble,{state:'hidden',timeout:8500})
  await visit('place=loop-56')
  await page.waitForSelector('#task:has-text("Обръщалото")')
  await snap('turnaround')
  assert.deepEqual(errors,[])
  console.log(mobile?'touch':'desktop','school hall and dossier, permit, Tarnovo, Nedka and parking passed')
 }catch(e){
  if(SHOTS)await page.screenshot({path:SHOTS+'/failed-street.png'})
  console.error(errors,(await page.locator('body').innerText()).slice(0,480))
  throw e
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{for(const mobile of [false,true])await check(browser,mobile)}
 finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
