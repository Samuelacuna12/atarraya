import { accounts } from '../../core/types'
import type { Account, Branch, Scope, State } from '../../core/types'
import { byId, cents, dateKey, day, normalize, sum } from '../../core/format'
import {
  balance,
  cash,
  expenses,
  invoice,
  payrollTotal,
  restock,
  scoped,
  total,
  within,
  adProfit,
  adStatus,
  due,
} from '../../core/selectors'

export const periods = {
  semana: 'Últimos 7 días',
  mes: 'Este mes',
  anterior: 'Mes pasado',
  trimestre: 'Últimos 90 días',
}
export type Period = keyof typeof periods
const at = (key: string) => Date.parse(key + 'T00:00:00-04:00')
export const monthStart = (key: string) => at(key + '-01')
export function nextMonth(key: string) {
  const [y, m] = key.split('-').map(Number)
  return m === 12 ? y + 1 + '-01' : y + '-' + String(m + 1).padStart(2, '0')
}
export function previousMonth(key: string) {
  const [y, m] = key.split('-').map(Number)
  return m === 1 ? y - 1 + '-12' : y + '-' + String(m - 1).padStart(2, '0')
}
export function range(s: State, p: Period): [number, number] {
  const today = at(dateKey(s.now)),
    month = dateKey(s.now).slice(0, 7)
  if (p === 'semana') return [today - 6 * day, today + day]
  if (p === 'trimestre') return [today - 89 * day, today + day]
  if (p === 'anterior') return [monthStart(previousMonth(month)), monthStart(month)]
  return [monthStart(month), today + day]
}
export function results(s: State, [from, to]: [number, number], scope: Scope = s.scope) {
  const sales = -balance(s, 'Ventas', scope, from, to),
    costs = expenses.map((account) => ({ account, amount: balance(s, account, scope, from, to) }))
  return { sales, costs, net: sales - sum(costs, (c) => c.amount) }
}
const outNames: Partial<Record<Account, string>> = {
  'Por pagar': 'Proveedores',
  Inventario: 'Mercancía',
  Sueldos: 'Sueldos',
  'Comisiones por pagar': 'Comisiones pagadas',
  Publicidad: 'Publicidad',
  Gastos: 'Gastos del negocio',
  'Por cobrar': 'Devoluciones',
}
export function cashOut(s: State, [from, to]: [number, number]) {
  const map = new Map<string, number>()
  for (const e of scoped(s, s.entries))
    if (e.credit === 'Caja' && e.at >= from && e.at < to) {
      const name = outNames[e.debit] ?? e.debit
      map.set(name, (map.get(name) ?? 0) + e.amount)
    }
  return [...map].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}
export const cashIn = (s: State, [from, to]: [number, number]) =>
  sum(scoped(s, s.entries), (e) => (e.debit === 'Caja' && e.at >= from && e.at < to ? e.amount : 0))
