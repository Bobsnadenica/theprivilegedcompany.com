// Exercise public controls, including walk-through entries. No game state injection.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=(process.env.SITE||'http://127.0.0.1:5393')+'/share/lyulin/'
async function tour(b,width,height,touch){
 const p=await b.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
 const errors=[]
 p.setDefaultTimeout(40000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error'&&/WebGL|shader|GL_INVALID/i.test(e.text()))errors.push(e.text().slice(-270))})
 p.on('response',r=>{if(r.status()>=400&&r.url().includes('/dev/lyulin/'))errors.push(r.status()+' '+r.url())})
 const click=selector=>touch?p.tap(selector):p.click(selector)
 const wait=selector=>p.waitForSelector(selector)
 const photo=async name=>{if(process.env.SHOT_DIR)await p.screenshot({path:process.env.SHOT_DIR+'/'+name+'-'+width+'.png'})}
 const inShop=async (name,where='')=>{
  await wait('body[data-ride=shop] #storeName:has-text("'+name+'")')
  if(where)await wait('#storeInfo:has-text("'+where+'")')
  assert.ok(!await p.isVisible('#receipt')&&!await p.isVisible('#punch'))
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('Разходка'))
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const accessible=await p.locator('#retailExit').evaluate(el=>{
   const r=el.getBoundingClientRect()
   return r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  })
  assert.ok(accessible,name+' unreachable exit')
 }
 const outside=async()=>{
  await wait('body[data-ride=foot] #atlas')
  assert.ok(!new URL(p.url()).searchParams.has('inside'))
 }
 const enterFromStreet=async id=>{
  await p.goto(url+'?place='+id)
  await outside()
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  await wait('body[data-ride=shop]')
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
 }
 try{
  if(!touch){
   await enterFromStreet('w17266272')
   await inShop('ФАНТАСТИКО')
   await photo('fantastico')
   await p.keyboard.down('s')
   await outside()
   await p.keyboard.up('s')
   await photo('pavement')
   await enterFromStreet('w1025184332')
  }else{
   await p.goto(url)
   await click('#shops')
   await p.fill('#shopSearch','West Mall')
   await click('[data-enter="w1025184332"]')
  }
  await inShop('West Mall','Етаж 0')
  await photo('mall')
  await click('#directory')
  assert.equal(await p.locator('[data-tenant]').count(),80)
  await click('[data-floor="-1"]')
  await inShop('West Mall','Етаж -1')
  if(touch){
   await click('#directory')
   await click('[data-tenant="n8173094961"]')
  }else{
   // The BILLA doors are on the left of the first arcade.
   await p.keyboard.down('a')
   // Walk to the side wall, then along it. Count simulated seconds as
   // the game caps slow frames at 100 ms on software-rendered WebGL.
   await p.evaluate(()=>new Promise(resolve=>{
    let last=performance.now(),elapsed=0
    function step(t){
     elapsed+=Math.min(100,t-last);last=t
     if(elapsed<3400)requestAnimationFrame(step)
     else resolve()
    }
    requestAnimationFrame(step)
   }))
   await p.keyboard.up('a')
   await p.keyboard.down('w')
   await p.waitForFunction(()=>!document.querySelector('#action').hidden&&document.querySelector('#action').textContent.includes('BILLA')||
    document.querySelector('#storeName').textContent==='BILLA',null,{timeout:8500})
   await p.keyboard.up('w')
   if(await p.textContent('#storeName')!=='BILLA')await p.keyboard.press('e')
  }
  await inShop('BILLA','West Mall')
  await photo('billa')
  await click('#retailExit')
  await inShop('West Mall','Етаж -1')
  await click('#directory')
  await click('[data-tenant="wm-dm"]')
  await inShop('dm','Етаж -1')
  await click('#retailExit')
  await inShop('West Mall','Етаж -1')
  await click('#retailExit')
  await outside()
  await photo('mall-street')
  await click('#pause')
  await click('[data-do="shops"]')
  await p.fill('#shopSearch','Lidl')
  await click('[data-enter="w1238947584"]')
  await inShop('Lidl')
  await photo('lidl')
  const share=p.url()
  assert.equal(new URL(share).searchParams.get('place'),'w1238947584')
  await p.reload()
  await inShop('Lidl')
  await click('#retailExit')
  await outside()
  assert.deepEqual(errors,[])
  console.log(width,height,'West Mall → BILLA → dm → street, Lidl, reload, no WebGL errors')
 }catch(e){
  console.log(p.url(),errors.slice(0,3))
  await photo('failed')
  throw e
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  await tour(b,1190,730,false)
  await tour(b,390,844,true)
  await tour(b,844,390,true)
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
