// Public game and normal controls only. Both inputs walk from the metro
// toward the first pedestrian. No injected clock or simulation state.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const site=process.env.SITE||'http://127.0.0.1:5393'

async function play(browser,touch,combat){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1000,height:640},hasTouch:touch,isMobile:touch})
 const errors=[]
 page.setDefaultTimeout(45000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/dev/lyulin/'))errors.push(r.url())})
 try{
  await page.goto(site+'/share/lyulin/')
  await page.waitForSelector('#play:enabled')
  await page.click('#play')
  await page.waitForSelector('body[data-ride=foot]')
  assert.equal(await page.isVisible('#punch'),touch)
  if(touch){
   const b=await page.locator('#stick').boundingBox()
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2-30)
   await page.mouse.down()
  }else await page.keyboard.down('w')
  await page.waitForSelector('#targetCue:visible')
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
   assert.match(await page.textContent('#respawn'),/Метро „Люлин“ след/)
   await page.waitForSelector('body:not([data-pursuit]) #task:has-text("Метро")')
   assert.equal(await page.textContent('#hitPoints'),'100')
   assert.ok(page.url().includes('place=metro-Lyulin'))
   assert.deepEqual(errors,[])
   console.log('Held combo, fatal fall, police damage, defeat and recovery at the metro OK')
   return
  }
  await page.waitForSelector('body[data-pursuit=hold]')
  assert.match(await page.textContent('#alertValue'),/Арест след/)
  assert.equal(await page.isVisible('#punch'),touch)
  await counter()
  await page.waitForSelector('body[data-pursuit=chase] #pursuit[data-level="1"]')
  assert.equal(await page.locator('#wantedStars .earned').count(),2)
  assert.match(await page.textContent('#alertTitle'),/Преследват те [2-5] полицаи/)
  for(let i=0;i<2;i++){
   await page.waitForSelector('body[data-pursuit=hold] #targetCue:visible')
   await counter()
   await page.waitForSelector('body[data-pursuit=chase]')
  }
  await page.waitForSelector('#pursuit[data-level="2"]')
  assert.equal(await page.locator('#wantedStars .earned').count(),3)
  console.log('Counter during hold, two calls for backup and temporary knockdown OK')
  await page.waitForSelector('body[data-pursuit=hold]')
  await page.waitForSelector('body[data-pursuit=arrest]')
  assert.match(await page.textContent('#alertTitle'),/Арестуван/)
  assert.equal(await page.isVisible('#punch'),false)
  await page.waitForSelector('body:not([data-pursuit]) #task:has-text("Метро")')
  assert.equal(await page.isVisible('#pursuit'),false)
  assert.equal(await page.isVisible('#punch'),touch)
  assert.ok(page.url().includes('place=metro-Lyulin'))
  assert.deepEqual(errors,[])
  console.log('Arrest and return to Lyulin metro OK')
 }finally{await page.close()}
}
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{for(const combat of [true,false])for(const touch of [false,true])await play(browser,touch,combat)}
 finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
