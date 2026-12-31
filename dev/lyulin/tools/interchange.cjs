// Follow a physical route from the street, through two junctions and up to
// the correct mapped pavement. No injected game state or shortcut exit.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=(process.env.SITE||'http://127.0.0.1:5393')+'/share/lyulin/'
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await b.newPage({viewport:{width:1080,height:690}})
  p.setDefaultTimeout(135000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-190))})
  const snap=id=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+id+'.png'}):null
  await p.goto(url+'?place=metro-Lyulin')
  await p.waitForSelector('body[data-metro-door]')
  const kb=p.keyboard
  assert.equal(await p.locator('#exits').count(),0)
  await kb.down('Shift')
  await kb.down('w')
  await p.waitForSelector('body[data-passage=crossing]')
  await p.waitForFunction(()=>parseInt(document.querySelector('#task').textContent.split(' · ').pop())<=48)
  await kb.up('w')
  await snap('junction')
  await kb.down('a')
  await p.waitForSelector('body[data-passage=link]')
  await p.waitForSelector('body[data-passage=crossing]')
  await kb.up('a')
  await snap('choice')
  await kb.down('w')
  await p.waitForURL(u=>u.searchParams.get('point')==='metro-474389484')
  await kb.up('w')
  await kb.up('Shift')
  await snap('outdoor')
  assert.equal(await p.locator('body[data-passage]').count(),0)
  assert.deepEqual(errors,[])
  console.log('Walked under Lyulin from 1 east through the connecting passage to 2 west',p.url())
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
