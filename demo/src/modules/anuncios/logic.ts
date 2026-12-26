import type { Ad, Product, State } from '../../core/types'
import { byId, date, day, money, sum } from '../../core/format'
import { adProfit, adStatus, cash, cost, purchaseHistory, stock, total } from '../../core/selectors'

export const extraOf = <T>(s: State, key: string, fallback: T) =>
  (s.extras['anuncios.' + key] as T | undefined) ?? fallback
export interface Profile {
  name: string
  interest: string
  exclude: string
  category?: string
}
export interface Lesson {
  ad: string
  product: string
  angle: string
  works: boolean
  text: string
}
export interface Entry {
  at: number
  text: string
  ad?: string
}
export const angles = {
  Comodidad: 'Cómo se siente al usarla',
  Ocasión: 'En qué momento la necesita',
  Precio: 'Cuánto cuesta y qué incluye',
  Confianza: 'Quién la vende y qué dicen',
} as const
export type Angle = keyof typeof angles
export const levels = {
  'Pedir aprobación': 'Propone y espera tu respuesta para todo.',
  'Frenar solo': 'Pausa lo que pierde dinero. Lo demás te lo pregunta.',
  'Frenar y avisar cada mañana': 'Frena solo y te deja listo un resumen diario.',
} as const
export type Level = keyof typeof levels
export const levelOf = (s: State) => extraOf<Level>(s, 'autonomia', 'Pedir aprobación')
/** Gasto desde el que una campaña sin ganancia se detiene. */
export const ruleOf = (s: State) => extraOf<{ spend: number }>(s, 'regla', { spend: 1500 }).spend

export function result(s: State, id: string) {
  const ad = byId(s.ads, id),
    orders = s.orders.filter((o) => o.ad === id && o.stage === 'Pagado'),
    sold = sum(orders, (o) => total(s, o)),
    profit = adProfit(s, id)
  return {
    ad,
    orders,
    sold,
    profit,
    status: adStatus(s, ad),
    goods: sum(orders, cost),
    commissions: sum(orders, (o) => sum(s.commissions, (c) => (c.order === o.id ? c.amount : 0))),
    perSale: orders.length ? Math.round(ad.spend / orders.length) : 0,
    /** Lo que vuelve, ya descontado el producto, por cada dólar invertido. */
    back: ad.spend ? (profit + ad.spend) / ad.spend : 0,
  }
}
export const meta = (s: State) => s.ads.filter((a) => a.network === 'Meta')
/** Campañas que el freno detendría ahora mismo. */
export const toBrake = (s: State) =>
  meta(s).filter((a) => adStatus(s, a) === 'Activa' && a.spend >= ruleOf(s) && adProfit(s, a.id) < 0)

const middle = (n: number, d: number) => (d ? Math.round(n / d) : 0)
/** Lee a los compradores reales y describe a quién buscar. */
export function analyze(s: State) {
  const groups = [...new Set(s.products.map((p) => p.category))].map((category) => {
    const buyers = s.clients
      .map((c) => ({
        c,
        orders: purchaseHistory(s, c.id).filter((o) =>
          o.lines.some((l) => byId(s.products, l.sku.split(':')[0]).category === category),
        ),
      }))
      .filter((x) => x.orders.length)
    const orders = buyers.flatMap((x) => x.orders),
      money = sum(orders, (o) => total(s, o)),
      sizes = buyers.reduce<Record<string, number>>(
        (m, x) => ({ ...m, [x.c.size]: (m[x.c.size] ?? 0) + 1 }),
        {},
      )
    return {
      category,
      buyers: buyers.length,
      repeat: buyers.filter((x) => x.orders.length > 1).length,
      money,
      average: middle(money, orders.length),
      size: Object.entries(sizes).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '',
    }
  })
  return groups.filter((g) => g.buyers).sort((a, b) => b.money - a.money)
}
const interests: Record<string, [string, string]> = {
  Camisas: ['Profesionales con estilo', 'Oficina, almuerzos y ropa fresca'],
  Pantalones: ['Del trabajo al paseo', 'Pantalones cómodos y básicos'],
  Vestidos: ['Salidas de fin de semana', 'Vestidos, playa y planes con amigas'],
  Faldas: ['Amantes de los clásicos', 'Faldas, conjuntos y moda femenina'],
  Conjuntos: ['Listas en un minuto', 'Conjuntos y looks completos'],
}
export function suggestProfile(g: ReturnType<typeof analyze>[number]): Profile {
  const [name, interest] = interests[g.category] ?? [
    'Compradores de ' + g.category.toLowerCase(),
    g.category + ' y moda local',
  ]
  return { name, interest, exclude: 'Ya compraron en los últimos 14 días', category: g.category }
}

