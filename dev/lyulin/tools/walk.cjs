// Exercise the shared URL with actual WebGL, keyboard and simultaneous touches.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=(process.env.SITE||'http://127.0.0.1:5393')+'/share/lyulin/'
const points=require('../../public-money/data/mobility.json').layers.find(l=>l.id==='metro').points
const entrances=points.filter(p=>p.mode==='entrance')
const node=p=>p.url.split('/').pop()

async function check(browser,width,height,touch){
 const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'})
 const errors=[]
 p.setDefaultTimeout(85000)
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',e=>{if(e.type()==='error'&&/WebGL|shader|GL_INVALID/i.test(e.text()))errors.push(e.text().slice(-300))})
 p.on('response',r=>{if(r.status()>=400&&r.url().includes('/dev/lyulin/'))errors.push(r.status()+' '+r.url())})
 const click=selector=>touch?p.tap(selector):p.click(selector)
 const wait=selector=>p.waitForSelector(selector)
 const snap=async label=>{if(process.env.SHOT_DIR)await p.screenshot({path:process.env.SHOT_DIR+'/'+label+'-'+width+'.png'})}
 const reachable=async selector=>{
  const ok=await p.locator(selector).evaluate(el=>{
   const r=el.getBoundingClientRect()
   return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&
    el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  })
  assert.ok(ok,width+' unreachable '+selector)
 }
 const enter=async()=>{
  await wait('body[data-metro-door]')
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  await p.waitForFunction(()=>document.body.hasAttribute('data-junction'))
  await p.keyboard.up('w')
  await p.keyboard.down('d')
  await wait('body[data-metro-zone=tickets]')
  await p.keyboard.up('d')
  assert.equal(await p.isVisible('#train'),false)
  await p.keyboard.down('w')
  await p.waitForFunction(()=>document.querySelector('#stationInfo').textContent.includes('Билет ✓'))
  await wait('body[data-metro-zone=escalator]')
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
  await snap('escalator')
  await wait('body[data-metro-zone=platform]')
  await p.keyboard.down('w')
  await wait('#train:visible')
  await p.keyboard.up('w')
  assert.ok(!await p.isVisible('#receipt'))
 }
 try{
  await p.goto(url+'?explore=1')
  await p.fill('#money-query','c-538268')
  await click('.budget-row[data-project="c-538268"]')
  await click('.site-actions .primary')
  await wait('#receipt[data-id="c-538268"] [data-fold]')
  if(await p.isVisible('#receipt.folded [data-fold]'))await click('#receipt [data-fold]')
  await snap('park')
  await reachable('[data-file]')
  await reachable('#job')
  const compact=async selector=>(await p.textContent(selector)).replace(/\s/g,'')
  assert.equal(await compact('[data-paid]'),'279534,84€')
  assert.equal(await compact('[data-resident]'),'2,78€нажител')
  assert.equal(await compact('[data-amount]'),'1185611,38€')
  assert.match(await p.textContent('[data-doc]'),/без ДДС/)
  assert.match(await p.textContent('[data-scope]'),/за обекта/)
  if(height>500){
   await reachable('[data-next]')
   await click('[data-next]')
   assert.notEqual(await p.getAttribute('#receipt','data-id'),'c-538268')
   await click('[data-all]');await wait('.budget-row[data-project="c-538268"]')
   await click('#close')
  }
  await click('[data-fold]')
  assert.ok(!await p.isVisible('#figures'))
  await click('[data-fold]')
  await click('[data-file]')
  await wait('.finance-record .finance-total')
  assert.ok(await p.locator('.finance-record a[href^="https:"]').count())
  await click('#close')
  await p.goto(url+'?place=metro-Lyulin')
  await enter()
  await wait('#stationName:has-text("Люлин")')
  await snap('station')
  const origin=await p.textContent('#stationInfo')
  await p.keyboard.down('ArrowUp')
  await p.waitForFunction(old=>document.querySelector('#stationInfo').textContent!==old,origin)
  await p.keyboard.up('ArrowUp')
  assert.equal(await p.locator('#exits').count(),0)
  if(touch)await click('#train')
  else await p.keyboard.press('e')
  await click('.metro-evidence')
  await wait('.finance-payment')
  assert.match((await compact('.finance-total')),/1954601,83€/)
  await click('#close')
  for(const name of ['Сливница','Западен парк','Люлин']){
   await click('#train')
   await click('button.metro-option:has-text("'+name+'")')
   await wait('#stationName:has-text("'+name+'")')
   await wait('#train:visible')
   await reachable('#train')
   assert.match(await p.textContent('#stationInfo'),/изходи/)
  }
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  await p.waitForSelector('body[data-passage=crossing]',{timeout:80000})
  await p.keyboard.up('w')
  await p.keyboard.down('d')
  await p.waitForSelector('body[data-ride=foot]:not([data-passage])',{timeout:95000})
  await p.keyboard.up('d')
  await p.keyboard.up('Shift')
  const point=new URL(p.url()).searchParams.get('point')
  assert.ok(entrances.some(d=>d.station==='Люлин'&&point==='metro-'+node(d)),point)
  await click('#pause');await click('[data-do=van]')
  await wait('body[data-ride=van]')
  if(touch){
   await snap('driving')
   assert.ok(!await p.isVisible('#stick'))
   for(const selector of ['#left','#right','#gas','#reverse','#jump'])await reachable(selector)
   const cdp=await p.context().newCDPSession(p)
   const point=async(selector,id)=>{
    const {x,y,width,height}=await p.locator(selector).boundingBox()
    return {x:x+width/2,y:y+height/2,id}
   }
   for(const dir of ['#left','#right']){
    const touchPoints=[await point('#gas',1),await point(dir,2)]
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
    await wait(dir+'.held');await wait('#gas.held')
    await p.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>0)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await p.waitForFunction(()=>!document.querySelector('.held'))
   }
  }else{
   await p.keyboard.down('ArrowUp');await p.keyboard.down('ArrowLeft')
   await p.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>0)
   await p.keyboard.up('ArrowUp');await p.keyboard.up('ArrowLeft')
  }
  assert.deepEqual(errors,[])
  console.log(width,height,'Walking dossiers, passage, 3 stations, walked out, steering OK')
 }catch(err){
  console.log(p.url(),errors,await p.locator('#action').textContent(),await p.locator('#stationInfo').textContent())
  await snap('failed')
  throw err
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  await check(b,1190,730,false)
  await check(b,390,844,true)
  await check(b,844,390,true)
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
