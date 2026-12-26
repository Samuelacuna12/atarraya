import { branches } from '../../core/types'
import type { Branch, Payroll, Person, State, Task } from '../../core/types'
import { byId, date, dateKey, money, sum } from '../../core/format'
import {
  cash,
  invoice,
  payrollEstimate,
  payrollLines,
  payrollTotal,
  restock,
  scoped,
  total,
} from '../../core/selectors'

export type Lane = 'Por hacer' | 'En curso' | 'Hecho'
export const lanes: Lane[] = ['Por hacer', 'En curso', 'Hecho']
const extra = <T>(s: State, key: string, fallback: T) =>
  (s.extras['equipo.' + key] as T | undefined) ?? fallback
export const active = (s: State) => extra<string[]>(s, 'encurso', [])
export const laneOf = (s: State, t: Task): Lane =>
  t.done ? 'Hecho' : active(s).includes(t.id) ? 'En curso' : 'Por hacer'
export const sells = (p: Person) => /^vended/i.test(p.job)
const month = (s: State) => dateKey(s.now).slice(0, 7)
export function monthProgress(s: State) {
  const [y, m, d] = dateKey(s.now).split('-').map(Number),
    days = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return { day: d, days, left: days - d + 1 }
}
export const salesOf = (s: State, id: string) =>
  s.orders.filter(
    (o) => o.seller === id && o.stage === 'Pagado' && o.paidAt && dateKey(o.paidAt).startsWith(month(s)),
  )
export function goal(s: State, p: Person) {
  const sales = salesOf(s, p.id),
    amount = sum(sales, (o) => total(s, o)),
    { day: d, days, left } = monthProgress(s),
    missing = Math.max(0, p.goal - amount)
  return {
    amount,
    count: sales.length,
    percent: p.goal ? Math.round((amount * 100) / p.goal) : 0,
    pace: p.goal ? Math.round((amount * 100 * days) / (p.goal * d)) : 0,
    missing,
    daily: Math.ceil(missing / left / 100) * 100,
    projected: Math.round((amount * days) / d),
  }
}
export type Part = { label: string; value: number; weight: number; why: string; href: string }
const share = (ok: number, all: number) => (all ? Math.round((ok * 100) / all) : 100)
/** Cada cargo se mide solo por lo que depende de él. Lo que no tiene datos no resta. */
export function score(s: State, p: Person) {
  const parts: Part[] = [],
    tasks = s.tasks.filter((t) => t.owner === p.id),
    late = tasks.filter((t) => !t.done && t.due < s.now).length
  if (sells(p)) {
    const g = goal(s, p),
      clients = s.clients.filter((c) => c.owner === p.id && !c.archived),
      waiting = clients.filter((c) => c.unread).length
    if (p.goal)
      parts.push({
        label: 'Ritmo de venta',
        value: Math.min(100, g.pace),
        weight: 45,
        why: money(g.amount) + ' de ' + money(p.goal) + ' en ' + g.count + ' ventas',
        href: '#ventas/pedidos',
      })
    parts.push({
      label: 'Clientes atendidos',
      value: share(clients.length - waiting, clients.length),
      weight: 25,
      why: waiting ? waiting + ' chats esperan respuesta' : 'Sin chats en espera',
      href: '#crm',
    })
  } else if (/contador/i.test(p.job)) {
    const tied = s.bank.filter((b) => b.entry).length,
      paid = s.orders.filter((o) => o.stage === 'Pagado')
    if (s.bank.length)
      parts.push({
        label: 'Banco conciliado',
        value: share(tied, s.bank.length),
        weight: 35,
        why: tied + ' de ' + s.bank.length + ' movimientos',
        href: '#contable/conciliar',
      })
    parts.push({
      label: 'Ventas facturadas',
      value: share(paid.filter((o) => invoice(s, o)).length, paid.length),
      weight: 35,
      why: 'De las ventas cobradas',
      href: '#facturacion',
    })
  } else if (/dise/i.test(p.job)) {
    const sent = s.assets.filter(
      (a) =>
        a.approved ||
        s.approvals.some((x) => x.kind === 'Pieza' && x.ref === a.id && x.status === 'Pendiente'),
    ).length
    if (s.assets.length)
      parts.push({
        label: 'Piezas entregadas',
        value: share(sent, s.assets.length),
        weight: 60,
        why: sent + ' de ' + s.assets.length + ' aprobadas o en revisión',
        href: '#imagenes/biblioteca',
      })
  } else if (/encargad/i.test(p.job)) {
    const low = restock(s, 'Todas').length
    parts.push({
      label: 'Productos disponibles',
      value: share(s.products.length - low, s.products.length),
      weight: 60,
      why: low ? low + ' productos por reponer' : 'Nada por reponer',
      href: '#inventario/comprador',
    })
  }
  if (tasks.length)
    parts.push({
      label: 'Tareas a tiempo',
      value: share(tasks.length - late, tasks.length),
      weight: 30,
      why: late ? late + ' vencidas' : 'Sin tareas vencidas',
      href: '#equipo/tareas',
    })
  const weight = sum(parts, (x) => x.weight)
  return { value: weight ? Math.round(sum(parts, (x) => x.value * x.weight) / weight) : null, parts, weight }
}
export const capacity = 5
export function load(s: State, id: string) {
  const tasks = s.tasks.filter((t) => t.owner === id && !t.done),
    chats = s.clients.filter((c) => c.owner === id && c.unread && !c.archived).length
  return { tasks, chats, total: tasks.length + chats, late: tasks.filter((t) => t.due < s.now).length }
}