/** Lo que tiene que pasar para no perder. Sin prometer resultados. */
export function forecast(s: State, product: string, cap: number) {
  const p = byId(s.products, product),
    commission = Math.round((p.price * s.settings.commission) / 100),
    each = p.price - p.cost - commission,
    units = Math.max(0, stock(s, p.id)),
    needed = Math.ceil(cap / Math.max(1, each)),
    past = s.ads.filter((a) => a.product === product && a.spend > 0).map((a) => result(s, a.id)),
    sales = sum(past, (x) => x.orders.length)
  return {
    p,
    each,
    commission,
    units,
    needed,
    enough: units >= needed,
    best: units * each - cap,
    cash: cash(s, 'Todas'),
    past: sales ? Math.round(sum(past, (x) => x.ad.spend) / sales) : undefined,
  }
}
/** Buenos candidatos: dejan dinero, hay existencia y no tienen campaña activa. */
export function candidates(s: State) {
  return s.products
    .map((p) => {
      const units = Math.max(0, stock(s, p.id)),
        each = p.price - p.cost
      return {
        p,
        units,
        each,
        score: Math.min(units, 25) * each,
        busy: s.ads.some((a) => a.product === p.id && adStatus(s, a) === 'Activa'),
      }
    })
    .filter((x) => x.units > 3 && !x.busy)
    .sort((a, b) => b.score - a.score)
}
const occasion: Record<string, string> = {
  Camisas: 'la oficina y el almuerzo',
  Pantalones: 'todo el día',
  Vestidos: 'el próximo plan',
  Faldas: 'el fin de semana',
  Conjuntos: 'salir sin pensarlo',
  Chaquetas: 'las noches frescas',
}
export function copies(s: State, p: Product, profile: Profile) {
  const review = s.reviews.find((r) => r.stars >= 4)
  const text: Record<Angle, { title: string; body: string }> = {
    Comodidad: {
      title: 'Se siente tan bien como se ve',
      body: p.name + ' para moverte cómoda con el calor de Valencia. Pruébatela en la tienda.',
    },
    Ocasión: {
      title: 'Lista para ' + (occasion[p.category] ?? 'tu próximo plan'),
      body: p.name + ' combina con lo que ya tienes. Dinos tu talla y te la apartamos.',
    },
    Precio: {
      title: p.name + ' a ' + money(p.price),
      body: 'Paga en dólares o en bolívares a la tasa del día. Retira en El Viñedo o La Trigaleña.',
    },
    Confianza: {
      title: 'En Valencia ya nos conocen',
      body: review
        ? '«' + review.text + '» Así atendemos en ' + s.google.name + '.'
        : 'Dos tiendas en Valencia para probarte antes de comprar.',
    },
  }
  const learned = extraOf<Lesson[]>(s, 'aprendizajes', []).filter((l) => l.product === p.id)
  return (Object.keys(angles) as Angle[]).map((angle) => {
    const lesson = learned.find((l) => l.angle === angle)
    return { angle, ...text[angle], lesson, audience: profile.interest }
  })
}
export type Copy = ReturnType<typeof copies>[number]

