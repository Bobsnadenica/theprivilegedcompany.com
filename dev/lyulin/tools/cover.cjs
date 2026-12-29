// Render a 1200×630 sharing card directly from the game scene, with no external assets.
const {chromium}=require('playwright')
const {resolve}=require('node:path')
const {mkdirSync,writeFileSync}=require('node:fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await b.newPage({viewport:{width:1200,height:630}})
  await p.goto((process.env.SITE||'http://127.0.0.1:5393')+'/dev/lyulin/?lang=bg&project='+(process.env.SCENE||'c-453574'))
  await p.locator('.site-actions .primary').click()
  await p.waitForSelector('.site-tag:visible')
  await p.evaluate(async()=>{
   document.getElementById('hud').hidden=true
   document.getElementById('city').style.left='21%'
   document.getElementById('city').style.width='100%'
   const card=document.createElement('div')
   card.innerHTML=`<style>
    body {background:#081629}
    #hud,#start,#osm{display:none!important}
    #poster{position:fixed;inset:0;background:linear-gradient(90deg,#081629 0%,#081629 21%,#081629f5 29%,#081629bb 42%,#08162911 64%,#08162900 92%),linear-gradient(0deg,#07112d66,transparent 58%);padding:74px 64px;color:#fffbee;font-weight:850}
    #poster header{display:flex;align-items:center;font-size:26px;letter-spacing:2px;gap:14px}
    #poster .brandicon{width:53px;height:53px;padding:4px;background:#1a304a;border-radius:16px}
    #poster .name{display:inline-block;font-size:82px;letter-spacing:-.07em;font-weight:1000;margin:69px 0 8px;line-height:1;color:#ffce49}
    #poster h2{font-size:76px;font-weight:850;letter-spacing:-.059em;line-height:1.04}
    #poster footer{display:flex;align-items:center;gap:13px;font-size:24px;letter-spacing:-.025em;margin-top:55px}
    #poster footer i{height:13px;width:13px;border-radius:50%;background:#ffcb43;box-shadow:0 0 19px #ffbd52}
    #poster aside{position:absolute;right:24px;bottom:15px;color:white;font-size:13px;letter-spacing:.015em;text-shadow:0 1px 5px #0e1e35}
   </style>
   <div id="poster"><header><img class="brandicon" src="icon.svg" alt="">ЛЮЛИН ЕКСПРЕС</header>
    <div class="name">Люлин в 4D</div>
    <h2>Къде отиват<br>парите ни?</h2>
    <footer><i></i> Проекти · Договори · Плащания</footer><aside>© Сътрудници на OpenStreetMap</aside>
   </div>`
   document.body.append(card)
   await document.fonts.ready
   await card.querySelector('img').decode()
  })
  await p.waitForTimeout(600)
  const data=await p.screenshot({type:'jpeg',quality:94})
  if(process.env.OUT)writeFileSync(process.env.OUT,data)
  else{
   const share=resolve(__dirname,'../../../share/lyulin')
   mkdirSync(share,{recursive:true})
   for(const name of [resolve(share,'cover.jpg'),resolve(__dirname,'../cover.jpg')])writeFileSync(name,data)
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
