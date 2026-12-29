import {readFile,mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const game=new URL('../',import.meta.url),share=new URL('../../share/lyulin/',game)
const poster="lyulin-express-2.jpg"
const check=process.argv.includes('--check')
if(!check)await mkdir(share,{recursive:true})
for(const name of ['index.html','cover.jpg',poster]){
 const data=await readFile(new URL(name===poster?"cover.jpg":name,game))
 if(name==='index.html'){
  const html=data.toString('utf8')
  assert.ok(html.includes('<base href="/dev/lyulin/">'))
  for(const [key,value] of Object.entries({'og:url':'','og:image':poster,'og:image:secure_url':poster,'twitter:image':poster})){
   assert.ok(html.includes(`"${key}" content="https://www.theprivilegedcompany.com/share/lyulin/${value}"`))
  }
 }else{
  assert.equal(data.readUInt16BE(0),0xffd8)
  assert.ok(data.length<1e6)
  assert.ok([0xc0,0xc2].some(type=>data.includes(Buffer.from([0xff,type,0,17,8,2,118,4,176]))))
 }
 if(check)assert.deepEqual(await readFile(new URL(name,share)),data)
 else await writeFile(new URL(name,share),data)
}
const robots=await readFile(new URL('../../robots.txt',game),'utf8')
assert.equal(robots.split('Allow: /dev/lyulin/').length,3)
