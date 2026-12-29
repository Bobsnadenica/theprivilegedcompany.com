import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { books, chapter } from '../storyleaf/books.js'
import { centerCrop, decodePhoto } from '../storyleaf/portrait.js'
import { drawScene } from '../storyleaf/artwork.js'

const asset = path => new URL('../storyleaf/'+path,import.meta.url)
const text = path => readFileSync(asset(path),'utf8')

for (const [id, book] of Object.entries(books)) {
  test(id+' has 12 different personalized chapters per language', () => {
    for (const [lang,name] of [['en','Jean-Luc'],['bg','Йоана']]) {
      assert.equal(book[lang].pages.length,12)
      const titles = new Set()
      for (let n=1; n<=12; n++) {
        const { title, paragraphs, alt } = chapter(id,lang,n,name)
        assert.ok(alt.includes(name))
        titles.add(title)
        const story = paragraphs.join(' ')
        assert.ok(story.includes(name))
        assert.ok(!story.includes('*'))
        assert.ok(story.split(/\s+/).length >= 35)
        assert.ok(chapter(id,lang,n).paragraphs.join(' ').includes(book[lang].name))
        assert.equal(/[а-яА-Я]/.test(story), lang==='bg')
      }
      assert.equal(titles.size,12)
    }
  })

  test(id+' has one guide for the cover and one for each distinct scene', () => {
    assert.equal(book.art.length,13)
    assert.equal(new Set(book.art.map(([key]) => key)).size,13)
    for (const [page,[key,x,y,w,chin,angle]] of book.art.entries()) {
      if (page) assert.match(key,/^[ab][0-5]$/)
      else assert.equal(key,'')
      assert.ok(x>w/2 && x+w/2<(page?512:1024))
      assert.ok(y>w/2 && chin>y && chin<(page?512:1536))
      assert.ok(Math.abs(angle)<30)
      if (!page) continue
      const calls=[]
      const context={ translate(){},scale(){},rotate(){},save(){},restore(){},drawImage:(...args)=>calls.push(args) }
      drawScene({getContext:()=>context},['a','b'],{id,page,patch:'face'})
      const [sheet,dx,dy]=calls[0]
      assert.equal(sheet+String(-(dx+dy*3)/512),key)
      assert.equal(calls[1][0],'face')
    }
    for (const suffix of ['','-a','-b']) {
      const file=readFileSync(asset('art/'+id+suffix+'.webp'))
      assert.equal(file.subarray(8,12).toString(),'WEBP')
    }
  })
}

test('oversize or unsupported uploads are rejected before creating an image URL',async()=>{
  await assert.rejects(decodePhoto({size:21*1024*1024}),/size/)
  await assert.rejects(decodePhoto(new Blob(['<svg>'],{type:'image/png'})),/type/)
  const f=centerCrop({width:800,height:1000})
  assert.ok(f.width>0 && f.x===400 && f.y===440)
})

test('the shelf references its local art and optional detector models',()=>{
  const html=text('index.html')
  assert.match(html,/connect-src 'self'/)
  assert.match(html,/worker-src 'self'/)
  assert.match(html,/storyleaf\/art\/share.jpg/)
  assert.match(text('../index.html'),/href="storyleaf\/" data-game-language/)
  for(const name of ['mark.svg','art/share.jpg','art/endpaper.webp','vendor/Lora.ttf','vendor/Lora-Italic.ttf','vendor/pdf.js','vendor/face/face-api.js']){
    assert.ok(statSync(asset(name)).size>0)
  }
  for(const name of ['tiny_face_detector_model','face_landmark_68_model']){
    const manifest=JSON.parse(text('vendor/face/'+name+'-weights_manifest.json'))
    for(const entry of manifest) {
      const weights=entry.weights.reduce((total,w)=>total+w.shape.reduce((a,b)=>a*b,1)*(w.quantization?1:4),0)
      const bytes=entry.paths.reduce((sum,path)=>sum+statSync(asset('vendor/face/'+path)).size,0)
      assert.equal(bytes,weights)
    }
  }
})
