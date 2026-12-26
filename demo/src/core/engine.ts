import { allowed } from './permissions'
import { collect, visibleAlerts } from './alerts'
import { accounts, branches, methods, skills } from './types'
import type { State, Action, Order, ModuleId, Branch, Entry, Approval, Message, Line } from './types'
import { sum, byId, day, dateKey, money } from './format'
import {
  stock,
  productOf,
  invoice,
  subtotal,
  total,
  due,
  cost,
  adStatus,
  pageStatus,
  audience,
  cash,
  payrollLines,
  stamps,
  credit,
  library,
  lots,
  matchMagnet,
} from './selectors'

export function check(ok: unknown, msg = 'Revisa los valores e intenta de nuevo.'): asserts ok {
  if (!ok) throw Error(msg)
}
const positive = (n: number) => Number.isSafeInteger(n) && n > 0
const value = (t: string) => !!t.trim()
const key = (s: State, prefix: string) => prefix + '-' + ++s.seq
const open = (s: State, time = s.now) =>
  check(!s.closed.includes(dateKey(time).slice(0, 7)), 'El mes ya está cerrado. Elige un periodo abierto.')
const moduleFor = {
  clients: 'crm',
  products: 'inventario',
  tasks: 'equipo',
  people: 'equipo',
  magnets: 'captacion',
  pages: 'paginas',
  ads: 'anuncios',
  assets: 'imagenes',
  promos: 'marketing',
  reviews: 'google',
  payrolls: 'equipo',
} as const
function event(s: State, module: ModuleId, title: string, ref?: string, branch?: Branch) {
  s.events.unshift({ id: key(s, 'E'), at: s.now, module, title, ref, branch, read: false })
}
function post(s: State, e: Omit<Entry, 'id' | 'at'>) {
  open(s)
  check(
    accounts.includes(e.debit) &&
      accounts.includes(e.credit) &&
      e.debit !== e.credit &&
      positive(e.amount) &&
      value(e.memo),
    'Elige dos cuentas distintas, indica el motivo y usa un importe positivo.',
  )
  s.entries.unshift({ ...e, id: key(s, 'D'), at: s.now })
}
function move(
  s: State,
  l: Line,
  branch: Branch,
  reason: string,
  ref?: string,
  lot?: string,
  unitCost = productOf(s, l.sku).cost,
) {
  const p = productOf(s, l.sku)
  check(
    p.variants.some((v) => p.id + ':' + v === l.sku) &&
      positive(Math.abs(l.qty)) &&
      branches.includes(branch) &&
      value(reason),
    'Elige variante, sucursal, cantidad entera y motivo.',
  )
  check(
    stock(s, l.sku, branch) + l.qty >= 0,
    'No hay suficientes unidades en ' + branch + '. Cambia la cantidad o la sucursal.',
  )
  const tracked = s.settings.lots || s.moves.some((m) => m.sku === l.sku && m.lot)
  if (tracked && l.qty < 0) {
    const batches = lots(s, l.sku, branch)
    if (!lot) {
      let remaining = -l.qty
      for (const batch of batches) {
        const qty = Math.min(batch.qty, remaining)
        move(s, { ...l, qty: -qty }, branch, reason, ref, batch.lot, unitCost)
        remaining -= qty
        if (!remaining) break
      }
      check(!remaining, 'Revisa la existencia de los lotes.')
      return
    }
    check(
      (batches.find((b) => b.lot === lot)?.qty ?? 0) >= -l.qty,
      'El lote no tiene suficientes unidades. Selecciona otro lote.',
    )
  }
  s.moves.unshift({ sku: l.sku, qty: l.qty, unitCost, id: key(s, 'M'), at: s.now, branch, reason, ref, lot })
}
function message(s: State, m: Omit<Message, 'at' | 'id'>) {
  const c = byId(s.clients, m.client)
  check(value(m.text), 'Escribe un mensaje.')
  if (m.kind === 'Respuesta') check(c.consent, 'El cliente retiró el permiso de contacto.')
  if (m.kind !== 'Nota') c.unread = ['Cliente', 'Comprobante'].includes(m.kind)
  if (c.unread) c.archived = false
  s.messages.unshift({ ...m, id: key(s, 'M'), at: s.now })
  event(s, 'crm', c.name + ' · ' + m.kind, c.id, c.branch)
}
function send(s: State, client: string, text: string) {
  message(s, {
    client,
    text,
    channel: byId(s.clients, client).phone ? 'WhatsApp' : 'Instagram',
    kind: 'Respuesta',
  })
}
function issue(s: State, o: Order) {
  check(o.stage === 'Pedido' && !invoice(s, o), 'Elige un pedido sin factura.')
  s.invoices.unshift({
    id: 'F-' + (s.invoices.length + 1001),
    order: o.id,
    rate: s.settings.rate,
    amount: subtotal(o),
    at: s.now,
    notes: [],
  })
  post(s, {
    branch: o.branch,
    debit: 'Por cobrar',
    credit: 'Ventas por entregar',
    amount: subtotal(o),
    memo: 'Factura ' + o.id,
    ref: o.id,
  })
  event(s, 'facturacion', invoice(s, o)!.id + ' emitida · ' + money(subtotal(o)), o.id, o.branch)
}
function request(s: State, kind: Approval['kind'], ref: string, title: string) {
  check(
    value(title) && !s.approvals.some((x) => x.kind === kind && x.ref === ref && x.status === 'Pendiente'),
    'Revisa el título o la solicitud pendiente.',
  )
  if (kind === 'Compra') check(!byId(s.purchases, ref).received, 'La compra ya llegó.')
  if (kind === 'Nómina') check(!byId(s.payrolls, ref).paidAt, 'El periodo ya se pagó.')
  if (kind === 'Anuncio') byId(s.ads, ref)
  if (kind === 'Reseña') byId(s.reviews, ref)
  if (kind === 'Pieza') byId(s.assets, ref)
  if (kind === 'Promoción') check(!byId(s.promos, ref).sent, 'La promoción ya se envió.')
  if (kind === 'Recompra' || kind === 'Cobro') {
    const o = byId(s.orders, ref)
    check(
      byId(s.clients, o.client).consent &&
        (kind === 'Cobro'
          ? o.stage === 'Pedido' && due(s, o) > 0
          : s.reminders.some((x) => x.order === ref && !x.sent)),
      'Revisa el pedido y el consentimiento.',
    )
  }
  s.approvals.unshift({ id: key(s, 'A'), kind, ref, title, status: 'Pendiente' })
}
function revoke(s: State, id: string) {
  s.reminders = s.reminders.filter((r) => r.client !== id)
  s.waitlist = s.waitlist.filter((r) => r.client !== id)
  for (const p of s.promos)
    if (!p.sent) {
      p.clients = p.clients.filter((c) => c !== id)
      p.control = p.control.filter((c) => c !== id)
    }
  for (const a of s.approvals)
    if (
      ['Cobro', 'Recompra'].includes(a.kind) &&
      s.orders.find((o) => o.id === a.ref)?.client === id &&
      a.status === 'Pendiente'
    )
      a.status = 'Cancelada'
}
function finish(s: State, o: Order) {
  o.stage = 'Pagado'
  o.paidAt = s.now
  const person = byId(s.people, o.seller),
    commission = Math.round((total(s, o) * s.settings.commission) / 100)
  const meta = { branch: o.branch, ref: o.id, memo: 'Venta ' + o.id }
  for (const l of o.lines) move(s, { sku: l.sku, qty: -l.qty }, o.branch, 'Venta', o.id, undefined, l.cost)
  post(s, { ...meta, debit: 'Ventas por entregar', credit: 'Ventas', amount: total(s, o) })
  post(s, { ...meta, debit: 'Costo de venta', credit: 'Inventario', amount: cost(o) })
  if (commission)
    post(s, { ...meta, debit: 'Comisiones', credit: 'Comisiones por pagar', amount: commission })
  s.commissions.push({ person: person.id, order: o.id, amount: commission })
  s.stamps.push({ client: o.client, order: o.id, qty: 1 })
  const c = byId(s.clients, o.client)
  if (c.consent)
    for (const p of new Set(o.lines.map((l) => productOf(s, l.sku))))
      s.reminders.push({ client: c.id, product: p.id, order: o.id, due: s.now + p.days * day })
  for (const a of s.approvals)
    if (a.kind === 'Cobro' && a.ref === o.id && a.status === 'Pendiente') a.status = 'Cancelada'
  event(
    s,
    'inventario',
    'Salida · ' + productOf(s, o.lines[0].sku).name,
    o.lines[0].sku.split(':')[0],
    o.branch,
  )
  event(s, 'ventas', c.name + ' compró por ' + money(total(s, o)), o.id, o.branch)
}
function reverse(s: State, o: Order) {
  check(o.stage !== 'Anulado', 'Este pedido ya se anuló.')
  for (const m of s.moves.filter((x) => x.ref === o.id))
    move(s, { sku: m.sku, qty: -m.qty }, m.branch, 'Devolución', o.id, m.lot, m.unitCost)
  for (const e of s.entries.filter((x) => x.ref === o.id))
    post(s, {
      branch: e.branch,
      memo: 'Reverso ' + o.id,
      ref: o.id,
      debit: e.credit,
      credit: e.debit,
      amount: e.amount,
      reversal: e.id,
    })
  for (const p of s.payments) if (p.order === o.id) p.void = true
  const f = invoice(s, o)
  if (f) f.void = true
  const prior = s.commissions.find((c) => c.order === o.id && c.payroll)
  if (prior?.amount) s.adjustments.push({ person: prior.person, amount: prior.amount, order: o.id })
  s.commissions = s.commissions.filter((c) => c.order !== o.id)
  s.credits = s.credits.filter((x) => x.order !== o.id)
  s.stamps = s.stamps.filter((x) => x.order !== o.id)
  s.reminders = s.reminders.filter((x) => x.order !== o.id)
  for (const a of s.approvals) if (a.ref === o.id) a.status = 'Cancelada'
  o.stage = 'Anulado'
  event(s, 'ventas', o.id + ' anulado', o.id, o.branch)
}
function approve(s: State, a: Approval) {
  const id = a.ref
  switch (a.kind) {
    case 'Compra':
      check(!byId(s.purchases, id).received, 'La compra ya llegó.')
      break
    case 'Nómina': {
      const p = byId(s.payrolls, id)
      check(!p.paidAt && p.people.length, 'Revisa el periodo y las personas incluidas.')
      const slips = payrollLines(s, p)
      check(cash(s, 'Todas') >= sum(slips, (l) => l.total), 'No hay suficiente caja para pagar la nómina.')
      for (const slip of slips) {
        const branch = byId(s.people, slip.person).branch
        const adjustments = s.adjustments.filter((x) => x.person === slip.person && !x.payroll)
        const adjustment = sum(adjustments, (x) => x.amount)
        const base = slip.total - slip.commission + adjustment
        check(
          slip.total >= 0 &&
            base >= 0 &&
            !s.payrolls.some((x) => x.paidAt && x.period === p.period && x.people.includes(slip.person)),
          'Revisa las deducciones o los pagos duplicados del periodo.',
        )
        const meta = { ref: id, memo: 'Nómina ' + p.period, branch, credit: 'Caja' } as const
        if (base) post(s, { ...meta, debit: 'Sueldos', amount: base })
        if (adjustment) {
          post(s, {
            branch,
            ref: id,
            debit: 'Caja',
            credit: 'Comisiones por pagar',
            amount: adjustment,
            memo: 'Ajuste por devolución',
          })
          for (const x of adjustments) x.payroll = id
        }
        if (slip.commission) post(s, { ...meta, debit: 'Comisiones por pagar', amount: slip.commission })
        for (const c of s.commissions) if (c.person === slip.person && !c.payroll) c.payroll = id
      }
      p.slips = slips
      p.paidAt = s.now
      break
    }
    case 'Pieza':
      byId(s.assets, id).approved = true
      break
    case 'Anuncio': {
      const ad = byId(s.ads, id)
      check(stock(s, ad.product) > 0, 'Repón el producto antes de anunciarlo.')
      ad.approved = true
      break
    }
    case 'Reseña': {
      const r = byId(s.reviews, id)
      check(value(r.reply), 'Escribe una respuesta.')
      r.published = true
      break
    }
    case 'Promoción': {
      const p = byId(s.promos, id)
      const clients = audience(s, p.clients).filter((c) => !p.control.includes(c.id))
      check(!p.sent && clients.length, 'Elige clientes con permiso que no estén en el grupo de comparación.')
      for (const c of clients) send(s, c.id, p.text)
      p.sent = s.now
      break
    }
    case 'Recompra': {
      const o = byId(s.orders, id),
        pending = s.reminders.filter((x) => x.order === id && !x.sent && x.due <= s.now)
      check(pending.length, 'Aún no corresponde enviar el aviso.')
      send(
        s,
        o.client,
        '¿Te gustaría repetir tu compra de ' +
          pending.map((r) => byId(s.products, r.product).name).join(', ') +
          '?',
      )
      pending.forEach((r) => (r.sent = true))
      break
    }
    case 'Cobro': {
      const o = byId(s.orders, id)
      check(o.stage === 'Pedido' && due(s, o) > 0, 'No hay saldo pendiente.')
      send(s, o.client, 'Te queda un saldo de ' + money(due(s, o)) + ' en el pedido ' + id + '.')
      break
    }
  }
  a.status = 'Aprobada'
  event(
    s,
    (
      {
        Compra: 'inventario',
        Nómina: 'equipo',
        Pieza: 'imagenes',
        Anuncio: 'anuncios',
        Reseña: 'google',
        Promoción: 'marketing',
        Recompra: 'marketing',
        Cobro: 'facturacion',
      } as const
    )[a.kind],
    a.title + ' · Aprobado',
    id,
  )
}
function save(s: State, a: Extract<Action, { type: 'guardar' }>) {
  const x = a.value
  check(value(x.id) && (!('name' in x) || value(x.name)), 'Escribe un nombre y un identificador.')
  if ('asset' in x && x.asset)
    check(
      library(s, 'paginas').some((y) => y.id === x.asset),
      'Aprueba la pieza primero.',
    )
  if ('product' in x && x.product) byId(s.products, x.product)
  switch (a.collection) {
    case 'clients': {
      const c = a.value
      check(
        (c.instagram.trim() || c.phone.trim()) &&
          !s.clients.some(
            (y) =>
              y.id !== c.id &&
              ((c.phone && y.phone === c.phone) ||
                (c.instagram && y.instagram.toLowerCase() === c.instagram.toLowerCase())),
          ),
        'Usa un teléfono o Instagram que no esté en otra ficha.',
      )
      byId(s.people, c.owner)
      byId(s.products, c.interest)
      if (!c.consent) revoke(s, c.id)
      break
    }
    case 'products': {
      const p = a.value
      check(
        positive(p.price) &&
          positive(p.cost) &&
          positive(p.min + 1) &&
          positive(p.target) &&
          p.target > p.min &&
          positive(p.days) &&
          value(p.supplier) &&
          p.variants.length &&
          p.variants.every((v) => value(v) && !v.includes(':')) &&
          new Set(p.variants).size === p.variants.length &&
          !p.id.includes(':'),
        'Revisa costos, variantes, proveedor y meta. La meta debe superar al mínimo.',
      )
      check(
        !s.purchases.some((x) =>
          x.lines.some((l) => l.sku.startsWith(p.id + ':') && !p.variants.includes(l.sku.split(':')[1])),
        ) &&
          !s.waitlist.some(
            (w) => w.sku.startsWith(p.id + ':') && !p.variants.includes(w.sku.split(':')[1]),
          ) &&
          !s.moves.some((m) => m.sku.startsWith(p.id + ':') && !p.variants.includes(m.sku.split(':')[1])) &&
          !s.orders.some((o) =>
            o.lines.some((l) => l.sku.startsWith(p.id + ':') && !p.variants.includes(l.sku.split(':')[1])),
          ),
        'Conserva las variantes con historial.',
      )
      for (const l of p.recipe ?? [])
        check(
          positive(l.qty) &&
            productOf(s, l.sku).id !== p.id &&
            productOf(s, l.sku).variants.includes(l.sku.split(':')[1]),
          'Elige componentes distintos al producto.',
        )
      break
    }
    case 'tasks':
      check(value(a.value.title) && Number.isFinite(a.value.due), 'Indica la tarea y una fecha.')
      byId(s.people, a.value.owner)
      if (a.value.client) byId(s.clients, a.value.client)
      break
    case 'people':
      check([a.value.salary, a.value.goal, a.value.bonus, a.value.deduction].every((n) => positive(n + 1)))
      break
    case 'magnets':
      check(a.value.questions.length && a.value.questions.every(value), 'Agrega al menos una pregunta.')
      check(
        !a.value.options || a.value.options.every((o) => !o.length || (o.length > 1 && o.every(value))),
        'Cada pregunta necesita dos o más opciones, o ninguna para escribir libremente.',
      )
      break
    case 'pages':
      check(a.value.blocks.length && a.value.blocks.every(value), 'Agrega contenido a la página.')
      break
    case 'ads': {
      const ad = a.value,
        old = s.ads.find((y) => y.id === ad.id)
      check(
        positive(ad.cap) && ad.cap >= ad.spend && ad.spend === (old?.spend ?? 0),
        'Revisa el tope y la inversión.',
      )
      if (
        !old ||
        old.cap !== ad.cap ||
        old.copy !== ad.copy ||
        old.product !== ad.product ||
        old.audience !== ad.audience ||
        old.asset !== ad.asset
      )
        ad.approved = false
      break
    }
    case 'assets':
      a.value.approved = false
      break
    case 'reviews':
      a.value.published = false
      break
    case 'promos':
      check(value(a.value.text) && !s.promos.find((y) => y.id === x.id)?.sent)
      a.value.clients = audience(s, a.value.clients).map((c) => c.id)
      break
    case 'payrolls':
      check(
        !s.payrolls.find((y) => y.id === x.id)?.paidAt &&
          !a.value.paidAt &&
          a.value.people.length &&
          new Set(a.value.people).size === a.value.people.length,
      )
      a.value.people.forEach((y) => byId(s.people, y))
      delete a.value.slips
      break
  }
  const list: (typeof x)[] = s[a.collection],
    index = list.findIndex((y) => y.id === x.id)
  if (index < 0) list.unshift(x)
  else list[index] = x
  event(
    s,
    moduleFor[a.collection],
    ('name' in x ? x.name : 'title' in x ? x.title : x.id) +
      (index < 0 ? ' · Registro nuevo' : ' · Cambios guardados'),
    x.id,
    'branch' in x ? x.branch : undefined,
  )
}

