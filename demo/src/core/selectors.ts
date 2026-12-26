import { accounts } from './types'
import type { Account, Ad, Magnet, Branch, Order, Payroll, Product, Scope, State } from './types'
import { byId, dateKey, day, normalize, sum } from './format'
export const within = (scope: Scope, b: Branch) => scope === 'Todas' || scope === b
export const scoped = <T extends { branch: Branch }>(s: State, rows: T[]) =>
  rows.filter((x) => within(s.scope, x.branch))
export const productOf = (s: State, sku: string) => byId(s.products, sku.split(':')[0])
export const variant = (sku: string) => sku.split(':')[1]
export const label = (s: State, sku: string) => productOf(s, sku).name + ' · ' + variant(sku)
export function stock(s: State, sku: string, scope: Scope = 'Todas') {
  return sum(s.moves, (m) =>
    (m.sku === sku || m.sku.startsWith(sku + ':')) && within(scope, m.branch) ? m.qty : 0,
  )
}
export function lots(s: State, sku: string, branch: Branch) {
  const map = new Map<string, number>()
  for (let i = s.moves.length - 1; i >= 0; i--) {
    const m = s.moves[i]
    if (m.sku !== sku || m.branch !== branch) continue
    const lot = m.lot || 'General'
    map.set(lot, (map.get(lot) ?? 0) + m.qty)
  }
  return [...map].filter(([, qty]) => qty > 0).map(([lot, qty]) => ({ lot, qty }))
}
export function restock(s: State, scope = s.scope) {
  return s.products.flatMap((p) => {
    const n = stock(s, p.id, scope),
      divisor = scope === 'Todas' ? 1 : 2
    const pending = sum(
      s.purchases.filter(
        (x) =>
          !x.received &&
          within(scope, x.branch) &&
          !s.approvals.some((a) => a.kind === 'Compra' && a.ref === x.id && a.status === 'Rechazada'),
      ),
      (x) => sum(x.lines, (l) => (productOf(s, l.sku).id === p.id ? l.qty : 0)),
    )
    const qty = Math.ceil(p.target / divisor) - n - pending
    const sku = p.variants
      .map((v) => p.id + ':' + v)
      .sort((a, b) => stock(s, a, scope) - stock(s, b, scope))[0]
    return n <= Math.ceil(p.min / divisor) && qty > 0 ? [{ p, sku, n, qty, total: p.cost * qty }] : []
  })
}
export function dormant(s: State, p: Product) {
  return (
    stock(s, p.id, s.scope) > 0 &&
    !scoped(s, s.orders).some(
      (o) =>
        o.stage === 'Pagado' &&
        o.paidAt! >= s.now - 30 * day &&
        o.lines.some((l) => l.sku.startsWith(p.id + ':')),
    )
  )
}
export const subtotal = (o: Order) =>
  Math.round((sum(o.lines, (l) => l.price * l.qty) * (100 - o.discount)) / 100)
export const cost = (o: Order) => sum(o.lines, (l) => l.cost * l.qty)
export const invoice = (s: State, o: Order) => s.invoices.find((f) => f.order === o.id)
export const total = (s: State, o: Order) =>
  subtotal(o) + sum(invoice(s, o)?.notes ?? [], (n) => n.amount * (n.kind === 'Crédito' ? -1 : 1))
export const paid = (s: State, o: Order) =>
  sum(
    s.payments.filter((p) => p.order === o.id && !p.void),
    (p) => p.amount - p.change,
  )
export const due = (s: State, o: Order) => (o.stage === 'Anulado' ? 0 : total(s, o) - paid(s, o))
export const receivable = (s: State) =>
  sum(
    scoped(s, s.orders).filter((o) => o.stage === 'Pedido' && invoice(s, o)),
    (o) => due(s, o),
  )
export const balance = (s: State, a: Account, scope: Scope = 'Todas', from = 0, to = Infinity) =>
  sum(s.entries, (e) =>
    within(scope, e.branch) && e.at >= from && e.at < to
      ? e.debit === a
        ? e.amount
        : e.credit === a
          ? -e.amount
          : 0
      : 0,
  )
export const cash = (s: State, scope = s.scope) => balance(s, 'Caja', scope)
export const expenses: Account[] = ['Costo de venta', 'Sueldos', 'Comisiones', 'Gastos', 'Publicidad']
export const profit = (s: State, days = 7, offset = 0, scope = s.scope) => {
  const to = Date.parse(dateKey(s.now) + 'T00:00:00-04:00') + (1 - offset) * day
  return -sum(['Ventas' as const, ...expenses], (a) => balance(s, a, scope, to - days * day, to))
}
export const adProfit = (s: State, id: string) =>
  sum(
    s.orders.filter((o) => o.ad === id && o.stage === 'Pagado'),
    (o) => total(s, o) - cost(o) - sum(s.commissions, (c) => (c.order === o.id ? c.amount : 0)),
  ) - byId(s.ads, id).spend
