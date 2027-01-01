// Real entry points, no simulation hooks or game-state injection.
const {chromium}=require('playwright')
const {checkHome,visitMetro}=require('./home.cjs')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:5189'
async function check(browser,touch){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1390,height:800},
  hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
 const errors=[]
 page.setDefaultTimeout(62000)
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',e=>{if(/GL_INVALID|WebGL: too many errors/i.test(e.text())||e.type()==='error'&&/WebGL|shader|THREE/i.test(e.text()))errors.push(e.text())})
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/lyulin/'))errors.push(r.url())})
 const click=s=>page.locator(s)[touch?'tap':'click']()
 const visible=s=>page.waitForSelector(s+':visible')
 const snap=async label=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+(touch?'phone-':'desktop-')+label+'.png'})}
 const read=async()=>{
  await visible('body[data-residence=flat] #atFlat')
  const rows=await page.locator('#lifeName,#lifeAge,#lifeBlock,#lifeMessage').allTextContents()
  const [name,age,address,note]=rows
  assert.match(name,/^[А-Я][а-я]+$/)
  assert.ok(+age>=25&&+age<=45)
  assert.ok(note.length>15)
  assert.equal(await page.locator('#prologue button').count(),1)
  assert.ok((await page.textContent('#beginLife')).includes(address.match(/\s([^,]+)/)[1]))
  assert.match(address,/^бл.\s\S+.*, до /)
  assert.ok((await page.textContent('#prologue')).includes('Документите са истински'))
  assert.ok(await page.isVisible('#hud'))
  assert.ok(await page.isVisible('#homeRoute'))
  assert.equal(await page.isVisible('#prologue'),false)
  assert.match(await page.textContent('#lifeFlat'),/Етаж 3, ап\. (9|1[012]) · Още живееш с мама\./)
  await visible('#action:has-text("Говори с мама")')
  return rows
 }
 try{
  await page.goto(site+(touch?'/dev/lyulin/?lang=bg':'/share/lyulin/'))
  await click('#play:enabled')
  const first=await read()
  await page.waitForTimeout(touch?1100:3500)
  await snap('intro')
  await click('#action')
  await visible('#message.on')
  assert.match(await page.textContent('#message'),/дистанционното/)
  assert.ok(!await page.isVisible('#prologue'))
  if(touch){
   await click('#homeRoute')
   await visible('#prologue[data-stage=landing]')
   await click('#beginLife')
  }else{
   await page.keyboard.down('s')
   try{await visible('#prologue')}finally{await page.keyboard.up('s')}
   // Let one whole life run without shortcuts. Follow the visible stages,
   // including the view from the same real block, all the way to the HUD.
   for(const stage of ['landing','window','board','lift','lobby','street']){
    await visible('#prologue[data-stage="'+stage+'"]')
    if(stage==='window'){
     assert.equal(await page.textContent('.salute b'),'Welcome to Lulin.')
     assert.equal(await page.textContent('.salute span'),'Много съжаляваме.')
     await page.waitForTimeout(1850)
    }
    await snap('scene-'+stage)
   }
  }
  await checkHome(page,click,first[2])
  await snap('home')
  await click('#pause')
  assert.ok((await page.textContent('#resident')).includes(first[0]))
  assert.ok((await page.textContent('#address')).includes(first[2]))
  await click('[data-do=block]')
  await visible('#pause')
  await checkHome(page,click,first[2],true)
  await click('#pause')
  await click('[data-do=restart]')
  const second=await read()
  assert.ok(second.every((s,i)=>s!==first[i]))
  assert.equal(await page.textContent('#lifeCount'),'Живот 02')
  await snap('next')
  if(touch)await click('#homeRoute')
  else await page.keyboard.press('f')
  await visible('#prologue')
  if(touch)await click('#beginLife')
  else await page.keyboard.press('Enter')
  await checkHome(page,click,second[2])
  await visitMetro(page,click)
  await visible('body[data-metro-door] #action')
  await page.keyboard.down('w')
  await page.keyboard.down('a')
  await visible('#action.lift-wipers')
  await page.keyboard.up('w')
  await page.keyboard.up('a')
  assert.match(await page.textContent('#action'),/Вдигни чистачките/)
  assert.equal(await page.getAttribute('#action','aria-keyshortcuts'),'Z')
  assert.equal(await page.getAttribute('#takeCar','aria-keyshortcuts'),'E')
  assert.equal(await page.getAttribute('#snap','aria-keyshortcuts'),'X')
  await snap('wipers-label')
  if(touch)await click('#action')
  else await page.keyboard.press('z')
  await visible('body[data-car-action=wipers]')
  assert.equal(await page.isVisible('#takeCar'),false)
  // A lift can go unnoticed. Wait for either reply or the unlocked controls.
  await page.waitForSelector('#dialogue:visible, #takeCar:visible')
  await visible('#takeCar')
  await snap('owner-doors')
  if(touch)await click('#takeCar')
  else await page.keyboard.press('e')
  await visible('body[data-ride=foot][data-car-action=steal]')
  assert.equal(await page.isVisible('#action'),false)
  await page.keyboard.press('e')
  await page.keyboard.press('e')
  await visible('body[data-ride=car] #rear')
  assert.equal(await page.isVisible('#dialogue'),false)
  await snap('driver')
  await click('#action')
  await visible('body[data-ride=car][data-car-action=exit]')
  await snap('door-open')
  await visible('body[data-ride=foot] #action')
  // The same E prompt remains available at a shared metro approach.
  const reenter=await page.isVisible('#takeCar')?'#takeCar':'#action'
  assert.match(await page.textContent(reenter),/Качи се в колата/)
  await click(reenter)
  await visible('body[data-car-action=enter]')
  await visible('body[data-ride=car] #rear')
  assert.equal(await page.getAttribute('body','data-car-action'),null)
  assert.equal(await page.textContent('#taxi'),'Стани максимче')
  if(touch)await click('#reverse')
  else await page.keyboard.press('ArrowDown')
  await page.waitForFunction(()=>/^R · [1-9]/.test(document.querySelector('#speed').textContent))
  await snap('reverse')
  await page.waitForFunction(()=>document.querySelector('#speed').textContent==='0 км/ч')
  if(touch){
   for(const width of [320,375,390]){
    await page.setViewportSize({width,height:740})
    const clear=await page.evaluate(()=>{
     const box=k=>document.querySelector(k).getBoundingClientRect()
     const job=box('#job'),clock=box('#clock'),mute=box('#mute')
     return (clock.top>=job.bottom||clock.left>=job.right)&&clock.bottom<=mute.top&&
       ['#reverse','#left','#right','#gas','#jump','#taxi','#rear'].every(k=>{
        const el=document.querySelector(k),b=box(k)
        return b.left>=0&&b.right<=innerWidth&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
       })
    })
    assert.ok(clear,'driving controls at '+width)
   }
  }
  await page.goto(site+'/share/lyulin/')
  await click('#reportStart:enabled')
  const third=await read()
  assert.ok(third.every((s,i)=>s!==second[i]))
  await click('#homeRoute')
  await click('#beginLife')
  await visible('#briefing')
  assert.match(page.url(),/missions=/)
  await checkHome(page,click,third[2])
  await visible('#briefing')
  await snap('route')
  assert.deepEqual(errors,[])
  console.log(touch?'Touch':'Keyboard',first.slice(0,3),'home, restart, theft, reverse, reload and first investigation OK')
 }catch(e){await snap('failure');throw e}
 finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{for(const touch of [false,true])await check(b,touch)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
