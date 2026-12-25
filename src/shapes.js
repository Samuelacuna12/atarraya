// Muestreo uniforme de las curvas. El número y el orden de puntos son
// constantes para poder interpolar las siluetas usando solo clip-path.
function outline(left, top, right, bottom, r, kind) {
  const points = []
  function point(x, y) {
    points.push(`${+x.toFixed(3)}% ${+y.toFixed(3)}%`)
  }
  function quarter(x, y, start, radius = r) {
    for (let i = 0; i <= 16; i++) {
      const angle = ((start + i / 16) * Math.PI) / 2
      point(x + radius * Math.cos(angle), y + radius * 1.25 * Math.sin(angle))
    }
  }
  const box = kind === 'parcel'
  const x = box ? 10 : 0
  quarter(left + r + x, top + r * 1.25, 2)
  quarter(right - r - x, top + r * 1.25, 3)
  point(right, box ? 26 : top + r * 1.25)
  quarter(right - r, bottom - r * 1.25, 0)
  for (let i = 1; i < 16; i++) {
    const px = right - r - ((right - left - 2 * r) * i) / 16
    if (kind === 'bubble' && i === 13) point(left + 10, bottom + 14)
    else if (kind === 'reply' && i === 3) point(right - 10, bottom + 14)
    else point(px, bottom - (kind === 'receipt' && i % 2 ? 4 : 0))
  }
  quarter(left + r, bottom - r * 1.25, 1)
  point(left, box ? 26 : top + r * 1.25)
  return 'polygon(' + points.join(',') + ')'
}

const shapes = {
  bubble: outline(3, 21, 98, 75, 8, 'bubble'),
  order: outline(6, 8, 94, 91, 7),
  card: outline(0, 15, 100, 85, 7),
  receipt: outline(13, 6, 87, 94, 2, 'receipt'),
  parcel: outline(13, 6, 87, 95, 1.5, 'parcel'),
  reply: outline(2, 13, 98, 80, 8, 'reply'),
}
export const masks = Object.entries(shapes)
  .map(([name, shape]) => '--' + name + ':' + shape)
  .join(';')
