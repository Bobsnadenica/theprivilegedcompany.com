// Public game and normal controls only. Both inputs walk from the metro
// toward the first pedestrian. No injected clock or simulation state.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const site=process.env.SITE||'http://127.0.0.1:5393'

async function play(browser,touch){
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
  if(touch){
   await page.mouse.up()
   await page.tap('#punch')
  }else{
   await page.keyboard.up('w')
   await page.keyboard.press('g')
  }
  await page.waitForSelector('body[data-pursuit=chase] #pursuit')
  const distance=parseInt(await page.textContent('#alertValue'))
  assert.ok(distance>1&&distance<=32)
  console.log(touch?'Touch':'Keyboard','Witness starts chase at',distance,'m')
  await page.waitForSelector('body[data-pursuit=hold]')
  assert.match(await page.textContent('#alertValue'),/Арест след/)
  assert.equal(await page.isVisible('#punch'),touch)
  const counter=async()=>touch?page.tap('#punch'):page.keyboard.press('g')
  await counter()
  await page.waitForSelector('body[data-pursuit=chase] #pursuit[data-level="1"]')
  assert.match(await page.textContent('#alertTitle'),/Преследват те [2-5] полицаи/)
  for(let i=0;i<2;i++){
   await page.waitForSelector('body[data-pursuit=hold] #targetCue:visible')
   await counter()
   await page.waitForSelector('body[data-pursuit=chase]')
  }
  await page.waitForSelector('#pursuit[data-level="2"]')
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
 try{for(const touch of [false,true])await play(browser,touch)}
 finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
