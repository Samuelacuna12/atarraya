import type { Product, Review, State } from '../../core/types'
import { byId, money, sum } from '../../core/format'
import { adProfit, adStatus, purchaseHistory, stock, total } from '../../core/selectors'

export const extraOf = <T>(s: State, key: string, fallback: T) =>
  (s.extras['google.' + key] as T | undefined) ?? fallback
export interface Site {
  title: string
  intro: string
  theme: 'Claro' | 'Noche' | 'Arena'
  products: string[]
}
export interface Place {
  address: string
  hours: string
}
export interface Search {
  titles: string[]
  words: string[]
  exclude: string[]
}
export interface Answer {
  q: string
  a: string
}
export const webAddress = 'casalino.atarraya.app'
export const catalog = (s: State) => extraOf<string[]>(s, 'catalogo', []).map((id) => byId(s.products, id))
export const answers = (s: State) => extraOf<Answer[]>(s, 'preguntas', [])
export const about = (s: State) => extraOf(s, 'descripcion', '')
export const second = (s: State) => extraOf<Place | undefined>(s, 'sede', undefined)
export const site = (s: State) => extraOf<Site | undefined>(s, 'sitio', undefined)
export const visible = (s: State, p: Product) => stock(s, p.id) > 0
export const rating = (s: State) => (s.reviews.length ? sum(s.reviews, (r) => r.stars) / s.reviews.length : 0)
const plain = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
const list = (x: string[]) => (x.length > 1 ? x.slice(0, -1).join(', ') + ' y ' + x.at(-1) : (x[0] ?? ''))
const categories = (s: State, all = catalog(s)) => {
  const n = new Map<string, number>()
  for (const p of all.length ? all : s.products) n.set(p.category, (n.get(p.category) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1]).map(([c]) => c.toLowerCase())
}
export const suggestAbout = (s: State) =>
  s.google.name +
  ' es una tienda de ropa en ' +
  s.google.address +
  '. Encuentras ' +
  list(categories(s, s.products).slice(0, 4)) +
  ' en varias tallas, con precio a la vista. Pregunta por WhatsApp y te la apartamos.'

/** Cada respuesta sale de un dato del negocio: si el dato cambia, la respuesta se vuelve a escribir. */
export function suggestAnswers(s: State): Answer[] {
  const on = s.products.filter((p) => visible(s, p)),
    low = Math.min(...on.map((p) => p.price)),
    high = Math.max(...on.map((p) => p.price)),
    sizes = [...new Set(on.flatMap((p) => p.variants.map((v) => v.split(' · ')[0])))]
      .filter((x) => ['XS', 'S', 'M', 'L', 'XL', 'XXL'].includes(x))
      .sort(
        (a, b) =>
          ['XS', 'S', 'M', 'L', 'XL', 'XXL'].indexOf(a) - ['XS', 'S', 'M', 'L', 'XL', 'XXL'].indexOf(b),
      )
  return [
    {
      q: '¿Dónde queda ' + s.google.name + '?',
      a: 'En ' + s.google.address + (second(s) ? ', y también en ' + second(s)!.address : '') + '.',
    },
    { q: '¿Qué horario tienen?', a: s.google.hours + '.' },
    { q: '¿Cuánto cuesta la ropa?', a: 'Hay prendas desde ' + money(low) + ' hasta ' + money(high) + '.' },
    { q: '¿Qué tallas venden?', a: 'Tallas ' + list(sizes) + '. La disponibilidad depende de cada prenda.' },
    { q: '¿Puedo pagar en bolívares?', a: 'Sí. Puedes pagar en bolívares a la tasa del día o en dólares.' },
  ]
}

