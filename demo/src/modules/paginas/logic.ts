import { sectionKinds } from '../../core/types'
import type { Page, Product, Section, SectionKind, State } from '../../core/types'
import { byId, money, normalize, sum } from '../../core/format'
import { stock, total } from '../../core/selectors'

export const themes = ['Claro', 'Noche', 'Arena'] as const
export const sectionsOf = (p: Page): Section[] =>
  p.sections ??
  p.blocks.map((text, i) =>
    i
      ? { id: 'b' + i, kind: 'Texto', title: '', text }
      : { id: 'b0', kind: 'Portada', title: text, text: '' },
  )
const blank: Record<SectionKind, [string, string]> = {
  Portada: ['', ''],
  Beneficios: ['Por qué te va a gustar', 'Cómoda todo el día\nFácil de combinar\nHecha para el calor'],
  Precio: ['Elige tu talla', ''],
  Texto: ['Cuenta algo más', 'Escribe aquí lo que hace especial a esta prenda.'],
  Opiniones: ['Lo que dicen en la tienda', ''],
  Preguntas: ['Antes de comprar', '¿Puedo cambiar la talla?\nSí, tráela con su etiqueta.'],
  Entrega: ['Recíbela como prefieras', 'Retira en El Viñedo o La Trigaleña.'],
}
let count = 0
export const section = (kind: SectionKind, title = blank[kind][0], text = blank[kind][1]): Section => ({
  id: 'n' + Date.now().toString(36) + count++,
  kind,
  title,
  text,
})
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const clean = (t: string) =>
  cap(
    t
      .trim()
      .replace(/^(y|que|es|son)\s+/i, '')
      .replace(/[.,;\s]+$/, ''),
  )
const stem = (w: string) => (w.length > 3 ? w.replace(/(es|s)$/, '') : w)
export function findProduct(s: State, text: string): Product | undefined {
  const q =
    ' ' +
    normalize(text)
      .replace(/[^a-z0-9ñ ]/g, ' ')
      .split(/\s+/)
      .map(stem)
      .join(' ') +
    ' '
  const rank = (p: Product) => {
    const words = normalize(p.name).split(' ').map(stem)
    return q.includes(' ' + words.join(' ') + ' ')
      ? 10 + words.length
      : words.filter((w) => w.length > 2 && q.includes(' ' + w + ' ')).length
  }
  const best = [...s.products].sort((a, b) => rank(b) - rank(a))[0]
  return rank(best) ? best : undefined
}
/** Arma la página con lo que la persona contó. El precio nunca se copia del texto: sale del inventario. */
export function compose(s: State, text: string): Omit<Page, 'id'> {
  const p = findProduct(s, text) ?? s.products[0],
    parts = text
      .split(/[.!?\n;]+|,\s*(?=(?:es|se|no|tiene|va|sirve|hacemos|la|lo)\s)/i)
      .map((x) => x.trim())
      .filter(Boolean),
    isDelivery = (t: string) => /envi|entrega|retir|delivery|llev(ar|amos) a/.test(normalize(t)),
    isPrice = (t: string) => /\$|dolar|bolivar|cuesta|precio|vale /.test(normalize(t)),
    isAudience = (t: string) => /(ideal|perfect[ao]|pensad[ao]|es) para /.test(normalize(t)),
    isAsk = (t: string) => /^(quiero|necesito|hazme|crea|haz)\b/.test(normalize(t)),
    delivery = parts.filter(isDelivery),
    audience = parts.find(isAudience),
    benefits = parts
      .filter((t) => !isDelivery(t) && !isPrice(t) && !isAsk(t) && t !== audience)
      .flatMap((t) => t.split(/,|\sy\s(?=no |se |tiene |va |combina |sirve |dura )/))
      .map((t) => clean(t))
      .filter((t) => t.length > 4 && t.length < 90 && normalize(t) !== normalize(p.name))
      .slice(0, 4),
    who = audience?.match(/para\s+(.+)$/i)?.[1]?.replace(/[.,]+$/, ''),
    title = who && who.length < 40 ? p.name + ' para ' + who : 'Estrena ' + p.name.toLowerCase(),
    sections = [
      section(
        'Portada',
        title,
        benefits.length
          ? benefits
              .slice(0, 2)
              .map((b, i) => (i ? b.charAt(0).toLowerCase() + b.slice(1) : b))
              .join(' y ') + '.'
          : 'Disponible en ' + s.google.name + '.',
      ),
      section('Precio'),
      section(
        'Beneficios',
        undefined,
        (benefits.length > 1
          ? benefits
          : ['Tallas ' + sizesOf(p).join(', '), 'Pruébatela en la tienda']
        ).join('\n'),
      ),
      ...(s.reviews.some((r) => r.stars >= 4) ? [section('Opiniones')] : []),
      section(
        'Entrega',
        undefined,
        delivery.length ? delivery.map((t) => clean(t) + '.').join(' ') : undefined,
      ),
      section('Preguntas'),
    ]
  return {
    name: title,
    product: p.id,
    profile: 'Todos',
    live: false,
    visits: 0,
    theme: 'Claro',
    sections,
    blocks: [title],
  }
}
export const sizesOf = (p: Product) => [...new Set(p.variants.map((v) => v.split(' · ')[0]))]
export const toSave = (p: Page): Page => ({
  ...p,
  blocks: sectionsOf(p)
    .flatMap((x) => [x.title, x.text])
    .filter((x) => x.trim()),
})

