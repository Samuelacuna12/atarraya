import type { Client, Promo, State } from '../../core/types'
import { byId, dateKey, day, money, normalize, sum } from '../../core/format'
import { audience, credit, customerValue, purchaseHistory, stock, stamps, total } from '../../core/selectors'

export const extraOf = <T>(s: State, key: string, fallback: T) =>
  (s.extras['marketing.' + key] as T | undefined) ?? fallback
export const first = (c: Client) => c.name.split(' ')[0]
const middle = (l: number[]) => {
  const x = [...l].sort((a, b) => a - b)
  return x.length ? x[Math.floor(x.length / 2)] : 0
}
const days = (a: number, b: number) => Math.round((a - b) / day)

const sold = (s: State, product: string, span: number) =>
  sum(
    s.orders.filter((o) => o.stage === 'Pagado' && o.paidAt! > s.now - span * day),
    (o) => sum(o.lines, (l) => (l.sku.startsWith(product + ':') ? l.qty : 0)),
  )
/** Cada cuánto vuelve de verdad la gente por un producto. Sin tres casos, no hay aprendizaje. */
export function learned(s: State, product: string) {
  const gaps: number[] = []
  for (const c of s.clients) {
    const at = purchaseHistory(s, c.id)
      .filter((o) => o.lines.some((l) => l.sku.startsWith(product + ':')))
      .map((o) => o.paidAt!)
    for (let i = 1; i < at.length; i++) {
      const n = days(at[i - 1], at[i])
      if (n > 6) gaps.push(n)
    }
  }
  return { cases: gaps.length, days: gaps.length >= 3 ? middle(gaps) : undefined }
}
export interface Turn {
  client: Client
  order: string
  products: string[]
  due: number
  last: number
  value: number
}
/** Un aviso por cliente. No molesta a quien compró hace poco ni a quien ya repitió ese producto. */
export function clock(s: State): { ready: Turn[]; soon: Turn[] } {
  const ready: Turn[] = [],
    soon: Turn[] = []
  for (const client of audience(s)) {
    const history = purchaseHistory(s, client.id)
    if (!history.length) continue
    const pending = s.reminders
      .filter(
        (r) =>
          r.client === client.id &&
          !history.some(
            (o) =>
              o.id !== r.order &&
              o.paidAt! > history.find((x) => x.id === r.order)!.paidAt! &&
              o.lines.some((l) => l.sku.startsWith(r.product + ':')),
          ),
      )
      .sort((a, b) => b.due - a.due)
    const r = pending.find((x) => x.due <= s.now) ?? pending.at(-1)
    // Si ya se avisó por su compra más reciente, los avisos viejos no vuelven a aparecer.
    if (!r || r.sent) continue
    const order = history.find((o) => o.id === r.order)!,
      products = s.reminders
        .filter((x) => x.order === r.order && !x.sent && x.due <= s.now === r.due <= s.now)
        .map((x) => x.product),
      turn = {
        client,
        order: r.order,
        products,
        due: r.due,
        last: history[0].paidAt!,
        value: sum(
          order.lines.filter((l) => products.includes(l.sku.split(':')[0])),
          (l) => byId(s.products, l.sku.split(':')[0]).price * l.qty,
        ),
      }
    if (r.due <= s.now && days(s.now, turn.last) >= 10) ready.push(turn)
    else if (r.due > s.now) soon.push(turn)
  }
  return {
    ready: ready.sort((a, b) => b.value - a.value || a.due - b.due),
    soon: soon.sort((a, b) => a.due - b.due),
  }
}
export const reminderText = (s: State, t: Turn) =>
  '¿Te gustaría repetir tu compra de ' + t.products.map((p) => byId(s.products, p).name).join(', ') + '?'
export const waiting = (s: State, kind: string, ref: string) =>
  s.approvals.find((a) => a.kind === kind && a.ref === ref && a.status === 'Pendiente')
export const canRepeat = (s: State, order: string) =>
  byId(s.orders, order).lines.every((l) => stock(s, l.sku) >= l.qty)

/** Ritmo propio de cada cliente y si se está alejando. */
export function rhythm(s: State, id: string) {
  const h = purchaseHistory(s, id),
    gaps = h
      .slice(1)
      .map((o, i) => days(h[i].paidAt!, o.paidAt!))
      .filter((n) => n > 0),
    every = gaps.length > 1 ? Math.max(7, middle(gaps)) : undefined,
    since = h.length ? days(s.now, h[0].paidAt!) : undefined
  return { count: h.length, every, since, last: h[0], late: !!every && since! > Math.max(30, every * 1.8) }
}
export function customers(s: State) {
  return s.clients
    .map((c) => {
      const r = rhythm(s, c.id),
        value = customerValue(s, c.id)
      return { c, ...r, value, average: r.count ? Math.round(value / r.count) : 0 }
    })
    .sort((a, b) => b.value - a.value)
}
export const leaving = (s: State) => customers(s).filter((x) => x.late && x.c.consent)

