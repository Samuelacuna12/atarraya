import { useEffect, useRef } from 'react'
import type { Asset, Product, State } from './types'
import { shapes, shirt, variantColor } from './product'
import { byId, money } from './format'

export type Look = NonNullable<Asset['look']>
export const looks: Look[] = ['Editorial', 'Vitrina', 'Cartel']
export interface Brand {
  name: string
  color: string
  accent: string
  font: string
}
export interface Piece {
  p: Product
  variant?: string
  title: string
  detail?: string
  price: string
  look: Look
  brand: Brand
  photo?: CanvasImageSource & { width: number; height: number }
}
export const formats = {
  Imagen: [1080, 1350],
  Carrusel: [1080, 1350],
  Historia: [1080, 1920],
  Video: [1080, 1920],
} as const
export type Format = keyof typeof formats
export const formatOf = (f: string): Format => (f in formats ? (f as Format) : 'Imagen')
export const brandOf = (s: State) =>
  (s.extras['imagenes.marca'] as Brand | undefined) ?? {
    name: 'Casa Lino',
    color: '#273e5c',
    accent: '#e7d3b3',
    font: 'Urbanist',
  }

function mix(a: string, b: string, n: number) {
  const f = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16)
  return (
    '#' +
    [0, 1, 2]
      .map((i) =>
        Math.round(f(a, i) + (f(b, i) - f(a, i)) * n)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
const light = (h: string) => {
  const n = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  return n[0] * 0.3 + n[1] * 0.59 + n[2] * 0.11 > 150
}
const ease = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3)
type C = CanvasRenderingContext2D

// La prenda se dibuja igual en todas las piezas: el diseño cambia alrededor, el producto no.
function garment(c: C, piece: Piece, cx: number, cy: number, size: number, turn = 0) {
  const { p, variant, photo } = piece
  c.save()
  c.translate(cx, cy)
  c.rotate(turn)
  if (photo) {
    const k = Math.min(size / photo.width, (size * 1.12) / photo.height),
      w = photo.width * k,
      h = photo.height * k
    c.shadowColor = '#0a155238'
    c.shadowBlur = size * 0.07
    c.shadowOffsetY = size * 0.03
    c.beginPath()
    c.roundRect(-w / 2, -h / 2, w, h, size * 0.035)
    c.fillStyle = '#fff'
    c.fill()
    c.shadowColor = 'transparent'
    c.clip()
    c.drawImage(photo, -w / 2, -h / 2, w, h)
    c.restore()
    return
  }
  const color = variantColor(p, variant ?? p.variants[0]),
    shape = new Path2D(shapes[p.category] ?? shirt),
    dark = mix(color, '#101a3c', 0.42)
  c.scale(size / 100, size / 100)
  c.translate(-50, -50)
  c.save()
  c.shadowColor = '#0a155245'
  c.shadowBlur = size * 0.06
  c.shadowOffsetY = size * 0.035
  c.fillStyle = color
  c.fill(shape)
  c.restore()
  c.save()
  c.clip(shape)
  const top = c.createLinearGradient(0, 0, 100, 100)
  top.addColorStop(0, mix(color, '#ffffff', 0.24))
  top.addColorStop(0.5, color)
  top.addColorStop(1, mix(color, '#101a3c', 0.14))
  c.fillStyle = top
  c.fillRect(0, 0, 100, 100)
  // Pliegues suaves de la tela.
  for (const [x, w, a, lean] of [
    [30, 9, 0.17, 3],
    [40, 5, -0.2, -2],
    [48, 6, 0.09, 1],
    [58, 7, -0.16, 3],
    [68, 9, 0.19, -3],
    [21, 6, -0.12, -4],
    [79, 6, 0.12, 4],
  ]) {
    const g = c.createLinearGradient(x - w, 0, x + w, 0),
      tone = a > 0 ? '16,26,60' : '255,255,255'
    g.addColorStop(0, 'rgba(' + tone + ',0)')
    g.addColorStop(0.5, 'rgba(' + tone + ',' + Math.abs(a) + ')')
    g.addColorStop(1, 'rgba(' + tone + ',0)')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(x - w, 22)
    c.quadraticCurveTo(x + lean - w, 60, x - w + lean * 1.4, 96)
    c.lineTo(x + w + lean * 1.4, 96)
    c.quadraticCurveTo(x + lean + w, 60, x + w, 22)
    c.fill()
  }
  // Trama del tejido.
  c.lineWidth = 0.12
  c.strokeStyle = p.name.includes('rayas') ? '#ffffffb8' : '#ffffff24'
  c.beginPath()
  for (let x = 1; x < 100; x += p.name.includes('rayas') ? 4 : 0.9) {
    c.moveTo(x, 0)
    c.lineTo(x, 100)
  }
  if (p.name.includes('rayas')) c.lineWidth = 1
  c.stroke()
  c.lineWidth = 0.1
  c.strokeStyle = '#101a3c12'
  c.beginPath()
  for (let y = 1; y < 100; y += 0.9) {
    c.moveTo(0, y)
    c.lineTo(100, y)
  }
  c.stroke()
  c.restore()
  c.strokeStyle = dark
  c.lineJoin = 'round'
  c.lineWidth = 0.35
  c.globalAlpha = 0.5
  c.stroke(shape)
  c.globalAlpha = 1
  const line = (d: string, w = 0.4, alpha = 0.45, dash: number[] = []) => {
    c.save()
    c.globalAlpha = alpha
    c.setLineDash(dash)
    c.lineWidth = w
    c.strokeStyle = dark
    c.stroke(new Path2D(d))
    c.restore()
  }
  if (['Camisas', 'Chaquetas'].includes(p.category)) {
    c.fillStyle = mix(color, '#101a3c', 0.5)
    c.fill(new Path2D('M37 8Q50 3 63 8L50 25Z'))
    c.fillStyle = mix(color, '#ffffff', 0.13)
    for (const d of ['M36 8L50 23L39 29L32 11Z', 'M64 8L50 23L61 29L68 11Z']) {
      c.fill(new Path2D(d))
      line(d, 0.35, 0.5)
    }
    line('M47.6 24V89M52.4 24V89', 0.3)
    line('M48.4 24V89M51.6 24V89', 0.2, 0.4, [0.8, 0.6])
    line('M57 36H69V46L63 49L57 46Z', 0.35)
    line('M57.8 38H68.2', 0.2, 0.5, [0.8, 0.6])
    for (const y of [31, 43, 55, 67, 79]) {
      c.fillStyle = '#fffdf6'
      c.beginPath()
      c.arc(50, y, 1.25, 0, 7)
      c.fill()
      c.lineWidth = 0.18
      c.strokeStyle = dark
      c.stroke()
      c.fillStyle = dark
      for (const d of [-0.38, 0.38]) {
        c.beginPath()
        c.arc(50 + d, y, 0.17, 0, 7)
        c.fill()
      }
    }
    if (p.category === 'Camisas') line('M8 36L25 46M92 36L75 46M28 83Q50 88.6 72 83', 0.25, 0.55, [0.9, 0.6])
  } else if (p.category === 'Pantalones') {
    line('M28 15Q50 18 72 15M50 17V38M50 20Q55 28 50 36')
    line('M34 22L29 88M66 22L71 88', 0.3, 0.35)
    line('M31 17Q33 25 27 28M69 17Q67 25 73 28', 0.35)
    line('M18.4 88L54 91M46 91L82 88', 0.22, 0.5, [0.9, 0.6])
    c.fillStyle = '#fffdf6'
    c.beginPath()
    c.arc(50, 13.6, 1.2, 0, 7)
    c.fill()
  } else if (p.category === 'Vestidos') {
    line('M38 38Q50 41 62 38M37 41Q50 44 63 41')
    line('M43 43L33 87M50 44V91M57 43L67 87', 0.4, 0.3)
    line('M20 83Q50 96 80 83', 0.22, 0.5, [0.9, 0.6])
  } else if (p.category === 'Faldas') {
    line('M31 20Q50 23 69 20')
    line('M41 22L31 86M50 23V89M59 22L69 86', 0.4, 0.32)
    line('M15 82Q50 91 85 82', 0.22, 0.5, [0.9, 0.6])
  } else if (p.category === 'Conjuntos') {
    line('M36 7Q50 22 64 7M37.4 6.6Q50 19 62.6 6.6', 0.35)
    line(
      'M14 26L27 33M86 26L73 33M30 49.4Q50 52.4 70 49.4M22 92L46.4 94M53.6 94L78 92',
      0.22,
      0.5,
      [0.9, 0.6],
    )
    line('M29.4 61Q50 64 70.6 61M50 60V76', 0.35)
  } else {
    line('M35 10Q50 32 65 10M36.5 9.6Q50 28 63.5 9.6', 0.35)
    line('M8 36L25 46M92 36L75 46M28 83Q50 88.6 72 83', 0.25, 0.55, [0.9, 0.6])
  }
  c.restore()
}
const face = (weight: number, px: number, font = 'Urbanist') =>
  weight + ' ' + Math.round(px) + 'px "' + font + ' Variable", "' + font + '", Arial, sans-serif'
function wrap(c: C, text: string, width: number) {
  const out: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? line + ' ' + word : word
    if (line && c.measureText(next).width > width) {
      out.push(line)
      line = word
    } else line = next
  }
  if (line) out.push(line)
  return out
}
function write(
  c: C,
  text: string,
  x: number,
  y: number,
  width: number,
  px: number,
  weight: number,
  { max = 3, lead = 0.98, font = 'Urbanist' } = {},
) {
  let lines: string[]
  do {
    c.font = face(weight, px, font)
    c.letterSpacing = weight > 700 ? -px * 0.035 + 'px' : '0px'
    lines = wrap(c, text, width)
    if (lines.length <= max && lines.every((l) => c.measureText(l).width <= width)) break
    px *= 0.94
  } while (px > 18)
  lines.slice(0, max).forEach((l, i) => c.fillText(l, x, y + px * lead * i))
  return y + px * lead * (Math.min(lines.length, max) - 1)
}
function tag(c: C, text: string, x: number, y: number, fill: string, ink: string, px = 58, centered = false) {
  c.font = face(780, px)
  c.letterSpacing = -px * 0.03 + 'px'
  const w = c.measureText(text).width + px * 1.2,
    left = centered ? x - w / 2 : x
  c.fillStyle = fill
  c.beginPath()
  c.roundRect(left, y, w, px * 1.75, px * 0.88)
  c.fill()
  c.fillStyle = ink
  c.textAlign = 'left'
  c.fillText(text, left + px * 0.6, y + px * 1.22)
  return w
}
/** Dibuja una pieza en proporción 1080 de ancho. `slide` elige la lámina del carrusel y `enter` anima la entrada. */
export function drawPiece(c: C, w: number, h: number, piece: Piece, slide = 0, enter = 1) {
  const { brand, look, p } = piece,
    k = w / 1080,
    H = h / k,
    tall = H > 1500,
    e = ease(enter),
    font = brand.font
  const paper = mix(brand.accent, '#ffffff', 0.62),
    ink = light(brand.color) ? '#16203f' : brand.color,
    on = light(brand.color) ? '#16203f' : '#ffffff',
    onAccent = light(brand.accent) ? ink : '#ffffff'
  c.save()
  c.scale(k, k)
  c.textBaseline = 'alphabetic'
  c.textAlign = 'left'
  const top = tall ? 230 : 96,
    bottom = H - (tall ? 260 : 84)
  const mark = (color: string, x = 80, align: CanvasTextAlign = 'left') => {
    c.fillStyle = color
    c.textAlign = align
    c.font = face(740, 40, font)
    c.letterSpacing = '-1px'
    c.fillText(brand.name, x, bottom)
    c.textAlign = 'left'
  }
  const facts = [
    ...(piece.detail ? [piece.detail] : []),
    'Tallas ' + [...new Set(p.variants.map((v) => v.split(' · ')[0]))].join(', '),
    'Color ' + [...new Set(p.variants.map((v) => v.split(' · ').at(-1)!.toLowerCase()))].join(' y '),
  ]
  if (slide === 1) {
    // Detalle de cerca.
    c.fillStyle = mix(brand.accent, '#ffffff', 0.3)
    c.fillRect(0, 0, 1080, H)
    c.save()
    c.beginPath()
    c.roundRect(60, 60, 960, bottom - 416, 56)
    c.clip()
    c.fillStyle = paper
    c.fillRect(0, 0, 1080, H)
    garment(c, piece, 540, piece.photo ? (H - 380) / 2 : H * 0.66, piece.photo ? 860 : 1500 + 60 * (1 - e))
    c.restore()
    c.fillStyle = ink
    write(c, piece.detail || p.name + ' de cerca', 80, bottom - 225, 920, 74, 760, { max: 2, font })
    mark(ink)
  } else if (slide === 2) {
    c.fillStyle = brand.color
    c.fillRect(0, 0, 1080, H)
    c.fillStyle = on
    let y = write(c, 'Elige la tuya', 80, top + 90, 900, 124, 780, { max: 2, font }) + 120
    for (const f of facts) {
      c.fillStyle = on + '3d'
      c.fillRect(80, y, 920, 2)
      c.fillStyle = on
      y = write(c, f, 80, y + 86, 900, 54, 620, { max: 2, lead: 1.15, font }) + 44
    }
    garment(c, piece, 760, bottom - 250, 520, 0.12)
    mark(on)
  } else if (slide === 3) {
    c.fillStyle = brand.accent
    c.fillRect(0, 0, 1080, H)
    garment(c, piece, 540, H * 0.36, 780)
    c.fillStyle = onAccent
    c.textAlign = 'center'
    const y = write(c, 'Escríbenos y te apartamos tu talla', 540, H * 0.36 + 520, 860, 82, 760, {
      max: 2,
      font,
    })
    tag(c, piece.price, 540, y + 56, ink, '#ffffff', 64, true)
    mark(onAccent, 540, 'center')
  } else if (look === 'Vitrina') {
    c.fillStyle = paper
    c.fillRect(0, 0, 1080, H)
    const a = tall ? 330 : 90,
      b = H * (tall ? 0.66 : 0.68)
    c.fillStyle = brand.accent
    c.beginPath()
    c.roundRect(190, a, 700, b - a, [350, 350, 0, 0])
    c.fill()
    c.fillStyle = mix(brand.accent, brand.color, 0.16)
    c.fillRect(120, b, 840, 10)
    c.globalAlpha = e
    garment(c, piece, 540, (a + b) / 2 + 50 + 70 * (1 - e), 690)
    c.globalAlpha = 1
    c.fillStyle = ink
    c.textAlign = 'center'
    write(c, piece.title, 540, b + 112, 920, 88, 770, { max: 2, font })
    tag(c, piece.price, 850, b - 50, ink, '#ffffff', 52, true)
    mark(ink, 540, 'center')
  } else if (look === 'Cartel') {
    c.fillStyle = brand.color
    c.fillRect(0, 0, 1080, H)
    const word = p.name.split(' ')[0].toUpperCase()
    c.fillStyle = brand.accent
    c.font = face(860, 100, font)
    c.letterSpacing = '-5px'
    const px = (100 * 1130) / c.measureText(word).width
    c.font = face(860, px, font)
    c.letterSpacing = -px * 0.05 + 'px'
    c.textAlign = 'center'
    const base = H * (tall ? 0.36 : 0.35)
    c.fillText(word, 540 - 60 * (1 - e), base)
    garment(c, piece, 540, base + (tall ? 260 : 205) + 80 * (1 - e), tall ? 860 : 740, -0.05)
    c.fillStyle = on
    c.textAlign = 'left'
    write(c, piece.title, 80, bottom - 145, 600, 66, 740, { max: 2, font })
    c.font = face(790, 64)
    const width = c.measureText(piece.price).width + 77
    tag(c, piece.price, 1000 - width, bottom - 205, brand.accent, onAccent, 64)
    mark(on)
  } else {
    c.fillStyle = paper
    c.fillRect(0, 0, 1080, H)
    c.fillStyle = brand.accent
    c.fillRect(430, 0, 650, H)
    garment(c, piece, 655 + 90 * (1 - e), H * (tall ? 0.56 : 0.58), tall ? 960 : 860, 0.045)
    c.fillStyle = ink
    c.globalAlpha = e
    write(c, piece.title, 80, top + 100, 830, tall ? 142 : 132, 780, { max: 3, lead: 0.94, font })
    c.globalAlpha = 1
    c.font = face(790, 60)
    const width = c.measureText(piece.price).width + 72
    tag(c, piece.price, 1000 - width, bottom - 74, ink, '#ffffff', 60)
    mark(ink)
  }
  c.restore()
}
export const videoSeconds = 8
/** Fotograma del video en el segundo indicado. */
export function drawFrame(c: C, w: number, h: number, piece: Piece, time: number) {
  const scenes: [number, number][] = [
    [0, 0],
    [2.4, 1],
    [4.4, 2],
    [6, 3],
  ]
  const index = scenes.filter(([start]) => time >= start).length - 1,
    [at, slide] = scenes[Math.max(0, index)],
    local = time - at
  drawPiece(c, w, h, piece, slide, local / 0.7)
  // Barrido de color entre escenas.
  if (index > 0 && local < 0.36) {
    c.fillStyle = index % 2 ? piece.brand.accent : piece.brand.color
    const n = ease(local / 0.36)
    c.fillRect(0, 0, w, h * (1 - n))
  }
}
const pictures = new Map<string, Promise<HTMLImageElement>>()
export function picture(src: string) {
  if (!pictures.has(src))
    pictures.set(
      src,
      new Promise((ok, no) => {
        const i = new Image()
        i.onload = () => ok(i)
        i.onerror = () => no(Error('No se pudo leer la foto.'))
        i.src = src
      }),
    )
  return pictures.get(src)!
}
export function pieceOf(s: State, a: Asset): Omit<Piece, 'photo'> & { src?: string } {
  const p = byId(s.products, a.product)
  return {
    p,
    variant: a.variant,
    title: a.copy,
    detail: a.detail,
    price: money(p.price),
    look: a.look ?? 'Editorial',
    brand: brandOf(s),
    src: a.photo,
  }
}
export async function preparePiece(x: ReturnType<typeof pieceOf>): Promise<Piece> {
  const { src, ...piece } = x
  await document.fonts.load('760 40px "Urbanist Variable"').catch(() => [])
  return src ? { ...piece, photo: await picture(src) } : piece
}
/** Vista de una pieza aprobada o en edición. Los videos se reproducen si `play` está activo. */
export function PieceView({
  piece,
  format,
  slide = 0,
  play = false,
  scale = 0.4,
  label,
}: {
  piece: ReturnType<typeof pieceOf>
  format: string
  slide?: number
  play?: boolean
  scale?: number
  label?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [w, h] = formats[formatOf(format)],
    key = JSON.stringify([
      piece.p.id,
      piece.variant,
      piece.title,
      piece.detail,
      piece.price,
      piece.look,
      piece.brand,
      piece.src?.length,
      piece.src?.slice(-60),
    ])
  useEffect(() => {
    const el = ref.current!,
      c = el.getContext('2d')!
    let frame = 0,
      stop = false
    preparePiece(piece)
      .then((x) => {
        if (stop) return
        if (!play) return drawPiece(c, el.width, el.height, x, slide)
        const start = performance.now()
        const loop = () => {
          drawFrame(c, el.width, el.height, x, ((performance.now() - start) / 1000) % videoSeconds)
          frame = requestAnimationFrame(loop)
        }
        loop()
      })
      .catch(() => {})
    return () => {
      stop = true
      cancelAnimationFrame(frame)
    }
  }, [key, format, slide, play, scale])
  return (
    <canvas
      ref={ref}
      className="piece"
      role="img"
      aria-label={label ?? piece.title + ' · ' + piece.p.name}
      width={Math.round(w * scale)}
      height={Math.round(h * scale)}
    />
  )
}
