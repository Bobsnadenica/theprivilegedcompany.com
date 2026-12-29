// One short-lived worker per photo. Only face boxes and landmark geometry are used.
import { env, tf, nets, detectAllFaces, TinyFaceDetectorOptions } from './vendor/face/face-api.js'

const average = points => points.reduce((p, q) => ({
  x: p.x + q.x / points.length, y: p.y + q.y / points.length
}), { x: 0, y: 0 })

function alignment({ landmarks }) {
  const left = average(landmarks.getLeftEye())
  const right = average(landmarks.getRightEye())
  const center = average([left, right])
  const jaw = landmarks.getJawOutline()
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const width = (distance(jaw[0], jaw[16]) + distance(left, right) * 2.25) / 2
  return { ...center, width, chin: distance(center, jaw[8]), angle: Math.atan2(right.y - left.y, right.x - left.x) }
}

self.onmessage = async ({ data }) => {
  try {
    // The tensor input path requires no DOM, image elements or GPU context.
    env.setEnv({ fetch: self.fetch.bind(self), Canvas: class {}, Image: class {}, Video: class {}, ImageData })
    await tf.setBackend('cpu')
    await tf.ready()
    const base = new URL('./vendor/face', self.location).href
    await Promise.all([nets.tinyFaceDetector.loadFromUri(base), nets.faceLandmark68Net.loadFromUri(base)])
    const input = tf.browser.fromPixels(data)
    const faces = await detectAllFaces(input, new TinyFaceDetectorOptions({
      inputSize: 352, scoreThreshold: 0.41
    })).withFaceLandmarks()
    input.dispose()
    self.postMessage(faces.map(alignment).filter(f => f.width > 18 && f.chin > 8).sort((a,b) => b.width - a.width))
  } catch {
    self.postMessage(null)
  }
}
