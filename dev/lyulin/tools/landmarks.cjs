// Exercise every located record, then open the same lookups in the game.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:5393'

;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await b.newPage({viewport:{width:375,height:730},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('response',r=>{if(r.status()>=400&&r.url().includes('/dev/'))errors.push(r.status()+' '+r.url())})
  let loads=0
  p.on('request',r=>{if(r.url().includes('/iso-lyulin.json'))loads++})
  const save=async name=>{
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/view-'+name+'.png'})
  }
  await p.goto(site+'/share/public-money/?id=c-468878')
  await p.waitForSelector('#detail[open] .site-view')
  assert.equal(loads,0)
  assert.match(await p.locator('#sheet a[href*="/share/lyulin/"]').first().getAttribute('href'),/place=block-428/)
  const ids=await p.evaluate(async()=>{
   const {rows}=await import('/dev/public-money/model.js')
   const {detail}=await import('/dev/public-money/register.js')
   const sites=new Map(rows.filter(r=>r.point).map(r=>[r.point[2],r]))
   for(const [id,r] of sites){
    detail(r.id)
    const panel=document.querySelector('#detail'),el=panel.querySelector('.site-view')
    const link=new URL(el.querySelector('a').href)
    if(link.searchParams.get('center')!==r.point.slice(0,2).join(','))throw Error(id+' center')
    await el.querySelector('button').onclick()
    const canvas=el.querySelector('canvas')
    if(!canvas||canvas.width<512||panel.scrollWidth>panel.clientWidth+1)throw Error(id+' '+el.innerText)
    const ctx=canvas.getContext('2d')
    const colours=new Set()
    for(let i=3;i<canvas.width;i+=25)for(let j=245;j<canvas.height-245;j+=30)
     colours.add(ctx.getImageData(i,j,1,1).data.join())
    if(colours.size<5)throw Error(id+' blank area')
   }
   detail(sites.get('w23736182').id)
   return sites.size
  })
  assert.equal(loads,1)
  assert.ok(ids>=88)
  await p.tap('.site-view button')
  await p.waitForSelector('.site-frame:visible')
  await save('register')
  console.log(ids,'locations, actual map coordinates, no empty previews, one district download')
  for(const key of ['w17340575','w23736182','w317532167','w871648517']){
   await p.goto(site+'/share/lyulin/?site='+key)
   await p.tap('.site-view button')
   await p.waitForSelector('.site-frame:visible')
   await save(key)
   assert.ok(await p.locator('#panel').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
   await p.tap('.site-view button')
   assert.equal(await p.isVisible('.site-frame'),false)
   if(key==='w23736182'){
    await p.tap('#close')
    await p.waitForSelector('#receipt.folded [data-fold]:visible')
    await save('school')
    await p.keyboard.down('w')
    await p.waitForSelector('#receipt [data-file]:visible')
    await p.keyboard.up('w')
    assert.equal(await p.getAttribute('#receipt [data-fold]','aria-expanded'),'true')
   }
  }
  assert.deepEqual(errors,[])
  console.log('Game previews, including off-map location, passed')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
