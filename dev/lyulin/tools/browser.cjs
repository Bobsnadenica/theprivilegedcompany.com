// Run against a local static server or an already published production site.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const host=process.env.SITE||'http://127.0.0.1:5393'

async function visit(browser,width,height,lang,touch){
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
 const errors=[]
 page.setDefaultTimeout(25000)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(host+'/dev/lyulin/'))errors.push(r.status()+' '+r.url())})
 const click=selector=>touch?page.tap(selector):page.click(selector)
 const ride=type=>page.waitForSelector('body[data-ride="'+type+'"]')
 const bg=lang==='bg'
 await page.goto(host+'/dev/index.html?lang='+lang)
 const link='a[href*="lyulin/?lang='+lang+'"]'
 await page.fill('#project-search',bg?'Люлин':'Lyulin')
 await click(link)
 await page.waitForURL(host+'/dev/lyulin/?lang='+lang)
 await page.waitForSelector('#play:enabled')
 assert.equal(await page.locator('#error').textContent(),'')
 assert.equal(await page.locator('html').getAttribute('lang'),lang)
 assert.ok(await page.evaluate(()=>document.querySelector('#city').getContext('webgl2')?.drawingBufferWidth>0))
 await click('#how')
 await click('#close')
 await click('#play')
 await ride('foot')
 await page.waitForSelector('#action:visible')
 if(touch)await click('#action')
 else await page.keyboard.press('e')
 await ride('van')
 await click('#mute')
 await click('#atlas')
 await page.waitForSelector('#atlasMap')
 await click('#atlasMap')
 await page.waitForFunction(()=>['Waypoint','Избрана цел'].includes(document.querySelector('#task').textContent))
 await click('#radar')
 await click('[data-do=route]')
 await page.waitForFunction(()=>document.querySelector('#counter').textContent.includes('1/7'))
 await click('#atlas')
 await click('[data-do=tram]')
 await ride('tram')
 if(touch){
  const pos=await page.locator('#gas').boundingBox()
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pos.x+20,y:pos.y+20}]})
  await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>5)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }else{
  await page.keyboard.down('w')
  await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>5)
  await page.keyboard.up('w')
 }
 await click('#pause')
 await click('[data-do=lang]')
 assert.equal(await page.locator('html').getAttribute('lang'),bg?'en':'bg')
 await click('[data-do=home]')
 await ride('foot')
 assert.deepEqual(errors,[])
 console.log('Passed Projects → Lyulin Express',width,height,lang,touch?'touch':'keyboard')
 await page.close()
}

;(async()=>{
 const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  await visit(browser,1250,720,'en',false)
  await visit(browser,390,844,'bg',true)
  await visit(browser,844,390,'bg',true)
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
