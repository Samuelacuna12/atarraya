import type { State, Role, Branch, BusinessAlert, Preferences, AlertKind, ModuleId } from './types'
import { alertKinds } from './types'
import { money, day, dateKey, fromInput, localInput, sum, byId } from './format'
import { access } from './permissions'
import { within, stock, adStatus, due, total } from './selectors'

export function defaultPreferences(): State['preferences'] {
  const defaults = (): Preferences => ({
    muted: [],
    restStart: '22:00',
    restEnd: '07:00',
    summary: true,
    system: false,
  })
  return { Dueño: defaults(), Contador: defaults(), Vendedor: defaults() }
}
export function resting(s: State) {
  const { restStart: a, restEnd: b } = s.preferences[s.role],
    time = localInput(s.now).slice(11)
  return a > b ? time >= a || time < b : time >= a && time < b
}
export function availableAlertKinds(role: Role) {
  const source: Partial<Record<AlertKind, ModuleId>> = {
    Mensaje: 'crm',
    Promesa: 'crm',
    Recompra: 'marketing',
    Reseña: 'google',
    'Anuncio frenado': 'anuncios',
    Meta: 'equipo',
  }
  return alertKinds.filter((kind) => {
    const area = source[kind]
    return kind === 'Por aprobar' ? role === 'Dueño' : !area || access[role].includes(area)
  })
}
export function visibleAlerts(s: State) {
  const prefs = s.preferences[s.role]
  return s.alerts.filter((n) => {
    const [module] = n.path.split('/')
    return (
      (!n.branch || within(s.scope, n.branch)) &&
      !prefs.muted.includes(n.kind) &&
      (n.kind !== 'Cierre del día' || prefs.summary) &&
      (module === 'inicio' ||
        (module === 'aprobar' ? s.role === 'Dueño' : access[s.role].includes(module as ModuleId)))
    )
  })
}
export function counters(s: State) {
  return {
    chats: s.clients.filter((c) => c.unread && !c.archived && within(s.scope, c.branch)).length,
    pending: s.role === 'Dueño' ? s.approvals.filter((a) => a.status === 'Pendiente').length : 0,
    alerts: visibleAlerts(s).filter((a) => !a.read.includes(s.role)).length,
  }
}
export function alertGroups(s: State, kind?: AlertKind, unread: boolean | 'read' = false) {
  const groups = new Map<string, BusinessAlert[]>()
  for (const n of visibleAlerts(s)) {
    if (
      (kind && kind !== n.kind) ||
      (unread === 'read' ? !n.read.includes(s.role) : unread && n.read.includes(s.role))
    )
      continue
    const k = dateKey(n.at) + '/' + n.kind
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(n)
  }
  return [...groups.values()]
}
export function reached(s: State, id: string) {
  const month = dateKey(s.now).slice(0, 7)
  return sum(
    s.orders.filter(
      (o) => o.seller === id && o.paidAt && o.stage === 'Pagado' && dateKey(o.paidAt).startsWith(month),
    ),
    (o) => total(s, o),
  )
}
// Se ejecuta una vez por transacción, sobre la copia del motor.
export function collect(s: State, prev?: State) {
  const known = new Set(s.alerts.map((n) => n.id)),
    today = dateKey(s.now)
  const add = (kind: AlertKind, key: string, title: string, path: string, branch?: Branch, at = s.now) => {
    const id = kind + '/' + key
    if (known.has(id)) return
    known.add(id)
    const read: Role[] = !prev && dateKey(at) !== today ? ['Dueño', 'Contador', 'Vendedor'] : []
    s.alerts.unshift({ kind, id, title, path, branch, at, read })
  }
  const recent = (at: number) => at >= (prev?.now ?? s.now - day * 2)
  const client = (id: string) => byId(s.clients, id)
  const first = (id: string) => client(id).name.split(' ')[0]
  for (const m of s.messages) {
    if (
      !recent(m.at) ||
      !['Comprobante', 'Cliente'].includes(m.kind) ||
      (prev
        ? prev.messages.some((x) => x.id === m.id)
        : !client(m.client).unread ||
          s.messages.find((x) => x.client === m.client && x.kind === m.kind)?.id !== m.id)
    )
      continue
    add(
      'Mensaje',
      m.id,
      first(m.client) + (m.kind === 'Comprobante' ? ' envió un comprobante' : ' escribió por ' + m.channel),
      'crm/bandeja/' + m.client,
      client(m.client).branch,
      m.at,
    )
  }
  for (const task of s.tasks)
    if (
      !task.done &&
      task.client &&
      task.kind === 'Promesa' &&
      task.due <= s.now + 3600000 &&
      task.due >= s.now - day
    ) {
      add(
        'Promesa',
        task.id + task.due,
        task.title,
        'crm/agenda/' + task.id,
        task.client ? client(task.client).branch : undefined,
      )
    }
  for (const o of s.orders) {
    if (
      o.stage === 'Pedido' &&
      due(s, o) > 0 &&
      (!prev || prev.orders.find((x) => x.id === o.id)?.stage !== 'Pedido')
    )
      add(
        'Pago por confirmar',
        o.id,
        first(o.client) + ' · ' + money(due(s, o)) + ' pendientes',
        'ventas/pedidos/' + o.id,
        o.branch,
        prev ? s.now : o.at,
      )
    const parts = s.payments.filter(
      (p) =>
        p.order === o.id && !p.void && recent(p.at) && (!prev || !prev.payments.some((x) => x.id === p.id)),
    )
    if (parts.length)
      add(
        'Pago recibido',
        parts[0].id,
        first(o.client) + ' pagó ' + money(sum(parts, (p) => p.amount - p.change)),
        'ventas/pedidos/' + o.id,
        o.branch,
        parts[0].at,
      )
  }
  for (const p of s.products) {
    const n = stock(s, p.id)
    if (
      n <= p.min &&
      (!prev ||
        !prev.products.some((old) => old.id === p.id) ||
        stock(prev, p.id) > (prev.products.find((old) => old.id === p.id)?.min ?? p.min))
    )
      add(
        'Existencia baja',
        p.id + s.seq,
        p.name + ' · ' + n + ' disponibles',
        'inventario/productos/' + p.id,
      )
    if (prev)
      for (const v of p.variants) {
        const sku = p.id + ':' + v,
          qty = stock(s, sku)
        if (qty <= 1 && stock(prev, sku) > qty)
          add(
            'Existencia baja',
            sku + s.seq,
            (qty ? 'Queda 1 ' : 'Se agotó ') + p.name.toLowerCase() + ' ' + v,
            'inventario/productos/' + p.id + '/' + encodeURIComponent(v),
          )
      }
  }
  for (const a of s.ads) {
    const status = adStatus(s, a),
      old = prev?.ads.find((x) => x.id === a.id)
    if (
      ['Sin existencia', 'Tope alcanzado'].includes(status) &&
      (!old || !prev || adStatus(prev, old) !== status)
    )
      add('Anuncio frenado', a.id + s.seq, a.name + ' · ' + status, 'anuncios/campanas/' + a.id)
  }
  for (const a of s.approvals)
    if (a.status === 'Pendiente') add('Por aprobar', a.id, a.title, 'aprobar/' + a.id)
  for (const r of s.reminders)
    if (!r.sent && client(r.client).consent && r.due <= s.now && recent(r.due))
      add(
        'Recompra',
        r.order,
        first(r.client) + ' puede repetir su compra',
        'marketing/recompra/' + r.order,
        client(r.client).branch,
        r.due,
      )
  for (const r of s.reviews)
    if (!r.published && !prev?.reviews.some((old) => old.id === r.id))
      add('Reseña', r.id, r.author + ' · ' + r.stars + ' estrellas', 'google/resenas/' + r.id)
  for (const p of s.people)
    if (p.goal > 0 && reached(s, p.id) >= p.goal)
      add('Meta', p.id + today.slice(0, 7), p.name + ' alcanzó su meta', 'equipo/personas/' + p.id, p.branch)
  const boundary = fromInput(today + 'T20:00')
  const at = s.now >= boundary ? boundary : boundary - day
  if (!prev || prev.now < at) {
    const sales = s.orders.filter(
      (o) => o.stage === 'Pagado' && o.paidAt && dateKey(o.paidAt) === dateKey(at) && o.paidAt <= at,
    )
    add(
      'Cierre del día',
      dateKey(at),
      sales.length + ' ventas · ' + money(sum(sales, (o) => total(s, o))),
      'inicio/cierre/' + dateKey(at),
      undefined,
      at,
    )
  }
  s.alerts.sort((a, b) => b.at - a.at)
  for (const n of s.alerts) {
    const [, , ref] = n.path.split('/')
    if (
      (n.kind === 'Por aprobar' &&
        s.approvals.find((x) => x.id === n.path.split('/')[1])?.status !== 'Pendiente') ||
      (n.kind === 'Pago por confirmar' && s.orders.find((x) => x.id === ref)?.stage !== 'Pedido') ||
      (n.kind === 'Mensaje' && !client(ref).unread)
    )
      if (!n.read.includes(s.role)) n.read.push(s.role)
  }
}
