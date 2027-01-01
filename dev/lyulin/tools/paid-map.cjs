// Both public entry points, actual radar controls, source links and share URLs.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {SITE='http://127.0.0.1:5393',SHOTS}=process.env
async function exercise(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1260,height:765},hasTouch:mobile,isMobile:mobile})
 page.setDefaultTimeout(75000)
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/lyulin/'))errors.push(r.url())})
 const click=key=>page.locator(key).first()[mobile?'tap':'click']()
 const shot=async label=>{if(SHOTS)await page.screenshot({path:SHOTS+'/'+(mobile?'phone-':'web-')+label+'.png'})}
 try{
  await page.goto(SITE+(mobile?'/dev/lyulin/?lang=bg':'/share/lyulin/?lang=en')+'&project=ledger-w1082690684')
  await page.waitForSelector('body[data-ride=foot] #radar:visible')
  await page.waitForSelector('#panel[open]')
  await click('#close')
  await page.waitForSelector('#panel',{state:'hidden'})
  await shot('west')
  await click('#radar')
  const top=page.locator('.paid-overview'),entries=page.locator('.paid-results article')
  await top.waitFor()
  assert.match(await top.innerText(),/38 .*1551/)
  assert.equal(await entries.count(),38)
  assert.equal(await top.locator('button').filter({hasText:'M ·'}).count(),3)
  assert.ok(await page.evaluate(()=>document.querySelector('#sheet').scrollWidth<=document.querySelector('#sheet').clientWidth+1))
  assert.match(await entries.first().innerText(),/77/)
  await shot('radar')
  await page.fill('.paid-browser input','197')
  const school=page.locator('.paid-results article:visible').filter({hasText:'197'}).first()
  await school.locator('button').first().click()
  await page.waitForURL(u=>u.searchParams.get('project')==='ledger-w871648517')
  await page.waitForSelector('#panel',{state:'hidden'})
  await click('#radar')
  await page.fill('.paid-browser input','Люлин градина')
  const parcel=page.locator('.paid-results article:visible').first()
  assert.match(await parcel.innerText(),/17\.12\.2024/)
  assert.match(await parcel.locator('a').getAttribute('href'),/^https:\/\/data\.egov\.bg\//)
  await parcel.locator('button').nth(1).click()
  await page.waitForSelector('#sheet a[href^="https"]')
  await click('#close')
  await click('#radar')
  await top.locator('button').filter({hasText:'M ·'}).nth(1).click()
  await page.waitForURL(u=>u.searchParams.get('place')==='metro-Lyulin')
  await page.waitForSelector('body[data-metro-door]')
  await click('#atlas')
  await click('[data-do=paid]')
  await top.waitFor()
  // A direct tap on school 77 must pick the same western pin as the list.
  const chart=page.locator('.paid-overview canvas')
  const rect=await chart.boundingBox()
  const position={x:rect.width*(3200-2693.72)/5410,y:rect.height*(2509-142.27)/4328}
  await chart[mobile?'tap':'click']({position})
  await page.waitForURL(u=>u.searchParams.get('project')==='ledger-w1082690684',{timeout:6000})
  assert.deepEqual(errors,[])
  console.log(mobile?'BG touch':'EN desktop','38 sites, western institutions, archive, sources and metro passed')
 }catch(e){await shot('failed');throw e}
 finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await exercise(b,true);await exercise(b,false)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
