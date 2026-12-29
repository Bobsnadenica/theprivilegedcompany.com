// Render the site's own illustration and font, without external assets.
const { chromium }=require('playwright')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1})
  await p.goto((process.env.SITE||'http://127.0.0.1:5195')+'/dev/public-money/')
  await p.waitForSelector('#base')
  await p.evaluate(async()=>{
   document.body.innerHTML=`<div style="padding:68px 68px 0;position:relative;z-index:1">
    <div class="brand" style="font-size:30px"><img width="44" src="mark.svg">Люлин в числа</div>
    <h1 style="font-size:85px;margin:36px 0 22px">Къде отиват парите ни<span>?</span></h1>
    <div class="kicker" style="font-size:27px">София &nbsp; / &nbsp; Район „Люлин“</div></div>
    <img src="skyline.svg" style="position:absolute;width:1010px;right:60px;bottom:15px">`
   await document.fonts.ready
   await Promise.all([...document.images].map(x=>x.decode()))
  })
  await p.screenshot({path:path.resolve(__dirname,'../../../share/public-money/cover.jpg'),type:'jpeg',quality:94})
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})
