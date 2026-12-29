function canvas(width, height) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}

// Validate content as well as file size. Never send a photo to a remote service.
export async function decodePhoto(file) {
  if (!file || file.size > 20 * 1024 * 1024) throw new Error('size')
  const bytes = new Uint8Array(await file.slice(0,12).arrayBuffer())
  const sig = String.fromCharCode(...bytes)
  if (!(bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 ||
        sig.startsWith('\x89PNG\r\n\x1a\n') || sig.startsWith('RIFF') && sig.endsWith('WEBP'))) {
    throw new Error('type')
  }
  const url = URL.createObjectURL(file)
  const image = new Image()
  try {
    image.src = url
    await image.decode()
    const { naturalWidth: w, naturalHeight: h } = image
    if (w * h > 50000000 || Math.min(w,h) < 80) throw new Error('dimensions')
    const ratio = Math.min(1, 1500 / Math.max(w,h))
    const result = canvas(Math.round(w * ratio), Math.round(h * ratio))
    const ctx = result.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, result.width, result.height)
    return result
  } finally {
    image.removeAttribute('src')
    URL.revokeObjectURL(url)
  }
}

export function findFaces(image, signal) {
  if (signal.aborted) return Promise.resolve(null)
  return new Promise(resolve => {
    let worker
    const finish = result => {
      clearTimeout(timer)
      worker?.terminate()
      signal.removeEventListener('abort', cancel)
      resolve(result)
    }
    const cancel = () => finish(null)
    signal.addEventListener('abort', cancel, { once: true })
    const timer = setTimeout(cancel, 18000)
    try {
      worker = new Worker(new URL('./detector.js', import.meta.url), { type: 'module' })
      worker.onerror = cancel
      worker.onmessage = ({ data }) => finish(data)
      const ctx = image.getContext('2d')
      const pixels = ctx.getImageData(0, 0, image.width, image.height)
      worker.postMessage(pixels, [pixels.data.buffer])
    } catch {
      cancel()
    }
  })
}

export function centerCrop(image) {
  const width = 0.57 * Math.min(image.width, image.height)
  return { x:image.width/2, y:image.height*0.44, width, chin:width*0.7, angle:0 }
}

// A feathered oval narrows below the cheekbones. Keep the painted hairline,
// lighting and hood/helmet around the photographed features.
function faceMask() {
  const mask = canvas(320,400)
  const ctx = mask.getContext('2d')
  const pixels = ctx.createImageData(320,400)
  for (let y=0; y<400; y++) {
    const v = (y-176) / (y < 176 ? 159 : 224)
    for (let x=0; x<320; x++) {
      const u = (x-160) / (160 - Math.max(0, v-0.18)*15)
      const edge = (1 - Math.hypot(u,v)) / (v < 0 ? 0.34 - 0.19*v : 0.31)
      const alpha = Math.min(1, Math.max(0, edge))
      pixels.data[4*(y*320+x)+3] = 255 * alpha*alpha*(3-2*alpha)
    }
  }
  ctx.putImageData(pixels,0,0)
  return mask
}

let mask
// Match the portrait to the books' warm inks. A little local contrast around
// features keeps eyes readable even in the smallest (63-pixel) illustration.
function printColors(ctx) {
  const image = ctx.getImageData(0,0,320,400)
  const pixels = image.data
  const luma = new Uint8ClampedArray(320*400)
  for (let i=0; i<luma.length; i++) {
    luma[i] = pixels[4*i]*0.26 + pixels[4*i+1]*0.61 + pixels[4*i+2]*0.13
  }
  // Seed the paper grain so the face doesn't flicker between adjustments.
  let seed = 173
  for (let i=1280; i<luma.length-1280; i++) {
    const n = i*4
    if (!pixels[n+3]) continue
    const light = luma[i]
    const blur = (luma[i-4]+luma[i+4]+luma[i-1280]+luma[i+1280])*0.25
    seed = Math.imul(seed,16807) >>> 0
    const grain = (seed/4294967296 - 0.5)*15
    const detail = (light-blur)*0.63 + grain + (light-120)*0.13
    const pigment = 1-Math.abs(light-128)/150
    pixels[n] = pixels[n]*0.92 + light*0.08 + detail + 37*pigment + 5
    pixels[n+1] = pixels[n+1]*0.8 + light*0.2 + detail - 11*pigment
    pixels[n+2] = pixels[n+2]*0.86 + light*0.14 + detail - 23*pigment
  }
  ctx.putImageData(image,0,0)
}

export function cropPhoto(source, face, { x, y, zoom, angle }) {
  const patch = canvas(320,400)
  const ctx = patch.getContext('2d')
  ctx.save()
  ctx.translate(160+x, 164+y)
  const size = zoom * 320 / face.width
  const aspect = Math.max(0.9, Math.min(1.09, face.width*0.7/face.chin))
  ctx.scale(size, size*aspect)
  ctx.rotate(-face.angle + angle*Math.PI/180)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source,-face.x,-face.y)
  ctx.restore()
  printColors(ctx)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(mask ??= faceMask(),0,0)
  return patch
}

export function positionPortrait(ctx, patch, [,x,y,width,chin,angle]) {
  if (!patch) return
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle*Math.PI/180)
  ctx.scale(width/320,(chin-y)/224)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(patch,-160,-164)
  ctx.restore()
}