const kindWords: [RegExp, SectionKind][] = [
  [/portada|encabezado/, 'Portada'],
  [/benefici|ventaja/, 'Beneficios'],
  [/precio|talla|compra/, 'Precio'],
  [/opinion|resena|testimonio/, 'Opiniones'],
  [/pregunta|duda/, 'Preguntas'],
  [/entrega|envio|retiro/, 'Entrega'],
  [/texto|parrafo|historia/, 'Texto'],
]
const kindIn = (q: string) => kindWords.find(([r]) => r.test(q))?.[1]
/** Edita la página con una instrucción escrita. Devuelve la página nueva y qué cambió. */
export function converse(s: State, page: Page, text: string): { page?: Page; reply: string } {
  const q = normalize(text),
    list = sectionsOf(page),
    done = (sections: Section[], reply: string) => ({ page: { ...page, sections }, reply }),
    quoted = text.match(/[«"“'](.+?)[»"”']/)?.[1],
    kind = kindIn(q),
    at = kind ? list.findIndex((x) => x.kind === kind) : -1
  if (/noche|oscur|negr/.test(q)) return { page: { ...page, theme: 'Noche' }, reply: 'Puse el fondo oscuro.' }
  if (/arena|beige|calid/.test(q))
    return { page: { ...page, theme: 'Arena' }, reply: 'Cambié a tonos arena.' }
  if (/\bclar[oa]\b|blanco/.test(q))
    return { page: { ...page, theme: 'Claro' }, reply: 'Volví al fondo claro.' }
  if (/titulo|titular/.test(q)) {
    const value = quoted ?? text.match(/(?:por|a|:)\s+(?!la\b|el\b)?(.{4,})$/i)?.[1]
    if (value) {
      const i = Math.max(
        0,
        list.findIndex((x) => x.kind === 'Portada'),
      )
      return done(
        list.map((x, j) => (j === i ? { ...x, title: cap(value.replace(/\.$/, '')) } : x)),
        'El título ahora dice «' + cap(value.replace(/\.$/, '')) + '».',
      )
    }
    return { reply: 'Dime el título entre comillas. Por ejemplo: cambia el título a «Lista para el calor».' }
  }
  if (/quita|elimina|borra|sin /.test(q) && kind) {
    if (at < 0) return { reply: 'Esa sección no está en la página.' }
    if (kind === 'Precio') return { reply: 'Dejé el precio: sin él nadie podría comprar desde la página.' }
    return done(
      list.filter((_, i) => i !== at),
      'Quité ' + kind.toLowerCase() + '.',
    )
  }
  if (/sube|arriba|primero|baja|abajo|final|mueve/.test(q) && kind && at >= 0) {
    const rest = list.filter((_, i) => i !== at),
      to = /final|ultimo/.test(q)
        ? rest.length
        : /primero|principio/.test(q)
          ? 0
          : /baja|abajo/.test(q)
            ? Math.min(rest.length, at + 1)
            : Math.max(0, at - 1)
    rest.splice(to, 0, list[at])
    return done(rest, 'Moví ' + kind.toLowerCase() + '.')
  }
  if (/corto|resum|menos texto/.test(q))
    return done(
      list.map((x) => ({
        ...x,
        text:
          x.kind === 'Beneficios'
            ? x.text.split('\n').slice(0, 3).join('\n')
            : x.kind === 'Preguntas'
              ? x.text.split('\n').slice(0, 2).join('\n')
              : (x.text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? x.text),
      })),
      'Dejé una idea por sección.',
    )
  if (/agrega|anade|suma|pon|incluye|escribe|di que/.test(q)) {
    const extra = quoted ?? text.match(/\bque\s+(.{4,})$/i)?.[1]
    const target = kind ?? (extra ? 'Texto' : undefined)
    if (target) {
      const i = list.findIndex((x) => x.kind === target)
      if (extra) {
        const line = clean(extra)
        if (i >= 0 && target !== 'Portada')
          return done(
            list.map((x, j) =>
              j === i
                ? {
                    ...x,
                    text:
                      (x.text ? x.text + (['Beneficios', 'Preguntas'].includes(target) ? '\n' : ' ') : '') +
                      line +
                      (target === 'Beneficios' ? '' : '.'),
                  }
                : x,
            ),
            'Lo sumé en ' + target.toLowerCase() + '.',
          )
        return done([...list, section(target, undefined, line + '.')], 'Lo agregué al final.')
      }
      if (i >= 0) return { reply: 'Ya tienes ' + target.toLowerCase() + '. Dime qué quieres que diga.' }
      return done(
        [...list, section(target)],
        'Agregué ' + target.toLowerCase() + '. Puedes ajustar el texto.',
      )
    }
  }
  const p = /producto|vende|usa|cambia/.test(q) ? findProduct(s, text) : undefined
  if (p && p.id !== page.product)
    return { page: { ...page, product: p.id }, reply: 'Ahora vende ' + p.name + ' a ' + money(p.price) + '.' }
  if (/precio|cuesta|rebaj/.test(q))
    return {
      reply: 'El precio sale de tu inventario para que nunca quede viejo. Cámbialo en la ficha del producto.',
    }
  return {
    reply:
      'Puedo cambiar el título, el fondo o el producto, y agregar, mover o quitar secciones. Prueba con «agrega preguntas» o «hazla más corta».',
  }
}

export type Check = { ok: boolean; stop?: boolean; title: string; help: string }
export function review(s: State, page: Page): Check[] {
  const list = sectionsOf(page),
    p = byId(s.products, page.product),
    text = list.map((x) => x.title + ' ' + x.text).join(' '),
    q = normalize(text),
    prices = [...text.matchAll(/\$\s?(\d+(?:[.,]\d{1,2})?)/g)].map((m) =>
      Math.round(+m[1].replace(',', '.') * 100),
    ),
    wrong = prices.filter((x) => x !== p.price),
    promise = q.match(/garantizad\w*|100 ?%|el mejor|la mejor|unic[oa] en|milagr\w*|para siempre/)?.[0],
    n = Math.max(0, stock(s, p.id))
  return [
    {
      ok: !!list.find((x) => x.kind === 'Portada')?.title.trim(),
      stop: true,
      title: 'Tiene un título',
      help: 'Es lo primero que leen. Escribe uno en la portada.',
    },
    {
      ok: list.some((x) => x.kind === 'Precio'),
      stop: true,
      title: 'Se puede comprar',
      help: 'Falta la sección de precio y tallas.',
    },
    {
      ok: !wrong.length,
      stop: true,
      title: wrong.length ? 'Precio distinto al del inventario' : 'El precio coincide',
      help: wrong.length
        ? 'El texto dice ' + money(wrong[0]) + ' y ' + p.name + ' cuesta ' + money(p.price) + '.'
        : p.name + ' cuesta ' + money(p.price) + '.',
    },
    {
      ok: n > 0,
      title: n ? 'Hay existencia' : 'Producto agotado',
      help: n ? n + ' unidades disponibles.' : 'La página ofrecerá avisar cuando vuelva.',
    },
    {
      ok: list.some((x) => x.kind === 'Entrega' && x.text.trim()),
      title: 'Explica la entrega',
      help: 'Quien compra quiere saber cómo lo recibe.',
    },
    {
      ok: !promise,
      title: promise ? 'Promesa por comprobar' : 'Sin promesas exageradas',
      help: promise
        ? 'Dice «' + promise + '». Déjalo solo si puedes demostrarlo.'
        : 'El texto dice lo que puedes cumplir.',
    },
    {
      ok: list.every(
        (x) => x.kind === 'Opiniones' || x.kind === 'Precio' || x.text.trim() || x.kind === 'Portada',
      ),
      title: 'Todas las secciones tienen contenido',
      help: 'Hay una sección vacía.',
    },
  ]
}
export const problems = (l: Check[]) => l.filter((c) => !c.ok)

export function stats(s: State, id: string) {
  const page = byId(s.pages, id),
    orders = s.orders.filter((o) => o.source === id && o.stage !== 'Anulado'),
    paid = orders.filter((o) => o.stage === 'Pagado'),
    // Una compra siempre implica al menos una visita.
    visits = Math.max(page.visits, orders.length)
  return {
    visits,
    orders: orders.length,
    paid: paid.length,
    money: sum(paid, (o) => total(s, o)),
    rate: visits ? Math.round((orders.length * 1000) / visits) / 10 : 0,
  }
}
export type Version = { page: string; profile: string; title: string; text?: string }
export const versionsOf = (s: State, id: string) =>
  ((s.extras['paginas.versiones'] as Version[] | undefined) ?? []).filter((v) => v.page === id)
export function forProfile(page: Page, v?: Version): Page {
  if (!v) return page
  const list = sectionsOf(page),
    i = Math.max(
      0,
      list.findIndex((x) => x.kind === 'Portada'),
    )
  return {
    ...page,
    sections: list.map((x, j) => (j === i ? { ...x, title: v.title || x.title, text: v.text || x.text } : x)),
  }
}
export const kinds = sectionKinds