export const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export type Shift = '' | `${number}-${number}`
export const opening = [9, 19] as const
export function schedule(s: State, p: Person): Shift[] {
  const saved = extra<Record<string, Shift[]>>(s, 'horarios', {})[p.id]
  if (saved) return saved
  const h = p.shift.match(/\d{2}(?=:)/g)?.map(Number) ?? [9, 17]
  return weekdays.map((_, i) => (i === 6 ? '' : (`${h[0]}-${h[1]}` as Shift)))
}
export const hours = (x: Shift) => (x ? (x.split('-').map(Number) as [number, number]) : null)
/** Horas de apertura que nadie cubre, por sucursal y día. */
export function gaps(s: State) {
  const out: { branch: Branch; days: number[]; from: number; to: number }[] = []
  for (const branch of branches)
    for (let d = 0; d < 6; d++) {
      const spans = s.people.filter((p) => p.branch === branch).map((p) => hours(schedule(s, p)[d]))
      let from = -1
      for (let h = opening[0]; h <= opening[1]; h++) {
        const free = h < opening[1] && !spans.some((x) => x && x[0] <= h && x[1] > h)
        if (free && from < 0) from = h
        if (!free && from >= 0) {
          const same = out.find((g) => g.branch === branch && g.from === from && g.to === h)
          if (same) same.days.push(d)
          else out.push({ branch, days: [d], from, to: h })
          from = -1
        }
      }
    }
  return out
}
/** Persona cuyo turno se puede correr sin dejar otra hora descubierta. */
export function cover(s: State, gap: ReturnType<typeof gaps>[number]) {
  const rank = (p: Person) => (/dueñ/i.test(p.job) ? 3 : sells(p) ? 0 : 1)
  for (const p of s.people.filter((x) => x.branch === gap.branch).sort((a, b) => rank(a) - rank(b))) {
    const now = schedule(s, p),
      next = now.map((x, d) => {
        const h = hours(x)
        if (!h || !gap.days.includes(d)) return x
        const size = h[1] - h[0]
        return (gap.from < h[0] ? `${gap.from}-${gap.from + size}` : `${gap.to - size}-${gap.to}`) as Shift
      })
    if (next.every((x, i) => x === now[i])) continue
    const saved = extra<Record<string, Shift[]>>(s, 'horarios', {}),
      value = { ...saved, [p.id]: next },
      copy = { ...s, extras: { ...s.extras, 'equipo.horarios': value } }
    const hoursOf = (st: State) => sum(gaps(st), (g) => (g.to - g.from) * g.days.length)
    if (hoursOf(copy) < hoursOf(s)) return { person: p, value, shift: next[gap.days[0]] }
  }
}
export type Tip = { key: string; title: string; why: string; action: string } & (
  | { kind: 'mover'; tasks: Task[]; to: Person }
  | { kind: 'apoyar'; person: Person; helper: Person }
  | { kind: 'turno'; value: Record<string, Shift[]> }
  | { kind: 'reconocer'; person: Person; text: string }
)
const first = (p: Person) => p.name.split(' ')[0]
export const span = (x: Shift) => {
  const h = hours(x)
  return h ? h[0] + ' a ' + h[1] : 'Libre'
}
export const daysText = (d: number[]) =>
  d.length > 2 && d.at(-1)! - d[0] === d.length - 1
    ? weekdays[d[0]] + ' a ' + weekdays[d.at(-1)!]
    : d.map((x) => weekdays[x]).join(', ')
