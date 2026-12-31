// Exercise the same share link and touch targets people open in a phone browser.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=(process.env.SITE||'http://127.0.0.1:5393')+'/share/lyulin/?site='

async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const page=await browser.newPage({viewport:{width:393,height:692},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(25000)
  page.on('pageerror',err=>errors.push(err.message))
  const open=async site=>{
   await page.goto(url+site)
   await page.waitForSelector('.statement-total')
  }
  const compact=async selector=>(await page.innerText(selector)).replace(/\s/g,'')
  const rows=page.locator('.statement-list .finance-payment')
  const check=async (amount,count,dates)=>{
   assert.equal(await compact('.statement-amount'),amount+'€')
   assert.equal(await rows.count(),count)
   assert.equal(await page.innerText('.statement-dates'),dates)
   assert.ok(await page.locator('#panel').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
  }
  await open('parcel-68134.4360.425')
  assert.equal(await page.innerText('#heading'),'Люлин градина')
  assert.match(await compact('.statement-deal'),/1185611,38€.*03.05.2027/)
  await check('279534,84',3,'01.12.2025 – 29.09.2026')
  assert.equal(await compact('.statement-total .resident-share'),'2,78€нажител')
  assert.match(await compact('.price-review aside'),/AIкоментар93%.*аванс/)
  assert.match(await compact('.resident-method'),/100473.*31.12.2025/)
  assert.match(await page.getAttribute('.resident-method a','href'),/^https:\/\/www\.nsi\.bg\//)
  assert.ok((await compact('#panel')).includes('Платец·Район„Люлин“'))
  assert.equal((await compact('#panel')).split('279534,84€').length,2)
  assert.equal(await page.locator('.address-docs .budget-row').count(),4)
  assert.ok((await compact('.address-docs')).includes('безДДС1185611,38€'))
  const last=await rows.last().boundingBox(),panel=await page.locator('#panel').boundingBox()
  assert.ok(last.y+last.height<=panel.y+panel.height,'All three transfers should be visible before scrolling')
  if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+'/statement.png'})
  for(const [index,expected] of [
   ['СОФЕКОСТРОЙ ЕАД','258678,84€','01.12.2025','Аванс'],
   ['СУПЕР К ООД','14880,00€','07.05.2026','Надзор'],
   ['АРНАУДОВ АРХИТЕКТИ ЕООД','5976,00€','29.09.2026','Инвеститорски контрол']
  ].entries()){
   const row=rows.nth(index),summary=row.locator('summary')
   assert.equal((await summary.innerText()).replace(/\s/g,''),expected.join('').replace(/\s/g,''))
   await summary.tap()
   await row.locator('a[href^="https://data.egov.bg/data/resourceView/"]').waitFor()
   assert.ok(await row.locator('a[href*="?id=p-"]').count())
   await summary.tap()
  }
  const choices=page.locator('.price-review fieldset button')
  await choices.first().tap()
  assert.equal(await choices.first().getAttribute('aria-pressed'),'true')
  await choices.nth(1).tap()
  assert.equal(await choices.first().getAttribute('aria-pressed'),'false')
  assert.equal(await choices.nth(1).getAttribute('aria-pressed'),'true')
  if(process.env.SHOT_DIR){
   await page.locator('.price-review').evaluate(el=>el.scrollIntoView({block:'center'}))
   await page.screenshot({path:process.env.SHOT_DIR+'/price-review.png'})
  }
  await page.tap('[data-year="2026"]')
  await check('20856,00',2,'07.05.2026 – 29.09.2026')
  assert.equal(await compact('.statement-total .resident-share'),'0,21€нажител')
  assert.match(await compact('.price-review aside'),/Надзорът/)
  assert.equal(await page.locator('.price-review [aria-pressed=true]').count(),0)
  await page.tap('[data-year="2025"]')
  await check('258678,84',1,'01.12.2025')
  assert.equal(await compact('.statement-total .resident-share'),'2,57€нажител')
  assert.doesNotMatch(await compact('.price-review aside'),/93%/)
  await page.tap('[data-year=""]')
  await page.tap('.statement-heading button')
  await page.tap('button[data-month="2026-09"]')
  assert.equal(await page.locator('.finance-events .finance-payment').count(),1)
  assert.equal(await compact('.finance-months .finance-resident'),'0,06€нажител')
  assert.match(await compact('.finance-events'),/5976,00€/)
  await page.tap('.back-to-site button')
  await page.tap('.address-docs [data-project="c-538268"]')
  assert.equal(await page.innerText('.finance-period'),'01.12.2025 – 29.09.2026')
  assert.equal(await compact('.finance-total .finance-resident'),'2,78€нажител')
  assert.match(await compact('.work-end'),/03.05.2027/)
  assert.match(await compact('.work-stage'),/26.08.2026/)
  await page.tap('.back-to-site button')
  for(const size of [{width:1150,height:800},{width:320,height:540}]){
   await page.setViewportSize(size)
   await check('279534,84',3,'01.12.2025 – 29.09.2026')
  }
  await open('w19057701')
  assert.equal(await rows.count(),6)
  await page.tap('.statement-more')
  assert.equal(await rows.count(),12)
  await page.selectOption('.statement-payee','ЕЛЕКТРОХОЛД ТРЕЙД ЕАД')
  const names=await rows.locator('summary b').allTextContents()
  assert.ok(names.length&&names.every(name=>name==='ЕЛЕКТРОХОЛД ТРЕЙД ЕАД'))
  await page.fill('.statement-filters input','13.01.2025')
  await check('4111,09',1,'13.01.2025')
  assert.equal(await compact('.statement-total .resident-share'),'0,04€нажител')
  await page.tap('[data-year="2026"]')
  assert.equal(await rows.count(),0)
  assert.equal(await page.locator('.statement-amount').count(),0)
  assert.equal(await page.locator('.price-review').count(),0)
  await open('n401623964')
  assert.match(await compact('.statement-total'),/1954601,83€.*вътрешнипреводи/)
  assert.match(await compact('.statement-total .resident-share'),/безвътрешнитепреводи/)
  await open('design-c-619962')
  assert.match(await page.innerText('.statement-total'),/Без потвърден превод/)
  assert.equal(await page.locator('.price-review').count(),0)
  assert.equal(await page.locator('.statement-amount').count(),0)
  assert.deepEqual(errors,[])
  console.log('Verified address totals, periods, recipients, purposes, evidence, documents and filters at',url)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
