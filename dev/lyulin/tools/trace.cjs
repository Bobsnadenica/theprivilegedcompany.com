// Check the public register and the phone through the same user journey.
// Do not activate the mailto link or send a request.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:5393'

async function verify(browser,game,touch){
 const page=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1240,height:860},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
 const label=(game?'phone':'register')+(touch?'-mobile':'-desktop')
 const shot=async step=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/trace-'+label+'-'+step+'.png'})}
 const el=s=>page.locator(s).first()
 const click=s=>el(s)[touch?'tap':'click']()
 const counts=async n=>assert.equal((await el('.tr-count').innerText()).split(' ')[0],String(n))
 const noOverflow=async()=>assert.ok(await el(game?'#panel':'body').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 const errors=[]
 page.setDefaultTimeout(30000)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(site+'/dev/'))errors.push(r.status()+' '+r.url())})
 try{
  await page.goto(site+(game?'/share/lyulin/?phone=trace':'/share/public-money/#trace'),{waitUntil:'domcontentloaded'})
  await el('.tr-ledger .tr-count').waitFor()
  await counts(67)
  const flat=async s=>(await el(s).innerText()).replace(/\s/g,'')
  assert.ok((await flat('.tr-count')).includes('1791880,45'))
  assert.ok((await flat('.tr-hero')).includes('2174936,55'))
  assert.equal(await page.locator('.tr-results details').count(),32)
  await noOverflow()
  await shot('start')
  const pending=page.waitForEvent('download')
  await click('.tr-export')
  const csv=require('node:fs').readFileSync(await (await pending).path(),'utf8')
  assert.equal(csv.trim().split('\r\n').length,68)
  assert.ok(csv.includes('p-263-77378')&&!csv.includes('p-261-95740'))
  if(process.env.SHOTS&&!game&&!touch)require('node:fs').writeFileSync(process.env.SHOTS+'/lyulin-67.csv',csv)
  await click('[data-scope=all]')
  await counts(97)
  await click('[data-scope=mapped]')
  await counts(30)
  const filter=el('.tr-filters select'),search=el('.tr-filters input')
  await filter.selectOption('recipient')
  await counts(27)
  await search.fill('пламък')
  await counts(9)
  assert.ok((await flat('.tr-count')).includes('44992,44'))
  await search.fill('')
  await click('[data-scope=missing]')
  await filter.selectOption('area')
  await counts(3)
  assert.ok((await flat('.tr-count')).includes('30672,11'))
  await filter.selectOption('')
  await search.fill('ддд')
  await counts(4)
  assert.ok((await flat('.tr-count')).includes('578555,73'))
  const row='[data-transfer=p-263-77378]'
  await el(row).scrollIntoViewIfNeeded()
  await shot('company')
  await click(row)
  const note=game?'.nd .tr-note':'#sheet .tr-note'
  await el(note).waitFor()
  const draft=decodeURIComponent(await el(game?'.nd a[href^="mailto:"]':'#sheet #ask').getAttribute('href'))
  assert.ok(draft.startsWith('mailto:')&&draft.includes('адреси')&&draft.replace(/\s/g,'').includes('389226,14'))
  await el(note).scrollIntoViewIfNeeded()
  await noOverflow()
  await shot('question')
  if(game){
   await click('.tr-clue button')
   await el(note).waitFor({state:'detached'})
   await click('.nd-back')
   await el(note).waitFor()
   await click('.nd-back')
  }else await click('#detail form button')
  await el(row).waitFor()
  await counts(4)
  assert.equal(await search.inputValue(),'ддд')
  assert.deepEqual(errors,[])
  console.log(label,'OK')
 }catch(e){await shot('failed');console.log(label,errors);throw e}
 finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{for(const t of [true,false])for(const game of [false,true])await verify(b,game,t)}
 finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