export const groups = [
  'Con permiso',
  'Frecuentes',
  'Compraron una vez',
  'Se están alejando',
  'Compraron la categoría',
] as const
export type Group = (typeof groups)[number]
export function members(s: State, g: Group, category = '') {
  const all = customers(s).filter((x) => x.c.consent)
  return all
    .filter((x) =>
      g === 'Frecuentes'
        ? x.count >= 5
        : g === 'Compraron una vez'
          ? x.count === 1
          : g === 'Se están alejando'
            ? x.late
            : g === 'Compraron la categoría'
              ? purchaseHistory(s, x.c.id).some((o) =>
                  o.lines.some((l) => byId(s.products, l.sku.split(':')[0]).category === category),
                )
              : true,
    )
    .map((x) => x.c)
}
/** Uno de cada cinco no recibe el mensaje: es la única forma de saber si funcionó. */
export const compare = (ids: string[]) => (ids.length < 5 ? [] : ids.filter((_, i) => i % 5 === 4))
export function outcome(s: State, p: Promo) {
  const end = (p.sent ?? 0) + 7 * day,
    look = (ids: string[]) => {
      const orders = s.orders.filter(
        (o) => o.stage === 'Pagado' && ids.includes(o.client) && o.paidAt! > p.sent! && o.paidAt! <= end,
      )
      const buyers = new Set(orders.map((o) => o.client)).size
      return {
        people: ids.length,
        buyers,
        rate: ids.length ? buyers / ids.length : 0,
        money: sum(orders, (o) => total(s, o)),
      }
    },
    sent = look(p.clients.filter((c) => !p.control.includes(c))),
    control = look(p.control),
    more = Math.round((sent.rate - control.rate) * sent.people)
  return {
    sent,
    control,
    open: s.now < end,
    more,
    reading: !p.control.length
      ? 'Sin grupo de comparación no se puede saber cuánto aportó el mensaje.'
      : control.people < 5
        ? 'El grupo de comparación es pequeño. Toma el resultado como una pista.'
        : more > 0
          ? 'Compraron ' + more + ' personas más de las que habrían comprado sin mensaje.'
          : 'El mensaje no cambió las compras. Prueba con otro grupo u otra oferta.',
  }
}
/** Elige la jugada con más dinero en juego y explica por qué. */
export function play(s: State) {
  const late = leaving(s),
    turns = clock(s).ready,
    slow = s.products
      .map((p) => ({ p, units: stock(s, p.id), sold: sold(s, p.id, 30) }))
      .filter((x) => x.units >= 4 && x.sold <= 3)
      .sort((a, b) => b.units * b.p.cost - a.units * a.p.cost)[0]
  const options = [
    slow && {
      title: 'Mueve ' + slow.p.name,
      why:
        slow.units +
        ' unidades quietas. Son ' +
        money(slow.units * slow.p.cost) +
        ' de tu caja en el estante.',
      money: slow.units * slow.p.cost,
      name: 'Semana de ' + slow.p.name,
      text: slow.p.name + ' te espera a ' + money(slow.p.price) + '. ¿Te apartamos tu talla?',
      group: 'Compraron la categoría' as Group,
      category: slow.p.category,
    },
    late.length > 2 && {
      title: 'Trae de vuelta a ' + late.length + ' clientes',
      why:
        'Pasaron su ritmo normal de compra. Juntos te han comprado ' + money(sum(late, (x) => x.value)) + '.',
      money: sum(late, (x) => x.average),
      name: 'Te extrañamos',
      text: 'Hace días que no te vemos. Tenemos piezas nuevas en tu talla. ¿Te mando fotos?',
      group: 'Se están alejando' as Group,
      category: '',
    },
  ].filter((x) => !!x)
  return {
    best: options.sort((a, b) => b.money - a.money)[0],
    turns,
  }
}