/** Dinero que ya tiene destino: proveedores, nómina abierta, comisiones y saldos de clientes. */
export function commitments(s: State) {
  const pay = s.payrolls.find((p) => !p.paidAt)
  return [
    { label: 'Proveedores por pagar', value: -balance(s, 'Por pagar'), href: '#inventario/compras' },
    { label: 'Nómina de este periodo', value: pay ? payrollTotal(s, pay) : 0, href: '#equipo/nomina' },
    {
      label: 'Ahorro para utilidades',
      value: sum((s.extras['equipo.ahorro'] as { amount: number }[] | undefined) ?? [], (x) => x.amount),
      href: '#equipo/nomina',
    },
    { label: 'Saldo a favor de clientes', value: -balance(s, 'Saldo a favor'), href: '#marketing/saldo' },
  ].filter((x) => x.value > 0)
}
export type Decision = { title: string; why: string; href: string; action: string }
export function decisions(s: State): Decision[] {
  const out: Decision[] = [],
    list = restock(s),
    money = sum(list, (x) => x.total),
    free = cash(s) - sum(commitments(s), (x) => x.value)
  if (list.length)
    out.push({
      title: 'Repón ' + list.length + ' productos',
      why:
        free >= money
          ? 'Después de tus compromisos la caja alcanza.'
          : 'Revisa primero tus compromisos. La caja queda justa.',
      href: '#inventario/comprador',
      action: 'Ver compra',
    })
  const late = scoped(s, s.orders).filter(
    (o) => o.stage === 'Pedido' && invoice(s, o) && s.now - invoice(s, o)!.at > 3 * day,
  )
  if (late.length)
    out.push({
      title: 'Cobra ' + late.length + ' facturas vencidas',
      why: 'Es dinero ya ganado que sigue fuera de la caja.',
      href: '#facturacion/cobrar',
      action: 'Cobrar',
    })
  const losing = s.ads.filter((a) => a.spend > 0 && adProfit(s, a.id) < 0 && adStatus(s, a) === 'Activa')
  if (losing.length)
    out.push({
      title: 'Revisa ' + losing[0].name,
      why: 'El anuncio gasta más de lo que deja su venta.',
      href: '#anuncios/campanas/' + losing[0].id,
      action: 'Ver anuncio',
    })
  const open = s.bank.filter((b) => !b.entry).length
  if (open)
    out.push({
      title: 'Empareja ' + open + ' movimientos del banco',
      why: 'Así confirmas que la caja del sistema es la real.',
      href: '#contable/conciliar',
      action: 'Conciliar',
    })
  return out
}
export function sheet(s: State, scope: Scope = s.scope) {
  const value = (a: Account, sign = 1) => ({ account: a as string, amount: sign * balance(s, a, scope) })
  const assets = [value('Caja'), value('Por cobrar'), value('Inventario')],
    debts = [
      value('Por pagar', -1),
      value('Ventas por entregar', -1),
      value('Comisiones por pagar', -1),
      value('Saldo a favor', -1),
    ],
    gain = -sum(['Ventas' as const, ...expenses], (a) => balance(s, a, scope)),
    equity = [value('Capital', -1), { account: 'Ganancia acumulada', amount: gain }]
  const add = (l: { amount: number }[]) => sum(l, (x) => x.amount)
  return { assets, debts, equity, totals: [add(assets), add(debts), add(equity)] as const }
}
const groupOf: Record<string, string> = {}
for (const a of accounts)
  groupOf[a] = ['Caja', 'Por cobrar', 'Inventario'].includes(a)
    ? 'Activo'
    : ['Por pagar', 'Ventas por entregar', 'Comisiones por pagar', 'Saldo a favor'].includes(a)
      ? 'Pasivo'
      : a === 'Capital'
        ? 'Patrimonio'
        : a === 'Ventas'
          ? 'Ingreso'
          : 'Egreso'
const prefix = { Activo: 1, Pasivo: 2, Patrimonio: 3, Ingreso: 4, Egreso: 5 } as Record<string, number>
export const plan = accounts.map((account) => {
  const group = groupOf[account]
  const n = accounts.filter((a) => groupOf[a] === group).indexOf(account) + 1
  return { account, group, code: prefix[group] + '.' + String(n).padStart(2, '0') }
})
export const codeOf = (a: Account) => plan.find((x) => x.account === a)!.code
const split = (amount: number, rate: number) => {
  const base = Math.round((amount * 100) / (100 + rate))
  return { base, tax: amount - base, amount }
}
export function salesBook(s: State, [from, to]: [number, number]) {
  return s.invoices
    .filter((f) => f.at >= from && f.at < to && within(s.scope, byId(s.orders, f.order).branch))
    .map((f) => {
      const o = byId(s.orders, f.order)
      return {
        id: f.id,
        at: f.at,
        client: byId(s.clients, o.client).name,
        void: !!f.void,
        ...split(f.void ? 0 : total(s, o), s.settings.tax),
      }
    })
}
export const purchaseBook = (s: State, [from, to]: [number, number]) =>
  scoped(s, s.purchases)
    .filter((p) => p.received && p.received >= from && p.received < to)
    .map((p) => ({
      id: p.id,
      at: p.received!,
      client: p.supplier,
      void: false,
      ...split(
        sum(p.lines, (l) => l.qty * l.cost),
        s.settings.tax,
      ),
    }))
