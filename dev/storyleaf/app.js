import { books, chapter } from './books.js'
import { coverAssets, sceneAssets, drawCover, drawScene } from './artwork.js'
import { centerCrop, cropPhoto, decodePhoto, findFaces } from './portrait.js'

const el = id => document.getElementById(id)
const all = selector => [...document.querySelectorAll(selector)]
const params = new URLSearchParams(location.search)
let lang = params.get('lang') === 'bg' ? 'bg' : 'en'
const t = (en,bg) => lang === 'bg' ? bg : en
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const size = id => books[id][lang].pages.length
const identity = () => ({ x:0, y:0, angle:0, zoom:1 })
const empty = () => ({ name:'', patch:null, source:null, faces:[], face:0, adjust:identity() })
const drafts = { howl:empty(), monday:empty() }
let view, id, page, version = 0, portraitJob, exportJob, downloadURL
let covers = {}, sheets
let drag
// Restrict text to the embedded typeface's Latin and Cyrillic repertoire.
const validName = /^[a-zA-ZÀ-ÖØ-öø-ķĹ-ſƏƒƠơƯưǍǎǓǔǤ-ǩǮǯǾǿȘ-țȞȟȷəẀ-ẅẞẠ-ỹЀ-џѢѣѪ-ѭѲ-ѵҊ-ӿ .’'\-]*$/u
const normalized = name => name.normalize('NFC').trim().replace(/ +/g,' ')
const valid = name => !name || validName.test(name) && /\p{L}/u.test(name)
const hero = () => {
  const name = normalized(drafts[id].name)
  return name && valid(name) ? name : books[id][lang].name
}
const scene = () => ({ id, lang, name:hero(), page, patch:drafts[id].patch })

// Only book and page identifiers go into browser history. No reader data in links.
function route() {
  const [, book, target] = /^#(howl|monday)\/(edit|\d+)$/.exec(location.hash) || []
  if (!book) return { view:'shelf', id:null }
  return target === 'edit' ? { view:'edit', id:book }
    : { view:'read', id:book, page:Math.max(1,Math.min(size(book),Number(target))) }
}

function go(book, target, replace = false) {
  const url = new URL(location.href)
  url.hash = book ? book+'/'+target : ''
  history[replace ? 'replaceState':'pushState'](null,'',url)
  display(true)
}

function language() {
  document.documentElement.lang = lang
  for (const node of all('[data-bg]')) {
    node.dataset.en ??= node.textContent
    node.textContent = node.dataset[lang]
  }
  const button = el('language')
  button.lang = t('bg','en')
  button.setAttribute('aria-label', t('БГ · Български','EN · English'))
  button.querySelector('span').textContent = t('БГ','EN')
  el('projects').href = '../index.html?lang='+lang
  el('home').href = './?lang='+lang
  el('detail').setAttribute('aria-label', t('Adjust face position','Намести лицето'))
  el('download').querySelector('progress').setAttribute('aria-label',t('Preparing PDF','Подготовка на PDF'))
}

function announce(text, error = false) {
  el('status').textContent = text
  el('status').classList.toggle('bad',error)
}

function showClear() {
  el('forget').hidden = !Object.values(drafts).some(d => d.name || d.source)
}

async function display(focus = false) {
  const current = ++version
  const next = route()
  if (next.view !== view || next.id !== id) {
    portraitJob?.abort()
    portraitJob = null
    drag = null
    // Drop old pixels before a different edition is displayed or a photo is removed.
    for (const canvas of all('main canvas')) canvas.width = canvas.width
    el('hero').value = ''
    el('prose').replaceChildren()
    el('scene').removeAttribute('aria-label')
  }
  ;({ view, id, page } = next)
  document.body.dataset.view = view
  document.body.dataset.book = id || ''
  el('library').hidden = view === 'shelf'
  for (const key of ['shelf','edit','read']) el(key).hidden = view !== key
  el('warning').hidden = true
  const book = books[id]?.[lang]
  document.title = (book?.title || t('Personalized illustrated books','Персонализирани книги'))+' · Storyleaf'
  showClear()
  if (focus) {
    window.scrollTo(0,0)
    el({shelf:'headline',edit:'book-title',read:'reading'}[view]).focus({preventScroll:true})
  }
  try {
    if (view === 'shelf') {
      await Promise.all(Object.keys(books).map(async key => {
        const card = document.querySelector('.edition[data-book='+key+']')
        const title = books[key][lang].title
        for (const button of card.querySelectorAll('button')) {
          button.setAttribute('aria-label',[button.textContent.trim(),title].filter(Boolean).join(' · '))
        }
        const image = await coverAssets(key,lang)
        if (version !== current) return
        covers[key] = image
        const draft = drafts[key]
        drawCover(card.querySelector('canvas'),image,{
          id:key, lang, patch:draft.patch, name:valid(normalized(draft.name)) ? normalized(draft.name) : ''
        })
      }))
    } else if (view === 'edit') {
      el('book-title').textContent = book.title
      el('genre').textContent = [book.genre,book.tag,t('12 pages','12 страници')].join(' · ')
      el('summary').textContent = book.summary
      el('hero').value = drafts[id].name
      el('hero').placeholder = t('e.g. ','Напр. ')+book.name
      el('cover').setAttribute('aria-label',book.title)
      el('cover').setAttribute('role','img')
      el('select').disabled = !!portraitJob
      syncPhoto()
      if (portraitJob) announce(t('Finding the face on this device…','Търсим лицето на устройството ти…'))
      const image = await coverAssets(id,lang)
      if (current !== version) return
      covers[id] = image
      paintCover()
    } else {
      el('reading').textContent = book.title
      el('pages').replaceChildren(...book.pages.map((item,index) => {
        const n = index+1
        return new Option(n+' / '+size(id),n,false,n===page)
      }))
      el('customize').querySelector('span').textContent = drafts[id].source || hero()!==book.name
        ? t('Edit book','Редактирай') : t('Personalize','Персонализирай')
      sheets = null
      el('scene').width = 500
      renderPage()
      const images = await sceneAssets(id)
      if (current !== version) return
      sheets = images
      drawScene(el('scene'),sheets,scene())
    }
  } catch {
    if (current !== version) return
    el('warning').hidden = false
    el('warning').textContent = t('An illustration could not load. Check your connection and reopen the book.','Илюстрация не се зареди. Провери връзката си и отвори книгата отново.')
  }
}

function renderPage() {
  const { title, paragraphs, alt } = chapter(id,lang,page,hero())
  el('chapter').textContent = title
  el('prose').replaceChildren(...paragraphs.map(text => {
    const p = document.createElement('p')
    p.textContent = text
    return p
  }))
  el('folio').textContent = t('Page ','Страница ')+page+t(' of ',' от ')+size(id)
  el('pages').value = String(page)
  el('next').querySelector('span').textContent = page === size(id) ? t('Bookshelf','Книги') : t('Next','Напред')
  el('prev').disabled = page === 1
  el('scene').setAttribute('aria-label',alt)
  if (sheets) drawScene(el('scene'),sheets,scene())
}

function turnTo(number) {
  if (number<1 || number===page || number>size(id)) return
  const direction = number>page ? 1 : -1
  page = number
  history.replaceState(null,'','#'+id+'/'+page)
  renderPage()
  if (el('spread').getBoundingClientRect().top < -10) {
    el('spread').scrollIntoView({block:'start',behavior:'instant'})
  }
  if (!reduced.matches && el('scene').animate) {
    for (const node of [el('scene'),document.querySelector('.chapter')]) {
      node.getAnimations().forEach(a => a.cancel())
      node.animate([{opacity:.32,transform:'translateX('+direction*10+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:270,easing:'ease-out'})
    }
  }
}

function paintCover() {
  if (view !== 'edit') return
  const invalid = !valid(normalized(drafts[id].name))
  el('hero').setAttribute('aria-invalid',String(invalid))
  el('name-error').hidden = !invalid
  el('open').disabled = document.querySelector('#edit .save').disabled = invalid || !!portraitJob
  if (!covers[id]) return
  drawCover(el('cover'),covers[id],scene())
  if (drafts[id].source) {
    const [,x,y,w] = books[id].art[0]
    const c = el('detail').getContext('2d')
    const side = w*1.72
    c.drawImage(el('cover'),x-side/2,y-side*.414,side,side,0,0,300,300)
  }
}

function paintCrop() {
  const d = drafts[id]
  if (!d.source) return
  d.patch = cropPhoto(d.source, d.faces[d.face] || centerCrop(d.source), d.adjust)
  paintCover()
}

function syncPhoto() {
  const d = drafts[id]
  const count = d.faces.length
  el('tools').hidden = !d.source
  el('drop').hidden = !!d.source
  el('next-face').hidden = count < 2
  el('next-face').textContent = t('Face ','Лице ')+(d.face+1)+'/'+count+' ↻'
  el('next-face').setAttribute('aria-label',el('next-face').textContent+t(' · Next face',' · Следващо лице'))
  el('zoom').value = d.adjust.zoom
  el('turn').value = d.adjust.angle
  if (d.source) {
    if (count > 1) announce(t('Several faces found. Choose one below.','Открихме няколко лица. Избери едно.'))
    else if (count) announce(t('Face fitted to the cover and all 12 pages.','Лицето е на корицата и на всички 12 страници.'))
    else announce(t('No automatic fit. Center your face by hand or try another photo.','Няма автоматично напасване. Намести лицето ръчно или опитай с друга снимка.'))
  } else announce('')
  showClear()
  paintCover()
}

async function useFile(file) {
  if (!file || view!=='edit') return
  portraitJob?.abort()
  const controller = new AbortController()
  portraitJob = controller
  el('select').disabled = true
  paintCover()
  announce(t('Finding the face on this device…','Търсим лицето на устройството ти…'))
  try {
    const source = await decodePhoto(file)
    if (controller.signal.aborted) return
    const faces = await findFaces(source,controller.signal)
    if (controller.signal.aborted) return
    const d = drafts[id]
    Object.assign(d,{ source, faces:faces || [], face:0, adjust:identity() })
    paintCrop()
    syncPhoto()
  } catch (error) {
    if (controller.signal.aborted) return
    const message = {
      type:t('Choose a JPG, PNG or WebP photo.','Избери снимка във формат JPG, PNG или WebP.'),
      size:t('Choose a photo under 20 MB.','Избери снимка до 20 МБ.'),
      dimensions:t('Please use a photo at least 80 px on each side and up to 50 megapixels.','Използвай снимка с размер поне 80 пиксела от всяка страна и до 50 мегапиксела.')
    }
    announce(message[error.message] || t('This photo could not be opened. Try another image.','Не успяхме да отворим снимката. Опитай с друга.'),true)
  } finally {
    if (portraitJob === controller) {
      portraitJob = null
      el('select').disabled = false
      paintCover()
    }
  }
}

function clearPhoto() {
  portraitJob?.abort()
  portraitJob = null
  const name = drafts[id].name
  drafts[id] = { ...empty(), name }
  el('detail').width = 300
  el('select').disabled = false
  syncPhoto()
  el('select').focus()
}

function moveFace(dx,dy) {
  const a = drafts[id].adjust
  const clamp = value => Math.max(-1800,Math.min(1800,value))
  a.x = clamp(a.x+dx)
  a.y = clamp(a.y+dy)
  paintCrop()
}

function releasePDF() {
  exportJob = null
  if (downloadURL) URL.revokeObjectURL(downloadURL)
  downloadURL = null
  el('pdf').removeAttribute('href')
}

async function download() {
  if (portraitJob || exportJob) return
  const state = scene()
  const job = {}
  exportJob = job
  const progress = document.querySelector('progress')
  progress.value = 0
  progress.hidden = false
  el('pdf').hidden = true
  el('work').textContent = t('Preparing your illustrated book…','Подготвяме илюстрираната ти книга…')
  el('download').showModal()
  try {
    const { makeBook } = await import('./export.js')
    const blob = await makeBook(state,n => {
      if (job !== exportJob) throw new Error('Cancelled')
      progress.value = n
    })
    if (job !== exportJob) return
    downloadURL = URL.createObjectURL(blob)
    el('pdf').href = downloadURL
    el('pdf').download = 'Storyleaf-'+state.id+'-'+state.lang+'.pdf'
    el('pdf').hidden = false
    el('work').textContent = books[state.id][state.lang].title+' · 12 '+t('pages + cover','страници + корица')+' · '+(blob.size/1048576).toFixed(1)+' MB'
    el('pdf').focus()
  } catch {
    if (exportJob === job) el('work').textContent = t('Could not create the PDF. Check your connection and try again.','Не успяхме да създадем PDF. Провери връзката и опитай отново.')
  } finally {
    if (exportJob === job) progress.hidden = true
  }
}

el('how').onclick = () => el('help').showModal()
el('dismiss').onclick = () => el('help').close()
el('close-save').onclick = () => el('download').close()
el('download').onclose = releasePDF
el('home').onclick = event => {
  if (event.metaKey || event.ctrlKey) return
  event.preventDefault()
  if (view !== 'shelf') go()
}
el('library').onclick = () => go()
el('language').onclick = () => {
  lang = t('bg','en')
  const url = new URL(location.href)
  url.searchParams.set('lang',lang)
  history.replaceState(null,'',url)
  language()
  display()
}
el('forget').onclick = () => {
  portraitJob?.abort()
  portraitJob = null
  releasePDF()
  for (const key of Object.keys(books)) drafts[key] = empty()
  el('hero').value = ''
  for (const c of all('canvas')) c.width = c.width
  display(true)
}
window.onpopstate = () => {
  lang = new URLSearchParams(location.search).get('lang') === 'bg' ? 'bg' : 'en'
  language()
  display(true)
}
for (const button of all('[data-edit]')) button.onclick = () => go(button.dataset.edit,'edit')
for (const button of all('[data-read]')) button.onclick = () => go(button.dataset.read,1)
for (const button of all('.save')) button.onclick = download
el('hero').oninput = () => {
  drafts[id].name = el('hero').value
  showClear()
  paintCover()
}
el('hero').onkeydown = event => { if (event.key === 'Enter' && !event.isComposing) el('open').click() }
el('select').onclick = el('replace').onclick = () => el('photo').click()
el('photo').onchange = e => {
  const file = e.target.files[0]
  e.target.value = ''
  useFile(file)
}
el('edit').ondragover = event => { event.preventDefault(); el('drop').classList.add('drag') }
el('edit').ondragleave = () => el('drop').classList.remove('drag')
el('edit').ondrop = event => {
  event.preventDefault()
  el('drop').classList.remove('drag')
  useFile(event.dataTransfer.files[0])
}
el('remove').onclick = clearPhoto
el('next-face').onclick = () => {
  const d = drafts[id]
  d.face = (d.face+1)%d.faces.length
  el('reset').click()
}
el('reset').onclick = () => {
  drafts[id].adjust = identity()
  paintCrop()
  syncPhoto()
}
for (const key of ['zoom','turn']) el(key).oninput = () => {
  drafts[id].adjust[key === 'turn' ? 'angle':'zoom'] = Number(el(key).value)
  paintCrop()
}
const detail = el('detail')
detail.onpointerdown = event => {
  if (!event.isPrimary) return
  detail.setPointerCapture(event.pointerId)
  drag = { x:event.clientX, y:event.clientY }
}
detail.onpointermove = event => {
  if (!drag || !detail.hasPointerCapture(event.pointerId)) return
  const [, ,y,w,chin,angle] = books[id].art[0]
  const theta = angle*Math.PI/180
  const dx = (event.clientX-drag.x)*1.72/detail.clientWidth
  const dy = (event.clientY-drag.y)*1.72/detail.clientWidth
  moveFace(320*(dx*Math.cos(theta)+dy*Math.sin(theta)),224*w/(chin-y)*(dy*Math.cos(theta)-dx*Math.sin(theta)))
  drag = { x:event.clientX, y:event.clientY }
}
detail.onlostpointercapture = () => { drag = null }
detail.onkeydown = event => {
  const delta = {ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]}[event.key]
  if (delta) { event.preventDefault(); moveFace(...delta) }
}
el('open').onclick = () => go(id,1)
el('customize').onclick = () => go(id,'edit')
el('pages').onchange = event => turnTo(Number(event.target.value))
el('prev').onclick = () => turnTo(page-1)
el('next').onclick = () => page === size(id) ? go() : turnTo(page+1)
window.addEventListener('keydown',event => {
  if (view!=='read' || event.target.closest('dialog,select,input') || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key==='ArrowRight') turnTo(page+1)
  if (event.key==='ArrowLeft') turnTo(page-1)
})
let swipe
el('spread').addEventListener('touchstart',event => {
  swipe = event.touches.length===1 ? event.touches[0] : null
},{passive:true})
el('spread').addEventListener('touchend',event => {
  if (!swipe) return
  const end = event.changedTouches[0]
  const dx = end.clientX-swipe.clientX
  if (Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(end.clientY-swipe.clientY)) turnTo(page-Math.sign(dx))
  swipe = null
},{passive:true})

language()
display()