export const adStatus = (s: State, a: Ad) =>
  !a.approved
    ? 'Por aprobar'
    : a.paused
      ? 'En pausa'
      : !stock(s, a.product)
        ? 'Sin existencia'
        : a.spend >= a.cap
          ? 'Tope alcanzado'
          : 'Activa'
export const pageStatus = (s: State, id: string) => {
  const p = byId(s.pages, id)
  return !p.live ? 'Borrador' : stock(s, p.product) ? 'Disponible' : 'Agotado'
}
export const stamps = (s: State, id: string) =>
  Math.max(
    0,
    sum(s.stamps, (x) => (x.client === id ? x.qty : 0)),
  )
export const credit = (s: State, id: string) => sum(s.credits, (x) => (x.client === id ? x.amount : 0))
export const customerValue = (s: State, id: string) =>
  sum(
    s.orders.filter((o) => o.client === id && o.stage === 'Pagado'),
    (o) => total(s, o),
  )
export const purchaseHistory = (s: State, id: string) =>
  s.orders.filter((o) => o.client === id && o.stage === 'Pagado').sort((a, b) => b.paidAt! - a.paidAt!)
export const availableReminders = (s: State) =>
  s.reminders.filter((r) => !r.sent && r.due <= s.now && byId(s.clients, r.client).consent)
export const accountBook = (s: State, a: Account) =>
  scoped(s, s.entries).filter((e) => e.credit === a || e.debit === a)
export function trialBalance(s: State) {
  return accounts.map((account) => {
    const entries = accountBook(s, account)
    const debit = sum(entries, (e) => (e.debit === account ? e.amount : 0)),
      credit = sum(entries, (e) => (e.credit === account ? e.amount : 0))
    return { account, debit, credit, balance: debit - credit }
  })
}
export function payrollEstimate(s: State, salary: number, months: number) {
  const monthlyReserve = Math.round((salary * s.settings.benefits) / 100)
  const severance = Math.round((salary * months * s.settings.severance) / 100)
  return { monthlyReserve, monthlyCost: salary + monthlyReserve, severance }
}

export const audience = (s: State, ids?: string[]) =>
  s.clients.filter((c) => c.consent && (!ids || ids.includes(c.id)))
export const library = (s: State, _channel: 'anuncios' | 'marketing' | 'paginas') =>
  s.assets.filter((a) => a.approved)
export const payrollLines = (s: State, pay: Payroll) =>
  pay.slips ??
  pay.people.map((id) => {
    const adjustment = sum(s.adjustments, (c) => (c.person === id && !c.payroll ? c.amount : 0))
    const p = byId(s.people, id),
      commission = sum(s.commissions, (c) => (c.person === id && !c.payroll ? c.amount : 0))
    return {
      person: id,
      base: p.salary,
      bonus: p.bonus,
      deductions: p.deduction + adjustment,
      commission,
      total: p.salary + p.bonus - p.deduction - adjustment + commission,
    }
  })
export const payrollTotal = (s: State, p: Payroll) => sum(payrollLines(s, p), (x) => x.total)
export function receiptStatus(s: State, ref: string, client: string) {
  if (ref.trim().length < 5) return 'Falta una referencia válida. Pide el comprobante completo.'
  const p = s.payments.find((x) => x.reference === ref.trim() && !x.void)
  return !p
    ? 'Sin coincidencia. Verifica el abono en el banco antes de entregar.'
    : byId(s.orders, p.order).client !== client
      ? 'Posible fraude. La referencia ya figura en otro cliente.'
      : 'Pago registrado para este cliente. No lo cobres de nuevo.'
}

/** Producto que mejor responde a lo que la persona eligió. Prefiere lo disponible en su talla. */
export function matchMagnet(s: State, m: Magnet, answers: string[]) {
  const size =
      answers
        .find((a) => /^(xs|s|m|l|xl|xxl)$/i.test(a.trim()))
        ?.trim()
        .toUpperCase() ?? '',
    words = answers.map(normalize)
  const free = (p: Product) =>
    sum(p.variants, (v) => (!size || v.split(' · ')[0] === size ? Math.max(0, stock(s, p.id + ':' + v)) : 0))
  const fits = (p: Product) =>
    words.some((w) => w.length > 3 && normalize(p.name).includes(w))
      ? 2
      : words.some((w) => w === normalize(p.category))
        ? 1
        : 0
  const ranked = s.products
    .map((p) => ({ p, fit: fits(p), n: free(p) }))
    .filter((x) => x.fit)
    .sort((a, b) => b.fit - a.fit || +(b.n > 0) - +(a.n > 0))
  const p = m.product ? byId(s.products, m.product) : (ranked[0]?.p ?? s.products[0])
  return {
    p,
    size,
    available: free(p),
    sku: p.id + ':' + (p.variants.find((v) => v.split(' · ')[0] === size) ?? p.variants[0]),
  }
}