const nth = (y: number, m: number, week: number, n: number) => {
  const d = new Date(Date.UTC(y, m - 1, 1)),
    shift = (week - d.getUTCDay() + 7) % 7
  return Date.UTC(y, m - 1, 1 + shift + (n - 1) * 7)
}
function easter(y: number) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    n = h + l - 7 * m + 114
  return Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1)
}
const ideas: [string, (y: number) => number, string, string][] = [
  [
    'Día de Reyes',
    (y) => Date.UTC(y, 0, 6),
    'Regalos pequeños y cambios de talla de diciembre.',
    'Reyes en la tienda: regalos listos para llevar.',
  ],
  [
    'San Valentín',
    (y) => Date.UTC(y, 1, 14),
    'Regalos en pareja y empaque listo.',
    '¿Ya tienes el regalo? Te ayudamos a elegir su talla.',
  ],
  [
    'Carnaval',
    (y) => easter(y) - 47 * 864e5,
    'Ropa fresca para viajar.',
    'Prepara tu maleta de Carnaval con prendas frescas.',
  ],
  [
    'Semana Santa',
    (y) => easter(y) - 3 * 864e5,
    'Lino, vestidos y prendas de playa.',
    'Lino y vestidos frescos para tus días libres.',
  ],
  [
    'Día de la Madre',
    (y) => nth(y, 5, 0, 2),
    'La fecha más fuerte del semestre. Reponer con tiempo.',
    'Mamá se merece estrenar. Apartamos tu regalo hoy.',
  ],
  [
    'Día del Padre',
    (y) => nth(y, 6, 0, 3),
    'Camisas y pantalones.',
    'Una camisa que sí va a usar. Elige la de papá.',
  ],
  [
    'Día del Niño',
    (y) => nth(y, 7, 0, 3),
    'Salidas en familia.',
    'Este domingo se sale en familia. Ven a estrenar.',
  ],
  [
    'Regreso a clases',
    (y) => Date.UTC(y, 8, 15),
    'Básicos y uniformes de oficina.',
    'Vuelve la rutina: básicos que combinan con todo.',
  ],
  [
    'Feria de la Chinita',
    (y) => Date.UTC(y, 10, 18),
    'Envíos al Zulia.',
    'Estrena para la Feria. Hacemos envíos al Zulia.',
  ],
  [
    'Viernes negro',
    (y) => nth(y, 11, 5, 4),
    'Mover lo quieto sin tocar lo que ya se vende.',
    'Solo este viernes: precios especiales en piezas seleccionadas.',
  ],
  [
    'Navidad',
    (y) => Date.UTC(y, 11, 25),
    'Estrenos del 24 y regalos.',
    'El estreno del 24 ya está en la tienda.',
  ],
  [
    'Fin de año',
    (y) => Date.UTC(y, 11, 31),
    'Estrenos del 31 y prendas claras.',
    '¿Qué te pones el 31? Te apartamos tu talla.',
  ],
]
/** Próximas fechas de venta en Venezuela. Las móviles se calculan cada año. */
export function calendar(s: State) {
  const today = Date.parse(dateKey(s.now) + 'T00:00:00Z'),
    y = +dateKey(s.now).slice(0, 4)
  return ideas
    .flatMap(([name, when, sell, text]) => [y, y + 1].map((v) => ({ name, at: when(v), sell, text })))
    .filter((d) => d.at >= today)
    .sort((a, b) => a.at - b.at)
    .slice(0, 12)
    .map((d) => ({
      ...d,
      left: Math.round((d.at - today) / 864e5),
      prepare: Math.round((d.at - today) / 864e5) - 21,
    }))
}

export interface Affiliate {
  client: string
  code: string
  percent: number
}
export const sourceOf = (code: string) => 'Referido ' + code
export function affiliate(s: State, a: Affiliate) {
  const orders = s.orders.filter(
      (o) => o.stage === 'Pagado' && o.source === sourceOf(a.code) && o.client !== a.client,
    ),
    paid = (id: string) => s.credits.some((c) => c.client === a.client && c.reason === 'Referido ' + id),
    pending = orders.filter((o) => !paid(o.id)),
    due = (l: typeof orders) => sum(l, (o) => Math.round((total(s, o) * a.percent) / 100))
  return {
    orders,
    pending,
    money: sum(orders, (o) => total(s, o)),
    due: due(pending),
    earned: due(orders.filter((o) => paid(o.id))),
  }
}
export interface Refill {
  id: string
  client: string
  sku: string
  qty: number
  every: number
  next: number
}
export interface Prize {
  name: string
  amount: number
}
export const prizeOf = (s: State) => extraOf<Prize>(s, 'premio', { name: '$5 de saldo', amount: 500 })
export interface Wish {
  client: string
  text: string
  at: number
}
/** Lo que la gente pide: tallas agotadas y cosas que todavía no vendes. */
export function missing(s: State) {
  const out = s.waitlist
      .filter((w) => !w.notified)
      .reduce<Record<string, typeof s.waitlist>>((m, w) => ({ ...m, [w.sku]: [...(m[w.sku] ?? []), w] }), {}),
    wishes = extraOf<Wish[]>(s, 'buscados', []).reduce<Record<string, Wish[]>>(
      (m, w) => ({ ...m, [normalize(w.text)]: [...(m[normalize(w.text)] ?? []), w] }),
      {},
    )
  return {
    sizes: Object.entries(out)
      .map(([sku, list]) => ({ sku, list, back: stock(s, sku) > 0 }))
      .sort((a, b) => +b.back - +a.back || b.list.length - a.list.length),
    wishes: Object.values(wishes).sort((a, b) => b.length - a.length),
  }
}
export const wallet = (s: State) =>
  s.clients
    .map((c) => ({ c, amount: credit(s, c.id), stamps: stamps(s, c.id) }))
    .filter((x) => x.amount > 0)
    .sort((a, b) => b.amount - a.amount)
