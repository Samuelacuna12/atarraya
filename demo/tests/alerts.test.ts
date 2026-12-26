import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/core/seed'
import { run } from '../src/core/engine'
import { alertGroups, visibleAlerts, counters, resting, reached } from '../src/core/alerts'
import { day, fromInput } from '../src/core/format'
import { branches } from '../src/core/types'
import type { State, Action } from '../src/core/types'
import { access, allowed } from '../src/core/permissions'
import { stock, payrollTotal, restock, profit } from '../src/core/selectors'
import { simulate } from '../src/core/agent'
import { answer, findRecords, inbox, filteredOrders } from '../src/core/queries'
const now = fromInput('2026-12-25T15:30'),
  s = seed(now),
  branch = branches[0],
  sku = 'L101:M · Azul'
const delta = (next: State, old = s) => next.alerts.filter((a) => !old.alerts.some((o) => o.id === a.id))
const tick: Action = { type: 'reloj' }
test('avisos deterministas, agrupados por fecha y tipo, sin duplicados al reevaluar', () => {
  const next = run(s, tick)
  assert.deepEqual(next.alerts, s.alerts)
  assert.equal(new Set(next.alerts.map((n) => n.id)).size, next.alerts.length)
  assert.equal(alertGroups(s, undefined, true).flat().length, counters(s).alerts)
  assert.ok(alertGroups(s, 'Mensaje')[0].length > 1)
  assert.equal(counters(s).chats, 6)
  assert.equal(counters(s).pending, 3)
  assert.ok(s.alerts.some((a) => a.kind === 'Pago recibido' && a.title === 'Paula pagó $55'))
  assert.equal(profit(s), 84200)
  assert.ok(payrollTotal(s, s.payrolls[0]) < 100000)
})
test('archivar, recibir un mensaje, abrir el chat y limitar por tienda', () => {
  const hidden = run(s, { type: 'archivar', archived: true, id: 'C0' })
  assert.equal(counters(hidden).chats, 5)
  assert.equal(inbox(hidden, 'bandeja', '', 'Archivados')[0].id, 'C0')
  const x = run(
    hidden,
    { type: 'mensaje', value: { kind: 'Cliente', client: 'C0', channel: 'WhatsApp', text: 'Hola' } },
    now + 500,
  )
  assert.deepEqual(
    delta(x).map((n) => n.path),
    ['crm/bandeja/C0'],
  )
  assert.equal(counters(x).chats, 6)
  assert.equal(counters(run(x, { type: 'abrirChat', id: 'C0' })).chats, 5)
  assert.ok(
    !visibleAlerts(run(x, { type: 'vista', scope: branches[1] })).some((n) => n.path === 'crm/bandeja/C0'),
  )
})
test('lectura y preferencias son propias del rol, descanso cruza medianoche', () => {
  const x = run(s, [
    { type: 'leerAviso', id: '*' },
    { type: 'preferencias', value: { muted: ['Mensaje'], summary: false } },
  ])
  assert.equal(counters(x).alerts, 0)
  assert.ok(!visibleAlerts(x).some((n) => ['Cierre del día', 'Mensaje'].includes(n.kind)))
  const y = run(x, { type: 'vista', role: 'Vendedor' })
  assert.ok(counters(y).alerts > 0)
  assert.ok(visibleAlerts(y).some((n) => n.kind === 'Mensaje'))
  assert.ok(!visibleAlerts(y).some((n) => n.kind === 'Por aprobar'))
  assert.ok(!visibleAlerts(run(s, { type: 'vista', role: 'Contador' })).some((n) => n.kind === 'Mensaje'))
  assert.equal(resting(s), false)
  assert.equal(resting({ ...s, now: fromInput('2026-12-25T22:00') }), true)
  assert.equal(resting({ ...s, now: fromInput('2026-12-26T03:30') }), true)
  assert.equal(resting({ ...s, now: fromInput('2026-12-26T07:00') }), false)
})
test('promesa, recompra y cierre del día solo al cruzar su hora', () => {
  const a = run(s, {
    type: 'crearTarea',
    value: { kind: 'Promesa', client: 'C1', title: 'Retirar', owner: 'U2', due: now + 7200000 },
  })
  assert.equal(delta(a).length, 0)
  const b = run(a, tick, now + 3600000)
  assert.ok(delta(b).some((n) => n.kind === 'Promesa' && n.title === 'Retirar'))
  const c = run(b, tick, fromInput('2026-12-25T20:00'))
  assert.equal(delta(c).filter((n) => n.kind === 'Cierre del día').length, 1)
  assert.equal(delta(run(c, tick, c.now + 1), c).length, 0)
  const d = run(c, tick, now + day * 8)
  assert.ok(delta(d).some((n) => n.kind === 'Recompra'))
})
test('aviso por pedido y uno por pago mixto, sin repetir al anular', () => {
  const a = run(s, {
    type: 'crearPedido',
    value: { branch, client: 'C0', seller: 'U2', stage: 'Pedido', lines: [{ sku, qty: 1 }] },
  })
  const id = a.orders[0].id
  assert.equal(delta(a)[0].kind, 'Pago por confirmar')
  assert.equal(filteredOrders(a, 'pedidos', id, 'Pedido')[0].id, id)
  const b = run(a, {
    type: 'registrarPago',
    id,
    parts: [
      { method: 'Efectivo', amount: 1000 },
      { method: 'Zelle', amount: 2600 },
    ],
  })
  assert.deepEqual(
    delta(b, a)
      .filter((n) => n.kind === 'Pago recibido')
      .map((n) => n.title),
    ['Valentina pagó $35'],
  )
  assert.ok(
    delta(b)
      .find((n) => n.kind === 'Pago por confirmar')
      ?.read.includes('Dueño'),
  )
  assert.equal(delta(run(b, { type: 'anularPedido', id }), b).length, 0)
})
test('una transacción puede frenar una campaña y agotar varias variantes', () => {
  const next = run(
    s,
    branches.map((branch) => ({
      type: 'moverInventario',
      branch,
      reason: 'Salida',
      lines: s.products[0].variants
        .map((v) => ({ sku: 'L101:' + v, qty: -stock(s, 'L101:' + v, branch) }))
        .filter((l) => l.qty),
    })),
  )
  assert.ok(delta(next).some((a) => a.path === 'anuncios/campanas/AD0'))
  assert.ok(
    delta(next).some((a) => a.kind === 'Existencia baja' && a.path.startsWith('inventario/productos/L101/')),
  )
  assert.deepEqual(next.alerts, run(next, tick).alerts)
})
test('compra con aprobación, rechazo y reposición pendiente', () => {
  const a = run(s, {
    type: 'comprar',
    approval: true,
    branch,
    lines: [{ sku, qty: 4 }],
    supplier: 'Textiles',
  })
  const id = a.purchases[0].id,
    approval = a.approvals[0].id
  assert.equal(delta(a)[0].path, 'aprobar/' + approval)
  assert.throws(() => run(a, { type: 'recibirCompra', id }))
  const b = run(a, { type: 'rechazar', id: approval })
  assert.equal(restock(b).length, restock(s).length)
  assert.throws(() => run(b, { type: 'recibirCompra', id }))
  const c = run(a, [
    { type: 'aprobar', id: approval },
    { type: 'recibirCompra', id },
  ])
  assert.equal(stock(c, sku), 8)
})
test('reseña nueva y meta individual sin repetir por edición', () => {
  const seller = s.people.find((p) => reached(s, p.id) > 0)!
  const review = { ...s.reviews[0], id: 'nueva', published: false }
  const a = run(s, [
    { type: 'guardar', collection: 'reviews', value: review },
    { type: 'guardar', collection: 'people', value: { ...seller, goal: 1 } },
  ])
  assert.ok(delta(a).some((n) => n.kind === 'Reseña'))
  assert.ok(a.alerts.some((n) => n.kind === 'Meta' && n.path.endsWith('/' + seller.id)))
  assert.equal(
    delta(run(a, { type: 'guardar', collection: 'reviews', value: { ...review, reply: 'Gracias' } }), a)
      .length,
    0,
  )
})
test('índice, buscador, asistente y empleado respetan datos y accesos', () => {
  assert.equal(new Set(access.Dueño).size, 12)
  const c = run(s, { type: 'vista', role: 'Contador' })
  assert.equal(findRecords(c, 'crm', (k) => k).length, 0)
  assert.equal(allowed(c.role, { type: 'solicitar', kind: 'Anuncio', ref: 'AD1', title: 'Activar' }), false)
  assert.ok(answer(s, '¿Cuánto ganamos?')[0].includes('$842'))
  assert.equal(answer(run(s, { type: 'vista', role: 'Vendedor' }), 'ganancia')[1], '')
  assert.match(simulate(s, 'L101', '¿Tienen talla M?').text, /4/)
  assert.match(simulate(s, 'L101', '¿Cuánto cuesta?').text, /\$35/)
})
