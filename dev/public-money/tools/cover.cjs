// Render a static card with the app’s own isometric map, local fonts and artwork.
const {chromium}=require('playwright')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1})
  await p.goto((process.env.SITE||'http://127.0.0.1:5195')+'/dev/public-money/index.html')
  await p.waitForSelector('#base')
  await p.evaluate(async()=>{
   const {createIsometric}=await import('./isometric.js')
   const places=await fetch('./data/places.json').then(r=>r.json())
   const garden=(await fetch('./data/permits.json').then(r=>r.json())).sources.find(p=>p.id==='permit-garden')
   document.body.innerHTML=`
    <div id="district" style="position:absolute;left:440px;top:-32px;width:890px;height:932px;filter:saturate(1.13)"></div>
    <div style="position:absolute;inset:0;background:linear-gradient(90deg,#0b2637 36%,rgba(11,38,55,.98) 41%,rgba(11,38,55,.92) 49%,rgba(11,38,55,.64) 58%,rgba(11,38,55,0) 71%)"></div>
    <div style="position:absolute;left:60px;top:66px;color:white">
     <div class="brand" style="font-size:35px;gap:16px">
      <svg width="48" height="48" viewBox="0 0 36 36"><path fill="white" d="M1 34V18l9-5v21zm12 0V11l9-5v28z"/><path fill="#65e5b7" d="M25 34V4l9-4v34z"/></svg>Люлин в числа
     </div>
     <h1 style="font-size:99px;line-height:1.04;margin:85px 0 68px">Къде отиват<br><span style="color:#65e5b7">парите ни?</span></h1>
     <div style="font-size:29px;font-weight:650;letter-spacing:-.7px">Провери разходите около твоя блок.</div>
    </div>
    <svg style="position:absolute;left:780px;top:165px;filter:drop-shadow(0 10px 12px #11243363)" width="260" height="290" viewBox="-130 -227 260 290">
     <ellipse rx="120" ry="51" fill="#00685266" stroke="white" stroke-width="4"/>
     <ellipse rx="79" ry="32" fill="#00544bb3" stroke="#65e5b7" stroke-width="5"/>
     <ellipse rx="31" ry="12" fill="#062c36"/>
     <path d="M0 0C-17-21-84-83-84-133a84 84 0 1 1 168 0C84-83 17-21 0 0Z" fill="#005646" stroke="white" stroke-width="9"/>
     <circle cy="-133" r="63" fill="#ffda59"/>
     <text y="-100" text-anchor="middle" fill="#0b2637" font-size="95" font-weight="800">€</text>
    </svg>
    <div style="position:absolute;bottom:15px;right:16px;background:#0b2637de;color:white;padding:3px 9px;border-radius:4px;font-size:15px">© OpenStreetMap contributors</div>`
   const map=L.map('district',{zoomAnimation:false,fadeAnimation:false,zoomControl:false,attributionControl:false}).setView(garden.landmark.slice(0,2),17)
   await createIsometric(map,places).enable()
   if(!document.querySelector('#district canvas'))throw Error('Missing map tiles')
   await document.fonts.ready
  })
  await p.screenshot({path:path.resolve(__dirname,'../../../share/public-money/lyulin-map.jpg'),type:'jpeg',quality:94})
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})
