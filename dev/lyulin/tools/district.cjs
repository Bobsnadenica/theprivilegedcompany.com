// Passenger journeys and construction records through the public sharing URL.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:5393'
const url=site+'/share/lyulin/'
async function check(browser,touch){
 const width=touch?390:1190
 const p=await browser.newPage({viewport:{width,height:touch?844:730},isMobile:touch,hasTouch:touch})
 p.setDefaultTimeout(28000)
 const errors=[]
 const click=s=>touch?p.tap(s):p.click(s)
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',e=>{if(e.type()==='error'&&/WebGL|shader|GL_INVALID/i.test(e.text()))errors.push(e.text().slice(-300))})
 p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(site+'/dev/lyulin/'))errors.push(r.status()+' '+r.url())})
 const fits=async()=>{
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('#sheet')].every(e=>e.scrollWidth<=e.clientWidth+1)),true)
 }
 async function snap(name){
  if(process.env.DEST)await p.screenshot({path:process.env.DEST+'/'+name+'-'+width+'.jpg',quality:90})
 }
 try{
  await p.goto(url+'?stop=1716')
  await p.waitForSelector('body[data-ride=foot] #action')
  assert.match(await p.textContent('#action'),/Градски транспорт/)
  await click('#action')
  assert.equal(await p.locator('[data-line]').count(),8)
  await click('[data-line="ТБ7"]')
  await p.selectOption('#direction','TB779')
  assert.match(await p.locator('#firstStop option:checked').innerText(),/1716/)
  await fits()
  await snap('directions')
  await click('#embark')
  await p.waitForSelector('body[data-ride=bus]')
  assert.match(p.url(),/line=TB779&stop=1716/)
  assert.match(await p.textContent('#task'),/ТБ7/)
  assert.equal(await p.locator('#gas').isVisible(),false)
  await snap('trolley')
  await click('#action')
  await p.waitForSelector('body[data-ride=foot]')
  await click('#atlas')
  await click('[data-map-mode="plans"]')
  const locations='#constructionList select'
  assert.equal(await p.locator(locations+' option').count(),66)
  await p.selectOption(locations,'68134.4354.636')
  await p.waitForSelector('#toPlan')
  assert.match(await p.textContent('#sheet'),/22 от 12.06.2026/)
  assert.equal(await p.locator('.city-links a').count(),3)
  await fits()
  await snap('document')
  await click('#toPlan')
  await p.waitForSelector('#action:has-text("Виж документа")')
  assert.match(p.url(),/permit=68134.4354.636/)
  await click('#action')
  await click('#backPlans')
  await p.waitForSelector(locations)
  await p.selectOption(locations,'68134.4357.577')
  assert.match(await p.textContent('#sheet'),/застъпва с улица/)
  await click('#backPlans')
  await p.selectOption(locations,'osm-248421744')
  assert.equal(await p.locator('a[href="https://www.openstreetmap.org/way/248421744"]').count(),1)
  await p.goto(url+'?line=A2387&stop=1719')
  await p.waitForSelector('body[data-ride=bus]')
  assert.match(await p.textContent('#task'),/А111/)
  await snap('bus')
  assert.deepEqual(errors,[])
  console.log(width,'GTFS, switch direction, board, exit, map, permits, OSM, direct bus OK')
 }catch(err){
  console.error(width,p.url(),await p.locator('#sheet').innerText().then(s=>s.slice(0,200)).catch(()=>''),errors)
  await snap('failed')
  throw err
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await check(b,false);await check(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
