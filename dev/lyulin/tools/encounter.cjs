// Public game and normal controls only. Both inputs walk from the metro
// toward the first pedestrian. No injected clock or simulation state.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {checkHome}=require('./home.cjs')
const site=process.env.SITE||'http://127.0.0.1:5393'

async function play(browser,touch,combat){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1000,height:640},hasTouch:touch,isMobile:touch})
 const errors=[]
 page.setDefaultTimeout(45000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/dev/lyulin/'))errors.push(r.url())})
 try{
  // The metro link gives both modes the same first group of passers-by.
  await page.goto(site+'/share/lyulin/?place=metro-Lyulin')
  await page.waitForSelector('body[data-metro-door]')
  const click=s=>touch?page.tap(s):page.click(s)
  const identity=async()=>{
   await click('#pause')
   const [name,age]=(await page.textContent('#resident')).split(' · ')
   const address=(await page.textContent('#address')).replace(/^Люлин, /,'')
   await click('#close')
   return [name,String(parseInt(age)),address]
  }
  const first=await identity()
  assert.equal(await page.isVisible('#punch'),touch)
  // Follow the school investigation without teleporting away from the NPCs.
  if(combat){
   await click('#pause')
   await click('[data-do="missions"]')
   await click('[data-case="6533"]')
   await click('[data-field="route"]')
   await page.waitForSelector('body[data-mission] #briefing:visible')
   assert.match(await page.textContent('#counter'),/4\/8/)
   assert.equal(await page.isVisible('#punch'),touch)
   if(touch){
    for(const [width,height] of [[320,568],[844,390],[390,844]]){
     await page.setViewportSize({width,height})
     assert.ok(await page.locator('#punch').evaluate(el=>{
      const b=el.getBoundingClientRect()
      return b.width>=44&&b.height>=44&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
     }),'punch reachable at '+width)
    }
   }
  }
  if(touch){
   const b=await page.locator('#stick').boundingBox()
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2-30)
   await page.mouse.down()
  }else await page.keyboard.down('w')
  await page.waitForSelector('#targetCue:visible')
  if(combat)assert.ok(await page.locator('#punch').evaluate(el=>el.classList.contains('ready')))
  assert.equal(await page.textContent('#hitPoints'),'100')
  if(touch){
   await page.mouse.up()
   if(combat){
    const b=await page.locator('#punch').boundingBox()
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2)
    await page.mouse.down()
   }else await page.tap('#punch')
  }else{
   await page.keyboard.up('w')
   if(combat)await page.keyboard.down('g')
   else await page.keyboard.press('g')
  }
  await page.waitForSelector('body[data-pursuit=chase] #pursuit')
  if(combat)assert.ok(await page.locator('body').evaluate(el=>el.hasAttribute('data-mission')))
  assert.equal(await page.locator('#wantedStars .earned').count(),1)
  const distance=parseInt(await page.textContent('#alertValue'))
  assert.ok(distance>1&&distance<=32)
  console.log(touch?'Touch':'Keyboard','Witness starts chase at',distance,'m')
  const counter=async()=>touch?page.tap('#punch'):page.keyboard.press('g')
  if(combat){
   await page.waitForSelector('#pursuit[data-level="2"]')
   if(touch)await page.mouse.up()
   else await page.keyboard.up('g')
   assert.match(await page.textContent('#message'),/Загина минувач/)
   // Resist each new arrest attempt. Watch for the patrol's counterattacks.
   let hurt=false
   for(let i=0;i<20;i++){
    await page.waitForSelector('body[data-pursuit=hold],body[data-pursuit=death]')
    if(await page.isVisible('#defeat'))break
    const hp=Number(await page.textContent('#hitPoints'))
    if(hp>0&&hp<100)hurt=true
    await counter()
    await page.waitForSelector('body:not([data-pursuit=hold])')
   }
   await page.waitForSelector('body[data-pursuit=death] #defeat:visible')
   assert.ok(hurt)
   assert.equal(await page.textContent('#hitPoints'),'0')
   assert.equal(await page.isVisible('#punch'),false)
   assert.match(await page.textContent('#respawn'),/поема случая след/)
   await page.waitForSelector('body[data-residence=flat] #homeRoute:visible')
   const next=await page.locator('#lifeName,#lifeAge,#lifeBlock').allTextContents()
   assert.equal(next.length,3)
   assert.ok(next.every((s,i)=>s&&s!==first[i]))
   assert.equal(await page.textContent('#lifeCount'),'Живот 02')
   await click('#homeRoute')
   await click('#beginLife')
   await page.waitForSelector('body:not([data-pursuit]) #pause:visible')
   await checkHome(page,click,next[2])
   assert.equal(await page.textContent('#hitPoints'),'100')
   assert.deepEqual(errors,[])
   console.log('Held combo, fatal fall, police damage, defeat and recovery at the new block OK')
   return
  }
  await page.waitForSelector('body[data-pursuit=hold]')
  assert.match(await page.textContent('#alertValue'),/Арест след/)
  assert.equal(await page.isVisible('#punch'),touch)
  // Hold a combo on the arresting officer. Release if another officer
  // takes over and wait for an actual hold before defending again.
  const strike=async()=>{
   if(!touch)return page.keyboard.down('g')
   const box=await page.locator('#punch').boundingBox()
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
   await page.mouse.down()
  }
  const release=()=>touch?page.mouse.up():page.keyboard.up('g')
  await strike()
  await page.waitForSelector('body[data-pursuit=chase] #pursuit[data-level="1"]')
  assert.equal(await page.locator('#wantedStars .earned').count(),2)
  assert.match(await page.textContent('#alertTitle'),/Преследват те [2-5] полицаи/)
  for(let i=0;i<5;i++){
   await page.waitForSelector('body[data-pursuit=hold] #targetCue:visible, #pursuit[data-level="2"]')
   await release()
   if(await page.getAttribute('#pursuit','data-level')==='2')break
   await strike()
   await page.waitForSelector('body[data-pursuit=chase]')
  }
  await release()
  await page.waitForSelector('#pursuit[data-level="2"]')
  assert.equal(await page.locator('#wantedStars .earned').count(),3)
  console.log('Counter during hold, two calls for backup and temporary knockdown OK')
  await page.waitForSelector('body[data-pursuit=hold]')
  await page.waitForSelector('body[data-pursuit=arrest]')
  assert.match(await page.textContent('#alertTitle'),/Арестуван/)
  assert.equal(await page.isVisible('#punch'),false)
  await page.waitForSelector('body:not([data-pursuit]) #pause:visible')
  await checkHome(page,click,first[2])
  assert.equal(await page.isVisible('#pursuit'),false)
  assert.deepEqual(await identity(),first)
  assert.equal(await page.isVisible('#prologue'),false)
  assert.equal(await page.isVisible('#punch'),touch)
  assert.deepEqual(errors,[])
  console.log('Arrest and return to the same block OK')
 }finally{await page.close()}
}
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{for(const combat of [true,false])for(const touch of [false,true])await play(browser,touch,combat)}
 finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