export interface Check {
  id: string
  title: string
  why: string
  points: number
  max: number
  href: string
  /** Se puede resolver con datos que ya están en Atarraya. */
  auto?: boolean
  /** Puntos que se ganan al arreglarlo con lo que ya existe. */
  gain?: number
}
export function checks(s: State): Check[] {
  const g = s.google,
    answered = s.reviews.filter((r) => r.published).length,
    shown = catalog(s).filter((p) => visible(s, p)).length,
    data = [g.name, g.address, g.phone, g.hours].filter(Boolean).length,
    photos = Math.min(5, g.photos.length)
  const list: Check[] = [
    {
      id: 'datos',
      title: 'Nombre, dirección, teléfono y horario',
      why: data === 4 ? 'Completos e iguales en todas partes.' : 'Faltan ' + (4 - data) + '.',
      points: Math.round((15 * data) / 4),
      max: 15,
      href: 'google/perfil',
    },
    {
      id: 'sede',
      title: 'Las dos sucursales aparecen',
      why: second(s) ? 'El Viñedo y La Trigaleña están en el mapa.' : 'La Trigaleña no aparece en el mapa.',
      points: second(s) ? 10 : 5,
      max: 10,
      href: 'google/perfil',
    },
    {
      id: 'fotos',
      title: 'Fotos del negocio',
      why: photos < 5 ? 'Tienes ' + photos + ' de 5.' : 'Tienes ' + g.photos.length + '.',
      points: photos * 3,
      max: 15,
      href: 'google/perfil',
      auto: true,
    },
    {
      id: 'descripcion',
      title: 'Qué vendes y dónde',
      why: about(s) ? 'La descripción lo dice claro.' : 'Tu perfil no tiene descripción.',
      points: about(s) ? 10 : 0,
      max: 10,
      href: 'google/perfil',
      auto: true,
    },
    {
      id: 'resenas',
      title: 'Reseñas respondidas',
      why:
        answered === s.reviews.length
          ? 'Todas tienen respuesta.'
          : s.reviews.length -
            answered +
            (s.reviews.length - answered === 1 ? ' espera' : ' esperan') +
            ' respuesta.',
      points: s.reviews.length ? Math.round((15 * answered) / s.reviews.length) : 0,
      max: 15,
      href: 'google/resenas',
    },
    {
      id: 'catalogo',
      title: 'Productos con precio',
      why: shown + ' de 12 prendas a la vista.',
      points: Math.round((15 * Math.min(12, shown)) / 12),
      max: 15,
      href: 'google/catalogo',
      auto: true,
    },
    {
      id: 'web',
      title: 'Una web que venda',
      why: g.web ? g.web + ' está al aire.' : 'La web anterior no muestra productos ni precios.',
      points: g.web ? 10 : 0,
      max: 10,
      href: 'google/web',
    },
    {
      id: 'respuestas',
      title: 'Respuestas claras para clientes y asistentes de IA',
      why:
        answers(s).length >= 5
          ? answers(s).length + ' preguntas respondidas.'
          : 'Nadie sabe tu horario, tallas o precios sin escribirte.',
      points: Math.min(5, answers(s).length) * 2,
      max: 10,
      href: 'google/busquedas',
      auto: true,
    },
  ]
  return list.map((c) => {
    const gain =
      c.id === 'fotos' ? Math.min(5, suggestPhotos(s).length) * 3 - c.points : c.auto ? c.max - c.points : 0
    return { ...c, gain, auto: gain > 0 }
  })
}
export const score = (s: State) => sum(checks(s), (c) => c.points)
/** Las prendas que conviene mostrar: con existencia y las más vendidas primero. */
export function suggestCatalog(s: State, n = 12) {
  const sold = (p: Product) =>
    sum(s.orders, (o) =>
      o.stage === 'Pagado' ? sum(o.lines, (l) => (l.sku.startsWith(p.id + ':') ? l.qty : 0)) : 0,
    )
  const now = extraOf<string[]>(s, 'catalogo', []),
    more = s.products
      .filter((p) => visible(s, p) && !now.includes(p.id))
      .sort((a, b) => sold(b) - sold(a))
      .map((p) => p.id)
  return [...now, ...more.slice(0, Math.max(0, n - catalog(s).filter((p) => visible(s, p)).length))]
}
export const suggestPhotos = (s: State) => [
  ...new Set([...s.google.photos, ...s.assets.filter((a) => a.approved).map((a) => a.id)]),
]

/** Respuesta sugerida según lo que dijo la persona. No promete nada que el negocio no haya decidido. */
export function suggestReply(s: State, r: Review) {
  const first = r.author.split(' ')[0],
    t = plain(r.text)
  if (r.stars >= 4)
    return (
      'Gracias, ' +
      first +
      '. ' +
      (/talla/.test(t)
        ? 'Nos alegra que encontraras tu talla.'
        : /tela|camisa|vestido/.test(t)
          ? 'Nos alegra que te gustara la prenda.'
          : 'Nos alegra que te sintieras bien aquí.') +
      ' Te esperamos en ' +
      s.google.address +
      '.'
    )
  return (
    'Gracias por decirlo, ' +
    first +
    '. ' +
    (/tard|demor|espera/.test(t)
      ? 'Tienes razón en esperar una respuesta más rápida y lo estamos revisando.'
      : 'Lamentamos que no saliera como esperabas.') +
    ' Escríbenos al ' +
    s.google.phone +
    ' y lo resolvemos contigo.'
  )
}
/** A quién pedirle reseña: compradores recientes con permiso, sin escoger solo a los contentos. */
export const askable = (s: State) =>
  s.clients
    .filter(
      (c) =>
        c.consent &&
        !s.reviews.some((r) => r.author === c.name) &&
        !extraOf<string[]>(s, 'pedidas', []).includes(c.id),
    )
    .map((c) => ({ c, last: purchaseHistory(s, c.id)[0] }))
    .filter((x) => x.last && s.now - x.last.at < 21 * 86400000)
    .sort((a, b) => b.last.at - a.last.at)

