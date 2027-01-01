// Public entry points only. Optional screenshots via SHOTS=/tmp/result
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=(process.env.SITE||'http://127.0.0.1:5393')+'/share/lyulin/'
async function tour(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
 const lang=mobile?'en':'bg',errors=[]
 page.setDefaultTimeout(45000)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',e=>{if(e.type()==='error'&&/WebGL|shader|GL_INVALID/i.test(e.text()))errors.push(e.text().slice(-200))})
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/lyulin/'))errors.push(r.url())})
 const visit=async(query,state,name)=>{
  await page.goto(url+'?lang='+lang+'&'+query)
  await page.waitForSelector('body[data-ride="'+state+'"] #city')
  await page.waitForTimeout(1000)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+name+'-'+lang+'.png'})
  assert.deepEqual(errors,[])
 }
 try{
  await visit('place=n4588681492','foot','bakery')
  if(!mobile){
   await page.keyboard.down('Shift')
   await page.keyboard.down('w')
   try{await page.waitForSelector('body[data-ride=shop]',{timeout:8000})}
   finally{await page.keyboard.up('w');await page.keyboard.up('Shift')}
  }else await visit('place=n4588681492&inside=1','shop','interior')
  assert.equal(await page.textContent('#storeName'),mobile?'Bakery':'Пекарна')
  await visit('place=n7252242817','foot','market')
  await visit('place=market-4','foot','stalls')
  await visit('place=vladigerov-51','foot','boulevard')
  await visit('line=A2387&stop=1719','bus','route')
  assert.match(await page.textContent('#task'),/111/)
  console.log(lang,'bakery, market, boulevard and 111 passed')
 }finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{await tour(b,false);await tour(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
