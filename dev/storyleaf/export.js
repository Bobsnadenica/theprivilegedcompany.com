import { books, chapter } from './books.js'
import { drawScene, drawCover, coverAssets, sceneAssets } from './artwork.js'
import { PDFDocument, rgb, fontkit } from './vendor/pdf.js'

function wrap(text, font, size, width) {
  const lines = []
  let current = ''
  for (const word of text.split(' ')) {
    const next = current ? current+' '+word : word
    if (current && font.widthOfTextAtSize(next,size) > width) {
      lines.push(current)
      current = word
    } else current = next
  }
  return [...lines,current]
}

function typeset(text, font, size, width, maxHeight) {
  for (; size >= 10; size -= 0.25) {
    const blocks = text.map(p => wrap(p,font,size,width))
    const height = blocks.reduce((sum, block) => sum + block.length*size*1.35 + size*0.41,0)
    if (height <= maxHeight && blocks.every(lines => lines.every(line => font.widthOfTextAtSize(line,size) <= width))) {
      return { blocks, size }
    }
  }
  throw new Error('Text overflow')
}

async function jpeg(canvas) {
  const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',0.94))
  if (!blob) throw new Error('Encoding failed')
  return blob.arrayBuffer()
}

export async function makeBook(state, progress) {
  const { id, lang, name } = state
  const book = books[id][lang]
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle(book.title)
  pdf.setAuthor('Storyleaf')
  pdf.setLanguage(lang)
  const [source, sheets, serif] = await Promise.all([
    coverAssets(id,lang), sceneAssets(id),
    fetch('./vendor/Lora.ttf').then(r => r.arrayBuffer()).then(buf => pdf.embedFont(buf, {subset:true}))
  ])
  const canvas = document.createElement('canvas')
  const width = 480
  const height = 720
  drawCover(canvas,source,state)
  pdf.addPage([width,height]).drawImage(await pdf.embedJpg(await jpeg(canvas)), { x:0, y:0, width, height })
  const paper = rgb(0.998,0.985,0.947)
  const ink = rgb(0.085,0.19,0.19)
  const accent = id === 'howl' ? rgb(0.03,0.3,0.24) : rgb(0.61,0.19,0.1)
  for (let number=1; number<=book.pages.length; number++) {
    progress(number)
    const page = pdf.addPage([width,height])
    const center = (s,y,size,color) => {
      size = Math.min(size, size*416 / serif.widthOfTextAtSize(s,size))
      page.drawText(s,{x:(width-serif.widthOfTextAtSize(s,size))/2, y, size, font:serif, color})
    }
    page.drawRectangle({ width, height, color:paper })
    center(book.title,694,11,accent)
    drawScene(canvas,sheets,{ ...state, page:number })
    page.drawImage(await pdf.embedJpg(await jpeg(canvas)),{ x:61, y:320, width:358, height:358 })
    const { title, paragraphs } = chapter(id,lang,number,name)
    center(title,278,24,accent)
    const { blocks,size } = typeset(paragraphs,serif,16,394,214)
    let y = 245
    for (const lines of blocks) {
      for (const line of lines) {
        page.drawText(line,{x:43, y, size, font:serif, color:ink})
        y -= size*1.35
      }
      y -= size*0.41
    }
    center('—   '+number+'   —',19,11,accent)
  }
  return new Blob([await pdf.save()],{ type:'application/pdf' })
}
