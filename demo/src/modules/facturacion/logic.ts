import type { Client, Invoice, Line, Method, Order, State } from '../../core/types'
import { byId, day, normalize, sum } from '../../core/format'
import { due, invoice, scoped, stock, total, paid } from '../../core/selectors'

export type Report = {
  id: string
  order: string
  method: Method
  amount: number
  reference: string
  at: number
  status: 'Por confirmar' | 'Confirmado' | 'Rechazado'
}
export const reports = (s: State) => (s.extras['facturacion.reportados'] as Report[] | undefined) ?? []
export const graceDays = (s: State) =>
  (s.extras['facturacion.recordatorios'] as { days: number } | undefined)?.days ?? 3
export const age = (s: State, at: number) => Math.max(0, Math.floor((s.now - at) / day))
export type Status = 'Pagada' | 'Pendiente' | 'Vencida' | 'Anulada'
export function status(s: State, f: Invoice): Status {
  const o = byId(s.orders, f.order)
  if (f.void) return 'Anulada'
  if (o.stage === 'Pagado') return 'Pagada'
  return age(s, f.at) > graceDays(s) ? 'Vencida' : 'Pendiente'
}
export const pending = (s: State) =>
  scoped(s, s.orders)
    .filter((o) => o.stage === 'Pedido' && invoice(s, o) && due(s, o) > 0)
    .sort((a, b) => invoice(s, a)!.at - invoice(s, b)!.at)
/** Los precios incluyen IVA: la base se obtiene hacia atrás para que base + impuesto sea siempre el total. */
export function taxes(amount: number, rate: number) {
  const base = Math.round((amount * 100) / (100 + rate))
  return { base, tax: amount - base }
}
const words: Record<string, number> = {
  un: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  docena: 12,
}
const stop = new Set(['de', 'la', 'el', 'para', 'con', 'en', 'las', 'los'])
const stem = (w: string) => (w.length > 3 ? w.replace(/(es|s)$/, '') : w)
export type Reading = {
  lines: Line[]
  found: { sku: string; qty: number; why: string; available: number }[]
  method?: Method
  missing: string[]
}
/** Convierte lo que pidió el cliente en líneas de pedido. Si falta un dato, lo dice en vez de suponerlo. */
export function readChat(s: State, client: Client, text: string): Reading {
  const q =
      ' ' +
      normalize(text)
        .replace(/[^a-z0-9ñ\s]/g, ' ')
        .replace(/\s+/g, ' ') +
      ' ',
    found: Reading['found'] = [],
    missing: string[] = []
  const tokens = q.trim().split(' ').map(stem)
  const scored = s.products
    .map((p) => {
      const parts = normalize(p.name)
        .split(' ')
        .filter((w) => !stop.has(w))
        .map(stem)
      const at = parts.map((w) => tokens.indexOf(w))
      return {
        p,
        parts,
        hits: at.filter((i) => i >= 0).length,
        at: Math.min(...at.filter((i) => i >= 0), 999),
      }
    })
    .filter((x) => x.hits === x.parts.length)
    .sort((a, b) => a.at - b.at)
  for (const [i, x] of scored.entries()) {
    const from = Math.max(0, x.at - 2),
      to = scored[i + 1] ? Math.max(x.at + 1, scored[i + 1].at - 1) : tokens.length,
      near = tokens.slice(from, x.at),
      after = tokens.slice(x.at, to)
    const n = near.map((w) => (/^\d{1,2}$/.test(w) ? +w : words[w])).filter(Boolean)
    const size = after.find((w) => ['s', 'm', 'l', 'xl'].includes(w))?.toUpperCase()
    const wanted = size ?? client.size
    const variant =
      x.p.variants.find(
        (v) => v.startsWith(wanted + ' ') && after.some((w) => normalize(v).includes(w) && w.length > 3),
      ) ??
      x.p.variants.find((v) => v.startsWith(wanted + ' ')) ??
      x.p.variants[0]
    const sku = x.p.id + ':' + variant,
      qty = n.at(-1) ?? 1,
      available = stock(s, sku)
    if (available < qty)
      missing.push('Quedan ' + available + ' de ' + x.p.name.toLowerCase() + ' ' + variant + '.')
    found.push({
      sku,
      qty,
      available,
      why: size ? 'Talla ' + size + ' del mensaje' : 'Talla ' + wanted + ' de su ficha',
    })
  }
  if (!found.length) missing.push('El mensaje no nombra un producto del catálogo. Elígelo a mano.')
  const method: Method | undefined = /pago movil/.test(q)
    ? 'Pago Móvil'
    : /zelle/.test(q)
      ? 'Zelle'
      : /binance|usdt/.test(q)
        ? 'Binance'
        : /efectivo/.test(q)
          ? 'Efectivo'
          : undefined
  return { lines: found.map(({ sku, qty }) => ({ sku, qty })), found, missing, method }
}
export type Leak = { id: string; title: string; detail: string; amount: number; href: string; action: string }
export function leaks(s: State): Leak[] {
  const out: Leak[] = [],
    orders = scoped(s, s.orders)
  for (const o of orders) {
    const f = invoice(s, o),
      name = byId(s.clients, o.client).name,
      left = due(s, o)
    if (o.stage === 'Pedido' && !f)
      out.push({
        id: 'sin' + o.id,
        title: 'Pedido sin factura',
        detail: o.id + ' · ' + name,
        amount: total(s, o),
        href: '#ventas/pedidos/' + o.id,
        action: 'Facturar',
      })
    if (o.stage === 'Pedido' && f && left > 0 && age(s, f.at) > graceDays(s))
      out.push({
        id: 'ven' + o.id,
        title: 'Factura vencida sin cobrar',
        detail: f.id + ' · ' + name + ' · ' + age(s, f.at) + ' días',
        amount: left,
        href: '#facturacion/facturas/' + f.id,
        action: 'Cobrar',
      })
    if (o.discount > s.agent.limit && o.stage !== 'Anulado')
      out.push({
        id: 'des' + o.id,
        title: 'Descuento por encima del límite',
        detail: o.id + ' · ' + o.discount + ' % · ' + byId(s.people, o.seller).name,
        amount: Math.round((sum(o.lines, (l) => l.qty * l.price) * (o.discount - s.agent.limit)) / 100),
        href: '#ventas/pedidos/' + o.id,
        action: 'Revisar',
      })
  }
  for (const r of reports(s))
    if (r.status === 'Por confirmar' && s.payments.some((p) => p.reference === r.reference && !p.void))
      out.push({
        id: r.id,
        title: 'Referencia de pago repetida',
        detail: r.reference + ' · ' + r.order,
        amount: r.amount,
        href: '#facturacion/confirmar',
        action: 'Comprobar',
      })
  return out.sort((a, b) => b.amount - a.amount)
}
export const collectable = (s: State) =>
  pending(s).filter(
    (o) =>
      age(s, invoice(s, o)!.at) >= graceDays(s) &&
      byId(s.clients, o.client).consent &&
      !s.approvals.some(
        (a) => a.kind === 'Cobro' && a.ref === o.id && ['Pendiente', 'Aprobada'].includes(a.status),
      ),
  )
