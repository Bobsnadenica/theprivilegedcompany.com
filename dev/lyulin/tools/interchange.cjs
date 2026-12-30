// Follow a physical route from the train, through two junctions and up to
// the correct mapped pavement. No injected game state or shortcut exit.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=(process.env.SITE||'http://127.0.0.1:5393')+'/share/lyulin/'
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await b.newPage({viewport:{width:1080,height:690}})
  p.setDefaultTimeout(58000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-190))})
  const snap=id=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+id+'.png'}):null
  await p.goto(url)
  await p.click('#play:enabled')
  await p.click('#beginLife')
  await p.waitForSelector('body[data-metro-door]')
  await p.keyboard.press('e')
  await p.waitForSelector('#stationName:has-text("Люлин")')
  const go=async(key,selector)=>{
   await p.keyboard.down(key)
   await p.waitForSelector(selector)
   await p.keyboard.up(key)
  }
  await go('a','#stationName:has-text("Сливница")')
  await go('w','#stationInfo:has-text("Изход 2")')
  await snap('junction')
  await go('d','#stationInfo:has-text("2 запад")')
  await snap('choice')
  await p.keyboard.down('w')
  await p.waitForSelector('body[data-passage] #task:has-text("№2")')
  await snap('outdoor')
  await p.waitForURL(u=>u.searchParams.get('point')==='metro-474389484')
  await p.keyboard.up('w')
  assert.equal(await p.locator('body[data-passage]').count(),0)
  assert.deepEqual(errors,[])
  console.log('Walked via the Slivnitsa concourse, right pavement and exit 2 west',p.url())
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
