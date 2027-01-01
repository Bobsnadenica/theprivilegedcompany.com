// Run through both public entry points. No scripted game state or map hooks.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {SITE='http://127.0.0.1:5393',SHOTS}=process.env
async function check(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1320,height:855},hasTouch:mobile,isMobile:mobile})
 page.setDefaultTimeout(35000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE|GL_INVALID/i.test(m.text()))errors.push(m.text().slice(-200))})
 page.on('response',r=>{if(r.status()>=400&&/\/(share|dev)\/lyulin\//.test(r.url()))errors.push(r.status()+' '+r.url())})
 const click=s=>page.locator(s)[mobile?'tap':'click']()
 const map=page.locator('#atlasMap'),combo=page.locator('#skylinePlace')
 const mode=m=>click('[data-map-mode="'+m+'"]')
 const enabled=()=>page.waitForSelector('#atlasMap[data-span]')
 const snap=async label=>{
  if(SHOTS)await page.screenshot({path:SHOTS+'/'+label+(mobile?'-mobile':'')+'.png'})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.ok(await page.locator('#panel').evaluate(p=>p.scrollWidth<=p.clientWidth+1))
 }
 const tap=async(u,v)=>{
  await map.scrollIntoViewIfNeeded()
  const b=await map.boundingBox()
  await page[mobile?'touchscreen':'mouse'][mobile?'tap':'click'](b.x+u*b.width,b.y+v*b.height)
 }
 try{
  await page.goto(SITE+(mobile?'/dev/lyulin/':'/share/lyulin/')+'?place=block-815&view=city',{waitUntil:'domcontentloaded'})
  await enabled()
  assert.match(await page.title(),/^Люлин City/)
  assert.match(await page.getAttribute('meta[property="og:image"]','content'),/\/share\/lyulin\/lyulin-city\.jpg$/)
  assert.deepEqual(await page.evaluate(async()=>{
   const img=new Image()
   img.src=document.querySelector('meta[property="og:image"]').content.replace('https://www.theprivilegedcompany.com',location.origin)
   await img.decode()
   return [img.naturalWidth,img.naturalHeight]
  }),[1200,630])
  const labels=await combo.locator('option:enabled').allTextContents()
  assert.equal(labels.filter(x=>/^Люлин \d+$/.test(x)).length,10)
  assert.equal(labels.filter(x=>/^М · /.test(x)).length,3)
  await snap('city-815')
  // Same roof on both form factors. A tap on the western section of 815
  // should take us to the actual block view, not the alley or the next lot.
  await tap(.435,.378)
  await page.waitForSelector('#panel[open]',{state:'hidden'})
  assert.equal(new URL(page.url()).searchParams.get('place'),'block-815')
  assert.equal(new URL(page.url()).searchParams.has('view'),false)
  await snap('street-815')
  await click('#atlas')
  await click('#cityView');await enabled()
  await mode('inspect')
  await tap(.538,.408)
  await page.waitForSelector('#panel[open]:not(.map)')
  assert.match(await page.locator('#panel').innerText(),/815/)
  await click('#close')
  await click('#atlas')
  await click('#cityView');await enabled()
  const seen=new Set()
  for(const label of labels){
   await combo.selectOption({label})
   const fingerprint=await map.evaluate(el=>{
    const pixels=el.getContext('2d').getImageData(0,0,el.width,el.height).data
    let h=0
    for(let i=0;i<pixels.length;i+=1708)h=(Math.imul(h,31)+pixels[i])>>>0
    return h
   })
   assert.ok(!seen.has(fingerprint),label)
   seen.add(fingerprint)
   if(['Люлин 7','56. СУ','М · Люлин'].includes(label))await snap(label==='Люлин 7'?'city-7':label==='56. СУ'?'school-56':'city-metro')
   if(label==='56. СУ'){
    await mode('inspect')
    await snap('school-records')
    await tap(.61,.326)
    await page.waitForSelector('#panel[open]:not(.map)')
    assert.match(await page.locator('#sheet').innerText(),/залата|спортна зала/i)
    await click('#close')
    await click('#atlas')
    await click('#cityView');await enabled()
   }
  }
  await combo.selectOption({label:'Люлин 7'})
  const size=async()=>Number(await map.getAttribute('data-span'))
  const start=await size()
  await click('[aria-label="Приближи"]')
  assert.ok(await size()<start)
  await click('[aria-label="Завърти на 90 градуса"]')
  if(!mobile){
   await map.focus()
   await page.keyboard.press('ArrowLeft')
   assert.equal(await combo.inputValue(),'')
   await combo.selectOption({label:'Люлин 10'})
   const b=await map.boundingBox()
   await page.mouse.move(b.x+130,b.y+134)
   await page.mouse.down()
   await page.mouse.move(b.x+200,b.y+89,{steps:4})
   await page.mouse.up()
   await page.waitForFunction(()=>document.querySelector('#skylinePlace')?.value==='')
  }else{
   await page.setViewportSize({width:320,height:667})
   await snap('city-small')
   await page.setViewportSize({width:844,height:390})
   await snap('city-landscape')
   await page.setViewportSize({width:390,height:844})
  }
  await mode('plans')
  await page.waitForSelector('#constructionList select')
  await mode('route')
  await click('#cityView')
  assert.equal(await map.getAttribute('data-span'),null)
  await click('#parkToggle')
  await click('#cityView');await enabled()
  await mode('jump')
  await tap(.25,.65)
  await page.waitForSelector('#panel[open]',{state:'hidden'})
  assert.deepEqual(errors,[])
  console.log(mobile?'Touch':'Desktop',seen.size,'views, rotation, dossier, block and street taps, public cover OK')
 }finally{
  if(errors.length)console.error(errors)
  await page.close()
 }
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await check(b,false);await check(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
