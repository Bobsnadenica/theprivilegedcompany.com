// Check the map's public coordinates, not just the text in the introduction.
const assert=require('node:assert/strict')
const {origin}=require('../district.json')
const {views,extra}=require('../streetscape.json')
const {facts}=require('../features.json')

async function checkHome(page,click,address,overview=false){
 const {mapping}=await import('../coordinates.js')
 const ref=address.match(/^бл\.\s([^,]+)/)[1]
 const block=views.find(([i])=>String(extra[i]?.ref??facts[i]?.ref)===ref)
 assert.ok(block,'mapped block '+ref)
 await page.waitForSelector('body[data-ride=foot] #atlas:visible')
 await click('#atlas')
 const center=new URL(await page.getAttribute('#satellite','href')).searchParams.get('center')
 const {x,z}=mapping(center.split(',').map(Number),origin)
 const offset=Math.hypot(x-block[2],z-block[3])
 // The door stays fixed if the overview camera is adjusted around a sign.
 // Check the final footfall to centimetre precision, not the distant photo spot.
 if(overview)assert.ok(offset<4.1,'бл. '+ref+' · displacement '+offset+' m')
 else{
  const {leavingView}=await import('../departure.js')
  const distance=leavingView({x:0,z:30,door:[0,0]},1,true).actor.z
  const gap=Math.hypot(x-block[4],z-block[5])
  assert.ok(Math.abs(gap-distance)<.1,'бл. '+ref+' · door distance '+gap+' m')
 }
 const heading=Number(new URL(await page.getAttribute('#pano','href')).searchParams.get('heading'))
 const expected=(overview?180:0)-Math.atan2(block[4]-x,block[5]-z)*180/Math.PI
 // The public URL rounds both degrees to six decimal places and the bearing
 // to tenths. At seven metres this can mean over half a degree of yaw.
 const gap=Math.hypot(x-block[4],z-block[5])
 const degrees=Math.abs((heading-expected+540)%360-180)
 assert.ok(degrees<.06+Math.atan2(.071,gap)*180/Math.PI,'бл. '+ref+' · yaw error '+degrees)
 assert.equal(new URL(page.url()).searchParams.has('place'),false)
 await click('[data-do=shops]')
 const row=page.locator('#shopList > div').filter({has:page.locator('[data-visit="block-'+ref+'"]')})
 const distance=parseInt(await row.locator('small').textContent(),10)
 assert.ok(overview?distance===0:Math.abs(distance-offset)<4.7)
 await click('#close')
}

async function visitMetro(page,click){
 await click('#pause')
 await click('[data-do=shops]')
 await click('[data-brand="Метро"]')
 await click('[data-visit="metro-Lyulin"]')
 await page.waitForSelector('body[data-metro-door]')
}

module.exports={checkHome,visitMetro}
