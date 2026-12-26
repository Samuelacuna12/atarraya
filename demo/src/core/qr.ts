// Código QR en modo byte, corrección media, versiones 1 a 10.
const ecc = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26]
const blocks = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5]
const align = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
]
function raw(v: number) {
  let n = (16 * v + 128) * v + 64
  if (v >= 2) {
    const a = Math.floor(v / 7) + 2
    n -= (25 * a - 10) * a - 55
    if (v >= 7) n -= 36
  }
  return n
}
function multiply(x: number, y: number) {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z
}
function divisor(degree: number) {
  const r = Array<number>(degree).fill(0)
  r[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      r[j] = multiply(r[j], root)
      if (j + 1 < degree) r[j] ^= r[j + 1]
    }
    root = multiply(root, 2)
  }
  return r
}
function remainder(data: number[], div: number[]) {
  const r = div.map(() => 0)
  for (const b of data) {
    const factor = b ^ r.shift()!
    r.push(0)
    div.forEach((c, i) => (r[i] ^= multiply(c, factor)))
  }
  return r
}
export function qr(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)]
  let v = 1
  const capacity = (n: number) => Math.floor(raw(n) / 8) - ecc[n] * blocks[n]
  while (v <= 10 && bytes.length * 8 + 4 + (v < 10 ? 8 : 16) > capacity(v) * 8) v++
  if (v > 10) throw Error('El enlace es demasiado largo para un código QR.')
  const bits: number[] = []
  const push = (n: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((n >>> i) & 1)
  }
  push(4, 4)
  push(bytes.length, v < 10 ? 8 : 16)
  bytes.forEach((b) => push(b, 8))
  const cap = capacity(v) * 8
  push(0, Math.min(4, cap - bits.length))
  push(0, (8 - (bits.length % 8)) % 8)
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) push(pad, 8)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  const total = Math.floor(raw(v) / 8),
    short = blocks[v] - (total % blocks[v]),
    len = Math.floor(total / blocks[v]),
    div = divisor(ecc[v])
  const parts: number[][] = []
  for (let i = 0, k = 0; i < blocks[v]; i++) {
    const d = data.slice(k, k + len - ecc[v] + (i < short ? 0 : 1))
    k += d.length
    const e = remainder(d, div)
    if (i < short) d.push(-1)
    parts.push([...d, ...e])
  }
  const code: number[] = []
  for (let i = 0; i < parts[0].length; i++) for (const p of parts) if (p[i] >= 0) code.push(p[i])

  const size = v * 4 + 17
  const m = Array.from({ length: size }, () => Array<boolean>(size).fill(false)),
    fixed = Array.from({ length: size }, () => Array<boolean>(size).fill(false))
  const set = (x: number, y: number, on: boolean) => {
    m[y][x] = on
    fixed[y][x] = true
  }
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y))
        if (cx + x >= 0 && cx + x < size && cy + y >= 0 && cy + y < size)
          set(cx + x, cy + y, d !== 2 && d !== 4)
      }
  const spots = align[v],
    last = spots.length - 1
  spots.forEach((cx, i) =>
    spots.forEach((cy, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return
      for (let y = -2; y <= 2; y++)
        for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1)
    }),
  )
  function format(mask: number) {
    let rem = mask
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const f = ((mask << 10) | rem) ^ 0x5412,
      bit = (i: number) => ((f >>> i) & 1) !== 0
    for (let i = 0; i <= 5; i++) set(8, i, bit(i))
    set(8, 7, bit(6))
    set(8, 8, bit(7))
    set(7, 8, bit(8))
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i))
    set(8, size - 8, true)
  }
  format(0)
  if (v >= 7) {
    let rem = v
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    const f = (v << 12) | rem
    for (let i = 0; i < 18; i++) {
      const on = ((f >>> i) & 1) !== 0,
        a = size - 11 + (i % 3),
        b = Math.floor(i / 3)
      set(a, b, on)
      set(b, a, on)
    }
  }
  let i = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let n = 0; n < size; n++)
      for (let j = 0; j < 2; j++) {
        const x = right - j,
          y = ((right + 1) & 2) === 0 ? size - 1 - n : n
        if (!fixed[y][x] && i < code.length * 8) {
          m[y][x] = ((code[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0
          i++
        }
      }
  }
  // Máscara 0, válida para cualquier lector.
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (!fixed[y][x] && (x + y) % 2 === 0) m[y][x] = !m[y][x]
  return m
}
export const qrPath = (text: string) =>
  qr(text)
    .flatMap((row, y) => row.map((on, x) => (on ? 'M' + x + ' ' + y + 'h1v1h-1z' : '')))
    .join('')
