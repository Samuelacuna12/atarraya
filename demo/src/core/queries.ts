import type { State, ModuleId, Approval, Task, Client } from './types'
import { byId, bolivars, day, dateKey, money, number, normalize, sum, matches } from './format'
import {
  stock,
  cash,
  receivable,
  total,
  scoped,
  label,
  profit,
  invoice,
  restock,
  payrollTotal,
} from './selectors'
import { access } from './permissions'
export function findRecords(s: State, q: string, name: (id: ModuleId) => string) {
  const ids = access[s.role]
  const catalog = ids.map((k) => [name(k), k, 'Módulo'])
  const items = [
    ...catalog,
    ...s.products.map((p) => [p.name, 'inventario/productos/' + p.id, p.id + ' · ' + money(p.price)]),
    ...(ids.includes('crm')
      ? scoped(s, s.clients).map((c) => [c.name, 'crm/bandeja/' + c.id, c.phone + ' · ' + c.instagram])
      : []),
    ...scoped(s, s.orders).map((o) => [
      o.id + ' · ' + byId(s.clients, o.client).name,
      'ventas/pedidos/' + o.id,
      o.stage + ' · ' + (s.invoices.find((f) => f.order === o.id)?.id ?? ''),
    ]),
  ]
  return items.filter((x) => matches(q, x[0], x[2])).slice(0, 25)
}
export function answer(s: State, text: string) {
  const q = normalize(text),
    seller = s.role === 'Vendedor'
  if (/hoy/.test(q) && /venta|vendi|vendimos/.test(q)) {
    const orders = scoped(s, s.orders).filter(
      (o) => o.stage === 'Pagado' && dateKey(o.paidAt!) === dateKey(s.now),
    )
    return [
      'Hoy se pagaron ' + orders.length + ' pedidos por ' + money(sum(orders, (o) => total(s, o))) + '.',
      'ventas/hoy',
    ]
  }
  if (!seller && /ganancia|gane|ganamos|mas vendido/.test(q) && !/(mes|ayer|anuncio|ano|anterior)/.test(q)) {
    const period = q.includes('hoy') ? 1 : 7,
      first = dateKey(s.now - (period - 1) * day)
    const lines = scoped(s, s.orders)
      .filter((o) => o.stage === 'Pagado' && dateKey(o.paidAt!) >= first)
      .flatMap((o) => o.lines)
    const best = s.products
      .map((p) => ({ p, n: sum(lines, (l) => (l.sku.startsWith(p.id + ':') ? l.qty : 0)) }))
      .sort((a, b) => b.n - a.n)[0]
    return [
      'La ganancia de ' +
        (period === 1 ? 'hoy' : 'los últimos siete días') +
        ' es ' +
        money(profit(s, period)) +
        '. ' +
        (best.n ? 'El producto más vendido fue ' + best.p.name + ' con ' + best.n + ' unidades.' : ''),
      'contable',
    ]
  }
  if (!seller && q.includes('nomina')) {
    const pay = s.payrolls.find((p) => !p.paidAt)
    return [
      pay
        ? 'La nómina pendiente de toda la empresa suma ' + money(payrollTotal(s, pay)) + '.'
        : 'La nómina está al día.',
      'equipo',
    ]
  }
  if (!seller && q.includes('caja')) return ['El saldo en caja es ' + money(cash(s)) + '.', 'contable']
  if (/por cobrar|me deben/.test(q))
    return ['Queda por cobrar ' + money(receivable(s)) + '.', 'ventas/pendientes']
  if (/reponer|reposicion/.test(q)) {
    const list = restock(s)
    return [
      list.length
        ? 'Repondría ' +
          list.map((x) => x.p.name + ' (' + x.qty + ')').join(', ') +
          '.' +
          (seller
            ? ''
            : ' Costo total de ' +
              money(sum(list, (x) => x.total)) +
              '. ' +
              (cash(s) >= sum(list, (x) => x.total) ? 'La caja alcanza.' : 'Falta dinero en caja.'))
        : 'No hay faltantes.',
      seller ? 'inventario/productos' : 'inventario/comprador',
    ]
  }
  const p = s.products.find((p) => q.includes(normalize(p.name)))
  if (p) {
    const size = q.match(/\b(xl|l|s|m)\b/)?.[0]?.toUpperCase()
    const n = sum(
      p.variants.filter((v) => !size || v.split(' ')[0] === size),
      (v) => stock(s, p.id + ':' + v, s.scope),
    )
    return [
      p.name +
        ' cuesta ' +
        money(p.price) +
        ' (' +
        bolivars(p.price, s.settings.rate) +
        '). Quedan ' +
        n +
        ' unidades' +
        (size ? ' en ' + size : '') +
        '.',
      'inventario/productos/' + p.id,
    ]
  }
  if (/tasa|dolar/.test(q)) return ['La tasa del día es ' + number(s.settings.rate) + ' Bs/$.', 'inventario']
  return ['No tengo ese dato. Puedo consultar existencias, precios, reposición y cobros pendientes.', '']
}
export function approvalInfo(s: State, a: Approval) {
  switch (a.kind) {
    case 'Compra': {
      const p = byId(s.purchases, a.ref)
      return p.supplier + ' · ' + p.branch + ' · ' + money(sum(p.lines, (l) => l.qty * l.cost))
    }
    case 'Nómina': {
      const p = byId(s.payrolls, a.ref)
      return p.period + ' · ' + p.people.length + ' personas · ' + money(payrollTotal(s, p)) + ' de caja'
    }
    case 'Anuncio': {
      const ad = byId(s.ads, a.ref)
      return ad.network + ' · ' + ad.copy + ' · Tope ' + money(ad.cap)
    }
    case 'Pieza': {
      const p = byId(s.assets, a.ref)
      return p.name + ' · ' + p.copy
    }
    case 'Reseña':
      return byId(s.reviews, a.ref).reply
    case 'Promoción':
      return byId(s.promos, a.ref).text
    default:
      return a.ref + ' · ' + byId(s.clients, byId(s.orders, a.ref).client).name
  }
}
export function filteredOrders(s: State, tab: string, q: string, stage: string) {
  return scoped(s, s.orders).filter(
    (o) =>
      matches(q, o.id, byId(s.clients, o.client).name, ...o.lines.map((l) => label(s, l.sku))) &&
      (!stage || o.stage === stage) &&
      (tab === 'hoy'
        ? o.stage === 'Pagado' && dateKey(o.paidAt!) === dateKey(s.now)
        : tab === 'cotizaciones'
          ? o.stage === 'Cotización'
          : tab === 'pendientes'
            ? o.stage === 'Pedido' && invoice(s, o)
            : true),
  )
}
export function deadline(s: State, t: Task) {
  const n = Math.ceil(Math.abs(t.due - s.now) / 60000)
  return t.done
    ? 'Resuelta'
    : (t.due < s.now ? 'Vencida hace ' : 'Faltan ') +
        (n >= 1440
          ? Math.floor(n / 1440) + ' d '
          : n >= 60
            ? Math.floor(n / 60) + ' h ' + (n % 60) + ' min'
            : n + ' min')
}
export function inbox(s: State, tab: string, q: string, filter: string) {
  const clients = scoped(s, s.clients),
    recent = (c: Client) => s.messages.find((m) => m.client === c.id)
  function priority(c: Client) {
    return (
      (c.unread ? 100 : 0) +
      (s.tasks.some((t) => !t.done && t.client === c.id && t.due < s.now + day) ? 50 : 0) +
      (recent(c)?.at ?? 0) / 1e11
    )
  }
  return clients
    .filter(
      (c) =>
        matches(q, c.name, c.instagram, c.phone, ...c.tags) &&
        (tab === 'clientes' || !!c.archived === (filter === 'Archivados')) &&
        (filter === 'Archivados' ||
          filter === 'Todos' ||
          (filter === 'Sin leer' ? c.unread : recent(c)?.channel === filter)),
    )
    .sort((a, b) => priority(b) - priority(a))
}