// Solo se modifica una copia privada de la transacción.
function apply(s: State, a: Action) {
  check(allowed(s.role, a), 'Esta acción requiere otra vista.')
  switch (a.type) {
    case 'reloj':
      break
    case 'preferencias': {
      const prefs = { ...s.preferences[s.role], ...a.value }
      check(
        [prefs.restStart, prefs.restEnd].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)),
        'Revisa el horario.',
      )
      s.preferences[s.role] = prefs
      break
    }
    case 'leerAviso':
      for (const n of visibleAlerts(s))
        if ((a.id === '*' || n.id === a.id) && !n.read.includes(s.role)) n.read.push(s.role)
      break
    case 'archivar': {
      const c = byId(s.clients, a.id)
      c.archived = a.archived
      if (a.archived) c.unread = false
      break
    }
    case 'vista':
      if (a.role) s.role = a.role
      if (a.scope) s.scope = a.scope
      break
    case 'ajustes': {
      const v = { ...s.settings, ...a.value }
      check(
        Number.isFinite(v.rate) &&
          v.rate > 0 &&
          [v.tax, v.commission, v.benefits, v.severance].every((n) => n >= 0 && n <= 100),
        'Usa una tasa positiva y porcentajes entre 0 y 100.',
      )
      s.settings = v
      break
    }
    case 'guardar':
      save(s, a)
      break
    case 'crearPedido':
    case 'editarPedido': {
      const d = a.value,
        old = a.type === 'editarPedido' ? byId(s.orders, a.id) : undefined
      check(
        !old || (!invoice(s, old) && !['Pagado', 'Anulado'].includes(old.stage)),
        'Solo puedes editar pedidos abiertos sin factura.',
      )
      byId(s.clients, d.client)
      byId(s.people, d.seller)
      check(
        d.lines.length &&
          branches.includes(d.branch) &&
          (d.discount === undefined ||
            (d.discount >= 0 && d.discount < 100 && (s.role === 'Dueño' || d.discount <= s.agent.limit))),
        'Agrega un producto y revisa el descuento.',
      )
      if (d.ad)
        check(
          d.lines.some((l) => productOf(s, l.sku).id === byId(s.ads, d.ad!).product),
          'El anuncio debe corresponder a un producto del pedido.',
        )
      const lines = d.lines.map((l) => {
        const p = productOf(s, l.sku)
        check(
          positive(l.qty) && p.variants.some((v) => p.id + ':' + v === l.sku),
          'Elige cantidades enteras positivas y variantes válidas.',
        )
        return { ...l, price: p.price, cost: p.cost }
      })
      const o: Order = {
        ...d,
        lines,
        id: old?.id ?? 'P-' + (1001 + s.orders.length),
        at: old?.at ?? s.now,
        stage: d.stage ?? 'Pedido',
        note: d.note ?? '',
        source: d.source ?? 'Tienda',
        discount: d.discount ?? 0,
      }
      check(positive(subtotal(o)))
      if (old) Object.assign(old, o)
      else s.orders.unshift(o)
      event(s, 'ventas', o.stage + ' · ' + o.id + ' · ' + money(subtotal(o)), o.id, o.branch)
      break
    }
    case 'etapa': {
      const o = byId(s.orders, a.id)
      check(!invoice(s, o) && !['Pagado', 'Anulado'].includes(o.stage), 'El pedido ya se facturó o anuló.')
      o.stage = a.stage
      event(s, 'ventas', o.id + ' · ' + o.stage, o.id, o.branch)
      break
    }
    case 'emitirFactura':
      issue(s, byId(s.orders, a.id))
      break
    case 'repetirPedido': {
      const o = byId(s.orders, a.id)
      check(o.stage === 'Pagado', 'Solo se pueden repetir compras pagadas.')
      apply(s, {
        type: 'crearPedido',
        value: {
          branch: o.branch,
          client: o.client,
          seller: o.seller,
          lines: o.lines.map(({ sku, qty }) => ({ sku, qty })),
          source: 'Recompra de ' + o.id,
        },
      })
      break
    }
    case 'abonarSaldo': {
      byId(s.clients, a.client)
      check(positive(a.amount) && value(a.reason), 'Indica el monto y el motivo del abono.')
      const ref = key(s, 'S')
      s.credits.push({ id: ref, at: s.now, amount: a.amount, client: a.client, reason: a.reason })
      post(s, {
        branch: a.branch,
        ref,
        debit: a.reward ? 'Gastos' : 'Caja',
        credit: 'Saldo a favor',
        amount: a.amount,
        memo: a.reason,
      })
      event(s, 'marketing', 'Abono de ' + money(a.amount), a.client, a.branch)
      break
    }
    case 'registrarPago': {
      const o = byId(s.orders, a.id)
      check(o.stage === 'Pedido' && a.parts.length, 'Selecciona un pedido pendiente y un método de pago.')
      if (!invoice(s, o)) issue(s, o)
      for (const part of a.parts) {
        const reference = part.reference?.trim() ?? ''
        check(
          !reference || !s.payments.some((p) => p.reference === reference && !p.void),
          'Ya se usó esa referencia. Comprueba el pago.',
        )
        check(
          positive(part.amount) && due(s, o) > 0 && methods.includes(part.method),
          'Revisa los importes y los métodos de pago.',
        )
        const amount = Math.min(part.amount, due(s, o))
        const usesCredit = part.method === 'Saldo a favor'
        if (usesCredit) {
          check(
            part.amount <= credit(s, o.client) && part.amount === amount,
            'Revisa el saldo a favor y el importe pendiente.',
          )
          s.credits.push({
            id: key(s, 'S'),
            at: s.now,
            amount: -amount,
            client: o.client,
            order: o.id,
            reason: 'Cobro ' + o.id,
          })
        }
        s.payments.unshift({
          ...part,
          id: key(s, 'R'),
          order: o.id,
          at: s.now,
          rate: s.settings.rate,
          change: part.amount - amount,
          reference,
        })
        post(s, {
          branch: o.branch,
          ref: o.id,
          memo: 'Cobro ' + o.id,
          debit: usesCredit ? 'Saldo a favor' : 'Caja',
          credit: 'Por cobrar',
          amount,
        })
      }
      if (!due(s, o)) finish(s, o)
      else event(s, 'facturacion', 'Abono a ' + o.id, o.id, o.branch)
      break
    }
    case 'notaFiscal': {
      const o = byId(s.orders, a.id),
        f = invoice(s, o)
      check(
        f &&
          o.stage === 'Pedido' &&
          positive(a.amount) &&
          value(a.reason) &&
          (a.kind === 'Débito' || a.amount < due(s, o)),
        'Elige una factura pendiente e indica un monto válido y el motivo.',
      )
      f.notes.push({ kind: a.kind, amount: a.amount, reason: a.reason, at: s.now })
      const debit = a.kind === 'Débito'
      post(s, {
        branch: o.branch,
        ref: o.id,
        memo: a.reason,
        debit: debit ? 'Por cobrar' : 'Ventas por entregar',
        credit: debit ? 'Ventas por entregar' : 'Por cobrar',
        amount: a.amount,
      })
      break
    }
    case 'anularPedido':
      reverse(s, byId(s.orders, a.id))
      break
    case 'seguimiento': {
      const o = byId(s.orders, a.id)
      check(!['Anulado', 'Pagado'].includes(o.stage))
      send(
        s,
        o.client,
        '¿Te aparto ' +
          productOf(s, o.lines[0].sku).name +
          '? Tu ' +
          o.stage.toLowerCase() +
          ' suma ' +
          money(total(s, o)) +
          '.',
      )
      o.followUp = s.now
      break
    }
    case 'moverInventario': {
      check(a.lines.length && a.to !== a.branch, 'Elige otra sucursal.')
      for (const l of a.lines) {
        check(!a.to || l.qty > 0)
        check(!s.settings.lots || a.reason === 'Ajuste por conteo' || a.lot?.trim(), 'Indica el lote.')
        const qty = a.to ? -l.qty : l.qty
        move(s, { ...l, qty }, a.branch, a.reason, undefined, a.lot)
        if (a.to) move(s, l, a.to, a.reason, undefined, a.lot)
        const amount = Math.abs(qty) * productOf(s, l.sku).cost
        post(s, {
          branch: a.branch,
          debit: qty > 0 ? 'Inventario' : a.to ? 'Capital' : 'Gastos',
          credit: qty > 0 ? 'Capital' : 'Inventario',
          memo: a.reason,
          amount,
        })
        if (a.to) post(s, { branch: a.to, debit: 'Inventario', credit: 'Capital', memo: a.reason, amount })
      }
      event(s, 'inventario', a.reason, productOf(s, a.lines[0].sku).id, a.branch)
      break
    }
    case 'producir': {
      const p = productOf(s, a.sku)
      check(
        s.settings.recipes && p.recipe?.length && positive(a.qty),
        'Activa las recetas y guarda los componentes.',
      )
      for (const l of p.recipe) move(s, { sku: l.sku, qty: -l.qty * a.qty }, a.branch, 'Insumo de ' + p.name)
      const diff = (p.cost - sum(p.recipe, (l) => l.qty * productOf(s, l.sku).cost)) * a.qty
      if (diff)
        post(s, {
          branch: a.branch,
          debit: diff > 0 ? 'Inventario' : 'Gastos',
          credit: diff > 0 ? 'Gastos' : 'Inventario',
          amount: Math.abs(diff),
          memo: 'Producción de ' + p.name,
        })
      move(s, a, a.branch, 'Producción', undefined, a.lot)
      break
    }
    case 'comprar': {
      check(a.lines.length && value(a.supplier), 'Agrega productos y proveedor.')
      const lines = a.lines.map((l) => {
        const p = productOf(s, l.sku)
        check(
          positive(l.qty) && p.variants.includes(l.sku.split(':')[1]),
          'Usa cantidades enteras positivas.',
        )
        return { ...l, cost: p.cost }
      })
      const id = key(s, 'OC')
      s.purchases.unshift({ id, lines, supplier: a.supplier, at: s.now, branch: a.branch })
      if (a.approval) request(s, 'Compra', id, 'Comprar a ' + a.supplier)
      event(s, 'inventario', 'Compra solicitada a ' + a.supplier, id, a.branch)
      break
    }
    case 'recibirCompra':
    case 'pagarCompra': {
      const p = byId(s.purchases, a.id),
        amount = sum(p.lines, (l) => l.cost * l.qty)
      if (a.type === 'recibirCompra') {
        const approval = s.approvals.find((x) => x.kind === 'Compra' && x.ref === p.id)
        check(!approval || approval.status === 'Aprobada', 'La compra requiere aprobación.')
        check(!p.received, 'Esta compra ya se recibió.')
        for (const l of p.lines)
          move(s, l, p.branch, 'Compra', p.id, s.settings.lots ? p.id : undefined, l.cost)
        post(s, {
          debit: 'Inventario',
          credit: 'Por pagar',
          amount,
          branch: p.branch,
          memo: p.supplier,
          ref: p.id,
        })
        p.received = s.now
      } else {
        check(
          p.received && !p.settled && cash(s, 'Todas') >= amount,
          'Verifica la recepción, el saldo y la caja.',
        )
        post(s, { debit: 'Por pagar', credit: 'Caja', amount, branch: p.branch, memo: p.supplier, ref: p.id })
        p.settled = true
      }
      event(s, 'inventario', p.id + (p.settled ? ' pagada' : ' recibida'), p.id, p.branch)
      break
    }
    case 'abrirChat':
      byId(s.clients, a.id).unread = false
      break
    case 'mensaje':
      message(s, a.value)
      break
    case 'consentimiento':
      byId(s.clients, a.id).consent = a.allow
      if (!a.allow) revoke(s, a.id)
      break
    case 'crearTarea':
      save(s, { type: 'guardar', collection: 'tasks', value: { ...a.value, done: false, id: key(s, 'T') } })
      break
    case 'agente':
      check(
        value(a.value.name) &&
          a.value.active.every((x) => skills.includes(x)) &&
          a.value.limit >= 0 &&
          a.value.limit <= 80,
        'Elige un nombre y un límite de 0 a 80 %.',
      )
      s.agent = a.value
      break
    case 'espera':
      check(
        byId(s.clients, a.client).consent &&
          !s.waitlist.some((w) => w.sku === a.sku && w.client === a.client && !w.notified),
        'Revisa el permiso o la lista de espera.',
      )
      productOf(s, a.sku)
      s.waitlist.unshift({ id: key(s, 'W'), client: a.client, sku: a.sku, notified: false })
      break
    case 'avisarEspera': {
      const w = byId(s.waitlist, a.id)
      check(!w.notified && stock(s, w.sku) > 0, 'Revisa si ya se avisó o si quedan unidades.')
      send(s, w.client, 'Ya tenemos ' + productOf(s, w.sku).name + ' en ' + w.sku.split(':')[1] + '.')
      w.notified = true
      break
    }
    case 'sumarSello':
    case 'premio':
      byId(s.clients, a.id)
      check(a.type === 'sumarSello' || stamps(s, a.id) >= 8, 'Necesitas ocho sellos.')
      s.stamps.push({ client: a.id, qty: a.type === 'premio' ? -8 : 1 })
      break
    case 'registrarAsiento':
      post(s, a.value)
      event(s, 'contable', a.value.memo, undefined, a.value.branch)
      break
    case 'conciliar': {
      const b = byId(s.bank, a.id),
        e = byId(s.entries, a.entry)
      check(
        !e.matched &&
          !b.entry &&
          b.amount === (e.debit === 'Caja' ? e.amount : e.credit === 'Caja' ? -e.amount : 0),
        'Busca un movimiento de caja con el mismo importe y signo.',
      )
      e.matched = true
      b.entry = e.id
      break
    }
    case 'cargarBanco':
      check(
        a.lines.length &&
          a.lines.every(
            (l) => Number.isFinite(l.at) && Number.isSafeInteger(l.amount) && l.amount && value(l.memo),
          ),
        'Cada movimiento necesita fecha, importe y concepto.',
      )
      for (const l of a.lines) s.bank.unshift({ ...l, id: key(s, 'BC') })
      event(s, 'contable', a.lines.length + ' movimientos del banco')
      break
    case 'cerrarMes':
      check(
        /^\d{4}-(0[1-9]|1[0-2])$/.test(a.period) &&
          a.period < dateKey(s.now).slice(0, 7) &&
          !s.closed.includes(a.period),
        'Elige un mes anterior abierto.',
      )
      s.closed.push(a.period)
      break
    case 'responderIman': {
      const m = byId(s.magnets, a.id)
      check(
        m.live &&
          value(a.name) &&
          value(a.phone) &&
          a.answers.length === m.questions.length &&
          a.answers.every(value),
        'Abre un imán publicado y completa los datos.',
      )
      const origin = a.origin || m.origin,
        gentle = !!m.gentle && a.answers.includes(m.gentle.answer),
        found = matchMagnet(s, m, a.answers),
        existing = s.clients.find((c) => c.phone === a.phone)
      const c = existing ?? {
        id: key(s, 'C'),
        name: a.name,
        phone: a.phone,
        instagram: '',
        branch: branches[0],
        owner: s.people[2].id,
        tags: [gentle ? 'Más adelante' : 'Prospecto'],
        size: found.size,
        tastes: a.answers.join(', '),
        origin,
        consent: a.consent,
        interest: found.p.id,
        unread: !gentle,
      }
      if (!existing) s.clients.unshift(c)
      s.leads.unshift({ magnet: m.id, at: s.now, client: c.id, answers: a.answers, origin })
      message(s, {
        client: c.id,
        kind: 'Nota',
        channel: 'WhatsApp',
        text: m.name + ' · ' + a.answers.join(' · '),
      })
      if (!gentle)
        save(s, {
          type: 'guardar',
          collection: 'tasks',
          value: {
            id: key(s, 'T'),
            done: false,
            client: c.id,
            title: 'Responder a ' + c.name + ' · ' + m.name,
            owner: c.owner,
            due: s.now + day,
            kind: 'Tarea',
          },
        })
      break
    }
    case 'visita':
      byId(s.pages, a.id).visits++
      break
    case 'comprarPagina': {
      const p = byId(s.pages, a.id)
      check(
        pageStatus(s, a.id) === 'Disponible' &&
          productOf(s, a.sku).id === p.product &&
          stock(s, a.sku, a.branch) >= a.qty,
        'Elige una variante disponible.',
      )
      apply(s, {
        type: 'crearPedido',
        value: {
          source: p.id,
          branch: a.branch,
          seller: byId(s.clients, a.client).owner,
          client: a.client,
          lines: [{ sku: a.sku, qty: a.qty }],
        },
      })
      break
    }
    case 'perfilGoogle':
      Object.assign(s.google, a.value)
      break
    case 'invertir': {
      const ad = byId(s.ads, a.id)
      check(
        positive(a.amount) &&
          adStatus(s, ad) === 'Activa' &&
          ad.spend + a.amount <= ad.cap &&
          cash(s, 'Todas') >= a.amount,
        'Revisa la campaña, el tope y la caja.',
      )
      ad.spend += a.amount
      post(s, {
        amount: a.amount,
        branch: branches[0],
        memo: ad.name,
        debit: 'Publicidad',
        credit: 'Caja',
        ref: ad.id,
      })
      break
    }
    case 'solicitar':
      request(s, a.kind, a.ref, a.title)
      break
    case 'aprobar':
    case 'rechazar': {
      const r = byId(s.approvals, a.id)
      check(r.status === 'Pendiente', 'La decisión ya se registró.')
      if (a.type === 'aprobar') approve(s, r)
      else r.status = 'Rechazada'
      break
    }
    case 'leer':
      for (const e of s.events) if (e.id === a.id || a.id === '*') e.read = true
      break
    case 'extra':
      s.extras[a.module + '.' + a.key] = a.value
      break
  }
}
export function run(state: State, actions: Action | Action[], now = state.now) {
  const s = structuredClone(state)
  s.now = now
  for (const a of structuredClone(Array.isArray(actions) ? actions : [actions])) apply(s, a)
  collect(s, state)
  return s
}

// Reproduce el historial cronológico sin copiar el almacén por cada movimiento.
export function replay(initial: State, history: { at: number; actions: Action[] }[]) {
  const s = structuredClone(initial)
  for (const batch of structuredClone(history)) {
    s.now = batch.at
    for (const a of batch.actions) apply(s, a)
  }
  return s
}
