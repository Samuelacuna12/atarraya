import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import { balance, credit, stamps } from '../src/core/selectors'
import * as L from '../src/modules/marketing/logic'
const s = seed(Date.parse('2026-12-25T15:30:00-04:00'))
test('Marketing · un aviso por cliente, con permiso y sin insistir', () => {
  const { ready } = L.clock(s)
  assert.ok(ready.length > 3)
  assert.equal(new Set(ready.map((t) => t.client.id)).size, ready.length)
  assert.ok(ready.every((t) => t.client.consent && s.now - t.last >= 9.5 * 864e5))
  const t = ready[0],
    x = run(s, { type: 'solicitar', kind: 'Recompra', ref: t.order, title: 'Avisar' }),
    y = run(x, { type: 'aprobar', id: x.approvals[0].id })
  assert.ok(y.messages.some((m) => m.client === t.client.id && m.text === L.reminderText(s, t)))
  assert.ok(!L.clock(y).ready.some((r) => r.order === t.order))
})
test('Marketing · la comparación no recibe mensaje y mide compras reales', () => {
  const ids = L.members(s, 'Con permiso').map((c) => c.id),
    control = L.compare(ids)
  const a = run(s, {
      type: 'guardar',
      collection: 'promos',
      value: { id: 'PX', name: 'Prueba', text: 'Hola', clients: ids, control, due: s.now },
    }),
    b = run(a, { type: 'solicitar', kind: 'Promoción', ref: 'PX', title: 'Enviar' }),
    c = run(b, { type: 'aprobar', id: b.approvals[0].id }),
    got = c.messages.filter((m) => m.text === 'Hola').map((m) => m.client)
  assert.equal(got.length, ids.length - control.length)
  assert.ok(!got.some((id) => control.includes(id)))
  const r = L.outcome(
    s,
    s.promos.find((p) => p.id === 'PR0')!,
  )
  assert.ok(r.sent.people > 10 && r.control.people >= 5)
})
test('Marketing · referido y premio suman saldo que cuadra con Contable', () => {
  const a = L.extraOf<L.Affiliate[]>(s, 'afiliados', [])[0],
    x = L.affiliate(s, a)
  assert.ok(x.pending.length > 0)
  const y = run(
    s,
    x.pending.map((o) => ({
      type: 'abonarSaldo',
      client: a.client,
      amount: 100,
      reason: 'Referido ' + o.id,
      branch: o.branch,
      reward: true,
    })),
  )
  assert.equal(L.affiliate(y, a).due, 0)
  assert.equal(credit(y, a.client) - credit(s, a.client), x.pending.length * 100)
  assert.equal(-balance(y, 'Saldo a favor') + balance(s, 'Saldo a favor'), x.pending.length * 100)
  const w = s.clients.find((c) => stamps(s, c.id) >= 8)!
  assert.equal(stamps(run(s, { type: 'premio', id: w.id }), w.id), stamps(s, w.id) - 8)
})
test('Marketing · fechas venezolanas móviles bien calculadas', () => {
  const at = (n: string) => new Date(L.calendar(s).find((d) => d.name === n)!.at).toISOString().slice(0, 10)
  assert.equal(at('Carnaval'), '2027-02-09')
  assert.equal(at('Semana Santa'), '2027-03-25')
  assert.equal(at('Día de la Madre'), '2027-05-09')
  assert.equal(at('Día del Padre'), '2027-06-20')
})
test('Marketing · avisar a todos vacía la lista de hoy', () => {
  const ready = L.clock(s).ready
  let x = run(
    s,
    ready.map((t) => ({ type: 'solicitar', kind: 'Recompra', ref: t.order, title: 'Avisar' })),
  )
  x = run(
    x,
    x.approvals.slice(0, ready.length).map((a) => ({ type: 'aprobar', id: a.id })),
  )
  assert.equal(L.clock(x).ready.length, 0)
})
