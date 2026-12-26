import type { Asset, Product, State } from '../../core/types'
import { byId, dateKey, day, money } from '../../core/format'
import { stock } from '../../core/selectors'

export const extraOf = <T>(s: State, key: string, fallback: T) =>
  (s.extras['imagenes.' + key] as T | undefined) ?? fallback
export interface Slot {
  id: string
  asset: string
  date: string
  channel: string
  done: boolean
}
export const channels = ['Instagram', 'Historias', 'Estado de WhatsApp', 'Facebook']
export const slots = (s: State) => extraOf<Slot[]>(s, 'calendario', [])
export const audienceNames = (s: State) => [
  'Todos',
  'Clientes frecuentes',
  'Primera compra',
  ...((s.extras['anuncios.perfiles'] as { name: string }[] | undefined) ?? []).map((p) => p.name),
]
const by: Record<string, string[]> = {
  Camisas: ['Fresca toda la jornada', 'De la oficina al paseo'],
  Pantalones: ['Cómodo de lunes a domingo', 'El que combina con todo'],
  Vestidos: ['Lista en un minuto', 'El plan ya tiene vestido'],
  Faldas: ['Movimiento en cada paso', 'Tu próxima favorita'],
  Chaquetas: ['Para las noches frescas', 'La capa que faltaba'],
  Conjuntos: ['Estrena de pies a cabeza', 'Sale solo, combina solo'],
  Camisetas: ['Básica, nunca aburrida', 'La que usas más'],
}
/** Titulares cortos según la prenda y a quién le hablas. Nunca prometen algo que no se sabe. */
export function titles(s: State, p: Product, who = 'Todos') {
  const n = Math.max(0, stock(s, p.id))
  return [
    ...new Set([
      who === 'Primera compra'
        ? 'Ven a conocerla'
        : who === 'Clientes frecuentes'
          ? 'Llegó algo para ti'
          : (by[p.category]?.[0] ?? 'Recién llegada'),
      by[p.category]?.[1] ?? 'Hecha para ti',
      n > 0 && n <= 6 ? 'Quedan ' + n : p.name + ', a ' + money(p.price),
    ]),
  ]
}
export const statusOf = (s: State, a: Asset) =>
  a.approved
    ? 'Aprobada'
    : s.approvals.some((x) => x.kind === 'Pieza' && x.ref === a.id && x.status === 'Pendiente')
      ? 'Por aprobar'
      : 'Borrador'
/** Dónde se está usando la pieza en este momento. */
export function usedIn(s: State, id: string) {
  return [
    ...s.ads
      .filter((a) => a.asset === id)
      .map((a) => ({ label: 'Anuncio ' + a.name, href: '#anuncios/campanas/' + a.id })),
    ...s.pages
      .filter((p) => p.asset === id)
      .map((p) => ({ label: 'Página ' + p.name, href: '#paginas/editar/' + p.id })),
    ...s.promos
      .filter((p) => p.asset === id)
      .map((p) => ({ label: 'Promoción ' + p.name, href: '#marketing/promociones/' + (p.sent ? '' : p.id) })),
  ]
}
export const versionsOf = (s: State, a: Asset) => {
  const root = a.base ?? a.id
  return s.assets.filter((x) => (x.base ?? x.id) === root)
}
/** Detecta un precio escrito a mano que ya no coincide con el inventario. */
export function oldPrice(s: State, a: Pick<Asset, 'copy' | 'detail' | 'product'>) {
  const p = byId(s.products, a.product),
    found = [...(a.copy + ' ' + (a.detail ?? '')).matchAll(/\$\s?(\d+(?:[.,]\d{1,2})?)/g)].map((m) =>
      Math.round(+m[1].replace(',', '.') * 100),
    )
  return found.find((n) => n !== p.price)
}
export const week = (s: State, offset = 0) =>
  Array.from({ length: 14 }, (_, i) => {
    const at = s.now + (i + offset * 14) * day,
      key = dateKey(at)
    return { key, at, list: slots(s).filter((x) => x.date === key) }
  })
