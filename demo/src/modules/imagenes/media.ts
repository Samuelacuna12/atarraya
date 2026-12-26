import { drawFrame, drawPiece, exportPNG, formatOf, formats, preparePiece, videoSeconds } from '../../core'
import type { pieceOf } from '../../core'

type Source = ReturnType<typeof pieceOf>
/** Reduce la foto para que se guarde rápido y no llene el teléfono. */
export async function readPhoto(file: File) {
  if (!file.type.startsWith('image/')) throw Error('Elige una foto.')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => no(Error('No pudimos leer esa foto. Prueba con JPG o PNG.'))
      i.src = url
    })
    const k = Math.min(1, 900 / Math.max(img.width, img.height)),
      c = document.createElement('canvas')
    c.width = Math.round(img.width * k)
    c.height = Math.round(img.height * k)
    const x = c.getContext('2d')!
    x.fillStyle = '#fff'
    x.fillRect(0, 0, c.width, c.height)
    x.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.8)
  } finally {
    URL.revokeObjectURL(url)
  }
}
const clean = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export async function downloadImage(name: string, source: Source, format: string) {
  const piece = await preparePiece(source),
    [w, h] = formats[formatOf(format)],
    slides = format === 'Carrusel' ? 4 : 1
  for (let i = 0; i < slides; i++) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    drawPiece(c.getContext('2d')!, w, h, piece, i)
    await exportPNG(clean(name) + (slides > 1 ? '-' + (i + 1) : ''), c)
    if (i < slides - 1) await new Promise((r) => setTimeout(r, 350))
  }
  return slides
}
export const canRecord = () =>
  typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function'
export async function downloadVideo(
  name: string,
  source: Source,
  progress: (n: number) => void,
  stop: AbortSignal,
) {
  const type = [
    'video/mp4;codecs=avc1.42E01E',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ].find((t) => MediaRecorder.isTypeSupported(t))
  if (!type) throw Error('Este navegador no puede guardar el video. Prueba en Chrome.')
  const piece = await preparePiece(source),
    c = document.createElement('canvas')
  c.width = 720
  c.height = 1280
  const x = c.getContext('2d')!,
    parts: Blob[] = [],
    recorder = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 6_000_000 })
  drawFrame(x, c.width, c.height, piece, 0)
  recorder.ondataavailable = (e) => e.data.size && parts.push(e.data)
  const ended = new Promise<void>((ok) => (recorder.onstop = () => ok()))
  recorder.start(500)
  const start = performance.now()
  await new Promise<void>((ok) => {
    const timer = setInterval(() => {
      const t = (performance.now() - start) / 1000
      if (t >= videoSeconds || stop.aborted) {
        clearInterval(timer)
        return ok()
      }
      drawFrame(x, c.width, c.height, piece, t)
      progress(t / videoSeconds)
    }, 1000 / 30)
  })
  recorder.stop()
  await ended
  if (stop.aborted) return false
  const url = URL.createObjectURL(new Blob(parts, { type })),
    a = document.createElement('a')
  a.href = url
  a.download = clean(name) + (type.includes('mp4') ? '.mp4' : '.webm')
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
  return true
}
