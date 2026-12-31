// Check the map's public coordinates, not just the text in the introduction.
const assert=require('node:assert/strict')
const {origin}=require('../district.json')
const {views,extra}=require('../streetscape.json')
const {facts}=require('../features.json')

async function checkHome(page,click,address){
 const {mapping}=await import('../coordinates.js')
 const ref=address.match(/^бл\.\s([^,]+)/)[1]
 const block=views.find(([i])=>String(extra[i]?.ref??facts[i]?.ref)===ref)
 assert.ok(block,'mapped block '+ref)
 await page.waitForSelector('body[data-ride=foot] #atlas:visible')
 await click('#atlas')
 const center=new URL(await page.getAttribute('#satellite','href')).searchParams.get('center')
 const {x,z}=mapping(center.split(',').map(Number),origin)
 const offset=Math.hypot(x-block[2],z-block[3])
 // scene.js shifts a viewing point by up to 4 m around signs and shelters.
 // Verify the exact in-game block as well as the original surveyed position.
 assert.ok(offset<4.1,'бл. '+ref+' · displacement '+offset+' m')
 const heading=Number(new URL(await page.getAttribute('#pano','href')).searchParams.get('heading'))
 const expected=180-Math.atan2(block[4]-x,block[5]-z)*180/Math.PI
 assert.ok(Math.abs((heading-expected+540)%360-180)<.5,'facing бл. '+ref)
 assert.equal(new URL(page.url()).searchParams.has('place'),false)
 await click('[data-do=shops]')
 const row=page.locator('#shopList > div').filter({has:page.locator('[data-visit="block-'+ref+'"]')})
 assert.match(await row.locator('small').textContent(),/^0 м /)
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