export function tips(s: State): Tip[] {
  const out: Tip[] = [],
    hidden = extra<string[]>(s, 'descartadas', []),
    loads = new Map(s.people.map((p) => [p.id, load(s, p.id).total]))
  for (const p of s.people) {
    const mine = load(s, p.id)
    // Las citas y entregas se mueven primero: no dependen de la conversación previa.
    const order = { Cita: 0, Tarea: 1, Promesa: 2, Reclamo: 3 }
    for (const t of [...mine.tasks].sort((a, b) => order[a.kind] - order[b.kind] || b.due - a.due)) {
      if (loads.get(p.id)! <= capacity) break
      const to = s.people
        .filter(
          (x) =>
            x.id !== p.id &&
            loads.get(x.id)! < capacity &&
            (t.client ? sells(x) || /encargad/i.test(x.job) : !/dueñ/i.test(x.job)),
        )
        .sort((a, b) => loads.get(a.id)! - loads.get(b.id)!)[0]
      if (!to) break
      loads.set(p.id, loads.get(p.id)! - 1)
      loads.set(to.id, loads.get(to.id)! + 1)
      const same = out.find((x) => x.kind === 'mover' && x.to === to && x.tasks[0].owner === p.id)
      if (same?.kind === 'mover') {
        same.tasks.push(t)
        same.key += t.id
      } else
        out.push({
          kind: 'mover',
          key: 'mover-' + to.id + t.id,
          tasks: [t],
          to,
          title: '',
          why: first(p) + ' tiene ' + mine.total + ' pendientes y ' + first(to) + ' tiene espacio.',
          action: 'Reasignar',
        })
    }
  }
  for (const x of out)
    if (x.kind === 'mover')
      x.title =
        x.tasks.length > 1
          ? 'Pasa ' +
            x.tasks.length +
            ' tareas de ' +
            first(byId(s.people, x.tasks[0].owner)) +
            ' a ' +
            first(x.to)
          : 'Pasa «' + x.tasks[0].title + '» a ' + first(x.to)
  for (const g of gaps(s)) {
    const c = cover(s, g)
    if (c)
      out.push({
        kind: 'turno',
        key: 'turno-' + g.branch + g.from + g.to + g.days.join(''),
        value: c.value,
        title: first(c.person) + ' de ' + span(c.shift) + ', ' + daysText(g.days),
        why: 'Nadie cubre ' + g.branch + ' de ' + g.from + ' a ' + g.to + '.',
        action: 'Cambiar turno',
      })
  }
  const helper = s.people.find((p) => /encargad/i.test(p.job))
  for (const p of s.people.filter((x) => sells(x) && x.goal)) {
    const g = goal(s, p)
    if (
      g.pace < 75 &&
      helper &&
      !s.tasks.some((t) => !t.done && t.title.startsWith('Acompañar a ' + first(p)))
    )
      out.push({
        kind: 'apoyar',
        key: 'apoyar-' + p.id + month(s),
        person: p,
        helper,
        title: 'Acompaña a ' + first(p) + ' esta semana',
        why:
          'Va a ' +
          g.pace +
          ' % del ritmo de su meta. Una tarde con ' +
          first(helper) +
          ' puede destrabar sus cotizaciones.',
        action: 'Agendar apoyo',
      })
  }
  const best = s.people
    .filter(sells)
    .map((p) => ({ p, g: goal(s, p) }))
    .sort((a, b) => b.g.amount - a.g.amount)[0]
  if (best?.g.count)
    out.push({
      kind: 'reconocer',
      key: 'reconocer-' + best.p.id + month(s),
      person: best.p,
      text: best.g.count + ' ventas en ' + date(s.now, { month: 'long' }),
      title: 'Reconoce a ' + best.p.name,
      why: 'Cerró ' + best.g.count + ' ventas este mes por ' + money(best.g.amount) + '.',
      action: 'Reconocer',
    })
  return out.filter((x) => !hidden.includes(x.key))
}