export function tax(s: State, span: [number, number]) {
  const debit = sum(salesBook(s, span), (x) => x.tax),
    credit = sum(purchaseBook(s, span), (x) => x.tax)
  return { debit, credit, due: Math.max(0, debit - credit), carry: Math.max(0, credit - debit) }
}
export function suggestions(s: State) {
  const used = new Set<string>(),
    out: { bank: string; entry: string; sure: boolean }[] = []
  for (const b of s.bank.filter((x) => !x.entry)) {
    const options = s.entries
      .filter(
        (e) =>
          !e.matched &&
          !used.has(e.id) &&
          b.amount === (e.debit === 'Caja' ? e.amount : e.credit === 'Caja' ? -e.amount : 0) &&
          Math.abs(e.at - b.at) <= 5 * day,
      )
      .sort(
        (x, y) =>
          +(normalize(y.memo) === normalize(b.memo)) - +(normalize(x.memo) === normalize(b.memo)) ||
          Math.abs(x.at - b.at) - Math.abs(y.at - b.at),
      )
    if (!options.length) continue
    used.add(options[0].id)
    out.push({
      bank: b.id,
      entry: options[0].id,
      sure: options.length === 1 || normalize(options[0].memo) === normalize(b.memo),
    })
  }
  return out
}
export const categories = [
  'Envíos',
  'Servicios',
  'Alquiler',
  'Empaque',
  'Transporte',
  'Mantenimiento',
  'Publicidad',
  'Otro',
] as const
export type Category = (typeof categories)[number]
const hints: [RegExp, Category][] = [
  [/envio|delivery|entrega|encomienda|pedido/, 'Envíos'],
  [/taxi|gasolina|pasaje|transporte|moto/, 'Transporte'],
  [/luz|agua|internet|telefono|electric/, 'Servicios'],
  [/alquiler|condominio|local/, 'Alquiler'],
  [/bolsa|caja de carton|empaque|etiqueta/, 'Empaque'],
  [/repar|pintura|bombillo|plomer|manten/, 'Mantenimiento'],
  [/anuncio|publicidad|volante/, 'Publicidad'],
]
/** Entiende un gasto dicho en palabras. Convierte bolívares con la tasa del día y deja en blanco lo que no se dijo. */
export function readExpense(s: State, text: string, fallback: Branch) {
  const q = normalize(text)
  const m = q.match(
    /(?:\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(bs\b|bolivar(?:es)?|dolar(?:es)?|usd|\$)?/,
  )
  const raw = m ? (/\.\d{3}(\D|$)/.test(m[1]) ? m[1].replaceAll('.', '') : m[1]).replace(',', '.') : ''
  const inBs = /^(bs|bolivar)/.test(m?.[2] ?? '')
  const amount = raw ? cents(inBs ? +raw / s.settings.rate : +raw) : 0
  return {
    amount,
    inBs,
    original: raw ? +raw : 0,
    category: hints.find(([r]) => r.test(q))?.[1] ?? ('Otro' as Category),
    branch: (/trigale/.test(q) ? 'La Trigaleña' : /vinedo/.test(q) ? 'El Viñedo' : fallback) as Branch,
  }
}
export function closing(s: State, period: string) {
  const span: [number, number] = [monthStart(period), monthStart(nextMonth(period))],
    inside = (n: number) => n >= span[0] && n < span[1]
  const open = s.bank.filter((b) => !b.entry && inside(b.at)).length,
    owed = s.orders.filter((o) => o.stage === 'Pedido' && inside(o.at) && due(s, o) > 0),
    pay = s.payrolls.find((p) => p.period === period),
    bill = s.orders.filter(
      (o) => o.stage === 'Pagado' && o.paidAt && inside(o.paidAt) && !invoice(s, o),
    ).length
  return {
    span,
    checks: [
      {
        title: 'Banco conciliado',
        ok: !open,
        help: open ? 'Faltan ' + open + ' movimientos.' : 'Cada movimiento tiene su asiento.',
        href: '#contable/conciliar',
      },
      {
        title: 'Ventas con factura',
        ok: !bill,
        help: bill ? 'Faltan ' + bill + ' facturas.' : 'Todo lo cobrado está facturado.',
        href: '#facturacion',
      },
      {
        title: 'Nómina pagada',
        ok: !pay || !!pay.paidAt,
        help: pay && !pay.paidAt ? 'El periodo sigue abierto.' : 'Sin pagos pendientes del periodo.',
        href: '#equipo/nomina',
      },
      {
        title: 'Cobros revisados',
        ok: !owed.length,
        help: owed.length
          ? owed.length + ' pedidos pasan al mes siguiente como saldo por cobrar.'
          : 'No quedan saldos de ese mes.',
        href: '#facturacion/cobrar',
        soft: true,
      },
    ],
  }
}
/** Lee movimientos pegados o de un CSV: fecha, concepto, importe en USD. */
export function readBank(text: string) {
  return text
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const cells = line.split(/[;\t]/).length > 2 ? line.split(/[;\t]/) : line.split(',')
      const [d, ...rest] = cells.map((c) => c.replace(/^"|"$/g, '').trim()),
        value = rest.pop() ?? '',
        dm = d.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/),
        key = dm ? dm[3] + '-' + dm[2].padStart(2, '0') + '-' + dm[1].padStart(2, '0') : d
      const when = Date.parse(key + 'T12:00:00-04:00'),
        amount = cents(value.replace(/[$\s]/g, '').replace(',', '.'))
      return Number.isFinite(when) && amount && rest.join(', ')
        ? [{ at: when, amount, memo: rest.join(', ') }]
        : []
    })
}