const skip = new Set([
  'donde',
  'compro',
  'comprar',
  'venden',
  'tienen',
  'hay',
  'que',
  'cuanto',
  'cuesta',
  'en',
  'de',
  'la',
  'el',
  'para',
  'cerca',
  'valencia',
  'tienda',
  'ropa',
  'comprar',
  'precio',
  'mi',
  'con',
  'una',
  'un',
])
const root = (w: string) => w.replace(/(es|s)$/, '')
/** Qué encuentra una persona que busca esto: prendas a la vista, página propia y respuesta. */
export function search(s: State, q: string) {
  const words = plain(q)
      .split(/\W+/)
      .filter((w) => w.length > 2 && !skip.has(w))
      .map(root),
    fits = (p: Product) => {
      const t = plain(p.name + ' ' + p.category + ' ' + p.variants.join(' '))
      return words.every((w) => t.includes(w) || (w === 'fresca' && /lino|brisa|ligera/.test(t)))
    },
    found = s.products.filter((p) => visible(s, p) && fits(p)),
    shown = catalog(s).filter((p) => found.includes(p)),
    page = s.pages.find((x) => x.live && found.some((p) => p.id === x.product)),
    general = !words.length
  return {
    q,
    found,
    shown,
    page,
    general,
    low: found.length ? Math.min(...found.map((p) => p.price)) : 0,
    status: !found.length
      ? 'No lo vendes'
      : page || s.google.web
        ? shown.length
          ? 'Lista'
          : 'Falta mostrarla'
        : shown.length
          ? 'Falta una página'
          : 'Falta mostrarla',
  } as const
}
/** Lo que un asistente podría contestar usando solo la información pública del negocio. */
export function assistant(s: State, q: string) {
  const t = plain(q),
    known = answers(s),
    pick = (word: RegExp) => known.find((x) => word.test(plain(x.q)))
  if (/queda|direccion|ubica/.test(t))
    return pick(/donde/)?.a ?? s.google.name + ' está en ' + s.google.address + '.'
  if (/hora|abre|abierto|domingo/.test(t)) return s.google.hours + '.'
  if (/bolivar|pag/.test(t)) return pick(/bolivar/)?.a
  if (/talla/.test(t)) return pick(/talla/)?.a
  const r = search(s, q)
  if (!r.general && r.shown.length)
    return (
      s.google.name + ' tiene ' + list(r.shown.slice(0, 3).map((p) => p.name + ' a ' + money(p.price))) + '.'
    )
  if (search(s, q).general && /donde/.test(t)) return pick(/donde/)?.a ?? s.google.address
  if (/cuesta|precio|cuanto/.test(t)) return pick(/cuesta/)?.a
  return undefined
}
export const ads = (s: State) =>
  s.ads
    .filter((a) => a.network === 'Google')
    .map((ad) => {
      const orders = s.orders.filter((o) => o.ad === ad.id && o.stage === 'Pagado')
      return {
        ad,
        orders: orders.length,
        sold: sum(orders, (o) => total(s, o)),
        profit: adProfit(s, ad.id),
        status: adStatus(s, ad),
        search: extraOf<Record<string, Search>>(s, 'anuncios', {})[ad.id] ?? {
          titles: [ad.copy],
          words: [ad.audience],
          exclude: [],
        },
      }
    })
export function suggestSearch(s: State, p: Product): Search {
  const c = p.category.toLowerCase(),
    city = s.google.address.split(', ').at(-1)!,
    cut = (t: string) => t.slice(0, 30)
  return {
    titles: [
      cut(p.category + ' en ' + city),
      cut(p.name + ' a ' + money(p.price)),
      cut(
        'Pruébatela en El Viñedo'.replace(
          'batela',
          /^(vestido|pantal|conjunto)/i.test(p.name) ? 'batelo' : 'batela',
        ),
      ),
    ],
    words: [c + ' en ' + city.toLowerCase(), plain(p.name), 'tienda de ' + c],
    exclude: ['gratis', 'usado', 'al mayor'],
  }
}
export const defaultSite = (s: State): Site => ({
  title: 'Ropa fresca para el calor de Valencia',
  intro: 'Elige tu prenda, mira el precio y apártala por WhatsApp.',
  theme: 'Arena',
  products: suggestCatalog(s, 8)
    .filter((id) => visible(s, byId(s.products, id)))
    .slice(0, 8),
})