export function tests(s: State) {
  const by = meta(s)
    .filter((a) => a.test)
    .reduce<Record<string, Ad[]>>((m, a) => ({ ...m, [a.test!]: [...(m[a.test!] ?? []), a] }), {})
  return Object.entries(by)
    .filter(([, l]) => l.length > 1)
    .map(([id, l]) => {
      const list = l.map((a) => result(s, a.id)).sort((a, b) => b.profit - a.profit),
        sales = sum(list, (x) => x.orders.length),
        ready = list.every((x) => x.ad.spend > 0) && sales >= 5
      return {
        id,
        list,
        ready,
        reading: ready
          ? list[0].ad.name + ' deja ' + money(list[0].profit - list[1].profit) + ' más que la otra opción.'
          : sales
            ? 'Va ' + sales + (sales === 1 ? ' venta' : ' ventas') + '. Espera al menos cinco para decidir.'
            : 'Todavía no hay ventas para comparar.',
      }
    })
}
export function autopsy(s: State, id: string) {
  const r = result(s, id),
    p = byId(s.products, r.ad.product),
    other = meta(s)
      .filter((a) => a.id !== id && a.product === p.id && a.spend > 0)
      .map((a) => result(s, a.id))
      .find((x) => x.profit > r.profit),
    causes: { text: string; sure: boolean }[] = []
  if (!r.orders.length)
    causes.push({ text: 'Gastó ' + money(r.ad.spend) + ' sin una sola venta pagada.', sure: true })
  if (other)
    causes.push({
      text: other.ad.name + ' vendió el mismo producto. El problema fue el mensaje, no la prenda.',
      sure: true,
    })
  if (stock(s, p.id) < 5)
    causes.push({ text: 'Quedan pocas tallas: ' + Math.max(0, stock(s, p.id)) + ' unidades.', sure: true })
  if (!r.ad.asset) causes.push({ text: 'Salió sin una imagen propia de la prenda.', sure: false })
  if (r.orders.length && r.profit < 0)
    causes.push({ text: 'Cada venta costó ' + money(r.perSale) + ' en publicidad.', sure: true })
  return {
    ...r,
    p,
    other,
    causes,
    lesson: {
      ad: id,
      product: p.id,
      angle: r.ad.angle ?? 'Sin ángulo',
      works: r.profit > 0,
      text:
        r.profit > 0
          ? 'Hablar de ' + (r.ad.angle ?? 'la prenda').toLowerCase() + ' sí vende ' + p.name + '.'
          : 'Hablar de ' + (r.ad.angle ?? 'la prenda').toLowerCase() + ' no vendió ' + p.name + '.',
    } satisfies Lesson,
  }
}
/** Tres minutos de lectura convertidos en decisiones. */
export function meeting(s: State) {
  const all = meta(s).map((a) => result(s, a.id)),
    since = s.now - 7 * day,
    recent = s.orders.filter(
      (o) => o.stage === 'Pagado' && o.paidAt! > since && all.some((x) => x.ad.id === o.ad),
    ),
    active = all.filter((x) => x.status === 'Activa').sort((a, b) => b.profit - a.profit),
    waiting = all.filter((x) => x.status === 'Por aprobar'),
    brake = toBrake(s),
    best = active[0],
    low = active.find((x) => stock(s, x.ad.product) <= 6),
    next = candidates(s)[0]
  return {
    sales: recent.length,
    sold: sum(recent, (o) => total(s, o)),
    profit: sum(all, (x) => x.profit),
    spend: sum(all, (x) => x.ad.spend),
    best,
    brake,
    low,
    waiting,
    next,
  }
}
/** Días de las últimas cuatro semanas con ventas de la campaña. */
export function weekly(s: State, id: string) {
  const r = result(s, id)
  return [3, 2, 1, 0].map((w) => {
    const to = s.now - w * 7 * day,
      list = r.orders.filter((o) => o.paidAt! <= to && o.paidAt! > to - 7 * day)
    return { label: w ? date(to - 6 * day) : 'Ahora', value: sum(list, (o) => total(s, o)) }
  })
}
