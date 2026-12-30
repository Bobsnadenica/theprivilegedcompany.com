// Real entry points, no simulation hooks or game-state injection.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:5189'
async function check(browser,touch){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1390,height:800},
  hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
 const errors=[]
 page.setDefaultTimeout(62000)
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',e=>{if(e.type()==='error'&&/WebGL|shader|GL_INVALID|THREE/i.test(e.text()))errors.push(e.text())})
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/lyulin/'))errors.push(r.url())})
 const click=s=>page.locator(s)[touch?'tap':'click']()
 const visible=s=>page.waitForSelector(s+':visible')
 const snap=async label=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+(touch?'phone-':'desktop-')+label+'.png'})}
 const read=async()=>{
  await visible('#prologue')
  const rows=await page.locator('#lifeName,#lifeAge,#lifeBlock,#lifeMessage').allTextContents()
  const [name,age,address,note]=rows
  assert.match(name,/^[А-Я][а-я]+$/)
  assert.ok(+age>=25&&+age<=45)
  assert.ok(note.length>15)
  assert.match(address,/^бл.\s\S+.*, до /)
  assert.ok((await page.textContent('#prologue')).includes('Документите са истински'))
  assert.ok(await page.locator('#prologue').evaluate(p=>p.scrollWidth<=p.clientWidth&&p.scrollHeight<=p.clientHeight+1))
  assert.equal(await page.isVisible('#hud'),false)
  return rows
 }
 try{
  await page.goto(site+(touch?'/dev/lyulin/?lang=bg':'/share/lyulin/'))
  await click('#play:enabled')
  const first=await read()
  await page.waitForTimeout(touch?1100:3500)
  await snap('intro')
  await click('#atHome')
  await visible('#pause')
  await page.waitForURL(u=>u.searchParams.get('place')==='block-'+first[2].match(/\s([^,]+)/)[1])
  await click('#pause')
  assert.ok((await page.textContent('#resident')).includes(first[0]))
  assert.ok((await page.textContent('#address')).includes(first[2]))
  await click('[data-do=block]')
  await visible('#pause')
  assert.equal(new URL(page.url()).searchParams.get('place'),'block-'+first[2].match(/\s([^,]+)/)[1])
  await click('#pause')
  await click('[data-do=restart]')
  const second=await read()
  assert.ok(second.every((s,i)=>s!==first[i]))
  assert.equal(await page.textContent('#lifeCount'),'Живот 02')
  await snap('next')
  if(touch)await click('#beginLife')
  else await page.keyboard.press('Enter')
  await visible('body[data-metro-door] #action')
  await page.keyboard.down('w')
  await page.keyboard.down('a')
  await page.waitForSelector('#action.tap-car:visible,body[data-story]')
  await page.keyboard.up('w')
  await page.keyboard.up('a')
  if(await page.isVisible('#action.tap-car'))await click('#action')
  await visible('#dialogue')
  await visible('#takeCar')
  await snap('owner-doors')
  if(touch)await click('#takeCar')
  else await page.keyboard.press('l')
  await visible('body[data-ride=car] #rear')
  assert.equal(await page.isVisible('#dialogue'),false)
  await snap('driver')
  await page.goto(site+'/share/lyulin/')
  await click('#reportStart:enabled')
  const third=await read()
  assert.ok(third.every((s,i)=>s!==second[i]))
  await click('#beginLife')
  await visible('#briefing')
  assert.match(page.url(),/missions=/)
  assert.deepEqual(errors,[])
  console.log(touch?'Touch':'Keyboard',first.slice(0,3),'home, restart, theft, reload and first investigation OK')
 }catch(e){await snap('failure');throw e}
 finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{for(const touch of [false,true])await check(b,touch)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