export const deadline2027 = Date.parse('2027-04-19T00:00:00-04:00')
export type Company = { name: string; rif: string; address: string; phone: string; email: string }
export const company = (s: State): Company => ({
  name: s.google.name,
  rif: 'J-00000000-0',
  address: s.google.address,
  phone: s.google.phone,
  email: '',
  ...(s.extras['facturacion.empresa'] as Partial<Company> | undefined),
})
/** Preparación para el nuevo régimen de facturación. Combina lo que el sistema ya sabe con lo que confirma la persona. */
export function readiness(s: State) {
  const done = (s.extras['facturacion.diagnostico'] as string[] | undefined) ?? [],
    c = company(s),
    invoices = s.invoices.filter((f) => !f.void)
  const withoutInvoice = s.orders.filter((o) => o.stage === 'Pagado' && !invoice(s, o)).length
  const numbers = s.invoices.map((f) => +f.id.slice(2)).sort((a, b) => a - b)
  const checks = [
    {
      key: 'datos',
      title: 'Datos fiscales completos',
      ok: !!(c.name && c.rif && c.rif !== 'J-00000000-0' && c.address && c.email),
      help: 'Completa el RIF, la dirección y el correo de la empresa.',
      auto: true,
    },
    {
      key: 'ventas',
      title: 'Todas las ventas cobradas tienen factura',
      ok: !withoutInvoice,
      help: withoutInvoice
        ? 'Faltan ' + withoutInvoice + ' facturas.'
        : invoices.length + ' facturas emitidas.',
      auto: true,
    },
    {
      key: 'numeros',
      title: 'Numeración sin saltos',
      ok: numbers.every((n, i) => !i || n === numbers[i - 1] + 1),
      help: 'De F-' + numbers[0] + ' a F-' + numbers.at(-1) + '.',
      auto: true,
    },
    {
      key: 'imprenta',
      title: 'Imprenta digital autorizada elegida',
      ok: done.includes('imprenta'),
      help: 'Es la empresa que asigna el número de control a cada factura digital.',
    },
    {
      key: 'correos',
      title: 'Clientes con un medio para recibir su factura',
      ok: s.clients.every((x) => x.phone || x.instagram),
      help: 'La factura digital se entrega por un canal del cliente.',
      auto: true,
    },
    {
      key: 'contador',
      title: 'Revisado con tu contador',
      ok: done.includes('contador'),
      help: 'Tu contador confirma cómo aplica la norma a tu negocio.',
    },
    {
      key: 'equipo',
      title: 'El equipo sabe emitir y anular',
      ok: done.includes('equipo'),
      help: 'Haz una factura de principio a fin con cada persona que cobra.',
    },
  ]
  return { checks, score: Math.round((checks.filter((x) => x.ok).length * 100) / checks.length) }
}
export const isMixed = (s: State, o: Order) =>
  new Set(s.payments.filter((p) => p.order === o.id && !p.void).map((p) => p.method)).size > 1
export const paidPart = (s: State, o: Order) => paid(s, o)
