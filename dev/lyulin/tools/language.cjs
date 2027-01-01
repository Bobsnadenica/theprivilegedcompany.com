// Check the real public routes, controls and saved progress, including touch.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {SITE='http://127.0.0.1:5393',SHOTS}=process.env
async function check(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1344,height:793},isMobile:mobile,hasTouch:mobile})
 page.setDefaultTimeout(28000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE|GL_INVALID/i.test(m.text()))errors.push(m.text().slice(-180))})
 page.on('response',r=>{if(r.status()>=400&&/\/(share|dev)\/lyulin\//.test(r.url()))errors.push(r.status()+' '+r.url())})
 const click=s=>page.locator(s).first()[mobile?'tap':'click']()
 const label=s=>page.locator(s).first().innerText()
 const menu=async lang=>{
  await page.waitForSelector('html[lang='+lang+'] #language button[lang='+lang+'][aria-pressed=true]')
  await page.waitForFunction(()=>document.querySelector('.key-art').naturalWidth>0)
  assert.equal(await label('#play'),lang==='bg'?'Разходка':'Free roam')
  assert.equal(await page.getAttribute('#back','href'),'../index.html?lang='+lang)
  assert.equal((await page.getAttribute('.key-art','src')).includes('title-en.'),lang==='en')
 }
 const snap=async(name,full=true)=>{
  if(SHOTS)await page.screenshot({path:SHOTS+'/'+(mobile?'phone-':'web-')+name+'.png'})
  const problem=await page.evaluate(()=>{
   const bad=[]
   for(const e of document.querySelectorAll('#start,#sheet,#panel,#language,#start button,#start a,#prologue,#start .actions')){
    if(!e.offsetWidth)continue
    const r=e.getBoundingClientRect()
    if(r.left<-.6||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2)bad.push([e.id||e.className,r.left,r.right,e.scrollWidth,e.clientWidth])
   }
   return bad
  })
  assert.deepEqual(problem,[],name+' '+JSON.stringify(problem))
  if(full)assert.equal(await label('#error'),'')
 }
 const select=async lang=>{
  const button=page.locator('#language [data-lang='+lang+']')
  if(mobile)await button.tap()
  else await button.press('Enter')
  await menu(lang)
 }
 try{
  await page.goto(SITE+'/dev/lyulin/?src=check#intro')
  await page.waitForSelector('#play:enabled')
  await menu('bg')
  await page.evaluate(()=>localStorage.setItem('lyulin.fieldwork','104261'))
  await select('en')
  assert.ok(page.url().endsWith('/share/lyulin/?src=check&lang=en#intro'))
  assert.match(await label('#reportStart'),/Start investigating/)
  await snap('en')
  if(mobile){
   for(const [width,height] of [[320,568],[375,667],[844,390],[390,844]]){
    await page.setViewportSize({width,height})
    await snap('en-'+width)
   }
  }
  await select('bg')
  assert.match(await label('#reportStart'),/Започни проверка/)
  assert.equal(await page.getAttribute('#pause','aria-label'),'Пауза')
  await snap('bg')
  await select('en')
  assert.equal(await page.evaluate(()=>localStorage.getItem('lyulin.fieldwork')),'104261')
  await page.goto(SITE+'/share/lyulin/')
  await page.waitForSelector('#play:enabled')
  await menu('en')
  assert.match(await label('#reportStart'),/Continue investigating/)
  await click('#reportStart')
  await page.waitForSelector('#homeRoute')
  await page.waitForSelector('#action:has-text("Talk to Mum")')
  assert.match(await label('#homeRoute'),/Walk to exit/)
  await snap('flat',false)
  await click('#homeRoute')
  await page.waitForSelector('#beginLife')
  await page.waitForTimeout(1600)
  assert.match(await label('#prologue'),/documents are real/i)
  assert.match(await label('#beginLife'),/Start at block/i)
  await snap('intro',false)
  await click('#beginLife')
  await page.waitForSelector('body[data-ride=foot] #hud:visible')
  await page.waitForFunction(()=>document.querySelector('#counter').textContent.includes('Mission 2/8'))
  assert.match(await label('#leadQuestion'),/amendment/)
  await snap('street',false)
  await click('#pause')
  assert.match(await label('#heading'),/Paused/)
  await click('#close')
  await click('#atlas')
  await click('#cityView')
  await page.waitForSelector('#atlasMap[data-span]')
  assert.match(await page.textContent('#skylinePlace'),/Lyulin 10/)
  await snap('city',false)
  await click('#close')
  await click('#handset')
  await page.waitForSelector('#nd-budget')
  assert.match(await label('#heading'),/My phone/)
  await click('#nd-budget')
  await page.waitForSelector('[data-doc-id]')
  assert.match(await label('#heading'),/Money trail/)
  assert.equal(await page.getAttribute('#nd-filter [name=query]','placeholder'),'Company, site, invoice…')
  await snap('transfers',false)
  await click('[data-doc-id]')
  const note='Гараж · Проверка · <note>'
  await page.fill('#nd-note',note)
  await page.getByRole('button',{name:'Save note',exact:true}).click()
  assert.equal(await page.inputValue('#nd-note'),note)
  await page.goto(SITE+'/share/lyulin/?lang=en&records=1')
  await page.waitForSelector('.file-result')
  await page.fill('.file-search input','Поддръжка на зелени площи')
  await page.waitForSelector('[data-key=c264421]')
  await page.fill('.file-search input','green space')
  await page.waitForSelector('[data-key=c264421]')
  await click('[data-key=c264421]')
  assert.match(await label('.records h3'),/Green space/)
  await page.goto(SITE+'/share/lyulin/?lang=bg&place=block-815')
  await page.waitForSelector('body[data-ride=foot] #hud:visible')
  assert.equal(await page.getAttribute('html','lang'),'bg')
  assert.match(await label('#task'),/815/)
  assert.equal(await page.evaluate(()=>localStorage.getItem('lyulin.fieldwork')),'104261')
  assert.deepEqual(errors,[])
  console.log(mobile?'Touch':'Desktop','BG ↔ EN, saved settings, mission, phone, 3D atlas, record search and deep link OK')
 }finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await check(b,false);await check(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