export const current = (s: State) => s.payrolls.find((p) => !p.paidAt)
export function audit(s: State, pay: Payroll) {
  const lines = payrollLines(s, pay),
    amount = payrollTotal(s, pay),
    out: { ok: boolean; stop?: boolean; title: string; why: string }[] = [],
    add = (ok: boolean, title: string, why: string, stop = false) => out.push({ ok, title, why, stop }),
    money$ = cash(s, 'Todas'),
    missing = s.people.filter((p) => !pay.people.includes(p.id)),
    twice = s.payrolls.some(
      (x) => x.id !== pay.id && x.period === pay.period && x.people.some((p) => pay.people.includes(p)),
    ),
    broken = lines.filter((l) => l.total < 0),
    wrong = pay.paidAt
      ? []
      : s.commissions.filter(
          (c) =>
            !c.payroll &&
            c.amount !== Math.round((total(s, byId(s.orders, c.order)) * s.settings.commission) / 100),
        ),
    extraPay = lines.filter((l) => l.bonus),
    cut = lines.filter((l) => l.deductions > l.base * 0.3)
  add(
    money$ >= amount,
    money$ >= amount ? 'La caja alcanza' : 'La caja no alcanza',
    'Hay ' + money(money$) + ' y se pagan ' + money(amount) + '.',
    true,
  )
  add(
    !twice,
    twice ? 'Pago repetido' : 'Nadie cobra dos veces',
    twice
      ? 'Alguien ya figura en otra nómina de este periodo.'
      : 'Cada persona aparece una sola vez en el periodo.',
    true,
  )
  add(
    !wrong.length,
    'Comisiones comprobadas',
    wrong.length
      ? wrong.length +
          ' no coinciden con el ' +
          s.settings.commission +
          ' % de su venta. Se calcularon con otro porcentaje.'
      : 'Cada una sale de una venta cobrada.',
  )
  if (broken.length)
    add(
      false,
      'Descuentos mayores al pago',
      broken.map((l) => byId(s.people, l.person).name).join(', '),
      true,
    )
  if (cut.length)
    add(
      false,
      'Descuento alto',
      cut.map((l) => byId(s.people, l.person).name).join(', ') + ' supera el 30 % de su salario.',
    )
  if (extraPay.length)
    add(
      false,
      'Confirma los bonos',
      extraPay.map((l) => byId(s.people, l.person).name + ' ' + money(l.bonus)).join(', '),
    )
  if (missing.length) add(false, 'Personas sin incluir', missing.map((p) => p.name).join(', '))
  return out
}
export function savings(s: State) {
  const set = extra<{ period: string; amount: number }[]>(s, 'ahorro', [])
  const paid = s.payrolls
    .filter((p) => p.paidAt)
    .map((p) => ({
      period: p.period,
      amount: Math.round((sum(payrollLines(s, p), (l) => l.base) * s.settings.benefits) / 100),
    }))
    .sort((a, b) => a.period.localeCompare(b.period))
  return {
    set,
    total: sum(set, (x) => x.amount),
    open: paid.filter((p) => !set.some((x) => x.period === p.period)),
  }
}
/** Costo mensual de contratar y ventas que hacen falta para cubrirlo con el margen real. */
export function hire(s: State, salary: number, months: number) {
  const est = payrollEstimate(s, salary, months),
    sold = scoped(s, s.orders).filter((o) => o.stage === 'Pagado'),
    revenue = sum(sold, (o) => total(s, o)),
    margin = revenue
      ? 1 - sum(sold, (o) => sum(o.lines, (l) => l.cost * l.qty)) / revenue - s.settings.commission / 100
      : 0
  return {
    ...est,
    margin: Math.round(margin * 100),
    sales: margin > 0 ? Math.ceil(est.monthlyCost / margin / 100) * 100 : 0,
    year: est.monthlyCost * months,
    covered: est.monthlyCost ? Math.floor(cash(s) / est.monthlyCost) : 0,
  }
}
export function settle(s: State, p: Person, months: number) {
  const est = payrollEstimate(s, p.salary, months),
    commission = sum(s.commissions, (c) => (c.person === p.id && !c.payroll ? c.amount : 0)),
    { day: d, days } = monthProgress(s),
    salary = Math.round((p.salary * d) / days),
    benefits = Math.round((p.salary * s.settings.benefits * Math.min(12, months)) / 100)
  const items = [
    { label: 'Días trabajados este mes', value: salary },
    { label: 'Comisiones por cobrar', value: commission },
    { label: 'Utilidades acumuladas', value: benefits },
    { label: 'Prestaciones por ' + months + ' meses', value: est.severance },
  ].filter((x) => x.value)
  return { items, total: sum(items, (x) => x.value) }
}
export interface Guide {
  title: string
  text: string
  for?: string
  steps?: string[]
  question?: string
  /** La primera opción guardada es la correcta. Se muestran en orden alfabético. */
  options?: string[]
}
/** El manual cita los ajustes reales: si cambian, el texto cambia. */
export const live = (s: State, text: string) =>
  text
    .replaceAll('{tasa}', s.settings.rate + ' Bs por dólar')
    .replaceAll('{descuento}', s.agent.limit + ' %')
    .replaceAll('{horario}', s.google.hours.charAt(0).toLowerCase() + s.google.hours.slice(1))
    .replaceAll('{comision}', s.settings.commission + ' %')
export const reads = (p: Person, g: Guide) =>
  !g.for ||
  g.for === 'Todos' ||
  (g.for === 'Ventas' && sells(p)) ||
  (g.for === 'Tienda' && (sells(p) || /encargad/i.test(p.job)))
