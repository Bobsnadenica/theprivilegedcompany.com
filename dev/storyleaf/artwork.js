import { books } from './books.js'
import { positionPortrait } from './portrait.js'

const images = new Map()
function load(file) {
  if (!images.has(file)) {
    const img = new Image()
    img.src = './art/' + file + '.webp'
    images.set(file, img.decode().then(() => img).catch(error => {
      images.delete(file)
      throw error
    }))
  }
  return images.get(file)
}

export function coverAssets(id, lang) {
  const title = books[id][lang].title
  return Promise.all([load(id), ...[
    '700 96px Lora', 'italic 600 96px Lora', '800 96px Manrope', '900 96px Fraunces'
  ].map(spec => document.fonts.load(spec, title).catch(() => []))]).then(([image]) => image)
}

export function sceneAssets(id) {
  return Promise.all(['a','b'].map(page => load(id+'-'+page)))
}

function sparkle(ctx, x, y, size) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size,size)
  ctx.beginPath()
  ctx.moveTo(0,-1)
  for (let i=0; i<4; i++) {
    ctx.quadraticCurveTo(0,0,1,0)
    ctx.rotate(Math.PI/2)
  }
  ctx.fill()
  ctx.restore()
}

function caption(ctx, text, { y, size, face, color, width=840, tracking=0, shadow='' }) {
  ctx.font = face.replace('SIZE',size+'px')
  if ('letterSpacing' in ctx) ctx.letterSpacing = tracking+'px'
  ctx.textAlign = 'center'
  if (shadow) {
    ctx.fillStyle = shadow
    ctx.fillText(text,522,y+9,width)
  }
  ctx.fillStyle = color
  ctx.fillText(text,516,y,width)
}

export function drawCover(canvas, source, { id, lang, name, patch }) {
  canvas.width = 1024
  canvas.height = 1536
  const ctx = canvas.getContext('2d')
  ctx.drawImage(source,0,0)
  positionPortrait(ctx,patch,books[id].art[0])
  const bg = lang === 'bg'
  const child = id === 'howl'
  const ink = '#113639'
  const gold = '#ffdb8d'
  const cream = '#fff4d8'
  if (child) {
    ctx.fillStyle = gold
    for (const [x,y,r] of [[518,79,28],[445,88,11],[591,88,11],[218,331,21],[810,289,17],[731,105,14],[846,361,9]]) {
      sparkle(ctx,x,y,r)
    }
    const first = bg ? 'Изгубеният' : 'The Lost'
    const second = bg ? 'вой' : 'Howl'
    caption(ctx,first,{ y:224,size:bg?122:137,face:'700 SIZE Lora,serif',color:cream,width:760,shadow:'#052229' })
    caption(ctx,second,{ y:398,size:bg?218:215,face:'italic 600 SIZE Lora,serif',color:gold,width:665,shadow:'#052229' })
  } else {
    ctx.save()
    ctx.translate(0,24)
    ctx.rotate(-0.043)
    ctx.fillStyle = ink
    for (const x of [165,829]) {
      sparkle(ctx,x,96,23)
      ctx.fillRect(x-53,94,105,4)
    }
    caption(ctx,bg?'БЯГСТВО ОТ':'ESCAPE FROM',{ y:119,size:62,face:'800 SIZE Manrope,sans-serif',tracking:7,color:ink,width:521 })
    const face = bg?'900 SIZE Lora,serif':'900 SIZE Fraunces,serif'
    caption(ctx,bg?'ПЛАНЕТА':'PLANET',{ y:270,size:171,face,color:cream,width:794,tracking:-5,shadow:'#913f23' })
    caption(ctx,bg?'ПОНЕДЕЛНИК':'MONDAY',{ y:424,size:bg?158:182,face,color:ink,width:889,tracking:-5,shadow:'#ffe4a3' })
    ctx.restore()
  }
  if (name) {
    caption(ctx, (bg?'С участието на ':'Starring ')+name,{
      y:child?498:512, size:57, face:'italic 600 SIZE Lora,serif',
      color:child?cream:ink, width:child?715:786, shadow:child?'#052229':''
    })
  } else if (child) {
    ctx.fillStyle = gold
    sparkle(ctx,516,474,23)
    for (const x of [394,551]) ctx.fillRect(x,472,87,3)
  }
}

export function drawScene(canvas, sheets, { id, page, patch }) {
  const guide = books[id].art[page]
  const [sheet,index] = guide[0]
  // Trim the painted seams between adjacent scenes, without shifting the face guides.
  const inset = 6
  canvas.width = canvas.height = 512-2*inset
  const ctx = canvas.getContext('2d')
  ctx.translate(-inset,-inset)
  ctx.drawImage(sheets[sheet==='a'?0:1],-(index%3)*512,-Math.floor(index/3)*512)
  positionPortrait(ctx,patch,guide)
}
